import {chromium} from 'playwright'
import {writeFileSync,readFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import QRCode from 'qrcode'
import {home} from './qr.mjs'
const pageUrl=pathToFileURL(resolve('dist/index.html')).href
const browser=await chromium.launch(existsSync('/Applications/Google Chrome.app')?{channel:'chrome'}:{})
try {
  mkdirSync('assets',{recursive:true})
  mkdirSync('.work/release',{recursive:true})
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  page.on('pageerror',e=>console.error(e.message))
  await page.goto(pageUrl)
  await page.locator('.answer p').first().waitFor({timeout:4000})
  await page.evaluate(()=>Promise.all([...document.images].filter(i=>i.hasAttribute("src")).map(i=>i.decode())))
  await page.screenshot({path:'assets/screenshot.png'})
  await page.locator('#share').click()
  await page.locator('#poster[src]').waitFor({timeout:4000})
  await page.screenshot({path:'.work/release/share.png',scale:'css'})
  await page.keyboard.press('Escape')
  await page.locator('#language').click()
  await page.waitForSelector('html[lang=en]',{timeout:4000})
  await page.screenshot({path:'assets/screenshot-en.png'})
  await page.goto(pageUrl)
  // The social preview reuses the site's actual art and first prompt.
  const first=await page.evaluate(()=>window.cards[0])
  await page.setViewportSize({width:1200,height:630})
  await page.setContent(`<!doctype html><html lang="zh"><meta charset="UTF-8"><style>
    *{box-sizing:border-box;margin:0}body{background:#ffdf58;color:#202023;font-family:system-ui,'PingFang SC',sans-serif;border:10px solid;height:630px;padding:58px 70px}
    header{display:flex;align-items:center;gap:24px;font-size:47px;font-weight:900;letter-spacing:-2px}
    header svg{width:102px;height:88px}.tag{background:#ff9878;padding:4px 16px;border:4px solid #202023;border-radius:15px;font-size:27px;transform:rotate(6deg);letter-spacing:0}
    p{font-size:35px;font-weight:600;margin:48px 0 16px} h1{font-size:67px;line-break:strict;max-width:940px;line-height:1.27;font-weight:900;letter-spacing:-2px}
    .art{position:absolute;right:25px;bottom:12px;width:310px}.art svg{width:100%;display:block}
    footer{display:inline-flex;align-items:center;gap:24px;margin-top:80px;border-radius:50px;border:4px solid #202023;box-shadow:4px 5px;background:white;padding:13px 28px;font-size:27px;font-weight:700}
    footer svg{width:48px;height:48px}
  </style><header>${readFileSync('dist/logo.svg')}接话小抄<span class="tag">精选版</span></header>
  <p></p><h1></h1><div class="art">${readFileSync('dist/duck.svg')}</div>
  <footer>${readFileSync('dist/calm.svg')}高情商回复 ${readFileSync('dist/laugh.svg')}搞笑神回复</footer></html>`)
  await page.evaluate(({scene,question})=>{
    document.querySelector('p').textContent=scene
    document.querySelector('h1').innerText='“'+question+'”'
  },first)
  writeFileSync('src/og.png',await page.screenshot({path:'dist/og.png',scale:'css'}))
  await QRCode.toFile('assets/qr.png',home,{width:480,margin:4,errorCorrectionLevel:'M'})
} finally {await browser.close()}
