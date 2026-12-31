import type {Resident} from './residents'
import {smooth} from './course'
import {serving} from './shops'

export function gesture(a:Resident,seconds:number,time:number){
 const kind=a.activity
 const seated=kind==='diner'||kind==='counter'
 const t=seconds+(seated?1.57:1.04)+.86*a.focus
 const hold=(start:number,end:number)=>smooth(t,start-.51,start)*(1-smooth(t,end,end+.47))
 const photo=kind==='photo'?hold(-.42,.51):0
 const hail=kind==='taxi'?hold(-.53,.39):0
 const adjust=kind==='hair'||kind==='glasses'?hold(-.11,.22):0
 const watch=kind==='commuter'?hold(-.11,.37):0
 const point=kind==='child'?hold(-.33,.33):0
 const kitchen=kind==='cook'?(.5+.5*Math.sin(time*(2.45+a.focus)+a.phase)):0
 const bite=seated?hold(-.27,.22):0
 const serve=kind==='waiter'?serving(seconds):undefined
 const attention=kind==='parent'?.31:kind==='child'?-.19:kind==='cook'?.21:kind==='diner'?.082:0
 return {photo,hail,adjust,watch,point,kitchen,bite,serve,
   pitch:attention+.49*watch-.15*photo-.1*point+.32*(serve?.reach??0)}
}
