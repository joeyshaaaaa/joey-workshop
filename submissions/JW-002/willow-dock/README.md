# [JW-002] 柳岸垂钓 · Willow Dock Fishing

## 一句话

面向《小 joey传说》的**可直接接入 Three.js r180 网页游戏的便携钓鱼组件**：包含纯 JS 无依赖状态机、6 个原创可动画 glTF 2.0（`.glb`）模型、自定义水波涟漪着色器、动态鱼线/水花/鱼影系统、Web Audio 程序化音效、完整可玩预览及空白宿主场景接入验证。玩家无需阅读文字说明，仅凭浮漂下沉、水纹涟漪、鱼影靠近、竹竿弯曲和张力反馈即可完成「抛竿 → 静候 → 咬钩 → 收线 → 上岸」完整一竿体验。

> 交付形态：**可接入作品**（完整核心逻辑 + GLB 资产 + 独立预览 + 空白场景接入示例 + 自动化单元测试 + 实测证据）。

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

- **完整湖畔预览**：`http://127.0.0.1:4173/preview/index.html`
- **空白宿主场景接入验证**：`http://127.0.0.1:4173/preview/blank-host.html`

> 若仅需运行自动化单元测试或重新导出 6 个 `.glb` 模型，可执行 `npm test` 或 `npm run export-glb`。

### 第一步操作与预期画面

1. 打开主预览后，可见阳光照耀的柳岸木栈桥、微亮纸灯笼、碧青湖面与睡莲，竹竿稳坐于右侧木质撑竿架上，红白漆木浮漂轻悬于水面之上。
2. **抛竿**：在湖面任意处或底部「按住蓄力抛竿」按钮按住（约 0.4–1.0 秒；键盘空格键同样支持），水面出现白金落点光圈；松手后竹竿挥出，浮漂沿抛物线落水激起水花与同心涟漪（快速轻触 < 0.14s 会自动按舒适中等力度抛竿，照顾手机单指轻点）。
3. **静候与咬钩**：水下鱼影逐渐游向浮漂并轻啄 1–2 次（小幅点头与微涟漪）；片刻后浮漂**猛然沉入水中**、炸开白浪与金色 `!` 提示光效（也可点击右上角「复测工具」→「立即咬钩」立刻复现）。
4. **收线控张力**：咬钩瞬间点击湖面或「立刻起竿！」进入收线阶段；鱼儿平稳时按住收线（竹竿呈抛物线大幅弯曲、黄铜卷线轮摇柄转动），水花翻涌挣扎时短松手降张力，防止拉断线。
5. **上岸**：进度满后，对应鱼种的 3D 模型（溪金鲤 / 翡翠塘鲈 / 晚霞锦鲤 / 月影清鲦）带水花跃出水面并摆尾展示，点击「点击继续下一竿」或等待展示结束后回到可抛竿状态。

### 预览与前后优化对比

| 改造前（首轮实测发现的构图/交互问题） | 改造后（复测通过版本） |
| --- | --- |
| ![改造前待机](evidence/before-desktop-idle.png)<br>*鱼竿居中悬空于栈桥上方，光尘为默认方点* | ![改造后待机](evidence/after-desktop-idle.png)<br>*新增右侧木质撑竿架与斜置构图，光尘改为柔和圆形光斑* |
| ![改造前上岸](evidence/before-desktop-landed.png)<br>*竖直鱼竿轻微遮挡上岸鱼头，点击继续偶发误抛* | ![改造后上岸](evidence/after-desktop-landed.png)<br>*鱼竿自然避让右侧，上岸溪金鲤居中无遮挡，返回 `idle` 干净无误抛* |

### 核心环节与多端实测画面

| 水线特写（`waiting` 状态实拍） | 咬钩告警与复测面板（无遮挡） | 收线弯曲与张力条 |
| --- | --- | --- |
| ![水线特写](evidence/after-desktop-line-water-closeup.png)<br>*浮漂准确卡在水线，折射可见水下木尾，鱼线衔接黄铜系环* | ![咬钩状态](evidence/after-desktop-bite-qa.png)<br>*`bobberY: -0.223m / waterY: -0.015m`，复测面板不压状态栏* | ![桌面收线](evidence/after-desktop-reeling.png)<br>*五段关节竹竿弯曲，进度/张力条清晰* |

| 模拟手机竖屏等待（390×844） | 模拟手机竖屏挣扎收线（390×844） | 空白宿主场景独立接入与 `dispose()` 复验 |
| --- | --- | --- |
| ![手机等待](evidence/mobile-portrait-waiting.png) | ![手机收线](evidence/mobile-portrait-reeling.png) | ![空白宿主](evidence/blank-host-integration.png)<br>*仅一块平面 + 平行光即可运行，3 次挂载/2 次卸载显存归零泄漏（`52 -> 2`）* |

---

## 交付清单

运行依赖：`three@0.180.0`（锁定于 `package.json` 与 `package-lock.json`，仓库不提交 `node_modules`）。

| 相对路径 | 体积 | 说明 |
| --- | ---: | --- |
| `README.md` | 20 KB | 本交付说明、接入文档、测试记录与复验卡片 |
| `LICENSE-ASSETS.md` | 3.3 KB | 全部代码、GLB 模型与音效的原创声明与许可范围 |
| `package.json` / `package-lock.json` | 1.2 KB | ESM 配置，锁定 `three@0.180.0`，提供 `preview` / `export-glb` / `test` 脚本 |
| `assets/bamboo-rod.glb` | 150 KB | 原创 glTF 2.0 分段竹竿（3,648 三角面，含 `RodSeg1..5`、`RodTip`、`ReelCrank` 节点） |
| `assets/wooden-bobber.glb` | 65 KB | 原创 glTF 2.0 漆木浮漂（2,072 三角面，原点即静水吃水线，含 `LineEyelet` 节点） |
| `assets/fish-golden-carp.glb` | 131 KB | 原创溪金鲤（2,768 三角面，含 `TailPivot`、`LeftFinPivot`、`RightFinPivot`、`MouthAnchor`） |
| `assets/fish-jade-perch.glb` | 131 KB | 原创翡翠塘鲈（2,768 三角面，同上动画节点） |
| `assets/fish-sunset-koi.glb` | 131 KB | 原创晚霞锦鲤（2,768 三角面，同上动画节点） |
| `assets/fish-moon-loach.glb` | 131 KB | 原创月影清鲦（2,768 三角面，同上动画节点） |
| `src/index.js` | 0.6 KB | 组件统一公共出口（ESM） |
| `src/fishing-state.js` | 19.3 KB | 纯 JS 确定性钓鱼状态机（零 Three.js/DOM 依赖，含幂等结算锁与快速复测方法） |
| `src/fishing-controller.js` | 31.9 KB | 可直接挂载到任意 Three.js 场景的 `WillowDockFishing` 组件（自动加载 `.glb`，支持程序化回退） |
| `src/fishing-line.js` | 6.9 KB | 相机朝向微带状动态悬链/绷紧鱼线（规避 WebGL `lineWidth=1` 限制）+ 水面弯月环与水下子线 |
| `src/water-shader.js` | 6.8 KB | 自定义 GLSL 风格化湖水着色器（最多 8 组交互涟漪 + 与 JS 同源的 `sampleLakeWaveHeight`） |
| `src/pond-scene.js` | 16.5 KB | 可选最小湖岸样例场景（木栈桥、灯笼、撑竿架、睡莲、芦苇、柔和光尘） |
| `src/splash-effects.js` | 6.7 KB | 对象池化 InstancedMesh 水花粒子 + 落点光圈 + 咬钩金色 `!` 告警 |
| `src/fish-shadows.js` | 5.2 KB | 水下趋近浮漂的半透明鱼影群 |
| `src/audio-synth.js` | 4.3 KB | 零素材 Web Audio API 实时合成音效 |
| `src/fish-catalog.js` | 3.5 KB | 4 种原创虚构鱼类参数与权重表 |
| `src/assets/*.js` + `src/scripts/export-glb.mjs` | 22.8 KB | 全部 6 个 `.glb` 的可编辑建模源码与确定性导出脚本 |
| `preview/index.html`, `preview.css`, `preview.js` | 28.1 KB | 独立完整可玩预览（桌面 + 手机响应式 + 折叠式快速复测工具） |
| `preview/blank-host.html`, `preview/blank-host.js` | 6.9 KB | 第二个极简空白宿主场景接入验证（含一键 `dispose()` 卸载重建与显存统计） |
| `preview/serve.mjs` | 3.6 KB | 零依赖 Node 20+ 本地静态预览服务 |
| `tests/fishing-state.test.mjs` | 9.1 KB | 6 组自动化单元测试（完整主流程、边界条件、GLB 2.0 节点校验） |
| `evidence/*.png` | 2.6 MB (11 张) | 改造前后对比、水线特写、咬钩、收线、上岸、竖屏及空白宿主实测截图 |

---

## 接入方法

### 坐标与尺寸约定

- **单位与坐标系**：右手系、Y 轴向上、`1 unit = 1 meter`。
- **鱼竿锚点**：`anchorPosition` 为握把中心（建议设在角色右手或码头撑竿架处，距水面约 `0.72–1.05m`）；竹竿总长约 `2.45m`，通过 `castDirection` 指向开阔水面。
- **浮漂吃水线**：`wooden-bobber.glb` 原点 `(0, 0, 0)` 即自然漂浮水面线；若宿主游戏有自定义波浪，只需传入 `getWaterHeight(x, z, time)` 即可精确贴合。

### 最小可运行示例（零预览依赖）

参见可运行源码 [`preview/blank-host.js`](preview/blank-host.js)：

```js
import * as THREE from 'three';
import { createFishingExperience } from './submissions/JW-002/willow-dock/src/index.js';

// 1. 初始化并挂载到宿主现有的 scene / camera / canvas
const fishing = await createFishingExperience({
  scene,
  camera,
  domElement: renderer.domElement,
  waterY: 0,                                           // 宿主湖面基准高度
  anchorPosition: new THREE.Vector3(0.76, 0.78, 2.18), // 角色持竿点或栈桥点
  castDirection: new THREE.Vector3(0, 0, -1),          // 面向水面的单位向量
  castRange: { min: 2.7, max: 6.8 },                   // 抛竿最近/最远距离（米）
  assetsBaseUrl: './submissions/JW-002/willow-dock/assets/', // 省略时自动回退为内置程序化建模
  getWaterHeight: (x, z, time) => 0,                   // 可选：接入宿主水面波高函数
  onRipple: (x, z, intensity) => {},                   // 可选：触发宿主水面涟漪
  onStateChange: (snap) => { /* 更新轻量提示 UI */ },
  onCatch: (record) => {
    // 同一竿保证最多触发一次，含 record.castId / record.species / record.sizeCm
    console.log('钓获:', record.species.name, record.sizeCm, 'cm');
  },
  onResult: (result) => {
    // outcome: 'caught' | 'missed' | 'early_pull' | 'escaped_tension'
    //        | 'escaped_slack' | 'interrupted_background' | 'aborted_leave'
  },
});

// 2. 玩家走到水边进入垂钓态（绑定 pointer / keyboard / visibilitychange）
fishing.start();

// 3. 在宿主每帧循环中驱动（内部已限幅 dt <= 0.05s，切后台回切不炸物理）
function animate(dt) {
  fishing.update(dt);
}

// 4. 玩家中途离开水边（可安全在收线/咬钩中途调用，幂等结算、释放按键）
fishing.leaveShore();
// 重新回到水边
fishing.enterShore();

// 5. 快速复测接口（QA / 自动化用）
fishing.debugTriggerBite();              // 等待态立即咬钩
fishing.debugTriggerEscape('line_snap'); // 收线/咬钩态立即模拟脱钩
fishing.debugTriggerMiss();              // 咬钩态立即模拟错过
fishing.suspend('interrupted_background'); // 主动模拟切后台中断

// 6. 切换场景或退出时彻底销毁（移除 Mesh、释放全部 Geometry/Material/Texture 与事件监听）
fishing.dispose();
```

### 接入者需要手工调整的部分

1. 将 `anchorPosition` 与 `castDirection` 绑定到《小 joey传说》角色手部骨骼或水边交互触发点；
2. 若主游戏自带角色持竿动画与输入分发，可不传 `domElement`，改由宿主直接调用 `fishing.machine.pressInput(id)` / `releaseInput(id)`；
3. 若主游戏已有水体材质，将 `getWaterHeight` 和 `onRipple` 对接到主水体即可复用全套鱼竿、浮漂、鱼线、水花与鱼模，不必引入 `pond-scene.js`。

---

## 我实际试了什么

> 注：以下所有浏览器交互均在本地 macOS 桌面 Chromium WebView 环境中完成；移动端 `390×844` 为**视口尺寸模拟 + 指针事件模拟（非真机 iOS Safari 硬件触摸屏）**，真机触控已在下方「未验证项」如实列出。

| 设备与环境 | 操作步骤 | 预期 | 观察到的结果 | 证据位置 |
| --- | --- | --- | --- | --- |
| Node.js `v20.20.2`（自动化单测） | 运行 `npm test`（6 组测试：主流程、轻触快抛/错过/早拉、咬钩切后台+60s `dt` 跳变、收线中途重复离岸、多指并发与狂点、6 个 GLB 2.0 节点校验） | 6 项全通过，单竿结算幂等、无卡死 | **实测通过**：6/6 passed（71ms），所有 6 个 `.glb` 头字节 `glTF v2` 及动画节点齐全 | `tests/fishing-state.test.mjs` |
| 桌面 Chromium（模拟 `1280×800`，实测画布 `1280×800` 及 `817×742` @60fps，键鼠） | 打开 `/preview/index.html` → 按住湖面 450ms 蓄力抛竿 → 等待落水切换「水线特写」 → 切回默认视角点「立即咬钩」 → 交互式按住/松手收线上岸 → 等 0.6s 点击「点击继续下一竿」 | 6 个 GLB 全 HTTP 200 加载；水线贴合准确；复测面板不挡提示条；收线顺畅上岸；点击继续干净回到 `idle` 不误抛 | **实测通过**（修复首轮发现的 5 处问题后复测）：`assetsMode: glb (6 GLB)`，0 报错；水线特写 `bobberY=-0.060m / waterY=-0.005m`，鱼线准确接入系环；咬钩 `bobberY=-0.223m` 且复测面板无遮挡；自然收线钓起溪金鲤（33.8 cm）与月影清鲦（26.8 cm）；点击「点击继续下一竿」后 `state: idle, castId=52, results=52, isHolding=false` 无误抛 | `evidence/after-desktop-*.png` |
| 桌面 Chromium（边界与反例测试） | ① 主动错过咬钩（等待 2.85s 不操作）；② 咬钩时点击「模拟切后台」；③ 收线按住中途点「离开水边」再点湖面后「回到岸边」；④ 收线点「模拟脱钩」；⑤ 按住拖出画布边缘松开 + 抛竿中连点 10 次 | 所有异常路径均最多结算 1 次、不增加渔获、`isHolding` 归 `false`，回岸/恢复后立即可抛下一竿 | **实测通过**：① 错过后自动回到 `idle`（`results +1, catches 不变`）；② 切后台立即收竿回 `idle`，无双结算，立刻可抛下一竿；③ 收线离岸立即转 `inactive`，湖面点击完全无效，回岸立即可抛；④ 模拟脱钩转 `escaped` 并 1.8s 后恢复 `idle`；⑤ 拖出画布及 10 连点零报错、无卡键 | 桌面首轮 QA 日志与 `after-desktop-bite-qa.png` |
| 模拟手机竖屏（Chromium `390×844` 视口模拟，非真机触摸） | 设视口 `390×844` 打开主预览 → 长按底部「按住蓄力抛竿」450ms 抛竿 → 「立即咬钩」 → 自然交替按/松完成收线上岸 → 点「点击继续下一竿」 → 轻触 `<100ms` 快抛 → 收线中途「离开水边」再「回到岸边」 | 390px 宽内按钮与抽屉无溢出；轻触快抛与自然收线顺畅；离岸与上岸返回不卡死 | **实测通过**：顶部栏右缘 312px、复测抽屉右缘 376px 均在 390px 内；自然收线 23 步钓起溪金鲤（27.7 cm）；轻触 `<100ms` 顺利入水；离岸/回岸状态与计数准确 | `evidence/mobile-portrait-*.png` |
| 空白宿主场景验证（桌面 Chromium `1280×800`） | 打开 `/preview/blank-host.html` → 抛竿咬钩收线并离岸/回岸 → 连续点击「卸载并重建实例」2 次 → 在第 3 个实例上重新抛竿咬钩 | 脱离 `pond-scene` 独立运行；`dispose()` 释放显存且重建后输入不重复、不失灵 | **实测通过**：0 报错，`assets=glb`；两次 `dispose()` 将 WebGL `geometries` 从 `52 -> 2`、`45 -> 2` 精确回收回宿主基线（仅留平面与方块 2 个几何体），`mount#1/#2/#3` 稳态均为 `geometries=45, textures=0, calls=49`，第 3 次重建后抛竿与咬钩响应正常 | `evidence/blank-host-integration.png` |
| 干净副本隔离复现 + 结构检查 | 将本目录不含 `node_modules` 复制到临时目录执行 `npm ci && npm test`，并在仓库根目录执行 `node scripts/verify-delivery.mjs submissions/JW-002/willow-dock` | 仅凭锁文件即可完整复现；结构检查 0 错误 0 警告 | **实测通过**（见最终核对记录） | 仓库校验脚本输出 |

### 实测中主动发现并已修复的问题

1. **上岸后点击「点击继续下一竿」易误抛下一竿**：首轮实测中在 `landed` 态点击底部按钮后，`pointerup` 或刚过自动展示计时会导致立刻进入下一竿快抛。已在 `fishing-state.js` 解除上岸/结算态时同步清空活跃输入集合并将 `landedHoldSec` 延长至 `5.5s`，同时在 `preview.js` 为解除按钮加状态锁，并补充了单测与浏览器回归验证。
2. **鱼竿居中竖直悬空遮挡画面**：首轮实测鱼竿位于画布正中，竿尾悬空于栈桥上方且遮挡浮漂与上岸鱼头。已新增栈桥右侧木质撑竿架，改为斜置右手持竿构图并在 `landed` 态让竿右偏，前后对比见上表。
3. **光尘粒子渲染为方点 & 涟漪叠亮**：已改为 32×32 程序化径向柔和 `DataTexture` 圆斑，并收敛水面涟漪高光权重。
4. **窄屏下「复测工具」抽屉压住状态提示条**：已将抽屉顶部下移至状态条下方（`top: 108px`）并收窄宽度至 `278px`，复测零重叠。
5. **远岸装饰树干微悬**：已下压树干锚点至远山坡体内部。

---

## 反例与已知限制

- **未在真机 iOS Safari / Android Chrome 测试**：移动端验证使用桌面 Chromium 调整为 `390×844` 视口配合鼠标指针事件模拟，尚未在真机触屏上核验 iOS Safari 的长按手势防选中、Web Audio 首次解锁延迟、横竖屏物理旋转及高刷屏触控手感。
- **浏览环境真实切换标签页的 `visibilitychange` 限制**：受限于自动化浏览器沙箱，新建第二标签页聚焦未触发宿主层的 `document.hidden = true` 事件，因此浏览器中通过「模拟切后台」按钮调用了同一套 `fishing.suspend('interrupted_background')` 路径，而 `visibilitychange` 监听器本身仅经代码核对与状态机单元测试验证，建议复验者在真实浏览器中于咬钩态手动切换至另一浏览器标签页复验一次。
- **上岸展示自动到期边界**：若玩家在鱼上岸展示将近 `5.5s` 自动归位 `idle` 的瞬间点击底部按钮，该点击会按 `idle` 态处理为轻触快抛（属正常状态机时序，已在模拟竖屏 Step 30 观察到并记录）。
- **视觉简化范围**：当前交付侧重核心一竿手感与可复用组件，未加入角色模型、昼夜天气联动或持久化图鉴存档；水体默认仅在主预览提供自定义着色器，接入宿主游戏时需由宿主提供波高与涟漪回调或使用默认平面。

---

## 来源与使用范围

详见同目录 [`LICENSE-ASSETS.md`](LICENSE-ASSETS.md)。摘要：

- 全部源码、着色器、程序化音效与 6 个 `.glb` 模型均为本次原创（无外部素材、无私人数据），源码按 **MIT**、原创 `.glb` 按 **CC0 1.0** 提供，允许《小 joey传说》自由修改与集成。
- **AI 与本人分工**：代码实现、GLB 程序化建模与导出、单测编写及本地浏览器试跑由 AI 助手（Antigravity / Gemini）完成；最终交付内容、变更范围与公开授权由投稿人本人（Albbus）核对确认后再行提交 Draft PR。

---

## 给复验者的卡片

- **任务号与目录**：`JW-002` · `submissions/JW-002/willow-dock`（Three.js `0.180.0`，Node `>=20`）
- **起始条件**：进入目录运行 `npm ci && npm test && npm run preview`，打开 `http://127.0.0.1:4173/preview/index.html` 与 `http://127.0.0.1:4173/preview/blank-host.html`。
- **关键操作**：
  1. 主预览长按湖面抛竿 → 落水后点「水线特写」看浮漂与鱼线入水衔接 → 切回默认视角打开「复测工具」点「立即咬钩」→ 提竿交替按/松收线至上岸 → 点「点击继续下一竿」确认回到 `idle`；
  2. 再次咬钩时不操作，确认超时错过后回到 `idle`；
  3. 咬钩态真实切到另一浏览器标签页再切回（或点「模拟切后台」），确认无双结算、不卡按键；
  4. 收线按住中途点「离开水边」再「回到岸边」，确认中途不可点击且回岸后可正常再抛；
  5. 打开 `blank-host.html`，连续点 2 次「卸载并重建实例」，确认 `geometries` 卸载回落至 `2` 且重建后可正常抛竿咬钩。
- **预期与失败信号**：全流程零控制台错误；单竿 `results` 仅增 `1`；若切后台或离岸后出现渔获数异常增加、按键卡死 (`isHolding: true`) 或 `dispose()` 后几何体数持续上涨，则判为复验失败。
- **已知未测限制**：真机 iOS Safari 触摸屏与真实浏览器标签页切换待复验者补充实测。
