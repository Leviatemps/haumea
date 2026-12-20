import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
  for(const root of process.argv.slice(2)){
    const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2})
    await p.addInitScript(()=>localStorage.setItem('echo_options',JSON.stringify({profile:1,res:100,auto:true,shadows:false})))
    await p.goto(root+'?qa&gl&seed=1403')
    await p.waitForFunction(()=>window.echo&&!document.querySelector('#loader'),null,{timeout:150000})
    await p.locator('[data-act=start]').tap()
    console.log(root,await p.evaluate(async()=>{
      const results=[]
      for(let i=0;i<6;i++){
        const s=window.echo.advance(2,true,true)
        await window.echo.sync()
        results.push([Math.round(s.s),s.stats.triangles,s.stats.draws,s.stats.resolution])
      }
      return results
    }))
    assert.ok(await p.evaluate(()=>!window.echo.state().dead))
    await p.close()
  }
}finally{await browser.close()}
