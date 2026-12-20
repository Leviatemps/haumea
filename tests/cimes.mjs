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
  await p.goto((process.env.HOST||'http://localhost:4220/')+'?qa&gl&seed=1403&cimes=1')
  await p.waitForFunction(()=>window.echo||document.getElementById('issue'))
  assert.equal(await p.locator('#issue').count(),0,errors.join())
  await p.waitForFunction(()=>!document.querySelector('#loader'))
  const tap=act=>p.locator('[data-act='+act+']').first().tap()
  const key=act=>p.locator('.pad [data-move='+act+']').tap()
  const shot=async label=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+label+'.jpg',quality:92})}
  const run=async(distance,label)=>{
    const state=await p.evaluate(target=>{
      const a=window.echo
      let s=a.state()
      while(s.s<target&&!s.dead)s=a.advance(Math.min(.33,(target-s.s)/s.speed+.002),false,false)
      return a.advance(.012,false,true)
    },distance)
    console.log(distance,state.path,state.ride,state.pose,state.y.toFixed(2),state.stats.triangles,state.stats.draws,await p.locator('#cue').innerText())
    assert.ok(!state.dead)
    if(label)await shot(label)
    return state
  }
  await tap('start')
  await run(46,'choose')
  await p.locator('#routes [data-move=right]').tap()
  assert.equal((await run(51,'grip')).path,'zip')
  await key('up')
  assert.equal((await run(70,'zip')).ride,'zip')
  await run(82,'zip2')
  await run(149,'vine')
  await key('up')
  assert.equal((await run(188,'swing')).ride,'vine')
  await run(198,'swing2')
  assert.equal((await run(215,'exit')).pose,'run')
  await tap('pause')
  await tap('restart')
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(500)
  await run(50,'choose2')
  await p.locator('#routes [data-move=left]').tap()
  assert.equal((await run(64,'bridge')).path,'bridge')
  await run(91,'break')
  await key('up')
  await run(96,'jump')
  await run(137,'land')
  await run(154,'roots')
  await key('up')
  assert.equal((await run(190,'arc')).ride,'vine')
  await run(209,'swing3')
  assert.deepEqual(errors,[])
}finally{await b.close()}
