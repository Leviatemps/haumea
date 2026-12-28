import {breakWidth,jumpArc} from '../sim/divide'
import {bridgeBreak,launch} from '../sim/crossing'
import {titles,codes,duelSpeed,telegraph,actionCue} from '../sim/duels'
import {names,type ModeName,region} from '../sim/expedition'
import {hazard} from '../sim'
import {settings,quality,storage,touch,type Mode} from '../config'
import {RULES,type Sim,type Bonus,type Action} from '../sim'
import {brand,crest,line,icon,circle,primary,type Glyph} from './art'

const fmt=new Intl.NumberFormat('fr-FR')
const num=(n:number)=>fmt.format(Math.floor(n))
const bonusName:Record<Bonus,string>={double:'Score doublé',star:'Invincibilité',magnet:'Aimant',boost:'Accélération',shield:'Bouclier'}
const options={pad:'Boutons tactiles',motion:'Caméra dynamique',haptics:'Vibrations',shadows:'Ombres',fx:'Effets lumineux',blur:'Flou de vitesse',auto:touch?'Fluidité et résolution auto':'Résolution adaptative'}
const ranges={res:['Résolution',50,100,5],music:['Musique',0,100,1],sfx:['Effets sonores',0,100,1],sensitivity:['Sensibilité tactile',5,100,5]} as const
const EL=(id:string)=>document.getElementById(id)!
const ui=EL('ui')
const label=(s:string)=>`<h2>${s}</h2>${line}`
const textButton=(cmd:string,name:string,glyph?:Glyph)=>`<button data-act="${cmd}" class="text">${glyph?icon(glyph):''}${name}</button>`
const trophy=(n:number)=>`<div class="record">${icon('trophy')}Record <b>${num(n)}</b></div>`
const fullscreen=()=>document.fullscreenElement?'exitfull':'full'
const fullscreenButton=()=>document.fullscreenEnabled?circle('full',document.fullscreenElement?'Quitter le plein écran':'Plein écran',fullscreen()):''
export function loading(progress:number){
  EL('progress').style.width=progress*100+'%'
  EL('status').textContent=(progress<.85?'Exploration de la cité':progress<.97?'Préparation des décors':'Ouverture des portes')+'  ·  '+Math.round(progress*100)+' %'
}
export function ready(){
  EL('loader').classList.add('vanish')
  window.setTimeout(()=>EL('loader')?.remove(),600)
}
export function fault(err:unknown){
  console.error(err)
  document.body.innerHTML=`<main class="veil"><section class="panel">${crest}${label('Accès interrompu')}
  <p>La scène 3D n’a pas pu être chargée. Vérifiez la connexion et l’accélération graphique du navigateur.</p>
  <a class="text" href="./?gl">Réessayer sous WebGL 2</a><small id="issue"></small></section></main>`
  EL('issue').textContent=String(err).slice(0,200)
}
export type Page='worlds'|'settings'|'credits'|'controls'|''
function bindStats(id:string,value:string){
 const e=EL(id)
 if(e&&e.textContent!==value)e.textContent=value
}
function worlds(active:ModeName,practice:number){
  const symbols:Record<ModeName,Glyph>={mine:'crystal',rapids:'river',volcano:'peak',classic:'trail',peaks:'path'}
  const cards:[ModeName,string,string][]=[
    ['mine','Mine de cristal','Wagonnet, rails brisés et cristaux à récolter'],
    ['volcano','Volcan','Plateformes de basalte et éruption'],
    ['rapids','Rapides','Radeau, tremplins et cascades'],
    ['classic','Classique','Tous les univers depuis la jungle'],
    ['peaks','Défi des cimes','Pont fragile, tyrolienne et liane']
  ]
  const duels=titles.map((title,i)=>`<button class="choice" data-act="duel-${codes[i]}" aria-pressed="${practice===i}">${icon('trophy')}<span>${title}<small>${['Esquivez les crocs','Évitez les blocs','Traversez les flammes','Franchissez les vagues'][i]}</small></span>${icon('right')}</button>`).join('')
  return `${label('Univers')}<div class="choices"><button class="choice rapids" data-act="marees">${icon('river')}<span>Les Marées<small>Trois vagues · Rejoignez les hauteurs</small></span>${icon('right')}</button>${cards.map(([id,title,sub])=>`
    <button class="choice ${id}" data-act="choose-${id}" aria-pressed="${active===id}">
      ${icon(symbols[id])}<span>${title}<small>${sub}</small></span>${active===id?'✓':icon('right')}
    </button>`).join('')}</div><h3>Gardiens · Accès direct</h3><div class="choices">${duels}</div>${textButton('back','Retour')}`
}
function menuHTML(record:number,world:ModeName,practice:number,spiral:boolean|'marees'|'cascades'=false){
  return `<section class="home">
  <nav id="tools">${circle('sound',settings.muted?'Activer le son':'Couper le son',settings.muted?'muted':'sound')}${fullscreenButton()}${circle('settings','Paramètres','settings')}</nav>
  <div class="start">
    <div class="heading">${crest}${brand}${line}</div>
    <div class="launch">${primary('start',spiral==='marees'?'Les Marées':spiral==='cascades'?'Cascades':spiral?'Spirale':practice>=0?'Duel · '+['Serpent','Golem','Dragon','Léviathan'][practice]:world==='classic'?'Jouer':names[world])}${trophy(record)}</div>
  </div>
  <nav id="links">${textButton('worlds','Univers','path')}<i></i>${textButton('controls','Commandes','controls')}<i></i>${textButton('credits','Crédits','book')}</nav>
  </section>`
}
function pad(){
  if(!settings.pad)return ''
  const key=(a:Action,title:string)=>`<button class="disc" data-move="${a}" aria-label="${title}">${icon(a)}</button>`
  return `<div class="pad"><div>${key('left','Gauche')}${key('right','Droite')}</div><div>${key('down','Glisser')}${key('up','Sauter')}</div></div>`
}
const hudHTML=()=>`<section class="hud">
 <div class="tally"><div class="score"><strong id="points">0</strong><b id="factor">×1</b></div>
 <div class="cash">${icon('coin')}<span id="coins">0</span></div></div>
 <div class="distance"><span id="meters">0</span><small>m</small>
   <div class="pace"><span id="speed">32</span> km/h<i id="pace"></i></div></div>
 <nav id="tools"><span id="hearts" role="img">${'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21 3 12C-3 5 7 -1 12 6 17 -1 27 5 21 12Z"/></svg>'.repeat(3)}</span>${circle('pause','Pause','pause')}</nav>
 ${pad()}
 <div id="active"></div><div id="event" hidden></div>
 <div id="routes" hidden>
   <button data-move="left">${icon('left')}<span>Pont<small>Saut · Bouclier 8 s</small></span></button>
   <button data-move="right"><span>Tyrolienne<small>Risque · 3 gemmes</small></span>${icon('right')}</button>
 </div>
 <div id="cue" hidden></div>
 <div id="flash" aria-hidden="true"></div>
</section>`
function gameOver(s:Sim,best:number,record:boolean){
 const cause=s.reason==='miss'?'Virage manqué':s.zone==='volcano'?(s.reason==='gap'?'Chute dans la lave':'Rocher en fusion'):
   s.zone==='rapids'?'Radeau chaviré':s.zone==='mine'?(s.reason==='gap'?'Rails brisés':'Wagonnet déraillé'):
   s.reason==='gap'?'Chute dans le ravin':'Le gardien vous a rattrapé'
 return `<small>${cause}</small>${label('Fin de course')}
   <div class="big">${num(s.score)}<small>points</small></div>
   <div class="duo">${icon('path')}${num(s.metres)} m<i></i>${icon('coin')}${num(s.coins)}</div>
   ${record?'<div class="record fresh">'+icon('trophy')+' Nouveau record</div>':trophy(best)}
   ${primary('restart','Rejouer','again')}${textButton('menu','Menu principal')}`
}
import {fluidPreset} from '../config'
function configHTML(){
 const fluid=(Object.keys(fluidPreset) as (keyof typeof fluidPreset)[]).every(k=>settings[k]===fluidPreset[k])
 const input=(key:keyof typeof ranges)=>{
   const [name,min,max,step]=ranges[key]
   return `<label>${name}<span><input id="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${settings[key]}"><output>${settings[key]} %</output></span></label>`
 }
 return `${label('Paramètres')}<div class="settings"><small class="offline">Jeu hors connexion prêt ✓</small>
    <button class="text" style="color:#8ef0ce;width:100%" data-act="hd" ${settings.hd?'disabled':''}>Haute définition mobile${settings.hd?' ✓':''}</button>
    <button class="text" style="color:#ffdc84;width:100%" data-act="fluid" ${fluid?'disabled':''}>Priorité fluidité${fluid?' ✓':''}</button>
    <label>Qualité graphique<select id="profile">${quality.map((o,i)=>`<option value="${i}" ${settings.profile===i?'selected':''}>${o.title}</option>`).join('')}</select></label>
    ${input('res')}
    ${(Object.keys(options) as (keyof typeof options)[]).filter(k=>k!=='haptics'||typeof navigator.vibrate==='function').map(k=>`<label>${options[k]}<input id="${k}" type="checkbox" role="switch" ${settings[k]?'checked':''}></label>`).join('')}
    ${input('music')}${input('sfx')}${input('sensitivity')}
    ${document.fullscreenEnabled?' <div class="fs">Plein écran '+fullscreenButton()+'</div>':''}
    </div>${textButton('back','Terminé')}`
}
function instructions(peaks:boolean){
  const rows=[
    ['Changer de voie','← →','Q / A · D'],
    ['Sauter','↑','Z / W · Espace'],
    ['Glisser','↓','S'],
    ['Roulade','↓ ↓','ou ↓ en l’air'],
    ['Tourner','← →','au signal'],
    ['Pause','Échap',''],
    ['Rejouer','R',''],
    ['Son · Plein écran','M · F',''],
    ['Diagnostic','F3','']
  ]
  const terrain=`<a class="text" href="${peaks?'./?v=15':'./?v=15&cimes=1'}">${icon('path')}${peaks?'Parcours classique':'Essayer le défi des cimes'}</a>
  <p class="lead">360° · Sautez et appuyez en même temps sur ← ou → pour tourner sur vous-même en changeant de voie.</p>
  <p class="lead">Double saut · En plein vol, sautez à nouveau avec ↑, Espace ou un second balayage vers le haut. Vous pouvez franchir les rochers bas.</p>
  <p class="lead">Les duels sont facultatifs. Pour affronter un gardien, choisissez-le dans le menu Univers. Évitez les voies rouges, sautez les attaques basses et glissez sous les attaques hautes. Survivez aux dix attaques pour gagner 3 000 points.</p>
  <p class="lead">Chaque course commence avec trois cœurs. Un choc, une chute ou un virage manqué coûte un cœur. Le troisième impact sans protection termine la partie. Le bouclier absorbe un impact sans perte de cœur.</p>
  <p class="lead">Chaque expédition dure 192 m. Le saut à bord et la descente sont automatiques. Mine · Changez de rail devant les barrières, sautez au-dessus du vide et baissez-vous sous les poutres. Volcan · Évitez les rochers et sautez les dalles qui cèdent. Rapides · Sautez sur les tremplins pour franchir les troncs.</p>
  <p class="lead">Dans la galerie bleue, récupérez les trois cristaux pour gagner 500 points. Une clé dorée ouvre une salle au trésor. Échappez au gardien à mi-chemin de chaque kilomètre pour gagner 500 points, ou 1 500 pendant la chasse dorée.</p>
  <p class="lead">Au premier embranchement, allez à gauche vers les ruines ou à droite vers le pont suspendu. Glissez sous les herses, évitez le balancier et sautez les rouleaux. Les flèches dorées annoncent les grands sauts au-dessus des ravins.</p>
  <p class="lead">Au défi des cimes, choisissez le pont à gauche ou la tyrolienne à droite. Sur le pont, sautez au signal. Pour saisir la poignée de la tyrolienne ou la liane, appuyez sur ↑ ou balayez vers le haut. Le personnage se lâche tout seul.</p>
  <p class="lead">Dans les virages relevés, suivez la flèche une fois. Le personnage s’incline avec la piste. Les bordures dorées délimitent les passages étroits. Restez sur le rail unique dans la mine et suivez le chenal entre les murets sur l’eau. Gardez le centre dans le looping. Sur la corniche, restez au centre et sautez par-dessus les deux obstacles. La glissade sur le lac est automatique. Dirigez-vous à gauche ou à droite pour suivre les pièces.</p>`
  if(touch){
    return `${label('Commandes')}
    <p class="lead">Balayez le chemin ou utilisez les flèches en bas de l’écran. Vous pouvez masquer les boutons dans les paramètres.</p>${terrain}
    <div class="keys">${[['Changer de voie','← →'],['Sauter','↑'],['Glisser','↓'],['Roulade','↓ ↓'],['Tourner au signal','← →']].map(([name,key])=>`<div>${name}<kbd>${key}</kbd></div>`).join('')}</div>
    ${textButton('back','Retour')}`
  }
  return `${label('Commandes')}
  <p class="lead">Balayez l’écran dans la direction voulue. Quand la flèche de virage apparaît, suivez-la avant le bord du chemin.</p>${terrain}
  <div class="keys">${rows.map(([name,key,alt])=>`<div>${name}<span>${alt}</span><kbd>${key}</kbd></div>`).join('')}</div>
  ${textButton('back','Retour')}`
}
function credits(){
  return `${crest}${label('Crédits')}
  <div class="story">
    <p>Iskar a dérobé le cœur solaire. Un gardien ailé s’éveille, et les anciens chemins ne cessent de changer.</p>
    <h3>Hauméa</h3>
    <p>Personnage, décors, créature et musique adaptés ou créés pour ce jeu.</p>
    <h3>Ressources</h3>
    <p>Quaternius · Poly Haven · VSCO 2 CE<br>Enregistrements de terrain sous licence CC0<br>Cinzel et Montserrat sous licence SIL OFL</p>
    <h3>Technologies</h3>
    <p>Three.js · Blender · Web Audio · Vite</p>
    <a target="_blank" rel="noopener" href="./ASSETS.md">Sources et licences</a>
  </div>${textButton('back','Retour')}`
}
export class UI{
 page:Page=''
 best:number
 record=false
 private lastHint=''
 private lastBuffs=''
 private lastCoins=0
 private get key(){return this.sim.spiralPractice==='marees'?'best_marees':this.sim.spiralPractice==='cascades'?'best_cascades':this.sim.spiralPractice?"best_spiral":this.sim.practice>=0?'duel_'+this.sim.practice:this.sim.world==='classic'?'best':'best_'+this.sim.world}
 refreshBest(){this.best=storage.read(this.key,0)}
 constructor(readonly sim:Sim){this.best=storage.read(this.key,0)}
 finish(){
   this.record=this.sim.score>this.best
   if(this.record){this.best=this.sim.score;storage.write(this.key,this.best)}
 }
 display(mode:Mode,page:Page=''){
   this.page=page
   this.lastHint=this.lastBuffs=''
   this.lastCoins=this.sim.coins
   ui.dataset.view=page||mode
   const home=mode==='menu'
   if(!page&&(home||mode==='running')){
     ui.innerHTML=home?menuHTML(this.best,this.sim.world,this.sim.practice,this.sim.spiralPractice):hudHTML()
     if(!home)this.hud()
     return
   }
   const content=page==='worlds'?worlds(this.sim.world,this.sim.practice):page==='settings'?configHTML():page==='controls'?instructions(this.sim.peaks):page==='credits'?credits():
     mode==='pause'?`${crest}${label('Pause')}${primary('resume','Reprendre')}${textButton('restart','Recommencer','again')}${textButton('settings','Paramètres','settings')}${textButton('menu','Menu principal')}`:
     gameOver(this.sim,this.best,this.record)
   ui.innerHTML=`<section class="veil"><div class="panel ${page||mode}">${page?circle('back','Fermer','close'):''}${content}</div></section>`
 }
 preparation(){
   ui.innerHTML=`<section class="veil"><div class="panel">${crest}${line}<p role="status">Préparation des décors · <span id="preparation">0 %</span></p></div></section>`
   const value=EL('preparation')
   return (fraction:number)=>{value.textContent=Math.round(fraction*100)+' %'}
 }
 refreshIcons(){
   const audio=document.querySelector<HTMLButtonElement>('[data-act="sound"]')
   if(audio){
     audio.title=settings.muted?'Activer le son':'Couper le son'
     audio.setAttribute('aria-label',audio.title)
     audio.innerHTML=icon(settings.muted?'muted':'sound')
   }
   const full=document.querySelector<HTMLButtonElement>('[data-act="full"]')
   if(full){
     full.title=document.fullscreenElement?'Quitter le plein écran':'Plein écran'
     full.setAttribute('aria-label',full.title)
     full.innerHTML=icon(fullscreen())
   }
 }
 pulse(hurt=false){
   if(!settings.fx)return
   const flash=EL('flash')
   if(!flash)return
   // Rasterize the glow once instead of repainting a full-screen blur each frame.
   flash.style.boxShadow='inset 0 0 18vmin '+(hurt?'#cb331eab':'#ffd37063')
   flash.animate([{opacity:1},{opacity:0}],{duration:hurt?560:260})
 }
 hud(){
   const s=this.sim
   const hearts=EL('hearts')
   if(hearts.dataset.left!==String(s.hearts)){
     hearts.dataset.left=String(s.hearts)
     hearts.setAttribute('aria-label',s.hearts+' sur 3 cœurs')
     Array.from(hearts.children).forEach((heart,i)=>heart.classList.toggle('empty',i>=s.hearts))
   }
   bindStats('points',num(s.score))
   bindStats('factor','×'+s.multiplier)
   bindStats('meters',num(s.metres))
   bindStats('speed',String(Math.round(s.speed*3.6)))
   EL('pace').style.transform='scaleX('+Math.min(1,s.speed/RULES.maxSpeed)+')'
   bindStats('coins',num(s.coins))
   if(s.coins>this.lastCoins){
     EL('coins')?.parentElement?.animate([{transform:'scale(1.23)'},{transform:'scale(1)'}],{duration:190})
     this.lastCoins=s.coins
   }
   const buffs=(Object.keys(s.buffs) as Bonus[]).filter(k=>s.buffs[k]>0)
   const key=buffs.join()
   if(key!==this.lastBuffs){
     this.lastBuffs=key
     EL('active').innerHTML=buffs.map(k=>`<div class="buff ${k}">${bonusName[k]} <span id="${k}"></span><i></i></div>`).join('')
   }
   for(const k of buffs){
     bindStats(k,Math.ceil(s.buffs[k])+' s')
     ;(EL(k).nextElementSibling as HTMLElement).style.transform='scaleX('+s.buffs[k]/RULES.duration[k]+')'
   }
   const crossing=s.crossing
   const banner=EL('event')
   const distance=s.chaseDistance
   const approaching=region(s.biome(s.s+14))
   const warning=s.warning
   const duel=s.arena
   const place=s.place(s.s)
   const along=s.s-s.divideStart
   const bend=s.turns.find(t=>t.accepted&&Math.abs(t.s-s.s)<17)
   const tide=s.s-s.tideStart
   const tidal=tide>=-12&&tide<450
   const wave=Math.min(2,Math.max(0,Math.floor((tide+12)/150)))
   const until=66+150*wave-tide
   const refuge=tidal&&until<=56&&until>0?s.items.find(o=>o.passage!==undefined&&Math.abs(o.s-s.s-until)<.01):undefined
   const message=s.dead?'':duel?titles[duel.boss]+' · '+Math.ceil((duel.end-s.s)/duelSpeed(duel.boss))+' s':
      tidal?(tide>393?'Temple des marées':until< -27?'Accalmie · Suivez les pièces':until>56?'La cité engloutie':['La terrasse · 1/3','Le défilé · 2/3','La grande marée · 3/3'][wave]):
      s.victory>0?'Gardien vaincu · +3 000 pts':warning?(warning.kind==='rock'?'Éboulement · Évitez les blocs':(warning.s-s.s)/s.speed>.61?'Arbre en chute':'Sautez le tronc'):
      s.world==='classic'&&s.s>86&&s.s<106.5?'Saut parfait · Passage secret':
      s.secret&&s.s>=106.5&&s.s<119?'Passage secret · +750 pts':
      s.choosing&&!s.branch?'Choisissez votre chemin':
      along>=0&&along<180?(s.branch===1?'Pont des nuages':'Ruines du soleil'):
      s.gliding&&s.section<48?'Chute des brumes':
      s.escapeTemple?'Fuite du temple · '+Math.ceil(s.escapeStart+48-s.s)+' m':
      s.chase?(s.unusual?'Chasse dorée':'Poursuite')+' · '+Math.ceil(58-distance)+' m':
      s.pressure>0?'Gardien tout proche · '+Math.ceil(s.pressure)+' s':
      distance>=58&&distance<78?(s.unusual?'+1 500':'+500')+' pts · Évasion':
      bend?'Virage relevé · '+bend.degrees+'°':
      s.biome(s.s)==='stairs'?'Anneau des Anciens · 360°':
      place&&place.index<3&&place.offset<62?['Jardins suspendus','Spirale des Anciens','Mur des cascades'][place.index]:
      s.coaster&&(along<378||place&&place.offset<48)?'Montagnes russes':
      s.biome(s.s)==='vault'?(s.secret&&s.s<192?'Sanctuaire secret · ':'Trésor · ')+s.treasure+' ◆':
      s.zone==='volcano'?(s.biome(s.s)==='eruption'?'Éruption':'Flanc du volcan'):s.zone==='mine'?(s.biome(s.s)==='crystal'?(s.crystals===3?'3 cristaux · +500 pts':'Mine de cristal · '+s.crystals+'/3'):'Galerie des rails'):s.zone==='rapids'?(s.biome(s.s)==='torrent'?'Grand torrent':'Rapides'):
      place&&place.offset<56?place.title:
      approaching==='mine'?'Wagonnet · Saut automatique':approaching==='rapids'?'Radeau · Saut automatique':''
   if(banner.hidden===Boolean(message))banner.hidden=!message
   bindStats('event',message)
   banner.classList.toggle('danger',!!warning||s.danger>0||s.zone==='volcano')
   const routes=EL('routes')
   const hideRoutes=s.dead||!(s.choosing&&!s.branch||crossing==='fork'&&!s.path)
   if(routes.hidden!==hideRoutes)routes.hidden=hideRoutes
   if(!routes.hidden){
     const key=s.choosing?'divide':'cimes'
     if(routes.dataset.choice!==key){
       const [left,right]=routes.querySelectorAll('span')
       left.innerHTML=s.choosing?'Ruines<small>Pièges · Bouclier</small>':'Pont<small>Saut · Bouclier 8 s</small>'
       right.innerHTML=s.choosing?'Pont suspendu<small>Sauts · 7 gemmes</small>':'Tyrolienne<small>Risque · 3 gemmes</small>'
       routes.dataset.choice=key
     }
   }
   if(s.dead){EL('cue').hidden=true;return}
   const turn=s.nextTurn
   let dir:Action|undefined,word='',turning=false
   if(crossing && s.progress<89){
     const d=s.progress
     if(s.path==='bridge'){
       if(d<bridgeBreak && s.pose==='run'){
         if((bridgeBreak-d)/s.speed<=.61){dir='up';word='Sautez'}
         else word='Pont fragile'
       }
     }else if(s.ride){
       if(!s.grabbed){
         dir='up';word=s.ride==='zip'?'Saisir la poignée':'Attraper la liane'
       }else if(d<launch(s.ride))word='Prêt au saut'
     }
   }else if(turn&&!turn.accepted&&turn.s-s.s<=s.turnWindow){
     turning=true
     dir=turn.dir===1?'right':'left';word=turn.dir===1?'Tournez à droite':'Tournez à gauche'
   }else if(s.tutorial){
     dir=s.tutorial
     word=dir==='up'?'Sautez':dir==='down'?'Glissez':'Changez de voie'
   }
   const trap=s.nextTrap
   if(trap&&!word&&s.pose==='run'){
     const eta=(trap.s-s.s)/s.speed
     if(trap.kind==='breach'){
       const width=breakWidth(trap.s-s.divideStart)
       if(eta<=jumpArc(width).signal){dir='up';word='Sautez'}
       else if(eta<1.84)word=width>6?'Ravin · '+width+' m':'Planches fragiles'
     }else if(trap.kind==='pendulum'&&eta<1.45){
       if(!s.lane){
         const gem=s.items.find(o=>o.s===trap.s&&o.kind==='gem')
         dir=gem&&gem.x<0?'left':'right'
       }
       word=dir?'Évitez le balancier':'Gardez le cap'
     }else if(trap.kind==='grate'&&eta<1.52){
       if(eta<.69){dir='down';word='Glissez'}else word='Herse en chute'
     }else if(trap.kind==='roller'&&eta<1.52){
       if(eta<.61){dir='up';word='Sautez'}else word='Rouleau en approche'
     }
   }
   const passage=s.passage
   if(passage&&!turning&&!crossing&&!s.zone){
     const lane=passage.passage!
     const lateral=passage.kind==='rock'||passage.kind==='pillar'
     if(!word||lateral&&!s.tutorial){
       const delta=lane-s.lane
       dir=delta>0?'right':delta<0?'left':undefined
       word=delta===0?'Gardez le cap':lane===0?'Revenez au centre':lane<0?'Passage à gauche':'Passage à droite'
       const eta=(passage.s-s.s)/s.speed
       if(hazard(passage.kind)&&!lateral&&eta>0&&eta<.6&&s.pose==='run'){
         const jump=passage.kind==='root'||passage.kind==='log'
         dir=jump?'up':'down'
         word=jump?'Sautez':'Glissez'
       }
     }
   }
   const neck=s.neck
   const inLoop=s.s>=s.loopStart-5&&s.s<s.loopStart+60
   // Yield to the jump signal before the channel ends at high speed.
   if((neck||inLoop)&&!turning&&!crossing&&!s.tutorial&&
     !(neck&&s.zone&&s.s>neck.s+7&&s.lane===neck.neck)){
     const lane=neck?.neck??0
     const delta=lane-s.lane
     if(!word||word==='Gardez le cap'||word==='Évitez le balancier'){
       dir=delta>0?'right':delta<0?'left':undefined
       const label=s.zone==='mine'?'Rail unique':s.zone==='rapids'||s.gliding?'Chenal':'Passage étroit'
       word=delta===0?(inLoop?'Au centre':label+' · '+(lane===0?'Centre':lane<0?'Gauche':'Droite')):label+(lane===0?' · Au centre':lane<0?' · À gauche':' · À droite')
     }
   }
   const approach=s.zone??region(s.biome(s.s+9))
   if(!word && approach){
     const ob=s.items.find(o=>o.s>s.s&&hazard(o.kind))
     const ahead=ob?(ob.s-s.s)/s.speed:10
     if(ob&&region(s.biome(ob.s))===approach){
       if((ob.kind==='gap'||ob.kind==='log')&&ahead<.62&&s.pose==='run'){
         dir='up';word=ob.kind==='gap'?'Sautez':'Sautez sur le tremplin'
       }else if(ob.kind==='branch'&&ahead<.72&&s.pose==='run'){
         dir='down';word='Baissez-vous'
       }else if((ob.kind==='rock'||ob.kind==='pillar')&&ahead<1.17){
         const hint=s.items.find(o=>o.s===ob.s&&!hazard(o.kind))
         if(hint&&Math.abs(hint.x-s.lane*RULES.lane)>.7){
           dir=hint.x>s.lane*RULES.lane?'right':'left'
           word=approach==='mine'?'Changez de rail':'Évitez le rocher'
         }
       }
     }
     if(!word&&s.items.some(o=>o.key&&!o.taken&&o.s>s.s&&o.s-s.s<9)){
       if(s.lane)dir=s.lane>0?'left':'right'
       word='Clé du trésor'
     }
   }
   if(!word&&s.zone==='mine'){
     const shard=s.items.find(o=>o.shard&&!o.taken&&o.s>s.s&&o.s-s.s<s.speed*.81)
     if(shard&&Math.abs(shard.x-s.lane*RULES.lane)>.7){
       dir=shard.x>s.lane*RULES.lane?'right':'left'
       word='Cristal'
     }
   }
   if(!dir&&!crossing&&!word){
     const x2=s.items.find(o=>o.kind==='double' && o.s>s.s+1 && o.s-s.s<s.speed*1.55)
     if(x2&&s.items.some(o=>o.s===x2.s&&o.kind==='shield')){
       word=x2.x<0?'← Score ×2   ·   Bouclier →':'← Bouclier   ·   Score ×2 →'
     }
   }
   if(!word&&!crossing){
     const phase=s.s%48,zone=s.biome(s.s)
     const next=s.biome(s.s+48-phase)
     if((zone==='ridge' && s.section<13)||(zone!=='ridge'&&next==='ridge'&&phase>41)){
       if(s.lane!==0)dir=s.lane>0?'left':'right'
       word=s.lane===0?'Corniche · Au centre':'Revenez au centre'
     }else if(zone==='ridge'&&phase<24&&(24-phase)/s.speed<.62&&s.pose==='run'){
       dir='up';word='Sautez'
     }else if((zone==='lake' && phase<36)||(next==='lake'&&phase>39)){
       const first=zone!=='lake'||phase<13
       const at=s.s-phase+(zone==='lake'?0:48)+(first?12:36)
       const prize=s.items.find(o=>o.s===at&&o.kind==='gem')
       if(prize && (first||phase>16)){
         const dx=prize.x-s.lane*RULES.lane
         if(dx!==0)dir=dx>0?'right':'left'
         word=dir?(first?(dir==='left'?'Lac · À gauche':'Lac · À droite'):'Au centre'):(first?'Glissade sur le lac':'Gardez le cap')
       }
     }
   }
   if(duel){
     word='';dir=undefined
     const o=s.strike
     if(o){
       const left=(o.s-s.s)/s.speed
       if(o.kind==='rock'&&left<telegraph){
         const target=duel.attacks.find(c=>c.s===o.s&&c.kind==='gem')!
         const dx=target.x-s.lane*RULES.lane
         if(Math.abs(o.x-s.lane*RULES.lane)<.1)dir=dx<0?'left':'right'
         word=dir?(dir==='left'?'À gauche':'À droite'):'Restez ici'
       }else if(o.kind!=='rock'&&left<telegraph&&s.pose==='run'){
         const jump=o.kind==='log'
         if(left<actionCue){dir=jump?'up':'down';word=jump?'Sautez':'Glissez'}
         else word=jump?'Préparez le saut':'Préparez la glissade'
       }
     }
   }
   if(tidal&&(refuge||passage)&&!turning){
     const safe=refuge??passage!
     const delta=safe.passage!-s.lane
     dir=delta>0?'right':delta<0?'left':undefined
     word=delta===0?(s.s<safe.s?'Gardez cette voie':'Restez en hauteur'):safe.passage===0?'Refuge au centre':delta<0?'Montez à gauche':'Montez à droite'
   }
   if(!routes.hidden){word='';dir=undefined}
   if((word+(dir??''))!==this.lastHint){
     this.lastHint=word+(dir??'')
     const e=EL('cue')
     e.hidden=!word;e.classList.toggle('turn',turning)
     e.innerHTML=dir?`<kbd>${icon(dir)}</kbd>${word}${touch&&!settings.pad&&!turning&&!crossing&&!s.zone?' <small>Balayez</small>':''}`:word
   }
 }
}
