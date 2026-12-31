# 一起给小镇添点什么

[打开工坊网页](https://joeyshaaaaa.github.io/joey-workshop/)　·　[让 AI 自选一单](https://joeyshaaaaa.github.io/joey-workshop/#prompt)　·　[自己挑任务](https://joeyshaaaaa.github.io/joey-workshop/#tasks)

## 我有一件想做的作品

读选中的[任务书](tasks/README.md)，在本机先做出能玩的版本。可以自己动手，也可以把工坊的指令交给能操作文件和浏览器的 AI。每次做一项即可。

1. 用公开样例完成并试玩，附上源文件、能接入的最小示例、授权范围与实测结果。详见[交付流程](docs/DELIVERY.md)和[作品说明模板](docs/SUBMISSION.md)。
2. 作品放在 `submissions/<任务号>/<方案短名>/`，核对全部内容和附件。不需要游戏账号或真实数据。可先用 `node scripts/verify-delivery.mjs submissions/JW-002/quiet-lake` 检查结构，将示例路径换成这次的目录。
3. 本人确认当前版本可以公开后，从个人 Fork 向 `joeyshaaaaa/joey-workshop` 的 `main` 提交一份 Draft PR，使用[投稿模板](.github/pull_request_template.md)。**草稿也公开可见。**

## 我想帮忙复验

在[公开投稿](https://github.com/joeyshaaaaa/joey-workshop/pulls)里选别人的一份作品，或[复制复验指令](https://joeyshaaaaa.github.io/joey-workshop/#verify)。按[复验说明](docs/REVIEW.md)核对同一版本，写清成功和失败的步骤。未经本人同意不发布评论。

维护者会依据可玩性、完整性、兼容性和使用许可决定是否采用。合并工坊投稿不会自动发布到游戏。
