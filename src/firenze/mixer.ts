import {storage,settings} from '../config'
import {icon} from '../ui/art'

const presets={music:32,city:90,effects:75}
const labels={music:['Musique','Thème de la course'],city:['Ambiances','Quartiers, voix, ateliers et charrettes'],effects:['Bruitages','Pas du messager, cape et tyrolienne']}
type Channel=keyof typeof presets
const keys=Object.keys(presets) as Channel[]
export function mixer(){
 const saved=storage.read<Partial<typeof presets>>('firenze_mix',{})
 // Keep prior silences and scale the original preferences on first use.
 const levels={music:Math.round(settings.music*32/56),city:Math.round(settings.sfx*90/75),effects:settings.sfx}
 for(const key of keys){
   const value=saved[key]
   levels[key]=Math.max(0,Math.min(100,Number.isFinite(value)?Math.round(value!):levels[key]))
 }
 const save=()=>storage.write('firenze_mix',levels)
 function open(ui:HTMLElement){
   const dialog=document.createElement('dialog')
   dialog.className='fi-mixer'
   dialog.setAttribute('aria-labelledby','fi-mix-title')
   dialog.innerHTML=`<form method="dialog">
     <header><span>⚜　Firenze</span><button aria-label="Fermer">${icon('close')}</button></header>
     <h2 id="fi-mix-title">Réglages audio</h2>
     ${keys.map(k=>`<label for="mix-${k}"><b>${labels[k][0]}</b><output for="mix-${k}"></output>
       <small>${labels[k][1]}</small><input type="range" min="0" max="100" step="1" id="mix-${k}" aria-label="${labels[k][0]}"></label>`).join('')}
     ${settings.muted?'<p>Son coupé · Réactive-le avec le haut-parleur.</p>':''}
     <footer><button type="button">Par défaut</button><button class="fi-play">Terminé</button></footer>
   </form>`
   const refresh=()=>{
     for(const key of keys){
       const input=dialog.querySelector<HTMLInputElement>('#mix-'+key)!
       input.value=String(levels[key])
       input.parentElement!.querySelector('output')!.textContent=levels[key]+' %'
       input.setAttribute('aria-valuetext',levels[key]+' %')
     }
   }
   for(const key of keys){
     const input=dialog.querySelector<HTMLInputElement>('#mix-'+key)!
     input.oninput=()=>{levels[key]=input.valueAsNumber;refresh();save()}
   }
   dialog.querySelector<HTMLButtonElement>('footer button')!.onclick=()=>{Object.assign(levels,presets);refresh();save()}
   refresh()
   ui.append(dialog)
   dialog.onclose=()=>{dialog.remove();ui.querySelector<HTMLButtonElement>('[data-act=mix]')?.focus()}
   dialog.showModal()
 }
 return {levels,open}
}
