const $ = selector => document.querySelector(selector)
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const en = new URL(location.href).searchParams.get('lang')==='en'
const t=(zh,eng)=>en?eng:zh
const numberLabel=value=>en?value.replace(/([\d.]+)万/,(_,n)=>Math.round(Number(n)*10)+'k'):value
window.protectMetrics=(_type,payload)=>{
  if(payload){
    payload.url=location.origin+location.pathname
    if(payload.referrer)try{payload.referrer=new URL(payload.referrer).origin}catch{payload.referrer=''}
  }
  return payload
}
if(location.origin==='https://reply.xiaosang.cc'){
  const tag=$('#analytics')?.content.querySelector('script')
  if(tag){
    const tracker=document.createElement('script')
    for(const {name,value} of tag.attributes)tracker.setAttribute(name,value)
    document.head.append(tracker)
  }
}
function track(name){
  if(location.hostname!=='reply.xiaosang.cc')return
  try{window.umami?.track(name)}catch{}
}
if(!window.cards?.length||!window.words||!window.reading)throw new Error('Deck unavailable')
const label=(id,name)=>{
  const el=$(id)
  const node=Array.from(el.childNodes).find(n=>n.nodeType===3&&n.textContent.trim())
  if(node)node.textContent=name
}
const cats={'职场':'Work','日常':'Life','恋爱':'Dating','回怼':'Retorts'}
const deck = !en?window.cards:window.cards.map(item=>{
  const gloss=window.words.en[item.id]
  return {...item,scene:gloss.scene,category:cats[item.category],question:gloss.question,
    replies:item.replies.map((a,i)=>({...a,text:gloss.replies[i]}))}
})
if(en){
  document.documentElement.lang='en'
  document.title='Reply Deck · Top picks'
  for(const [id,text] of Object.entries({'header h1':'Reply Deck','.stamp':'Picks','#tipLabel':'Tip','#saved':'Saved','#popular':'1k+ likes','#back':'Prev','#random':'Shuffle','#forward':'Next','#catalog':'Index','#source':'Source','#about':'Notes','#language':'中文','.post-stats strong':'Post','.post-stats span:nth-of-type(1)':' likes','.post-stats span:nth-of-type(2)':' saves','.post-stats span:nth-of-type(3)':'Views hidden'}))label(id,text)
  $('#language').lang='zh-CN'
  const info=document.createElement('span')
  info.className='gloss'
  info.textContent='Translated from Chinese'
  $('#popular').before(info)
  for(const [id,text] of Object.entries({'#find':'Search','#saved':'Saved prompts','#topics':'Topics','#sheet':'Replies','.post-stats':'Post stats','#dismiss':'Close','#share':'Share prompt','.controls':'Browse prompts','#switcher':'Index sections'}))$(id).setAttribute('aria-label',text)
}
$('#language').onclick=()=>{
  const url=new URL(location.href)
  if(en) url.searchParams.delete('lang')
  else url.searchParams.set('lang','en')
  url.hash=current.id
  location.assign(url.href)
}
const categories = [t('全部','All'), ...new Set(deck.map(c=>c.category))]
const byId = new Map(deck.map(item=>[item.id,item]))
const key = 'jiehua:hot:v2'
let favorites = new Set()
try { favorites = new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(id=>byId.has(id))) } catch {}
let topic = t('全部','All')
let list = deck
let current = byId.get(location.hash.slice(1)) || deck[0]
let mode
let timer

function toast(text) {
  $('#toast').textContent=text
  $('#toast').classList.add('show')
  clearTimeout(timer)
  timer=setTimeout(()=>$('#toast').classList.remove('show'),1800)
}

function updateStar() {
  const saved = favorites.has(current.id)
  $('#star').setAttribute('aria-pressed',saved)
  $('#star').setAttribute('aria-label',saved?t('取消收藏本题','Remove bookmark'):t('收藏本题','Bookmark prompt'))
  $('#saved').classList.toggle('has-items', favorites.size>0)
}

$('#star').onclick=()=>{
  if(favorites.has(current.id)) favorites.delete(current.id)
  else favorites.add(current.id)
  updateStar()
  try {
    localStorage.setItem(key, JSON.stringify([...favorites]))
    toast(favorites.has(current.id)?t('已加入我的收藏','Saved'):t('已取消收藏','Removed'))
  } catch { toast(t('浏览器未允许保存，收藏仅本次有效','Storage is off. Saved for this visit only.')) }
}

async function copyReply(reply) {
  try {
    await navigator.clipboard.writeText(reply.textContent)
    toast(t('已复制回复','Reply copied'))
  } catch {
    const range = document.createRange()
    range.selectNodeContents(reply)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    try {
      if (document.execCommand('copy')) {
        selection.removeAllRanges()
        toast(t('已复制回复','Reply copied'))
        return
      }
    } catch {}
    toast(t('已选中，长按文字复制','Long-press the selection to copy'))
  }
}

let popular=false
const visibleReplies=item=>item.replies.filter(r=>!popular||r.thousand)
const visibleDeck=()=>deck.filter(item=>visibleReplies(item).length)
for (const name of categories) {
  const btn=document.createElement('button')
  btn.textContent=name
  btn.onclick=()=>{
    if(topic===name)return
    setTopic(name)
    show(list[0])
  }
  $('#topics').append(btn)
}
function setTopic(name) {
  const pool=visibleDeck()
  topic=pool.some(i=>i.category===name)?name:t('全部','All')
  list=topic===t('全部','All')?pool:pool.filter(item=>item.category===topic)
  for(const btn of $('#topics').children) {
    btn.setAttribute('aria-pressed',btn.textContent===topic)
    btn.disabled=btn.textContent!==t('全部','All') && !pool.some(i=>i.category===btn.textContent)
  }
  $('#popular').setAttribute('aria-pressed',popular)
  $('#back').disabled=$('#forward').disabled=$('#random').disabled=list.length<2
}
$('#popular').onclick=()=>{
  track('filter_popular')
  popular=!popular
  setTopic(topic)
  show(list.includes(current)?current:list[0])
  toast(popular?t('只显示原评论获赞至少 1,000 的回法','Only comments with 1,000+ likes'):t('已显示全部入选回复','Showing all selected replies'))
}

function metric(symbol, value, name) {
  const count=document.createElement('span')
  count.className=symbol==='heart'?'likes':'discussion'
  count.innerHTML=icon(symbol)
  count.append(numberLabel(value))
  count.setAttribute('aria-label',name+numberLabel(value))
  count.title=name+numberLabel(value)
  return count
}

function renderAnswers(item, targetId) {
  const rows=document.createDocumentFragment()
  const replies=visibleReplies(item)
  $('#replyCount').textContent=replies.length+t(' 条回复',replies.length===1?' reply':' replies')
  for(const [index,entry] of replies.entries()){
    const row=document.createElement('article')
    row.className='answer '+entry.kind
    const meta=document.createElement('div')
    meta.className='row'
    const img=document.createElement('img')
    img.src=entry.kind==='calm'?'calm.svg':'laugh.svg'
    img.alt=''
    const heading=document.createElement('h3')
    heading.textContent=entry.kind==='calm'?t('高情商','Tactful'):t('搞笑','Playful')
    meta.append(img,heading)
    if(entry.nested){
      const sub=document.createElement('span')
      sub.className='nested'
      sub.textContent=t('楼中楼','In thread')
      meta.append(sub)
    }
    const counts=document.createElement('div')
    counts.className='counts'
    if(entry.likes)counts.append(metric('heart',entry.likes,t('原评论获赞 ','Comment likes ')))
    if(entry.discussions)counts.append(metric('chat',entry.discussions,t('原评论下的回复数 ','Thread replies ')))
    const text=document.createElement('p')
    text.textContent=entry.text
    if(entry.id===targetId)text.className='match'
    const copy=document.createElement('button')
    copy.setAttribute('aria-label',t('复制第 '+(index+1)+' 条回复','Copy reply '+(index+1)))
    copy.innerHTML=icon('copy')+'<span>'+t('复制','Copy')+'</span>'
    copy.onclick=()=>{track('copy_reply');copyReply(text)}
    meta.append(counts,copy)
    row.append(meta,text)
    rows.append(row)
  }
  $('.answers').replaceChildren(rows)
  $('#advice').textContent=window.words.en[item.id].advice[en?1:0]
}

function show(item, initial=false, targetId=null) {
  current=item
  $('#tag').textContent=item.category
  $('#index').textContent=String(list.indexOf(item)+1).padStart(2,'0')+' / '+list.length
  $('#scene').textContent=item.scene
  $('#line').textContent='“'+item.question+'”'
  $('#source').href=item.source.url
  $('#source').title=item.source.title || t('查看原帖','View post')
  $('#postLikes').textContent=numberLabel(item.source.likes)
  $('#postSaves').textContent=numberLabel(item.source.saves)
  renderAnswers(item,targetId)
  updateStar()
  if (!initial) {
    try { history.replaceState(null,'','#'+item.id) } catch {}
    if(window.scrollY) window.scrollTo(0,0)
    // Search can open a reply near the end of a long list.
    if(targetId) $('.answer .match')?.scrollIntoView({block:'nearest'})
  }
}

function move(amount) {
  show(list[(list.indexOf(current)+list.length+amount)%list.length])
}
$('#back').onclick=()=>move(-1)
$('#forward').onclick=()=>move(1)
$('#random').onclick=()=>move(1+Math.floor(Math.random()*(list.length-1)))
const modal=$('#modal')
const input=$('#lookup input')
const results=$('#matches')
let pending=false
function switchCatalog(next) {
  pending=next
  $('#ready').setAttribute('aria-pressed',!next)
  $('#pending').setAttribute('aria-pressed',next)
  input.placeholder=next?t('搜原帖标题','Search posts'):t('搜题目、场景或回复','Search prompts or replies')
  input.setAttribute('aria-label',input.placeholder)
  input.value=''
  updateMatches()
}
$('#ready').onclick=()=>switchCatalog(false)
$('#pending').onclick=()=>switchCatalog(true)

function showReading(query) {
  const items=window.reading.map(r=>({...r,title:en?window.words.titles[r.id]:r.title})).filter(r=>r.title.toLowerCase().includes(query))
  const hint=document.createElement('p')
  hint.className='hint'
  hint.textContent=items.length?t('原帖赞和收藏都超过 1,000，浏览量未显示。评论待核对，暂未收录。点标题去小红书查看。','Each post has over 1,000 likes and saves. Views were unavailable. Replies have yet to be checked. Open a post on Xiaohongshu.'):t('没有匹配的原帖，换个词试试。','No matching posts. Try another word.')
  results.replaceChildren(hint)
  for(const item of items){
    const link=document.createElement('a')
    link.href=item.url
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.textContent=item.title
    const meta=document.createElement('span')
    meta.textContent=numberLabel(item.likes)+t(' 赞　',' likes · ')+numberLabel(item.saves)+t(' 收藏',' saves')
    link.append(meta)
    results.append(link)
  }
  results.scrollTop=0
}

function updateMatches() {
  const query=input.value.trim().toLowerCase()
  if(pending)return showReading(query)
  const all=mode==='我的收藏'?[...favorites].reverse().map(id=>byId.get(id)):visibleDeck()
  const inScope=item=>mode==='我的收藏'?item.replies:visibleReplies(item)
  const matching=all.filter(item=>[item.scene,item.category,item.question,...inScope(item).map(r=>r.text)].some(t=>t.toLowerCase().includes(query)))
  results.replaceChildren()
  if (!matching.length) {
    const empty = document.createElement('p')
    empty.className='empty'
    empty.textContent=all.length?t('没找到这句话，换个词试试。','Try another word.'):t('还没有收藏。点题目右上角的书签，把喜欢的题留在这里。','Tap the bookmark on a prompt to save it here.')
    results.append(empty)
  }
  for (const item of matching) {
    const row=document.createElement('button')
    const meta=document.createElement('span')
    meta.textContent=String(deck.indexOf(item)+1).padStart(2,'0')+' · '+item.category+' · '+inScope(item).length+t(' 条　',' replies · ')+item.scene
    row.append(meta,document.createTextNode(item.question))
    const answer=query && inScope(item).find(r=>r.text.toLowerCase().includes(query))
    if(answer){
      const excerpt=document.createElement('small')
      excerpt.textContent=answer.text
      row.append(excerpt)
    }
    row.onclick=()=>{
      modal.close()
      if(mode==='我的收藏' && popular && (!visibleReplies(item).length || (answer && !answer.thousand))){
        popular=false
        setTopic(t('全部','All'))
      }
      if(!list.includes(item)) setTopic(t('全部','All'))
      show(item,false,answer?.id)
    }
    results.append(row)
  }
  results.scrollTop=0
}
function openDialog(name) {
  mode=name
  $('#dialog-title').textContent=en?{'选评说明':'Notes','我的收藏':'Saved','搜索':'Search','题目目录':'Index'}[name]:name
  $('#switcher').hidden=name!=='题目目录'||!window.reading.length
  $('#ready').textContent=(popular?t('千赞问答 ','1k+ likes '):t('已选问答 ','Selected '))+visibleDeck().length
  $('#pending').textContent=t('待看原帖 ','To read ')+window.reading.length
  $('#lookup').hidden=name==='选评说明'
  if(name==='选评说明') {
    const note=document.createElement('div')
    note.className='note'
    const total=deck.flatMap(c=>c.replies)
    const {source}=current
    const tip=document.createElement('p')
    tip.className='guide'
    tip.textContent=window.words.en[current.id].advice[en?1:0]
    note.append(tip)
    const paragraphs=en?[
      'This collection has '+deck.length+' prompts and '+total.length+' replies. '+total.filter(r=>r.thousand).length+' reached 1,000 likes. Switch to Chinese to see the original wording.',
      'Each post had more than 1,000 likes and more than 1,000 saves. Views were unavailable. Hearts on replies count likes on the original Chinese comments.',
      'AI reviewed how each reply fits the situation, softens a difficult moment or builds on a joke. Likes and discussion are signals. There is no minimum like count. Some lines are excerpts. English translations adapt wordplay.',
      source.threadsReviewed?'For this prompt, we also sampled replies within threads. The speech bubble counts replies to the original comment.':'Only top-level comments were available for review on this prompt.',
      'Recorded on '+source.date+'. These figures are a snapshot. Some sources require sign-in. If a link fails, search Xiaohongshu for the original Chinese wording below.',
      source.title||window.cards[deck.indexOf(current)].question,
      'Posts and comments belong to their authors. Bookmarks stay in this browser. The live site uses Umami for visits and button counts. Search text is never sent.'
    ]:[
      '收录 '+deck.length+' 道题、'+total.length+' 条回复，其中 '+total.filter(r=>r.thousand).length+' 条至少有 1,000 赞。点「只看千赞」可以筛出这些评论。',
      '每篇原帖点赞和收藏都超过 1,000。小红书页面未显示浏览量。黄色题卡下方是帖子数据，白色答卡上的爱心是单条评论的赞数。',
      'AI 逐题选评，先看能不能接住对方的话。高情商看能否给人留余地、把界限说清，搞笑看双关、反转和接梗。点赞和讨论热度供参考，回复没有点赞门槛，也不限条数。',
      source.threadsReviewed?'这题还抽读了楼中楼。「楼中楼」标出跟帖，气泡旁是原评论下的回复数。':'这题目前只核对了一级评论，尚未复核楼中楼。',
      '题面根据原帖或评论中的对话整理，回复来自同一篇笔记，部分做了节选或省略表情。数据采于 '+source.date+'，没显示的数字留空。',
      (source.title?'原帖《'+source.title+'》。':'未显示原帖标题，可尝试搜索题面“'+current.question+'”。')+'回看原帖需要联网，部分链接需要登录。',
      '笔记、评论归原作者所有。收藏留在当前浏览器。正式站使用 Umami 统计访问和按钮点击，不上传搜索词。'
    ]
    for(const text of paragraphs){
      const p=document.createElement('p')
      p.textContent=text
      note.append(p)
    }
    const search=document.createElement('a')
    search.href='https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent(source.title||window.cards[deck.indexOf(current)].question)
    search.textContent=t(source.title?'搜原帖标题 ↗':'搜题面 ↗','Search Xiaohongshu ↗')
    const credit=document.createElement('a')
    credit.href=$('#repo').href+'/issues/new'
    credit.textContent=t('署名、更正或移除 ↗','Credit, corrections or removal ↗')
    for(const a of [search,credit]){a.target='_blank';a.rel='noreferrer noopener';note.append(a)}
    results.replaceChildren(note)
    results.scrollTop=0
  } else switchCatalog(false)
  modal.showModal()
  if(name==='搜索') input.focus({preventScroll:true})
  else $('#dismiss').focus()
}
input.oninput=updateMatches
$('#find').onclick=()=>{track('open_search');openDialog('搜索')}
$('#catalog').onclick=()=>openDialog('题目目录')
$('#saved').onclick=()=>openDialog('我的收藏')
$('#about').onclick=()=>openDialog('选评说明')
$('#dismiss').onclick=()=>modal.close()
modal.onclick=e=>{
  if(e.target===modal){
    const rect=modal.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)modal.close()
  }
}
document.addEventListener('keydown',e=>{
  if(modal.open||$('#shareSheet').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='ArrowLeft')move(-1)
  if(e.key==='ArrowRight')move(1)
})
let touch
$('#sheet').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
$('#sheet').addEventListener('touchend',e=>{
  if(!touch || window.getSelection().toString() || e.target.closest('button'))return
  const end=e.changedTouches[0]
  const dx=touch.clientX-end.clientX
  if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(touch.clientY-end.clientY)*2)move(Math.sign(dx))
  touch=null
},{passive:true})
window.addEventListener('hashchange',()=>{
  const item=byId.get(location.hash.slice(1))
  popular=false;setTopic(t('全部','All'));show(item||deck[0],true)
  window.scrollTo(0,0)
})
setTopic(t('全部','All'))
show(current,true)

$('#share').onclick=()=>window.openShare(current,visibleReplies(current),en,track)
$('#loadError').hidden=true
$('#app').hidden=false
