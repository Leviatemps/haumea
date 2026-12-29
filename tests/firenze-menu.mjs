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
  await page.goto(root+'?qa&gl')
  const ready=async()=>{
    await page.waitForSelector('#links [data-act=firenze]')
    await page.waitForSelector('#loader',{state:'detached'})
  }
  await ready()
  await page.waitForSelector('html[data-offline=ready]',{state:'attached'})
  for(const [width,height] of [[320,568],[844,390],[1280,720],[393,852]]){
    await page.setViewportSize({width,height})
    const link=page.locator('#links [data-act=firenze]')
    assert.equal(await link.textContent(),'Firenze (WIP)')
    const r=await link.boundingBox()
    assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=width&&r.y+r.height<=height,'Link fits '+width)
    await link.tap({trial:true})
    console.log('Home shortcut OK',width,height)
  }
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'home.jpg'})
  await page.context().setOffline(true)
  await page.tap('#links [data-act=firenze]')
  await page.waitForSelector('.fi-title')
  assert.equal(page.url(),root+'?univers=firenze')
  assert.match(await page.title(),/Firenze \(WIP\)/)
  await page.tap('.fi-play')
  await page.tap('[data-act=pause]')
  await page.tap('[data-act=home]')
  await ready()
  assert.equal(page.url(),root)
  console.log('Offline launch, play, pause and return OK')
  await page.tap('[data-act=worlds]')
  const card=page.locator('.choice.firenze')
  assert.match(await card.textContent(),/Firenze \(WIP\)/)
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'worlds.jpg'})
  await card.tap()
  await page.waitForSelector('.fi-title')
  assert.equal(page.url(),root+'?univers=firenze')
  assert.deepEqual(errors,[])
  console.log('Worlds shortcut OK')
}finally{await browser.close()}
