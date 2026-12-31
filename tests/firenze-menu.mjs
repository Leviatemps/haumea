/** Run against a built copy under a Pages-style subdirectory, e.g.
 * HOST=http://127.0.0.1:4173/haumea/ node tests/firenze-menu.mjs
 */
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const root=process.env.HOST||'http://127.0.0.1:4173/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
  args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(155000)
  await page.addInitScript(()=>localStorage.setItem('echo_options',JSON.stringify({profile:0,res:70,auto:false,muted:true})))
  await page.goto(root)
  const map=page.locator('#atlas')
  const chosen=()=>map.locator('[aria-pressed=true]').getAttribute('data-world')
  const tap=act=>page.locator('[data-act='+act+']').first().tap()
  await map.waitFor()
  await page.waitForSelector('html[data-offline=ready]',{state:'attached'})
  assert.equal(await chosen(),'haumea')
  await page.context().setOffline(true)
  for(const [width,height] of [[320,568],[844,390],[1280,720],[393,852]]){
    await page.setViewportSize({width,height})
    await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('#atlas picture img').decode()})
    for(const world of ['haumea','firenze']){
      const tile=map.locator('[data-world='+world+']')
      await tile.tap()
      assert.equal(await chosen(),world)
      const r=await tile.locator('.nameplate').boundingBox()
      const play=await map.locator('.primary').boundingBox()
      assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=width&&r.y+r.height<=height,'Map fits '+width)
      assert.ok(r.x>play.x+play.width||r.x+r.width<play.x||r.y+r.height<=play.y,'Visible play button '+width)
    }
    console.log('Selection OK',width,height)
  }
  await tap('settings')
  await page.locator('#motion').uncheck()
  await page.keyboard.press('Escape')
  assert.ok(await map.evaluate(el=>el.classList.contains('still')))
  await page.keyboard.press('ArrowLeft')
  assert.equal(await chosen(),'haumea')
  await page.keyboard.press('ArrowRight')
  assert.equal(await chosen(),'firenze')
  await tap('start')
  await page.waitForSelector('.fi-run')
  await page.waitForSelector('#atlas',{state:'detached'})
  await tap('pause')
  await tap('home')
  await map.waitFor()
  assert.equal(await chosen(),'firenze')
  console.log('Firenze offline run and return OK')
  await tap('routes')
  await page.waitForSelector('.fi-title')
  await tap('cheval')
  await page.waitForURL(/essai=cheval/)
  await tap('restart')
  await page.waitForSelector('.fi-run')
  await tap('pause')
  await tap('home')
  await map.waitFor()
  console.log('Practice OK')
  await page.setViewportSize({width:990,height:600})
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.hud')
  await page.waitForSelector('#atlas',{state:'detached'})
  await page.keyboard.press('Escape')
  await tap('menu')
  await map.waitFor()
  assert.equal(await chosen(),'haumea')
  assert.deepEqual(errors,[])
  console.log('Hauméa offline run and return OK')
}finally{await browser.close()}
