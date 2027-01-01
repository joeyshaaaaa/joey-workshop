import * as THREE from 'three';

const SEGMENTS = 26;
const HALF_WIDTH_DEFAULT = 0.0046;

/**
 * Dynamic catenary-to-taut fishing line rendered as a crisp camera-billboarded ribbon
 * (immune to WebGL 1px lineWidth cap across macOS/Safari/Retina screens),
 * plus an underwater leader segment and surface meniscus ring so line-to-water contact is clear.
 */
export class FishingLineVisual {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'FishingLineGroup';

    // Ribbon mesh (SEGMENTS + 1 points -> 2 vertices per point)
    const vertCount = (SEGMENTS + 1) * 2;
    this.positions = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < SEGMENTS; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.ribbonGeo = new THREE.BufferGeometry();
    this.ribbonGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.ribbonGeo.setIndex(indices);

    this.ribbonMat = new THREE.MeshBasicMaterial({
      name: 'FishingLineMat',
      color: 0xfaf6ea,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });

    this.ribbonMesh = new THREE.Mesh(this.ribbonGeo, this.ribbonMat);
    this.ribbonMesh.name = 'FishingLineRibbon';
    this.ribbonMesh.frustumCulled = false;
    this.ribbonMesh.renderOrder = 5;
    this.group.add(this.ribbonMesh);

    // Subtle underwater leader descending straight from bobber into pond
    this.leaderGeo = new THREE.CylinderGeometry(0.0022, 0.0018, 0.42, 6);
    this.leaderMat = new THREE.MeshBasicMaterial({
      name: 'UnderwaterLeaderMat',
      color: 0xdff5f0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.leaderMesh = new THREE.Mesh(this.leaderGeo, this.leaderMat);
    this.leaderMesh.name = 'UnderwaterLeader';
    this.leaderMesh.renderOrder = 1;
    this.leaderMesh.visible = false;
    this.group.add(this.leaderMesh);

    // Subtle crisp water-surface meniscus contact ring right around the bobber entry point
    this.meniscusGeo = new THREE.RingGeometry(0.056, 0.095, 28);
    this.meniscusGeo.rotateX(-Math.PI / 2);
    this.meniscusMat = new THREE.MeshBasicMaterial({
      name: 'WaterMeniscusRingMat',
      color: 0xf4fbff,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.meniscusMesh = new THREE.Mesh(this.meniscusGeo, this.meniscusMat);
    this.meniscusMesh.name = 'WaterContactMeniscus';
    this.meniscusMesh.renderOrder = 4;
    this.meniscusMesh.visible = false;
    this.group.add(this.meniscusMesh);

    // Reusable scratch vectors (zero per-frame heap churn)
    this._pts = Array.from({ length: SEGMENTS + 1 }, () => new THREE.Vector3());
    this._tangent = new THREE.Vector3();
    this._toCam = new THREE.Vector3();
    this._side = new THREE.Vector3();
    this._baseColor = new THREE.Color(0xfaf6ea);
    this._warnColor = new THREE.Color(0xf5a623);
    this._dangerColor = new THREE.Color(0xe6492d);
  }

  /**
   * Update the 3D fishing line from rod tip to bobber/fish eyelet.
   *
   * @param {THREE.Vector3} startPos - World position of rod tip
   * @param {THREE.Vector3} endPos - World position of bobber LineEyelet or fish MouthAnchor
   * @param {THREE.Camera} camera - Active camera for clean ribbon width facing
   * @param {object} opts - { sag, tension, vibration, time, waterY, inWater, waterContactPos }
   */
  update(startPos, endPos, camera, opts = {}) {
    const sag = opts.sag ?? 0.25;
    const tension = opts.tension ?? 0;
    const vibration = opts.vibration ?? 0;
    const time = opts.time ?? 0;
    const waterY = opts.waterY ?? 0;
    const inWater = Boolean(opts.inWater);

    // Diegetic color feedback: warm ivory -> amber -> coral when tension approaches snap
    if (tension > 0.72) {
      const k = Math.min(1, (tension - 0.72) / 0.28);
      this.ribbonMat.color.copy(this._warnColor).lerp(this._dangerColor, k);
    } else if (tension > 0.42) {
      const k = (tension - 0.42) / 0.3;
      this.ribbonMat.color.copy(this._baseColor).lerp(this._warnColor, k);
    } else {
      this.ribbonMat.color.copy(this._baseColor);
    }

    const halfW = HALF_WIDTH_DEFAULT * (1 + tension * 0.48);

    // Compute catenary curve points clamped slightly above water surface when floating
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      const p = this._pts[i];
      p.lerpVectors(startPos, endPos, t);

      // Parabolic catenary droop peaking in the middle (sin(pi * t))
      const droop = Math.sin(Math.PI * t) * sag;
      p.y -= droop;

      // Subtle lateral line tremor during bite/reeling tension
      if (vibration > 0.001) {
        const wave = Math.sin(t * Math.PI * 5 + time * 42) * Math.sin(Math.PI * t);
        p.x += wave * vibration * 0.025;
      }

      // Prevent slack mid-line from slicing below water before reaching the bobber
      if (inWater && i < SEGMENTS && p.y < waterY + 0.015) {
        p.y = waterY + 0.015;
      }
    }

    const camPos = camera ? camera.position : new THREE.Vector3(0, 3, 6);
    for (let i = 0; i <= SEGMENTS; i++) {
      const p = this._pts[i];
      const prev = this._pts[Math.max(0, i - 1)];
      const next = this._pts[Math.min(SEGMENTS, i + 1)];
      this._tangent.subVectors(next, prev);
      if (this._tangent.lengthSq() < 1e-8) {
        this._tangent.set(0, -1, 0);
      } else {
        this._tangent.normalize();
      }

      this._toCam.subVectors(camPos, p).normalize();
      this._side.crossVectors(this._tangent, this._toCam);
      if (this._side.lengthSq() < 1e-6) {
        this._side.set(1, 0, 0);
      } else {
        this._side.normalize();
      }
      this._side.multiplyScalar(halfW);

      const idx = i * 6;
      this.positions[idx] = p.x - this._side.x;
      this.positions[idx + 1] = p.y - this._side.y;
      this.positions[idx + 2] = p.z - this._side.z;
      this.positions[idx + 3] = p.x + this._side.x;
      this.positions[idx + 4] = p.y + this._side.y;
      this.positions[idx + 5] = p.z + this._side.z;
    }

    this.ribbonGeo.attributes.position.needsUpdate = true;

    // Water-entry visual cue (meniscus ring + submerged leader below bobber)
    if (inWater && opts.waterContactPos) {
      const wp = opts.waterContactPos;
      this.meniscusMesh.visible = true;
      this.meniscusMesh.position.set(wp.x, wp.y + 0.014, wp.z);
      const pulse = 1 + Math.sin(time * 3.8) * 0.1 + tension * 0.35;
      this.meniscusMesh.scale.setScalar(pulse);
      this.meniscusMat.opacity = 0.44 + tension * 0.25;

      this.leaderMesh.visible = true;
      this.leaderMesh.position.set(wp.x, wp.y - 0.22, wp.z);
    } else {
      this.meniscusMesh.visible = false;
      this.leaderMesh.visible = false;
    }
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  dispose() {
    this.ribbonGeo.dispose();
    this.ribbonMat.dispose();
    this.leaderGeo.dispose();
    this.leaderMat.dispose();
    this.meniscusGeo.dispose();
    this.meniscusMat.dispose();
  }
}
