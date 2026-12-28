// Run after npm run build. Render real checkpoints on a reproducible route.
// Count WebGL program links instead of asserting wall times on a shared machine.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'

const points=[1,52,105,145,185,235,330,456,580,615,656,721,780,825,866,916,970,
  1010,1106,1190,1230,1270,1320,1350,1441,1510,1560,1610,1660,1700,1776,1865,
  1925,2195,2246,2448,2500,2558,2785,3100,3325,3370,3420,3650,3840,4000]
const server=await preview({preview:{host:'127.0.0.1',port:4297}})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,
    args:['--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:260,height:446}})
  page.setDefaultTimeout(240000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.addInitScript(()=>{
    localStorage.setItem('echo_options',JSON.stringify({profile:0,shadows:false,res:60,auto:false,muted:true}))
    window.links=0
    const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram
    proto.linkProgram=function(...args){
      window.links++
      return link.apply(this,args)
    }
  })
  await page.goto(server.resolvedUrls.local[0]+'?qa&gl&seed=1370')
  await page.waitForFunction(()=>window.echo&&!document.querySelector('#loader'))
  const initial=await page.evaluate(()=>[echo.state().stats.backend,window.links])
  assert.equal(initial[0],'WebGL 2')
  assert.ok(initial[1]>0,'WebGL instrumentation unavailable')
  await page.locator('[data-act=start]').click()
  const regressions=[],zones=new Set()
  for(const target of points){
    const row=await page.evaluate(async target=>{
      const before=window.links
      let s=echo.state()
      for(let i=0;i<100&&!s.dead&&s.s<target-.45;i++){
        s=echo.advance(Math.min(7,(target-s.s)/30),true,false)
      }
      await echo.sync()
      const start=performance.now()
      s=echo.advance(.016,true,true)
      const submit=performance.now()-start
      await echo.sync()
      return {metres:Math.round(s.s),zone:s.biome,links:window.links-before,submitMs:Math.round(submit)}
    },target)
    assert.equal(row.metres,target,'Autoplay interrupted')
    zones.add(row.zone)
    if(row.links)regressions.push(row)
    console.log(row)
  }
  console.log(points.length,'frames,',zones.size,'zones')
  assert.deepEqual(errors,[])
  assert.deepEqual(regressions,[],'Unexpected program linking during the run')
}finally{
  await browser?.close()
  server.httpServer.close()
}
