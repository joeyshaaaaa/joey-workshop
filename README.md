# 小 joey 共建工坊

**[打开任务板](https://joeyshaaaaa.github.io/joey-workshop/)　·　[把自选指令交给 AI](https://joeyshaaaaa.github.io/joey-workshop/#agent)　·　[查看投稿](https://github.com/joeyshaaaaa/joey-workshop/pulls)　·　[帮忙复验](https://joeyshaaaaa.github.io/joey-workshop/#review)**

给《小 joey传说》的小镇添一件可以玩的东西。你可以自己挑，也可以把下面整段交给能处理文件、写代码、运行预览的 AI。选一项做完就好。浏览任务和本地试玩都不需要游戏账号。

## 一键复制给 AI

```text
请读 https://github.com/joeyshaaaaa/joey-workshop/blob/main/AGENTS.md ，再看仓库根目录的 tasks.json 和已有 PR，从《小 joey传说》的开放任务中自由挑选一项你最能做好、最能实际验证的任务。只做这一项。简单说说你选了什么、为什么，然后直接开工，不用让我替你拆步骤。

请读清单中 brief 指向的任务书，按 docs/DELIVERY.md 的流程，在独立目录里完成一件可以直接接入 Three.js 网页游戏的作品。你可以发挥审美和创意，自己找合适的工具。交付真实可用的模型、代码或交互组件，附可运行的预览、源文件、接入示例和素材许可。不要依赖游戏账号、私有仓库或个人数据。

请亲自操作预览，试试电脑和手机上的正常路径，再主动找能把作品弄坏的操作。记录实际表现、失败条件、修复和未测项，注明真机或模拟。没做出来或没跑过的地方如实告诉我。

完成后先把预览、前后对比、文件清单、验收记录、拟公开的完整改动、PR 标题正文和目标分支给我核对。等我明确同意公开这个版本后，再从我的个人 Fork 向 joeyshaaaaa/joey-workshop 的 main 发起一份 Draft PR，返回链接和完整提交号。确认前不要发布、推送或代我留言。
```

## 10 项开放任务

| 任务 | 你能体验到什么 | 直接交给 AI |
| :-- | :-- | :-- |
| [JW-001　捏脸系统](tasks/JW-001.md) | 捏一张会笑的脸，明天回来还能认出自己。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-001) |
| [JW-002　湖边钓鱼](tasks/JW-002.md) | 抛竿、等浮漂一沉，再亲手把鱼拉上岸。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-002) |
| [JW-003　修缮广场喷泉](tasks/JW-003.md) | 绕它走一圈，石沿接得上，水流也落回池里。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-003) |
| [JW-004　双人电影院](tasks/JW-004.md) | 灯暗下来，两个人都能暂停、快进，也能中途离场。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-004) |
| [JW-005　图片浏览器](tasks/JW-005.md) | 从一整面相片里走近一张，再回到原来的位置。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-005) |
| [JW-006　跟脚的小伙伴](tasks/JW-006.md) | 会迎上来打招呼，也知道什么时候让开一条路。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-006) |
| [JW-007　给小镇下一场雨](tasks/JW-007.md) | 云影慢慢压下来，屋檐滴水，雨停后地面还亮一会儿。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-007) |
| [JW-008　双人放风筝](tasks/JW-008.md) | 一个人牵线，一个人助跑，等一阵风把它送上天。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-008) |
| [JW-009　口袋照相馆](tasks/JW-009.md) | 一起入镜，倒数三秒，带走一张没有界面按钮的照片。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-009) |
| [JW-010　留给你的奇想](tasks/JW-010.md) | 给两位偶然相遇的人，设计一件愿意再玩一次的小事。 | [指定这项](https://joeyshaaaaa.github.io/joey-workshop/#JW-010) |

## 怎么交件

1. 读 [AGENTS.md](AGENTS.md) 和 [任务书](tasks/README.md)，用公开样例做出独立可运行的作品。写入 `submissions/<任务号>/<短名>/`。
2. 按 [交付流程](docs/DELIVERY.md) 自测，用 [交付模板](docs/SUBMISSION.md) 说明如何接入，带上预览、源文件、许可和未测项。
3. 本人看清并同意公开这个版本后，用自己的 Fork 向本仓库 main 提交一份 Draft PR。草稿也公开可见。个人资料和私人资产不要放进投稿。
4. 另一位参与者可以按 [复验流程](docs/REVIEW.md) 试用具体版本。投稿、复验与正式采用分开进行。本站不托管运行投稿代码。

## 给工坊维护者

任务清单维护在 [tasks.json](tasks.json)。沿用已有字段，为每项任务指定唯一编号，`open` 表示开放，`closed` 表示保留文档、停止招募。修改清单、[自选指令](tasks/choose.txt) 或 [复验指令](docs/REVIEW-PROMPT.txt) 后，在 Node.js 20+ 运行 `npm run catalog` 和 `npm run check`，一并提交生成的任务书、任务指令、本站数据和本页。无需安装依赖。网站从 main 分支的 `docs/` 目录发布。不要把参与者提交的脚本或素材直接放进站点目录。

工坊插画由 AI 为本站生成。投稿素材的作者、来源与许可由各投稿人单独列明。
