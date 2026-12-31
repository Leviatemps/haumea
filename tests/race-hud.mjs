// Run against the built game with HOST pointing to the site root.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const root=process.env.HOST||'http://127.0.0.1:4173/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,
 args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true})
 page.setDefaultTimeout(180000)
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(()=>localStorage.setItem('echo_options',JSON.stringify({profile:0,res:65,muted:true,auto:false,shadows:false,fx:false})))
 const click=act=>page.evaluate(id=>document.querySelector('[data-act="'+id+'"]').click(),act)
 const read=()=>page.evaluate(()=>{
   const rect=sel=>document.querySelector(sel).getBoundingClientRect()
   const tally=rect('.tally'),distance=rect('.distance'),pace=rect('.pace'),tools=rect('#tools'),event=rect('#event')
   const run=window.firenze?.state()??window.echo.state()
   const val=sel=>Number(document.querySelector(sel).textContent.replace(/\s/g,''))
   return {
     pos:[tally.left,tally.top,rect('.cash').top,distance.left+distance.width/2,distance.top,pace.top,tools.right,tools.top,rect('.lives').left],
     clear:tally.right<distance.left&&distance.right<tools.left&&(!event.height||pace.bottom<event.top),
     shown:[val('#points'),val('#florins,#coins'),val('#meters'),val('#speed')],
     expected:[Math.floor(run.score),run.coins,Math.floor(run.distance??run.metres),Math.round(3.6*run.speed)]
   }
 })
 let first
 for(const city of [true,false]){
   await page.goto(root+'?qa&gl'+(city?'&univers=firenze':''))
   await page.waitForFunction(fi=>!!(fi?window.firenze:window.echo),city)
   await click(city?'restart':'start')
   await page.evaluate(fi=>fi?window.firenze.advance(.1):window.echo.advance(.1),city)
   await page.evaluate(()=>document.fonts.ready)
   const result=await read()
   assert.deepEqual(result.shown,result.expected)
   assert.ok(result.clear)
   if(first)assert.deepEqual(result.pos,first)
   else first=result.pos
   console.log(city?'Firenze':'Hauméa',result)
   if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+(city?'firenze':'haumea')+'.png',clip:{x:0,y:0,width:393,height:130}})
   await click('pause')
   await click('resume')
   if(city){
     await page.evaluate(()=>{
       const f=window.firenze,g=f.state()
       g.hearts=1.5;g.coins=73;g.seals=2;g.invulnerable=1
       f.seek(276,-1)
     })
     assert.deepEqual(await page.locator('#health svg').evaluateAll(nodes=>nodes.map(el=>el.dataset.fill)),['full','half','empty'])
     assert.equal(await page.locator('#seals').textContent(),'2')
     const run=await read()
     assert.deepEqual(run.shown,run.expected)
     await page.evaluate(()=>{
       const f=window.firenze,g=f.state()
       f.seek(2586,0);g.input('up');g.s=2602;f.advance(.25);f.seek(2619,0)
     })
     assert.match(await page.locator('#district').textContent(),/À cheval/)
     await page.evaluate(()=>{window.firenze.state().invulnerable=1;window.firenze.seek(2678,0)})
     const fork=await page.locator('#fork').boundingBox(),cue=await page.locator('#fiCue').boundingBox()
     assert.ok(fork&&cue&&fork.y+fork.height<cue.y)
     console.log('Demi-cœur, chevauchée, fourche et alerte vérifiés')
   }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
