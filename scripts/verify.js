// Run in the local preview. Only run the storage test with a disposable profile.
(async()=>{
 const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
 const issues=[], check=(ok,name)=>{if(!ok)issues.push(name)}
 const click=s=>one(s).click()
 const settle=()=>document.getAnimations().forEach(a=>a.finish())
 const rect=s=>one(s).getBoundingClientRect()
 const search=q=>{const field=one('#lookup input');field.value=q;field.dispatchEvent(new Event('input'))}
 const stats={size:[innerWidth,innerHeight],cards:0,answers:0,highCards:0,highAnswers:0,copies:0}
 const special=location.protocol==='file:' && innerWidth===390
 const copies=[]
 const orig=Object.getOwnPropertyDescriptor(navigator,'clipboard')
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{async writeText(s){copies.push(s)}}})
 try{
  await document.fonts.ready
  if(one('dialog').open)click('#dismiss')
  if(one('#popular').getAttribute('aria-pressed')==='true')click('#popular')
  click('#topics button')
  click('#catalog');click('#matches button')
  const navigation=()=>all('.controls button').map(el=>el.getBoundingClientRect().top)
  const baseline=navigation()
  check(baseline.length===3 && rect('.controls').bottom===innerHeight,'bottom navigation')
  for(const high of [false,true]){
   const cards=window.cards.filter(c=>!high||c.replies.some(r=>r.thousand))
   if(high){
     click('#popular')
     check(!one('#toast.show'),'redundant filter message')
   }
   for(const [idx,c] of cards.entries()){
    const replies=c.replies.filter(r=>!high||r.thousand)
    stats[high?'highCards':'cards']++
    stats[high?'highAnswers':'answers']+=replies.length
    const test=(ok,name)=>check(ok,(high?'high':'all')+(idx+1)+' '+name)
    test(navigation().every((y,i)=>y===baseline[i]),'navigation moved')
    test(!one('#line span,#line br,.answers [hidden],.expand'),'forced break or hidden reply')
    settle()
    test(navigation().every((y,i)=>y===baseline[i]),'navigation moved on render')
    test(one('#index').textContent===String(idx+1).padStart(2,'0')+' / '+cards.length,'counter')
    test(one('#line').textContent==='“'+c.question+'”'&&one('#scene').textContent===c.scene,'question')
    test(one('#source').href===c.source.url,'url')
    test(one('#source').getAttribute('aria-label').includes(c.source.likes+' 赞，'+c.source.saves+' 收藏'),'post labels')
    test(one('#catalog').getAttribute('aria-label').includes(one('#index').textContent),'index label')
    test(one('#postLikes').textContent===c.source.likes && one('#postSaves').textContent===c.source.saves && one('.post-stats').textContent.includes('浏览未显示'),'post')
    test(all('.answers p').length===replies.length,'count')
    test(one('.answers').getAttribute('aria-label')===replies.length+' 条回复','reply count')
    for(const [k,entry] of replies.entries()){
      const row=all('.answer')[k]
      const line=row.querySelector('p')
      test(row.classList.contains(entry.kind)&&line.textContent===entry.text&&line.offsetHeight>0,'editorial order')
      test((row.querySelector('.likes')?.textContent??null)===entry.likes,'likes')
      test(row.querySelector('.discussion')?.textContent===entry.discussions,'discussions')
      test(!!row.querySelector('.nested')===!!entry.nested,'source level')
      test(row.querySelector('button').getAttribute('aria-label')==='复制第 '+(k+1)+' 条回复','copy label')
      row.querySelector('button').click()
      test(copies.at(-1)===entry.text,'copy')
    }
    test(document.documentElement.scrollWidth<=innerWidth,'page')
    for(const el of all('header,#topics,.post-stats,.row,.controls,footer,.answer p')){
       test(el.scrollWidth<=el.clientWidth+1,el.id||el.className||el.nodeName)
    }
    test(rect('header h1').right<=rect('#share').left,'header')
    const duck=rect('.duck')
    for(const el of all('#scene,#line')){
      const r=document.createRange()
      r.selectNodeContents(el)
      test(!Array.from(r.getClientRects()).some(b=>b.right>duck.left+1&&b.left<duck.right&&b.bottom>duck.top&&b.top<duck.bottom-1),'duck')
    }
    click('#forward')
   }
   check(one('#index').textContent.startsWith('01'),'wrap')
   click('#back')
   check(one('#line').textContent.includes(cards.at(-1).question),'prev')
   click('#forward')
   click('#random')
   check(!one('#index').textContent.startsWith('01'),'random')
   click('#catalog')
   check(all('#matches button').length===cards.length,'catalog')
   click('#matches button')
  }
  click('#popular')
  for(const btn of all('#topics button').slice(1)){
    btn.click()
    check(one('#tag').textContent===btn.textContent,'topic')
  }
  click('#topics button')
  click('#find');search('背锅')
  check(one('#matches small')?.textContent.includes('背锅'),'hit')
  click('#matches button')
  check(all('.answer p.match').some(p=>p.textContent.includes('背锅')&&p.offsetHeight>0),'search target')
  check(rect('.answer .match').bottom<=rect('.controls').top,'search result obscured')
  click('#catalog')
  if (window.reading.length) {
  click('#pending')
  check(all('#matches a').length===window.reading.length&&all('#matches a').every((a,i)=>a.href===window.reading[i].url),'links')
  check(one('#modal').scrollWidth<=one('#modal').clientWidth+1,'dialog')
  search(window.reading[0].title)
  check(all('#matches a').length===1,'pending search')
  click('#ready')
  }
  click('#dismiss')
  click('#about')
  check(one('#release').offsetWidth>0&&/^v\d+\.\d+\.\d+$/.test(one('#release').textContent),'visible version')
  check(one('.guide').textContent===window.words.en[window.cards[0].id].advice[0],'prompt tip')
  check(one('#matches').textContent.includes('未显示')&&one('#lookup').hidden,'method')
  click('#dismiss')
  if(special){
    const key='jiehua:hot:v2'
    const saved=localStorage.getItem(key)
    try{
      check(!saved,'must be clean profile')
      if(!saved){
        click('#star')
        check(JSON.parse(localStorage.getItem(key)).includes(window.cards[0].id),'persist')
        click('#forward');click('#saved');click('#matches button')
        check(one('#star').getAttribute('aria-pressed')==='true'&&one('#index').textContent.startsWith('01'),'favorite')
        click('#star');click('#saved')
        check(!!one('#matches .empty'),'unfavorite')
        click('#dismiss')
      }
    }finally{if(!saved)localStorage.removeItem(key)}
    for(const [name,x] of [['touchstart',270],['touchend',90]]){
      const t=new Event(name,{bubbles:true})
      t.touches=t.changedTouches=[{clientX:x,clientY:125}]
      one('#line').dispatchEvent(t)
    }
    check(one('#index').textContent.startsWith('02'),'swipe')
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))
    check(one('#index').textContent.startsWith('01'),'key')
  }
  click('#catalog');click('#matches button')
  settle()
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  await Promise.allSettled(all('img[src]').map(img=>img.decode()))
  check(all('img[src]').every(img=>img.naturalWidth>0),'images')
  stats.copies=copies.length
  scrollTo(0,0)
  return {...stats,special,issues:[...new Set(issues)]}
 }finally{
   if(orig)Object.defineProperty(navigator,'clipboard',orig)
   else delete navigator.clipboard
 }
})()
