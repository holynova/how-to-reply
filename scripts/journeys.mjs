import {strict as assert} from 'node:assert'
import {resolve} from 'node:path'

// Exercise state shared by separate pages and failures that require a real origin.
// All resources, including the synthetic failure, are handled inside Playwright.
export async function journeys(browser) {
  const site='https://deck.test/'
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  context.setDefaultTimeout(5000)
  const errors=[]
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  await context.route(/^https?:/,r=>{
    const url=new URL(r.request().url())
    if(url.origin+'/'!==site)return r.abort()
    return r.fulfill({path:resolve('dist',url.pathname.slice(1)||'index.html')})
  })
  try{
    const page=await context.newPage()
    const click=selector=>page.locator(selector).first().click()
    const rows=page.locator('#matches button')
    const input=page.locator('#lookup input')
    const pressed=id=>page.getAttribute(id,'aria-pressed')
    const read=id=>page.innerText(id)
    await page.goto(site)
    const [first,second]=await page.evaluate(()=>window.cards.map(c=>c.id))
    const peer=await context.newPage()
    await peer.goto(site+'#'+second)
    await click('#star')
    await click('#saved')
    await peer.click('#star')
    await page.bringToFront()
    await rows.nth(1).waitFor()
    assert.deepEqual(await rows.evaluateAll(all=>all.map(el=>el.dataset.id)),[second,first])
    await page.reload()
    assert.equal(await pressed('#star'),'true')
    await peer.click('#star')
    await peer.close()
    await page.bringToFront()
    await click('#saved')
    await page.waitForFunction(()=>document.querySelectorAll('#matches button').length===1)
    assert.equal(await rows.first().getAttribute('data-id'),first)
    await click('#dismiss')

    await click('#topics button:nth-child(2)')
    await click('#popular')
    const before=await read('#index')
    const visible=Number(before.split('/')[1])
    await click('#catalog')
    assert.equal(await rows.count(),visible)
    assert.equal(await rows.nth(1).getAttribute('data-id'),await page.evaluate(()=>
      window.cards.filter(c=>c.category==='职场'&&c.replies.some(r=>r.thousand))[1].id))
    const phrase='何乐而不为'
    await input.fill(phrase)
    assert.equal(await rows.count(),0)
    await click('#allPrompts')
    assert.equal(await input.inputValue(),phrase)
    assert.match(await read('#matches small'),/何乐而不为/)
    await click('#dismiss')
    assert.equal(await read('#index'),before)
    await click('#language')
    await page.waitForSelector('html[lang=en] #app:not([hidden])')
    await page.reload()
    assert.equal(await read('#index'),before)
    assert.equal(await pressed('#popular'),'true')
    assert.equal(page.url(),site+'?lang=en#'+first)
    await click('#language')
    await page.waitForSelector('html[lang=zh-CN] #app:not([hidden])')
    await click('#find')
    const top=(await input.boundingBox()).y
    for(const word of ['no-match-xyz',phrase]){
      await input.fill(word)
      assert.equal((await input.boundingBox()).y,top)
    }
    await rows.first().click()
    assert.equal(await pressed('#popular'),'false')
    assert.equal(await pressed('#topics button:nth-child(2)'),'true')
    assert.match(await read('.answer .match'),/何乐而不为/)
    await click('#find')
    await input.fill('欠修理')
    await rows.first().press('Enter')
    assert.ok(await page.evaluate(()=>{
      const hit=document.querySelector('.match')
      return hit.closest('.answer').querySelector('button')===document.activeElement &&
        hit.getBoundingClientRect().bottom<document.querySelector('.controls').getBoundingClientRect().top
    }))
    await page.goto(site+'#missing')
    await page.locator('#toast.show').waitFor()
    assert.equal(new URL(page.url()).hash,'#'+first)
    assert.match(await read('#toast'),/第一题/)

    // Simulate delayed and rejected clipboard operations without touching the system clipboard.
    await page.evaluate(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
        writeText:()=>new Promise((resolve,reject)=>{window.clip={resolve,reject}})
      }})
      Object.defineProperty(navigator,'canShare',{value:()=>true})
      Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new DOMException('Cancel','AbortError'))})
      document.execCommand=()=>false
    })
    await click('.answer button')
    await click('#forward')
    await page.evaluate(()=>window.clip.resolve())
    assert.equal(await page.isVisible('#toast.show'),false)
    assert.equal(await page.locator('.copied').count(),0)
    assert.equal(await page.textContent('#copyStatus'),'')
    await click('.answer button')
    await page.evaluate(()=>window.clip.reject())
    assert.equal(await page.evaluate(()=>getSelection().toString()),await read('.answer p'))
    assert.equal(await page.locator('.copied').count(),0)
    await page.evaluate(()=>getSelection().removeAllRanges())
    await click('.answer button')
    await page.evaluate(()=>window.clip.resolve())
    assert.equal(await page.textContent('#copyStatus'),'已复制第 1 条回复')
    await page.locator('.answer button').nth(1).click()
    await page.evaluate(()=>window.clip.resolve())
    assert.equal(await page.locator('.copied').count(),1)
    assert.equal(await page.textContent('#copyStatus'),'已复制第 2 条回复')
    await click('#back')
    await page.evaluate(()=>{
      const toBlob=HTMLCanvasElement.prototype.toBlob
      HTMLCanvasElement.prototype.toBlob=function(cb){
        HTMLCanvasElement.prototype.toBlob=toBlob
        cb(null)
      }
    })
    await click('#share')
    await page.locator('#retryPNG').waitFor()
    assert.ok(await page.isDisabled('#savePNG'))
    await click('#retryPNG')
    await page.waitForSelector('#savePNG:enabled',{timeout:10000})
    await click('#native')
    assert.match(await read('#shareStatus'),/取消/)
    assert.ok(await page.locator('.art').evaluate(box=>{
      const img=box.querySelector('img')
      const y=document.querySelector('#copyLink').getBoundingClientRect().y
      box.scrollTop=box.scrollHeight
      return img.clientWidth>=300&&box.scrollTop>0&&document.querySelector('#copyLink').getBoundingClientRect().y===y
    }))
    await click('#copyLink')
    await click('#closeShare')
    await click('#forward')
    await click('#share')
    await page.waitForSelector('#savePNG:enabled',{timeout:10000})
    const hint=await read('#shareStatus')
    await page.evaluate(()=>window.clip.resolve())
    assert.equal(await read('#shareStatus'),hint)
    await click('#copyLink')
    await page.evaluate(()=>window.clip.reject())
    assert.ok(await page.locator('#shareUrl').evaluate(f=>f===document.activeElement&&f.selectionStart===0&&f.selectionEnd===f.value.length))
    await click('#closeShare')
    assert.deepEqual(errors,[])

    // Stall app.js until the loading state can be inspected, then fail this navigation only.
    const deep=site+'?lang=en#'+second
    let release
    const stall=new Promise(done=>{release=done})
    await page.route('**/app.js',async r=>{await stall;await r.abort()},{times:1})
    try{
      await page.goto(deep,{waitUntil:'commit'})
      await page.locator('#loadError [role=status]').waitFor()
      assert.match(await read('#loadError'),/Loading/)
      assert.doesNotMatch(await read('#loadError'),/Couldn't/)
    }finally{release()}
    await page.waitForLoadState('domcontentloaded')
    assert.match(await read('#loadError'),/Couldn't/)
    await click('#loadError a')
    await page.waitForSelector('#app:not([hidden])')
    assert.equal(page.url(),deep)
    assert.match(await read('#index'),/^02 /)
    assert.deepEqual(errors,[])
    console.log('Passed cross-tab saves, filter scope, keyboard search, stale feedback, PNG recovery and deep-link retry.')
  }finally{await context.close()}
}
