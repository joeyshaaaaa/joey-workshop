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
import { buildFishCreel } from './assets/creel-geometry.js';
import { createBambooWeaveTexture } from './textures/procedural-textures.js';
import { FISH_CATALOG } from './fish-catalog.js';

const ROD_SEGMENT_NAMES = ['RodSeg1', 'RodSeg2', 'RodSeg3', 'RodSeg4', 'RodSeg5'];
const ROD_SEGMENT_WEIGHTS = [0.06, 0.13, 0.22, 0.31, 0.42];

/**
 * Portable Three.js Lakeside Fishing Component (JW-002 Willow Dock).
 *
 * Mounts cleanly into ANY Three.js Scene + Camera + Canvas without requiring
 * the preview UI or the bundled lakeside environment.
 * Supports:
 * - 7 real glTF 2.0 (.glb) assets (rod, bobber, woven fish creel, 4 fish species) with procedural fallback
 * - Left/right directional rod steering via mouse/touch drag or A/D / ArrowLeft/ArrowRight keys
 * - Interactive 3D woven fish creel on dock (raycast click/hover + animated lid)
 * - Living 3D submerged & distant leaping pond fish
 * - Safe visibilitychange/leaveShore recovery, fast QA hooks, and leak-free dispose()
 */
export class WillowDockFishing {
  constructor(options = {}) {
    if (!options.scene) throw new Error('WillowDockFishing requires { scene }.');
    if (!options.camera) throw new Error('WillowDockFishing requires { camera }.');

    this.scene = options.scene;
    this.camera = options.camera;
    this.domElement = options.domElement || null;

    this.waterY = options.waterY ?? 0;
    this.anchorPosition = (options.anchorPosition || new THREE.Vector3(0.76, 0.84, 2.18)).clone();
    this.creelPosition = options.creelPosition ? options.creelPosition.clone() : null;
    this.showCreel = options.showCreel ?? Boolean(options.creelPosition);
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
    this.onCreelInspect = typeof options.onCreelInspect === 'function' ? options.onCreelInspect : null;

    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'WillowDockFishingRig';
    this.scene.add(this.rootGroup);

    this.audio = new FishingAudioSynth(options.audioEnabled ?? true);
    this.lineVisual = new FishingLineVisual();
    this.rootGroup.add(this.lineVisual.group);

    this.splashEffects = new SplashEffects();
    this.rootGroup.add(this.splashEffects.group);

    // Living 3D submerged & distant leaping pond fish
    const shadowCenter = this.anchorPosition
      .clone()
      .addScaledVector(this.castDirection, (this.castRange.min + this.castRange.max) * 0.52);
    shadowCenter.y = this.waterY;
    this.fishShadows = this.showShadows
      ? new SubmergedFishShadows({
          waterY: this.waterY,
          center: shadowCenter,
          count: 4,
          onDistantSplash: (x, z, intensity) => {
            this.onRipple?.(x, z, intensity);
            this.splashEffects.burst(new THREE.Vector3(x, this.waterY, z), 9, 0.72);
          },
        })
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

    // Interactive 3D Fish Creel (`鱼篓`)
    this.creelMount = new THREE.Group();
    this.creelMount.name = 'FishCreelMount';
    if (this.creelPosition) this.creelMount.position.copy(this.creelPosition);
    this.creelMount.visible = false;
    this.rootGroup.add(this.creelMount);
    this.creelRoot = null;
    this.creelLidPivot = null;
    this._creelWeaveTexture = null;
    this._creelViewerOpen = false;
    this._creelHovered = false;
    this._creelLidAngle = 0;
    this._creelCelebrationTimer = 0;

    this.fishModels = new Map();
    this.activeFishMesh = null;
    this.assetSourceReport = { mode: 'uninitialized', loadedGlbs: [], fallbackProcedural: [] };

    // Animation, steering & world position trackers
    this.elapsedTime = 0;
    this.nibbleImpulse = 0;
    this.rodBendCurrent = 0.08;
    this.rodSideBendCurrent = 0;
    this.rodPitchCurrent = -1.06;
    this.rodYawCurrent = 0.12;
    this.thrashRippleTimer = 0;
    this.idleRippleTimer = 0;

    // Steering input accumulators (pointer drag + keyboard + external button override)
    this._inputPaused = false;
    this._dragPointerId = null;
    this._dragOriginX = 0;
    this._pointerSteer = 0;
    this._externalSteer = 0;
    this._keysLeft = false;
    this._keysRight = false;

    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();

    this._castStartPos = new THREE.Vector3();
    this._castTargetPos = new THREE.Vector3();
    this._bobberWorldPos = new THREE.Vector3();
    this._tipWorldPos = new THREE.Vector3();
    this._eyeletWorldPos = new THREE.Vector3();
    this._fishLeapStart = new THREE.Vector3();
    this._fishShowcasePos = new THREE.Vector3();
    this._mouthWorldPos = new THREE.Vector3();
    this._sideAxis = new THREE.Vector3()
      .crossVectors(this.castDirection, new THREE.Vector3(0, 1, 0))
      .normalize(); // +X (right side from angler facing castDirection)
    if (this._sideAxis.lengthSq() < 1e-4) this._sideAxis.set(1, 0, 0);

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

    // 1. Rod & Bobber
    this.rodRoot = await loadOrBuild('bamboo-rod.glb', () => buildBambooRod());
    this.rodMount.add(this.rodRoot);
    this.rodSegments = ROD_SEGMENT_NAMES.map((name) => this.rodRoot.getObjectByName(name)).filter(Boolean);
    this.rodTipNode = this.rodRoot.getObjectByName('RodTip') || this.rodRoot;
    this.reelCrankNode = this.rodRoot.getObjectByName('ReelCrank') || null;

    this.bobberRoot = await loadOrBuild('wooden-bobber.glb', () => buildWoodenBobber());
    this.bobberEyeletNode = this.bobberRoot.getObjectByName('LineEyelet') || this.bobberRoot;
    this.rootGroup.add(this.bobberRoot);

    // 2. Woven Bamboo Fish Creel (`fish-creel.glb`)
    if (this.showCreel) {
      this.creelRoot = await loadOrBuild('fish-creel.glb', () => buildFishCreel());
      this._creelWeaveTexture = createBambooWeaveTexture(4, 3);
      this.creelRoot.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          if (obj.name === 'CreelWovenBody' || obj.name === 'CreelLidCap') {
            obj.material.map = this._creelWeaveTexture;
            obj.material.color.setHex(0xffffff);
            obj.material.needsUpdate = true;
          }
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      this.creelLidPivot = this.creelRoot.getObjectByName('CreelLidPivot') || null;
      this.creelMount.add(this.creelRoot);
      this.creelMount.rotation.y = 0.42;
      this.creelMount.visible = true;
    }

    // 3. All 4 fish species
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
    if (this.showCreel) this.creelMount.visible = true;
    this._bindInputListeners();
    const snap = this.machine.start();
    this._positionStowedBobber();
    return snap;
  }

  enterShore() {
    return this.start();
  }

  leaveShore() {
    this._resetSteerInputs();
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
    this._resetSteerInputs();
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
    this._resetSteerInputs();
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

  setCreelOpen(open) {
    this._creelViewerOpen = Boolean(open);
    this._inputPaused = this._creelViewerOpen;
    if (this._inputPaused) {
      this._resetSteerInputs();
      this.machine.releaseAllInputs();
    }
  }

  setSteerInput(value) {
    this._externalSteer = Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
    this._syncCombinedSteer();
  }

  getSnapshot() {
    return {
      ...this.machine.getSnapshot(),
      assets: this.assetSourceReport,
      catchHistory: [...this.machine.catchHistory],
      resultHistory: [...this.machine.resultHistory],
      creelViewerOpen: this._creelViewerOpen,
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

    this._syncCombinedSteer();
    const snap = this.machine.step(dt);
    this.nibbleImpulse = Math.max(0, this.nibbleImpulse - dt * 4.5);

    this._updateRodAnimation(dt, snap);
    this._updateBobberAndFish(dt, snap);
    this._updateCreelAnimation(dt, snap);
    this._updateLineVisual(snap);

    this.splashEffects.update(dt, this.waterY);
    if (this.fishShadows) {
      this.fishShadows.update(dt, this.elapsedTime, snap.state, this._bobberWorldPos, snap.fishPhase);
    }

    return snap;
  }

  dispose() {
    if (this._disposed) return;
    this._resetSteerInputs();
    this._unbindInputListeners();
    this.machine.end('disposed');
    this.audio.dispose();
    this.lineVisual.dispose();
    this.splashEffects.dispose();
    if (this.fishShadows) this.fishShadows.dispose();
    if (this._creelWeaveTexture) {
      this._creelWeaveTexture.dispose();
      this._creelWeaveTexture = null;
    }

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

  _resetSteerInputs() {
    this._dragPointerId = null;
    this._pointerSteer = 0;
    this._externalSteer = 0;
    this._keysLeft = false;
    this._keysRight = false;
    this.machine.setSteer(0);
  }

  _syncCombinedSteer() {
    const keySteer = (this._keysRight ? 1 : 0) - (this._keysLeft ? 1 : 0);
    const combined =
      Math.abs(this._externalSteer) > 0.05
        ? this._externalSteer
        : keySteer !== 0
          ? keySteer
          : this._pointerSteer;
    this.machine.setSteer(combined);
  }

  _computeLandingPoint(power) {
    const dist = this.castRange.min + (this.castRange.max - this.castRange.min) * power;
    const target = this.anchorPosition.clone().addScaledVector(this.castDirection, dist);
    target.x = this.anchorPosition.x * 0.12 + this.castDirection.x * dist;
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

  _updateCreelAnimation(dt, snap) {
    if (!this.creelRoot || !this.creelLidPivot) return;

    if (this._creelCelebrationTimer > 0) {
      this._creelCelebrationTimer = Math.max(0, this._creelCelebrationTimer - dt);
    }

    let targetAngle = 0;
    if (this._creelViewerOpen) {
      targetAngle = -1.32;
    } else if (snap.state === FISHING_STATES.LANDED || this._creelCelebrationTimer > 0) {
      targetAngle = -1.15;
    } else if (this._creelHovered) {
      targetAngle = -0.32;
    }

    this._creelLidAngle = THREE.MathUtils.lerp(this._creelLidAngle, targetAngle, Math.min(1, dt * 8.5));
    this.creelLidPivot.rotation.x = this._creelLidAngle;

    // Gentle lively wiggle when creel holds caught fish
    const hasCatch = snap.totalCatches > 0;
    const wiggle = hasCatch ? Math.sin(this.elapsedTime * 3.1) * 0.015 : 0;
    this.creelRoot.rotation.z = wiggle;
  }

  _updateRodAnimation(dt, snap) {
    if (!this.rodRoot) return;

    let targetPitch = -1.06;
    let targetYaw = 0.12;
    let targetBend = 0.08;
    let targetSideBend = 0;

    const breathe = Math.sin(this.elapsedTime * 1.8) * 0.02;

    switch (snap.state) {
      case FISHING_STATES.IDLE:
        targetPitch = -1.06 + breathe;
        targetYaw = 0.12;
        targetBend = 0.08;
        break;

      case FISHING_STATES.CHARGING:
        targetPitch = -0.84 + snap.chargePower * 0.42;
        targetYaw = 0.18 + snap.chargePower * 0.14;
        targetBend = -0.18 * snap.chargePower;
        break;

      case FISHING_STATES.CASTING: {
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
          snap.fishPhase === 'thrashing'
            ? Math.sin(this.elapsedTime * 26) * 0.08
            : Math.sin(this.elapsedTime * 8) * 0.02;

        // Physically swing the rod LEFT or RIGHT following player steering!
        // Negative Z rotation tilts +Y rod toward +X (right), positive tilts toward -X (left).
        targetPitch = -0.86 - (1 - snap.tension) * 0.2 + (snap.isHolding ? 0.18 : 0);
        targetYaw = 0.12 - snap.rodSteer * 0.52 + thrashShake * 1.3;
        targetBend = 0.44 + snap.tension * 0.94 + Math.abs(thrashShake) * 0.24;

        // True 3D lateral bamboo bow bending toward the fighting fish opposite the player's steer!
        targetSideBend = (snap.rodSteer * 0.55 - snap.fishLateralPos * 0.72) * (0.45 + snap.tension * 0.75);

        if (this.reelCrankNode && snap.isHolding) {
          this.reelCrankNode.rotation.x -= dt * (11 + snap.tension * 5);
          this.audio.playReelTick(snap.tension);
        }
        break;
      }

      case FISHING_STATES.LANDED:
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
    this.rodSideBendCurrent = THREE.MathUtils.lerp(
      this.rodSideBendCurrent,
      targetSideBend,
      Math.min(1, dt * 11)
    );

    this.rodRoot.rotation.x = this.rodPitchCurrent;
    this.rodRoot.rotation.z = this.rodYawCurrent;

    // Distribute 3D parabolic forward + lateral bend across the 5 bamboo joints
    for (let i = 0; i < this.rodSegments.length; i++) {
      this.rodSegments[i].rotation.x = -this.rodBendCurrent * ROD_SEGMENT_WEIGHTS[i];
      this.rodSegments[i].rotation.z = this.rodSideBendCurrent * ROD_SEGMENT_WEIGHTS[i];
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
      nearShorePoint.x = 0;
      const t = snap.reelProgress;

      // Drive lateral water drag directly from the fish's real left/right run (`fishLateralPos`)!
      const jitter =
        snap.fishPhase === 'thrashing' ? Math.sin(this.elapsedTime * 15) * 0.18 : Math.sin(this.elapsedTime * 5) * 0.06;
      const lateralMeters = snap.fishLateralPos * 1.95 + jitter;

      this._bobberWorldPos.lerpVectors(this._castTargetPos, nearShorePoint, t);
      this._bobberWorldPos.addScaledVector(this._sideAxis, lateralMeters);

      const waveY = this.getWaterHeight(this._bobberWorldPos.x, this._bobberWorldPos.z, this.elapsedTime);
      const dip = snap.fishPhase === 'thrashing' ? -0.12 : -0.045;
      this._bobberWorldPos.y = waveY + dip;

      this.bobberRoot.position.copy(this._bobberWorldPos);
      this.bobberRoot.rotation.set(0.55 + snap.tension * 0.35, 0, -snap.fishLateralPos * 0.65);

      this.thrashRippleTimer += dt;
      const interval = snap.fishPhase === 'thrashing' ? 0.2 : 0.5;
      if (this.thrashRippleTimer >= interval) {
        this.thrashRippleTimer = 0;
        const surfacePos = new THREE.Vector3(this._bobberWorldPos.x, waveY, this._bobberWorldPos.z);
        this.onRipple?.(surfacePos.x, surfacePos.z, snap.fishPhase === 'thrashing' ? 1.15 : 0.55);
        if (snap.fishPhase === 'thrashing') {
          this.splashEffects.burst(surfacePos, 9, 0.88);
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
      fish.position.y += Math.sin(this.elapsedTime * 3.8) * 0.055;
      fish.rotation.y = Math.PI * 0.35 + Math.sin(this.elapsedTime * 1.8) * 0.34;
      fish.rotation.x = Math.sin(this.elapsedTime * 4.5) * 0.08;
      fish.rotation.z = Math.sin(this.elapsedTime * 7.5) * 0.09;
    } else {
      fish.rotation.y = Math.PI * 0.35;
      fish.rotation.x = (0.5 - t) * 1.3;
      fish.rotation.z = Math.sin(this.elapsedTime * 18) * 0.2;
    }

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

  _hitTestCreel(clientX, clientY) {
    if (!this.creelRoot || !this.creelMount.visible || !this.domElement) return false;
    const rect = this.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this._ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this._raycaster.intersectObject(this.creelMount, true);
    return hits.length > 0;
  }

  // ---- State machine event handlers ----

  _handleStateChange(snap) {
    if (snap.state === FISHING_STATES.IDLE) {
      this._hideActiveFish();
      this._pointerSteer = 0;
      this._externalSteer = 0;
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
    this._creelCelebrationTimer = 2.4;
    const fishObj = this.fishModels.get(record.species.id);
    if (fishObj) {
      this.activeFishMesh = fishObj;
      const midCm = (record.species.minCm + record.species.maxCm) * 0.5;
      const sizeScale = THREE.MathUtils.clamp(record.sizeCm / midCm, 0.85, 1.25) * 1.28;
      fishObj.scale.setScalar(sizeScale);

      this._fishLeapStart.copy(this._bobberWorldPos);
      this._fishLeapStart.y = this.waterY;

      this._fishShowcasePos
        .copy(this.anchorPosition)
        .addScaledVector(this.castDirection, 1.55);
      this._fishShowcasePos.x = -0.16;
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

  // ---- Input & lifecycle binding (Mouse, Touch Drag, Keyboard A/D/Arrows, Raycast Creel, Visibility) ----

  _createInputHandlers() {
    const onPointerDown = (e) => {
      if (this._inputPaused) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Allow clicking/tapping the 3D woven fish creel directly on the bridge when not mid-fight!
      if (
        this.onCreelInspect &&
        (this.machine.state === FISHING_STATES.IDLE || this.machine.state === FISHING_STATES.LANDED) &&
        this._hitTestCreel(e.clientX, e.clientY)
      ) {
        this.audio.unlock();
        this.onCreelInspect([...this.machine.catchHistory]);
        return;
      }

      this.audio.unlock();
      if (this.domElement?.setPointerCapture) {
        try {
          this.domElement.setPointerCapture(e.pointerId);
        } catch (_err) {
          // Ignore synthetic pointer events
        }
      }
      this._dragPointerId = e.pointerId;
      this._dragOriginX = e.clientX;
      this.machine.pressInput(`ptr:${e.pointerId}`);
    };

    const onPointerMove = (e) => {
      if (this._inputPaused) return;

      // Hover feedback on 3D fish creel when idle
      if (
        this.showCreel &&
        e.pointerType === 'mouse' &&
        (this.machine.state === FISHING_STATES.IDLE || this.machine.state === FISHING_STATES.LANDED)
      ) {
        const hit = this._hitTestCreel(e.clientX, e.clientY);
        this._creelHovered = hit;
        if (this.domElement) {
          this.domElement.title = hit ? '点击查看 3D 鱼篓与渔获图鉴' : '';
        }
      } else {
        this._creelHovered = false;
      }

      // Horizontal left/right rod drag steering while holding or fighting a fish
      if (this.machine.state === FISHING_STATES.REELING) {
        if (this._dragPointerId === e.pointerId) {
          const span = Math.max(85, Math.min(180, window.innerWidth * 0.24));
          this._pointerSteer = THREE.MathUtils.clamp((e.clientX - this._dragOriginX) / span, -1, 1);
          this._syncCombinedSteer();
        } else if (e.pointerType === 'mouse' && this._dragPointerId === null && this.domElement) {
          // Subtle cursor lean on desktop even when resting tension between pulls!
          const rect = this.domElement.getBoundingClientRect();
          if (rect.width > 0) {
            const norm = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this._pointerSteer = THREE.MathUtils.clamp(norm * 1.15, -1, 1);
            this._syncCombinedSteer();
          }
        }
      }
    };

    const onPointerUp = (e) => {
      if (this.domElement?.releasePointerCapture) {
        try {
          if (this.domElement.hasPointerCapture?.(e.pointerId)) {
            this.domElement.releasePointerCapture(e.pointerId);
          }
        } catch (_err) {
          // Ignore
        }
      }
      if (this._dragPointerId === e.pointerId) {
        this._dragPointerId = null;
        this._pointerSteer = 0;
        this._syncCombinedSteer();
      }
      this.machine.releaseInput(`ptr:${e.pointerId}`);
    };

    const onPointerCancel = () => {
      this._resetSteerInputs();
      this.machine.releaseAllInputs();
    };

    const onKeyDown = (e) => {
      if (this._inputPaused) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this._keysLeft = true;
        this._syncCombinedSteer();
        return;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this._keysRight = true;
        this._syncCombinedSteer();
        return;
      }

      if (e.repeat) return;
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      e.preventDefault();
      this.audio.unlock();
      this.machine.pressInput(`key:${e.code}`);
    };

    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this._keysLeft = false;
        this._syncCombinedSteer();
        return;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this._keysRight = false;
        this._syncCombinedSteer();
        return;
      }
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      this.machine.releaseInput(`key:${e.code}`);
    };

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.suspend('interrupted_background');
      }
    };

    const onWindowBlur = () => {
      this._resetSteerInputs();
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
      onPointerMove,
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
    window.addEventListener('pointermove', h.onPointerMove);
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
    window.removeEventListener('pointermove', h.onPointerMove);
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
