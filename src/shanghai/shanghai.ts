import {station} from './metroPath'
import {bund,duration,takeoff,touchdown} from './transfer'
import {prepareSkate} from './skateAudio'
import {routeCount,Run,district,entry,exit,finish,spans,skateJump} from './course'
import {view} from './view'
import {ShanghaiSounds} from './sounds'
import {icon,circle} from '../ui/art'
import {raceBar,updateRace,bindStats,num} from '../ui/race'
import {ready,loading} from '../ui/interface'
import {limitKmh} from '../pace'
import {dropoff} from './scooter'
import {returnToMap} from '../ui/atlas'
import {controls} from '../input'
import {settings,storage,touch,qa} from '../config'
import './game.css'

type Screen='menu'|'run'|'pause'|'end'|'help'
const el=(name:string)=>document.getElementById(name)!
const button=(act:string,title:string,main=false)=>`<button data-act="${act}" class="${main?'sh-play':'sh-text'}">${title}${main?icon('right'):''}</button>`
export async function start(play=false,context?:AudioContext){
 const canvas=el('scene') as HTMLCanvasElement
 document.title='Shanghai 2026 · Hauméa'
 document.body.classList.add('sh')
 canvas.setAttribute('aria-label','Shanghai · course urbaine')
 el('loader').querySelector('h1')!.textContent='Shanghai'
 el('tip').textContent='Traversez Nanjing Road et rejoignez les toits.'
 const ui=el('ui'),params=new URLSearchParams(location.search)
 const manual=qa&&params.get('qa')!=='live'
 let helicopter=params.get('essai')==='vol'
 let portrait=params.get('essai')==='portrait'
 let bridge=params.get('essai')==='passerelle'
 let moving=params.get('essai')==='demenagement'||params.get('essai')==='carrefour'
 let traffic=params.get('essai')==='trafic'
 let slalom=params.get('essai')==='foule'
 let metro=params.get('essai')==='metro'
 let skate=params.get('essai')==='skate'
 let extension=params.get('essai')==='rues'
 let sky=params.get('essai')==='virage'
 let fork=params.get('essai')==='fourche'
 let scooter=params.get('essai')==='scooter'
 let lanes=params.get('essai')==='lilong'
 let club=params.get('essai')==='club'
 let night=scooter||lanes||club||params.get('essai')==='nuit'
 let high=params.get('essai')==='hauteurs'
 let sprint=params.get('essai')==='pudong'
 let roofs=params.get('essai')==='toits'
 let practice=night||high||fork||sprint||sky||metro||bridge||moving||traffic||slalom||skate||extension||roofs||portrait||helicopter||params.get('essai')==='filin'
 let seen=storage.read('shanghai_flight',false)
 const audio=new ShanghaiSounds(context)
 loading(.14)
 const loadingWorld=view(canvas)
 prepareSkate()
 const world=await loadingWorld
 let index=practice||qa?0:Math.floor(Math.random()*routeCount)
 let g=new Run(index,scooter?4580:lanes?4241:club?3496:night?3226:0),mode:Screen='menu',last=0,best=storage.read('shanghai_best',0)
 let previous:Screen='menu'
 loading(.83)
 world.draw(g,0)
 const hold=touch?'Appui long':'Maintiens S'
 const mute=()=>circle('sound',settings.muted?'Réactiver le son':'Couper le son',settings.muted?'muted':'sound')
 const header=()=>`<nav>${mute()}${circle('full','Plein écran','full')}</nav>`
 function render(next:Screen){
   mode=next;last=0
   if(next==='run'){
     ui.innerHTML=`<section class="hud sh-race">${raceBar('firenze',true)}
       <div id="sh-location"></div><div class="sh-progress"><i id="sh-bar"></i></div>
       <button id="sh-skip" data-act="skip" hidden>Passer le vol  ›</button><div id="sh-cue"></div><div id="sh-hit"></div></section>`
     audio.enable(true);hud();return
   }
   if(mode==='end')audio.finish(g)
   else audio.enable(false)
   const start=mode==='menu',pause=mode==='pause',help=mode==='help',won=g.distance>=finish
   const label=start?'上海　/　2026':help?'Shanghai　/　2026':pause?'Shanghai　/　'+num(g.distance)+' m':won?'Quai du Huangpu':g.hit
   const title=start?(scooter?'Scooter':lanes?'Lilong':club?'Club Lune':night?'Puxi':'Shanghai'):help?'Commandes':pause?'Pause':won?'Arrivée':'Fin de course'
   let actions=''
   if(start)actions=button('restart',scooter?'Prendre le scooter':lanes?'Courir sous le viaduc':club?'Entrer au club':night?'Courir de nuit':fork?'Choisir ma voie':high?'Les hauteurs':sprint?'Courir à Pudong':sky?'Essayer le double saut':metro?'Entrer dans le métro':bridge?'Sur la passerelle':moving?'Traverser le carrefour':traffic?'Déjouer le trafic':slalom?'Traverser la foule':skate?'Essayer le skate':extension?'Explorer les rues':roofs?'Sur les toits':portrait?'Prendre l’ascenseur':helicopter?'Vers l’héliport':practice?'Essayer le filin':'Courir',true)+(!practice?button('night','Les nuits de Shanghai')+button('scooter','Scooter')+button('skate','Essayer le skate')+button('metro','Métro'):button('all','Parcours complet'))+button('help','Commandes')
   if(pause)actions=button('resume','Reprendre',true)+button('restart','Recommencer')+button('help','Commandes')
   if(help)actions=button('back','Retour',true)
   if(mode==='end')actions=button('restart','Rejouer',true)+(practice?button('all','Parcours complet'):button('training','Essayer le filin'))
   ui.innerHTML=`<section class="sh-page ${start&&!night?'sh-main':''}">${header()}
    <article><div class="sh-tag">${label}</div><h1>${title}</h1>
    ${start?`<p>${scooter?'400 m en scooter, puis le quai à pied. '+(touch?'Balaye à gauche ou à droite pour tourner, vers le bas pour freiner.':'← et → pour changer de voie, ↓ pour freiner.'):lanes?'Des garages au quai · 1 020 m':club?'Du Club Lune au quai · 1 580 m':night?'Des tours de Pudong au quai · 2 000 m':fork?'À la fourche, '+(touch?'balaie':'appuie sur une flèche')+' à gauche ou à droite. Passe sans choc pour le bonus.':high?'Traverse le marché, la serre et le pont du Dragon. '+(touch?'Garde le doigt posé':'Maintiens S')+' pour saisir le filin puis relâche au signal.':sprint?'Suis les flèches vertes entre les panneaux et les nacelles. Deux flèches indiquent deux changements de voie.':sky?'Deux sauts successifs, puis suis la courbe et glisse sous la poutre.':metro?'Ligne 2　·　À gauche, reste sur le quai. À droite, slalome dans la rame.':bridge?'Monte les marches et franchis la barrière au sommet.':moving?'Glisse sous le canapé, évite le taxi en virage puis slalome entre les touristes.':traffic?'Évite le scooter et surveille les véhicules. Suis les pièces pour traverser le marché.':slalom?'Suis les pièces. Deux flèches indiquent deux changements de voie.':skate?'Saute le chantier. Sur le skate, maintiens '+(touch?'le doigt après le balayage':'↑')+' pour sauter plus haut, ou saute deux fois pour un kickflip.':extension?'Rue des enseignes　·　Entraînement':roofs?'Évite la nacelle puis enchaîne les sauts et les traversées au filin.':portrait?'Ascenseur panoramique　·　Entraînement':helicopter?'Du Bund à Pudong　·　Entraînement':practice?(touch?'Garde le doigt sur l’écran':'Maintiens S')+' pour sauter au filin. Relâche au signal.':'Nanjing Road → Puxi　·　'+num(finish)+' m'}</p>`:
    help?`<div class="sh-guide"><p><b>${touch?'Balaye à gauche ou à droite':'←　→'}</b>Une voie par geste. À une fourche, choisis ton itinéraire.</p><p><b>${touch?'Balaye vers le haut':'↑　/　Espace'}</b>Saute une ou deux fois</p><p><b>${touch?'Balaye vers le bas':'↓'}</b>Glisse à pied ou freine en scooter</p><p><b>Skate</b>Maintiens le saut pour monter plus haut, saute deux fois pour un kickflip</p><p><b>Mur orange</b>Saute dans la voie qui longe le mur</p><p><b>${hold} · Filin</b>Relâche au signal vert</p></div>`:
    pause?'':`<p>${num(g.distance)} m · ${num(g.score)} pts · ${g.coins} pièces</p><p>${practice?'Entraînement':('Record　'+num(best)+' pts')}</p>`}
    <div class="sh-actions">${actions}</div></article>
    ${help?'':button('map','←　Carte des mondes')}</section>`
 }
 function command(id:string){
   switch(id){
     case 'sound':
       settings.muted=!settings.muted;storage.write('options',settings)
       audio.enable(mode==='run')
       if(mode!=='run')ui.querySelector('nav')!.innerHTML=mute()+circle('full','Plein écran','full')
       break
     case 'full':
       if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
       else void document.documentElement.requestFullscreen?.().catch(()=>{})
       break
     case 'map':returnToMap('shanghai');break
     case 'skip':
       if(mode==='run'&&g.airborne&&seen){g.skipFlight();advance(0)}
       break
     case 'scooter':case 'night':case 'metro':case 'all':case 'training':case 'skate':{
       high=fork=sprint=sky=bridge=moving=traffic=slalom=skate=extension=roofs=portrait=helicopter=false
       lanes=club=false
       scooter=id==='scooter'
       night=scooter||id==='night'
       metro=id==='metro'
       skate=id==='skate'
       practice=night||metro||skate||id==='training'
       const url=new URL(location.href)
       if(practice)url.searchParams.set('essai',scooter?'scooter':night?'nuit':metro?'metro':skate?'skate':'filin')
       else url.searchParams.delete('essai')
       history.replaceState(null,'',url)
       command('restart')
       break
     }
     case 'back':render(previous);break
     case 'help':previous=mode;render('help');break
     case 'escape':case 'enter':
       if(mode==='run'){if(id==='escape')command('pause');else if(g.airborne)command('skip')}
       else if(mode==='help')command('back')
       else if(mode==='pause')command('resume')
       else if(id==='enter')command('restart')
       else command('map')
       break
     case 'pause':
       if(mode==='run'){
         if(!g.attached)g.holding=false
         g.releaseJump()
         render('pause')
       }
       break
     case 'resume':if(mode==='pause')render('run');break
     case 'restart':
       // Keep both mirrored moving-day starts on the sofa layout.
       g=new Run(moving?index%2:index,bridge?66:moving?325:traffic?134:slalom?199:skate?skateJump-20:
         scooter?4475:lanes?3980:club?3420:night?3000:fork?339:high?2000:sprint?bund:sky?exit+286:metro?station-6:extension?371:roofs?exit:portrait?entry-17:helicopter?bund-15:practice?spans[0].start-33:0)
       if(sprint)g.skipFlight()
       // Vary both the street and rooftop layouts on the next attempt.
       index=(index+9)%routeCount
       world.draw(g,0);render('run');break
   }
 }
 function hud(){
   updateRace({distance:g.distance,speed:g.speed,hearts:g.hearts,score:g.score,coins:g.coins,seals:0},limitKmh/3.6)
   const approaching=g.next?.s===skateJump&&g.distance>=skateJump-20
   const skateLabel=g.motoring?'Scooter · '+Math.ceil(dropoff-g.distance)+' m':g.skating?'Skate · '+g.boardRemaining+' m':
     g.boardPending?'Réception sur le skate':approaching?'Skate après le saut':
     g.boardMissed&&g.distance<skateJump+19?'Skate manqué · À pied':''
   const location=g.airborne?(g.transfer<takeoff?'Embarquement':g.transfer<touchdown-2?'Huangpu  ·  黄浦江':'Lujiazui  ·  陆家嘴'):
     g.distance===bund?'Lujiazui':district(g.distance)
   bindStats('sh-location',skateLabel||g.forkPreview||g.branchName||location)
   el('sh-skip').hidden=!(seen&&g.airborne)
   el('sh-location').hidden=g.elevator
   ui.querySelector<HTMLElement>('.pace')!.style.visibility=g.airborne?'hidden':''
   el('sh-bar').style.transform='scaleX('+g.distance/finish+')'
   const hint=g.choiceHint||(approaching&&g.promptNow?'↑  Saute sur le skate !':g.guidance)
   const duck=g.skating&&g.next?.kind==='beam'&&hint.startsWith('↓')
   bindStats('sh-cue',duck?(g.promptNow?'↓  Baisse-toi !':'↓  Baisse-toi'):
     hint==='Accroche'?hold+' · Filin':hint==='Relâche'?'Relâche !':hint)
   el('sh-cue').dataset.release=String(hint==='Relâche'||g.promptNow||g.next?.kind==='gantry'&&hint.endsWith('!'))
   el('sh-hit').hidden=g.invulnerable<.88
 }
 function advance(dt:number){
   if(mode!=='run')return
   const inFlight=g.airborne
   g.update(dt)
   if(!seen&&inFlight&&g.transfer>=duration){
     seen=true
     if(!qa)storage.write('shanghai_flight',true)
   }
   const phase=world.draw(g,dt)
   audio.update(g,phase);hud()
   if(g.done){
     if(!practice&&!qa&&g.score>best){best=g.score;storage.write('shanghai_best',best)}
     render('end')
   }
 }
 function tick(t:number){
   if(mode==='run'){
     const dt=last?(t-last)/1000:0
     last=t;advance(Math.min(.075,dt));world.adapt(dt)
   }
   requestAnimationFrame(tick)
 }
 controls(canvas,command,key=>{if(mode==='run')g.move(key,true)},down=>{if(mode==='run')g.grip(down)},()=>g.releaseJump())
 window.addEventListener('resize',()=>{world.resize();world.draw(g,0)})
 const pause=()=>{if(mode==='run')command('pause')}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('blur',pause)
 if(manual)Object.assign(window,{shanghai:{state:()=>g,screen:()=>mode,advance,metrics:world.metrics,
   seek:(s:number)=>{g=new Run(0,s);world.draw(g,.22);hud()}}})
 loading(1)
 if(play)command('restart')
 else render('menu')
 ready()
 if(!manual)requestAnimationFrame(tick)
}
