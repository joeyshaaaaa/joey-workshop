import * as THREE from 'three';
import { createFishingExperience } from '../src/index.js';

const logEl = document.getElementById('log');
const btnRemount = document.getElementById('btnRemount');
const btnBite = document.getElementById('btnBite');
const btnLeave = document.getElementById('btnLeave');

// Bare minimal host Three.js scene (zero preview CSS/scene dependencies)
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe6f0ec);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 80);
camera.position.set(0.6, 2.4, 5.0);
camera.lookAt(0, 0.25, -2.8);

scene.add(new THREE.HemisphereLight(0xffffff, 0x5c7c72, 1.1));
const dir = new THREE.DirectionalLight(0xfff5e0, 1.5);
dir.position.set(6, 10, 4);
scene.add(dir);

// Bare flat blue water plane representing a host game's existing water mesh
const flatWater = new THREE.Mesh(
  new THREE.PlaneGeometry(36, 36),
  new THREE.MeshStandardMaterial({ color: 0x2687c7, roughness: 0.32 })
);
flatWater.rotation.x = -Math.PI / 2;
flatWater.position.set(0, 0, -6);
scene.add(flatWater);

// Bare gray dock block
const dockBlock = new THREE.Mesh(
  new THREE.BoxGeometry(2.4, 0.35, 2.4),
  new THREE.MeshStandardMaterial({ color: 0x9b8e7e, roughness: 0.85 })
);
dockBlock.position.set(0, 0.15, 2.6);
scene.add(dockBlock);

let fishing = null;
let mountCount = 0;
let away = false;
const lifecycleLog = [];

async function mountFishing() {
  const before = {
    geo: renderer.info.memory.geometries,
    tex: renderer.info.memory.textures,
  };
  fishing = await createFishingExperience({
    scene,
    camera,
    domElement: renderer.domElement,
    waterY: 0,
    anchorPosition: new THREE.Vector3(0.72, 0.78, 2.15),
    creelPosition: new THREE.Vector3(-0.62, 0.33, 2.02),
    showCreel: true,
    castDirection: new THREE.Vector3(0, 0, -1),
    assetsBaseUrl: '../assets/',
    useGlbAssets: true,
    onResult: (r) => {
      lifecycleLog.push(`result cast#${r.castId}: ${r.outcome}`);
    },
  });
  fishing.start();
  mountCount += 1;
  away = false;
  lifecycleLog.push(
    `mount#${mountCount} ok (assets=${fishing.getSnapshot().assets.mode}, beforeGeo=${before.geo}, afterGeo=${renderer.info.memory.geometries})`
  );
}

async function unmountAndRemount() {
  if (fishing) {
    const preDispose = renderer.info.memory.geometries;
    fishing.dispose();
    fishing = null;
    renderer.render(scene, camera);
    const postDispose = renderer.info.memory.geometries;
    lifecycleLog.push(`disposed (geo: ${preDispose} -> ${postDispose})`);
  }
  await mountFishing();
}

await mountFishing();

btnRemount.addEventListener('click', () => {
  unmountAndRemount();
});

btnBite.addEventListener('click', () => {
  if (!fishing) return;
  const res = fishing.debugTriggerBite();
  lifecycleLog.push(`debugTriggerBite -> ${res.ok ? 'BITING' : res.reason}`);
});

btnLeave.addEventListener('click', () => {
  if (!fishing) return;
  if (!away) {
    fishing.leaveShore();
    away = true;
    lifecycleLog.push('leaveShore() called');
  } else {
    fishing.enterShore();
    away = false;
    lifecycleLog.push('enterShore() called');
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let prev = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
  prev = now;
  const snap = fishing ? fishing.update(dt) : null;
  renderer.render(scene, camera);
  logEl.textContent = [
    `mountCount : ${mountCount}  state: ${snap ? snap.state : 'unmounted'}`,
    `catches    : ${snap ? snap.totalCatches : 0}  results: ${snap ? snap.totalResults : 0}`,
    `memory     : geometries=${renderer.info.memory.geometries} textures=${renderer.info.memory.textures} calls=${renderer.info.render.calls}`,
    `recent log :`,
    ...lifecycleLog.slice(-4).map((line) => `  - ${line}`),
  ].join('\n');
}
requestAnimationFrame(loop);

window.__BLANK_HOST__ = {
  getFishing: () => fishing,
  unmountAndRemount,
  getStats: () => ({
    mountCount,
    state: fishing ? fishing.getSnapshot().state : 'unmounted',
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    calls: renderer.info.render.calls,
    log: [...lifecycleLog],
  }),
};
