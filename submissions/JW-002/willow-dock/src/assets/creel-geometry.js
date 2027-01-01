import * as THREE from 'three';

/**
 * Builds an original woven bamboo lakeside fish creel (`鱼篓`) with gourd silhouette,
 * braided bamboo hoops, hemp carrying strap, wooden toggle clasp, and an articulated
 * `CreelLidPivot` node so the lid visibly flips open when storing a catch or viewing the creel!
 *
 * Units: meters, Y-up. Base sits cleanly at y = 0.
 */
export function buildFishCreel() {
  const root = new THREE.Group();
  root.name = 'FishCreelRoot';

  const weaveLightMat = new THREE.MeshStandardMaterial({
    name: 'CreelWeaveLightMat',
    color: 0xd6ab6c,
    roughness: 0.72,
    metalness: 0.04,
  });

  const weaveDarkMat = new THREE.MeshStandardMaterial({
    name: 'CreelWeaveDarkMat',
    color: 0x9b6d38,
    roughness: 0.78,
    metalness: 0.05,
  });

  const rimBandMat = new THREE.MeshStandardMaterial({
    name: 'CreelRimBandMat',
    color: 0x6f4722,
    roughness: 0.65,
    metalness: 0.06,
  });

  const interiorDarkMat = new THREE.MeshStandardMaterial({
    name: 'CreelInteriorMat',
    color: 0x2c2015,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });

  const ropeMat = new THREE.MeshStandardMaterial({
    name: 'CreelHempRopeMat',
    color: 0xcab082,
    roughness: 0.88,
  });

  const pineAccentMat = new THREE.MeshStandardMaterial({
    name: 'CreelPineKnotMat',
    color: 0x19564a,
    roughness: 0.62,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    name: 'CreelBrassClaspMat',
    color: 0xcfa04c,
    roughness: 0.3,
    metalness: 0.78,
  });

  // 1. Sculpted gourd-shaped woven creel body (Lathe with subtle horizontal wicker ribs)
  const bodyPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.145, 0.03),
    new THREE.Vector2(0.188, 0.095),
    new THREE.Vector2(0.205, 0.165),
    new THREE.Vector2(0.194, 0.235),
    new THREE.Vector2(0.158, 0.305),
    new THREE.Vector2(0.122, 0.355),
    new THREE.Vector2(0.116, 0.39),
    new THREE.Vector2(0.132, 0.422),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPoints, 28);
  const bodyMesh = new THREE.Mesh(bodyGeo, weaveLightMat);
  bodyMesh.name = 'CreelWovenBody';
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Dark hollow interior recess & water shimmer disc inside neck
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.118, 0.15, 0.24, 20, 1, true),
    interiorDarkMat
  );
  innerWall.name = 'CreelInterior';
  innerWall.position.y = 0.30;
  root.add(innerWall);

  const innerWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.135, 18),
    new THREE.MeshStandardMaterial({
      name: 'CreelWaterMat',
      color: 0x267ca8,
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  innerWater.rotation.x = -Math.PI / 2;
  innerWater.position.y = 0.22;
  root.add(innerWater);

  // 2. Decorative horizontal woven bamboo hoops & vertical splint ribs for rich 3D silhouette
  const hoopSpecs = [
    { y: 0.035, r: 0.148, tube: 0.009, mat: rimBandMat },
    { y: 0.11, r: 0.193, tube: 0.007, mat: weaveDarkMat },
    { y: 0.175, r: 0.207, tube: 0.0085, mat: rimBandMat },
    { y: 0.245, r: 0.192, tube: 0.007, mat: weaveDarkMat },
    { y: 0.315, r: 0.152, tube: 0.007, mat: weaveDarkMat },
    { y: 0.372, r: 0.121, tube: 0.009, mat: pineAccentMat },
    { y: 0.422, r: 0.134, tube: 0.013, mat: rimBandMat },
  ];
  hoopSpecs.forEach((spec, idx) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 8, 28), spec.mat);
    hoop.name = `CreelHoop_${idx + 1}`;
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = spec.y;
    hoop.castShadow = true;
    root.add(hoop);
  });

  // 12 subtle vertical bamboo spline ribs hugging the curved belly
  const ribCount = 12;
  const ribCurvePts = bodyPoints.slice(2, bodyPoints.length - 1).map((p) => new THREE.Vector3(p.x + 0.004, p.y, 0));
  const ribCurve = new THREE.CatmullRomCurve3(ribCurvePts);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 14, 0.0055, 6, false);
  for (let i = 0; i < ribCount; i++) {
    const rib = new THREE.Mesh(ribGeo, weaveDarkMat);
    rib.rotation.y = (i / ribCount) * Math.PI * 2;
    root.add(rib);
  }

  // 3. Hemp rope carrying strap & brass side rings
  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 8, 14), brassMat);
    ring.position.set(side * 0.132, 0.372, 0);
    ring.rotation.y = Math.PI / 2;
    root.add(ring);
  }

  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.136, 0.37, 0),
    new THREE.Vector3(-0.22, 0.25, 0.09),
    new THREE.Vector3(-0.14, 0.08, 0.19),
    new THREE.Vector3(0.02, 0.045, 0.22),
    new THREE.Vector3(0.18, 0.14, 0.14),
    new THREE.Vector3(0.136, 0.37, 0),
  ]);
  const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 26, 0.0085, 8, false), ropeMat);
  strap.name = 'CreelRopeStrap';
  strap.castShadow = true;
  root.add(strap);

  // 4. Articulated hinged woven lid (`CreelLidPivot`) hinged at rear (-Z) so it flips open cleanly!
  const lidPivot = new THREE.Group();
  lidPivot.name = 'CreelLidPivot';
  lidPivot.position.set(0, 0.432, -0.13);
  root.add(lidPivot);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0, 0.13);
  lidPivot.add(lidGroup);

  const lidDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.138, 0.038, 24),
    weaveLightMat
  );
  lidDome.name = 'CreelLidCap';
  lidDome.position.y = 0.018;
  lidDome.castShadow = true;
  lidGroup.add(lidDome);

  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.136, 0.011, 8, 24), rimBandMat);
  lidRim.rotation.x = Math.PI / 2;
  lidRim.position.y = 0.006;
  lidGroup.add(lidRim);

  // Cute braided bamboo top handle loop & wooden clasp toggle
  const lidHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.007, 8, 16, Math.PI),
    rimBandMat
  );
  lidHandle.position.set(0, 0.036, 0);
  lidGroup.add(lidHandle);

  const toggle = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.034, 6, 10), pineAccentMat);
  toggle.rotation.z = Math.PI / 2;
  toggle.position.set(0, 0.005, 0.144);
  lidGroup.add(toggle);

  // Cute carved wooden fish charm tag hanging on the front of the creel
  const charmShape = new THREE.Shape();
  charmShape.moveTo(0, 0.025);
  charmShape.quadraticCurveTo(0.026, 0.012, 0.014, -0.018);
  charmShape.lineTo(0.024, -0.036);
  charmShape.lineTo(0, -0.024);
  charmShape.lineTo(-0.024, -0.036);
  charmShape.lineTo(-0.014, -0.018);
  charmShape.quadraticCurveTo(-0.026, 0.012, 0, 0.025);
  const charmGeo = new THREE.ExtrudeGeometry(charmShape, { depth: 0.008, bevelEnabled: false });
  const charm = new THREE.Mesh(charmGeo, brassMat);
  charm.name = 'CreelFishCharm';
  charm.position.set(0, 0.305, 0.172);
  charm.rotation.x = -0.22;
  root.add(charm);

  return root;
}
