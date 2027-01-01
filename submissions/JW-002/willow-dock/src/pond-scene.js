import * as THREE from 'three';
import { createLakeWater } from './water-shader.js';

/**
 * Creates a self-contained, cozy storybook lakeside environment (wooden pier,
 * grassy bank, paper lantern, reeds, floating lily pads, distant hills, sky dome,
 * warm afternoon lighting, and GLSL lake water).
 *
 * Host games can use their own scene/water and only mount `WillowDockFishing`,
 * or call `createWillowDockScene(scene)` for standalone preview & testing.
 */
export function createWillowDockScene(scene, options = {}) {
  const waterY = options.waterY ?? 0;
  const shoreZ = options.shoreZ ?? 2.95;

  const envGroup = new THREE.Group();
  envGroup.name = 'WillowDockEnvironment';
  scene.add(envGroup);

  // Soft sage-cream morning/afternoon mist matching 《小 joey传说》 palette
  const fogColor = new THREE.Color(0xdfeedf);
  scene.background = fogColor;
  scene.fog = new THREE.Fog(fogColor, 16, 44);

  // 1. Subtle gradient sky dome
  const skyGeo = new THREE.SphereGeometry(52, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    name: 'StorybookSkyMat',
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x7cb8d8) },
      uMid: { value: new THREE.Color(0xc5e4df) },
      uHorizon: { value: new THREE.Color(0xfbf3dc) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      varying vec3 vLocalPos;
      void main() {
        float h = clamp(vLocalPos.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.24, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'SkyDome';
  envGroup.add(skyMesh);

  // 2. Warm afternoon sunlight & sky/meadow hemisphere light
  const hemiLight = new THREE.HemisphereLight(0xf6f9eb, 0x4b745d, 1.05);
  hemiLight.position.set(0, 18, 0);
  envGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d2, 1.85);
  sunLight.position.set(9, 14, -7);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 36;
  sunLight.shadow.camera.left = -9;
  sunLight.shadow.camera.right = 9;
  sunLight.shadow.camera.top = 9;
  sunLight.shadow.camera.bottom = -9;
  sunLight.shadow.bias = -0.0008;
  envGroup.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x8ec9c2, 0.45);
  fillLight.position.set(-7, 5, 6);
  envGroup.add(fillLight);

  // 3. Lake water surface with interactive ripple uniforms
  const water = createLakeWater({
    width: 56,
    depth: 48,
    waterY,
    shoreZ,
    fogColor: fogColor.getHex(),
    fogNear: 16,
    fogFar: 44,
  });
  envGroup.add(water.mesh);

  // Shared materials for dock & nature props
  const woodLightMat = new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.78 });
  const woodMidMat = new THREE.MeshStandardMaterial({ color: 0x9b6b3e, roughness: 0.82 });
  const woodWetMat = new THREE.MeshStandardMaterial({ color: 0x5d3d25, roughness: 0.56 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x679c59, roughness: 0.88 });
  const grassDarkMat = new THREE.MeshStandardMaterial({ color: 0x457848, roughness: 0.9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d958c, roughness: 0.86 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x55844c, roughness: 0.9 });
  const reedStemMat = new THREE.MeshStandardMaterial({ color: 0x4f7f47, roughness: 0.76 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x6d4227, roughness: 0.84 });
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3f8454, roughness: 0.62, side: THREE.DoubleSide });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xffe4e6, roughness: 0.5 });
  const lotusCoreMat = new THREE.MeshStandardMaterial({ color: 0xf7c548, roughness: 0.45 });
  const lanternPaperMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cf,
    emissive: 0xf5a638,
    emissiveIntensity: 0.85,
    roughness: 0.5,
  });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x7aa67b, roughness: 0.95 });
  const distantHillMat = new THREE.MeshStandardMaterial({ color: 0x96ba9f, roughness: 0.98 });

  // 4. Timber fishing dock extending from shore (z = 4.6 -> z = 1.65)
  const dockGroup = new THREE.Group();
  dockGroup.name = 'WoodenPier';
  envGroup.add(dockGroup);

  const deckY = waterY + 0.34;

  // Support beams
  for (const bx of [-0.95, 0.95]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 3.2), woodWetMat);
    beam.position.set(bx, deckY - 0.1, 3.15);
    beam.castShadow = true;
    beam.receiveShadow = true;
    dockGroup.add(beam);
  }

  // Individual weathered timber planks
  const plankCount = 12;
  for (let i = 0; i < plankCount; i++) {
    const z = 1.72 + i * 0.255;
    const widthJitter = 2.48 + ((i * 7) % 3 - 1) * 0.05;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(widthJitter, 0.075, 0.22),
      i % 2 === 0 ? woodLightMat : woodMidMat
    );
    plank.position.set(((i % 3) - 1) * 0.015, deckY, z);
    plank.rotation.y = (((i * 13) % 5) - 2) * 0.004;
    plank.castShadow = true;
    plank.receiveShadow = true;
    dockGroup.add(plank);
  }

  // Four corner pier pilings entering water with wet-darkened bases
  const pilingPositions = [
    [-1.18, 1.78],
    [1.18, 1.78],
    [-1.18, 3.05],
    [1.18, 3.05],
  ];
  pilingPositions.forEach(([px, pz], idx) => {
    const postH = idx === 0 ? 1.38 : 1.02;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, postH, 10), woodMidMat);
    post.position.set(px, waterY + postH * 0.5 - 0.34, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    dockGroup.add(post);

    const wetCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.115, 0.42, 10), woodWetMat);
    wetCollar.position.set(px, waterY - 0.04, pz);
    dockGroup.add(wetCollar);
  });

  // Cozy hanging warm paper lantern on the left front pier post
  const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.055), woodWetMat);
  lanternArm.position.set(-0.98, waterY + 1.02, 1.78);
  dockGroup.add(lanternArm);

  const lanternGroup = new THREE.Group();
  lanternGroup.name = 'PierLantern';
  lanternGroup.position.set(-0.78, waterY + 0.86, 1.78);
  dockGroup.add(lanternGroup);

  const lanternRoof = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.09, 6), woodWetMat);
  lanternRoof.position.y = 0.12;
  lanternGroup.add(lanternRoof);

  const lanternGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.075, 0.18, 8), lanternPaperMat);
  lanternGroup.add(lanternGlow);

  const lanternLight = new THREE.PointLight(0xffbe63, 1.15, 4.5, 1.8);
  lanternLight.position.set(0, -0.02, 0);
  lanternGroup.add(lanternLight);

  // Small wooden tackle bucket on right edge of dock
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.24, 12), woodMidMat);
  bucket.position.set(1.02, deckY + 0.16, 2.58);
  bucket.castShadow = true;
  dockGroup.add(bucket);
  const bucketWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.135, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b8e85, roughness: 0.22 })
  );
  bucketWater.rotation.x = -Math.PI / 2;
  bucketWater.position.set(1.02, deckY + 0.25, 2.58);
  dockGroup.add(bucketWater);

  // Carved wooden rod-rest fork mounted firmly into the right front dock plank
  // so the bamboo rod handle seats naturally on the pier instead of floating in mid-air
  const rodRestGroup = new THREE.Group();
  rodRestGroup.name = 'WoodenRodRest';
  rodRestGroup.position.set(0.76, deckY + 0.02, 2.18);
  dockGroup.add(rodRestGroup);

  const restBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.07, 10), woodWetMat);
  restBase.position.y = 0.035;
  restBase.castShadow = true;
  rodRestGroup.add(restBase);

  const restPost = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.34, 10), woodMidMat);
  restPost.position.y = 0.21;
  restPost.castShadow = true;
  rodRestGroup.add(restPost);

  for (const side of [-1, 1]) {
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.13, 8), woodLightMat);
    prong.position.set(side * 0.036, 0.41, 0);
    prong.rotation.z = -side * 0.48;
    prong.castShadow = true;
    rodRestGroup.add(prong);
  }

  // 5. Grassy shoreline embankment & mossy stones
  const bankGeo = new THREE.CylinderGeometry(7.2, 8.8, 1.25, 28, 1, false, 0, Math.PI);
  const bank = new THREE.Mesh(bankGeo, grassMat);
  bank.position.set(0, waterY - 0.18, 9.4);
  bank.scale.set(2.3, 1, 0.92);
  bank.receiveShadow = true;
  envGroup.add(bank);

  const stoneSpecs = [
    [-2.4, 2.55, 0.55, 0.34, 0.48],
    [-1.95, 2.9, 0.36, 0.24, 0.32],
    [2.25, 2.65, 0.62, 0.36, 0.52],
    [2.9, 2.2, 0.42, 0.25, 0.38],
    [-4.1, 1.85, 0.72, 0.38, 0.6],
  ];
  stoneSpecs.forEach(([x, z, sx, sy, sz], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 1), i % 2 ? stoneMat : mossMat);
    rock.position.set(x, waterY + sy * 0.25, z);
    rock.scale.set(sx, sy, sz);
    rock.rotation.set(i * 0.4, i * 1.1, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    envGroup.add(rock);
  });

  // 6. Swaying lakeside reeds & cattails
  const reedClusters = [];
  const reedPositions = [
    [-2.55, 2.1],
    [-2.25, 1.85],
    [-3.1, 1.55],
    [2.35, 2.05],
    [2.65, 1.72],
    [3.25, 1.5],
    [-3.85, 0.6],
    [3.95, 0.35],
  ];
  reedPositions.forEach(([rx, rz], idx) => {
    const cluster = new THREE.Group();
    cluster.position.set(rx, waterY - 0.08, rz);
    for (let k = 0; k < 4; k++) {
      const h = 0.72 + ((idx + k) % 3) * 0.24;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, h, 6), reedStemMat);
      stem.position.set((k - 1.5) * 0.09, h * 0.5, ((k % 2) - 0.5) * 0.12);
      stem.rotation.z = (k - 1.5) * 0.08;
      cluster.add(stem);
      if (k === 1 || k === 2) {
        const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.11, 4, 8), cattailMat);
        head.position.set(stem.position.x, h - 0.08, stem.position.z);
        cluster.add(head);
      }
    }
    envGroup.add(cluster);
    reedClusters.push({ group: cluster, phase: idx * 0.9 });
  });

  // 7. Floating lily pads & lotus blossoms (riding synchronized water waves!)
  const lilyPads = [];
  const lilySpecs = [
    { x: -2.9, z: -2.2, r: 0.44, flower: true },
    { x: -2.2, z: -2.85, r: 0.32, flower: false },
    { x: 2.8, z: -3.4, r: 0.48, flower: true },
    { x: 3.45, z: -2.65, r: 0.35, flower: false },
    { x: -3.6, z: -5.4, r: 0.52, flower: false },
    { x: 2.4, z: -6.1, r: 0.4, flower: true },
  ];
  lilySpecs.forEach((spec, idx) => {
    const padGroup = new THREE.Group();
    const padGeo = new THREE.CircleGeometry(spec.r, 20, 0.22, Math.PI * 2 - 0.44);
    padGeo.rotateX(-Math.PI / 2);
    const padMesh = new THREE.Mesh(padGeo, lilyMat);
    padMesh.receiveShadow = true;
    padGroup.add(padMesh);

    if (spec.flower) {
      for (let p = 0; p < 6; p++) {
        const angle = (p / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 5), lotusMat);
        petal.position.set(Math.cos(angle) * 0.055, 0.055, Math.sin(angle) * 0.055);
        petal.rotation.z = -Math.cos(angle) * 0.55;
        petal.rotation.x = Math.sin(angle) * 0.55;
        padGroup.add(petal);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), lotusCoreMat);
      core.position.y = 0.05;
      padGroup.add(core);
    }

    padGroup.position.set(spec.x, waterY + 0.015, spec.z);
    padGroup.rotation.y = idx * 1.3;
    envGroup.add(padGroup);
    lilyPads.push({ group: padGroup, x: spec.x, z: spec.z, baseRot: idx * 1.3 });
  });

  // 8. Soft distant storybook hills & trees across the far shore
  const hillSpecs = [
    [-12, -22, 11, 4.4, 7, hillMat],
    [2, -25, 13, 5.2, 8, distantHillMat],
    [15, -21, 10, 4.1, 7, hillMat],
  ];
  hillSpecs.forEach(([x, z, sx, sy, sz, mat]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mat);
    hill.position.set(x, waterY - 0.35, z);
    hill.scale.set(sx, sy, sz);
    envGroup.add(hill);
  });

  // Stylized shoreline trees seated solidly into the far bank hills
  const treePositions = [
    [-8.6, -18.2, 1.35],
    [-5.8, -19.2, 1.05],
    [6.8, -18.4, 1.28],
    [9.6, -17.6, 1.1],
  ];
  treePositions.forEach(([tx, tz, s]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 2.2 * s, 7), woodWetMat);
    trunk.position.y = 0.75 * s;
    tree.add(trunk);

    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 * s, 1), grassDarkMat);
    crown1.position.set(0, 2.05 * s, 0);
    tree.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82 * s, 1), grassMat);
    crown2.position.set(0.45 * s, 2.6 * s, 0.2 * s);
    tree.add(crown2);

    tree.position.set(tx, waterY - 0.12, tz);
    envGroup.add(tree);
  });

  // 9. Gentle warm sunlit pollen motes drifting above pond (soft circular DataTexture, zero square quads)
  const moteTexSize = 32;
  const moteData = new Uint8Array(moteTexSize * moteTexSize * 4);
  for (let py = 0; py < moteTexSize; py++) {
    for (let px = 0; px < moteTexSize; px++) {
      const dx = (px + 0.5) / moteTexSize - 0.5;
      const dy = (py + 0.5) / moteTexSize - 0.5;
      const dist = Math.hypot(dx, dy) * 2;
      const alpha = Math.max(0, 1 - dist);
      const smooth = alpha * alpha * (3 - 2 * alpha);
      const idx = (py * moteTexSize + px) * 4;
      moteData[idx] = 255;
      moteData[idx + 1] = 247;
      moteData[idx + 2] = 204;
      moteData[idx + 3] = Math.round(smooth * 255);
    }
  }
  const moteTexture = new THREE.DataTexture(moteData, moteTexSize, moteTexSize, THREE.RGBAFormat);
  moteTexture.needsUpdate = true;

  const moteCount = 24;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  for (let i = 0; i < moteCount; i++) {
    const x = (Math.random() - 0.5) * 10;
    const y = waterY + 0.45 + Math.random() * 2.5;
    const z = -7.5 + Math.random() * 9.5;
    motePositions[i * 3] = x;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = z;
    moteSeeds.push({ x, y, z, phase: Math.random() * Math.PI * 2 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xfff4c2,
    map: moteTexture,
    alphaTest: 0.02,
    size: 0.14,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.name = 'SunlitMotes';
  envGroup.add(motePoints);

  function update(dt, time) {
    water.update(time);

    // Gentle wind sway on reeds and pier lantern
    reedClusters.forEach(({ group, phase }) => {
      group.rotation.z = Math.sin(time * 1.45 + phase) * 0.055;
      group.rotation.x = Math.cos(time * 1.15 + phase) * 0.03;
    });
    lanternGroup.rotation.z = Math.sin(time * 1.7) * 0.055;

    // Lily pads float gently on the synced water height
    lilyPads.forEach((pad) => {
      pad.group.position.y = water.getHeight(pad.x, pad.z, time) + 0.015;
      pad.group.rotation.y = pad.baseRot + Math.sin(time * 0.6 + pad.x) * 0.06;
    });

    // Drift warm sunlit motes
    const posAttr = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      const s = moteSeeds[i];
      posAttr.setXYZ(
        i,
        s.x + Math.sin(time * 0.42 + s.phase) * 0.35,
        s.y + Math.sin(time * 0.78 + s.phase * 1.3) * 0.16,
        s.z + Math.cos(time * 0.36 + s.phase) * 0.28
      );
    }
    posAttr.needsUpdate = true;
  }

  function dispose() {
    water.dispose();
    const geometries = new Set();
    const materials = new Set();
    envGroup.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
        else materials.add(obj.material);
      }
    });
    geometries.forEach((g) => g.dispose());
    moteTexture.dispose();
    materials.forEach((m) => m.dispose());
    scene.remove(envGroup);
  }

  return {
    group: envGroup,
    water,
    waterY,
    dockAnchor: new THREE.Vector3(0.76, deckY + 0.44, 2.18),
    castDirection: new THREE.Vector3(0, 0, -1),
    update,
    dispose,
  };
}
