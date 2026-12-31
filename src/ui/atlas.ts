import {settings,storage,hdPreset,fluidPreset} from '../config'
import {circle,crest,icon,primary} from './art'
import {configHTML} from './interface'
import './atlas.css'

const worlds=['haumea','firenze','shanghai'] as const
export type World=typeof worlds[number]
const names={haumea:'Hauméa',firenze:'Firenze',shanghai:'Shanghai'}
export function returnToMap(world:World){
 storage.write('destination',world)
 // Use the PWA shell even if a run started from a versioned release link.
 location.replace('./?carte='+world)
}

const pin=(world:World)=>`<button class="region ${world}" data-world="${world}" aria-label="${names[world]}">
 <span class="nameplate"><span>${names[world]}</span><b aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M6 17l7 6L26 8" stroke="#ffe182" stroke-width="4" fill="none"/></svg></b></span></button>`

// Animated details use coordinates relative to the illustrated sheet, not
// the viewport. Keep two compositions so no city gets cropped off.
const details=`<div class="ripples" aria-hidden="true">${['falls','river','lagoon'].map(area=>
 `<div class="${area}">${Array.from({length:7},(_,i)=>`<i style="left:${(i*43)%78}%;top:${i*13}%;animation-delay:-${i*.71}s"></i>`).join('')}</div>`).join('')}
 <div class="swifts">${[0,1,2].map(()=>'<svg viewBox="0 0 40 14"><path d="M0 1Q14 0 20 9Q26 0 40 1Q25 4 20 14Q14 4 0 1"/></svg>').join('')}</div>
 <em class="sunlight"></em><em class="spire"></em></div>`

export function atlas(launch:(world:World,play:boolean)=>void){
 const params=new URLSearchParams(location.search)
 const last=params.get('carte')||storage.read('destination','haumea')
 let destination:World=worlds.find(w=>w===last)??'haumea'
 const loader=document.getElementById('loader')!
 loader.hidden=true
 const map=document.createElement('main')
 map.id='atlas'
 map.innerHTML=`<div class="sheet">
   <picture><source media="(max-aspect-ratio: 1/1)" srcset="./assets/ui/atlas-p.webp">
   <img alt="" fetchpriority="high" src="./assets/ui/atlas-l.webp"></picture>
   ${details}
   ${worlds.map(pin).join('')}
 </div>
 <div class="binding" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
 <header>${crest}<h1>Les mondes</h1><div aria-hidden="true">◆</div></header>
 ${circle('settings','Paramètres','settings')}
 <footer>${primary('start','Jouer')}<button class="itinerary" data-act="routes"></button></footer>
 <dialog aria-label="Paramètres" class="panel settings"></dialog>`
 document.body.append(map)
 const region=map.querySelectorAll<HTMLButtonElement>('[data-world]')
 const routes=map.querySelector<HTMLButtonElement>('.itinerary')!
 const play=map.querySelector<HTMLButtonElement>('.primary')!
 const dialog=map.querySelector('dialog')!
 function select(world:World){
   destination=world
   map.dataset.selected=world
   storage.write('destination',world)
   for(const button of region)button.setAttribute('aria-pressed',String(button.dataset.world===world))
   play.setAttribute('aria-label','Jouer à '+names[world])
   routes.innerHTML=(world==='haumea'?'Parcours et commandes':world==='shanghai'?'Découvrir le parcours':'Entraînements')+icon('right')
 }
 select(destination)
 const motion=()=>map.classList.toggle('still',!settings.motion)
 motion()
 function renderOptions(){
   dialog.innerHTML=circle('back','Fermer','close')+configHTML()
 }
 dialog.oninput=e=>{
   const field=e.target
   if(!(field instanceof HTMLInputElement||field instanceof HTMLSelectElement)||!Object.hasOwn(settings,field.id))return
   Object.assign(settings,{[field.id]:field instanceof HTMLInputElement&&field.type==='checkbox'?field.checked:Number(field.value)})
   if(field.nextElementSibling?.tagName==='OUTPUT')field.nextElementSibling.textContent=field.value+' %'
   if(field.id in fluidPreset){
     settings.hd=false
     for(const b of dialog.querySelectorAll<HTMLButtonElement>('[data-act=fluid],[data-act=hd]')){
       b.disabled=false;b.textContent=b.textContent!.replace(' ✓','')
     }
   }
   motion()
   storage.write('options',settings)
 }
 const controller=new AbortController()
 function enter(run:boolean){
   controller.abort()
   map.inert=true
   map.classList.add('depart')
   const url=new URL(location.href)
   url.searchParams.delete('carte')
   url.searchParams.set('univers',destination)
   history.replaceState(null,'',url)
   loader.hidden=false
   loader.classList.add('charted')
   document.getElementById('status')!.textContent='Destination · '+names[destination]
   launch(destination,run)
 }
 map.addEventListener('click',e=>{
   const button=(e.target as Element).closest('button')
   if(!button)return
   if(button.dataset.world){select(button.dataset.world as World);return}
   const action=button.dataset.act
   switch(action){
     case 'settings':renderOptions();dialog.showModal();break
     case 'back':dialog.close();break
     case 'full':
       if(document.fullscreenElement)void document.exitFullscreen()
       else void document.documentElement.requestFullscreen?.().catch(()=>{})
       break
     case 'hd':case 'fluid':
       Object.assign(settings,action==='hd'?hdPreset:fluidPreset)
       storage.write('options',settings);renderOptions();break
     case 'routes':case 'start':enter(action==='start');break
   }
 },{signal:controller.signal})
 document.addEventListener('keydown',e=>{
   if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
   if(e.key.startsWith('Arrow')){
     e.preventDefault()
     const step=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
     select(worlds[(worlds.indexOf(destination)+step+worlds.length)%worlds.length])
     play.focus({preventScroll:true})
   }else if(e.key==='Enter'&&(!(e.target instanceof HTMLButtonElement)||e.target.dataset.world)){
     e.preventDefault();enter(true)
   }
 },{signal:controller.signal})
}
