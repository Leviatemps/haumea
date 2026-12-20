import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  p.setDefaultTimeout(150000)
  const errors=[]
  p.on('pageerror',err=>{errors.push(err.message);console.log(err.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}})
  await p.addInitScript(profile=>localStorage.setItem('echo_options',JSON.stringify({profile,auto:true,res:100,shadows:false})),Number(process.env.PROFILE||0))
  await p.addInitScript(()=>{
    window.feedback=[]
    Object.defineProperty(navigator,'vibrate',{value:pattern=>{window.feedback.push(pattern);return true}})
  })
  await p.goto((process.env.HOST||'http://localhost:4173/')+'?qa&gl&seed=1403')
  await p.waitForFunction(()=>window.echo||document.getElementById('issue'))
  assert.equal(await p.locator('#issue').count(),0,errors.join())
  await p.waitForFunction(()=>!document.querySelector('#loader'))
  const tap=act=>p.locator('[data-act='+act+']').first().tap()

  const shot=async label=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+label+'.jpg',quality:92})}
  const run=async(distance,label,auto=true)=>{
    const state=await p.evaluate(([target,auto])=>{
      const a=window.echo
      let s=a.state()
      while(s.s<target&&!s.dead)s=a.advance(Math.min(.33,(target-s.s)/s.speed+.002),auto,false)
      return a.advance(.012,auto,true)
    },[distance,auto])
    console.log(distance,state.world,state.biome,state.pose,state.pressure.toFixed(2),state.height.toFixed(2),state.bank.toFixed(3),await p.locator('#cue').textContent())
    assert.ok(!state.dead)
    if(label)await shot(label)
    return state
  }
  await p.evaluate(()=>window.echo.advance(.48))
  await p.waitForTimeout(650)
  await shot('menu')
  await tap('settings')
  await p.locator('#motion').tap()
  assert.equal((await p.evaluate(()=>window.echo.state())).settings.motion,false)
  await p.locator('#motion').tap()
  await p.locator('#haptics').tap()
  await p.locator('#haptics').tap()
  assert.ok(await p.evaluate(()=>window.feedback.includes(14)))
  await tap('back')
  await tap('start')
  for(const d of [14,27,42,52,68,85,96,116,142])await run(d,'run'+d)
  const turn=await run(167,'turn',false)
  assert.ok(!turn.turn.accepted)
  await p.locator('.pad [data-move=right]').tap()
  // Consume the tap before fast-forward suppresses audio and haptics.
  await p.evaluate(()=>window.echo.advance(.016,false,false))
  const chase=await run(169,'bank')
  assert.ok(chase.pressure>4&&chase.bank<-.18)
  assert.ok(await p.evaluate(()=>window.feedback.some(p=>Array.isArray(p)&&p[0]===18)))
  for(const d of [174,182,193,210])await run(d,'run'+d)
  assert.ok(await p.evaluate(()=>{
    const bonus=document.getElementById('active').getBoundingClientRect()
    const warning=document.getElementById('event').getBoundingClientRect()
    return bonus.top>=warning.bottom||bonus.right<=warning.left
  }))
  assert.equal((await run(231,'calm')).pressure,0)
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(380)
  for(const d of [283,303,395,406,447,503,517,541,600,805])await run(d,'late'+d)
  assert.deepEqual(errors,[])
}finally{await b.close()}
