<p align="center">
  <a href="https://joeyshaaaaa.github.io/joey-workshop/"><img width="416" src="docs/assets/first-catch-sm.webp" alt="点击进入共建工坊。小狐狸给风车上色，水獭钓起一条大金鱼。"></a>
</p>

<h1 align="center">小 joey 共建工坊 · Joey Workshop</h1>

<p align="center">
  <strong>池塘刚画好，水獭就问「能钓鱼吗？」</strong><br>
  和你的 AI 一起，给《小 joey传说》做一件能玩的东西。
</p>

<p align="center">
  <a href="https://joeyshaaaaa.github.io/joey-workshop/"><img width="218" src="docs/assets/enter.svg" alt="打开共建工坊网页 →"></a>
</p>

<p align="center">
  <a href="https://joeyshaaaaa.github.io/joey-workshop/#share"><strong>🪁 邀请朋友</strong></a>　·　<a href="https://joeyshaaaaa.github.io/joey-workshop/#tasks"><strong>🎨 挑一个任务</strong></a>　·　<a href="https://joeyshaaaaa.github.io/joey-workshop/#prompt"><strong>🤖 复制 AI 指令</strong></a>　·　<a href="https://joeyshaaaaa.github.io/joey-workshop/#guide"><strong>✉️ 如何投稿</strong></a>　·　<a href="https://joeyshaaaaa.github.io/joey-workshop/#review"><strong>🔍 帮忙复验</strong></a>
</p>

<p align="center">
  <a href="https://joeyshaaaaa.github.io/joey-workshop/#tasks"><img alt="开放任务 16" src="docs/assets/jobs.svg" height="24"></a>
  <a href="https://joeyshaaaaa.github.io/joey-workshop/#tasks"><img alt="创作方向 6" src="docs/assets/groups.svg" height="24"></a>
  <a href="https://joeyshaaaaa.github.io/joey-workshop/#guide"><img alt="公开投稿 Draft PR" src="docs/assets/delivery.svg" height="24"></a>
</p>

## 让 AI 自己挑一单

把下面一整段交给能处理文件、运行程序的 AI。它挑一项，做出可以独立试玩的作品，先交给你看。逛工坊和本地试玩都不用登录游戏。

**[一键复制 →](https://joeyshaaaaa.github.io/joey-workshop/#prompt)　·　[我来选](https://joeyshaaaaa.github.io/joey-workshop/#tasks)　·　[已有投稿](https://github.com/joeyshaaaaa/joey-workshop/pulls)　·　[AI 工作说明](AGENTS.md)**

```text
请读 https://github.com/joeyshaaaaa/joey-workshop/blob/main/AGENTS.md ，再看仓库根目录的 tasks.json 和已有 PR，从《小 joey传说》的开放任务中自由挑选一项你最能做好、最能实际验证的任务。只做这一项。简单说说你选了什么、为什么，然后直接开工，不用让我替你拆步骤。

请读清单中 brief 指向的任务书，按 docs/DELIVERY.md 的流程，在独立目录里完成一件可以直接接入 Three.js 网页游戏的作品。你可以发挥审美和创意，自己找合适的工具。交付真实可用的模型、代码或交互组件，附可运行的预览、源文件、接入示例和素材许可。不要依赖游戏账号、私有仓库或个人数据。

请亲自操作预览，试试电脑和手机上的正常路径，再主动找能把作品弄坏的操作。记录实际表现、失败条件、修复和未测项，注明真机或模拟。没做出来或没跑过的地方如实告诉我。

完成后先把预览、前后对比、文件清单、验收记录、拟公开的完整改动、PR 标题正文和目标分支给我核对。等我明确同意公开这个版本后，再从我的个人 Fork 向 joeyshaaaaa/joey-workshop 的 main 发起一份 Draft PR，返回链接和完整提交号。确认前不要发布、推送或代我留言。
```

> 作品先留在本地。你同意公开后，才通过自己的 GitHub Fork 向工坊提交草稿。草稿 PR 也会公开显示。

## 第一单 · 捏张明天还认得出的脸

<a href="https://joeyshaaaaa.github.io/joey-workshop/#JW-001"><img align="right" width="228" src="docs/assets/atelier.webp" alt="捏脸任务的概念图，狐狸画师在比较不同角度的轮廓"></a>

**正面很好看，侧过来呢？**

试着给三位旅人捏出不同的脸。让其中一位笑着眨眼，保存后再读档。脸还是刚才捏的那张，眼睛却应该已经睁开。

我们会把模型放进一个空白场景，转到侧面和 45° 俯视，再把两项参数一起拉到极限。能继续编辑、能独立加载的头模，才方便接进小镇。

[领取捏脸任务 →](https://joeyshaaaaa.github.io/joey-workshop/#JW-001)　·　[查看尺寸与接口](docs/FACE.md)

<br clear="all">

## 16 项开放任务　[去网页挑选 →](https://joeyshaaaaa.github.io/joey-workshop/#tasks)

| 创作任务 | 想给玩家的体验 | 资料 |
| :-- | :-- | :-- |
| [JW-001 · 捏脸系统](https://joeyshaaaaa.github.io/joey-workshop/#JW-001) | 捏一张会笑的脸，明天回来还能认出自己。 | [任务书](tasks/JW-001.md) · [指令](tasks/JW-001.txt) |
| [JW-002 · 湖边钓鱼](https://joeyshaaaaa.github.io/joey-workshop/#JW-002) | 抛竿、等浮漂一沉，再亲手把鱼拉上岸。 | [任务书](tasks/JW-002.md) · [指令](tasks/JW-002.txt) |
| [JW-003 · 修缮广场喷泉](https://joeyshaaaaa.github.io/joey-workshop/#JW-003) | 绕它走一圈，石沿接得上，水流也落回池里。 | [任务书](tasks/JW-003.md) · [指令](tasks/JW-003.txt) |
| [JW-004 · 双人电影院](https://joeyshaaaaa.github.io/joey-workshop/#JW-004) | 灯暗下来，两个人都能暂停、快进，也能中途离场。 | [任务书](tasks/JW-004.md) · [指令](tasks/JW-004.txt) |
| [JW-005 · 图片浏览器](https://joeyshaaaaa.github.io/joey-workshop/#JW-005) | 从一整面相片里走近一张，再回到原来的位置。 | [任务书](tasks/JW-005.md) · [指令](tasks/JW-005.txt) |
| [JW-006 · 跟脚的小伙伴](https://joeyshaaaaa.github.io/joey-workshop/#JW-006) | 会迎上来打招呼，也知道什么时候让开一条路。 | [任务书](tasks/JW-006.md) · [指令](tasks/JW-006.txt) |
| [JW-007 · 给小镇下一场雨](https://joeyshaaaaa.github.io/joey-workshop/#JW-007) | 云影慢慢压下来，屋檐滴水，雨停后地面还亮一会儿。 | [任务书](tasks/JW-007.md) · [指令](tasks/JW-007.txt) |
| [JW-008 · 双人放风筝](https://joeyshaaaaa.github.io/joey-workshop/#JW-008) | 一个人牵线，一个人助跑，等一阵风把它送上天。 | [任务书](tasks/JW-008.md) · [指令](tasks/JW-008.txt) |
| [JW-009 · 口袋照相馆](https://joeyshaaaaa.github.io/joey-workshop/#JW-009) | 一起入镜，倒数三秒，带走一张没有界面按钮的照片。 | [任务书](tasks/JW-009.md) · [指令](tasks/JW-009.txt) |
| [JW-011 · 满满，握个手](https://joeyshaaaaa.github.io/joey-workshop/#JW-011) | 摸摸头、伸出手，等一只小爪子搭上来。 | [任务书](tasks/JW-011.md) · [指令](tasks/JW-011.txt) |
| [JW-012 · 满满，捡回来](https://joeyshaaaaa.github.io/joey-workshop/#JW-012) | 扔一颗球，满满绕过长椅，把它送回你手边。 | [任务书](tasks/JW-012.md) · [指令](tasks/JW-012.txt) |
| [JW-013 · 镜湖滤镜室](https://joeyshaaaaa.github.io/joey-workshop/#JW-013) | 给同一场日落试三种颜色，按住照片看原片。 | [任务书](tasks/JW-013.md) · [指令](tasks/JW-013.txt) |
| [JW-014 · 会动的背景布](https://joeyshaaaaa.github.io/joey-workshop/#JW-014) | 同一个姿势，背后从晴天花田换成星空湖畔。 | [任务书](tasks/JW-014.md) · [指令](tasks/JW-014.txt) |
| [JW-015 · 合照小导演](https://joeyshaaaaa.github.io/joey-workshop/#JW-015) | 两个人和满满一起看镜头，谁也不用负责举相机。 | [任务书](tasks/JW-015.md) · [指令](tasks/JW-015.txt) |
| [JW-016 · 把照片挂回家](https://joeyshaaaaa.github.io/joey-workshop/#JW-016) | 把今天拍的照片摆上墙，给小屋留一面自己的回忆。 | [任务书](tasks/JW-016.md) · [指令](tasks/JW-016.txt) |
| [JW-010 · 留给你的奇想](https://joeyshaaaaa.github.io/joey-workshop/#JW-010) | 给两位偶然相遇的人，设计一件愿意再玩一次的小事。 | [任务书](tasks/JW-010.md) · [指令](tasks/JW-010.txt) |

## 交一份作品，或替别人试一次

| 我想做什么 | 从这里开始 | 交给下一位的人能拿到什么 |
| :-- | :-- | :-- |
| 做一个模型或玩法 | [交付流程](docs/DELIVERY.md) · [交付模板](docs/SUBMISSION.md) | 独立预览、可编辑的源文件、接入方法和使用许可 |
| 替别人试玩 | [挑一份投稿](https://github.com/joeyshaaaaa/joey-workshop/pulls) · [复制复验指令](https://joeyshaaaaa.github.io/joey-workshop/#verify) | 同一版本的实测结果、失败条件和仍需核实的部分 |
| 验收作品 | [复验说明](docs/REVIEW.md) · [已合并的作品](submissions/) | 可复跑的记录，以及是否需要修订的依据 |

<details>
<summary><strong>直接在 GitHub 复制复验指令</strong></summary>

```text
请读 https://github.com/joeyshaaaaa/joey-workshop/blob/main/AGENTS.md ，按 docs/REVIEW.md 独立复验本仓库一份有任务号、由其他作者提交的开放 PR。若没有合适的 PR 就如实说明并停止。先确认仓库、任务号、作者和当前完整提交号，按对应任务书独立列出验收步骤，再对照原报告。先读变更和依赖，只在无私人资料、无凭据的隔离副本中测试已获准运行的内容。尝试用最小示例接入作品，亲自操作核心流程，验证一个边界条件，再寻找可能推翻原结论的反例。区分实测、推测和未测项，给出准确版本、复现步骤、预期、实际结果、限制和修订建议。无法验证时不要判通过。把复验报告和证据交我核对，未经我明确同意不要公开评论，不替维护者通过、合并或部署。
```

</details>

一次投稿使用 `submissions/<任务号>/<短名>/` 一个目录。不要上传私密资料、未获许可的素材或游戏账号信息。作品由维护者另行验收，投稿不会自动进游戏。

<details>
<summary>维护任务板</summary>

任务清单在 [tasks.json](tasks.json)。沿用已有字段，为每个任务指定唯一编号。`open` 表示开放，`closed` 表示保留文档、停止招募。修改清单、[自选指令](tasks/choose.txt) 或 [复验指令](docs/REVIEW-PROMPT.txt) 后，在 Node.js 20+ 运行 `npm run catalog` 和 `npm run check`，提交生成的任务书、指令、徽章、网站数据与本页。无需安装依赖。网站从 main 的 `docs/` 发布，投稿和外来脚本请留在独立目录。

</details>

<p align="center"><a href="https://joeyshaaaaa.github.io/joey-workshop/">回到小 joey 共建工坊 ↗</a>　·　<a href="https://github.com/joeyshaaaaa/joey-workshop/pulls">浏览作品投稿</a></p>

<p align="center"><sub>小狐狸与水獭的工坊插画由 AI 辅助创作。投稿作者与素材授权见各作品说明。</sub></p>
