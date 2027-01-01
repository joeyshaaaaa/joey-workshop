import * as THREE from 'three';

/**
 * Builds a sleek, lightweight articulated 3D swimming fish mesh (fusiform 3D body + dorsal fin +
 * articulated TailPivot + pectoral fins) used both for clear-water cruising fish near the pier
 * AND distant leaping fish across the far blue lake!
 */
function createLivingSwimmerMesh(bodyColorHex, finColorHex, scale = 1.0) {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColorHex,
    roughness: 0.3,
    metalness: 0.14,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: finColorHex,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });

  // Sculpted 3D fusiform swimmer body facing +Z
  const pts = [
    new THREE.Vector2(0.002, 0.24),
    new THREE.Vector2(0.036, 0.17),
    new THREE.Vector2(0.056, 0.07),
    new THREE.Vector2(0.052, -0.04),
    new THREE.Vector2(0.032, -0.15),
    new THREE.Vector2(0.012, -0.24),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 14);
  bodyGeo.rotateX(Math.PI / 2);
  bodyGeo.scale(0.72, 1.05, 1.0);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  root.add(body);

  // Dorsal fin
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.06, 0);
  dorsalShape.quadraticCurveTo(0.01, 0.065, -0.09, 0.038);
  dorsalShape.lineTo(-0.11, 0);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ShapeGeometry(dorsalShape);
  dorsalGeo.rotateY(-Math.PI / 2);
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(0, 0.048, 0.01);
  root.add(dorsal);

  // Articulated swishing tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.name = 'SwimmerTail';
  tailPivot.position.set(0, 0, -0.23);
  root.add(tailPivot);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.014);
  tailShape.quadraticCurveTo(-0.08, 0.075, -0.14, 0.072);
  tailShape.quadraticCurveTo(-0.085, 0, -0.14, -0.072);
  tailShape.quadraticCurveTo(-0.08, -0.075, 0, -0.014);
  tailShape.closePath();
  const tailGeo = new THREE.ShapeGeometry(tailShape);
  tailGeo.rotateY(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tail);

  // Pectoral fins
  const pecGeo = new THREE.CircleGeometry(0.042, 8, 0, Math.PI);
  pecGeo.rotateX(-Math.PI / 2);
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(pecGeo, finMat);
    fin.position.set(side * 0.036, -0.012, 0.05);
    fin.rotation.y = side * 0.65;
    root.add(fin);
  }

  root.scale.setScalar(scale);
  return { root, tailPivot };
}

/**
 * Living 3D pond fish system:
 * 1) 4 articulated 3D near/mid-lake fish cruising beneath the crystal blue surface
 *    that notice the bobber, swim over, nibble, and dart left/right during reeling.
 * 2) 3 distant scenic fish cruising across the far blue lake that periodically leap
 *    out of the water in shimmering sunlit arcs with splash ripples!
 */
export class SubmergedFishShadows {
  constructor(options = {}) {
    this.waterY = options.waterY ?? 0;
    this.center = (options.center || new THREE.Vector3(0, 0, -4.6)).clone();
    this.onDistantSplash = typeof options.onDistantSplash === 'function' ? options.onDistantSplash : null;
    this.group = new THREE.Group();
    this.group.name = 'LivingPondFish';

    // 1. Four interactive 3D near-lake fish visible clearly through translucent blue water
    const nearPalettes = [
      { body: 0xd98a26, fin: 0xf4be4b, scale: 1.08 }, // Golden carp glimpse
      { body: 0x266c69, fin: 0x99b974, scale: 0.96 }, // Jade perch
      { body: 0xd95638, fin: 0xf7e7d4, scale: 1.16 }, // Sunset koi glimpse
      { body: 0x3b6ca8, fin: 0x9fc2e6, scale: 0.9 },  // Moonlit dace
    ];

    const count = options.count ?? 4;
    this.shadows = [];
    for (let i = 0; i < count; i++) {
      const p = nearPalettes[i % nearPalettes.length];
      const { root, tailPivot } = createLivingSwimmerMesh(p.body, p.fin, p.scale);
      root.name = `PondFish_${i + 1}`;
      root.renderOrder = 1;

      const angle = (Math.PI * 2 * i) / count;
      const radius = 1.9 + (i % 2) * 1.15;
      root.position.set(
        this.center.x + Math.cos(angle) * radius,
        this.waterY - 0.19,
        this.center.z + Math.sin(angle) * (radius * 0.72)
      );
      this.group.add(root);

      this.shadows.push({
        mesh: root,
        tailPivot,
        baseAngle: angle,
        orbitRadius: radius,
        orbitSpeed: (0.24 + i * 0.06) * (i % 2 === 0 ? 1 : -1),
        heading: angle + Math.PI / 2,
        spookTimer: 0,
        spookDir: new THREE.Vector2(1, -1),
      });
    }

    // 2. Three distant ambient leaping lake fish across far blue water (z = -8.5 .. -13.5)
    const distantSpecs = [
      { cx: -4.2, cz: -9.6, rx: 2.2, rz: 1.3, body: 0xf0a629, fin: 0xffd268, scale: 1.22, nextLeap: 2.4 },
      { cx: 3.9, cz: -11.4, rx: 2.6, rz: 1.5, body: 0xee623b, fin: 0xfaf0df, scale: 1.28, nextLeap: 5.1 },
      { cx: -0.6, cz: -13.2, rx: 3.0, rz: 1.4, body: 0x6296d6, fin: 0xd8ecff, scale: 1.15, nextLeap: 7.8 },
    ];
    this.distantFish = distantSpecs.map((spec, idx) => {
      const { root, tailPivot } = createLivingSwimmerMesh(spec.body, spec.fin, spec.scale);
      root.name = `DistantLakeFish_${idx + 1}`;
      root.renderOrder = 1;
      this.group.add(root);
      return {
        mesh: root,
        tailPivot,
        ...spec,
        phase: idx * 2.1,
        leaping: false,
        leapT: 0,
        leapDuration: 1.05,
        leapStart: new THREE.Vector3(),
        leapEnd: new THREE.Vector3(),
        leapTimer: spec.nextLeap,
      };
    });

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
    const attract = state === 'waiting' || state === 'biting' || state === 'reeling';

    // 1. Update near/mid-lake interactive 3D swimming fish
    this.shadows.forEach((s, idx) => {
      const mesh = s.mesh;
      const isAttracted = attract && idx === this.attractedIndex;

      let targetX;
      let targetZ;
      let targetY = this.waterY - 0.19;
      let speed = 1.25;

      if (s.spookTimer > 0) {
        s.spookTimer = Math.max(0, s.spookTimer - dt);
        targetX = mesh.position.x + s.spookDir.x * 3.8;
        targetZ = mesh.position.z + s.spookDir.y * 3.8;
        speed = 4.8;
      } else if (isAttracted && bobberPos) {
        if (state === 'waiting') {
          const circleR = 0.52;
          targetX = bobberPos.x + Math.cos(time * 1.15) * circleR;
          targetZ = bobberPos.z + Math.sin(time * 1.15) * circleR;
          targetY = this.waterY - 0.16;
          speed = 1.95;
        } else if (state === 'biting') {
          targetX = bobberPos.x;
          targetZ = bobberPos.z;
          targetY = this.waterY - 0.11;
          speed = 4.4;
        } else {
          // Reeling: swim visibly just beneath the churning bobber wake
          const sway = fishPhase === 'thrashing' ? Math.sin(time * 14) * 0.32 : Math.sin(time * 5) * 0.12;
          targetX = bobberPos.x + sway;
          targetZ = bobberPos.z - 0.16;
          targetY = this.waterY - (fishPhase === 'thrashing' ? 0.08 : 0.15);
          speed = 6.2;
        }
      } else {
        s.baseAngle += s.orbitSpeed * dt;
        targetX = this.center.x + Math.cos(s.baseAngle) * s.orbitRadius;
        targetZ = this.center.z + Math.sin(s.baseAngle) * (s.orbitRadius * 0.72);
        speed = 1.15;
      }

      const dx = targetX - mesh.position.x;
      const dz = targetZ - mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.02) {
        const step = Math.min(dist, speed * dt);
        mesh.position.x += (dx / dist) * step;
        mesh.position.z += (dz / dist) * step;
        const desiredHeading = Math.atan2(dx, dz);
        s.heading = lerpAngle(s.heading, desiredHeading, Math.min(1, dt * 6.5));
      }

      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, Math.min(1, dt * 6));
      const wiggleRate = isAttracted && state === 'reeling' ? 18 : 6.4;
      mesh.rotation.y = s.heading + Math.sin(time * wiggleRate + idx * 1.7) * 0.07;
      mesh.rotation.x = 0;
      if (s.tailPivot) {
        s.tailPivot.rotation.y = Math.sin(time * wiggleRate + idx * 1.7) * 0.44;
      }
    });

    // 2. Update distant ambient swimming & leaping lake fish
    this.distantFish.forEach((df, idx) => {
      if (df.leaping) {
        df.leapT += dt / df.leapDuration;
        if (df.leapT >= 1) {
          df.leaping = false;
          df.leapTimer = 4.5 + idx * 2.1 + Math.random() * 3.8;
          df.mesh.position.set(df.leapEnd.x, this.waterY - 0.22, df.leapEnd.z);
          df.mesh.rotation.x = 0;
          df.mesh.renderOrder = 1;
          this.onDistantSplash?.(df.leapEnd.x, df.leapEnd.z, 0.95);
        } else {
          const t = df.leapT;
          df.mesh.position.lerpVectors(df.leapStart, df.leapEnd, t);
          const arcY = Math.sin(t * Math.PI) * 0.82 - 0.14;
          df.mesh.position.y = this.waterY + arcY;
          df.mesh.renderOrder = arcY > 0 ? 3 : 1;
          const dx = df.leapEnd.x - df.leapStart.x;
          const dz = df.leapEnd.z - df.leapStart.z;
          df.mesh.rotation.y = Math.atan2(dx, dz);
          // Pitch up on ascent, dive smoothly nose-first on descent
          df.mesh.rotation.x = -Math.cos(t * Math.PI) * 0.95;
          df.tailPivot.rotation.y = Math.sin(time * 24) * 0.52;
        }
      } else {
        df.phase += dt * (0.36 + idx * 0.06);
        const x = df.cx + Math.cos(df.phase) * df.rx;
        const z = df.cz + Math.sin(df.phase) * df.rz;
        const vx = -Math.sin(df.phase) * df.rx;
        const vz = Math.cos(df.phase) * df.rz;
        df.mesh.position.set(x, this.waterY - 0.21, z);
        df.mesh.rotation.y = Math.atan2(vx, vz);
        df.mesh.rotation.x = 0;
        df.tailPivot.rotation.y = Math.sin(time * 7.2 + idx) * 0.36;

        df.leapTimer -= dt;
        if (df.leapTimer <= 0) {
          df.leaping = true;
          df.leapT = 0;
          const heading = Math.atan2(vx, vz);
          df.leapStart.set(x, this.waterY - 0.14, z);
          df.leapEnd.set(x + Math.sin(heading) * 1.45, this.waterY - 0.14, z + Math.cos(heading) * 1.45);
          this.onDistantSplash?.(x, z, 0.78);
        }
      }
    });
  }

  dispose() {
    const geos = new Set();
    const mats = new Set();
    this.group.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material) mats.add(obj.material);
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
