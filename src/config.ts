export const quality = [
  { title: 'Basse', far: 51, density: .55, dpr: 1, shadows: 512 },
  { title: 'Moyenne', far: 65, density: .76, dpr: 1.25, shadows: 1024 },
  { title: 'Haute', far: 84, density: .91, dpr: 1.6, shadows: 2048 },
  { title: 'Ultra', far: 102, density: 1, dpr: 2, shadows: 3072 }
]
export type Mode='menu'|'running'|'pause'|'dead'
export const storage={
 read<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem('echo_'+key)||'null')??fallback}catch{return fallback}},
 write(key:string,value:unknown){try{localStorage.setItem('echo_'+key,JSON.stringify(value))}catch{/* restricted storage */}}
}
export const touch=typeof matchMedia!=='undefined'&&(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0)
const defaults={hd:false,pad:touch,haptics:touch&&typeof navigator.vibrate==='function',motion:!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,profile:touch?(navigator.hardwareConcurrency<=4?0:1):navigator.hardwareConcurrency<=2?1:2,res:100,auto:true,shadows:!touch,fx:true,blur:false,music:56,sfx:75,muted:false,sensitivity:60}
export const hdPreset={hd:true,profile:2,res:100,auto:true,shadows:false,fx:true,blur:false}
export const fluidPreset={hd:false,profile:0,res:80,auto:true,shadows:false,fx:false,blur:false}
export type Settings=typeof defaults
export const settings:Settings={...defaults,...storage.read('options',{})}
export const qa = new URLSearchParams(globalThis.location?.search).has('qa')
