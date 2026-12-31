// Read names and file metadata only. Never import, install or run the submission.
import { lstat, readdir, readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join, resolve } from 'node:path'

export async function inspect(root, candidate) {
  const match = /^submissions\/(JW-\d{3})\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.exec(candidate || '')
  if (!match) throw Error('请在仓库根目录指定相对路径，例如 submissions/JW-002/quiet-lake')
  const tasks = JSON.parse(await readFile(join(root, 'tasks.json'), 'utf8'))
  if (!tasks.some(t => t.id === match[1])) throw Error('任务编号不在清单中')
  let dir = resolve(root)
  for (const part of candidate.replace(/\/$/, '').split('/')) {
    dir = join(dir, part)
    if (!(await lstat(dir)).isDirectory()) throw Error('投稿路径必须是实际目录，不能使用符号链接')
  }
  const files = [], errors = [], warnings = []
  const privateNames = /^(?:\.git|\.env(?:\..*)?|\.ssh|\.npmrc|\.netrc|\.DS_Store|node_modules|id_ed25519|id_rsa|credentials\.json|.+\.(?:p12|pfx|key|pem))$/i
  async function visit(base) {
    for (const name of await readdir(join(dir,base))) {
      const path = join(base,name)
      if (privateNames.test(name)) { errors.push('移除本机配置、依赖或凭据文件 ' + path); continue }
      const info = await lstat(join(dir,path))
      if (info.isDirectory()) { await visit(path); continue }
      if (!info.isFile()) { errors.push('不允许符号链接或特殊文件 ' + path); continue }
      if (info.size === 0) warnings.push('空文件 ' + path)
      files.push({path, bytes:info.size})
    }
  }
  await visit('')
  if (!files.some(f => f.path === 'README.md' && f.bytes)) errors.push('缺少填写过的 README.md')
  if (!files.some(f => f.bytes && !/\.(md|txt)$/i.test(f.path))) errors.push('只有文字说明，尚未找到实际作品文件')
  if (!files.some(f => /(^|\/)preview\/|\.html$/i.test(f.path))) warnings.push('请手动核对独立预览及启动方法')
  if (!files.some(f => /(^|\/)evidence\/|\.(?:webp|jpe?g|png|webm|mp4)$/i.test(f.path))) warnings.push('请手动核对试玩证据')
  return {files,errors,warnings}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const root = fileURLToPath(new URL('../',import.meta.url))
    const {files,errors,warnings} = await inspect(root,process.argv[2])
    console.log(files.length+' 个文件，共 '+files.reduce((n,f)=>n+f.bytes,0)+' 字节')
    files.forEach(f=>console.log(JSON.stringify(f.path),f.bytes))
    warnings.forEach(s=>console.warn('提醒　'+JSON.stringify(s)))
    errors.forEach(s=>console.error('请检查　'+JSON.stringify(s)))
    if (errors.length) process.exitCode=1
    else console.log('仅结构检查通过。请自行核对完整差异、附件、素材权利、隐私与实测结果。本工具没有运行作品或公开文件。')
  } catch (error) {
    console.error('未完成检查　'+(error.code || error.message))
    process.exitCode=1
  }
}
