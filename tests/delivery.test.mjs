import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inspect} from '../scripts/verify-delivery.mjs'
async function fixture(ctx){
  const root=await mkdtemp(join(tmpdir(),'workshop-check-'))
  ctx.after(()=>rm(root,{recursive:true,force:true}))
  await writeFile(join(root,'tasks.json'),JSON.stringify([{id:'JW-002'}]))
  const sub='submissions/JW-002/test-lake'
  const folder=join(root,sub)
  await mkdir(folder,{recursive:true})
  return {root,sub,folder}
}
test('只看结构，不能执行投稿文件',async ctx=>{
  const {root,sub,folder}=await fixture(ctx)
  await writeFile(join(folder,'README.md'),'说明')
  await writeFile(join(folder,'index.html'),'<main>湖</main>')
  await writeFile(join(folder,'main.mjs'),'throw Error("不得执行")')
  const result=await inspect(root,sub+'/')
  assert.equal(result.files.length,3)
  assert.equal(result.errors.length,0)
  assert.ok(result.warnings.length)
})
test('检测只有说明、凭据文件名及符号链接',async ctx=>{
  const {root,sub,folder}=await fixture(ctx)
  await writeFile(join(folder,'README.md'),'说明')
  await writeFile(join(folder,'.env.local'),'fake')
  await symlink(join(root,'tasks.json'),join(folder,'alias.json'))
  const result=await inspect(root,sub)
  assert.equal(result.files.length,1)
  assert.equal(result.errors.length,3)
})
test('禁止越界路径、未知任务和链接目录',async ctx=>{
  const {root,folder}=await fixture(ctx)
  for(const wrong of ['../',folder,'submissions/JW-099/test','submissions/JW-002/../test','submissions/JW-002/abc/deeper']) await assert.rejects(inspect(root,wrong))
  await symlink(folder,join(root,'submissions/JW-002/alias'),'dir')
  await assert.rejects(inspect(root,'submissions/JW-002/alias'))
})
