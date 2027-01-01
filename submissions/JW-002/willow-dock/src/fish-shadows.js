import * as THREE from 'three';

/**
 * Translucent submerged fish silhouettes swimming beneath the water surface.
 * When a bobber splashes down, the closest shadow notices, glides toward the float,
 * nudges it during nibbles, and circles during biting/reeling — giving players instant
 * visual anticipation without reading instructions.
 */
export class SubmergedFishShadows {
  constructor(options = {}) {
    this.waterY = options.waterY ?? 0;
    this.center = (options.center || new THREE.Vector3(0, 0, -4.6)).clone();
    this.group = new THREE.Group();
    this.group.name = 'SubmergedFishShadows';

    // Silhouette shape (body + swishing tail)
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0, 0.24);
    bodyShape.quadraticCurveTo(0.085, 0.14, 0.062, -0.08);
    bodyShape.quadraticCurveTo(0.024, -0.22, 0.09, -0.34);
    bodyShape.quadraticCurveTo(0, -0.27, -0.09, -0.34);
    bodyShape.quadraticCurveTo(-0.024, -0.22, -0.062, -0.08);
    bodyShape.quadraticCurveTo(-0.085, 0.14, 0, 0.24);

    this.shadowGeo = new THREE.ShapeGeometry(bodyShape, 12);
    this.shadowGeo.rotateX(-Math.PI / 2);

    this.shadowMat = new THREE.MeshBasicMaterial({
      name: 'FishShadowMat',
      color: 0x0b2d30,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    const count = options.count ?? 4;
    this.shadows = [];
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.shadowGeo, this.shadowMat);
      mesh.name = `FishShadow_${i + 1}`;
      const angle = (Math.PI * 2 * i) / count;
      const radius = 1.9 + (i % 2) * 1.15;
      const scale = 0.85 + (i % 3) * 0.24;
      mesh.scale.setScalar(scale);
      mesh.position.set(
        this.center.x + Math.cos(angle) * radius,
        this.waterY - 0.12,
        this.center.z + Math.sin(angle) * (radius * 0.72)
      );
      this.group.add(mesh);

      this.shadows.push({
        mesh,
        baseAngle: angle,
        orbitRadius: radius,
        orbitSpeed: (0.22 + i * 0.06) * (i % 2 === 0 ? 1 : -1),
        heading: angle + Math.PI / 2,
        spookTimer: 0,
        spookDir: new THREE.Vector2(1, -1),
      });
    }

    this.attractedIndex = 0;
  }

  spookAttracted(awayFromPos) {
    const s = this.shadows[this.attractedIndex];
    if (!s) return;
    s.spookTimer = 1.6;
    const dx = s.mesh.position.x - awayFromPos.x;
    const dz = s.mesh.position.z - awayFromPos.z;
    const len = Math.hypot(dx, dz) || 1;
    s.spookDir.set(dx / len, dz / len);
  }

  selectNearest(targetPos) {
    let bestIdx = 0;
    let bestDist = Infinity;
    this.shadows.forEach((s, i) => {
      const d = Math.hypot(s.mesh.position.x - targetPos.x, s.mesh.position.z - targetPos.z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    this.attractedIndex = bestIdx;
  }

  update(dt, time, state, bobberPos, fishPhase = 'calm') {
    const attract =
      state === 'waiting' || state === 'biting' || state === 'reeling';

    this.shadows.forEach((s, idx) => {
      const mesh = s.mesh;
      const isAttracted = attract && idx === this.attractedIndex;

      let targetX;
      let targetZ;
      let speed = 1.2;

      if (s.spookTimer > 0) {
        s.spookTimer = Math.max(0, s.spookTimer - dt);
        targetX = mesh.position.x + s.spookDir.x * 3.6;
        targetZ = mesh.position.z + s.spookDir.y * 3.6;
        speed = 4.6;
      } else if (isAttracted && bobberPos) {
        if (state === 'waiting') {
          // Approach bobber gracefully and hover slightly behind it
          const circleR = 0.55;
          targetX = bobberPos.x + Math.cos(time * 1.15) * circleR;
          targetZ = bobberPos.z + Math.sin(time * 1.15) * circleR;
          speed = 1.9;
        } else if (state === 'biting') {
          targetX = bobberPos.x;
          targetZ = bobberPos.z;
          speed = 4.2;
        } else {
          // Reeling: dart side-to-side under bobber when thrashing
          const sway = fishPhase === 'thrashing' ? Math.sin(time * 14) * 0.42 : Math.sin(time * 4) * 0.14;
          targetX = bobberPos.x + sway;
          targetZ = bobberPos.z - 0.18;
          speed = 5.4;
        }
      } else {
        s.baseAngle += s.orbitSpeed * dt;
        targetX = this.center.x + Math.cos(s.baseAngle) * s.orbitRadius;
        targetZ = this.center.z + Math.sin(s.baseAngle) * (s.orbitRadius * 0.72);
        speed = 1.1;
      }

      const dx = targetX - mesh.position.x;
      const dz = targetZ - mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.02) {
        const step = Math.min(dist, speed * dt);
        mesh.position.x += (dx / dist) * step;
        mesh.position.z += (dz / dist) * step;
        const desiredHeading = Math.atan2(dx, dz);
        s.heading = lerpAngle(s.heading, desiredHeading, Math.min(1, dt * 6));
      }

      // Gentle swimming tail wiggle
      const wiggleRate = isAttracted && state === 'reeling' ? 16 : 5.2;
      mesh.rotation.y = s.heading + Math.sin(time * wiggleRate + idx * 1.7) * 0.08;
      mesh.position.y = this.waterY - 0.11;
    });
  }

  dispose() {
    this.shadowGeo.dispose();
    this.shadowMat.dispose();
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
