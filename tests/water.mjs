import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  p.setDefaultTimeout(150000)
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(profile=>localStorage.setItem('echo_options',JSON.stringify({profile,auto:false,res:100,shadows:false})),Number(process.env.PROFILE||0))
  await p.goto((process.env.HOST||'http://localhost:4218/')+'?qa&gl&seed=1403')
  await p.waitForFunction(()=>window.echo||document.getElementById('issue'))
  assert.equal(await p.locator('#issue').count(),0,errors.join())
  await p.waitForFunction(()=>!document.querySelector('#loader'))
  await p.locator('[data-act=start]').tap()
  for (const distance of [239,254,265,284,304,332,355,374,385,407,422,435,452,469,482]){
    if(distance===355 && !process.env.PORTRAIT){
      await p.setViewportSize({width:844,height:390})
      await p.waitForTimeout(300)
    }
    const run=await p.evaluate(target=>{
      const a=window.echo
      let s=a.state()
      while(s.s<target&&!s.dead)s=a.advance(Math.min(.5,(target-s.s)/s.speed+.001),true,false)
      return a.advance(.02,true,true)
    },distance)
    assert.ok(!run.dead)
    assert.equal(run.biome,distance<288?'stairs':distance<384?'ridge':distance<480?'lake':run.biome)
    if(run.biome==='lake')assert.equal(run.pose,'slide')
    const cue=p.locator('#cue')
    if(await cue.isVisible()){
      const box=await cue.boundingBox()
      assert.ok(box.x>=0&&box.x+box.width<=p.viewportSize().width)
    }
    assert.equal(await p.locator('#speed').innerText(),String(Math.round(run.speed*3.6)))
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+distance+'.jpg',quality:90})
    console.log(run.s.toFixed(1),run.biome,run.pose,run.x.toFixed(2),await cue.innerText())
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
