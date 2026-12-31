(() => {
  'use strict'
  const $ = selector => document.querySelector(selector)
  const $$ = selector => [...document.querySelectorAll(selector)]
  const data = window.JOEY_CATALOG
  if (!data) {
    $('.intro p').textContent = '任务清单加载失败，请从 GitHub 阅读任务或复制指令。'
    $('.lead-actions').replaceChildren(anchor('去 GitHub 任务板', 'https://github.com/joeyshaaaaa/joey-workshop#readme', 'action primary'))
    $$('.board, .hint, #review').forEach(el => el.hidden = true)
    return
  }
  const {tasks,repo,choose,review} = data
  const publicHome=$('link[rel="canonical"]').href
  const pages=new Set(['guide','prompt','verify','share'])
  const byId = new Map(tasks.map(t => [t.id, t]))
  const query = $('#query'), list = $('#list'), filters = $('.filters')
  const panel = $('#panel'), sheet = $('.sheet'), content = $('.content')
  const actions = $('.panel-actions'), manual = $('#manual'), toast = $('.toast')
  const groups = ['全部', ...new Set(tasks.map(t => t.group))]
  const topics=new Map([['manman','满满互动'],['photo','拍照系列']])
  const topicKey=label=>[...topics].find(([,name])=>name===label)?.[0]
  const tones = {角色:'#9d4d30',玩法:'#1a6b63',建模:'#44608c',空间:'#87568a',美术:'#336887',工具:'#975920'}
  let selected = '全部', timer
  function node(tag, cls, value) {
    const el = document.createElement(tag)
    if (cls) el.className = cls
    if (value != null) el.textContent = value
    return el
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
    const use = document.createElementNS(svg.namespaceURI,'use')
    use.setAttribute('href','#'+name)
    svg.setAttribute('class','icon')
    svg.setAttribute('aria-hidden','true')
    svg.append(use)
    return svg
  }
  function anchor(text,href,cls) {
    const a = node('a',cls,text)
    a.href = href
    if (href.startsWith('https://')) {
      a.rel = 'noopener'
      a.target = '_blank'
      a.append(icon('diag'))
    }
    return a
  }
  function copyButton(text,id,cls='action primary') {
    const btn=node('button',cls,text)
    btn.type='button'
    btn.dataset.copy=id
    btn.prepend(icon(id==='link'||id==='site'?'chain':'copy'))
    return btn
  }
  function card(t,wide,search) {
    const box=node('article',wide?'card wish':'card')
    box.dataset.task=t.id
    box.style.setProperty('--tone',tones[t.group] || '#94603b')
    const meta=node('div','meta')
    meta.append(node('code','',t.id),node('i'),t.group)
    const heading=node('h3')
    heading.append(anchor(t.title,'#'+t.id,'task-title'))
    const more=anchor('查看要求','#'+t.id,'more')
    more.setAttribute('aria-label','查看'+t.title+'的要求')
    more.append(icon('right'))
    const copy=copyButton('复制这单',t.id,'sub-action')
    copy.setAttribute('aria-label','复制这单给 AI · '+t.title)
    const buttons=node('div','card-actions')
    buttons.append(more,copy)
    const summary=node('p','',t.blurb)
    const visible=[t.id,t.group,t.title,t.blurb].join(' ').toLocaleLowerCase()
    const extra=search.find(word=>word&&!visible.includes(word))
    if(extra){
      const sentence=[t.goal,t.deliver,t.freedom].join('').split(/[。！？]/).find(s=>s.toLocaleLowerCase().includes(extra))
      if(sentence) summary.textContent=sentence+'。'
    }
    box.append(meta,heading,summary,buttons)
    // Only the local artist's drawings are used here. Task text never becomes markup.
    if (window.workshopStamp) box.append(window.workshopStamp(t.icon))
    return box
  }
  function selectGroup(name){
    const newTopic=topicKey(name)
    if(newTopic||topics.has(location.hash.slice(1))){
      history.replaceState(null,'','#'+(newTopic||'tasks'))
    }
    if(newTopic||topicKey(selected))query.value=''
    selected=name
    document.title=newTopic?name+' · 小 joey 共建工坊':title
    render()
  }
  function render() {
    const search=query.value.trim().toLocaleLowerCase().normalize('NFKC').split(/\s+/)
    const topic=topicKey(selected)
    const matches=tasks.filter(t=>{
      const haystack=[t.id,t.title,t.group,t.goal,t.deliver,t.blurb,t.freedom,...(t.topics||[]).map(k=>topics.get(k))].join(' ').toLocaleLowerCase()
      return (selected==='全部'||selected===t.group||topic&&t.topics?.includes(topic))&&search.every(term=>haystack.includes(term))
    })
    const all=selected==='全部'&&!query.value.trim()
    list.replaceChildren(...matches.map((task,i)=>card(task,all&&i===matches.length-1&&i%3===0&&task.icon==='spark',search)))
    $$('.filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===selected)))
    $('#empty').hidden=matches.length>0
    $('#result').textContent='找到 '+matches.length+' 项任务'
    $('#board-title sup').textContent=matches.length
  }
  for (const name of [...groups,...topics.values()]) {
    const b=node('button','',name)
    b.type='button'
    if(topicKey(name)){b.className='collection';b.setAttribute('aria-label',name)}
    b.addEventListener('click',()=>selectGroup(name))
    filters.append(b)
  }
  $$('[data-count]').forEach(el=>el.textContent=tasks.length)
  query.addEventListener('input',render)
  $('#reset').addEventListener('click',()=>{query.value='';selectGroup('全部');query.focus()})
  render()
  if(!byId.has('JW-002')) {
    $('.cover').href='#tasks'
    $('.cover').setAttribute('aria-label','打开任务板')
    $('.cover').title='打开任务板'
  }

  function message(text) {
    clearTimeout(timer)
    const target=panel.open?panel:document.body
    target.append(toast)
    toast.hidden=false
    toast.replaceChildren(icon('ok'),text)
    timer=setTimeout(()=>{toast.hidden=true},2800)
  }
  async function copy(key) {
    const task=byId.get(key)
    // Share only the public address, never tracking parameters added by an in-app browser.
    const text=key==='site'?publicHome:key==='link'?publicHome+location.hash:key==='choose'?choose:key==='review'?review:task?.promptText
    if (!text) return
    try {
      // Already bundled, so Safari gets the write directly within the tap event.
      await navigator.clipboard.writeText(text)
      const label=key==='choose'?'自选指令':key==='review'?'复验指令':task?.title
      message(key==='site'?'工坊网址已复制，打开就能挑任务。':key==='link'?'已复制这张任务书的链接':'已复制「'+label+'」，粘贴给你的 AI 就好。')
    } catch {
      const area=$('#manual textarea')
      $('#manual-title').textContent=key==='link'||key==='site'?'请手动复制链接':'请手动复制指令'
      area.value=text
      if(!manual.open) manual.showModal()
      area.focus()
      area.select()
      area.setSelectionRange(0,text.length)
    }
  }
  function section(title,...paragraphs) {
    content.append(node('h3','',title),...paragraphs.map(p=>node('p','',p)))
  }
  function links(entries) {
    const row=node('div','reference')
    for(const [text,href] of entries) row.append(anchor(text,repo+href,'inline'))
    content.append(row)
  }
  function fillTask(t) {
    $('#kicker').textContent='任务书　'+t.id+'　·　'+t.group
    $('#panel-title').textContent=t.title
    content.append(node('p','',t.goal))
    section('你可以自由发挥',t.freedom)
    section('希望收到',t.deliver)
    section('我们会这样试玩',t.verify,t.edge)
    const detail=node('details')
    detail.append(node('summary','','查看给 AI 的完整指令'),node('div','prompt',t.promptText))
    content.append(detail)
    links([['完整任务书','/blob/main/'+t.brief],
      ...(t.id==='JW-001'?[['头模接入约定','/blob/main/docs/FACE.md']]:[]),
      ['已有投稿','/pulls?q=is%3Apr+'+t.id],['交付流程','/blob/main/docs/DELIVERY.md']])
    actions.append(copyButton('复制这单给 AI',t.id),copyButton('复制链接','link','action secondary'))
  }
  function fillShare(){
    $('#kicker').textContent='小 joey 共建工坊'
    $('#panel-title').textContent='邀请朋友来挑一单'
    const preview=anchor('', 'assets/invitation.jpg','invitation')
    preview.target='_blank'
    preview.rel='noopener'
    const img=node('img')
    img.alt='小狐狸与水獭的共建邀请卡，二维码指向工坊首页。点开查看原图。'
    img.width=1080
    img.height=1496
    img.src='assets/invitation.jpg'
    preview.append(img)
    const save=anchor('保存邀请卡','assets/invitation.jpg','action secondary')
    save.download='小 joey 共建工坊·邀请卡.jpg'
    content.append(preview,node('p','save-hint','链接和二维码都直达网页。也可以长按图片保存。'))
    actions.append(copyButton('复制网页链接','site'),save)
  }
  function fillGuide(){
    $('#kicker').textContent='投稿指南'
    $('#panel-title').textContent='从选一单，到交一件作品'
    const steps=node('ol')
    for(const text of [
      '复制自选指令，或点一张任务书复制指定指令。粘贴给能写文件、运行预览的 AI。你和它只需要完成这一单。',
      '在本地试玩。看作品本身、怎么接进游戏、素材能否使用、试过哪些操作，还有哪些没做完。',
      '看完拟公开的全部改动，再由你决定是否公开。你同意后，AI 才能用你的 GitHub 个人 Fork 向 joeyshaaaaa/joey-workshop 的 main 分支提交一份草稿合并请求（Draft PR）。草稿也是公开的。',
      '收到链接和提交号后，另一位参与者可以独立复验。维护者会决定是否采用。没有 GitHub 写权限时，请先保留本地作品。'
    ]) steps.append(node('li','',text))
    content.append(steps)
    links([['完整交付流程','/blob/main/docs/DELIVERY.md'],['交付模板','/blob/main/docs/SUBMISSION.md'],['浏览投稿','/pulls']])
    actions.append(copyButton('复制自选指令','choose'),anchor('去挑任务','#tasks','action secondary'))
  }
  function fillPrompt(isReview){
    $('#kicker').textContent=isReview?'独立复验':'自选一单'
    $('#panel-title').textContent=isReview?'让 AI 试一份投稿':'AI 会收到这段话'
    content.append(node('div','prompt',isReview?review:choose))
    links(isReview?[['复验流程','/blob/main/docs/REVIEW.md'],['开放投稿','/pulls']]:[['AI 工作说明','/blob/main/AGENTS.md'],['任务目录','/blob/main/tasks.json'],['投稿指南','/blob/main/docs/DELIVERY.md']])
    actions.append(copyButton(isReview?'复制复验指令':'复制给 AI · 自选一单',isReview?'review':'choose'))
  }
  const title=document.title
  function route() {
    const key=location.hash.slice(1)
    toast.hidden=true
    if(manual.open) manual.close()
    if(!byId.has(key)&&!pages.has(key)){
      if(panel.open) panel.close()
      document.title=title
      if(topics.has(key)){
        document.title=topics.get(key)+' · 小 joey 共建工坊'
        if(selected!==topics.get(key)){
          selected=topics.get(key);query.value='';render()
          $('#tasks').scrollIntoView({behavior:'instant'})
        }
      }else if(topicKey(selected)&&key==='tasks'){
        selected='全部';query.value='';render()
      }
      return
    }
    actions.replaceChildren()
    content.replaceChildren()
    panel.classList.toggle('share-panel',key==='share')
    if(byId.has(key)) fillTask(byId.get(key))
    else if(key==='share') fillShare()
    else if(key==='guide') fillGuide()
    else fillPrompt(key==='verify')
    document.title=$('#panel-title').textContent+' · 小 joey 共建工坊'
    if(!panel.open) panel.showModal()
    sheet.scrollTop=0
    $('#panel .close').focus({preventScroll:true})
  }
  function close(active) {
    if (active===manual) {active.close();return}
    const named=byId.has(location.hash.slice(1))
    const parent=history.state?.workshopFrom
    if(typeof parent==='string'){history.back();return}
    history.replaceState(null,'',named?'#tasks':location.hash==='#verify'?'#review':'#agent')
    route()
    if(named) $('#tasks').scrollIntoView({behavior:'instant'})
  }
  document.addEventListener('click',event=>{
    const target=event.target.closest('a,button')
    if(!target) return
    if(target.hasAttribute('data-copy')){copy(target.dataset.copy);return}
    if(target.hasAttribute('data-close')){close(target.closest('dialog'));return}
    if(!target.matches('a[href^="#"]')||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    const dest=target.hash.slice(1)
    if(byId.has(dest)||pages.has(dest)){
      event.preventDefault()
      history.pushState({workshopFrom:location.hash},'','#'+dest)
      route()
    }else if(panel.open){
      event.preventDefault()
      history.replaceState(null,'','#'+dest)
      route()
      document.getElementById(dest)?.scrollIntoView()
    }
  })
  for(const d of [manual,panel]){
    d.addEventListener('cancel',e=>{e.preventDefault();close(d)})
    d.addEventListener('click',e=>{
      if(e.target!==d) return
      const r=d.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) close(d)
    })
  }
  window.addEventListener('hashchange',route)
  route()
})()
