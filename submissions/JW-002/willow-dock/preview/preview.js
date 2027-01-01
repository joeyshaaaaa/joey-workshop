import * as THREE from 'three';
import {
  createFishingExperience,
  createWillowDockScene,
  FISHING_STATES,
} from '../src/index.js';
import { FishCreelViewer } from './creel-viewer.js';

const stageEl = document.getElementById('stage');
const statusBanner = document.getElementById('statusBanner');
const basketPill = document.getElementById('basketPill');
const primaryAction = document.getElementById('primaryAction');
const btnSteerLeft = document.getElementById('btnSteerLeft');
const btnSteerRight = document.getElementById('btnSteerRight');

const reelPanel = document.getElementById('reelPanel');
const reelSpecies = document.getElementById('reelSpecies');
const fishMood = document.getElementById('fishMood');
const fishDirLabel = document.getElementById('fishDirLabel');
const steerBadge = document.getElementById('steerBadge');
const steerTargetZone = document.getElementById('steerTargetZone');
const steerMarker = document.getElementById('steerMarker');
const progressBar = document.getElementById('progressBar');
const progressPct = document.getElementById('progressPct');
const tensionBar = document.getElementById('tensionBar');
const tensionPct = document.getElementById('tensionPct');

const catchCard = document.getElementById('catchCard');
const catchRarity = document.getElementById('catchRarity');
const catchTitle = document.getElementById('catchTitle');
const catchMeta = document.getElementById('catchMeta');
const catchFlavor = document.getElementById('catchFlavor');

const btnCamera = document.getElementById('btnCamera');
const btnShore = document.getElementById('btnShore');
const btnAudio = document.getElementById('btnAudio');
const btnQa = document.getElementById('btnQa');
const btnCloseQa = document.getElementById('btnCloseQa');
const qaDrawer = document.getElementById('qaDrawer');
const qaTelemetry = document.getElementById('qaTelemetry');

// 1. Setup Three.js r180 WebGLRenderer + Camera
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stageEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 130);

const CAMERA_PRESETS = {
  default: {
    pos: new THREE.Vector3(-0.08, 2.28, 4.92),
    lookAt: new THREE.Vector3(0.02, 0.34, -3.2),
  },
  closeup: {
    pos: new THREE.Vector3(2.25, 0.92, -1.85),
    lookAt: new THREE.Vector3(0.05, 0.08, -3.6),
  },
  side: {
    pos: new THREE.Vector3(4.85, 1.88, 0.65),
    lookAt: new THREE.Vector3(0.0, 0.44, -2.2),
  },
};

let cameraMode = 'default';
const camTargetPos = CAMERA_PRESETS.default.pos.clone();
const camTargetLook = CAMERA_PRESETS.default.lookAt.clone();
const camCurrentLook = CAMERA_PRESETS.default.lookAt.clone();
camera.position.copy(camTargetPos);
camera.lookAt(camCurrentLook);

function setCameraMode(mode) {
  if (!CAMERA_PRESETS[mode]) return;
  cameraMode = mode;
  btnCamera.classList.toggle('active', mode === 'closeup');
  btnCamera.textContent = mode === 'closeup' ? '默认视角' : '水线特写';
  const portraitBoost = window.innerHeight > window.innerWidth ? 0.52 : 0;
  camTargetPos.copy(CAMERA_PRESETS[mode].pos);
  if (mode === 'default') camTargetPos.z += portraitBoost;
  camTargetLook.copy(CAMERA_PRESETS[mode].lookAt);
}

// 2. Build upgraded storybook blue-lake & arched willow bridge scene
const pond = createWillowDockScene(scene, { waterY: 0, shoreZ: 3.1 });

// 3. Setup interactive 3D Fish Creel Viewer modal
let fishing = null;
const creelViewer = new FishCreelViewer({
  modalEl: document.getElementById('creelModal'),
  stageEl: document.getElementById('creelStage'),
  titleEl: document.getElementById('creelItemTitle'),
  metaEl: document.getElementById('creelItemMeta'),
  flavorEl: document.getElementById('creelItemFlavor'),
  speciesGridEl: document.getElementById('creelSpeciesGrid'),
  historyListEl: document.getElementById('creelHistoryList'),
  countBadgeEl: document.getElementById('creelCountBadge'),
  assetsBaseUrl: '../assets/',
  onClose: () => {
    fishing?.setCreelOpen(false);
  },
});

function openCreelModal() {
  if (!fishing) return;
  const snap = fishing.getSnapshot();
  fishing.setCreelOpen(true);
  creelViewer.open(snap.catchHistory);
}

document.getElementById('btnCloseCreel').addEventListener('click', () => creelViewer.close());
basketPill.addEventListener('click', () => openCreelModal());

// 4. Mount portable WillowDockFishing component (loads all 7 assets/*.glb including fish-creel.glb!)
let audioEnabled = true;
let atShore = true;
let lastUiNotice = '';
let noticeTimer = 0;

function showNotice(text, sec = 2.0) {
  lastUiNotice = text;
  noticeTimer = sec;
}

fishing = await createFishingExperience({
  scene,
  camera,
  domElement: renderer.domElement,
  waterY: pond.waterY,
  anchorPosition: pond.dockAnchor,
  creelPosition: pond.creelAnchor,
  showCreel: true,
  castDirection: pond.castDirection,
  castRange: { min: 2.7, max: 6.8 },
  assetsBaseUrl: '../assets/',
  useGlbAssets: true,
  getWaterHeight: (x, z, t) => pond.water.getHeight(x, z, t),
  onRipple: (x, z, intensity) => pond.water.addRipple(x, z, intensity),
  onCreelInspect: () => openCreelModal(),
  audioEnabled,
  onCatch: (record) => {
    const count = fishing.getSnapshot().totalCatches;
    basketPill.textContent = `鱼篓 ${count} 条 · 查看`;
    catchRarity.textContent = `${record.species.rarityLabel}渔获 · 第 ${record.castId} 竿（已入鱼篓）`;
    catchTitle.textContent = record.species.name;
    catchMeta.textContent = `${record.sizeCm.toFixed(1)} cm · ${record.species.englishName}`;
    catchFlavor.textContent = record.species.flavor;
    catchCard.hidden = false;
  },
  onResult: (result) => {
    if (result.outcome === 'missed') showNotice('错过了咬钩时机，浮漂已收回，可继续抛竿', 2.2);
    else if (result.outcome === 'early_pull') showNotice('拉竿太早，鱼儿被惊跑了，再抛一竿吧', 2.0);
    else if (result.outcome === 'escaped_tension') showNotice('拉得太急断线脱钩，鱼挣扎时松手并反方向控竿', 2.5);
    else if (result.outcome === 'escaped_slack') showNotice('松线太久鱼儿脱钩了，回到可抛竿状态', 2.2);
    else if (result.outcome === 'interrupted_background') showNotice('切换后台已自动安全收竿，不会重复结算', 2.6);
    else if (result.outcome === 'aborted_leave') showNotice('离开水边，已安全收起钓具', 2.2);
  },
});

fishing.start();
setCameraMode('default');

// 5. Mirror ergonomic bottom action button (+ horizontal slide steering on button!)
let primaryBtnWasDismiss = false;
let primaryBtnCooldownUntil = 0;
let primaryBtnDragId = null;
let primaryBtnOriginX = 0;

primaryAction.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (!atShore || creelViewer.isOpen) return;
  if (performance.now() < primaryBtnCooldownUntil) return;
  fishing.audio.unlock();
  const st = fishing.getSnapshot().state;
  primaryBtnWasDismiss =
    st === FISHING_STATES.LANDED ||
    st === FISHING_STATES.MISSED ||
    st === FISHING_STATES.ESCAPED;
  if (primaryBtnWasDismiss) {
    primaryBtnCooldownUntil = performance.now() + 280;
  }
  primaryBtnDragId = e.pointerId;
  primaryBtnOriginX = e.clientX;
  primaryAction.classList.add('holding');
  fishing.machine.pressInput('ui:primary');
});

window.addEventListener('pointermove', (e) => {
  if (primaryBtnDragId !== e.pointerId) return;
  if (fishing.getSnapshot().state !== FISHING_STATES.REELING) return;
  const span = Math.max(70, Math.min(140, window.innerWidth * 0.2));
  const steer = THREE.MathUtils.clamp((e.clientX - primaryBtnOriginX) / span, -1, 1);
  fishing.setSteerInput(steer);
});

const releasePrimaryBtn = (e) => {
  if (e && primaryBtnDragId !== null && e.pointerId !== undefined && e.pointerId !== primaryBtnDragId) {
    return;
  }
  primaryBtnDragId = null;
  primaryAction.classList.remove('holding');
  fishing.setSteerInput(0);
  if (primaryBtnWasDismiss) {
    primaryBtnWasDismiss = false;
    return;
  }
  fishing.machine.releaseInput('ui:primary');
};
primaryAction.addEventListener('pointerup', releasePrimaryBtn);
primaryAction.addEventListener('pointercancel', releasePrimaryBtn);
window.addEventListener('pointerup', releasePrimaryBtn);

// Dedicated Left / Right pull buttons (hold to pull & steer simultaneously on desktop & mobile!)
function bindSteerButton(btn, direction) {
  const startPull = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!atShore || creelViewer.isOpen) return;
    fishing.audio.unlock();
    btn.classList.add('active');
    fishing.setSteerInput(direction);
    fishing.machine.pressInput(`ui:steer:${direction}`);
  };
  const endPull = () => {
    if (!btn.classList.contains('active')) return;
    btn.classList.remove('active');
    fishing.setSteerInput(0);
    fishing.machine.releaseInput(`ui:steer:${direction}`);
  };
  btn.addEventListener('pointerdown', startPull);
  btn.addEventListener('pointerup', endPull);
  btn.addEventListener('pointercancel', endPull);
  window.addEventListener('pointerup', endPull);
}
bindSteerButton(btnSteerLeft, -1);
bindSteerButton(btnSteerRight, 1);

// 6. Toolbar & QA controls
btnCamera.addEventListener('click', () => {
  setCameraMode(cameraMode === 'closeup' ? 'default' : 'closeup');
});

btnShore.addEventListener('click', () => {
  if (atShore) {
    atShore = false;
    creelViewer.close();
    fishing.leaveShore();
    btnShore.textContent = '回到岸边';
    btnShore.classList.add('active');
    catchCard.hidden = true;
  } else {
    atShore = true;
    fishing.enterShore();
    btnShore.textContent = '离开水边';
    btnShore.classList.remove('active');
    showNotice('已回到柳岸木桥，可以抛竿了', 1.8);
  }
});

btnAudio.addEventListener('click', () => {
  audioEnabled = !audioEnabled;
  fishing.setAudioEnabled(audioEnabled);
  btnAudio.textContent = audioEnabled ? '音效：开' : '音效：关';
  btnAudio.setAttribute('aria-pressed', String(audioEnabled));
});

function toggleQa(open) {
  const show = typeof open === 'boolean' ? open : qaDrawer.hidden;
  qaDrawer.hidden = !show;
  btnQa.classList.toggle('active', show);
  btnQa.setAttribute('aria-expanded', String(show));
}

btnQa.addEventListener('click', () => toggleQa());
btnCloseQa.addEventListener('click', () => toggleQa(false));

document.getElementById('qaBite').addEventListener('click', () => {
  const res = fishing.debugTriggerBite();
  if (!res.ok) showNotice(`请先抛竿等待浮漂入水（当前：${fishing.getSnapshot().state}）`, 2.0);
});

document.getElementById('qaEscape').addEventListener('click', () => {
  const res = fishing.debugTriggerEscape('escaped_tension');
  if (!res.ok) showNotice(`仅咬钩/收线中可模拟脱钩（当前：${fishing.getSnapshot().state}）`, 2.0);
});

document.getElementById('qaMiss').addEventListener('click', () => {
  const res = fishing.debugTriggerMiss();
  if (!res.ok) showNotice(`仅咬钩窗口内可模拟错过（当前：${fishing.getSnapshot().state}）`, 2.0);
});

document.getElementById('qaForceCatch').addEventListener('click', () => {
  const res = fishing.debugForceCatch();
  if (!res.ok) showNotice(`请先提竿进入收线阶段（当前：${fishing.getSnapshot().state}）`, 2.0);
});

document.getElementById('qaBg').addEventListener('click', () => {
  fishing.suspend('interrupted_background');
});

document.getElementById('qaCamSide').addEventListener('click', () => {
  setCameraMode(cameraMode === 'side' ? 'default' : 'side');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  setCameraMode(cameraMode);
});

// 7. HUD synchronization
function syncHud(snap, dt) {
  if (noticeTimer > 0) {
    noticeTimer = Math.max(0, noticeTimer - dt);
    if (noticeTimer === 0) lastUiNotice = '';
  }

  statusBanner.classList.remove('biting', 'landed', 'away');
  primaryAction.classList.remove('bite', 'disabled');

  if (snap.state !== FISHING_STATES.LANDED) {
    catchCard.hidden = true;
  }

  const isReeling = snap.state === FISHING_STATES.REELING;
  reelPanel.hidden = !isReeling;
  btnSteerLeft.hidden = !isReeling;
  btnSteerRight.hidden = !isReeling;

  switch (snap.state) {
    case FISHING_STATES.INACTIVE:
      statusBanner.textContent = lastUiNotice || '当前已离开水边，点击右上角「回到岸边」继续垂钓';
      statusBanner.classList.add('away');
      primaryAction.textContent = '已离开水边';
      primaryAction.classList.add('disabled');
      break;

    case FISHING_STATES.IDLE:
      statusBanner.textContent =
        lastUiNotice || '按住湖面或按钮蓄力抛竿（可点击桥边鱼篓查看渔获）';
      primaryAction.textContent = '按住蓄力抛竿';
      break;

    case FISHING_STATES.CHARGING:
      statusBanner.textContent = `蓄力中 ${Math.round(snap.chargePower * 100)}% · 松手抛向光圈位置`;
      primaryAction.textContent = `松手抛竿 (${Math.round(snap.chargePower * 100)}%)`;
      break;

    case FISHING_STATES.CASTING:
      statusBanner.textContent = '鱼线飞出中…';
      primaryAction.textContent = '抛竿中…';
      break;

    case FISHING_STATES.WAITING:
      statusBanner.textContent = '观察浮漂与蓝湖水纹，沉水瞬间立刻起竿';
      primaryAction.textContent = '静候咬钩（点击提前收竿）';
      break;

    case FISHING_STATES.BITING:
      statusBanner.textContent = '浮漂沉水！立刻点击起竿！';
      statusBanner.classList.add('biting');
      primaryAction.textContent = '立刻起竿！';
      primaryAction.classList.add('bite');
      break;

    case FISHING_STATES.REELING: {
      const pctP = Math.round(snap.reelProgress * 100);
      const pctT = Math.round(snap.tension * 100);
      reelSpecies.textContent = snap.fishPhase === 'thrashing' ? '大鱼发力挣扎！' : '鱼儿平稳可拉';
      fishMood.textContent = snap.fishPhase === 'thrashing' ? '剧烈挣扎 · 松手缓力' : '平稳 · 控竿收线';
      fishMood.className = `fish-mood ${snap.fishPhase}`;

      // Left/Right directional tug-of-war indicator
      const recommendRight = snap.fishSwimDir < 0;
      const recommendLeft = snap.fishSwimDir > 0;
      fishDirLabel.textContent = recommendRight
        ? '← 鱼向左冲刺'
        : recommendLeft
          ? '鱼向右冲刺 →'
          : '鱼在正中';

      if (snap.steerMatch === 'counter') {
        steerBadge.textContent = '完美反拉 · 省力提速！';
      } else if (recommendRight) {
        steerBadge.textContent = '向右拖 / 按 D 反拉 →';
      } else if (recommendLeft) {
        steerBadge.textContent = '← 向左拖 / 按 A 反拉';
      } else {
        steerBadge.textContent = '左右控竿保持平衡';
      }
      steerBadge.className = `steer-badge ${snap.steerMatch}`;

      steerTargetZone.style.left = recommendRight ? '62%' : recommendLeft ? '2%' : '32%';
      const markerPct = 50 + snap.rodSteer * 44;
      steerMarker.style.left = `${markerPct}%`;
      steerMarker.classList.toggle('counter', snap.steerMatch === 'counter');

      btnSteerLeft.classList.toggle('recommend', recommendLeft);
      btnSteerRight.classList.toggle('recommend', recommendRight);

      progressBar.style.width = `${pctP}%`;
      progressPct.textContent = `${pctP}%`;

      tensionBar.style.width = `${pctT}%`;
      tensionPct.textContent = `${pctT}%`;
      tensionBar.classList.toggle('warn', snap.tension >= 0.58 && snap.tension < 0.82);
      tensionBar.classList.toggle('danger', snap.tension >= 0.82);

      statusBanner.textContent =
        snap.fishPhase === 'thrashing'
          ? '水花翻涌！松手降张力，同时反方向控竿'
          : recommendRight
            ? '鱼往左跑！按住并向右拉竿（或按 D / 右拉按钮）'
            : '鱼往右跑！按住并向左拉竿（或按 A / 左拉按钮）';
      primaryAction.textContent = snap.isHolding ? '正在收线…' : '按住收线';
      break;
    }

    case FISHING_STATES.LANDED:
      statusBanner.textContent = `钓到啦！${snap.species?.name || '渔获'} (${snap.sizeCm.toFixed(1)} cm) 已收入鱼篓`;
      statusBanner.classList.add('landed');
      primaryAction.textContent = '点击继续下一竿';
      break;

    case FISHING_STATES.MISSED:
      statusBanner.textContent = lastUiNotice || '鱼儿游走了，正在收线…';
      primaryAction.textContent = '收回鱼线…';
      break;

    case FISHING_STATES.ESCAPED:
      statusBanner.textContent = lastUiNotice || '脱钩了，正在整理钓线…';
      primaryAction.textContent = '整理鱼线…';
      break;

    default:
      break;
  }
}

// 8. Main render loop with live FPS & WebGL diagnostics
let prevMs = performance.now();
let totalTime = 0;
let fpsFrames = 0;
let fpsTimer = 0;
let fpsDisplay = 60;

function tick(nowMs) {
  requestAnimationFrame(tick);
  const rawDt = (nowMs - prevMs) / 1000;
  prevMs = nowMs;
  const dt = Math.min(Math.max(0, rawDt), 0.05);
  totalTime += dt;

  fpsFrames += 1;
  fpsTimer += rawDt;
  if (fpsTimer >= 0.5) {
    fpsDisplay = Math.round(fpsFrames / fpsTimer);
    fpsFrames = 0;
    fpsTimer = 0;
  }

  pond.update(dt, totalTime);
  const snap = fishing.update(dt);
  syncHud(snap, dt);

  if (cameraMode === 'closeup' && fishing._bobberWorldPos) {
    const bp = fishing._bobberWorldPos;
    camTargetPos.set(bp.x + 1.35, Math.max(0.58, bp.y + 0.62), bp.z + 1.55);
    camTargetLook.set(bp.x, bp.y + 0.06, bp.z);
  }
  camera.position.lerp(camTargetPos, Math.min(1, dt * 5.2));
  camCurrentLook.lerp(camTargetLook, Math.min(1, dt * 6.5));
  camera.lookAt(camCurrentLook);

  renderer.render(scene, camera);

  if (!qaDrawer.hidden) {
    const info = renderer.info;
    const full = fishing.getSnapshot();
    const bp = fishing._bobberWorldPos;
    const wy = pond.water.getHeight(bp.x, bp.z, totalTime);
    qaTelemetry.textContent = [
      `state      : ${full.state}`,
      `castId     : ${full.castId}  results: ${full.totalResults}  catches: ${full.totalCatches}`,
      `isHolding  : ${full.isHolding}  phase: ${full.fishPhase}`,
      `steer      : rod=${full.rodSteer.toFixed(2)} fishDir=${full.fishSwimDir} (${full.steerMatch})`,
      `tension    : ${Math.round(full.tension * 100)}%  progress: ${Math.round(full.reelProgress * 100)}%`,
      `bobberY    : ${bp.y.toFixed(3)}m  waterY: ${wy.toFixed(3)}m`,
      `assetsMode : ${full.assets.mode} (${full.assets.loadedGlbs.length} GLB)`,
      `viewport   : ${window.innerWidth}x${window.innerHeight} @${fpsDisplay}fps`,
      `webgl      : calls=${info.render.calls} tris=${info.render.triangles}`,
      `memory     : geo=${info.memory.geometries} tex=${info.memory.textures}`,
    ].join('\n');
  }
}

requestAnimationFrame(tick);

window.__WILLOW_DOCK__ = {
  fishing,
  pond,
  creelViewer,
  scene,
  camera,
  renderer,
  setCameraMode,
  openCreelModal,
};
