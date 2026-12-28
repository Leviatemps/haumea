/** End-to-end controls, loading, graphics, scoring and long-run checks.
 * Point HOST at a running Vite preview. Manual mode controls only the clock.
 * The pilot, when requested, enters the same commands as the player.
 */
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const root=process.env.HOST||'http://127.0.0.1:4173/'
const viewport={width:720,height:450}
const b=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-gpu-watchdog','--enable-precise-memory-info']})
const p=await b.newPage({viewport,hasTouch:true})
p.setDefaultTimeout(150000)
const errors=[],requests=new Set(),checks=[],log=s=>{checks.push(s);console.log(s)}
const checkState=()=>p.evaluate(()=>window.echo.state())
const step=(dt,auto=false,render=false)=>p.evaluate(([t,a,r])=>window.echo.advance(t,a,r),[dt,auto,render])
const button=id=>p.locator('[data-act="'+id+'"]').first()
const click=id=>button(id).click()
const press=k=>p.keyboard.press(k)
const touch=await p.context().newCDPSession(p)
const swipe=async(dx,dy)=>{
  for (const [type,n] of [['touchStart',0],['touchMove',.6],['touchMove',1],['touchEnd',null]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:n===null?[]:[{x:190+dx*n,y:410+dy*n,id:1}]})
  }
}
p.on('pageerror',err=>errors.push(err.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText))
p.on('response',r=>{
  if(r.status()>=400)errors.push(r.status()+' '+r.url())
  if(r.url().startsWith(root))requests.add(r.url().slice(root.length))
})
await p.addInitScript(()=>{
  if(!localStorage.getItem('echo_options'))localStorage.setItem('echo_options',JSON.stringify({profile:0,res:70,auto:false,shadows:true}))
})
try{
  const time=Date.now()
  await p.goto(root+'?qa&gl',{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.echo||document.getElementById('issue'))
  assert.equal(await p.locator('#issue').count(),0)
  const boot=Date.now()-time
  const menu=await checkState()
  assert.equal(menu.mode,'menu')
  assert.equal(menu.stats.backend,'WebGL 2')
  await p.waitForFunction(()=>!document.getElementById('loader'))
  assert.ok(menu.stats.triangles>10000)
  log('Menu et modèles 3D chargés')
  assert.equal(await p.locator('[data-act=credits]').count(),0)
  assert.equal(await p.locator('#links i').count(),1)
  await click('controls')
  await press('Escape')
  assert.equal((await checkState()).page,'')
  await click('settings')
  for(const v of ['1','2','3','0']){
    await p.selectOption('#profile',v)
    assert.equal((await checkState()).settings.profile,+v)
  }
  await p.locator('input#shadows').click()
  assert.equal((await checkState()).settings.shadows,false)
  await p.locator('input#shadows').click()
  await p.locator('input#res').focus()
  await press('ArrowRight')
  assert.equal((await checkState()).settings.res,75)
  await click('back')
  await press('m')
  assert.equal((await checkState()).settings.muted,true)
  await click('sound')
  await press('F3')
  assert.match(await p.locator('#info').innerText(),/WebGL 2/)
  await press('F3')
  assert.ok(await p.locator('#info').isHidden())
  log('Aide, réglages, profils, son et diagnostic')
  await click('start')
  await press('q')
  assert.ok((await step(.32)).x<-1.8)
  await press('d')
  assert.ok(Math.abs((await step(.32)).x)<.05)
  await press('Space')
  assert.ok((await step(.26)).y>1)
  await step(.72)
  await press('ArrowDown')
  assert.equal((await step(.23)).pose,'slide')
  await press('s')
  assert.equal((await step(.12)).pose,'roll')
  await press('r')
  const run=await step(1.86,false,true)
  assert.ok(run.coins>=4&&run.buffs.magnet>0&&run.score>100)
  await press('Escape')
  const paused=await step(1.2)
  assert.equal(paused.mode,'pause')
  assert.equal(paused.s,run.s)
  await click('resume')
  assert.ok((await step(.2)).s>paused.s)
  log('Clavier, déplacement, saut, glissade, roulade, pause, pièces, aimant et score')
  await press('r')
  assert.equal((await step(3.6)).hearts,2)
  assert.equal((await step(2.6)).hearts,1)
  const loss=await step(2.4)
  assert.equal(loss.reason,'hit')
  const end=await step(2)
  assert.ok(end.ended&&end.best===end.score&&end.best>0)
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('echo_best'))),end.score)
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('echo_options')).res),75)
  await click('restart')
  for(let i=0;i<15;i++){
    await step(2)
    await press('r')
    const s=await checkState()
    assert.ok(!s.s&&!s.dead&&!s.coins&&!s.score&&s.best===end.score&&s.mode==='running')
  }
  const cue=await step(15.27,true)
  assert.ok(!cue.dead&&cue.turn.dir===1&&!cue.turn.accepted)
  await press('ArrowRight')
  assert.ok((await checkState()).turn.accepted)
  const beyond=await step(1.65)
  assert.ok(!beyond.dead&&beyond.s>170)
  log('Collision, fin, record local, 15 redémarrages et virage à droite au clavier')
  await press('r')
  await p.setViewportSize({width:390,height:844})
  await p.waitForTimeout(380)
  await swipe(-120,0)
  assert.ok((await step(.33)).x<-1.8)
  await swipe(120,0)
  assert.ok(Math.abs((await step(.33)).x)<.05)
  await swipe(0,-120)
  assert.equal((await step(.22)).pose,'jump')
  await step(.85)
  await swipe(0,120)
  assert.equal((await step(.23)).pose,'slide')
  await button('pause').tap()
  assert.equal((await checkState()).mode,'pause')
  await button('resume').tap()
  assert.equal((await checkState()).mode,'running')
  assert.equal(await p.evaluate(()=>window.scrollY),0)
  await press('r')
  await step(15.27,true)
  await swipe(120,0)
  assert.ok((await checkState()).turn.accepted)
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(360)
  assert.equal((await checkState()).stats.resolution,'633 × 292')
  log('Événements tactiles Chromium, quatre directions, pause, reprise, virage et rotation')
  await press('r')
  await p.setViewportSize({width:512,height:320})
  await p.waitForTimeout(360)
  const long=[]
  for(let k=0;k<6;k++){
    const s=await step(60,true, k===0||k===5)
    assert.ok(s.speed>=12&&!s.dead)
    assert.ok(s.stats.instances<1000&&s.stats.segments<=14)
    await touch.send('HeapProfiler.collectGarbage')
    const usage=await touch.send('Runtime.getHeapUsage')
    long.push({seconds:60*(k+1),metres:Math.floor(s.s),instances:s.stats.instances,
      segments:s.stats.segments,heapMiB:+(usage.usedSize/1048576).toFixed(2)})
  }
  assert.ok(long.at(-1).metres>5400)
  assert.ok(long.at(-1).heapMiB<long[0].heapMiB+30)
  log('Six minutes simulées, accélération et mémoire JavaScript après collecte')
  await press('r')
  const bench=await p.evaluate(async(count)=>{
    const a=window.echo
    a.advance(1.9,false,true)
    await a.sync()
    const samples=[]
    for(let i=0;i<count;i++){
      const before=performance.now()
      a.advance(1/60,false,true)
      await a.sync()
      samples.push(+(performance.now()-before).toFixed(2))
    }
    const ms=samples.reduce((x,y)=>x+y,0)/count
    return {durationMs:samples,meanMs:+ms.toFixed(2),framesPerSecond:+(1000/ms).toFixed(3),stats:a.state().stats}
  },Number(process.env.SAMPLES||6))
  log('Chronométrage de la scène WebGL 2 après préchauffage')
  assert.ok([...requests].filter(s=>s.match(/\.glb$/)).length>=15)
  assert.equal([...requests].filter(s=>s.includes('/audio/')).length,5)
  assert.deepEqual(errors,[])
  const report={browser:'Chromium '+b.version(),bootMs:boot,menu:menu.stats,checks,files:requests.size,
    errors,record:end.best,bench,long}
  if(process.env.REPORT)writeFileSync(process.env.REPORT,JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report,null,2))
}catch(e){
  console.error(errors,await checkState().catch(()=>null))
  throw e
}finally{await b.close()}
