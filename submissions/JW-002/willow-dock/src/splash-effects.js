import * as THREE from 'three';

const DROPLET_POOL_SIZE = 72;

/**
 * Pooled water splash droplets, expanding surface rings, and a diegetic 3D
 * golden exclamation spark (`!`) above the bobber when a fish strikes.
 * Zero per-frame runtime allocations.
 */
export class SplashEffects {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'FishingSplashEffects';

    // 1. Instanced splash droplets
    this.dropGeo = new THREE.SphereGeometry(0.024, 8, 6);
    this.dropMat = new THREE.MeshStandardMaterial({
      name: 'WaterDropletMat',
      color: 0xf4fbfc,
      emissive: 0x9adbd2,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.9,
    });

    this.dropletMesh = new THREE.InstancedMesh(this.dropGeo, this.dropMat, DROPLET_POOL_SIZE);
    this.dropletMesh.name = 'SplashDroplets';
    this.dropletMesh.frustumCulled = false;
    this.dropletMesh.renderOrder = 5;
    this.group.add(this.dropletMesh);

    this.drops = Array.from({ length: DROPLET_POOL_SIZE }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 0.6,
      scale: 1,
    }));
    this.dropCursor = 0;
    this._dummy = new THREE.Object3D();

    // Initialize hidden matrices
    this._dummy.scale.setScalar(0);
    this._dummy.updateMatrix();
    for (let i = 0; i < DROPLET_POOL_SIZE; i++) {
      this.dropletMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.dropletMesh.instanceMatrix.needsUpdate = true;

    // 2. Diegetic 3D exclamation alert (`!`) floating above bobber during bite
    this.alertGroup = new THREE.Group();
    this.alertGroup.name = 'BiteAlertSpark';
    this.alertGroup.visible = false;

    const alertMat = new THREE.MeshStandardMaterial({
      name: 'BiteAlertGoldMat',
      color: 0xffd15c,
      emissive: 0xf28c28,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      name: 'BiteAlertHaloMat',
      color: 0xfff6d4,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.alertBarGeo = new THREE.CapsuleGeometry(0.036, 0.16, 6, 12);
    const bar = new THREE.Mesh(this.alertBarGeo, alertMat);
    bar.position.y = 0.22;
    this.alertGroup.add(bar);

    this.alertDotGeo = new THREE.SphereGeometry(0.04, 10, 8);
    const dot = new THREE.Mesh(this.alertDotGeo, alertMat);
    dot.position.y = 0.05;
    this.alertGroup.add(dot);

    this.alertHaloGeo = new THREE.RingGeometry(0.22, 0.28, 28);
    this.alertHaloGeo.rotateX(-Math.PI / 2);
    this.alertHalo = new THREE.Mesh(this.alertHaloGeo, ringMat);
    this.alertHalo.position.y = -0.25;
    this.alertHalo.renderOrder = 4;
    this.alertGroup.add(this.alertHalo);

    this._alertMat = alertMat;
    this._alertRingMat = ringMat;
    this.group.add(this.alertGroup);

    // 3. Diegetic 3D cast landing target reticle on water surface during charging
    this.targetGroup = new THREE.Group();
    this.targetGroup.name = 'CastTargetReticle';
    this.targetGroup.visible = false;

    this.targetOuterGeo = new THREE.RingGeometry(0.28, 0.34, 36);
    this.targetOuterGeo.rotateX(-Math.PI / 2);
    this.targetOuterMat = new THREE.MeshBasicMaterial({
      name: 'CastReticleOuterMat',
      color: 0xfff7dc,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetOuter = new THREE.Mesh(this.targetOuterGeo, this.targetOuterMat);
    this.targetOuter.renderOrder = 4;
    this.targetGroup.add(this.targetOuter);

    this.targetInnerGeo = new THREE.RingGeometry(0.06, 0.11, 24);
    this.targetInnerGeo.rotateX(-Math.PI / 2);
    this.targetInnerMat = new THREE.MeshBasicMaterial({
      name: 'CastReticleInnerMat',
      color: 0xf4a835,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetInner = new THREE.Mesh(this.targetInnerGeo, this.targetInnerMat);
    this.targetInner.renderOrder = 4;
    this.targetGroup.add(this.targetInner);

    this.group.add(this.targetGroup);
  }

  burst(origin, count = 14, strength = 1.0) {
    for (let i = 0; i < count; i++) {
      const d = this.drops[this.dropCursor];
      this.dropCursor = (this.dropCursor + 1) % DROPLET_POOL_SIZE;

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const radialSpeed = (0.55 + Math.random() * 0.95) * strength;
      d.active = true;
      d.pos.set(
        origin.x + Math.cos(angle) * 0.05,
        origin.y + 0.03,
        origin.z + Math.sin(angle) * 0.05
      );
      d.vel.set(
        Math.cos(angle) * radialSpeed,
        (1.65 + Math.random() * 1.45) * strength,
        Math.sin(angle) * radialSpeed
      );
      d.life = 0;
      d.maxLife = 0.46 + Math.random() * 0.28;
      d.scale = (0.65 + Math.random() * 0.75) * Math.min(1.35, 0.7 + strength * 0.45);
    }
  }

  setCastTarget(visible, pos = null, power = 0.5, time = 0) {
    this.targetGroup.visible = visible;
    if (!visible || !pos) return;
    this.targetGroup.position.set(pos.x, pos.y + 0.025, pos.z);
    const pulse = 0.9 + Math.sin(time * 7.5) * 0.09 + power * 0.22;
    this.targetOuter.scale.setScalar(pulse);
    this.targetInner.scale.setScalar(1.15 - Math.sin(time * 7.5) * 0.12);
  }

  setBiteAlert(visible, pos = null, time = 0) {
    this.alertGroup.visible = visible;
    if (!visible || !pos) return;
    const bounce = Math.abs(Math.sin(time * 12)) * 0.12;
    this.alertGroup.position.set(pos.x, pos.y + 0.34 + bounce, pos.z);
    this.alertGroup.rotation.y = time * 2.4;
    const haloScale = 1 + ((time * 2.6) % 1) * 1.8;
    this.alertHalo.scale.setScalar(haloScale);
    this._alertRingMat.opacity = 0.78 * (1 - ((time * 2.6) % 1));
  }

  update(dt, waterY = 0) {
    let dirty = false;
    for (let i = 0; i < DROPLET_POOL_SIZE; i++) {
      const d = this.drops[i];
      if (!d.active) continue;
      dirty = true;
      d.life += dt;
      d.vel.y -= 7.8 * dt;
      d.pos.addScaledVector(d.vel, dt);

      if (d.life >= d.maxLife || d.pos.y < waterY - 0.08) {
        d.active = false;
        this._dummy.scale.setScalar(0);
      } else {
        const s = d.scale * (1 - d.life / d.maxLife);
        this._dummy.position.copy(d.pos);
        this._dummy.scale.set(s, s * 1.3, s);
      }
      this._dummy.updateMatrix();
      this.dropletMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (dirty) {
      this.dropletMesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.dropGeo.dispose();
    this.dropMat.dispose();
    this.alertBarGeo.dispose();
    this.alertDotGeo.dispose();
    this.alertHaloGeo.dispose();
    this._alertMat.dispose();
    this._alertRingMat.dispose();
    this.targetOuterGeo.dispose();
    this.targetOuterMat.dispose();
    this.targetInnerGeo.dispose();
    this.targetInnerMat.dispose();
  }
}
