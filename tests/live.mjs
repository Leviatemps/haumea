/** Observe the unmodified browser clock, automatic renderer selection and
 * the public UI only. There is no QA query, clock substitution or pilot. */
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=process.env.HOST||'http://127.0.0.1:4173/'
const b=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-gpu-watchdog']})
try{
  const viewport={width:800,height:500}, errors=[]
  const p=await b.newPage({viewport})
  p.setDefaultTimeout(180000)
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('response',m=>{if(m.status()>=400)errors.push(m.status()+' '+m.url())})
  const start=Date.now()
  await p.goto(root)
  await p.waitForSelector('[data-act=start]')
  const menuMs=Date.now()-start
  await p.waitForFunction(()=>!document.querySelector('#loader'))
  assert.equal(await p.evaluate(()=>typeof window.echo),'undefined')
  console.log('Menu',menuMs)
  await p.keyboard.press('F3')
  await p.keyboard.press('Enter')
  await p.waitForSelector('[data-act=pause]')
  await p.waitForFunction(()=>parseInt(document.querySelector('#meters')?.textContent)>0)
  const timing=await p.evaluate(async(count)=>{
    const raf=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
    for(let i=0;i<5;i++)await raf()
    const begin=await raf(), record=[]
    let last=begin
    for(let i=0;i<count;i++){
      const now=await raf()
      const canvas=document.querySelector('canvas')
      record.push({ms:+(now-last).toFixed(2),width:canvas.width,height:canvas.height,
        distance:parseInt(document.getElementById('meters').textContent)})
      last=now
    }
    const info=document.getElementById('info').innerText
    const gl=document.querySelector('canvas').getContext('webgl2')
    const debug=gl?.getExtension('WEBGL_debug_renderer_info')
    const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null
    return {fps:+(1000*count/(last-begin)).toFixed(3),meanMs:+((last-begin)/count).toFixed(1),record,info,gpu}
  },Number(process.env.SAMPLES||12))
  await p.keyboard.press('Escape')
  await p.waitForSelector('[data-act=resume]')
  await p.locator('[data-act=menu]').first().click()
  assert.ok(await p.locator('[data-act=start]').isVisible())
  const report={browser:'Chromium '+b.version(),viewport,menuMs,errors,...timing}
  console.log(JSON.stringify(report,null,2))
  assert.equal(errors.length,0)
  if(process.env.REPORT)writeFileSync(process.env.REPORT,JSON.stringify(report,null,2)+'\n')
}finally{await b.close()}
