import * as THREE from 'three';
import { getFishSpeciesById } from '../fish-catalog.js';

/**
 * Creates a richly sculpted fusiform lofted fish body BufferGeometry with vertex colors:
 * rounded expressive mouth & lip groove, sculpted gill operculum line, subtle shimmer scale
 * modulation, natural dorsal-to-ventral gradient, and distinct per-species markings.
 */
function createFishBodyGeometry(species) {
  const { length, height, width } = species.proportions;
  const palette = species.palette;

  const rings = 30;
  const radialSegs = 26;

  const topCol = new THREE.Color(palette.top);
  const midCol = new THREE.Color(palette.mid);
  const bellyCol = new THREE.Color(palette.belly);
  const spotACol = palette.spotA ? new THREE.Color(palette.spotA) : null;
  const spotBCol = palette.spotB ? new THREE.Color(palette.spotB) : null;
  const gillShadowCol = new THREE.Color(palette.top).multiplyScalar(0.55);

  const positions = [];
  const colors = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const u = i / rings; // 0 = nose (+Z), 1 = tail base (-Z)
    const z = (0.5 - u) * length;

    let profileH;
    let profileW;
    if (u < 0.32) {
      const t = u / 0.32;
      profileH = Math.pow(Math.sin(t * Math.PI * 0.5), 0.68);
      profileW = Math.pow(Math.sin(t * Math.PI * 0.5), 0.66);
    } else {
      const t = (u - 0.32) / 0.68;
      profileH = 0.19 + 0.81 * Math.pow(Math.cos(t * Math.PI * 0.5), 1.22);
      profileW = 0.13 + 0.87 * Math.pow(Math.cos(t * Math.PI * 0.5), 1.32);
    }

    // Subtle sculpted gill-cover ridge around u = 0.25
    const gillBump = Math.exp(-Math.pow((u - 0.255) * 28, 2)) * 0.045;
    const gillGroove = Math.exp(-Math.pow((u - 0.282) * 38, 2)) * 0.04;
    profileW += gillBump - gillGroove;

    if (i === 0) {
      profileH = 0.02;
      profileW = 0.02;
    } else if (i === rings) {
      profileH = 0.135;
      profileW = 0.068;
    }

    const ry = height * 0.5 * profileH;
    const rx = width * 0.5 * profileW;
    const yCenter = Math.sin(u * Math.PI) * height * 0.045;

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const bellyBoost = sinT < 0 ? 1.09 : 0.96;
      // Subtle sculpted dorsal ridge crest along spine
      const spineRidge = sinT > 0.72 && u > 0.14 && u < 0.86 ? (sinT - 0.72) * 0.04 * height : 0;

      const x = cosT * rx;
      const y = yCenter + sinT * ry * bellyBoost + spineRidge;

      positions.push(x, y, z);

      const c = new THREE.Color();
      if (sinT >= 0) {
        c.copy(midCol).lerp(topCol, Math.pow(sinT, 0.72));
      } else {
        c.copy(midCol).lerp(bellyCol, Math.pow(-sinT, 0.8));
      }

      // Subtle overlapping diamond scale shimmer across mid-flank
      if (u > 0.28 && u < 0.88 && Math.abs(sinT) < 0.78) {
        const scalePattern = Math.sin(u * 62 + Math.sin(theta * 11) * 1.3) * Math.cos(theta * 14);
        const shimmer = 1 + scalePattern * 0.055;
        c.multiplyScalar(shimmer);
      }

      // Soft gill operculum shading arc
      const gillArc = Math.exp(-Math.pow((u - 0.278 - Math.abs(sinT) * 0.035) * 42, 2));
      if (gillArc > 0.15 && Math.abs(cosT) > 0.35 && sinT < 0.45) {
        c.lerp(gillShadowCol, gillArc * 0.36);
      }

      // Stylized painterly markings per species
      if (species.id === 'sunset-koi' && spotACol && spotBCol) {
        const patch1 = Math.hypot((u - 0.21) * 3.1, (sinT - 0.55) * 1.4);
        const patch2 = Math.hypot((u - 0.58) * 3.3, (sinT - 0.32) * 1.3);
        const patch3 = Math.hypot((u - 0.81) * 4.2, (sinT - 0.15) * 1.6);
        const inkPatch = Math.hypot((u - 0.41) * 4.4, (cosT - 0.38) * 1.5);
        if (patch1 < 0.56 || patch2 < 0.52 || patch3 < 0.42) {
          c.lerp(spotACol, 0.92);
        } else if (inkPatch < 0.4 && sinT > -0.1) {
          c.lerp(spotBCol, 0.88);
        }
      } else if (species.id === 'jade-perch' && spotACol) {
        const stripeWave = Math.sin(u * Math.PI * 10.5);
        if (stripeWave > 0.3 && sinT > -0.18 && u > 0.22 && u < 0.88) {
          c.lerp(spotACol, 0.56 * ((sinT + 0.24) / 1.24));
        }
      } else if (species.id === 'golden-carp' && spotACol) {
        const cheek = Math.hypot((u - 0.21) * 6.2, sinT * 2.1);
        if (cheek < 0.55) c.lerp(spotACol, 0.34);
        // Subtle golden dorsal sheen band
        if (sinT > 0.55 && u > 0.25 && u < 0.82) c.lerp(spotACol, 0.22);
      } else if (species.id === 'moon-loach' && spotACol) {
        if (Math.abs(sinT - 0.08) < 0.18 && u > 0.14 && u < 0.88) {
          c.lerp(bellyCol, 0.48);
        }
        if (sinT > 0.6) c.lerp(spotACol, 0.28);
      }

      colors.push(Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b));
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

function createExtrudedFin(shape, depth = 0.007) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.45,
    bevelSize: depth * 0.35,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Builds an upgraded high-craft stylized 3D fish model with:
 * - Sculpted body with gill ridges, scale shimmer, and species patterns
 * - Sculpted mouth lip ring, carp/koi whiskers (barbels)
 * - Dorsal, pelvic, anal, pectoral (`LeftFinPivot`/`RightFinPivot`), and sweeping tail (`TailPivot`) fins
 *   with decorative fin-ray spines
 * - Layered storybook eyes (cream sclera ring + amber/gold iris + glossy pupil + specular catchlight)
 * - Named `MouthAnchor` for clean line attachment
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
    roughness: 0.26,
    metalness: 0.14,
  });

  const finMat = new THREE.MeshStandardMaterial({
    name: `FishFinMat_${species.id}`,
    color: species.palette.fin,
    roughness: 0.34,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const finRayMat = new THREE.MeshStandardMaterial({
    name: `FishFinRayMat_${species.id}`,
    color: new THREE.Color(species.palette.fin).lerp(new THREE.Color(0xfff5d6), 0.38),
    roughness: 0.4,
  });

  const lipMat = new THREE.MeshStandardMaterial({
    name: `FishLipMat_${species.id}`,
    color: new THREE.Color(species.palette.mid).lerp(new THREE.Color(0xe67a5b), 0.35),
    roughness: 0.38,
  });

  const eyeIrisMat = new THREE.MeshStandardMaterial({
    name: 'FishEyeIrisMat',
    color: 0xf7e7be,
    roughness: 0.22,
  });

  const eyeBlackMat = new THREE.MeshStandardMaterial({
    name: 'FishEyeObsidianMat',
    color: 0x11181c,
    roughness: 0.08,
    metalness: 0.15,
  });

  const eyeHighlightMat = new THREE.MeshStandardMaterial({
    name: 'FishEyeHighlightMat',
    color: 0xffffff,
    roughness: 0.1,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
  });

  // 1. Sculpted body
  const bodyMesh = new THREE.Mesh(createFishBodyGeometry(species), bodyMat);
  bodyMesh.name = 'FishBody';
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  // Expressive sculpted lip ring at mouth
  const mouthLip = new THREE.Mesh(
    new THREE.TorusGeometry(width * 0.13, width * 0.042, 8, 14),
    lipMat
  );
  mouthLip.name = 'MouthLip';
  mouthLip.position.set(0, -height * 0.04, length * 0.485);
  mouthLip.scale.set(1.1, 0.72, 0.9);
  root.add(mouthLip);

  // Graceful whiskers (barbels) for carp & koi species
  if (species.id === 'golden-carp' || species.id === 'sunset-koi') {
    for (const side of [-1, 1]) {
      const barbelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * width * 0.16, -height * 0.06, length * 0.45),
        new THREE.Vector3(side * width * 0.34, -height * 0.14, length * 0.46),
        new THREE.Vector3(side * width * 0.46, -height * 0.22, length * 0.41),
      ]);
      const barbel = new THREE.Mesh(new THREE.TubeGeometry(barbelCurve, 8, 0.0045, 6, false), lipMat);
      barbel.name = side < 0 ? 'LeftBarbel' : 'RightBarbel';
      root.add(barbel);
    }
  }

  // 2. Flowing dorsal fin + subtle decorative fin rays
  const dorsalShape = new THREE.Shape();
  const dorsalPeak = height * (finStyle === 'veil' ? 0.6 : 0.44);
  dorsalShape.moveTo(0.13 * length, 0);
  dorsalShape.quadraticCurveTo(0.03 * length, dorsalPeak, -0.14 * length, height * 0.4);
  dorsalShape.quadraticCurveTo(-0.24 * length, height * 0.18, -0.26 * length, 0);
  dorsalShape.closePath();

  const dorsalGeo = createExtrudedFin(dorsalShape, 0.007);
  dorsalGeo.rotateY(-Math.PI / 2);
  const dorsalFin = new THREE.Mesh(dorsalGeo, finMat);
  dorsalFin.name = 'DorsalFin';
  dorsalFin.position.set(0, height * 0.44, 0.02 * length);
  root.add(dorsalFin);

  // Subtle recessed dorsal spine rays cleanly tucked inside dorsal fin membrane
  for (let r = 0; r < 3; r++) {
    const t = r / 2;
    const rayLen = dorsalPeak * (0.58 - t * 0.16);
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0028, rayLen, 5), finRayMat);
    ray.position.set(0, height * 0.44 + rayLen * 0.42, length * (0.04 - t * 0.14));
    ray.rotation.x = -0.34 - t * 0.12;
    root.add(ray);
  }

  // Lower pelvic & anal fins for authentic silhouette from side & underneath
  const analShape = new THREE.Shape();
  analShape.moveTo(0.04 * length, 0);
  analShape.quadraticCurveTo(-0.02 * length, -height * 0.28, -0.11 * length, -height * 0.22);
  analShape.quadraticCurveTo(-0.14 * length, -height * 0.06, -0.15 * length, 0);
  analShape.closePath();
  const analGeo = createExtrudedFin(analShape, 0.006);
  analGeo.rotateY(-Math.PI / 2);
  const analFin = new THREE.Mesh(analGeo, finMat);
  analFin.name = 'AnalFin';
  analFin.position.set(0, -height * 0.36, -length * 0.18);
  root.add(analFin);

  // 3. Articulated TailPivot at rear caudal peduncle (-length/2) with sweeping rays
  const tailPivot = new THREE.Group();
  tailPivot.name = 'TailPivot';
  tailPivot.position.set(0, 0, -length * 0.48);
  root.add(tailPivot);

  const tailShape = new THREE.Shape();
  const tailLen = finStyle === 'veil' ? length * 0.38 : length * 0.27;
  tailShape.moveTo(0, height * 0.12);
  tailShape.quadraticCurveTo(-tailLen * 0.55, tailSpan * 0.62, -tailLen, tailSpan * 0.6);
  tailShape.quadraticCurveTo(-tailLen * 0.62, 0.025, -tailLen * 0.42, 0);
  tailShape.quadraticCurveTo(-tailLen * 0.62, -0.025, -tailLen, -tailSpan * 0.6);
  tailShape.quadraticCurveTo(-tailLen * 0.55, -tailSpan * 0.62, 0, -height * 0.12);
  tailShape.closePath();

  const tailGeo = createExtrudedFin(tailShape, 0.0065);
  tailGeo.rotateY(-Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailMesh.name = 'TailFin';
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  for (const s of [-1, 1]) {
    const tRay = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0018, 0.0032, tailLen * 0.68, 5),
      finRayMat
    );
    tRay.rotation.x = Math.PI / 2 - s * 0.44;
    tRay.position.set(0, s * tailSpan * 0.18, -tailLen * 0.36);
    tailPivot.add(tRay);
  }

  // 4. Pectoral fins (left/right pivots, sweeping outward ±X and backward -Z)
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.052, 0.018, 0.125, -0.02);
  pecShape.quadraticCurveTo(0.078, -0.064, 0, -0.026);
  pecShape.closePath();
  const pecGeo = createExtrudedFin(pecShape, 0.0055);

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

  // 5. Layered expressive storybook eyes (warm gold/cream iris + obsidian pupil + twin catchlights)
  const eyeRadius = height * 0.11;
  const irisGeo = new THREE.SphereGeometry(eyeRadius, 14, 10);
  const pupilGeo = new THREE.SphereGeometry(eyeRadius * 0.72, 12, 10);
  const specBigGeo = new THREE.SphereGeometry(eyeRadius * 0.28, 8, 8);
  const specSmallGeo = new THREE.SphereGeometry(eyeRadius * 0.15, 6, 6);

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = side < 0 ? 'LeftEye' : 'RightEye';
    eyeGroup.position.set(side * width * 0.37, height * 0.105, length * 0.285);
    root.add(eyeGroup);

    const iris = new THREE.Mesh(irisGeo, eyeIrisMat);
    iris.scale.set(0.62, 1, 1);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, eyeBlackMat);
    pupil.position.set(side * eyeRadius * 0.26, 0, eyeRadius * 0.14);
    pupil.scale.set(0.65, 1, 1);
    eyeGroup.add(pupil);

    const spec1 = new THREE.Mesh(specBigGeo, eyeHighlightMat);
    spec1.position.set(side * eyeRadius * 0.68, eyeRadius * 0.32, eyeRadius * 0.42);
    eyeGroup.add(spec1);

    const spec2 = new THREE.Mesh(specSmallGeo, eyeHighlightMat);
    spec2.position.set(side * eyeRadius * 0.66, -eyeRadius * 0.22, -eyeRadius * 0.18);
    eyeGroup.add(spec2);
  }

  // 6. Mouth anchor point at snout (+Z) for hook/line attachment
  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.name = 'MouthAnchor';
  mouthAnchor.position.set(0, -height * 0.04, length * 0.51);
  root.add(mouthAnchor);

  return root;
}
