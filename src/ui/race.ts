import {circle,icon} from './art'

const fmt=new Intl.NumberFormat('fr-FR')
export const num=(n:number)=>fmt.format(Math.floor(n))
export function bindStats(id:string,value:string){
 const e=document.getElementById(id)
 if(e&&e.textContent!==value)e.textContent=value
}

const heart='M12 21 3 12C-3 5 7 -1 12 6 17 -1 27 5 21 12Z'
const heartIcon=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${heart}"/><path d="${heart}"/></svg>`

// Keep shared readings in the same slots. Only show counters a run actually uses.
export function raceBar(world:'haumea'|'firenze',practice=false){
 const city=world==='firenze'
 const extra=city&&!practice?'<span class="seals" aria-label="Sceaux"><b aria-hidden="true">⚜</b><span id="seals">0</span></span>':''
 return `<div class="tally">
   <div class="score"><strong id="points">0</strong>${city?'':'<b id="factor">×1</b>'}</div>
   <div class="cash">${icon('coin')}<span id="${city?'florins':'coins'}">0</span>${extra}</div>
 </div>
 <div class="distance"><span id="meters">0</span><small>m</small>
   <div class="pace"><span id="speed">0</span> km/h<i id="pace"></i></div></div>
 <nav id="tools"><span id="${city?'health':'hearts'}" class="lives" role="img">${heartIcon.repeat(3)}</span>${circle('pause','Pause','pause')}</nav>`
}

type RaceStats={score:number;coins:number;speed:number;hearts:number} &
  ({distance:number;seals:number}|{metres:number;multiplier:number})

export function updateRace(run:RaceStats,limit:number){
 const city='seals' in run
 const {hearts,speed}=run
 const bar=document.getElementById(city?'health':'hearts')!
 if(bar.dataset.left!==String(hearts)){
   bar.dataset.left=String(hearts)
   bar.setAttribute('aria-label',String(hearts).replace('.',',')+' sur 3 cœurs')
   for(let i=0;i<3;i++)bar.children[i].setAttribute('data-fill',hearts>=i+1?'full':hearts>i?'half':'empty')
 }
 bindStats('points',num(run.score))
 if(city)bindStats('seals',num(run.seals))
 else bindStats('factor','×'+run.multiplier)
 bindStats(city?'florins':'coins',num(run.coins))
 bindStats('meters',num(city?run.distance:run.metres))
 bindStats('speed',String(Math.round(speed*3.6)))
 document.getElementById('pace')!.style.transform='scaleX('+Math.min(1,speed/limit)+')'
}
