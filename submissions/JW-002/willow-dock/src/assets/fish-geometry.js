import * as THREE from 'three';
import { getFishSpeciesById } from '../fish-catalog.js';

/**
 * Creates a smooth fusiform lofted fish body BufferGeometry with vertex colors
 * (dorsal-to-ventral gradient + stylized markings) facing +Z (nose at +length/2, tail base at -length/2).
 */
function createFishBodyGeometry(species) {
  const { length, height, width } = species.proportions;
  const palette = species.palette;

  const rings = 22;
  const radialSegs = 20;

  const topCol = new THREE.Color(palette.top);
  const midCol = new THREE.Color(palette.mid);
  const bellyCol = new THREE.Color(palette.belly);
  const spotACol = palette.spotA ? new THREE.Color(palette.spotA) : null;
  const spotBCol = palette.spotB ? new THREE.Color(palette.spotB) : null;

  const positions = [];
  const colors = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const u = i / rings; // 0 = nose (+Z), 1 = tail base (-Z)
    const z = (0.5 - u) * length;

    // Anatomical teardrop fish profile: plump shoulder around u=0.32, tapering to narrow tail peduncle
    let profileH;
    let profileW;
    if (u < 0.34) {
      const t = u / 0.34;
      profileH = Math.pow(Math.sin(t * Math.PI * 0.5), 0.72);
      profileW = Math.pow(Math.sin(t * Math.PI * 0.5), 0.68);
    } else {
      const t = (u - 0.34) / 0.66;
      profileH = 0.2 + 0.8 * Math.pow(Math.cos(t * Math.PI * 0.5), 1.25);
      profileW = 0.14 + 0.86 * Math.pow(Math.cos(t * Math.PI * 0.5), 1.35);
    }

    // Close nose & tail cleanly
    if (i === 0) {
      profileH = 0.025;
      profileW = 0.025;
    } else if (i === rings) {
      profileH = 0.14;
      profileW = 0.07;
    }

    const ry = height * 0.5 * profileH;
    const rx = width * 0.5 * profileW;
    // Slight natural arch along spine
    const yCenter = Math.sin(u * Math.PI) * height * 0.04;

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Slightly fuller belly on bottom half
      const bellyBoost = sinT < 0 ? 1.07 : 0.96;
      const x = cosT * rx;
      const y = yCenter + sinT * ry * bellyBoost;

      positions.push(x, y, z);

      // Compute vertex color gradient from dorsal (+Y) to ventral (-Y)
      const c = new THREE.Color();
      if (sinT >= 0) {
        c.copy(midCol).lerp(topCol, Math.pow(sinT, 0.75));
      } else {
        c.copy(midCol).lerp(bellyCol, Math.pow(-sinT, 0.82));
      }

      // Stylized markings per species
      if (species.id === 'sunset-koi' && spotACol && spotBCol) {
        const patch1 = Math.hypot((u - 0.22) * 3.1, (sinT - 0.55) * 1.4);
        const patch2 = Math.hypot((u - 0.58) * 3.4, (sinT - 0.35) * 1.3);
        const inkPatch = Math.hypot((u - 0.42) * 4.5, (cosT - 0.4) * 1.6);
        if (patch1 < 0.56 || patch2 < 0.52) {
          c.lerp(spotACol, 0.92);
        } else if (inkPatch < 0.38 && sinT > -0.1) {
          c.lerp(spotBCol, 0.86);
        }
      } else if (species.id === 'jade-perch' && spotACol) {
        // Woodland vertical stripes along upper flank
        const stripeWave = Math.sin(u * Math.PI * 9.5);
        if (stripeWave > 0.35 && sinT > -0.15 && u > 0.16 && u < 0.86) {
          c.lerp(spotACol, 0.52 * ((sinT + 0.2) / 1.2));
        }
      } else if (species.id === 'golden-carp' && spotACol) {
        // Soft warm rosy cheek and golden dorsal glow
        const cheek = Math.hypot((u - 0.19) * 6.0, sinT * 2.2);
        if (cheek < 0.55) c.lerp(spotACol, 0.35);
      } else if (species.id === 'moon-loach' && spotACol) {
        // Subtle lateral moonlit sheen line
        if (Math.abs(sinT - 0.1) < 0.18 && u > 0.12 && u < 0.88) {
          c.lerp(bellyCol, 0.4);
        }
      }

      colors.push(c.r, c.g, c.b);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, c, b);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedFin(shape, depth = 0.008) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.45,
    bevelSize: depth * 0.35,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Builds an original stylized 3D fish model with named `TailPivot`, `LeftFinPivot`,
 * `RightFinPivot`, and `MouthAnchor` nodes for runtime animation & line attachment.
 */
export function buildFishModel(speciesOrId = 'golden-carp') {
  const species =
    typeof speciesOrId === 'string' ? getFishSpeciesById(speciesOrId) : speciesOrId;
  const { length, height, width, tailSpan, finStyle } = species.proportions;

  const root = new THREE.Group();
  root.name = `Fish_${species.id}`;

  const bodyMat = new THREE.MeshStandardMaterial({
    name: `FishBodyMat_${species.id}`,
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.08,
  });

  const finMat = new THREE.MeshStandardMaterial({
    name: `FishFinMat_${species.id}`,
    color: species.palette.fin,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const eyeBlackMat = new THREE.MeshStandardMaterial({
    name: 'FishEyeObsidianMat',
    color: 0x11171a,
    roughness: 0.12,
    metalness: 0.1,
  });

  const eyeHighlightMat = new THREE.MeshStandardMaterial({
    name: 'FishEyeHighlightMat',
    color: 0xffffff,
    roughness: 0.15,
    emissive: 0xffffff,
    emissiveIntensity: 0.35,
  });

  // 1. Sculpted body
  const bodyMesh = new THREE.Mesh(createFishBodyGeometry(species), bodyMat);
  bodyMesh.name = 'FishBody';
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  // 2. Flowing dorsal fin along spine (+Y)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.11 * length, 0);
  dorsalShape.quadraticCurveTo(0.02 * length, height * (finStyle === 'veil' ? 0.56 : 0.42), -0.14 * length, height * 0.36);
  dorsalShape.quadraticCurveTo(-0.22 * length, height * 0.15, -0.24 * length, 0);
  dorsalShape.closePath();

  const dorsalGeo = createExtrudedFin(dorsalShape, 0.008);
  dorsalGeo.rotateY(-Math.PI / 2);
  const dorsalFin = new THREE.Mesh(dorsalGeo, finMat);
  dorsalFin.name = 'DorsalFin';
  dorsalFin.position.set(0, height * 0.44, 0.02 * length);
  root.add(dorsalFin);

  // 3. Articulated TailPivot at rear caudal peduncle (-length/2)
  const tailPivot = new THREE.Group();
  tailPivot.name = 'TailPivot';
  tailPivot.position.set(0, 0, -length * 0.48);
  root.add(tailPivot);

  const tailShape = new THREE.Shape();
  const tailLen = finStyle === 'veil' ? length * 0.34 : length * 0.25;
  tailShape.moveTo(0, height * 0.11);
  tailShape.quadraticCurveTo(-tailLen * 0.55, tailSpan * 0.58, -tailLen, tailSpan * 0.56);
  tailShape.quadraticCurveTo(-tailLen * 0.62, 0.02, -tailLen * 0.42, 0);
  tailShape.quadraticCurveTo(-tailLen * 0.62, -0.02, -tailLen, -tailSpan * 0.56);
  tailShape.quadraticCurveTo(-tailLen * 0.55, -tailSpan * 0.58, 0, -height * 0.11);
  tailShape.closePath();

  const tailGeo = createExtrudedFin(tailShape, 0.007);
  tailGeo.rotateY(-Math.PI / 2); // Map -X fin length cleanly toward -Z (rear)
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailMesh.name = 'TailFin';
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  // 4. Pectoral fins (left/right pivots, sweeping outward ±X and backward -Z)
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.045, 0.016, 0.105, -0.018);
  pecShape.quadraticCurveTo(0.068, -0.056, 0, -0.024);
  pecShape.closePath();
  const pecGeo = createExtrudedFin(pecShape, 0.006);

  for (const side of [-1, 1]) {
    const finPivot = new THREE.Group();
    finPivot.name = side < 0 ? 'LeftFinPivot' : 'RightFinPivot';
    finPivot.position.set(side * width * 0.44, -height * 0.12, length * 0.14);
    finPivot.rotation.set(0.14, side * 0.62, -side * 0.22);
    root.add(finPivot);

    const pecMesh = new THREE.Mesh(pecGeo, finMat);
    if (side < 0) pecMesh.scale.x = -1;
    finPivot.add(pecMesh);
  }

  // 5. Expressive glossy storybook eyes with white highlight specs
  const eyeRadius = height * 0.105;
  const eyeGeo = new THREE.SphereGeometry(eyeRadius, 12, 10);
  const specGeo = new THREE.SphereGeometry(eyeRadius * 0.36, 8, 8);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeBlackMat);
    eye.name = side < 0 ? 'LeftEye' : 'RightEye';
    eye.position.set(side * width * 0.39, height * 0.1, length * 0.27);
    eye.scale.set(0.72, 1, 1);
    root.add(eye);

    const spec = new THREE.Mesh(specGeo, eyeHighlightMat);
    spec.position.set(side * eyeRadius * 0.42, eyeRadius * 0.38, eyeRadius * 0.62);
    eye.add(spec);
  }

  // 6. Mouth anchor point at snout (+Z) for hook/line attachment
  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.name = 'MouthAnchor';
  mouthAnchor.position.set(0, -height * 0.03, length * 0.5);
  root.add(mouthAnchor);

  return root;
}
