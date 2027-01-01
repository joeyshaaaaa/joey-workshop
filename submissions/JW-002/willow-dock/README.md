# [JW-002] 柳岸垂钓 · Willow Dock Fishing

## 一句话

面向《小 joey传说》的**可直接接入 Three.js r180 网页游戏的便携钓鱼组件**：包含纯 JS 确定性钓鱼与左右拉竿溜鱼状态机、7 个原创可动画 glTF 2.0（`.glb`）模型（五段关节竹竿、漆木浮漂、可开盖竹编鱼篓及 4 种精细鱼类）、天青蔚蓝自定义水波着色器、水下摆尾与远处跃水 3D 活鱼群、动态悬链/绷紧鱼线、程序化木纹/竹编纹理与 Web Audio 音效、360° 鱼篓渔获检视窗，以及完整湖畔木桥预览与空白宿主接入示例。

> 交付形态：**可接入作品**（完整核心逻辑 + 7 个原创 GLB 资产 + 独立预览与 3D 鱼篓查看器 + 空白场景接入示例 + 自动化单元测试 + 实测证据）。

---

## 一分钟预览

### 干净环境启动步骤

环境要求：**Node.js >= 20**、支持 WebGL 2 的现代浏览器（参考 Three.js r180）。全流程本地离线运行，不依赖游戏账号、私密接口或外链素材。

```bash
cd submissions/JW-002/willow-dock
npm ci
npm run preview
```

终端启动后会输出两个本地地址：

- **完整柳岸木桥预览**：`http://127.0.0.1:4173/preview/index.html`
- **空白宿主场景接入验证**：`http://127.0.0.1:4173/preview/blank-host.html`

> 若需运行自动化单元测试或从源码重新导出全部 7 个 `.glb` 模型，可执行 `npm test` 或 `npm run export-glb`。

### 第一步操作与预期画面

1. 打开主预览后，可见蔚蓝晴空与飘云、清澈天青蓝湖、带木纹护栏与格子纸灯笼的拱形木桥、左侧垂柳枝条、远岸阳光山坡风车小屋、桥边竹编鱼篓与右侧木质撑竿架；清澈蓝水下可见 3D 摆尾游鱼，远处湖面不时有活鱼跃出激起涟漪。
2. **抛竿**：在湖面或底部「按住蓄力抛竿」按钮按住蓄力（空格键也可用），松手抛向落点光圈（轻触 `<0.14s` 自动以舒适力度快抛）。
3. **静候与咬钩**：水下 3D 鱼游近浮漂轻啄 1–2 次后，浮漂**猛然沉水**、炸开白浪与金色 `!` 告警（也可点右上角「复测工具」→「立即咬钩」立刻复测）。
4. **左右拉竿溜鱼**：提竿进入收线后，鱼会向左或向右冲刺拖出水痕；**反方向控竿**（鼠标/触屏左右拖动、按键盘 `A`/`D` 或 `←`/`→`、或按住底部 `← 左拉` / `右拉 →`）会让竹竿呈三维左右侧弯，点亮「完美反拉 · 省力提速！」，加快收线并降低张力；鱼剧烈挣扎时短松手缓力防断线。
5. **上岸与查看鱼篓**：进度满后鱼儿跃出蓝湖展示，桥上 3D 竹编鱼篓自动掀盖收鱼；随时点击**桥边 3D 鱼篓**或左上角「鱼篓 X 条 · 查看」即可打开 **360° 3D 鱼篓与渔获查看器**，拖拽旋转检视每一条钓到的鱼或竹编鱼篓本体。

### 迭代前后对比（v1 初版 → v2 精修版）

| v1 初版（偏绿水面、平板栈桥、无鱼篓/左右拉） | v2 精修版（蓝湖跃鱼、木纹拱桥垂柳、3D 鱼篓与风车小屋） |
| --- | --- |
| ![v1初版待机](evidence/before-v1-idle.png) | ![v2蓝湖木桥待机](evidence/after-v2-desktop-idle.png) |

### 核心玩法、左右控竿、鱼篓查看器与多端实拍

| 蓝湖水线特写（`waiting` 状态） | 左右反拉控竿（桌面端） | 实色鱼鳍上岸 + 鱼篓自动掀盖 |
| --- | --- | --- |
| ![水线特写](evidence/after-v2-line-water-closeup.png)<br>*红白浮漂卡在水线，清晰可见水下 3D 游鱼与涟漪* | ![左右反拉控竿](evidence/after-v2-reeling-steer.png)<br>*鱼向右冲刺时左拉反控，竹竿三维侧弯、鱼线连贯* | ![上岸掀盖](evidence/after-v2-landed.png)<br>*翡翠塘鲈（31.0 cm）实色鱼鳍无透穿，桥边鱼篓掀盖收鱼* |

| 3D 鱼篓查看器 · 360° 渔获检视 | 3D 鱼篓查看器 · 竹编鱼篓本体 | 空白宿主接入（7 GLB + 显存归位） |
| --- | --- | --- |
| ![鱼篓检视渔获](evidence/after-v2-creel-viewer-fish.png) | ![鱼篓检视竹篓](evidence/after-v2-creel-viewer-basket.png) | ![空白宿主](evidence/after-v2-blank-host.png)<br>*两次 `dispose()` 将 `geometries` 精确归回 `2`* |

| 模拟手机竖屏 `390×844` · 左右反拉收线 | 模拟手机竖屏 `390×844` · 鱼篓查看器 |
| --- | --- |
| ![竖屏收线](evidence/after-v2-mobile-reeling.png) | ![竖屏鱼篓](evidence/after-v2-mobile-creel.png) |

---

## 交付清单

运行依赖：`three@0.180.0`（锁定于 `package.json` 与 `package-lock.json`，仓库不提交 `node_modules`）。

| 相对路径 | 体积 | 说明 |
| --- | ---: | --- |
| `README.md` / `LICENSE-ASSETS.md` | ~22 KB | 交付说明、接入文档、测试记录、复验卡片与素材授权清单 |
| `package.json` / `package-lock.json` | 1.2 KB | ESM 配置，锁定 `three@0.180.0`，提供 `preview` / `export-glb` / `test` |
| `assets/bamboo-rod.glb` | 179 KB | 原创 glTF 2.0 分段竹竿（4,656 三角面，含 `RodSeg1..5`、`RodTip`、`ReelCrank`、辐条铜轮） |
| `assets/wooden-bobber.glb` | 65 KB | 原创 glTF 2.0 漆木浮漂（2,072 三角面，原点即静水吃水线，含 `LineEyelet`） |
| `assets/fish-creel.glb` | 174 KB | 原创 glTF 2.0 竹编鱼篓（7,682 三角面，含 `CreelLidPivot`、麻绳背带、铜鱼吊牌） |
| `assets/fish-golden-carp.glb` | 231 KB | 原创溪金鲤（5,124 三角面，含胡须、鳃纹、口唇、多鳍与动画关节） |
| `assets/fish-jade-perch.glb` | 223 KB | 原创翡翠塘鲈（4,932 三角面，同上动画节点） |
| `assets/fish-sunset-koi.glb` | 231 KB | 原创晚霞锦鲤（5,124 三角面，含胡须与朱墨锦鲤花纹） |
| `assets/fish-moon-loach.glb` | 223 KB | 原创月影清鲦（4,932 三角面，银蓝体色与分叉尾鳍） |
| `src/index.js` | 0.6 KB | 组件统一 ESM 出口 |
| `src/fishing-state.js` | 15 KB | 纯 JS 确定性钓鱼 + 左右反拉控鱼状态机（零 Three.js/DOM 依赖，幂等结算锁） |
| `src/fishing-controller.js` | 24 KB | 可挂载任意场景的 `WillowDockFishing` 组件（7 GLB 加载、左右拖拽/键盘控竿、3D 鱼篓点击与掀盖、完整 `dispose()`） |
| `src/fishing-line.js` | 5.6 KB | 动态悬链/绷紧鱼线（`renderOrder=5` 防止水面半透明遮挡）+ 水面弯月环与水下子线 |
| `src/water-shader.js` | 6.6 KB | 自定义 GLSL 三段蔚蓝湖水着色器（8 组涟漪 + 同源 `sampleLakeWaveHeight`） |
| `src/fish-shadows.js` | 8.2 KB | 4 条水下 3D 摆尾互动游鱼 + 3 条远处定期跃水激起涟漪的活鱼 |
| `src/pond-scene.js` | 21 KB | 可选柳岸木桥场景（木纹拱桥、护栏绳结、格子灯笼、垂柳、野花、莲花、晴空云朵、远岸风车小屋） |
| `src/splash-effects.js` | 6.9 KB | 对象池化水花粒子 + 落点光圈 + 金色 `!` 咬钩告警 |
| `src/audio-synth.js` | 4.3 KB | 零素材 Web Audio API 程序化音效 |
| `src/fish-catalog.js` | 3.5 KB | 4 种原创鱼类参数表 |
| `src/textures/procedural-textures.js` | 3.4 KB | 纯 JS 程序化木纹、竹编与柔和光尘 `DataTexture` 生成器 |
| `src/assets/*.js` + `src/scripts/export-glb.mjs` | 32 KB | 全部 7 个 `.glb` 的可编辑建模源码与确定性导出脚本 |
| `preview/*` | 48 KB | 独立完整预览、`creel-viewer.js` 3D 旋转查看器、`blank-host` 空白宿主验证页与零依赖静态服务 `serve.mjs` |
| `tests/fishing-state.test.mjs` | 11 KB | 7 组自动化单元测试（完整主流程、左右反拉力学、边界恢复与 7 个 GLB 校验） |
| `evidence/*.png` | 10 张 | 前后对比、蓝湖水线、左右反拉、实色上岸、鱼篓 3D 查看器、竖屏与空白宿主截图 |

---

## 接入方法

### 坐标与尺寸约定

- **单位与坐标系**：右手系、Y 轴向上、`1 unit = 1 meter`。
- **鱼竿锚点**：`anchorPosition` 为握把中心（建议位于角色持竿手部或桥边撑竿架，距水面约 `0.75–1.05m`），`castDirection` 指向开阔水面。
- **3D 鱼篓锚点（可选）**：传入 `creelPosition` 与 `showCreel: true` 即可自动加载并渲染桥边可点击、可掀盖的 `fish-creel.glb`；点击时通过 `onCreelInspect(catchHistory)` 回调给宿主 UI。

### 最小可运行示例（零预览依赖）

完整可运行示例见 [`preview/blank-host.js`](preview/blank-host.js)：

```js
import * as THREE from 'three';
import { createFishingExperience } from './submissions/JW-002/willow-dock/src/index.js';

const fishing = await createFishingExperience({
  scene,
  camera,
  domElement: renderer.domElement,
  waterY: 0,
  anchorPosition: new THREE.Vector3(0.76, 0.84, 2.18),
  creelPosition: new THREE.Vector3(-0.56, 0.42, 2.02), // 可选：不传则不挂鱼篓
  showCreel: true,
  castDirection: new THREE.Vector3(0, 0, -1),
  castRange: { min: 2.7, max: 6.8 },
  assetsBaseUrl: './submissions/JW-002/willow-dock/assets/',
  getWaterHeight: (x, z, time) => 0,
  onRipple: (x, z, intensity) => {},
  onCreelInspect: (catchHistory) => { /* 打开宿主鱼篓查看器 */ },
  onCatch: (record) => console.log('钓获:', record.species.name, record.sizeCm, 'cm'),
  onResult: (result) => console.log('结算:', result.outcome),
});

fishing.start();

// 每帧驱动（内部已限幅 dt <= 0.05s）
function animate(dt) {
  fishing.update(dt);
}

// 玩家离开/回到水边（收线中途调用同样安全幂等）
fishing.leaveShore();
fishing.enterShore();

// 可选：打开/关闭鱼篓面板时暂停湖面抛竿输入并同步掀开/合上 3D 鱼篓盖
fishing.setCreelOpen(true);
fishing.setCreelOpen(false);

// 可选：由宿主外部按钮直接驱动左右控竿（-1 左拉 .. +1 右拉）
fishing.setSteerInput(-1);

// 快速复测接口
fishing.debugTriggerBite();
fishing.debugTriggerEscape('line_snap');
fishing.suspend('interrupted_background');

// 退出释放全部几何体、材质、程序化纹理与事件监听
fishing.dispose();
```

### 接入者需要手工调整的部分

1. 将 `anchorPosition` / `creelPosition` / `castDirection` 绑定至《小 joey传说》角色手部骨骼、栈桥点位与岸线朝向；
2. 若主游戏自带统一输入分发或角色移动控制，可不传 `domElement`，直接调用 `fishing.machine.pressInput(id)`、`releaseInput(id)` 与 `fishing.setSteerInput(steer)`；
3. 若主游戏已有水体材质，接入 `getWaterHeight` 和 `onRipple` 即可无缝复用鱼竿、浮漂、动态鱼线、水花与鱼篓，无需引入 `pond-scene.js`。

---

## 我实际试了什么

> 注：所有浏览器验证均在本地 macOS 桌面 Chromium WebView 环境中完成；移动端 `390×844` 为**视口模拟 + 指针事件模拟（非真机 iOS Safari 硬件触摸屏）**。

| 设备与环境 | 操作步骤 | 预期 | 观察到的结果 | 证据位置 |
| --- | --- | --- | --- | --- |
| Node.js `v20.20.2`（自动化单测） | 运行 `npm test`（7 组测试：主流程、轻触快抛/错过/早拉、咬钩切后台+60s `dt` 跳变、收线重复离岸、多指并发、左右反拉力学对比、7 个 GLB 节点校验） | 7/7 通过，反拉进度高于居中且张力更低 | **实测通过**：7/7 passed（70ms），反拉进度 > 居中、反拉张力 < 居中 < 同向拉；7 个 `.glb` 节点齐全 | `tests/fishing-state.test.mjs` |
| 桌面 Chromium `1280×800`（键鼠） | 打开主预览 → 抛竿落水切「水线特写」 → 切回默认视角「立即咬钩」 → 鼠标拖拽及点击 `← 左拉`/`右拉 →` 反控收线 → 上岸观察实色鱼鳍与鱼篓开盖 → 点击「点击继续下一竿」 → 点击顶部按钮及直接点击桥边 3D 鱼篓打开查看器并 360° 旋转检视鱼和竹篓 | 7 个 `.glb` 全 HTTP 200 加载；蓝湖跃鱼与风车小屋可见；鱼线全程连贯不透穿；反拉点亮绿色提示且竹竿三维侧弯；点击 3D 鱼篓与按钮均可打开 360° 查看器且关闭不误抛 | **实测通过**：0 控制台错误、0 失败请求；`assetsMode: glb (7 GLB)`；左右反控实测 `steer: rod=1.00 fishDir=-1 (counter)` 并点亮「完美反拉 · 省力提速！」；上岸实色鱼鳍清晰、鱼篓盖自动掀开；2.27s 内点击「点击继续下一竿」干净返回 `idle`；点击 `(485, 645)` 桥边 3D 鱼篓与顶部按钮均可打开单行 5 标签 360° 查看器，`Esc`/关闭后保持 `idle` | `evidence/after-v2-*.png` |
| 桌面 Chromium（边界与反例测试） | ① 主动错过咬钩（2.85s 不操作）；② 咬钩时点「模拟切后台」；③ 收线按住中途点「离开水边」再点湖面后「回到岸边」；④ 模拟脱钩；⑤ 按住拖出画布释放与抛竿连点 10 次 | 所有异常路径最多结算 1 次、不增加渔获、`isHolding` 归 `false`，恢复后立即可再抛 | **实测通过**：5 项反例全部干净恢复至可抛竿状态，零双结算、零卡键、零控制台报错 | 单测与浏览器实测记录 |
| 模拟手机竖屏（Chromium `390×844`，非真机触屏） | 视口 `390×844` 下完成长按/轻触快抛、咬钩、按住 `右拉 →` 触发「完美反拉 · 省力提速！」收线上岸、打开 3D 鱼篓查看器（2 列标签）及收线中途离岸/回岸 | 390px 宽内底部三键（`← 左拉` / `正在收线…` / `右拉 →`）、方向条与鱼篓弹窗无溢出 | **实测通过（模拟）**：底部三键右缘 `347.2px <= 390px`、鱼篓转盘与 2 列网格无横向溢出，离岸/回岸与再抛均正常 | `evidence/after-v2-mobile-*.png` |
| 空白宿主场景（`blank-host.html`，`1280×800`） | 仅平面 + 平行光加载 7 个 `.glb` → 抛竿咬钩收线并离岸/回岸 → 连续点击 2 次「卸载并重建实例」 → 在第 3 个实例抛竿 | `dispose()` 释放全部几何体与竹编程序纹理，重建后输入不重复、不失灵 | **实测通过**：0 报错，`assets=glb`；两次 `dispose()` 将 `geometries` 从 `101 -> 2`、`94 -> 2` 精确归回宿主基线，`textures=1` 跨 3 次挂载零增长，第 3 次挂载后抛竿正常 | `evidence/after-v2-blank-host.png` |
| 隔离干净副本 & 仓库校验 | 拷贝不含 `node_modules` 的副本至临时目录运行 `npm ci && npm test && npm run export-glb`；仓库根运行 `verify-delivery.mjs` 与 `npm run check` | 仅凭锁文件完整复现；结构检查 0 错误 0 警告 | **实测通过** | 校验命令输出 |

### 实测中主动发现并已修复的问题

1. **半透明蓝湖遮淡鱼线与鱼鳍**：蓝湖切换为半透明（`depthWrite: false, renderOrder = 2`）后，初始实拍发现水面会叠加遮淡前方白色鱼线与半透明鱼鳍。已将鱼线与水花提到 `renderOrder = 5`（水下鱼与子线保留 `renderOrder = 1`），并将鱼鳍改为实色立体材质、收齐鳍条长度，复拍全程清晰无透穿。
2. **远岸风车小屋被中景山丘遮挡**：微调中景山丘后移并增设阳坡土丘托起小屋风车，完整呈现于蓝天远岸。
3. **上岸后点击「点击继续下一竿」偶发误抛**：在状态机解除上岸态时清空活跃输入、延长展示停留至 `8.0s` 并在预览按钮增加 `280ms` 防连点保护，实测 2.3s 内点击干净回到 `idle`。
4. **首轮视觉构图缺陷**：已从初版居中悬空鱼竿 + 方点光尘 + 平板栈桥，全面升级为右侧木质撑竿架 + 柔和圆形光斑 + 木纹护栏拱桥 + 垂柳 + 3D 鱼篓。

---

## 反例与已知限制

- **未在真机手机（iOS Safari / Android Chrome 实体触摸屏）实测**：移动端测试均为桌面 Chromium `390×844` 视口模拟，尚未在真机触屏核验长按滑动控竿手感、iOS Safari 首次手势音频解锁、物理横竖屏旋转及真机帧率。
- **真实浏览器切换标签页 `visibilitychange` 限制**：受限于自动化浏览器沙箱，新建第二标签页聚焦未触发宿主层 `document.hidden = true`，浏览器实测通过「模拟切后台」按钮验证了同一 `suspend('interrupted_background')` 逻辑，原生 `visibilitychange` 监听本身经代码审阅与单测覆盖，待独立复验者在常规桌面/手机浏览器手动切标签页复验。
- **远岸与水中细节取舍**：为保持无外部大贴图依赖且桌面稳跑 60fps（`~46k` 三角面），建筑、垂柳与鱼鳞采用低多边形风格化建模配合轻量程序化纹理；如接入正式主游戏，可直接替换 `assets/*.glb` 或调整 `src/assets/*.js` 后重新执行 `npm run export-glb`。

---

## 来源与使用范围

详见同目录 [`LICENSE-ASSETS.md`](LICENSE-ASSETS.md)：全部源码、着色器、程序化纹理、Web Audio 音效与 7 个 `.glb` 模型均为本次原创（无外部素材、无私人数据），源码按 **MIT**、原创 `.glb` 按 **CC0 1.0**、实测截图按 **CC-BY 4.0** 提供，允许《小 joey传说》自由修改与集成。

---

## 给复验者的卡片

- **任务号与目录**：`JW-002` · `submissions/JW-002/willow-dock`（Three.js `0.180.0`，Node `>=20`）
- **起始条件**：进入目录运行 `npm ci && npm test && npm run preview`，打开 `http://127.0.0.1:4173/preview/index.html` 与 `http://127.0.0.1:4173/preview/blank-host.html`。
- **关键操作**：
  1. 主预览抛竿 → 落水后点「水线特写」看浮漂、涟漪与水下 3D 鱼 → 切回默认视角「立即咬钩」 → 提竿后按鱼冲刺的反方向拖动或按 `A`/`D`、`← 左拉`/`右拉 →` 验证竹竿三维侧弯与「完美反拉 · 省力提速！」 → 收线上岸观察鱼篓掀盖 → 点击「点击继续下一竿」确认回 `idle`；
  2. 直接点击桥边 3D 鱼篓或左上角「鱼篓 X 条 · 查看」，拖拽 360° 检视钓获鱼模与竹编鱼篓本体，按 `Esc` 关闭确认无误抛；
  3. 咬钩不操作确认超时错过回 `idle`；咬钩态真实切到另一浏览器标签页再切回（或点「模拟切后台」）确认无双结算不卡键；收线中途点「离开水边」再「回到岸边」确认恢复正常；
  4. 打开 `blank-host.html` 连续点 2 次「卸载并重建实例」，确认 `geometries` 每次卸载回落至 `2`、`textures` 稳定为 `1` 且重建后可正常抛竿。
- **预期与失败信号**：全流程零控制台错误；单竿 `results` 仅增 `1`；若切后台或离岸出现重复结算/按键卡死、鱼线被水面遮断、鱼篓点击误触发抛竿，或 `dispose()` 后几何体/纹理计数持续上涨，则判为复验失败。
- **已知未测限制**：真机 iOS Safari 触屏手感与真实浏览器标签页切换待复验者补充实测。
