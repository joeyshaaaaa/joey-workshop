import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FishingStateMachine, FISHING_STATES } from './fishing-state.js';
import { FishingLineVisual } from './fishing-line.js';
import { SplashEffects } from './splash-effects.js';
import { SubmergedFishShadows } from './fish-shadows.js';
import { FishingAudioSynth } from './audio-synth.js';
import { buildBambooRod } from './assets/rod-geometry.js';
import { buildWoodenBobber } from './assets/bobber-geometry.js';
import { buildFishModel } from './assets/fish-geometry.js';
import { FISH_CATALOG } from './fish-catalog.js';

const ROD_SEGMENT_NAMES = ['RodSeg1', 'RodSeg2', 'RodSeg3', 'RodSeg4', 'RodSeg5'];
const ROD_SEGMENT_WEIGHTS = [0.06, 0.13, 0.22, 0.31, 0.42];

/**
 * Portable Three.js Lakeside Fishing Component (JW-002 Willow Dock).
 *
 * Mounts cleanly into ANY Three.js Scene + Camera + Canvas without requiring
 * the preview UI or the bundled lakeside environment.
 * Supports real glTF 2.0 (.glb) asset loading with automatic procedural fallback,
 * desktop mouse + touch + keyboard input, safe visibilitychange/leaveShore recovery,
 * fast bite/escape verification hooks, and leak-free dispose().
 */
export class WillowDockFishing {
  constructor(options = {}) {
    if (!options.scene) throw new Error('WillowDockFishing requires { scene }.');
    if (!options.camera) throw new Error('WillowDockFishing requires { camera }.');

    this.scene = options.scene;
    this.camera = options.camera;
    this.domElement = options.domElement || null;

    this.waterY = options.waterY ?? 0;
    this.anchorPosition = (options.anchorPosition || new THREE.Vector3(0.76, 0.78, 2.18)).clone();
    this.castDirection = (options.castDirection || new THREE.Vector3(0, 0, -1)).clone().normalize();
    this.castRange = {
      min: options.castRange?.min ?? 2.6,
      max: options.castRange?.max ?? 6.8,
    };
    this.assetsBaseUrl = options.assetsBaseUrl ?? null;
    this.useGlbAssets = options.useGlbAssets ?? Boolean(options.assetsBaseUrl);
    this.showShadows = options.showShadows ?? true;

    this.getWaterHeight =
      typeof options.getWaterHeight === 'function'
        ? options.getWaterHeight
        : () => this.waterY;
    this.onRipple = typeof options.onRipple === 'function' ? options.onRipple : null;

    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'WillowDockFishingRig';
    this.scene.add(this.rootGroup);

    this.audio = new FishingAudioSynth(options.audioEnabled ?? true);
    this.lineVisual = new FishingLineVisual();
    this.rootGroup.add(this.lineVisual.group);

    this.splashEffects = new SplashEffects();
    this.rootGroup.add(this.splashEffects.group);

    // Subtle submerged fish shadows centered in front of the cast direction
    const shadowCenter = this.anchorPosition
      .clone()
      .addScaledVector(this.castDirection, (this.castRange.min + this.castRange.max) * 0.52);
    shadowCenter.y = this.waterY;
    this.fishShadows = this.showShadows
      ? new SubmergedFishShadows({ waterY: this.waterY, center: shadowCenter, count: 4 })
      : null;
    if (this.fishShadows) {
      this.rootGroup.add(this.fishShadows.group);
    }

    // 3D models & joint handles
    this.rodMount = new THREE.Group();
    this.rodMount.name = 'RodMount';
    this.rodMount.position.copy(this.anchorPosition);
    this.rootGroup.add(this.rodMount);

    this.rodRoot = null;
    this.rodSegments = [];
    this.rodTipNode = null;
    this.reelCrankNode = null;

    this.bobberRoot = null;
    this.bobberEyeletNode = null;

    this.fishModels = new Map();
    this.activeFishMesh = null;
    this.assetSourceReport = { mode: 'uninitialized', loadedGlbs: [], fallbackProcedural: [] };

    // Animation & world position trackers
    this.elapsedTime = 0;
    this.nibbleImpulse = 0;
    this.rodBendCurrent = 0.08;
    this.rodPitchCurrent = -1.06;
    this.rodYawCurrent = 0.14;
    this.thrashRippleTimer = 0;
    this.idleRippleTimer = 0;

    this._castStartPos = new THREE.Vector3();
    this._castTargetPos = new THREE.Vector3();
    this._bobberWorldPos = new THREE.Vector3();
    this._tipWorldPos = new THREE.Vector3();
    this._eyeletWorldPos = new THREE.Vector3();
    this._fishLeapStart = new THREE.Vector3();
    this._fishShowcasePos = new THREE.Vector3();
    this._mouthWorldPos = new THREE.Vector3();
    this._sideAxis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), this.castDirection).normalize();
    if (this._sideAxis.lengthSq() < 1e-4) this._sideAxis.set(1, 0, 0);

    // State machine with wired audio + visual event callbacks
    this._externalCallbacks = {
      onStateChange: options.onStateChange || null,
      onCastStart: options.onCastStart || null,
      onNibble: options.onNibble || null,
      onBite: options.onBite || null,
      onCatch: options.onCatch || null,
      onResult: options.onResult || null,
      onEnd: options.onEnd || null,
    };

    this.machine = new FishingStateMachine({
      rng: options.rng,
      config: options.stateConfig,
      onStateChange: (snap) => this._handleStateChange(snap),
      onCastStart: (info) => this._handleCastStart(info),
      onSplashdown: (info) => this._handleSplashdown(info),
      onNibble: (info) => this._handleNibble(info),
      onBite: (info) => this._handleBite(info),
      onCatch: (record) => this._handleCatch(record),
      onResult: (result) => this._handleResult(result),
      onEnd: (summary) => this._externalCallbacks.onEnd?.(summary),
    });

    this._listenersBound = false;
    this._disposed = false;
    this._initialized = false;
    this._boundHandlers = this._createInputHandlers();
  }

  async init() {
    if (this._disposed) throw new Error('Cannot init a disposed WillowDockFishing instance.');
    if (this._initialized) return this.assetSourceReport;

    const loader = this.useGlbAssets && this.assetsBaseUrl ? new GLTFLoader() : null;
    const base = this.assetsBaseUrl ? this.assetsBaseUrl.replace(/\/?$/, '/') : '';

    const loadOrBuild = async (file, fallbackFn) => {
      if (loader) {
        try {
          const gltf = await loader.loadAsync(`${base}${file}`);
          this.assetSourceReport.loadedGlbs.push(file);
          return gltf.scene;
        } catch (_err) {
          this.assetSourceReport.fallbackProcedural.push(file);
          return fallbackFn();
        }
      }
      this.assetSourceReport.fallbackProcedural.push(file);
      return fallbackFn();
    };

    // Load rod, bobber, and all 4 fish species
    this.rodRoot = await loadOrBuild('bamboo-rod.glb', () => buildBambooRod());
    this.rodMount.add(this.rodRoot);
    this.rodSegments = ROD_SEGMENT_NAMES.map((name) => this.rodRoot.getObjectByName(name)).filter(Boolean);
    this.rodTipNode = this.rodRoot.getObjectByName('RodTip') || this.rodRoot;
    this.reelCrankNode = this.rodRoot.getObjectByName('ReelCrank') || null;

    this.bobberRoot = await loadOrBuild('wooden-bobber.glb', () => buildWoodenBobber());
    this.bobberEyeletNode = this.bobberRoot.getObjectByName('LineEyelet') || this.bobberRoot;
    this.rootGroup.add(this.bobberRoot);

    for (const species of FISH_CATALOG) {
      const fishObj = await loadOrBuild(species.glbFile, () => buildFishModel(species));
      fishObj.visible = false;
      this.rootGroup.add(fishObj);
      this.fishModels.set(species.id, fishObj);
    }

    this.assetSourceReport.mode =
      this.assetSourceReport.loadedGlbs.length > 0
        ? this.assetSourceReport.fallbackProcedural.length > 0
          ? 'hybrid-glb-procedural'
          : 'glb'
        : 'procedural';

    // Orient rod mount slightly angled inward from right-side dock rest toward pond center
    const yaw = Math.atan2(-this.castDirection.x, -this.castDirection.z) + 0.16;
    this.rodMount.rotation.y = yaw;

    this._positionStowedBobber();
    this._initialized = true;
    return this.assetSourceReport;
  }

  start() {
    if (this._disposed) return this.getSnapshot();
    this.rootGroup.visible = true;
    this.rodMount.visible = true;
    this._bindInputListeners();
    const snap = this.machine.start();
    this._positionStowedBobber();
    return snap;
  }

  enterShore() {
    return this.start();
  }

  leaveShore() {
    this._unbindInputListeners();
    this._hideActiveFish();
    const snap = this.machine.leaveShore();
    this.splashEffects.setCastTarget(false);
    this.splashEffects.setBiteAlert(false);
    this.lineVisual.setVisible(false);
    if (this.bobberRoot) this.bobberRoot.visible = false;
    this.rodMount.visible = false;
    return snap;
  }

  end(reason = 'aborted_leave') {
    this._unbindInputListeners();
    this._hideActiveFish();
    const snap = this.machine.end(reason);
    this.splashEffects.setCastTarget(false);
    this.splashEffects.setBiteAlert(false);
    this.lineVisual.setVisible(false);
    if (this.bobberRoot) this.bobberRoot.visible = false;
    this.rodMount.visible = false;
    return snap;
  }

  suspend(reason = 'interrupted_background') {
    const snap = this.machine.suspend(reason);
    this.splashEffects.setCastTarget(false);
    this.splashEffects.setBiteAlert(false);
    this._hideActiveFish();
    this._positionStowedBobber();
    return snap;
  }

  setAudioEnabled(enabled) {
    this.audio.setEnabled(enabled);
  }

  getSnapshot() {
    return {
      ...this.machine.getSnapshot(),
      assets: this.assetSourceReport,
      catchHistory: [...this.machine.catchHistory],
      resultHistory: [...this.machine.resultHistory],
    };
  }

  // ---- Fast verification / QA methods ----

  debugTriggerBite(speciesId = null) {
    return this.machine.debugTriggerBite(speciesId);
  }

  debugTriggerEscape(reason = 'escaped_tension') {
    return this.machine.debugTriggerEscape(reason);
  }

  debugTriggerMiss() {
    return this.machine.debugTriggerMiss();
  }

  debugForceCatch() {
    return this.machine.debugForceCatch();
  }

  // ---- Frame update ----

  update(rawDt) {
    if (this._disposed || !this._initialized) return this.getSnapshot();
    const dt = Math.min(Math.max(0, Number.isFinite(rawDt) ? rawDt : 0), 0.05);
    this.elapsedTime += dt;

    const snap = this.machine.step(dt);
    this.nibbleImpulse = Math.max(0, this.nibbleImpulse - dt * 4.5);

    this._updateRodAnimation(dt, snap);
    this._updateBobberAndFish(dt, snap);
    this._updateLineVisual(snap);

    this.splashEffects.update(dt, this.waterY);
    if (this.fishShadows) {
      this.fishShadows.update(dt, this.elapsedTime, snap.state, this._bobberWorldPos, snap.fishPhase);
    }

    return snap;
  }

  dispose() {
    if (this._disposed) return;
    this._unbindInputListeners();
    this.machine.end('disposed');
    this.audio.dispose();
    this.lineVisual.dispose();
    this.splashEffects.dispose();
    if (this.fishShadows) this.fishShadows.dispose();

    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    this.rootGroup.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach((m) => {
          materials.add(m);
          for (const key of Object.keys(m)) {
            if (m[key] && m[key].isTexture) textures.add(m[key]);
          }
        });
      }
    });
    geometries.forEach((g) => g.dispose());
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());

    this.scene.remove(this.rootGroup);
    this.fishModels.clear();
    this.rodSegments = [];
    this._disposed = true;
  }

  // ---- Internal visual sync & animation ----

  _computeLandingPoint(power) {
    const dist = this.castRange.min + (this.castRange.max - this.castRange.min) * power;
    const target = this.anchorPosition.clone().addScaledVector(this.castDirection, dist);
    // Keep target centered in front of the pier along the cast axis
    target.x = this.anchorPosition.x * 0.15 + this.castDirection.x * dist;
    target.y = this.getWaterHeight(target.x, target.z, this.elapsedTime);
    return target;
  }

  _positionStowedBobber() {
    if (!this.rodRoot || !this.bobberRoot) return;
    this.rodMount.updateMatrixWorld(true);
    this.rodTipNode.getWorldPosition(this._tipWorldPos);
    this._bobberWorldPos.set(this._tipWorldPos.x, this._tipWorldPos.y - 0.56, this._tipWorldPos.z);
    this.bobberRoot.visible = this.machine.state !== FISHING_STATES.INACTIVE;
    this.bobberRoot.position.copy(this._bobberWorldPos);
    this.bobberRoot.rotation.set(0, 0, 0);
  }

  _updateRodAnimation(dt, snap) {
    if (!this.rodRoot) return;

    let targetPitch = -1.06;
    let targetYaw = 0.12;
    let targetBend = 0.08;

    const breathe = Math.sin(this.elapsedTime * 1.8) * 0.02;

    switch (snap.state) {
      case FISHING_STATES.IDLE:
        // Sweeping angled hold from right-hand dock rest so rod stays in frame & never blocks center water
        targetPitch = -1.06 + breathe;
        targetYaw = 0.12;
        targetBend = 0.08;
        break;

      case FISHING_STATES.CHARGING:
        // Pull rod smoothly back-right while keeping tip inside viewport
        targetPitch = -0.84 + snap.chargePower * 0.42;
        targetYaw = 0.18 + snap.chargePower * 0.14;
        targetBend = -0.18 * snap.chargePower;
        break;

      case FISHING_STATES.CASTING: {
        // Crisp forward whip during first half of cast, settling into ready angle
        const whip = Math.sin(Math.min(1, snap.castProgress * 1.45) * Math.PI);
        targetPitch = -1.28 + (1 - whip) * 0.18;
        targetYaw = 0.08;
        targetBend = whip * 0.42;
        break;
      }

      case FISHING_STATES.WAITING:
        targetPitch = -1.14 + breathe * 0.6 - this.nibbleImpulse * 0.09;
        targetYaw = 0.1;
        targetBend = 0.12 + this.nibbleImpulse * 0.24;
        break;

      case FISHING_STATES.BITING:
        targetPitch = -1.22 + Math.sin(this.elapsedTime * 34) * 0.05;
        targetYaw = 0.06 + Math.sin(this.elapsedTime * 28) * 0.05;
        targetBend = 0.56 + Math.sin(this.elapsedTime * 28) * 0.14;
        break;

      case FISHING_STATES.REELING: {
        const thrashShake =
          snap.fishPhase === 'thrashing' ? Math.sin(this.elapsedTime * 26) * 0.08 : Math.sin(this.elapsedTime * 8) * 0.02;
        targetPitch = -0.88 - (1 - snap.tension) * 0.22 + (snap.isHolding ? 0.16 : 0);
        targetYaw = 0.18 + thrashShake * 1.6;
        targetBend = 0.42 + snap.tension * 0.96 + Math.abs(thrashShake) * 0.24;

        // Spin brass reel crank visibly when reeling in
        if (this.reelCrankNode && snap.isHolding) {
          this.reelCrankNode.rotation.x -= dt * (11 + snap.tension * 5);
          this.audio.playReelTick(snap.tension);
        }
        break;
      }

      case FISHING_STATES.LANDED:
        // Angle rod aside to the right so the showcasing 3D fish sits completely unobstructed in center!
        targetPitch = -0.74 + Math.sin(this.elapsedTime * 3) * 0.025;
        targetYaw = 0.34;
        targetBend = 0.26;
        break;

      case FISHING_STATES.MISSED:
      case FISHING_STATES.ESCAPED:
        targetPitch = -0.82;
        targetYaw = 0.2;
        targetBend = -0.05;
        break;

      default:
        break;
    }

    const lerpRate = Math.min(1, dt * 11);
    this.rodPitchCurrent = THREE.MathUtils.lerp(this.rodPitchCurrent, targetPitch, lerpRate);
    this.rodYawCurrent = THREE.MathUtils.lerp(this.rodYawCurrent, targetYaw, lerpRate);
    this.rodBendCurrent = THREE.MathUtils.lerp(this.rodBendCurrent, targetBend, Math.min(1, dt * 13));

    // Apply pitch & slight sway on root (negative X pitches +Y rod forward toward -Z lake)
    this.rodRoot.rotation.x = this.rodPitchCurrent;
    this.rodRoot.rotation.z = this.rodYawCurrent;

    // Distribute parabolic bend across the 5 articulated bamboo joints
    for (let i = 0; i < this.rodSegments.length; i++) {
      this.rodSegments[i].rotation.x = -this.rodBendCurrent * ROD_SEGMENT_WEIGHTS[i];
    }

    this.rodMount.updateMatrixWorld(true);
    this.rodTipNode.getWorldPosition(this._tipWorldPos);
  }

  _updateBobberAndFish(dt, snap) {
    if (!this.bobberRoot) return;

    if (snap.state === FISHING_STATES.INACTIVE) {
      this.bobberRoot.visible = false;
      this.splashEffects.setCastTarget(false);
      this.splashEffects.setBiteAlert(false);
      return;
    }

    if (snap.state === FISHING_STATES.IDLE || snap.state === FISHING_STATES.CHARGING) {
      this.bobberRoot.visible = true;
      const swing = Math.sin(this.elapsedTime * 2.4) * 0.04;
      this._bobberWorldPos.set(
        this._tipWorldPos.x + swing,
        this._tipWorldPos.y - 0.56,
        this._tipWorldPos.z + (snap.state === FISHING_STATES.CHARGING ? 0.14 * snap.chargePower : 0)
      );
      this.bobberRoot.position.copy(this._bobberWorldPos);
      this.bobberRoot.rotation.set(swing * 1.6, 0, -swing);

      if (snap.state === FISHING_STATES.CHARGING) {
        const previewTarget = this._computeLandingPoint(snap.chargePower);
        this.splashEffects.setCastTarget(true, previewTarget, snap.chargePower, this.elapsedTime);
      } else {
        this.splashEffects.setCastTarget(false);
      }
      this.splashEffects.setBiteAlert(false);
      return;
    }

    this.splashEffects.setCastTarget(false);

    if (snap.state === FISHING_STATES.CASTING) {
      this.bobberRoot.visible = true;
      const t = snap.castProgress;
      this._bobberWorldPos.lerpVectors(this._castStartPos, this._castTargetPos, t);
      const arcHeight = 1.45 + snap.castPower * 1.25;
      this._bobberWorldPos.y += Math.sin(t * Math.PI) * arcHeight;
      this.bobberRoot.position.copy(this._bobberWorldPos);
      this.bobberRoot.rotation.set(t * 2.2, 0, 0);
      this.splashEffects.setBiteAlert(false);
      return;
    }

    if (snap.state === FISHING_STATES.WAITING) {
      this.bobberRoot.visible = true;
      const bx = this._castTargetPos.x;
      const bz = this._castTargetPos.z;
      const waveY = this.getWaterHeight(bx, bz, this.elapsedTime);
      const idleBob = Math.sin(this.elapsedTime * 3.1) * 0.014;
      const nibbleDip = -this.nibbleImpulse * 0.09;

      this._bobberWorldPos.set(bx, waveY + idleBob + nibbleDip, bz);
      this.bobberRoot.position.copy(this._bobberWorldPos);
      this.bobberRoot.rotation.set(
        Math.sin(this.elapsedTime * 2.2) * 0.08 + this.nibbleImpulse * 0.28,
        0,
        Math.cos(this.elapsedTime * 1.9) * 0.07
      );

      // Gentle ambient ripples around floating bobber
      this.idleRippleTimer += dt;
      if (this.idleRippleTimer >= 1.85) {
        this.idleRippleTimer = 0;
        this.onRipple?.(bx, bz, 0.34);
      }

      this.splashEffects.setBiteAlert(false);
      return;
    }

    if (snap.state === FISHING_STATES.BITING) {
      this.bobberRoot.visible = true;
      const bx = this._castTargetPos.x + Math.sin(this.elapsedTime * 24) * 0.045;
      const bz = this._castTargetPos.z + Math.cos(this.elapsedTime * 19) * 0.035;
      const waveY = this.getWaterHeight(bx, bz, this.elapsedTime);
      // Plunge bobber sharply beneath surface so bite is unmistakably clear!
      const plungeDepth = -0.18 - Math.abs(Math.sin(this.elapsedTime * 18)) * 0.06;

      this._bobberWorldPos.set(bx, waveY + plungeDepth, bz);
      this.bobberRoot.position.copy(this._bobberWorldPos);
      this.bobberRoot.rotation.set(0.42, 0, Math.sin(this.elapsedTime * 28) * 0.35);

      this.splashEffects.setBiteAlert(true, new THREE.Vector3(bx, waveY, bz), this.elapsedTime);
      return;
    }

    this.splashEffects.setBiteAlert(false);

    if (snap.state === FISHING_STATES.REELING) {
      this.bobberRoot.visible = true;
      const nearShorePoint = this.anchorPosition.clone().addScaledVector(this.castDirection, 1.55);
      const t = snap.reelProgress;
      const lateralAmp = snap.fishPhase === 'thrashing' ? 0.65 : 0.22;
      const lateralFreq = snap.fishPhase === 'thrashing' ? 8.8 : 2.6;
      const lateral = Math.sin(this.elapsedTime * lateralFreq) * lateralAmp * (1 - t * 0.55);

      this._bobberWorldPos.lerpVectors(this._castTargetPos, nearShorePoint, t);
      this._bobberWorldPos.addScaledVector(this._sideAxis, lateral);

      const waveY = this.getWaterHeight(this._bobberWorldPos.x, this._bobberWorldPos.z, this.elapsedTime);
      const dip = snap.fishPhase === 'thrashing' ? -0.12 : -0.045;
      this._bobberWorldPos.y = waveY + dip;

      this.bobberRoot.position.copy(this._bobberWorldPos);
      this.bobberRoot.rotation.set(0.55 + snap.tension * 0.35, 0, -lateral * 0.55);

      // Periodic ripples & thrash spray so player reads fish struggle straight from the water!
      this.thrashRippleTimer += dt;
      const interval = snap.fishPhase === 'thrashing' ? 0.22 : 0.55;
      if (this.thrashRippleTimer >= interval) {
        this.thrashRippleTimer = 0;
        const surfacePos = new THREE.Vector3(this._bobberWorldPos.x, waveY, this._bobberWorldPos.z);
        this.onRipple?.(surfacePos.x, surfacePos.z, snap.fishPhase === 'thrashing' ? 1.15 : 0.55);
        if (snap.fishPhase === 'thrashing') {
          this.splashEffects.burst(surfacePos, 8, 0.85);
        }
      }
      return;
    }

    if (snap.state === FISHING_STATES.LANDED) {
      this.bobberRoot.visible = false;
      this._updateLandedFishShowcase(snap);
      return;
    }

    // MISSED or ESCAPED: smoothly retract bobber back to rod tip
    this.bobberRoot.visible = true;
    const retractT = Math.min(1, snap.stateTime / 0.55);
    const homePos = new THREE.Vector3(this._tipWorldPos.x, this._tipWorldPos.y - 0.56, this._tipWorldPos.z);
    this._bobberWorldPos.lerp(homePos, Math.min(1, dt * 8 + retractT * 0.25));
    this.bobberRoot.position.copy(this._bobberWorldPos);
    this.bobberRoot.rotation.set(0, 0, 0);
  }

  _updateLandedFishShowcase(snap) {
    const fish = this.activeFishMesh;
    if (!fish) return;
    fish.visible = true;

    const leapDuration = 0.62;
    const t = Math.min(1, snap.stateTime / leapDuration);
    const eased = 1 - Math.pow(1 - t, 3);

    fish.position.lerpVectors(this._fishLeapStart, this._fishShowcasePos, eased);
    fish.position.y += Math.sin(t * Math.PI) * 1.15;

    if (t >= 1) {
      // Proud showcase hover in front of angler/camera
      fish.position.y += Math.sin(this.elapsedTime * 3.8) * 0.055;
      fish.rotation.y = Math.PI * 0.35 + Math.sin(this.elapsedTime * 1.8) * 0.32;
      fish.rotation.x = Math.sin(this.elapsedTime * 4.5) * 0.08;
      fish.rotation.z = Math.sin(this.elapsedTime * 7.5) * 0.09;
    } else {
      fish.rotation.y = Math.PI * 0.35;
      fish.rotation.x = (0.5 - t) * 1.3;
      fish.rotation.z = Math.sin(this.elapsedTime * 18) * 0.2;
    }

    // Animate articulated tail & pectoral fins inside the loaded .glb
    const tailPivot = fish.getObjectByName('TailPivot');
    if (tailPivot) {
      tailPivot.rotation.y = Math.sin(this.elapsedTime * (t < 1 ? 24 : 11)) * 0.42;
    }
    const leftFin = fish.getObjectByName('LeftFinPivot');
    const rightFin = fish.getObjectByName('RightFinPivot');
    if (leftFin && rightFin) {
      const flutter = Math.sin(this.elapsedTime * 12) * 0.22;
      leftFin.rotation.z = 0.22 + flutter;
      rightFin.rotation.z = -0.22 - flutter;
    }

    fish.updateMatrixWorld(true);
    const mouth = fish.getObjectByName('MouthAnchor');
    if (mouth) {
      mouth.getWorldPosition(this._mouthWorldPos);
    } else {
      this._mouthWorldPos.copy(fish.position);
    }
  }

  _updateLineVisual(snap) {
    if (snap.state === FISHING_STATES.INACTIVE || !this.rodRoot || !this.bobberRoot) {
      this.lineVisual.setVisible(false);
      return;
    }

    this.lineVisual.setVisible(true);

    if (snap.state === FISHING_STATES.LANDED && this.activeFishMesh) {
      this.lineVisual.update(this._tipWorldPos, this._mouthWorldPos, this.camera, {
        sag: 0.05,
        tension: 0.15,
        vibration: 0,
        time: this.elapsedTime,
        waterY: this.waterY,
        inWater: false,
      });
      return;
    }

    this.bobberRoot.updateMatrixWorld(true);
    this.bobberEyeletNode.getWorldPosition(this._eyeletWorldPos);

    const inWater =
      snap.state === FISHING_STATES.WAITING ||
      snap.state === FISHING_STATES.BITING ||
      snap.state === FISHING_STATES.REELING;

    let sag = 0.06;
    let vibration = 0;
    if (snap.state === FISHING_STATES.WAITING) sag = 0.34;
    else if (snap.state === FISHING_STATES.CASTING) sag = 0.16;
    else if (snap.state === FISHING_STATES.BITING) {
      sag = 0.04;
      vibration = 0.85;
    } else if (snap.state === FISHING_STATES.REELING) {
      sag = Math.max(0.012, (1 - snap.tension) * 0.12);
      vibration = snap.fishPhase === 'thrashing' ? 0.65 + snap.tension * 0.5 : snap.tension * 0.3;
    }

    const surfaceY = this.getWaterHeight(
      this._bobberWorldPos.x,
      this._bobberWorldPos.z,
      this.elapsedTime
    );

    this.lineVisual.update(this._tipWorldPos, this._eyeletWorldPos, this.camera, {
      sag,
      tension: snap.state === FISHING_STATES.REELING ? snap.tension : 0,
      vibration,
      time: this.elapsedTime,
      waterY: surfaceY,
      inWater,
      waterContactPos: inWater
        ? new THREE.Vector3(this._bobberWorldPos.x, surfaceY, this._bobberWorldPos.z)
        : null,
    });
  }

  _hideActiveFish() {
    if (this.activeFishMesh) {
      this.activeFishMesh.visible = false;
      this.activeFishMesh = null;
    }
  }

  // ---- State machine event handlers ----

  _handleStateChange(snap) {
    if (snap.state === FISHING_STATES.IDLE) {
      this._hideActiveFish();
    }
    this._externalCallbacks.onStateChange?.(snap);
  }

  _handleCastStart(info) {
    this.audio.unlock();
    this.audio.playCastWhoosh();
    this._castStartPos.copy(this._tipWorldPos);
    this._castTargetPos.copy(this._computeLandingPoint(info.castPower));
    this._externalCallbacks.onCastStart?.({
      ...info,
      targetPosition: this._castTargetPos.clone(),
    });
  }

  _handleSplashdown(_info) {
    const surfacePos = this._castTargetPos.clone();
    surfacePos.y = this.getWaterHeight(surfacePos.x, surfacePos.z, this.elapsedTime);
    this.splashEffects.burst(surfacePos, 14, 0.9);
    this.onRipple?.(surfacePos.x, surfacePos.z, 1.0);
    this.audio.playPlop();
    this.idleRippleTimer = 0;
    this.fishShadows?.selectNearest(surfacePos);
  }

  _handleNibble(info) {
    this.nibbleImpulse = 1.0;
    const surfacePos = this._castTargetPos.clone();
    surfacePos.y = this.getWaterHeight(surfacePos.x, surfacePos.z, this.elapsedTime);
    this.onRipple?.(surfacePos.x, surfacePos.z, 0.58);
    this.splashEffects.burst(surfacePos, 5, 0.45);
    this.audio.playNibble();
    this._externalCallbacks.onNibble?.(info);
  }

  _handleBite(info) {
    const surfacePos = this._castTargetPos.clone();
    surfacePos.y = this.getWaterHeight(surfacePos.x, surfacePos.z, this.elapsedTime);
    this.splashEffects.burst(surfacePos, 24, 1.35);
    this.onRipple?.(surfacePos.x, surfacePos.z, 1.6);
    this.audio.playBiteAlert();
    this._externalCallbacks.onBite?.(info);
  }

  _handleCatch(record) {
    this._hideActiveFish();
    const fishObj = this.fishModels.get(record.species.id);
    if (fishObj) {
      this.activeFishMesh = fishObj;
      // Scale slightly by caught fish cm relative to species midpoint
      const midCm = (record.species.minCm + record.species.maxCm) * 0.5;
      const sizeScale = THREE.MathUtils.clamp(record.sizeCm / midCm, 0.85, 1.25) * 1.25;
      fishObj.scale.setScalar(sizeScale);

      this._fishLeapStart.copy(this._bobberWorldPos);
      this._fishLeapStart.y = this.waterY;

      // Showcase position hovers cleanly in center-left open frame, unobstructed by the right-angled rod
      this._fishShowcasePos
        .copy(this.anchorPosition)
        .addScaledVector(this.castDirection, 1.55);
      this._fishShowcasePos.x = -0.18;
      this._fishShowcasePos.y = this.waterY + 1.18;

      fishObj.position.copy(this._fishLeapStart);
      fishObj.visible = true;
    }

    const burstPos = this._bobberWorldPos.clone();
    burstPos.y = this.waterY;
    this.splashEffects.burst(burstPos, 30, 1.5);
    this.onRipple?.(burstPos.x, burstPos.z, 1.55);
    this.audio.playCatchFanfare();
    this._externalCallbacks.onCatch?.(record);
  }

  _handleResult(result) {
    if (
      result.outcome === 'missed' ||
      result.outcome === 'early_pull' ||
      result.outcome === 'escaped_tension' ||
      result.outcome === 'escaped_slack'
    ) {
      this.audio.playMissOrEscape();
      this.fishShadows?.spookAttracted(this._bobberWorldPos);
      this.onRipple?.(this._bobberWorldPos.x, this._bobberWorldPos.z, 0.85);
    }
    this._externalCallbacks.onResult?.(result);
  }

  // ---- Input & lifecycle binding (Mouse, Touch, Keyboard, Visibility) ----

  _createInputHandlers() {
    const onPointerDown = (e) => {
      // Only respond to primary mouse button or touch/pen contact
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.audio.unlock();
      if (this.domElement?.setPointerCapture) {
        try {
          this.domElement.setPointerCapture(e.pointerId);
        } catch (_err) {
          // Ignore synthetic or non-capturable pointer events
        }
      }
      this.machine.pressInput(`ptr:${e.pointerId}`);
    };

    const onPointerUp = (e) => {
      if (this.domElement?.releasePointerCapture) {
        try {
          if (this.domElement.hasPointerCapture?.(e.pointerId)) {
            this.domElement.releasePointerCapture(e.pointerId);
          }
        } catch (_err) {
          // Ignore if already released
        }
      }
      this.machine.releaseInput(`ptr:${e.pointerId}`);
    };

    const onPointerCancel = () => {
      this.machine.releaseAllInputs();
    };

    const onKeyDown = (e) => {
      if (e.repeat) return;
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      this.audio.unlock();
      this.machine.pressInput(`key:${e.code}`);
    };

    const onKeyUp = (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      this.machine.releaseInput(`key:${e.code}`);
    };

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.suspend('interrupted_background');
      }
    };

    const onWindowBlur = () => {
      // Release any stuck held buttons/keys when window loses focus
      if (
        this.machine.state === FISHING_STATES.BITING ||
        this.machine.state === FISHING_STATES.REELING
      ) {
        this.suspend('interrupted_background');
      } else {
        this.machine.releaseAllInputs();
      }
    };

    return {
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      onKeyDown,
      onKeyUp,
      onVisibilityChange,
      onWindowBlur,
    };
  }

  _bindInputListeners() {
    if (this._listenersBound || typeof window === 'undefined') return;
    const h = this._boundHandlers;
    if (this.domElement) {
      this.domElement.addEventListener('pointerdown', h.onPointerDown);
      this.domElement.addEventListener('pointercancel', h.onPointerCancel);
    }
    window.addEventListener('pointerup', h.onPointerUp);
    window.addEventListener('keydown', h.onKeyDown);
    window.addEventListener('keyup', h.onKeyUp);
    window.addEventListener('blur', h.onWindowBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', h.onVisibilityChange);
    }
    this._listenersBound = true;
  }

  _unbindInputListeners() {
    if (!this._listenersBound || typeof window === 'undefined') return;
    const h = this._boundHandlers;
    if (this.domElement) {
      this.domElement.removeEventListener('pointerdown', h.onPointerDown);
      this.domElement.removeEventListener('pointercancel', h.onPointerCancel);
    }
    window.removeEventListener('pointerup', h.onPointerUp);
    window.removeEventListener('keydown', h.onKeyDown);
    window.removeEventListener('keyup', h.onKeyUp);
    window.removeEventListener('blur', h.onWindowBlur);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', h.onVisibilityChange);
    }
    this._listenersBound = false;
  }
}

export async function createFishingExperience(options) {
  const instance = new WillowDockFishing(options);
  await instance.init();
  return instance;
}
