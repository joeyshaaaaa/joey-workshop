import * as THREE from 'three';
import { createLakeWater } from './water-shader.js';
import {
  createWoodPlankTexture,
  createSoftGlowTexture,
} from './textures/procedural-textures.js';

/**
 * Creates a rich, storybook cozy lakeside environment matching 《小 joey传说》:
 * - Clear summer blue sky dome with softly drifting 3D cumulus clouds
 * - Crystal cerulean-blue lake water with caustics & 8-slot ripple pool
 * - Crafted arched timber bridge-pier with procedural cedar wood grain, mortised wooden railings,
 *   hemp rope lashings, mooring bollard, carved rod-rest crutch, and ornate hanging lattice lantern
 * - Graceful leaning weeping willow tree with swaying drooping willow vines on the left shore
 * - Shore wildflowers, mossy boulders, cattails, floating blooming lotus pads, and far-shore windmill cottage
 */
export function createWillowDockScene(scene, options = {}) {
  const waterY = options.waterY ?? 0;
  const shoreZ = options.shoreZ ?? 3.1;

  const envGroup = new THREE.Group();
  envGroup.name = 'WillowDockEnvironment';
  scene.add(envGroup);

  // Crisp light summer sky-blue atmospheric mist (harmonizes with blue lake!)
  const fogColor = new THREE.Color(0xd6edf9);
  scene.background = fogColor;
  scene.fog = new THREE.Fog(fogColor, 18, 48);

  // 1. Luminous blue summer sky dome
  const skyGeo = new THREE.SphereGeometry(56, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    name: 'StorybookBlueSkyMat',
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x4a9ee6) },
      uMid: { value: new THREE.Color(0x9bd6f8) },
      uHorizon: { value: new THREE.Color(0xf4f7ec) },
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
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.22, 0.82, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'SkyDome';
  envGroup.add(skyMesh);

  // Soft 3D storybook cumulus clouds drifting across the sky
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff0ff,
    emissiveIntensity: 0.22,
    roughness: 0.92,
  });
  const clouds = [];
  const cloudSpecs = [
    { x: -12, y: 10.5, z: -30, s: 1.45, speed: 0.28 },
    { x: 5, y: 12.2, z: -33, s: 1.75, speed: 0.22 },
    { x: 18, y: 9.8, z: -28, s: 1.3, speed: 0.32 },
    { x: -21, y: 11.4, z: -34, s: 1.55, speed: 0.25 },
  ];
  cloudSpecs.forEach((spec, idx) => {
    const cg = new THREE.Group();
    const puffs = [
      [0, 0, 0, 1.35],
      [-1.1, -0.22, 0.15, 0.95],
      [1.15, -0.18, -0.1, 1.05],
      [0.35, 0.55, 0.05, 0.92],
      [-0.55, 0.42, -0.1, 0.82],
    ];
    puffs.forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 12, 10), cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(1.25, 0.78, 0.92);
      cg.add(puff);
    });
    cg.position.set(spec.x, spec.y, spec.z);
    cg.scale.setScalar(spec.s);
    envGroup.add(cg);
    clouds.push({ group: cg, speed: spec.speed, baseX: spec.x, phase: idx });
  });

  // 2. Warm afternoon sunlight & crisp sky-blue hemisphere lighting
  const hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x4f7f56, 1.12);
  hemiLight.position.set(0, 18, 0);
  envGroup.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2d6, 1.92);
  sunLight.position.set(10, 15, -6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 38;
  sunLight.shadow.camera.left = -10;
  sunLight.shadow.camera.right = 10;
  sunLight.shadow.camera.top = 10;
  sunLight.shadow.camera.bottom = -10;
  sunLight.shadow.bias = -0.0007;
  envGroup.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x88c8f2, 0.5);
  fillLight.position.set(-8, 6, 7);
  envGroup.add(fillLight);

  // 3. Crystal blue lake water surface with synchronized wave height & ripple uniforms
  const water = createLakeWater({
    width: 66,
    depth: 56,
    waterY,
    shoreZ,
    fogColor: fogColor.getHex(),
    fogNear: 18,
    fogFar: 48,
  });
  envGroup.add(water.mesh);

  // Procedural textures (all disposed cleanly in dispose())
  const woodLightTex = createWoodPlankTexture(0xc7925c, 2, 1);
  const woodMidTex = createWoodPlankTexture(0xa67342, 2, 1);
  const woodDarkTex = createWoodPlankTexture(0x6e4728, 1, 1);
  const moteTexture = createSoftGlowTexture(32);

  // Shared materials
  const woodLightMat = new THREE.MeshStandardMaterial({ map: woodLightTex, roughness: 0.72 });
  const woodMidMat = new THREE.MeshStandardMaterial({ map: woodMidTex, roughness: 0.76 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ map: woodDarkTex, roughness: 0.68 });
  const woodWetMat = new THREE.MeshStandardMaterial({ color: 0x4b311d, roughness: 0.48 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd3b888, roughness: 0.88 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.42, metalness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd2a44c, roughness: 0.3, metalness: 0.78 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6ba654, roughness: 0.86 });
  const grassBrightMat = new THREE.MeshStandardMaterial({ color: 0x84bc5c, roughness: 0.84 });
  const grassDarkMat = new THREE.MeshStandardMaterial({ color: 0x447c45, roughness: 0.88 });
  const willowLeafMat = new THREE.MeshStandardMaterial({ color: 0x76b058, roughness: 0.78, side: THREE.DoubleSide });
  const willowBarkMat = new THREE.MeshStandardMaterial({ color: 0x6a4e36, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8c9798, roughness: 0.84 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x5c8f52, roughness: 0.88 });
  const reedStemMat = new THREE.MeshStandardMaterial({ color: 0x518748, roughness: 0.74 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x6f4327, roughness: 0.84 });
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x3b8e5a, roughness: 0.56, side: THREE.DoubleSide });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xffdfe5, roughness: 0.45 });
  const lotusCoreMat = new THREE.MeshStandardMaterial({ color: 0xf7c548, roughness: 0.4 });
  const daisyPetalMat = new THREE.MeshStandardMaterial({ color: 0xfffdf4, roughness: 0.6 });
  const flowerYellowMat = new THREE.MeshStandardMaterial({ color: 0xf5be3b, roughness: 0.5 });
  const lanternPaperMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d0,
    emissive: 0xf5a83b,
    emissiveIntensity: 0.92,
    roughness: 0.45,
  });
  const hillNearMat = new THREE.MeshStandardMaterial({ color: 0x72ad6e, roughness: 0.92 });
  const hillFarMat = new THREE.MeshStandardMaterial({ color: 0x86b99c, roughness: 0.96 });
  const cottageWallMat = new THREE.MeshStandardMaterial({ color: 0xfcf4e3, roughness: 0.82 });
  const cottageRoofMat = new THREE.MeshStandardMaterial({ color: 0xc95532, roughness: 0.74 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.68, side: THREE.DoubleSide });

  // 4. Crafted Arched Lakeside Wooden Bridge-Pier (`WillowBridge`)
  const dockGroup = new THREE.Group();
  dockGroup.name = 'WillowTimberBridge';
  envGroup.add(dockGroup);

  const baseDeckY = waterY + 0.36;
  const plankCount = 14;

  // Gently arched longitudinal underside stringer beams
  for (const bx of [-1.05, 0, 1.05]) {
    const beamPts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const z = 1.66 + t * 3.15;
      const arch = Math.sin(t * Math.PI) * 0.09;
      beamPts.push(new THREE.Vector3(bx, baseDeckY - 0.1 + arch, z));
    }
    const beamCurve = new THREE.CatmullRomCurve3(beamPts);
    const beamMesh = new THREE.Mesh(new THREE.TubeGeometry(beamCurve, 14, 0.068, 6, false), woodDarkMat);
    beamMesh.castShadow = true;
    beamMesh.receiveShadow = true;
    dockGroup.add(beamMesh);
  }

  // Individual textured cedar deck planks with subtle arch camber & iron nail studs
  const nailGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.012, 6);
  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1);
    const z = 1.66 + t * 3.08;
    const arch = Math.sin(t * Math.PI) * 0.09;
    const widthVar = 2.66 + ((i * 5) % 3 - 1) * 0.04;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(widthVar, 0.072, 0.2),
      i % 2 === 0 ? woodLightMat : woodMidMat
    );
    plank.position.set(((i % 3) - 1) * 0.012, baseDeckY + arch, z);
    plank.rotation.x = -Math.cos(t * Math.PI) * 0.045;
    plank.rotation.y = (((i * 11) % 5) - 2) * 0.003;
    plank.castShadow = true;
    plank.receiveShadow = true;
    dockGroup.add(plank);

    // Recessed deck trim curb logs on left/right edges
    if (i === 0) {
      const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.095, 0.085), woodDarkMat);
      frontTrim.position.set(0, baseDeckY - 0.01, 1.54);
      frontTrim.castShadow = true;
      dockGroup.add(frontTrim);
    }

    // Iron bolt studs near beam crossings
    for (const nx of [-1.05, 1.05]) {
      const nail = new THREE.Mesh(nailGeo, ironMat);
      nail.position.set(nx, baseDeckY + arch + 0.038, z);
      dockGroup.add(nail);
    }
  }

  // Sculpted chamfered bridge posts with carved pyramidal finials, wet waterline collars & rope lashings
  const postSpecs = [
    { x: -1.28, z: 1.68, h: 1.52, hasLantern: true },
    { x: -1.28, z: 2.88, h: 1.08, hasLantern: false },
    { x: -1.28, z: 4.08, h: 1.06, hasLantern: false },
    { x: 1.28, z: 1.68, h: 0.96, hasLantern: false },
    { x: 1.28, z: 2.88, h: 1.06, hasLantern: false },
    { x: 1.28, z: 4.08, h: 1.06, hasLantern: false },
  ];

  postSpecs.forEach((p) => {
    const postGroup = new THREE.Group();
    postGroup.position.set(p.x, waterY, p.z);
    dockGroup.add(postGroup);

    const mainPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.095, p.h + 0.42, 8),
      woodMidMat
    );
    mainPost.position.y = (p.h - 0.42) * 0.5;
    mainPost.castShadow = true;
    mainPost.receiveShadow = true;
    postGroup.add(mainPost);

    // Wet darkened waterline collar
    const wetCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.105, 0.44, 8),
      woodWetMat
    );
    wetCollar.position.y = -0.05;
    postGroup.add(wetCollar);

    // Carved pyramidal cap finial + neck molding
    const neckRing = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.036, 0.185), woodDarkMat);
    neckRing.position.y = p.h - 0.02;
    postGroup.add(neckRing);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.09, 4), woodDarkMat);
    finial.rotation.y = Math.PI / 4;
    finial.position.y = p.h + 0.045;
    postGroup.add(finial);

    // Decorative hemp rope lashing around deck-level post joint
    for (let r = 0; r < 3; r++) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.011, 6, 16), ropeMat);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.y = baseDeckY + 0.08 + r * 0.022;
      postGroup.add(wrap);
    }
  });

  // Left-side mortised wooden bridge railing + balusters + draped braided rope swag
  const leftTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.072, 2.52), woodLightMat);
  leftTopRail.position.set(-1.28, waterY + 0.94, 2.88);
  leftTopRail.castShadow = true;
  dockGroup.add(leftTopRail);

  const leftMidRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 2.48), woodMidMat);
  leftMidRail.position.set(-1.28, waterY + 0.66, 2.88);
  dockGroup.add(leftMidRail);

  for (let b = 0; b < 7; b++) {
    const bz = 1.92 + b * 0.32;
    if (Math.abs(bz - 2.88) < 0.16) continue;
    const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.56, 0.042), woodMidMat);
    baluster.position.set(-1.28, waterY + 0.66, bz);
    baluster.castShadow = true;
    dockGroup.add(baluster);
  }

  // Right-side rear railing (stops before front-right fishing zone so rod & creel stay wide open!)
  const rightRearRail = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.072, 1.32), woodLightMat);
  rightRearRail.position.set(1.28, waterY + 0.94, 3.48);
  rightRearRail.castShadow = true;
  dockGroup.add(rightRearRail);

  // Draped hemp dock rope between front-right post and rear-right post
  const ropeSwagCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.28, waterY + 0.86, 1.68),
    new THREE.Vector3(1.28, waterY + 0.68, 2.28),
    new THREE.Vector3(1.28, waterY + 0.88, 2.88),
  ]);
  const ropeSwag = new THREE.Mesh(new THREE.TubeGeometry(ropeSwagCurve, 18, 0.017, 7, false), ropeMat);
  ropeSwag.castShadow = true;
  dockGroup.add(ropeSwag);

  // Coiled mooring rope neatly resting near left railing behind the fish creel
  for (let c = 0; c < 4; c++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.068 + c * 0.02, 0.012, 7, 20), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-0.98, baseDeckY + 0.068 + (c === 3 ? 0.016 : 0), 2.52);
    dockGroup.add(coil);
  }

  // Ornate hanging lattice timber lantern on front-left post
  const lanternBracket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.056, 0.056), woodDarkMat);
  lanternBracket.position.set(-1.02, waterY + 1.34, 1.68);
  lanternBracket.castShadow = true;
  dockGroup.add(lanternBracket);

  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.042, 0.042), woodDarkMat);
  brace.position.set(-1.14, waterY + 1.22, 1.68);
  brace.rotation.z = Math.PI / 4;
  dockGroup.add(brace);

  const lanternGroup = new THREE.Group();
  lanternGroup.name = 'OrnatePierLantern';
  lanternGroup.position.set(-0.82, waterY + 1.28, 1.68);
  dockGroup.add(lanternGroup);

  const chainLink = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), ironMat);
  chainLink.position.y = -0.07;
  lanternGroup.add(chainLink);

  const lanternRoof = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.1, 4), woodDarkMat);
  lanternRoof.rotation.y = Math.PI / 4;
  lanternRoof.position.y = -0.17;
  lanternRoof.castShadow = true;
  lanternGroup.add(lanternRoof);

  const lanternCore = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.21, 0.145), lanternPaperMat);
  lanternCore.position.y = -0.31;
  lanternGroup.add(lanternCore);

  // Dark timber corner mullions & base framing the shoji paper glow
  for (const sx of [-0.075, 0.075]) {
    for (const sz of [-0.075, 0.075]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.225, 0.018), woodDarkMat);
      mullion.position.set(sx, -0.31, sz);
      lanternGroup.add(mullion);
    }
  }
  const lanternBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.18), woodDarkMat);
  lanternBase.position.y = -0.43;
  lanternGroup.add(lanternBase);

  const lanternLight = new THREE.PointLight(0xffc368, 1.25, 5.2, 1.7);
  lanternLight.position.set(0, -0.32, 0);
  lanternGroup.add(lanternLight);

  // Carved wooden rod-rest fork with brass binding mounted firmly on right-front bridge deck
  const rodRestGroup = new THREE.Group();
  rodRestGroup.name = 'WoodenRodRest';
  rodRestGroup.position.set(0.76, baseDeckY + 0.055, 2.18);
  dockGroup.add(rodRestGroup);

  const restBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.072, 12), woodDarkMat);
  restBase.position.y = 0.036;
  restBase.castShadow = true;
  rodRestGroup.add(restBase);

  const restPost = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.34, 12), woodMidMat);
  restPost.position.y = 0.21;
  restPost.castShadow = true;
  rodRestGroup.add(restPost);

  const restCollar = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 16), brassMat);
  restCollar.rotation.x = Math.PI / 2;
  restCollar.position.y = 0.35;
  rodRestGroup.add(restCollar);

  for (const side of [-1, 1]) {
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.023, 0.14, 10), woodLightMat);
    prong.position.set(side * 0.038, 0.42, 0);
    prong.rotation.z = -side * 0.46;
    prong.castShadow = true;
    rodRestGroup.add(prong);
  }

  // 5. Grassy shoreline embankment, stepping stones & wildflowers
  const bankGeo = new THREE.CylinderGeometry(7.8, 9.4, 1.35, 32, 1, false, 0, Math.PI);
  const bank = new THREE.Mesh(bankGeo, grassMat);
  bank.position.set(0, waterY - 0.18, 9.8);
  bank.scale.set(2.35, 1, 0.92);
  bank.receiveShadow = true;
  envGroup.add(bank);

  // Layered smooth shoreline rocks & mossy boulders
  const stoneSpecs = [
    [-2.5, 2.55, 0.62, 0.38, 0.54],
    [-1.95, 2.95, 0.38, 0.26, 0.35],
    [2.3, 2.65, 0.66, 0.38, 0.56],
    [2.95, 2.25, 0.46, 0.27, 0.4],
    [-4.1, 1.85, 0.78, 0.42, 0.66],
    [3.85, 1.7, 0.68, 0.36, 0.58],
  ];
  stoneSpecs.forEach(([x, z, sx, sy, sz], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 2), i % 2 ? stoneMat : mossMat);
    rock.position.set(x, waterY + sy * 0.24, z);
    rock.scale.set(sx, sy, sz);
    rock.rotation.set(i * 0.4, i * 1.1, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    envGroup.add(rock);
  });

  // Charming shore wildflower clusters (daisies & buttercups inspired by Joey Workshop art)
  const flowerSpots = [
    [-2.05, 2.95], [-2.35, 2.75], [2.15, 2.85], [2.65, 2.6], [-3.25, 2.45],
  ];
  flowerSpots.forEach(([fx, fz], idx) => {
    const tuft = new THREE.Group();
    tuft.position.set(fx, waterY + 0.34, fz);
    for (let k = 0; k < 3; k++) {
      const ox = (k - 1) * 0.14;
      const oz = ((k % 2) - 0.5) * 0.12;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.16, 5), reedStemMat);
      stem.position.set(ox, 0.08, oz);
      tuft.add(stem);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 8, 6),
        (idx + k) % 2 === 0 ? daisyPetalMat : flowerYellowMat
      );
      bloom.scale.set(1.2, 0.55, 1.2);
      bloom.position.set(ox, 0.17, oz);
      tuft.add(bloom);
    }
    envGroup.add(tuft);
  });

  // 6. Graceful Leaning Weeping Willow Tree (`柳树`) framing the left bank!
  const willowGroup = new THREE.Group();
  willowGroup.name = 'WeepingWillowTree';
  willowGroup.position.set(-4.35, waterY + 0.05, 1.35);
  envGroup.add(willowGroup);

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.25, 0),
    new THREE.Vector3(0.28, 1.05, -0.2),
    new THREE.Vector3(0.85, 2.25, -0.58),
    new THREE.Vector3(1.55, 3.05, -0.88),
  ]);
  const trunkMesh = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.24, 10, false), willowBarkMat);
  trunkMesh.castShadow = true;
  willowGroup.add(trunkMesh);

  const boughCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.75, 2.05, -0.5),
    new THREE.Vector3(1.65, 2.65, -0.35),
    new THREE.Vector3(2.45, 2.85, -0.65),
  ]);
  const boughMesh = new THREE.Mesh(new THREE.TubeGeometry(boughCurve, 10, 0.11, 8, false), willowBarkMat);
  willowGroup.add(boughMesh);

  // Layered airy willow canopy clouds
  const canopySpecs = [
    [1.35, 3.25, -0.85, 1.25],
    [2.15, 3.05, -0.65, 1.05],
    [0.65, 3.0, -0.6, 0.98],
    [1.85, 3.55, -1.1, 0.92],
  ];
  canopySpecs.forEach(([cx, cy, cz, cr], idx) => {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(cr, 2),
      idx % 2 === 0 ? grassBrightMat : willowLeafMat
    );
    puff.position.set(cx, cy, cz);
    puff.scale.set(1.25, 0.72, 1.15);
    puff.castShadow = true;
    willowGroup.add(puff);
  });

  // Cascading swaying willow vine strands hanging gracefully toward the blue lake
  const willowVines = [];
  const vineOrigins = [
    [2.55, 2.95, -0.55, 1.75],
    [2.2, 2.85, -0.25, 1.55],
    [1.75, 2.9, -0.95, 1.85],
    [1.3, 2.8, -0.35, 1.45],
    [2.75, 2.75, -0.95, 1.65],
    [0.95, 2.75, -0.8, 1.5],
  ];
  vineOrigins.forEach(([vx, vy, vz, len], idx) => {
    const vinePivot = new THREE.Group();
    vinePivot.position.set(vx, vy, vz);
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.006, len, 5), willowLeafMat);
    strand.position.y = -len * 0.5;
    vinePivot.add(strand);
    for (let l = 0; l < 6; l++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 4), idx % 2 ? grassBrightMat : willowLeafMat);
      leaf.position.set(((l % 2) * 2 - 1) * 0.045, -0.22 - l * (len / 6.8), 0);
      leaf.rotation.z = Math.PI + ((l % 2) * 2 - 1) * 0.28;
      vinePivot.add(leaf);
    }
    willowGroup.add(vinePivot);
    willowVines.push({ pivot: vinePivot, phase: idx * 0.85 });
  });

  // 7. Swaying lakeside reeds & cattails
  const reedClusters = [];
  const reedPositions = [
    [-2.55, 2.05], [-2.25, 1.8], [-3.15, 1.45],
    [2.35, 2.0], [2.72, 1.68], [3.3, 1.42],
    [-3.95, 0.45], [4.1, 0.3],
  ];
  reedPositions.forEach(([rx, rz], idx) => {
    const cluster = new THREE.Group();
    cluster.position.set(rx, waterY - 0.1, rz);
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

  // 8. Floating lily pads & multi-petal lotus blossoms (riding synchronized blue water waves)
  const lilyPads = [];
  const lilySpecs = [
    { x: -3.0, z: -2.3, r: 0.46, flower: true },
    { x: -2.25, z: -2.95, r: 0.34, flower: false },
    { x: 2.9, z: -3.5, r: 0.49, flower: true },
    { x: 3.55, z: -2.7, r: 0.36, flower: false },
    { x: -3.75, z: -5.6, r: 0.54, flower: false },
    { x: 2.55, z: -6.3, r: 0.42, flower: true },
  ];
  lilySpecs.forEach((spec, idx) => {
    const padGroup = new THREE.Group();
    const padGeo = new THREE.CircleGeometry(spec.r, 24, 0.22, Math.PI * 2 - 0.44);
    padGeo.rotateX(-Math.PI / 2);
    const padMesh = new THREE.Mesh(padGeo, lilyMat);
    padMesh.receiveShadow = true;
    padGroup.add(padMesh);

    if (spec.flower) {
      for (let ring = 0; ring < 2; ring++) {
        const n = ring === 0 ? 7 : 5;
        for (let p = 0; p < n; p++) {
          const angle = (p / n) * Math.PI * 2 + ring * 0.35;
          const petal = new THREE.Mesh(
            new THREE.ConeGeometry(ring === 0 ? 0.052 : 0.038, ring === 0 ? 0.15 : 0.12, 5),
            lotusMat
          );
          const rad = ring === 0 ? 0.068 : 0.038;
          petal.position.set(Math.cos(angle) * rad, ring === 0 ? 0.05 : 0.068, Math.sin(angle) * rad);
          petal.rotation.z = -Math.cos(angle) * (ring === 0 ? 0.68 : 0.34);
          petal.rotation.x = Math.sin(angle) * (ring === 0 ? 0.68 : 0.34);
          padGroup.add(petal);
        }
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), lotusCoreMat);
      core.position.y = 0.058;
      padGroup.add(core);
    }

    padGroup.position.set(spec.x, waterY + 0.016, spec.z);
    padGroup.rotation.y = idx * 1.3;
    envGroup.add(padGroup);
    lilyPads.push({ group: padGroup, x: spec.x, z: spec.z, baseRot: idx * 1.3 });
  });

  // 9. Far-shore rolling sunny hills, solidly grounded trees, and cozy windmill cottage!
  const hillSpecs = [
    [-13.5, -24, 12.5, 4.6, 7.5, hillNearMat],
    [-1.2, -29.5, 15.0, 5.2, 8.5, hillFarMat],
    [15.8, -23.5, 12.2, 4.4, 7.5, hillNearMat],
  ];
  hillSpecs.forEach(([x, z, sx, sy, sz, mat]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mat);
    hill.position.set(x, waterY - 0.38, z);
    hill.scale.set(sx, sy, sz);
    envGroup.add(hill);
  });

  // Sunny gentle meadow knoll on far right-center shore cradling the windmill cottage in full view
  const knoll = new THREE.Mesh(
    new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    grassMat
  );
  knoll.position.set(5.4, waterY - 0.35, -21.0);
  knoll.scale.set(5.2, 2.35, 3.8);
  envGroup.add(knoll);

  const treePositions = [
    [-9.2, -19.0, 1.35],
    [-6.2, -20.2, 1.05],
    [9.4, -19.4, 1.24],
    [12.2, -18.6, 1.08],
  ];
  treePositions.forEach(([tx, tz, s]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 2.3 * s, 8), willowBarkMat);
    trunk.position.y = 0.72 * s;
    tree.add(trunk);

    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18 * s, 2), grassDarkMat);
    crown1.position.set(0, 2.08 * s, 0);
    tree.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.84 * s, 2), grassMat);
    crown2.position.set(0.45 * s, 2.6 * s, 0.2 * s);
    tree.add(crown2);

    tree.position.set(tx, waterY - 0.16, tz);
    envGroup.add(tree);
  });

  // Charming storybook cottage & gently turning windmill perched clearly on the far sunny meadow knoll
  const villageGroup = new THREE.Group();
  villageGroup.name = 'DistantWindmillCottage';
  villageGroup.position.set(4.5, waterY + 1.65, -20.2);
  villageGroup.rotation.y = -0.22;
  envGroup.add(villageGroup);

  const cottageBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.1, 1.2), cottageWallMat);
  cottageBody.position.y = 0.55;
  villageGroup.add(cottageBody);

  const cottageRoof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.95, 4), cottageRoofMat);
  cottageRoof.rotation.y = Math.PI / 4;
  cottageRoof.position.y = 1.55;
  villageGroup.add(cottageRoof);

  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 2.15, 10), cottageWallMat);
  millTower.position.set(1.15, 1.05, -0.15);
  villageGroup.add(millTower);

  const millCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 10), cottageRoofMat);
  millCap.position.set(1.15, 2.32, -0.15);
  villageGroup.add(millCap);

  const windmillHub = new THREE.Group();
  windmillHub.name = 'WindmillBlades';
  windmillHub.position.set(1.15, 1.92, 0.25);
  villageGroup.add(windmillHub);

  for (let b = 0; b < 4; b++) {
    const bladePivot = new THREE.Group();
    bladePivot.rotation.z = (b * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 0.04), woodDarkMat);
    spar.position.y = 0.58;
    bladePivot.add(spar);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.86, 0.02), sailMat);
    sail.position.set(0.14, 0.68, 0.01);
    bladePivot.add(sail);
    windmillHub.add(bladePivot);
  }

  // 10. Soft circular warm sunlit motes drifting over the blue lake
  const moteCount = 24;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  for (let i = 0; i < moteCount; i++) {
    const x = (Math.random() - 0.5) * 10;
    const y = waterY + 0.5 + Math.random() * 2.5;
    const z = -7.5 + Math.random() * 9.5;
    motePositions[i * 3] = x;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = z;
    moteSeeds.push({ x, y, z, phase: Math.random() * Math.PI * 2 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xfff8d6,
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

    reedClusters.forEach(({ group, phase }) => {
      group.rotation.z = Math.sin(time * 1.45 + phase) * 0.055;
      group.rotation.x = Math.cos(time * 1.15 + phase) * 0.03;
    });

    willowVines.forEach(({ pivot, phase }) => {
      pivot.rotation.z = Math.sin(time * 1.25 + phase) * 0.095 + 0.04;
      pivot.rotation.x = Math.cos(time * 0.95 + phase) * 0.055;
    });

    lanternGroup.rotation.z = Math.sin(time * 1.65) * 0.055;
    windmillHub.rotation.z = -time * 0.52;

    clouds.forEach((c) => {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 28) c.group.position.x = -28;
    });

    lilyPads.forEach((pad) => {
      pad.group.position.y = water.getHeight(pad.x, pad.z, time) + 0.016;
      pad.group.rotation.y = pad.baseRot + Math.sin(time * 0.6 + pad.x) * 0.06;
    });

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
    woodLightTex.dispose();
    woodMidTex.dispose();
    woodDarkTex.dispose();
    moteTexture.dispose();
    materials.forEach((m) => m.dispose());
    scene.remove(envGroup);
  }

  return {
    group: envGroup,
    water,
    waterY,
    dockAnchor: new THREE.Vector3(0.76, baseDeckY + 0.48, 2.18),
    creelAnchor: new THREE.Vector3(-0.56, baseDeckY + 0.062, 2.02),
    castDirection: new THREE.Vector3(0, 0, -1),
    update,
    dispose,
  };
}
