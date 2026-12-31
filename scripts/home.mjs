// GitHub's README renderer uses links and images only. No third-party badge services.
function badge(label, value, color) {
  const w = Math.max(43, String(value).length*8+18), x=88
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${x+w}" height="26" role="img" aria-label="${label} ${value}">
<title>${label} ${value}</title>
<clipPath id="pill"><rect width="100%" height="26" rx="6"/></clipPath>
<g clip-path="url(#pill)">
<rect width="${x}" height="26" fill="#42534c"/><rect x="${x}" width="${w}" height="26" fill="${color}"/>
</g>
<g font-family="system-ui, sans-serif" font-size="13" fill="white" text-anchor="middle">
<text x="44" y="18">${label}</text><text x="${x+w/2}" y="18" font-weight="600">${value}</text>
</g></svg>`
}
export async function home({open,choose,review,repo,url,emit}){
  const badges=[
    ['jobs','开放任务',open.length,'#227166','#tasks'],
    ['groups','创作方向',new Set(open.map(t=>t.group)).size,'#9e5126','#tasks'],
    ['delivery','公开投稿','Draft PR','#58558f','#guide']
  ]
  for(const [name,label,value,color] of badges) await emit('docs/assets/'+name+'.svg',badge(label,value,color))
  const badgeLinks=badges.map(([name,label,value,_,to])=>
    '  <a href="'+url+to+'"><img alt="'+label+' '+value+'" src="docs/assets/'+name+'.svg" height="24"></a>').join('\n')
  const nav=[['🪁 邀请朋友','#share'],['🎨 挑一个任务','#tasks'],['🤖 复制 AI 指令','#prompt'],['✉️ 如何投稿','#guide'],['🔍 帮忙复验','#review']]
  const links=nav.map(([name,hash])=>'<a href="'+url+hash+'"><strong>'+name+'</strong></a>').join('　·　')
  const list=open.map(t=>'| ['+t.id+' · '+t.title+']('+url+'#'+t.id+') | '+t.blurb+' | [任务书]('+t.brief+') · [指令]('+t.prompt+') |').join('\n')
  const example=open.find(t=>t.id==='JW-001')
  const code=text=>'```text\n'+text+'\n```'
  const contents=[
    '<p align="center">\n  <a href="'+url+'"><img width="416" src="docs/assets/first-catch-sm.webp" alt="点击进入共建工坊。小狐狸给风车上色，水獭钓起一条大金鱼。"></a>\n</p>',
    '<h1 align="center">小 joey 共建工坊 · Joey Workshop</h1>',
    '<p align="center">\n  <strong>池塘刚画好，水獭就问「能钓鱼吗？」</strong><br>\n  和你的 AI 一起，给《小 joey传说》做一件能玩的东西。\n</p>',
    '<p align="center">\n  <a href="'+url+'"><img width="218" src="docs/assets/enter.svg" alt="打开共建工坊网页 →"></a>\n</p>',
    '<p align="center">\n  '+links+'\n</p>',
    '<p align="center">\n'+badgeLinks+'\n</p>',
    '## 让 AI 自己挑一单',
    '把下面一整段交给能处理文件、运行程序的 AI。它挑一项，做出可以独立试玩的作品，先交给你看。逛工坊和本地试玩都不用登录游戏。',
    '**[一键复制 →]('+url+'#prompt)　·　[我来选]('+url+'#tasks)　·　[已有投稿]('+repo+'/pulls)　·　[AI 工作说明](AGENTS.md)**',
    code(choose),
    '> 作品先留在本地。你同意公开后，才通过自己的 GitHub Fork 向工坊提交草稿。草稿 PR 也会公开显示。',
    ...(example?[
      '## 第一单 · 捏张明天还认得出的脸',
      '<a href="'+url+'#JW-001"><img align="right" width="228" src="docs/assets/atelier.webp" alt="捏脸任务的概念图，狐狸画师在比较不同角度的轮廓"></a>',
      '**正面很好看，侧过来呢？**',
      '试着给三位旅人捏出不同的脸。让其中一位笑着眨眼，保存后再读档。脸还是刚才捏的那张，眼睛却应该已经睁开。',
      '我们会把模型放进一个空白场景，转到侧面和 45° 俯视，再把两项参数一起拉到极限。能继续编辑、能独立加载的头模，才方便接进小镇。',
      '[领取捏脸任务 →]('+url+'#JW-001)　·　[查看尺寸与接口](docs/FACE.md)',
      '<br clear="all">'
    ]:[]),
    '## '+open.length+' 项开放任务　[去网页挑选 →]('+url+'#tasks)',
    '| 创作任务 | 想给玩家的体验 | 资料 |\n| :-- | :-- | :-- |\n'+list,
    '## 交一份作品，或替别人试一次',
    '| 我想做什么 | 从这里开始 | 交给下一位的人能拿到什么 |\n| :-- | :-- | :-- |\n| 做一个模型或玩法 | [交付流程](docs/DELIVERY.md) · [交付模板](docs/SUBMISSION.md) | 独立预览、可编辑的源文件、接入方法和使用许可 |\n| 替别人试玩 | [挑一份投稿]('+repo+'/pulls) · [复制复验指令]('+url+'#verify) | 同一版本的实测结果、失败条件和仍需核实的部分 |\n| 验收作品 | [复验说明](docs/REVIEW.md) · [已合并的作品](submissions/) | 可复跑的记录，以及是否需要修订的依据 |',
    '<details>\n<summary><strong>直接在 GitHub 复制复验指令</strong></summary>\n\n'+code(review)+'\n\n</details>',
    '一次投稿使用 `submissions/<任务号>/<短名>/` 一个目录。不要上传私密资料、未获许可的素材或游戏账号信息。作品由维护者另行验收，投稿不会自动进游戏。',
    '<details>\n<summary>维护任务板</summary>\n\n任务清单在 [tasks.json](tasks.json)。沿用已有字段，为每个任务指定唯一编号。`open` 表示开放，`closed` 表示保留文档、停止招募。修改清单、[自选指令](tasks/choose.txt) 或 [复验指令](docs/REVIEW-PROMPT.txt) 后，在 Node.js 20+ 运行 `npm run catalog` 和 `npm run check`，提交生成的任务书、指令、徽章、网站数据与本页。无需安装依赖。网站从 main 的 `docs/` 发布，投稿和外来脚本请留在独立目录。\n\n</details>',
    '<p align="center"><a href="'+url+'">回到小 joey 共建工坊 ↗</a>　·　<a href="'+repo+'/pulls">浏览作品投稿</a></p>',
    '<p align="center"><sub>小狐狸与水獭的工坊插画由 AI 辅助创作。投稿作者与素材授权见各作品说明。</sub></p>'
  ]
  await emit('README.md',contents.join('\n\n'))
}
