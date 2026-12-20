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
  await p.goto((process.env.HOST||'http://localhost:4173/')+'?qa&gl&seed=1403&univers=mine')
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
    console.log(distance,state.world,state.biome,state.pose,state.crystals,state.metres.toFixed(2),await p.locator('#cue').textContent())
    assert.ok(!state.dead)
    if(label)await shot(label)
    return state
  }
  await p.evaluate(()=>window.echo.advance(.48))
  await p.waitForTimeout(650)
  await shot('menu')
  for(const world of ['mine','rapids','classic']){
    if(world!=='mine'){
      await tap('worlds')
      await tap('choose-'+world)
    }
    await tap('start')
    const start=await p.evaluate(()=>window.echo.state())
    assert.equal(start.metres,0)
    assert.equal(start.world,world)
    const points=world==='classic'?[714,741,767,781,814,817,859,866,909,1002,1006,1009,1014,1104,1195,1200,1206,1343,1349,1676,1683,1871,1875]:
      world==='mine'?[-10,-5,-3,-1,1,3,7,30,46,54,60,74,85,92,95,97,99,108,132,165,186,189,191,193,195,198,203]:
      [-9,-3,-1,2,6,92,97,144,188,193,196,199]
    for(const [i,d] of points.entries()){
      const state=await run(d,world+String(i).padStart(2,'0'))
      if(world==='mine'&&d===165)assert.equal(state.crystals,3)
    }
    await tap('pause')
    await tap('menu')
    if(world==='rapids'){
      await p.setViewportSize({width:844,height:390})
      await p.waitForTimeout(300)
    }
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
