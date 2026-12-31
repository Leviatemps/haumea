/** Reproducible browser screenshots of the actual game. No replacement artwork. */
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const root=process.env.HOST||'http://127.0.0.1:4173/'
const folder=process.env.SHOTS||'screenshots'
mkdirSync(folder,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
  const p=await b.newPage({viewport:{width:1152,height:704}})
  p.setDefaultTimeout(300000)
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('response',m=>{if(m.status()>=400)errors.push(m.status()+' '+m.url())})
  await p.addInitScript(()=>localStorage.setItem('echo_options',JSON.stringify({profile:1,res:100,auto:false,shadows:true,fx:true})))
  await p.goto(root+'?qa&gl')
  await p.waitForFunction(()=>window.echo||document.getElementById('issue'))
  assert.equal(await p.locator('#issue').count(),0)
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(1400)
  async function snap(name,seconds=0,auto=false,render=true){
    const s=await p.evaluate(([time,pilot,render])=>window.echo.advance(time,pilot,render),[seconds,auto,render])
    await p.waitForTimeout(520)
    // Wait until non-looping interface transitions have been presented.
    if(['fin','menu','menu-mobile'].includes(name))await p.evaluate(async()=>{
      await Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1)
        .map(a=>a.finished.catch(()=>{})))
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    })
    await p.screenshot({path:folder+'/'+name+'.jpg',quality:94})
    console.log(name,Math.round(s.s),s.pose,s.stats.backend,s.stats.triangles,s.stats.draws,s.stats.resolution)
    assert.deepEqual(errors,[])
    return s
  }
  if(!process.env.ENDING)await snap('menu',0,false,false)
  const start=()=>p.locator('[data-act=start]').evaluate(e=>e.click())
  await start()
  let last=0
  if(!process.env.ENDING)for(const [name,time] of Object.entries({
      depart:.74,jungle:1.04,bonus:1.76,saut:3.48,glissade:5.85,temple:7.61,
      faille:10.2,pont:11.59,signal:15.27,virage:16.23,mecanisme:21.34,grotte:29.16
  })){
    const state=await snap(name,time-last,true)
    assert.ok(!state.dead)
    if(name==='saut')assert.equal(state.pose,'jump')
    if(name==='glissade')assert.equal(state.pose,'slide')
    last=time
  }
  await p.keyboard.press('r')
  if(process.env.ENDING){
    await p.evaluate(()=>window.echo.advance(5.43,false,true))
    await snap('fin',0,false,false)
  }else{
  const hit=await snap('collision',3.6)
  assert.equal(hit.reason,'hit')
  await snap('gardien',1.44)
  const end=await snap('fin',.47)
  assert.ok(end.ended)
  await p.locator('[data-act=menu]').evaluate(e=>e.click())
  await p.setViewportSize({width:390,height:844})
  await p.waitForSelector('#atlas')
  await p.evaluate(()=>document.querySelector('#atlas picture img').decode())
  await p.screenshot({path:folder+'/menu-mobile.jpg',quality:94})
  await p.goto(root+'?qa&gl')
  await p.waitForFunction(()=>window.echo&&!document.getElementById('loader'))
  await start()
  await snap('mobile',1.28)
  }
}finally{await b.close()}
