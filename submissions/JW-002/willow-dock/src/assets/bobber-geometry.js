import * as THREE from 'three';

/**
 * Builds a classic lacquered wooden fishing bobber (float).
 *
 * Units: meters, Y-up.
 * Origin (0, 0, 0) corresponds directly to the resting waterline equator so
 * placing bobber.position.y = getWaterHeight(x, z, t) seats it accurately in water.
 * Includes named child node `LineEyelet` at the brass tie loop where the fishing line connects.
 */
export function buildWoodenBobber() {
  const root = new THREE.Group();
  root.name = 'WoodenBobberRoot';

  const redLacquerMat = new THREE.MeshStandardMaterial({
    name: 'BobberRedLacquerMat',
    color: 0xd94b27,
    roughness: 0.22,
    metalness: 0.08,
  });

  const creamEnamelMat = new THREE.MeshStandardMaterial({
    name: 'BobberCreamEnamelMat',
    color: 0xfcf8ec,
    roughness: 0.28,
    metalness: 0.05,
  });

  const pineBandMat = new THREE.MeshStandardMaterial({
    name: 'BobberPineBandMat',
    color: 0x19564a,
    roughness: 0.35,
    metalness: 0.06,
  });

  const darkCedarMat = new THREE.MeshStandardMaterial({
    name: 'BobberKeelCedarMat',
    color: 0x5c3b23,
    roughness: 0.45,
    metalness: 0.06,
  });

  const goldTipMat = new THREE.MeshStandardMaterial({
    name: 'BobberGoldTipMat',
    color: 0xf6b93b,
    roughness: 0.24,
    metalness: 0.14,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    name: 'BobberBrassMat',
    color: 0xd0a24c,
    roughness: 0.28,
    metalness: 0.8,
  });

  // Upper vermilion dome (above waterline: y = 0.014 -> 0.095)
  const upperPoints = [
    new THREE.Vector2(0.052, 0.014),
    new THREE.Vector2(0.051, 0.036),
    new THREE.Vector2(0.044, 0.062),
    new THREE.Vector2(0.028, 0.083),
    new THREE.Vector2(0.012, 0.095),
    new THREE.Vector2(0.008, 0.098),
  ];
  const upperDome = new THREE.Mesh(new THREE.LatheGeometry(upperPoints, 24), redLacquerMat);
  upperDome.name = 'BobberUpperDome';
  upperDome.castShadow = true;
  root.add(upperDome);

  // Cream equatorial belly band right around waterline (y = -0.024 -> +0.016)
  const midPoints = [
    new THREE.Vector2(0.046, -0.024),
    new THREE.Vector2(0.052, -0.005),
    new THREE.Vector2(0.053, 0.008),
    new THREE.Vector2(0.052, 0.016),
  ];
  const midBand = new THREE.Mesh(new THREE.LatheGeometry(midPoints, 24), creamEnamelMat);
  midBand.name = 'BobberCreamBand';
  midBand.castShadow = true;
  root.add(midBand);

  // Subtle pine-green waterline stripe
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.0525, 0.0042, 8, 28), pineBandMat);
  stripe.name = 'BobberPineStripe';
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = 0.014;
  root.add(stripe);

  // Lower submerged tapered cedar keel (y = -0.145 -> -0.023)
  const lowerPoints = [
    new THREE.Vector2(0.005, -0.145),
    new THREE.Vector2(0.009, -0.115),
    new THREE.Vector2(0.021, -0.078),
    new THREE.Vector2(0.036, -0.046),
    new THREE.Vector2(0.046, -0.023),
  ];
  const lowerKeel = new THREE.Mesh(new THREE.LatheGeometry(lowerPoints, 20), darkCedarMat);
  lowerKeel.name = 'BobberLowerKeel';
  root.add(lowerKeel);

  // Brass ballast bead at very bottom of keel
  const ballast = new THREE.Mesh(new THREE.SphereGeometry(0.011, 14, 10), brassMat);
  ballast.name = 'BobberBallast';
  ballast.position.y = -0.15;
  root.add(ballast);

  // High-visibility slender antenna above dome (y = 0.095 -> 0.255)
  const antennaShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0068, 0.12, 12), creamEnamelMat);
  antennaShaft.name = 'BobberAntennaShaft';
  antennaShaft.position.y = 0.155;
  antennaShaft.castShadow = true;
  root.add(antennaShaft);

  const antennaStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0056, 0.0058, 0.03, 12), redLacquerMat);
  antennaStripe.position.y = 0.175;
  root.add(antennaStripe);

  const antennaTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.032, 8, 14), goldTipMat);
  antennaTip.name = 'BobberAntennaTip';
  antennaTip.position.y = 0.232;
  antennaTip.castShadow = true;
  root.add(antennaTip);

  // Brass line-tie eyelet slightly above the dome crown so the line clearly joins the float
  const eyelet = new THREE.Group();
  eyelet.name = 'LineEyelet';
  eyelet.position.set(0, 0.104, 0.011);
  root.add(eyelet);

  const eyeletRing = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0022, 8, 16), brassMat);
  eyeletRing.rotation.y = Math.PI / 2;
  eyelet.add(eyeletRing);

  return root;
}
