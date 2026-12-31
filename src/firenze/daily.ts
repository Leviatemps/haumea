import {ease} from './course'
import {random} from './paint'

// Separate streams for street scenes. No random calls in the render loop
// and no changes to route, wildlife, costume or portrait generation.
export function household(id:number,seed:number){
 const r=random(Math.imul(id^seed,0x529a4d39))
 const draw=r()
 return {activity:draw<.27?'shutters':draw<.52?'linen':draw<.82?'watch':'rest',
   wait:1.75+r()*.67,span:.83+r()*.51,first:r()<.5?1:-1,
   phase:r()*6.28,period:3.3+r()*2.9,amplitude:.66+r()*.34}
}
export type Household=ReturnType<typeof household>
export function shutter(h:Household,seconds:number,k:number){
 const lead=k===h.first?0:.19
 const u=(h.wait-seconds-lead)/h.span
 return {angle:.17+2.55*ease(u,0,1),reach:1-ease(u,.49,.95)}
}

// A snap travels from the two hands to the loose hem. The second, smaller
// flick dies away before the fabric hangs still again.
export function snap(h:Household,t:number){
 const f=(t+h.phase)/h.period
 const elapsed=(f-Math.floor(f))*h.period
 const stroke=(u:number)=>ease(u,0,.26)*(1-ease(u,.27,.68))
 return h.amplitude*(stroke(elapsed)+.56*stroke(elapsed-.76))
}

export function workShift(i:number,t:number){
 const period=4.4+i%13*.23
 const u=(t+i*.731)%period
 const active=1-ease(u,period*.59,period*.74)+ease(u,period*.9,period)
 const beats=Math.round(period/(.66+i%7*.042))
 const beat=u/period*beats
 const cycle=Math.floor((t+i*.731)/period)*beats+beat
 const turn=beat-Math.floor(beat)
 const strike=ease(turn,.08,.68)*(1-ease(turn,.69,.97))
 const place=ease(u,.12,period*.31)
 const lift=Math.sin(place*Math.PI)
 const inspect=ease(u,period*.33,period*.48)*(1-ease(u,period*.56,period*.72))
 return {hammer:active*strike,cycle,active,inspect,place,lift,returning:ease(u,period*.74,period*.98)}
}

// A look over a shoulder starts at the eyes and finishes at the waist.
// The angle is signed by pavement side, so it cannot flip at the ±π seam.
export function overShoulder(seconds:number,i:number){
 const start=.72+i%9*.083
 return ease(seconds,start,start-.5)*(1-ease(seconds,.15,-.43))
}

// A companion stays on its owner's pavement. While the walker keeps
// moving, the dog lingers to sniff, then closes the extra gap at a trot.
export function followDog(seconds:number,pace:number,i:number){
 const u=seconds-.08*(i%7)
 const sniff=ease(u,1.58,.89)*(1-ease(u,.79,-.08))
 const delta=(v:number)=>v<=0||v>=1?0:6*v*(1-v)
 const rate=delta((1.58-u)/.69)/.69-delta((.79-u)/.87)/.87
 return {lag:1.04+.08*(i%4)+.29*sniff,pace:Math.abs(pace)-.29*rate,sniff}
}
