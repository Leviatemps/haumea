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
  await p.goto((process.env.HOST||'http://localhost:4173/')+'?qa&gl&seed=1403')
  await p.waitForFunction(()=>window.echo||document.getElementById('issue'))
  assert.equal(await p.locator('#issue').count(),0,errors.join())
  await p.waitForFunction(()=>!document.querySelector('#loader'))
  const tap=act=>p.locator('[data-act='+act+']').first().tap()
  const key=act=>p.locator('.pad [data-move='+act+']').tap()
  const shot=async label=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+label+'.jpg',quality:92})}
  const run=async(distance,label,auto=true)=>{
    const state=await p.evaluate(([target,auto])=>{
      const a=window.echo
      let s=a.state()
      while(s.s<target&&!s.dead)s=a.advance(Math.min(.33,(target-s.s)/s.speed+.002),auto,false)
      return a.advance(.012,auto,true)
    },[distance,auto])
    console.log(distance,state.world,state.biome,state.pose,state.treasure,state.vault,state.stats.triangles,state.stats.draws,await p.locator('#cue').textContent())
    assert.ok(!state.dead)
    if(label)await shot(label)
    return state
  }
  await p.evaluate(()=>window.echo.advance(.31))
  await p.waitForTimeout(500)
  await shot('menu')
  for(const [world,url] of [['volcano','volcan'],['rapids','rapides'],['mine','mine']]){
    await tap('worlds')
    await p.waitForTimeout(360)
    if(world==='mine')await shot('univers')
    await tap('choose-'+world)
    assert.equal(new URL(p.url()).searchParams.get('univers'),url)
    assert.equal((await p.evaluate(()=>window.echo.advance(.31))).world,world)
    await shot(world+'00')
    await tap('start')
    const at=(d,auto=false)=>run(d,world+String(d).padStart(3,'0'),auto)
    // With this seed all three first passages have a right opening.
    await at(3)
    await key('right')
    await at(22)
    await at(30)
    await key('up')
    const jump=await at(34)
    assert.ok(jump.y>(world==='rapids'?2:1.55))
    await at(55,true)
    if(world==='mine')await key('down')
    await at(59,world!=='mine')
    await at(72,true)
    await at(89,true)
    assert.equal((await at(193,true)).biome,'vault')
    assert.ok((await at(206,true)).treasure>=3)
    await tap('pause')
    await tap('menu')
  }
  await tap('worlds')
  await tap('choose-classic')
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(480)
  await tap('worlds')
  await p.waitForTimeout(350)
  await shot('univers2')
  assert.ok(await p.locator('[data-act=choose-peaks]').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight))
  await tap('choose-classic')
  await tap('start')
  for(const d of [192,212,239,258,276,302,312,346,363,391,434,461,473,489,508,528,562,576,643,747,821,947,996,1001,1020,1057,1098,1170]){
    const state=await run(d,'classic'+d)
    assert.equal(state.chase,d===508||d===528)
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
