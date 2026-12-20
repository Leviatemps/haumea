import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568}})
 p.setDefaultTimeout(120000)
 await p.goto((process.env.HOST||'http://localhost:4173/')+'?qa&gl&seed=192')
 await p.waitForFunction(()=>window.echo&&!document.querySelector('#loader'))
 await p.locator('[data-act=start]').tap()
 const run=await p.evaluate(()=>{
   const a=window.echo
   while(a.state().s<116&&!a.state().dead)a.advance(.1,true,false)
   return a.advance(.05,true,true)
 })
 assert.ok(!run.dead)
 const cue=p.locator('#cue')
 assert.match(await cue.innerText(),/bouclier/i)
 const box=await cue.boundingBox()
 assert.ok(box.x>=0&&box.x+box.width<=320)
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/fork.jpg'})
 console.log('Mobile fork OK',run.s,box)
}finally{await b.close()}
