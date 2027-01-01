import * as THREE from 'three';
import {
  createFishingExperience,
  createWillowDockScene,
  FISHING_STATES,
} from '../src/index.js';

const stageEl = document.getElementById('stage');
const statusBanner = document.getElementById('statusBanner');
const basketPill = document.getElementById('basketPill');
const primaryAction = document.getElementById('primaryAction');
const reelPanel = document.getElementById('reelPanel');
const reelSpecies = document.getElementById('reelSpecies');
const fishMood = document.getElementById('fishMood');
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
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stageEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 120);

const CAMERA_PRESETS = {
  default: {
    pos: new THREE.Vector3(-0.08, 2.26, 4.88),
    lookAt: new THREE.Vector3(0.02, 0.32, -3.2),
  },
  closeup: {
    pos: new THREE.Vector3(2.25, 0.92, -1.85),
    lookAt: new THREE.Vector3(0.05, 0.08, -3.6),
  },
  side: {
    pos: new THREE.Vector3(4.8, 1.85, 0.6),
    lookAt: new THREE.Vector3(0.0, 0.42, -2.2),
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
  const portraitBoost = window.innerHeight > window.innerWidth ? 0.55 : 0;
  camTargetPos.copy(CAMERA_PRESETS[mode].pos);
  if (mode === 'default') camTargetPos.z += portraitBoost;
  camTargetLook.copy(CAMERA_PRESETS[mode].lookAt);
}

// 2. Build cozy storybook lakeside environment
const pond = createWillowDockScene(scene, { waterY: 0, shoreZ: 2.95 });

// 3. Mount portable WillowDockFishing component (loads assets/*.glb!)
let audioEnabled = true;
let atShore = true;
let lastUiNotice = '';
let noticeTimer = 0;

function showNotice(text, sec = 2.0) {
  lastUiNotice = text;
  noticeTimer = sec;
}

const fishing = await createFishingExperience({
  scene,
  camera,
  domElement: renderer.domElement,
  waterY: pond.waterY,
  anchorPosition: pond.dockAnchor,
  castDirection: pond.castDirection,
  castRange: { min: 2.7, max: 6.8 },
  assetsBaseUrl: '../assets/',
  useGlbAssets: true,
  getWaterHeight: (x, z, t) => pond.water.getHeight(x, z, t),
  onRipple: (x, z, intensity) => pond.water.addRipple(x, z, intensity),
  audioEnabled,
  onCatch: (record) => {
    basketPill.textContent = `鱼篓 ${fishing.getSnapshot().totalCatches} 条`;
    catchRarity.textContent = `${record.species.rarityLabel}渔获 · 第 ${record.castId} 竿`;
    catchTitle.textContent = record.species.name;
    catchMeta.textContent = `${record.sizeCm.toFixed(1)} cm · ${record.species.englishName}`;
    catchFlavor.textContent = record.species.flavor;
    catchCard.hidden = false;
  },
  onResult: (result) => {
    if (result.outcome === 'missed') showNotice('错过了咬钩时机，浮漂已收回，可继续抛竿', 2.2);
    else if (result.outcome === 'early_pull') showNotice('拉竿太早，鱼儿被惊跑了，再抛一竿吧', 2.0);
    else if (result.outcome === 'escaped_tension') showNotice('拉得太急断线脱钩，鱼挣扎时松手缓一缓', 2.4);
    else if (result.outcome === 'escaped_slack') showNotice('松线太久鱼儿脱钩了，回到可抛竿状态', 2.2);
    else if (result.outcome === 'interrupted_background') showNotice('切换后台已自动安全收竿，不会重复结算', 2.6);
    else if (result.outcome === 'aborted_leave') showNotice('离开水边，已安全收起钓具', 2.2);
  },
});

fishing.start();
setCameraMode('default');

// 4. Mirror ergonomic bottom action button cleanly into the fishing state machine
let primaryBtnWasDismiss = false;
primaryAction.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (!atShore) return;
  fishing.audio.unlock();
  const st = fishing.getSnapshot().state;
  primaryBtnWasDismiss =
    st === FISHING_STATES.LANDED ||
    st === FISHING_STATES.MISSED ||
    st === FISHING_STATES.ESCAPED;
  primaryAction.classList.add('holding');
  fishing.machine.pressInput('ui:primary');
});

const releasePrimaryBtn = () => {
  primaryAction.classList.remove('holding');
  if (primaryBtnWasDismiss) {
    primaryBtnWasDismiss = false;
    return;
  }
  fishing.machine.releaseInput('ui:primary');
};
primaryAction.addEventListener('pointerup', releasePrimaryBtn);
primaryAction.addEventListener('pointercancel', releasePrimaryBtn);
window.addEventListener('pointerup', releasePrimaryBtn);

// 5. Toolbar & QA controls
btnCamera.addEventListener('click', () => {
  setCameraMode(cameraMode === 'closeup' ? 'default' : 'closeup');
});

btnShore.addEventListener('click', () => {
  if (atShore) {
    atShore = false;
    fishing.leaveShore();
    btnShore.textContent = '回到岸边';
    btnShore.classList.add('active');
    catchCard.hidden = true;
  } else {
    atShore = true;
    fishing.enterShore();
    btnShore.textContent = '离开水边';
    btnShore.classList.remove('active');
    showNotice('已回到柳岸栈桥，可以抛竿了', 1.8);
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

// Responsive resize handling (desktop & mobile portrait/landscape rotation)
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  setCameraMode(cameraMode);
});

// 6. UI synchronization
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

  switch (snap.state) {
    case FISHING_STATES.INACTIVE:
      statusBanner.textContent = lastUiNotice || '当前已离开水边，点击右上角「回到岸边」继续垂钓';
      statusBanner.classList.add('away');
      primaryAction.textContent = '已离开水边';
      primaryAction.classList.add('disabled');
      break;

    case FISHING_STATES.IDLE:
      statusBanner.textContent = lastUiNotice || '按住湖面或下方按钮蓄力，松手抛竿（空格键也可用）';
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
      statusBanner.textContent = '观察浮漂与水纹，沉水瞬间立刻起竿';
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
      reelSpecies.textContent = snap.fishPhase === 'thrashing' ? '大鱼发力挣扎！' : '鱼儿力竭平稳';
      fishMood.textContent = snap.fishPhase === 'thrashing' ? '剧烈挣扎 · 松手缓力' : '平稳 · 按住收线';
      fishMood.className = `fish-mood ${snap.fishPhase}`;

      progressBar.style.width = `${pctP}%`;
      progressPct.textContent = `${pctP}%`;

      tensionBar.style.width = `${pctT}%`;
      tensionPct.textContent = `${pctT}%`;
      tensionBar.classList.toggle('warn', snap.tension >= 0.58 && snap.tension < 0.82);
      tensionBar.classList.toggle('danger', snap.tension >= 0.82);

      statusBanner.textContent =
        snap.fishPhase === 'thrashing'
          ? '水花翻涌！先松手降张力，别拉断线'
          : '趁现在按住收线，把鱼拉向栈桥！';
      primaryAction.textContent = snap.isHolding ? '正在收线…' : '按住收线';
      break;
    }

    case FISHING_STATES.LANDED:
      statusBanner.textContent = `钓到啦！${snap.species?.name || '渔获'} (${snap.sizeCm.toFixed(1)} cm)`;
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

// 7. Main render loop with FPS & WebGL diagnostics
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

  // Smooth camera transition; in closeup mode, gently track active bobber position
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

// Clean handle for deterministic QA inspection
window.__WILLOW_DOCK__ = {
  fishing,
  pond,
  scene,
  camera,
  renderer,
  setCameraMode,
  getDiagnostics() {
    const full = fishing.getSnapshot();
    return {
      state: full.state,
      castId: full.castId,
      totalCatches: full.totalCatches,
      totalResults: full.totalResults,
      isHolding: full.isHolding,
      fishPhase: full.fishPhase,
      tension: full.tension,
      reelProgress: full.reelProgress,
      lastOutcome: full.lastOutcome,
      assets: full.assets,
      cameraMode,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      renderInfo: {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      },
      bobberPos: fishing._bobberWorldPos.toArray().map((n) => Number(n.toFixed(3))),
      waterHeightAtBobber: Number(
        pond.water.getHeight(fishing._bobberWorldPos.x, fishing._bobberWorldPos.z, totalTime).toFixed(3)
      ),
    };
  },
};
