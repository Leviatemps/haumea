import {relay,ridingCue,equestrian} from './ride'
import {stroll as visit} from './meetings'
import {promenade} from './artists'
import {hazardCue,isHazard} from './hazards'
import {festival,festivalCue} from './festivals'
import {returnToMap} from '../ui/atlas'
import {controls} from '../input'
import {settings,storage,qa,touch,type Mode} from '../config'
import {loading,ready} from '../ui/interface'
import {icon,circle} from '../ui/art'
import {MobileCadence,HdPacing} from '../render/pacing'
import {Dispatch,forks,forkLead,forkReward,fortified,district,finish,wire,trialPrize,trials} from './course'
import {domesticLine,inventory,type Stock} from './freight'
import {mixer} from './mixer'
import {StreetSounds} from './sound'
import {view} from './view'
import './firenze.css'

const warning:Record<Stock,string>={tiles:'↑ Tuiles',timber:'↑ Madriers',fruit:'↑ Cageots',stone:'↑ Pierres',bales:'↑ Ballots'}
const lifeLabel=(n:number)=>String(n).replace('.',',')+(n<2?' cœur':' cœurs')+' sur 3'
const heart='M12 21C9 18 2 13.4 2 8.3A5.5 5.5 0 0 1 12 5A5.5 5.5 0 0 1 22 8.3C22 13.4 15 18 12 21Z'
const heartIcon=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${heart}" fill="#351927" fill-opacity=".72" stroke="currentColor" stroke-width="1.6"/><path d="${heart}" fill="currentColor"/></svg>`
function displayHealth(hearts:number){
 const bar=el('health')
 const label=lifeLabel(hearts)
 if(bar.ariaLabel===label)return
 bar.ariaLabel=label
 for(let i=0;i<3;i++)bar.children[i].setAttribute('data-fill',hearts>=i+1?'full':hearts>i?'half':'empty')
}
const el=(id:string)=>document.getElementById(id)!
export async function start(play=false,context?:AudioContext){
 document.title='Firenze · Hauméa'
 const canvas=el('scene') as HTMLCanvasElement
 canvas.setAttribute('aria-label','Firenze, course sur les toits de Florence')
 loading(.45)
 el('loader').classList.add('fi-loader')
 el('loader').querySelector('h1')!.textContent='Firenze'
 el('tip').textContent='Suivez les florins pour trouver le passage.'
 const audition=new URLSearchParams(location.search).get('ecoute')
 if(audition==='quartiers'||audition==='messager'){
   const {listen}=await import('./listen')
   listen(el('ui'),audition==='messager')
   ready()
   return
 }
 // Fetch in parallel with the world so the first tap can start playback.
 // A blob keeps the installed game independent of HTTP range requests.
 const theme='./assets/audio/new-renaissance.mp3'
 const music=new Audio()
 music.loop=true
 fetch(theme).then(r=>r.ok?r.blob():null).then(blob=>{
   if(blob&&!music.src)music.src=URL.createObjectURL(blob)
 }).catch(()=>{})
 const sounds=new StreetSounds(context),mix=mixer()
 const ui=el('ui'),world=await view(canvas,sounds)
 loading(.97)
 let g=new Dispatch(),mode:Mode='menu',time=0,last=0
 const manual=qa&&new URLSearchParams(location.search).get('qa')!=='live'
 const requested=new URLSearchParams(location.search).get('essai')
 const passage=Number(new URLSearchParams(location.search).get('passage'))
 let stage=Number.isInteger(passage)&&passage>=1&&passage<=forks.length?passage-1:1
 let rehearsal=requested==='cheval'||requested==='habitants'||requested==='fourche'||requested==='artistes'||requested==='jardins'||requested==='metiers'||requested==='quais'||requested==='marche'||requested==='tyrolienne'?requested:''
 const marketWalk=()=>rehearsal==='marche'&&new URLSearchParams(location.search).get('vie')==='1'
 const practiceStart=()=>rehearsal==='cheval'?relay.start:rehearsal==='habitants'?visit.start:rehearsal==='fourche'?forks[stage].at-forkLead(forks[stage]):rehearsal==='artistes'?promenade.start:rehearsal==='jardins'?2002:rehearsal==='metiers'?580:rehearsal==='quais'?trials[0].start:marketWalk()?977:rehearsal==='marche'?985:134
 const practiceEnd=()=>rehearsal==='cheval'?relay.finish:rehearsal==='habitants'?visit.end:rehearsal==='fourche'?forks[stage].at+forks[stage].length+1:rehearsal==='artistes'?promenade.end:rehearsal==='jardins'?2158:rehearsal==='metiers'?904:rehearsal==='quais'?trials[0].end:rehearsal==='marche'?1485:211
 let best=storage.read('best_firenze',0)
 function audio(){
   if(settings.muted)sounds.reset(false)
   const playing=mode==='running'&&!settings.muted&&!manual
   const {music:song,city,effects}=mix.levels
   if(playing)sounds.enable(effects,city,music,song)
   else sounds.enable(0)
   if(playing&&song){
     // If the player taps before the preload finishes, retain the gesture.
     if(!music.src)music.src=theme
     void music.play().catch(()=>{
       // Safari may still require the first in-course gesture.
       document.addEventListener('pointerdown',()=>{if(mode==='running'&&!settings.muted)void music.play().catch(()=>{})},{once:true})
     })
   }else music.pause()
 }
 const sound=()=>circle('mix','Réglages audio','settings')+circle('sound',settings.muted?'Activer le son':'Couper le son',settings.muted?'muted':'sound')
 const cadence=new MobileCadence(),adaptive=new HdPacing()
 const resize=()=>{world.resize(adaptive.scale);world.draw(g,0,time,mode==='menu')}
 window.addEventListener('resize',resize)
 function screen(state:Mode){
   mode=state;last=0;cadence.reset()
   if(mode==='dead'&&!rehearsal&&!qa&&g.score>best){best=g.score;storage.write('best_firenze',best)}
   audio()
   if(mode==='running'){
     ui.innerHTML=`<section class="fi-run${g.promenade?' fi-stroll':''}">
       <header><div><strong id="meters"></strong><small id="district"></small><small id="pace"></small></div>
       <div class="fi-loot"><b id="health" role="img">${heartIcon.repeat(3)}</b><span>${icon('coin')} <span id="florins"></span>${rehearsal?'':'　⚜ <span id="seals"></span>'}</span></div>
       ${circle('pause','Pause','pause')}</header>
       <div class="fi-line"><div id="distanceBar"></div></div>
       <div id="fiTrick"></div>
       <aside id="fiCue"></aside>
       <div id="fork" hidden><div></div><div></div><i></i></div>
     </section>`
     counters()
   }else{
     const start=mode==='menu',pause=mode==='pause'
     const heading=start?'Firenze':pause?'Pause':rehearsal==='cheval'?(!g.hearts?'Nouvel essai':g.mountAt?'Chevauchée réussie':'Arrivée à pied'):rehearsal==='habitants'?'Fin de la balade':rehearsal==='fourche'?(g.result?.earned?'Prime gagnée':'Nouvel essai'):rehearsal==='artistes'?'Fin de la balade':rehearsal==='jardins'?(g.hearts?'Jardins traversés':'Nouvel essai'):rehearsal==='metiers'?(g.hearts?'Ateliers franchis':'Nouvel essai'):rehearsal==='quais'?(g.flawless?'Sans faute !':g.hearts?'Quais franchis':'Nouvel essai'):rehearsal==='marche'?(g.hearts?'Marché traversé':'Nouvel essai'):rehearsal?(!g.hearts?'Chute':g.trick?'360° réussi':g.tookWire?'Traversée réussie':'Arrivée à pied'):'Fin de course'
     ui.innerHTML=`<section class="fi-page ${start?'fi-title':''}">
       <nav>${sound()}</nav><article>
       <div class="fi-place"><span>⚜</span> Florence · 1480${start?' · V32':''}</div>
       <h1>${heading}</h1>
       ${rehearsal==='cheval'&&!pause?`<h2>La chevauchée des Médicis</h2><p>${start?'Sautez au signal pour monter en selle.<br>Franchissez les barrières et baissez-vous<br>sous les portes. Sautez au dernier fanion.':!g.mountAt?'Visez la selle entre 2 579 et 2 594 m.':(Math.min(300,Math.max(0,Math.floor(g.s-relay.mount))))+' m à cheval · '+lifeLabel(g.hearts)+'<br>'+(g.rides?'Saut de selle · +250 points':g.hearts?'Retour à pied automatique':'Reprenez la course aux remparts.')}</p>`
       :rehearsal==='habitants'&&!pause?`<h2>Sous les arcades</h2><p>${start?'Un plan déplié, un bouquet offert,<br>puis une partie d’échecs.<br>Balade sans obstacle · 25 secondes':'Dans la course, retrouvez les habitants<br>au marché, dans les jardins et au palais.'}</p>`
       :rehearsal==='fourche'&&!pause?`<h2>Fourche ${stage+1} sur ${forks.length} · ${forks[stage].left} ou ${forks[stage].right}</h2><p>${start?'Choisissez votre route et prenez le sceau rouge.<br>Évitez tout choc jusqu’à la jonction.<br>Facile · 10 florins　 Défi · 40 florins':g.result?g.result.name+' · '+(g.result.earned?'+'+g.result.earned+' florins de prime':g.result.hit?'Obstacle heurté':'Sceau manqué')+'<br>'+g.coins+' florins au total · '+lifeLabel(g.hearts):'Essayez l’autre itinéraire.'}</p>`
       :rehearsal==='artistes'&&!pause?`<h2>Les artistes de la place</h2><p>${start?'Peinture à gauche, jonglage à droite,<br>puis la bannière du palais.<br>Balade sans obstacle · 13 secondes':'Retrouvez les artistes au fil de vos courses,<br>dans les différents quartiers de Florence.'}</p>`
       :rehearsal==='jardins'&&!pause?`<h2>Les jardins des Médicis</h2><p>${start?'Suivez les florins jusqu’à la charrette.<br>Un peu plus loin, deux enfants jouent<br>au ballon près des haies.':g.coins+' florins · '+lifeLabel(g.hearts)}</p>`
       :rehearsal==='metiers'&&!pause?`<h2>Les métiers de Florence</h2><p>${start?'Sautez les cuves ou glissez sous les étoffes.<br>Un seul saut suffit pour les deux cordes.<br>Marchez sur le lys et traversez le cortège.':g.coins+' florins · '+lifeLabel(g.hearts)}</p>`
       :rehearsal==='quais'&&!pause?`<h2>Le défi des quais</h2><p>${start?'500 m sans perdre de cœur.<br>Sautez les tonneaux et glissez sous les toiles.<br>Surveillez le seau suspendu au quai.':g.coins+' florins · '+lifeLabel(g.hearts)+'<br>'+(g.flawless?'Défi réussi · +1 000 points':'Visez une traversée sans perdre de cœur.')}</p>`
       :rehearsal==='marche'&&!pause?`<h2>Le Grand Marché</h2><p>${start?marketWalk()?'Évitez l’étal par la gauche, puis filez à droite<br>près du marchand. Après la charrette,<br>passez à gauche des jarres.':'Suivez les florins pour éviter les charrettes.<br>Sautez ou contournez l’étal renversé.':g.coins+' florins · '+lifeLabel(g.hearts)}</p>`
       :rehearsal&&!pause?`<h2>La tyrolienne de l’Arno</h2><p>${start?'Glissez sous la tenture, puis sautez au signal.<br>Sur le câble, sautez à nouveau au signal pour le 360°.':g.bonus?'Figure réussie · +250 points en course':'Sautez au premier signal pour saisir la poignée.<br>Au second, sautez pour faire un 360°.'}</p>`
       :start?`<h2>Le messager des toits</h2><p>Portez la lettre au palais du Lys.<br>5 000 m · 10 secteurs · 6 fourches<br>Prime par fourche avec le sceau et sans choc</p>`
       :`<p>${Math.floor(g.distance)} m · ${g.coins} florin${g.coins>1?'s':''}${rehearsal?'':' · '+g.seals+' sceaux · '+g.deliveries+' livraison'+(g.deliveries===1?'':'s')}<br>${g.score} points${g.branch?' · '+district(g.s,g.branch):''}</p>`}
       ${g.routeFlorins&&!rehearsal?`<small>Dont ${g.routeFlorins} florins de primes aux fourches</small>`:''}
       ${g.flawless&&!rehearsal?`<small>Sans-faute · ${g.flawless} × 1 000 points</small>`:''}
       ${g.bonus&&!rehearsal?'<small>360° sur l’Arno · +250 points</small>':''}
       ${best&&!rehearsal?`<small>Record · ${best} points</small>`:''}
       <button class="fi-play" data-act="${pause?'resume':'restart'}">${icon('play')} ${start?(rehearsal?'Essayer':'Partir'):pause?'Reprendre':'Rejouer'}</button>
       ${!pause&&rehearsal==='fourche'?'<button class="fi-switch" data-act="following">Fourche suivante</button>':''}
       ${pause?'':rehearsal?'<button class="fi-switch" data-act="switch">Course complète</button>':'<div class="fi-practice" aria-label="Entraînements"><button class="fi-switch" data-act="cheval">Chevauchée</button><button class="fi-switch" data-act="habitants">Habitants</button><button class="fi-switch" data-act="fourche">Fourches</button><button class="fi-switch" data-act="metiers">Métiers</button><button class="fi-switch" data-act="quais">Défi des quais</button><button class="fi-switch" data-act="marche">Marché</button><button class="fi-switch" data-act="tyrolienne">Tyrolienne</button></div>'}
       ${pause?'<button class="fi-back" data-act="restart">Recommencer</button>':''}
       <button class="fi-back" data-act="home">← Carte des mondes</button>
       </article>
       ${!touch&&(start||pause)?`<footer>Flèches　 ↑ Sauter　 ↓ Glisser　 ↔ Se décaler</footer>`:''}
     </section>`
   }
   world.draw(g,0,time,state==='menu')
 }
 function command(id:string){
   const dialog=ui.querySelector('dialog')
   if(dialog){
     if(id==='escape')dialog.close()
     return
   }
   if(id==='mix'&&mode!=='running'){mix.open(ui);return}
   if(id==='home'){returnToMap('firenze');return}
   if(id==='sound'){
     settings.muted=!settings.muted;storage.write('options',settings);audio()
     const nav=ui.querySelector('nav')
     if(nav)nav.innerHTML=sound()
     return
   }
   if(id==='full'){
     if(document.fullscreenElement)void document.exitFullscreen()
     else void document.documentElement.requestFullscreen?.().catch(()=>{})
     return
   }
   if(id==='escape'||id==='enter'){
     if(mode==='running'&&id==='enter')return
     if(mode==='menu'&&id==='escape'){command('home');return}
     id=mode==='pause'?'resume':mode==='running'?'pause':'restart'
   }
   if(id==='pause'&&mode==='running')screen('pause')
   if(id==='resume'&&mode==='pause')screen('running')
   if((id==='cheval'||id==='habitants'||id==='fourche'||id==='following'||id==='metiers'||id==='switch'||id==='quais'||id==='marche'||id==='tyrolienne')&&(mode==='menu'||mode==='dead')){
     if(id==='following')stage=(stage+1)%forks.length
     if(id==='fourche')stage=0
     rehearsal=id==='switch'?'':id==='following'?'fourche':id;g=new Dispatch()
     const url=new URL(location.href)
     url.searchParams.delete('vie')
     if(rehearsal==='fourche')url.searchParams.set('passage',String(stage+1))
     else url.searchParams.delete('passage')
     if(rehearsal)url.searchParams.set('essai',rehearsal)
     else url.searchParams.delete('essai')
     history.replaceState(history.state,'',url)
     screen('menu');return
   }
   if(id==='restart'){
     sounds.reset()
     // Repeatable forks let the player compare both routes with identical obstacles.
     const stroll=new URLSearchParams(location.search).get('vie')==='1'
     const cast=rehearsal==='jardins'?11:rehearsal==='marche'?1:undefined
     g=rehearsal==='habitants'?new Dispatch(31,'locals'):rehearsal==='artistes'?new Dispatch(promenade.seed,true):new Dispatch(rehearsal==='fourche'?31:stroll?cast:undefined)
     if(rehearsal)g.s=practiceStart()
     // Start the standalone exercise on an empty approach, even if a
     // shuffled gate would already have closed on the player.
     if(rehearsal==='cheval')g.items=g.items.filter(o=>o.s>=relay.mount)
     if(g.promenade){
       // A short, score-free visit. No pickups or cross traffic in the shot.
       g.items=[]
       time=0
     }
     if(g.trial)g.trialHearts=g.hearts
     screen('running')
   }
 }
 function counters(){
   const write=(id:string,str:string)=>{const node=el(id);if(node.textContent!==str)node.textContent=str}
   write('meters',g.promenade==='locals'?'Sous les arcades':g.promenade?'Les artistes':Math.floor(g.distance)+' m')
   write('pace',g.promenade?'':Math.round(g.speed*3.6)+' km/h')
   write('district',g.riding?'À cheval · '+Math.floor(g.s-relay.mount)+' m':g.promenade==='locals'?(g.s<visit.stops[0]+2?'Le voyageur':g.s<visit.stops[1]+2?'Le bouquet':'La partie d’échecs'):g.promenade?'Place de la Seigneurie':g.onWire?'Tyrolienne de l’Arno':rehearsal?'Entraînement':(g.deliveries+1)+' · '+district(g.s,g.branch))
   write('florins',String(g.coins));if(!rehearsal)write('seals',String(g.seals))
   displayHealth(g.hearts)
   const progress=rehearsal?(g.s-practiceStart())/(practiceEnd()-practiceStart()):g.s/finish
   el('distanceBar').style.transform='scaleX('+Math.min(1,progress)+')'
   const trial=g.promenade||rehearsal==='fourche'||rehearsal==='cheval'?undefined:g.trial
   const challenge=g.distance-g.lastPrize<24?'Sans faute · +'+trialPrize:
     trial&&g.trialHearts===g.hearts?'Sans faute · '+Math.ceil(trial.end-g.s)+' m':''
   const result=g.result,run=g.passage
   const reward=result&&g.distance-result.distance<22?
     result.name+' · '+(result.earned?'+'+result.earned+' florins':result.hit?'Choc':'Sceau manqué'):
     run&&!run.hit?(run.seal?'⚜ Sceau pris':'Sceau à prendre')+' · +'+run.prize:''
   const ride=g.offeredHorse?'Sautez en selle !':g.vault?'Les Médicis':g.riding&&g.s>=relay.leave?(g.dismount?'Saut préparé':'Sautez de selle !'):
     g.mountAt&&g.s>=relay.end&&g.s<2922?(g.dismount?'Saut de selle · +250':'Retour à pied'):
     !g.mountAt&&g.s>relay.last&&g.s<2606?'À pied · sautez le vide':''
   write('fiTrick',ride||reward||challenge||(g.deliveries&&g.s<24?'Lettre livrée · +5 000':g.bonus&&g.s<218?'360° · +250':''))
   const fork=el('fork')
   const f=g.choice
   fork.hidden=rehearsal==='tyrolienne'||rehearsal==='jardins'||!f
   if(f&&!fork.hidden){
     if(fork.dataset.at!==String(f.at)){
       fork.dataset.at=String(f.at)
       for(const side of [-1,1]){
         const card=fork.children[side<0?0:1],hard=f.gapSide===side
         card.className=hard?'risk':'easy'
         card.innerHTML=`<strong>${side<0?f.left:f.right}</strong><span>${hard?'Défi':'Facile'} <b>+${forkReward(f,side)} ${icon('coin')}</b></span>`
       }
     }
     const route=String(g.branch||(g.lane>0?1:-1))
     if(fork.dataset.route!==route)fork.dataset.route=route
     const timer=fork.lastElementChild as HTMLElement
     timer.style.transform='scaleX('+((f.at-g.s)/forkLead(f))+')'
   }
   const next=g.next
   const o=g.promenade||rehearsal&&next&&next.s>=practiceEnd()?undefined:next
   let cue=''
   if(g.invulnerable>.72)cue=g.lastDamage===.5?'½ cœur perdu':'Cœur perdu'
   else if(o&&equestrian(o.kind)&&!g.choosing&&(o.s-g.s)/g.speed<1.38)cue=ridingCue(o.kind,o.lane,touch)
   else if(g.riding&&o?.kind==='gap'&&o.s-g.s<26)cue='Pont brisé'
   else if(touch)cue=''
   else if(g.offered)cue='↑ Sautez · Tyrolienne'
   else if(g.tookWire&&g.s<wire.catch)cue='Accroche automatique'
   else if(g.canTrick)cue='↑ Sautez · 360°'
   else if(g.tookWire&&g.s<wire.release)cue=g.trick?'360° à la sortie':'Préparez le 360°'
   else if(o&&isHazard(o.kind)&&!g.choosing&&(o.s-g.s)/g.speed<2.1)cue=hazardCue(o.kind,o.lane,(o.s-g.s)/g.speed<.77)
   else if(o&&festival(o.kind)&&!g.choosing&&(o.s-g.s)/g.speed<2.2)cue=festivalCue(o,g.lane,(o.s-g.s)/g.speed)
   else if(o?.kind==='load'&&!g.choosing&&(o.s-g.s)/g.speed<2.1)cue=o.lane<0?'← Charge · À gauche':'Charge · À droite →'
   else if(o?.kind==='cart'&&(o.s-g.s)/g.speed<2.1)cue=o.lane<0?'← Charrette · À gauche':'Charrette · À droite →'
   else if(!g.choosing&&o&&!equestrian(o.kind)&&(o.s-g.s)/g.speed<1.6){
     const soon=(o.s-g.s)/g.speed<.77
     if(o.kind==='portcullis')cue=soon?'↓ Glissez':fortified(o.s)?'↓ Herse':'↓ Toile'
     else if(o.kind==='barrels')cue=soon?'↑ Sautez':'↑ Tonneaux'
     else if(o.kind==='linen')cue=soon?'↓ Glissez':domesticLine(o.s)?'↓ Linge':'↓ Tenture'
     else if(o.kind==='chimney')cue=g.lane===o.lane?'↔ Décalez-vous':''
     else cue=soon?'↑ Sautez':o.kind==='gap'?'↑ Vide':warning[inventory(o.s)]
   }
   write('fiCue',cue)
 }
 controls(canvas,command,action=>{if(mode==='running'&&g.promenade!=='locals')g.input(action)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)command('pause')})
 let samples=0,duration=0
 function advance(dt:number){
   if(mode==='pause'||mode==='dead')return
   if(mode==='running'){
     const hearts=g.hearts
     g.update(dt)
     if(hearts>g.hearts&&settings.haptics&&!manual)navigator.vibrate?.(g.lastDamage===.5?19:45)
     if(g.ended||rehearsal&&g.s>=practiceEnd()){screen('dead');return}
     counters()
   }
   time+=dt
   world.draw(g,dt,time,mode==='menu')
 }
 function tick(now:number){
   requestAnimationFrame(tick)
   if(mode==='pause'||mode==='dead'||document.hidden)return
   const dt=last?(now-last)/1000:0
   if((mode==='menu'&&last&&dt<1/30)||(touch&&mode==='running'&&cadence.defer(dt)))return
   last=now
   if(settings.auto&&mode==='running'&&dt>0&&dt<.2){
     samples++;duration+=dt
     if(duration>=1.2){
       const scale=adaptive.scale
       adaptive.sample(samples/duration)
       if(scale!==adaptive.scale)world.resize(adaptive.scale)
       samples=duration=0
     }
   }
   advance(Math.min(.08,dt))
 }
 if(play&&!document.hidden)command('restart')
 else screen('menu')
 ready()
 if(manual)Object.assign(window,{firenze:{metrics:world.metrics,advance,state:()=>g,seek:(s:number,b:-1|1)=>{g.s=s;g.branch=b;advance(.016)}}})
 else requestAnimationFrame(tick)
}
