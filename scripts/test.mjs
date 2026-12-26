import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFileSync,existsSync, readdirSync, mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {PNG} from 'pngjs'
import jsQR from 'jsqr'
import {home} from './qr.mjs'

const html=readFileSync('dist/index.html','utf8')
assert.equal(html.match(/data-website-id=/g)?.length,1)
for(const file of [...readdirSync('dist').filter(x=>!x.endsWith('.png')).map(x=>'dist/'+x),'接话小抄·高赞版.html']){
  assert.doesNotMatch(readFileSync(file,'utf8'), /xsec_|[?&](token|signature)=|\/Users\/|localhost|127\.0\.0\.1/i)
}
const offline=pathToFileURL(resolve('接话小抄·高赞版.html')).href
const entry=pathToFileURL(resolve('dist/index.html')).href
const verify=readFileSync('scripts/verify.js','utf8')
// Read before finishing animations. A translating or fading sheet can look stable
// at rest while still flashing on every tap.
function checkCardPositions(){
  const one=selector=>document.querySelector(selector)
  const anchors=['#index','#scene','#line','.duck','.post-stats','.post-stats span:nth-of-type(2)',
    '.answers > :first-child','.primary .actions button:last-child','.answers > :nth-child(2)','footer','#forward']
  const positions=()=>anchors.map(s=>one(s).getBoundingClientRect())
  const initial=positions()
  const problems=new Set()
  for(const high of [false,true]){
    if(high)one('#popular').click()
    const count=window.cards.filter(q=>!high||q.replies.some(r=>r.thousand)).length
    for(let i=0;i<count;i++){
      one('#forward').click()
      if(one('#sheet').getAnimations().length)problems.add('sheet animation')
      for(const [j,rect] of positions().entries()){
        if(Math.abs(rect.x-initial[j].x)>1||Math.abs(rect.y-initial[j].y)>1)problems.add(anchors[j])
      }
    }
  }
  one('#popular').click()
  return [...problems]
}
const browser=await chromium.launch(existsSync('/Applications/Google Chrome.app')?{channel:'chrome'}:{})
const errors=[]
const qrOf=(buf,card=false)=>{
 const png=PNG.sync.read(buf)
 if(card)assert.equal(png.width,1080)
 // The QR occupies the left corner of the card footer.
 const img=card?new PNG({width:310,height:310}):png
 if(card)PNG.bitblt(png,img,38,png.height-383,310,310,0,0)
 return jsQR(new Uint8ClampedArray(img.data),img.width,img.height)?.data
}
try {
  const page=await browser.newPage({viewport:{width:390,height:844}})
  page.setDefaultTimeout(4500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url().split('/').pop()))
  await page.addInitScript(()=>{
    window.clips=[]
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{async writeText(v){window.clips.push(v)}}})
    Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false})
    const putText=CanvasRenderingContext2D.prototype.fillText
    window.overruns=[]
    CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...args){
      const width=this.measureText(s).width
      if((this.textAlign==='right'?x-width<0:x+width>this.canvas.width)||y>this.canvas.height)window.overruns.push([x,y,width])
      return putText.call(this,s,x,y,...args)
    }
  })
  assert.equal(qrOf(readFileSync('assets/qr.png')),home)
  for (const width of [320,360,375,390,430,768,1440]){
    await page.setViewportSize({width,height:width>=768?900:844})
    await page.goto(entry)
    const stats=await page.evaluate(verify)
    assert.deepEqual(stats.issues,[],JSON.stringify([width,stats.issues]))
    assert.equal(stats.copies,stats.answers+stats.highAnswers)
    const drift=await page.evaluate(checkCardPositions)
    assert.deepEqual(drift,[],JSON.stringify({width,drift}))
    await page.goto(entry+'?lang=en')
    const englishDrift=await page.evaluate(checkCardPositions)
    assert.deepEqual(englishDrift,[],JSON.stringify({width,englishDrift}))
    const clipped=await page.evaluate(()=>{
      const fail=[]
      const top=()=>document.querySelector('#forward').getBoundingClientRect().top
      const initial=top()
      for(const q of window.cards){
        document.querySelectorAll('.expand').forEach(el=>el.click())
        document.getAnimations().forEach(a=>a.finish())
        for(const el of document.querySelectorAll('header,#topics,.post-stats,footer,.row,.answer p,.controls,.filters')){
          if(el.scrollWidth>el.clientWidth+1)fail.push(el.id||el.className||el.tagName)
        }
        if(document.documentElement.scrollWidth>innerWidth)fail.push('page')
        if(top()!==initial)fail.push('navigation moved')
        if(document.querySelector('header h1').getBoundingClientRect().right>document.querySelector('#share').getBoundingClientRect().left)fail.push('header')
        document.querySelector('#forward').click()
      }
      return [...new Set(fail)]
    })
    assert.deepEqual(clipped,[],JSON.stringify({width,clipped}))
  }
  console.log('Both languages, seven widths, all prompts, stable card positions, counts, filters, search and copy passed')
  // Exercise actual hit targets and scrolling, including short and landscape screens.
  const buttons=()=>page.locator('.controls button').evaluateAll(items=>items.map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    return [x,y,width,height]
  }))
  for(const [width,height,url] of [[320,568,entry],[390,844,offline],[740,320,entry+'?lang=en'],[1280,820,entry]]){
    await page.setViewportSize({width,height})
    await page.goto(url)
    const fixed=await buttons()
    assert.equal(fixed.length,3)
    assert.ok(fixed.every(([,y,w,h])=>w>=44 && h>=44 && y+h<=height && y>height-100))
    await page.locator('.expand').first().click()
    assert.deepEqual(await buttons(),fixed)
    await page.locator('.expand').last().click()
    await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
    assert.ok(await page.evaluate(()=>scrollY>0))
    assert.deepEqual(await buttons(),fixed)
    for(const selector of ['.answers .answer:last-child button:last-of-type','#catalog','#source','#about','#language','#repo']){
      const reachable=await page.locator(selector).last().evaluate(el=>{
        const r=el.getBoundingClientRect()
        const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        return r.top>=0 && r.bottom<=document.querySelector('.controls').getBoundingClientRect().top && el.contains(hit)
      })
      assert.ok(reachable,selector+' hidden at '+width)
    }
    await page.locator('.answer button').last().click()
    await page.locator('#toast.show').waitFor()
    assert.ok(await page.evaluate(()=>document.querySelector('#toast').getBoundingClientRect().bottom<=document.querySelector('.controls').getBoundingClientRect().top))
    for(const action of ['#forward','#back','#random']){
      const old=await page.innerText('#index')
      await page.click(action)
      assert.notEqual(await page.innerText('#index'),old)
      assert.equal(await page.evaluate(()=>scrollY),0)
      assert.deepEqual(await buttons(),fixed)
    }
    await page.click('#catalog')
    assert.ok(await page.evaluate(()=>document.querySelector('#matches').clientHeight>=60))
    await page.click('#dismiss')
    assert.deepEqual(await buttons(),fixed)
  }
  console.log('Navigation stayed fixed on scroll, expand, copy and card changes. Footer hit tests passed.')
  const cards=await page.evaluate(()=>window.cards)
  for(const en of [false,true]){
    const lang=en?'?lang=en':''
    await page.setViewportSize(en?{width:1440,height:900}:{width:390,height:844})
    await page.goto(offline+lang)
    for(const [i,c] of cards.entries()){
      const target=home+lang+'#'+c.id
      await page.locator('#share').click()
      await page.locator('#poster[src]').waitFor()
      const data=await page.evaluate(async()=>{
        const img=document.querySelector('#poster')
        await img.decode()
        const b=await (await fetch(img.src)).blob()
        const tag=document.querySelector('#shareSheet')
        if(tag.scrollWidth>tag.clientWidth+1)throw Error('share overflow')
        return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(b)})
      })
      assert.equal(qrOf(Buffer.from(data,'base64'),true),target)
      assert.equal(await page.inputValue('#shareUrl'),target)
      if(!i){
        assert.equal(await page.isVisible('#native'),false)
        await page.click('#copyLink')
        assert.equal(await page.evaluate(()=>window.clips.at(-1)),target)
        const download=page.waitForEvent('download')
        await page.click('#savePNG')
        const asset=await download
        assert.equal(qrOf(readFileSync(await asset.path()),true),target)
      }
      await page.keyboard.press('Escape')
      await page.click('#forward')
    }
    assert.deepEqual(await page.evaluate(()=>window.overruns),[])
  }
  await page.goto(entry+'#'+cards.at(-1).id)
  assert.equal(await page.innerText('#scene'),cards.at(-1).scene)
  await page.click('#star')
  await page.reload()
  assert.equal(await page.getAttribute('#star','aria-pressed'),'true')
  await page.click('#star')
  await page.goto(entry+'#invalid')
  assert.equal(await page.innerText('#scene'),cards[0].scene)
  assert.equal(await page.locator('head script[data-website-id]').count(),0)
  const origin=new URL(home).origin
  await page.route(origin+'/**',async route=>{
    const pathname=new URL(route.request().url()).pathname
    assert.match(pathname,/^\/[a-z.]*$/)
    await route.fulfill({path:resolve('dist/'+(pathname.slice(1)||'index.html'))})
  })
  let loads=0
  await page.route('https://cloud.umami.is/script.js',route=>{
    loads++
    return route.fulfill({contentType:'application/javascript',body:'window.events=[];window.umami={track:name=>window.events.push(name)}'})
  })
  await page.goto(home+'?lang=en#'+cards[1].id)
  await page.waitForFunction(()=>window.umami)
  assert.equal(loads,1)
  await page.click('#popular')
  const result=await page.evaluate(()=>({
    events:window.events,
    payload:window.protectMetrics('event',{url:location.href,referrer:'https://example.org/p?q=x#y'})
  }))
  assert.deepEqual(result,{events:['filter_popular'],payload:{url:home,referrer:'https://example.org'}})
  assert.deepEqual(errors,[])
  console.log('Decoded '+(2*cards.length+1)+' QR targets. Desktop and mobile PNG, copied links, deep links and bookmarks passed.')
} finally { await browser.close() }
