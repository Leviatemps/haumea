import {MobileCadence,mobileRate} from './render/pacing'
import {fluidPreset,hdPreset} from './config'
import {codes} from './sim/duels'
import {transfer} from './sim/transfer'
import {variedSeed,selectedMode,paths,type ModeName} from './sim/expedition'
import {atlas,returnToMap,type World} from './ui/atlas'
import {Sim, type Action} from './sim'
import {Sound} from './audio'
import {qa,settings,storage,touch,type Mode} from './config'
import {controls} from './input'
import {UI,loading,ready,fault,type Page} from './ui/interface'

async function boot(play=false){
 const sound=new Sound()
 if(play){
   sound.set(settings.music/100,settings.sfx/100,settings.muted)
   sound.unlock()
 }
 const {Engine}=await import('./render/engine')
 const params=new URLSearchParams(location.search)
 const manual=qa&&params.get('qa')!=='live'
 const fixedSeed=qa||params.has('seed')
 const seed=Number(params.get('seed')||1403)>>>0
 const startWorld=selectedMode(params)
 const sim=new Sim(seed,startWorld==='peaks',startWorld==='classic'||startWorld==='peaks'?null:startWorld)
 const practice=codes.indexOf(params.get('gardien')??'')
 if(practice>=0)sim.select(false,null,practice)
 if((params.has('marees')||params.has('spirale')||params.has('cascades'))&&practice<0&&startWorld==='classic'){
   sim.spiralPractice=params.has('marees')?'marees':params.has('cascades')?'cascades':true
   sim.reset(seed)
 }
 const canvas=document.querySelector('canvas')!
 const info=document.getElementById('info')!
 const ui=new UI(sim)
 // Some Linux builds advertise a fallback Vulkan adapter but lack a
 // presentable WebGPU swapchain. The GPU test explicitly exercises that adapter.
 const adapter=await navigator.gpu?.requestAdapter().catch(()=>null)
 const engine=new Engine(sim,canvas,!adapter||(!qa&&!!adapter.info?.isFallbackAdapter))
 let mode:Mode='menu',deathTime=0,ended=false
 let slow=0,dirty=true,previous=0,fps=0,frames=0,elapsed=0
 const cadence=new MobileCadence()
 const setAudio=()=>sound.set(settings.music/100,settings.sfx/100,settings.muted)
 const save=()=>storage.write('options',settings)
 const display=(next:Mode,page:Page='')=>{
    mode=next
    ui.display(next,page)
    dirty=true
    previous=elapsed=frames=slow=0
    cadence.reset()
    sound.update(mode,sim.speed,sim.biome(sim.s),false)
 }
 let lastRun:number|undefined
 function reset(menu:boolean,transition=false){
    const next=fixedSeed||sim.spiralPractice?seed:variedSeed(crypto.getRandomValues(new Uint32Array(1))[0],lastRun,sim.expedition)
    if(!menu&&sim.practice<0)lastRun=next
    sim.reset(next);ended=false;deathTime=0
    engine.reset(menu||transition)
    display(menu?'menu':'running')
    if(!menu){sound.play('start');sound.play('roar',.36)}
 }
 function togglePause(){
    if(ui.page){display(mode);return}
    if(mode==='menu')returnToMap('haumea')
    else if(mode==='running')display('pause')
    else if(mode==='pause')display('running')
 }
 // Apply graphics changes as a group when leaving the options screen.
 // The animation loop must not render the temporary compilation state.
 let preparing=false
 function command(id:string){
   if(id==='atlas'||id==='menu'){returnToMap('haumea');return}
    if(preparing)return
    if(ui.page==='settings'&&['back','escape','pause','restart'].includes(id)&&engine.needsPreparation){
      preparing=true
      engine.prepare(ui.preparation()).then(()=>{
        preparing=false
        if(id==='restart')reset(false)
        else display(mode)
      }).catch(fault)
      return
    }
    sound.unlock()
    if(!['info','sound','restart','start','enter'].includes(id))sound.play('click')
    if(id==='marees'&&mode==='menu'){
      sim.select(false,null)
      sim.spiralPractice='marees'
      const url=new URL(location.href)
      url.search='?marees'
      history.replaceState(null,'',url)
      ui.refreshBest()
      reset(false,true)
      return
    }
    if(id.startsWith('choose-')){
      const world=id.slice(7) as ModeName
      if(mode!=='menu'||!(world in paths))return
      sim.select(world==='peaks',world==='classic'||world==='peaks'?null:world)
      ui.refreshBest()
      const url=new URL(location.href)
      url.searchParams.delete('marees')
      url.searchParams.delete('spirale')
      url.searchParams.delete('cascades')
      url.searchParams.delete('gardien')
      url.searchParams.delete('cimes')
      url.searchParams.delete('univers')
      new URLSearchParams(paths[world]).forEach((value,k)=>url.searchParams.set(k,value))
      history.replaceState(null,'',url)
      reset(true)
      return
    }
    switch(id){
      case 'hd': case 'fluid':
        Object.assign(settings,id==='hd'?hdPreset:fluidPreset)
        engine.configure()
        save()
        display(mode,'settings')
        break
      case 'start': reset(false,true);break
      case 'restart': reset(false);break
      case 'resume': if(mode==='pause')display('running');break
      case 'enter': if(!ui.page){if(mode==='menu'||mode==='dead')reset(false,mode==='menu');else if(mode==='pause')togglePause()}break
      case 'escape': case 'pause': togglePause();break
      case 'worlds': case 'controls': case 'settings': display(mode,id);break
      case 'back': display(mode);break
      case 'sound': settings.muted=!settings.muted;save();ui.refreshIcons();setAudio();sound.unlock();sound.play('click');break
      case 'full':
        if(document.fullscreenEnabled){
          const action=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
          action.catch(()=>ui.refreshIcons())
        }
        break
      case 'info': info.hidden=!info.hidden;diagnostic();break
    }
 }
 function move(action:Action){
    if(mode==='running'){sound.unlock();sim.input(action)}
 }
 function vibrate(pattern:number|number[]){
   if(!settings.haptics||!navigator.vibrate||document.hidden)return
   try{navigator.vibrate(pattern)}catch{/* Restricted embeds and unsupported devices. */}
 }
 function events(silent=false){
   for(const event of sim.drain()){
     const k=event.item?.kind
     const audio=(name:string)=>{if(!silent)sound.play(name,(event.item?.x??sim.x)/4)}
     if(!silent){
       if(event.type==='death')vibrate([32,40,74])
       else if(event.type==='pursuit'||event.type==='roar')vibrate([18,48,18])
       else if(event.type==='turn'||event.type==='land')vibrate(10)
     }
     switch(event.type){
      case 'pursuit':audio('roar');engine.shake();break
      case 'escape':audio('turn');break
      case 'pickup':
        if(k!=='coin'&&!silent)ui.pulse()
        if(!silent)engine.sparks(k==='coin'?'coin':'bonus',event.item?.pullFrom!==undefined?sim.x:event.item?.x)
        break
      case 'death':
        audio('crash');audio('roar');engine.shake();ui.pulse(true);ui.finish()
        engine.sparks('crash')
        mode='dead';deathTime=0;break
      case 'hurt':
        if(!silent){audio('crash');engine.shake();ui.pulse(true);vibrate(42)}
        break
      case 'save':audio('shield');engine.shake();ui.pulse();break
      case 'land':audio('land');engine.sparks('land');break
      default:audio(event.type)
     }
   }
 }
 function diagnostic(){
   if(info.hidden)return
   const x=engine.stats()
   info.textContent=`${x.backend}  ·  ${x.profile}  ·  ${x.resolution}
${fps.toFixed(1)} FPS  ·  ${fps?(1000/fps).toFixed(1):'–'} ms/image
${x.triangles.toLocaleString('fr-FR')} triangles  ·  ${x.draws} appels
${x.instances} instances  ·  ${x.segments} segments
${x.geometries} géométries  ·  ${x.textures} textures
${x.heap!==null?'Tas JS ≈ '+x.heap+' Mio  ·  ':''}Graine ${sim.seed}`
 }
 function step(dt:number,silent=false){
   if(mode==='running'||mode==='dead'&&!ended){
     sim.update(dt)
     events(silent)
     if(mode==='dead'){
       deathTime+=dt
       if(deathTime>1.68&&!ended){ended=true;display('dead');sound.play('death')}
     }
   }
   if((mode==='running'||mode==='dead'&&!ended)&&!silent)ui.hud()
   const vehicle=transfer(sim)
   const playing=mode==='running'&&sim.pose==='run'&&!vehicle?.flight&&!vehicle?.onboard
   sound.update(mode,sim.speed,sim.biome(sim.s),playing,vehicle?.kind==='mine'&&vehicle.onboard===1&&sim.y<.05,sim.danger)
 }
 function draw(dt:number){
   engine.step(mode,mode==='pause'?0:dt)
   engine.draw();diagnostic()
   dirty=false
 }
 function tick(t:number){
    const raw=previous?(t-previous)*.001:0
    // Keep the idle menu cool without throttling the first gameplay frame.
    if(touch&&!dirty&&previous&&(mode==='menu'&&raw<.032||
       mode==='running'&&settings.auto&&cadence.defer(raw))){
      requestAnimationFrame(tick)
      return
    }
    previous=t
    const motion=mode==='running'||mode==='menu'&&!ui.page||mode==='dead'&&!ended
    if(!preparing&&(motion||dirty)){
       // A hidden tab pauses explicitly. A long first shader compile cannot
       // use up the reaction window ahead of the first obstacle.
       const dt=Math.max(0,Math.min(.125,raw))
       step(dt);draw(dt)
       if(motion&&raw>0){
         elapsed+=raw;frames++
         if(raw>.027)slow++
         if(elapsed>=(touch?.5:1)){
           fps=frames/elapsed
           if(!qa&&(!touch||mode==='running'))engine.adapt(touch?mobileRate(fps,slow):fps)
           elapsed=frames=slow=0
         }
       }
    }
    requestAnimationFrame(tick)
 }
 setAudio()
 const primed=touch&&!play?sound.prepare():undefined
 await engine.init(loading)
 if(primed)await Promise.race([primed,new Promise(resolve=>setTimeout(resolve,750))])
 if(play&&!document.hidden)reset(false,true)
 else display('menu')
 ready()
 controls(canvas,command,move)
 document.addEventListener('fullscreenchange',()=>ui.refreshIcons())
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&mode==='running')display('pause')
   previous=0
 })
 window.addEventListener('resize',()=>{engine.resize();dirty=true})
 document.addEventListener('input',ev=>{
   const el=ev.target
   if(!(el instanceof HTMLInputElement||el instanceof HTMLSelectElement)||!Object.hasOwn(settings,el.id))return
   if(el instanceof HTMLInputElement&&el.type==='checkbox'){
     Object.assign(settings,{[el.id]:el.checked})
   }else{
     Object.assign(settings,{[el.id]:Number(el.value)})
     if(el.nextElementSibling?.tagName==='OUTPUT')el.nextElementSibling.textContent=el.value+' %'
   }
   if(el.id in hdPreset){
     settings.hd=false
     const hd=document.querySelector<HTMLButtonElement>('[data-act=hd]')
     if(hd){hd.disabled=false;hd.textContent='Haute définition mobile'}
   }
   if(el.id==='music'||el.id==='sfx')setAudio()
   else if(el.id==='haptics')vibrate(14)
   else if(el.id!=='sensitivity'&&el.id!=='pad'&&el.id!=='motion'){engine.configure();dirty=true}
   const preset=document.querySelector<HTMLButtonElement>('[data-act=fluid]')
   if(preset&&el.id in fluidPreset){
     preset.disabled=false
     preset.textContent='Priorité fluidité'
   }
   save()
 })
 window.addEventListener('pagehide',e=>{
   if(!e.persisted){sound.dispose();engine.dispose()}
 })
 if(qa){
    // Diagnostic mode advances the same fixed-step game with legal inputs.
    // Screenshots use the actual render pass. No canned frames or test scene.
    const state=()=>({mode,page:ui.page,metres:sim.metres,s:sim.s,x:sim.x,y:sim.y,pose:sim.pose,hearts:sim.hearts,dead:sim.dead,ended,reason:sim.reason,score:sim.score,best:ui.best,buffs:sim.buffs,coins:sim.coins,turn:sim.nextTurn,biome:sim.biome(sim.s),world:sim.world,chase:sim.chase,pressure:sim.pressure,bank:sim.bank,height:sim.height(sim.s),treasure:sim.treasure,crystals:sim.crystals,vault:sim.vault,branch:sim.branch,choosing:sim.choosing,path:sim.path,grabbed:sim.grabbed,ride:sim.onRope,speed:sim.speed,settings:{...settings},stats:engine.stats()})
    const advance=(seconds:number,auto=false,render=true)=>{
      let remaining=seconds
      while(remaining>1e-8){
        const dt=Math.min(1/60,remaining)
        if(auto&&mode==='running')sim.autoplay()
        step(dt,remaining>.04)
        if(remaining<1.85)engine.step(mode,mode==='pause'?0:dt)
        remaining-=dt
      }
      if(mode==='running'||mode==='dead'&&!ended)ui.hud()
      if(render)draw(0)
      return state()
    }
    Object.assign(window,{echo:{state,advance,sync:()=>engine.renderer.waitForGPU()}})
 }
 if(!manual)requestAnimationFrame(tick)
}
const params=new URLSearchParams(location.search)
const loader=document.getElementById('loader')!
loader.hidden=false
async function launch(world:World,play:boolean){
 if(world==='haumea')return boot(play)
 // Unlock mobile audio in the actual Play gesture, before loading the city.
 let context:AudioContext|undefined
 if(play&&!settings.muted&&window.AudioContext){
   try{context=new AudioContext();void context.resume().catch(()=>{})}catch{}
 }
 const city=world==='shanghai'?await import('./shanghai/shanghai'):await import('./firenze/game')
 await city.start(play,context)
}
if(params.get('univers')==='shanghai')launch('shanghai',false).catch(fault)
else if(params.get('univers')==='firenze')launch('firenze',false).catch(fault)
else if(!params.has('carte')&&['univers','gardien','marees','cascades','spirale','cimes','qa','seed','gl'].some(k=>params.has(k)))boot().catch(fault)
else atlas((world,play)=>launch(world,play).catch(fault))

// Register only in built releases. Keep playing if private mode denies storage.
if(import.meta.env.PROD&&'serviceWorker' in navigator && location.protocol!=='file:'){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
      document.documentElement.dataset.offline='ready'
    }).catch(()=>{document.documentElement.dataset.offline='failed'})
  })
}
