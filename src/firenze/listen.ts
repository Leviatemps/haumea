import {districts,roadSpeed} from './course'
import {Soundscape} from './soundscape'
import './listen.css'

// Optional listening room. No WebGL world, theme or saved game settings
// are started here. Each selection uses the same spatial mix as a run.
const stations=[18,735,1270,1785,2095,2640,3260,3935,4220,4770]
const details=['Pigeons et vent léger','Marteaux et bois','Voix et étals','Clapotis et barques','Oiseaux et fontaine',
 'Vent dans les bannières','Pierres et poulies','Cloche de la cathédrale','Roues sur les pavés','Eau et cour intérieure']
export function listen(ui:HTMLElement){
 document.title='Firenze · Les sons de Florence'
 ui.innerHTML=`<section class="fi-audition"><article>
   <div class="fi-skyline" aria-hidden="true"><svg viewBox="0 0 440 78" fill="none" stroke="currentColor" stroke-width="1.3">
    <circle cx="217" cy="48" r="44" opacity=".22"/>
    <path d="M1 71H439M51 71V62L71 53 89 60V49L106 42 122 48V71M126 71V21H146V71M124 21L136 7 148 21M126 31H146M126 47H146M126 58H146M132 45V36Q136 30 140 36V45M146 66L166 56 185 63V71M185 71V54H249V71M182 54H252M186 52Q188 31 212 17H222Q246 31 248 52M199 52Q202 31 214 17M235 52Q232 31 220 17M217 52V17M213 17V10L217 4 221 10V17M250 65L274 52 288 59V71M288 52L309 43 327 52V71M327 67L351 58 365 65V71M285 52H331M191 59H243"/>
   </svg></div>
   <div class="fi-place">Firenze · 1480</div><h1>Les sons de Florence</h1>
   <p role="status">Choisis un quartier pour l’écouter sans musique.</p>
   <div class="fi-records">${districts.map((title,i)=>`<button aria-pressed="false">
     <span>${String(i+1).padStart(2,'0')}</span><strong>${title}</strong><small>${details[i]}</small>
     <i aria-hidden="true"></i></button>`).join('')}</div>
   <a href="./jouer.html?univers=firenze&amp;v=29.1">Jouer à Firenze　→</a>
 </article></section>`
 const buttons=Array.from(ui.querySelectorAll('button'))
 const status=ui.querySelector('p')!
 let ctx:AudioContext|undefined,city:Soundscape|undefined,index=-1,timer=0
 function stop(){
   clearInterval(timer)
   if(index>=0){
     buttons[index].setAttribute('aria-pressed','false')
   }
   index=-1
 }
 function pause(){
   stop()
   void ctx?.suspend().catch(()=>{})
   status.textContent='Écoute en pause'
 }
 function update(){
   if(index<0||!city)return
   const s=stations[index]
   const playing=city.update(s,0,0,roadSpeed(s)/3.6)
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
     if(!ctx){
       ctx=new AudioContext()
       const out=ctx.createGain()
       out.gain.value=.78
       out.connect(ctx.destination)
       city=new Soundscape(ctx,out)
     }
     void ctx.resume().catch(()=>{pause();status.textContent='Lecture audio indisponible.'})
     index=i
     button.setAttribute('aria-pressed','true')
     update()
     timer=window.setInterval(update,100)
   }catch{pause();status.textContent='Lecture audio indisponible.'}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&index>=0)pause()})
}
