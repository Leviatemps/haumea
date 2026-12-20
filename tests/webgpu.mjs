/** Some headless Linux compositors leave the WebGPU layer black. Read the
 * actual presentation texture before the browser swaps it in that case. */
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--disable-gpu-watchdog','--enable-unsafe-webgpu','--use-angle=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--disable-vulkan-surface','--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:768,height:448}})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,350))})
  await p.addInitScript(s=>localStorage.setItem('echo_options',s),JSON.stringify({profile:Number(process.env.PROFILE||0),res:100,auto:false,shadows:true,blur:!!process.env.BLUR}))
  await p.goto((process.env.HOST||'http://localhost:4173/')+(process.env.UNIVERSE?'?qa&univers='+process.env.UNIVERSE:process.env.PEAKS?'?qa&cimes=1':'?qa'))
  await p.waitForFunction(()=>window.echo||document.getElementById('issue'),null,{timeout:150000})
  assert.equal(await p.evaluate(()=>window.echo?.state().stats.backend),'WebGPU')
  await p.locator('[data-act=start]').evaluate(e=>e.click())
  const data=await p.evaluate(async(seconds)=>{
    window.echo.advance(seconds,true,false)
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('webgpu')
    const {device}=ctx.getConfiguration()
    const {width:w,height:h}=canvas
    const stride=Math.ceil(w*4/256)*256
    const buf=device.createBuffer({size:stride*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    window.echo.advance(.17,true)
    const texture=ctx.getCurrentTexture()
    const command=device.createCommandEncoder()
    command.copyTextureToBuffer({texture},{buffer:buf,bytesPerRow:stride},[w,h])
    device.queue.submit([command.finish()])
    await buf.mapAsync(GPUMapMode.READ)
    const bytes=new Uint8ClampedArray(buf.getMappedRange())
    const image=new ImageData(w,h)
    for(let i=0;i<h;i++)image.data.set(bytes.subarray(i*stride,i*stride+w*4),i*w*4)
    if(texture.format.startsWith('bgra'))for(let i=0;i<image.data.length;i+=4){
      const r=image.data[i+2];image.data[i+2]=image.data[i];image.data[i]=r
    }
    const out=document.createElement('canvas')
    out.width=w;out.height=h
    out.getContext('2d').putImageData(image,0,0)
    buf.unmap();buf.destroy()
    return {image:out.toDataURL('image/png'),stats:window.echo.state().stats}
  },Number(process.env.SECONDS_IN_GAME||1.05))
  console.log(data.stats,errors)
  writeFileSync(process.env.OUTPUT||'screenshots/webgpu.png',Buffer.from(data.image.split(',')[1],'base64'))
  assert.ok(data.image.length>60000,'Image unexpectedly uniform')
  assert.deepEqual(errors,[])
} finally{await b.close()}
