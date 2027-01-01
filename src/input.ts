import type {Action} from './sim'
import {settings} from './config'
const moves:Record<string,Action>={
  arrowleft:'left',a:'left',q:'left',arrowright:'right',d:'right',
  arrowup:'up',' ':'up',w:'up',z:'up',arrowdown:'down',s:'down'
}
const actions:Record<string,string>={escape:'escape',r:'restart',m:'sound',f:'full',f3:'info',enter:'enter'}
export function controls(canvas:HTMLCanvasElement,command:(id:string)=>void,move:(a:Action)=>void,grip?:(held:boolean)=>void,releaseJump?:()=>void){
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(grip&&k==="s"){e.preventDefault();if(!e.repeat)grip(true);return}
    const control=e.target instanceof HTMLElement&&e.target.matches('button,input,select,a')
    if(control&&(k===' '||k==='enter'||(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)&&k.startsWith('arrow')))return
    if(!actions[k]&&!moves[k])return
    e.preventDefault()
    if(e.repeat)return
    if(actions[k])command(actions[k])
    else move(moves[k])
  })
  if(releaseJump)document.addEventListener('keyup',e=>{
    if(moves[e.key.toLowerCase()]==='up')releaseJump()
  })
  document.addEventListener('click',e=>{
    const button=(e.target as HTMLElement).closest<HTMLElement>('[data-act]')
    if(button?.dataset.act){button.blur();command(button.dataset.act)}
  })
  if(grip){
    document.addEventListener('keyup',e=>{if(e.key.toLowerCase()==='s')grip(false)})
    let finger:number|undefined
    const release=(e:PointerEvent)=>{
      if(finger===e.pointerId){finger=undefined;grip(false)}
    }
    canvas.addEventListener('pointerdown',e=>{
      if(finger!==undefined||e.button!==0)return
      finger=e.pointerId
      grip(true)
    })
    for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(event,release)
  }
  // React on contact so either thumb can act while the other is down.
  const padKey=(e:Event)=>(e.target as Element).closest<HTMLElement>('[data-move]')?.dataset.move as Action|undefined
  document.addEventListener('pointerdown',e=>{
    const action=padKey(e)
    if(action&&e.button===0){e.preventDefault();move(action)}
  })
  document.addEventListener('click',e=>{
    const action=padKey(e)
    if(action&&e.detail===0)move(action)
  })
  let jumping:number|undefined
  const lift=(e:PointerEvent)=>{
    if(e.pointerId===jumping){jumping=undefined;releaseJump?.()}
  }
  let start:{x:number,y:number,t:number,id:number}|undefined
  canvas.addEventListener('pointerdown',e=>{
    if(start||e.button!==0)return
    start={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}
    canvas.setPointerCapture(e.pointerId)
  })
  const swipe=(e:PointerEvent)=>{
    if(!start||start.id!==e.pointerId)return
    if(e.timeStamp-start.t>700){start=undefined;return}
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    const threshold=Math.min(innerWidth,innerHeight,500)*.001*(100-.8*settings.sensitivity)
    const major=Math.max(Math.abs(dx),Math.abs(dy))
    const diagonal=Math.min(Math.abs(dx),Math.abs(dy))>.82*major
    const flick=!diagonal&&major/Math.max(1,e.timeStamp-start.t)>.55
    if(major>=Math.max(13,threshold*(flick ? .76 : 1))*(diagonal&&e.type!=='pointerup'?1.32:1)){
      start=undefined
      const direction=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'
      if(direction==='up')jumping=e.pointerId
      move(direction)
    }
  }
  canvas.addEventListener('pointermove',swipe)
  canvas.addEventListener('pointerup',e=>{swipe(e);if(start?.id===e.pointerId)start=undefined})
  canvas.addEventListener('pointercancel',e=>{if(start?.id===e.pointerId)start=undefined})
  canvas.addEventListener('lostpointercapture',e=>{if(start?.id===e.pointerId)start=undefined})
  if(releaseJump)for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(event,lift)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
}
