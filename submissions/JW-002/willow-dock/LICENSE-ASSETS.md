# 素材来源与使用许可 · JW-002 Willow Dock

本作品目录（`submissions/JW-002/willow-dock/`）内所有代码、着色器、3D 模型与程序化音效均为本次独立原创制作，不依赖《小 joey传说》私人代码、游戏账号、真实照片或任何来源不明的第三方资产。

## 逐项清单与授权范围

| 路径 | 类型 | 作者 / 来源 | 许可协议 | 署名要求 | 允许修改与集成范围 | AI 辅助说明 |
| --- | --- | --- | --- | --- | --- | --- |
| `src/**/*.js`, `src/scripts/export-glb.mjs`, `preview/**/*`, `tests/**/*` | ESM 源码、GLSL 水面着色器、Web Audio 程序化音效、预览与测试 | 投稿人 Albbus（AI 辅助编写并经本人复核后公开） | MIT License | 保留原作者/贡献者声明即可 | 允许《小 joey传说》及社区自由修改、二次开发与集成到网页游戏 | 由 AI（Antigravity / Gemini）根据任务书生成源码与测试脚本，并在本地执行测试与浏览器实测；公开前由投稿人本人最终核对 |
| `assets/bamboo-rod.glb` | 原创 glTF 2.0 3D 竹制鱼竿模型（含 `RodSeg1..5`、`RodTip`、`ReelCrank` 关节） | 原创程序化生成（由 `src/assets/rod-geometry.js` + `src/scripts/export-glb.mjs` 导出） | CC0 1.0 Universal（或同 MIT 授权使用） | 无强制署名要求（欢迎标注贡献者） | 允许任意修改拓扑、重绘材质并直接接入《小 joey传说》 | 几何建模代码由 AI 编写并经 Three.js `GLTFExporter` 确定性导出 |
| `assets/wooden-bobber.glb` | 原创 glTF 2.0 漆木浮漂模型（含 `LineEyelet` 系线环节点） | 原创程序化生成（由 `src/assets/bobber-geometry.js` + `src/scripts/export-glb.mjs` 导出） | CC0 1.0 Universal | 无强制署名要求 | 允许修改与游戏集成 | 同上 |
| `assets/fish-golden-carp.glb`, `fish-jade-perch.glb`, `fish-sunset-koi.glb`, `fish-moon-loach.glb` | 4 种原创风格化 3D 鱼类模型（含 `TailPivot`、`LeftFinPivot`、`RightFinPivot`、`MouthAnchor`） | 原创程序化生成（由 `src/assets/fish-geometry.js` + `src/fish-catalog.js` 导出） | CC0 1.0 Universal | 无强制署名要求 | 允许修改、替换贴图或直接接入游戏 | 同上 |
| `evidence/*.png` | 本地预览实测截图 | 本次本地浏览器运行截取 | CC-BY 4.0（用于本仓库评审与展示） | 保留 PR / 仓库出处 | 允许用于本任务复验与展示 | 浏览器自动化实测截屏并经人工核对 |
| `three@0.180.0`（通过 `package.json` / `package-lock.json` 声明，未提交 `node_modules`） | 第三方运行时依赖 | Three.js authors (https://threejs.org) | MIT License | 按 Three.js MIT 许可保留版权声明 | 按 MIT 许可作为运行依赖引入 | 标准开源渲染引擎 |

## 明确说明

- **无外部联网素材**：运行预览与空白场景接入均不请求外链 CDN 贴图、字体或音频文件。
- **声音实现**：全部水花、抛竿、咬钩与上岸提示音由 `src/audio-synth.js` 通过浏览器原生 Web Audio API 实时合成，无外部音频样本。
- **公开授权边界**：本文件随 Draft PR 经投稿人本人确认后生效；公开提交代表允许维护者在本仓库及《小 joey传说》范围内评估、复验、修改并决定是否集成，不构成替任何第三方授予未列明权利。
