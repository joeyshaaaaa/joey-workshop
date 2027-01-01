import * as THREE from 'three';

/**
 * Builds an articulated cozy bamboo fishing rod with cork handle, antique brass reel,
 * rotating ReelCrank node, 5 bendable bamboo segments (RodSeg1..RodSeg5), and a RodTip node.
 *
 * Units: meters, Y-up. Grip center sits at (0, 0, 0); rod extends upward along +Y.
 */
export function buildBambooRod() {
  const root = new THREE.Group();
  root.name = 'BambooRodRoot';

  const corkMat = new THREE.MeshStandardMaterial({
    name: 'CorkGripMat',
    color: 0xcfa26b,
    roughness: 0.86,
    metalness: 0.02,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    name: 'AntiqueBrassMat',
    color: 0xc89a49,
    roughness: 0.3,
    metalness: 0.78,
  });

  const pineWrapMat = new THREE.MeshStandardMaterial({
    name: 'PineSilkWrapMat',
    color: 0x19564a,
    roughness: 0.62,
    metalness: 0.05,
  });

  const crimsonWrapMat = new THREE.MeshStandardMaterial({
    name: 'CrimsonTipWrapMat',
    color: 0xc64c29,
    roughness: 0.55,
    metalness: 0.05,
  });

  const darkCeramicMat = new THREE.MeshStandardMaterial({
    name: 'GuideCeramicMat',
    color: 0x262d2b,
    roughness: 0.28,
    metalness: 0.35,
  });

  const spoolLineMat = new THREE.MeshStandardMaterial({
    name: 'SpoolLineMat',
    color: 0xf4efe2,
    roughness: 0.45,
    metalness: 0.05,
  });

  const knobWoodMat = new THREE.MeshStandardMaterial({
    name: 'ReelKnobWoodMat',
    color: 0x6f4325,
    roughness: 0.52,
    metalness: 0.05,
  });

  // 1. Contoured cork handle (y: -0.18 -> +0.26)
  const gripPoints = [
    new THREE.Vector2(0.0155, -0.18),
    new THREE.Vector2(0.0185, -0.15),
    new THREE.Vector2(0.0165, -0.06),
    new THREE.Vector2(0.0172, 0.04),
    new THREE.Vector2(0.0182, 0.14),
    new THREE.Vector2(0.0162, 0.23),
    new THREE.Vector2(0.014, 0.26),
  ];
  const gripGeo = new THREE.LatheGeometry(gripPoints, 16);
  const gripMesh = new THREE.Mesh(gripGeo, corkMat);
  gripMesh.name = 'CorkHandle';
  gripMesh.castShadow = true;
  root.add(gripMesh);

  // Brass pommel butt cap
  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0162, 0.0145, 0.032, 16), brassMat);
  buttCap.name = 'ButtCap';
  buttCap.position.y = -0.194;
  root.add(buttCap);

  // Pine leather collar & brass ferrule above cork
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0142, 0.0152, 0.05, 16), pineWrapMat);
  collar.name = 'GripCollar';
  collar.position.y = 0.285;
  root.add(collar);

  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0138, 0.0146, 0.022, 16), brassMat);
  ferrule.name = 'ForeFerrule';
  ferrule.position.y = 0.32;
  root.add(ferrule);

  // 2. Classic centerpin / side-drum brass reel mounted on the -Z side (underside when pitched forward)
  const reelGroup = new THREE.Group();
  reelGroup.name = 'BrassReel';
  reelGroup.position.set(0, 0.085, -0.056);
  root.add(reelGroup);

  const reelFoot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.068, 0.026), brassMat);
  reelFoot.position.set(0, 0, 0.038);
  reelGroup.add(reelFoot);

  const reelStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.044, 12), brassMat);
  reelStem.rotation.x = Math.PI / 2;
  reelStem.position.set(0, 0, 0.02);
  reelGroup.add(reelStem);

  const drumOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.036, 24), brassMat);
  drumOuter.rotation.z = Math.PI / 2;
  drumOuter.castShadow = true;
  reelGroup.add(drumOuter);

  // Decorative recessed spoked brass reel flanges & stainless line bail guide
  for (const side of [-1, 1]) {
    const flange = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 8, 24), brassMat);
    flange.rotation.y = Math.PI / 2;
    flange.position.x = side * 0.017;
    reelGroup.add(flange);
  }
  const bailArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.0022, 6, 18, Math.PI * 1.1),
    darkCeramicMat
  );
  bailArc.position.set(0, 0.006, -0.004);
  bailArc.rotation.y = Math.PI / 2;
  reelGroup.add(bailArc);

  const lineSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 22), spoolLineMat);
  lineSpool.rotation.z = Math.PI / 2;
  reelGroup.add(lineSpool);

  // Rotating crank assembly on right (+X) side of reel
  const crankGroup = new THREE.Group();
  crankGroup.name = 'ReelCrank';
  crankGroup.position.set(0.022, 0, 0);
  reelGroup.add(crankGroup);

  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.044, 0.009), brassMat);
  crankArm.position.set(0.003, 0.016, 0);
  crankGroup.add(crankArm);

  const crankKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0065, 0.022, 12), knobWoodMat);
  crankKnob.rotation.z = Math.PI / 2;
  crankKnob.position.set(0.015, 0.036, 0);
  crankGroup.add(crankKnob);

  // 3. Five hierarchical articulated bamboo segments
  const segmentSpecs = [
    { name: 'RodSeg1', len: 0.44, rBottom: 0.0124, rTop: 0.0102, guideR: 0.015, color: 0xc29248 },
    { name: 'RodSeg2', len: 0.44, rBottom: 0.0102, rTop: 0.0082, guideR: 0.0125, color: 0xc99c52 },
    { name: 'RodSeg3', len: 0.42, rBottom: 0.0082, rTop: 0.0062, guideR: 0.0105, color: 0xd0a75e },
    { name: 'RodSeg4', len: 0.40, rBottom: 0.0062, rTop: 0.0044, guideR: 0.0088, color: 0xd8b26b },
    { name: 'RodSeg5', len: 0.38, rBottom: 0.0044, rTop: 0.0026, guideR: 0.0072, color: 0xdfbe79 },
  ];

  let parentNode = root;
  let attachY = 0.33;

  segmentSpecs.forEach((spec, idx) => {
    const segGroup = new THREE.Group();
    segGroup.name = spec.name;
    segGroup.position.set(0, attachY, 0);
    parentNode.add(segGroup);

    const bambooMat = new THREE.MeshStandardMaterial({
      name: `BambooSegMat_${idx + 1}`,
      color: spec.color,
      roughness: 0.42,
      metalness: 0.04,
    });

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.rTop, spec.rBottom, spec.len, 12, 1),
      bambooMat
    );
    shaft.name = `${spec.name}_Shaft`;
    shaft.position.y = spec.len * 0.5;
    shaft.castShadow = true;
    segGroup.add(shaft);

    // Subtle bamboo node ring + silk thread wrap near top of each segment
    const nodeRing = new THREE.Mesh(
      new THREE.TorusGeometry(spec.rTop * 1.12, spec.rTop * 0.22, 8, 14),
      idx === segmentSpecs.length - 1 ? crimsonWrapMat : pineWrapMat
    );
    nodeRing.rotation.x = Math.PI / 2;
    nodeRing.position.y = spec.len * 0.94;
    segGroup.add(nodeRing);

    // Line guide ring standing off on -Z underside
    const guideStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0014, 0.0016, spec.guideR * 1.25, 6),
      brassMat
    );
    guideStem.rotation.x = Math.PI / 2;
    guideStem.position.set(0, spec.len * 0.94, -(spec.rTop + spec.guideR * 0.55));
    segGroup.add(guideStem);

    const guideRing = new THREE.Mesh(
      new THREE.TorusGeometry(spec.guideR, 0.0018, 8, 16),
      darkCeramicMat
    );
    guideRing.rotation.x = Math.PI / 2;
    guideRing.position.set(0, spec.len * 0.94, -(spec.rTop + spec.guideR * 1.25));
    segGroup.add(guideRing);

    parentNode = segGroup;
    attachY = spec.len;
  });

  // Final tip attachment point for the fishing line
  const tipNode = new THREE.Group();
  tipNode.name = 'RodTip';
  tipNode.position.set(0, attachY, -0.006);
  parentNode.add(tipNode);

  const tipBead = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0016, 8, 14), crimsonWrapMat);
  tipBead.name = 'TipEyelet';
  tipBead.rotation.y = Math.PI / 2;
  tipNode.add(tipBead);

  return root;
}
