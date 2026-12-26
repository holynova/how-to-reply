import {chromium} from 'playwright'
import {mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const dir='.work/release/demo'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch(existsSync('/Applications/Google Chrome.app')?{channel:'chrome'}:{})
try{
  const page=await browser.newPage({viewport:{width:390,height:875},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(5000)
  await page.goto(pathToFileURL(resolve('dist/index.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  let frame=0
  async function capture(selector){
    if(selector)await page.click(selector)
    await page.evaluate(async()=>{
      await Promise.all([...document.images].filter(img=>img.hasAttribute('src')).map(img=>img.decode()))
      document.getAnimations().forEach(a=>a.finish())
    })
    await page.screenshot({path:dir+'/'+frame+'.png'})
    frame++
  }
  await capture()
  await capture('#forward')
  await capture('#popular')
  await page.waitForFunction(()=>!document.querySelector('#toast').classList.contains('show'))
  await capture('#catalog')
  await capture('#matches button:nth-of-type(3)')
  await page.click('#share')
  await page.locator('#poster[src]').waitFor()
  await capture()
}finally{await browser.close()}
execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','2/3','-i',dir+'/%d.png','-filter_complex','scale=330:-1:flags=lanczos,split[x][y];[x]palettegen[p];[y][p]paletteuse=dither=bayer','-loop','0','assets/demo.gif'])
