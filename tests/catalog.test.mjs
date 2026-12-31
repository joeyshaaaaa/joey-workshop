import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=async name=>(await readFile(resolve(root,name),'utf8')).trim()
const source=JSON.parse(await read('tasks.json'))
const json=(await read('docs/catalog.js')).split('window.JOEY_CATALOG = ')[1].slice(0,-1)
const data=JSON.parse(json)
const repo='https://github.com/joeyshaaaaa/joey-workshop'

test('可见任务等于开放清单，首两单保持捏脸和钓鱼',async()=>{
  assert.equal(data.repo,repo)
  assert.deepEqual(data.tasks.map(t=>t.id),source.filter(t=>t.status==='open').map(t=>t.id))
  assert.deepEqual(source.slice(0,2).map(t=>t.title),['捏脸系统','湖边钓鱼'])
  assert.equal(new Set(source.map(t=>t.id)).size,source.length)
  const art=await read('docs/art.js')
  for(const t of source) {
    for (const key of ['title','goal','blurb','deliver','verify','edge','freedom','group','icon']) assert.ok(t[key]?.trim(),t.id+' '+key)
    assert.ok(art.includes(t.icon+':'),t.id+' icon')
  }
})

test('自选、每张任务书、站点和 GitHub 复制相同的指令',async()=>{
  assert.equal(data.choose,await read('tasks/choose.txt'))
  assert.ok((await read('README.md')).includes(data.choose))
  assert.match(data.choose,/tasks\.json/)
  assert.match(data.choose,/只做这一项/)
  assert.doesNotMatch(data.choose,/JW-\d{3}/)
  for (const t of data.tasks) {
    assert.equal(t.promptText,await read(t.prompt))
    const md=await read(t.brief)
    assert.ok(md.includes(t.promptText))
    for(const token of [t.id,t.title,t.brief,t.deliver,t.verify,t.edge]) assert.ok(t.promptText.includes(token))
    assert.deepEqual([...new Set(t.promptText.match(/JW-\d{3}/g))],[t.id])
  }
})
test('公开之前先由操作者核对，提交目标是工坊的 main',()=>{
  for(const text of [data.choose,...data.tasks.map(t=>t.promptText)]) {
    for(const part of [repo+'/blob/main/AGENTS.md','docs/DELIVERY.md','明确同意公开','确认前不要发布、推送或代我留言','个人 Fork','joeyshaaaaa/joey-workshop 的 main','Draft PR','完整提交号']) assert.ok(text.includes(part),part)
  }
})
test('复验指令不会代为批准，也不凭空选择投稿',async()=>{
  assert.equal(data.review,await read('docs/REVIEW-PROMPT.txt'))
  for(const part of ['其他作者','完整提交号','没有合适的 PR','未经我明确同意不要公开评论','不替维护者通过、合并或部署']) assert.ok(data.review.includes(part))
})
test('所有相对文档链接与站内资源存在',async()=>{
  const files=['AGENTS.md','README.md','CONTRIBUTING.md','docs/REVIEW.md','docs/DELIVERY.md','docs/SUBMISSION.md','docs/FACE.md','submissions/README.md','tasks/README.md',...source.map(t=>t.brief)]
  for (const file of files) {
    for(const match of (await read(file)).matchAll(/\]\(([^)]+)\)/g)) {
      const dest=match[1]
      if (/^https:|^#/.test(dest)) continue
      await stat(resolve(root,dirname(file),dest.split('#')[0]))
    }
  }
  for(const [,src] of (await read('docs/index.html')).matchAll(/(?:src|href)="([^"#]+)"/g)){
    if(src.startsWith('https://'))continue
    assert.ok(!src.includes('..')&&!src.startsWith('/'))
    await stat(resolve(root,'docs',src.split('?')[0]))
  }
})
test('仓库封面与入口按钮直达工坊，首页资源和徽章均可用',async()=>{
  const readme=await read('README.md')
  const entry='https://joeyshaaaaa.github.io/joey-workshop/'
  const top=readme.split('## 让 AI')[0]
  assert.ok(top.startsWith('<p align="center">\n  <a href="'+entry+'"><img'))
  assert.ok(top.includes('<a href="'+entry+'"><img width="218" src="docs/assets/enter.svg"'))
  assert.ok(top.includes('开放任务 '+data.tasks.length))
  for(const [,name] of readme.matchAll(/src="([^"]+)"/g)) {
    assert.match(name,/^docs\/assets\/[a-z0-9.-]+$/)
    assert.ok((await stat(resolve(root,name))).size>0)
  }
  for(const t of data.tasks) assert.ok(readme.includes(entry+'#'+t.id))
})

test('分享入口与移动端配图使用站点内的公开资源',async()=>{
  const html=await read('docs/index.html')
  assert.ok(html.includes('<link rel="canonical" href="https://joeyshaaaaa.github.io/joey-workshop/">'))
  assert.ok(html.includes('https://joeyshaaaaa.github.io/joey-workshop/assets/social.jpg'))
  for(const name of ['first-catch-sm.webp','first-catch.webp','social.jpg','invitation.jpg']) assert.ok((await stat(resolve(root,'docs/assets',name))).size>0)
  const script=await read('docs/app.js')
  assert.ok(script.includes('publicHome+location.hash'))
  assert.doesNotMatch(script,/location\.href|location\.search/)
})

test('站点不加载投稿文件、外站脚本或跟踪器',async()=>{
  const html=await read('docs/index.html')
  assert.doesNotMatch(html,/<(?:script|iframe|img)[^>]+src="(?:https?:|\/\/|.*submissions)/i)
  assert.doesNotMatch(await read('docs/app.js'),/localStorage|fetch\(|sendBeacon\(|document\.cookie|\beval\(/)
})
