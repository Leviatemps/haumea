import {StreetSounds} from './sound'
import {surfaces} from './footfalls'
import {Dispatch,districts,roadSpeed} from './course'
import {workShift} from './daily'
import './listen.css'

// Optional listening room. No WebGL world, theme or saved game settings
// are started here. Each selection uses the same spatial mix as a run.
const stations=[18,735,1270,1785,2095,2640,3260,3935,4220,4770]
const details=['Pigeons et vent léger','Marteaux et bois','Voix et étals','Clapotis et barques','Oiseaux et fontaine',
 'Vent dans les bannières','Pierres et poulies','Cloche de la cathédrale','Roues sur les pavés','Eau et cour intérieure']
export function listen(ui:HTMLElement,messenger=false){
 const names=messenger?['Tuiles des toits','Pavés de la place','Planches du pont','Terre et gravier']:districts
 const descriptions=messenger?['Terre cuite creuse','Pierre dure','Bois résonnant','Appuis amortis']:details
 document.title='Firenze · Les sons de Florence'
 ui.innerHTML=`<section class="fi-audition"><article>
   <div class="fi-skyline" aria-hidden="true"><svg viewBox="0 0 440 78" fill="none" stroke="currentColor" stroke-width="1.3">
    <circle cx="217" cy="48" r="44" opacity=".22"/>
    <path d="M1 71H439M51 71V62L71 53 89 60V49L106 42 122 48V71M126 71V21H146V71M124 21L136 7 148 21M126 31H146M126 47H146M126 58H146M132 45V36Q136 30 140 36V45M146 66L166 56 185 63V71M185 71V54H249V71M182 54H252M186 52Q188 31 212 17H222Q246 31 248 52M199 52Q202 31 214 17M235 52Q232 31 220 17M217 52V17M213 17V10L217 4 221 10V17M250 65L274 52 288 59V71M288 52L309 43 327 52V71M327 67L351 58 365 65V71M285 52H331M191 59H243"/>
   </svg></div>
   <div class="fi-place">Firenze · 1480</div><h1>${messenger?'Les pas du messager':'Les sons de Florence'}</h1>
   <p role="status">${messenger?'Choisis un sol pour écouter la course, le double saut et la glissade.':'Choisis un quartier pour l’écouter sans musique.'}</p>
   <div class="fi-records">${names.map((title,i)=>`<button aria-pressed="false">
     <span>${String(i+1).padStart(2,'0')}</span><strong>${title}</strong><small>${descriptions[i]}</small>
     <i aria-hidden="true"></i></button>`).join('')}</div>
   <a href="./jouer.html?univers=firenze&amp;v=29.3">Jouer à Firenze　→</a>
 </article></section>`
 const buttons=Array.from(ui.querySelectorAll('button'))
 const status=ui.querySelector('p')!
 if(messenger)return audition(buttons,status)
 const city=new StreetSounds(),carpenter={}
 let index=-1,timer=0,started=0
 function stop(){
   clearInterval(timer)
   if(index>=0){
     buttons[index].setAttribute('aria-pressed','false')
   }
   index=-1
 }
 function pause(){
   stop()
   city.enable(0)
   status.textContent='Écoute en pause'
 }
 function update(){
   if(index<0)return
   const s=stations[index]
   const speed=roadSpeed(s)/3.6
   city.begin(0)
   if(index===1||index===6){
     const work=workShift(0,(performance.now()-started)/1000)
     city.hammer(carpenter,index===1?-4.85:4.85,0,work.cycle,work.active)
   }
   const playing=city.district(s,0,0,speed,false)
   city.mix(false,speed)
   if(playing==='unavailable'){
     pause()
     status.textContent='Ce son est indisponible. Essaie un autre quartier.'
     return
   }
   const label=playing?'Écoute en cours · '+districts[index]:'Chargement du quartier…'
   if(status.textContent!==label)status.textContent=label
 }
 buttons.forEach((button,i)=>button.onclick=()=>{
   if(i===index){pause();return}
   stop()
   try{
     city.reset()
     city.enable(0,90)
     started=performance.now()
     index=i
     button.setAttribute('aria-pressed','true')
     timer=window.setInterval(update,50)
     update()
   }catch{pause();status.textContent='Lecture audio indisponible.'}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&index>=0)pause()})
}

// A short, repeatable run without music or scenery. Use actual physics
// and the same mixer as in the game, with a synthetic sprint cycle.
function audition(buttons:HTMLButtonElement[],status:HTMLElement){
 const sounds=new StreetSounds()
 let index=-1,frame=0
 function stop(message:string){
   cancelAnimationFrame(frame)
   sounds.reset()
   sounds.enable(0)
   if(index>=0)buttons[index].setAttribute('aria-pressed','false')
   index=-1
   status.textContent=message
 }
 buttons.forEach((button,i)=>button.onclick=()=>{
   const again=i===index
   if(index>=0)stop('Écoute en pause')
   if(again)return
   index=i
   button.setAttribute('aria-pressed','true')
   const g=new Dispatch(0)
   g.items=[]
   sounds.enable(75)
   status.textContent='Chargement des pas…'
   let action=0,phase=0,last=performance.now()
   const actions=['up','up','down'] as const
   const tick=(now:number)=>{
     const dt=Math.max(0,Math.min(.07,(now-last)/1000))
     last=now
     if(sounds.courierState==='unavailable')return stop('Les bruitages sont indisponibles.')
     if(sounds.courierState==='ready'){
       if(g.time>=5.9)return stop('Écoute terminée · Choisis un autre sol pour comparer.')
       if(g.time>=[1.6,2,4.2][action])g.input(actions[action++])
       g.update(dt)
       phase=(phase+dt*(3.2+(g.speed-9)*.12)/2)%1
       sounds.runner(g,phase,surfaces[i])
       const label=g.jumpTime?g.doubleJump?'Double saut':'Saut':g.slide?'Glissade':g.time>2.86&&g.time<3.12?'Réception':'Course'
       const line=label+' · '+button.querySelector('strong')!.textContent
       if(status.textContent!==line)status.textContent=line
     }
     frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&index>=0)stop('Écoute en pause')})
}
