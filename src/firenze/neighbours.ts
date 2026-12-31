import {center,clearCrossing,ease,split,type Item} from './course'
import {circle,figure,type Part} from './encounters'
import {random} from './paint'
import type {Resident} from './quarter'

export type Neighbour={
 arrival?:number
 meeting?:import('./meetings').Meeting
 seatIndex?:number
 act?:import('./artists').Act
 s:number,x:number,i:number,side:number,platform?:number,balcony?:number,role?:string
 dog?:boolean,principal?:'merchant'|'florentine',companion?:Part,seat?:'reading'|'resting'|'watching',game?:Play,player?:-1|1
}&Partial<Pick<Resident,'activity'|'pace'|'alert'|'space'|'part'|'fabric'|'load'|'stroll'>>

type Play={at:number,phase:number,period:number,side:number,space:number,loft:number}

// Places wide enough to stop without entering the three playable lanes.
// Courts use the side opposite the workshop. The first stretch of river
// has a broad continuous pavement before the two routes separate.
export function neighbourhood(seed:number,route:Item[]=[]){
 const r=random(Math.imul(seed^0x8bc175,0x23662ddd))
 const people:Neighbour[]=[]
 const reserved:{s:number,side:number,radius:number}[]=[]
 function add(s:number,side:number,space:number,role:string):Neighbour{
   const a:Neighbour={i:Math.floor(65536*r()),role,s,side,x:center(s)+space*side,space}
   people.push(a)
   return a
 }
 function friends(s:number,side:number,inner=3.12){
   const pace=(r()<.5?1:-1)*(.78+.36*r())
   const pair=[add(s,side,inner,'walker'),add(s+.19+.28*r(),side,inner+.89+.16*r(),'walker')]
   const parts=circle(pair.map(({x,s})=>({x,s})),'chat',r)
   pair.forEach((a,i)=>{
     a.activity='pass';a.pace=pace;a.companion=parts[i]
   })
   return pair
 }
 function bench(s:number,side:number,space:number,play=false){
   const a=add(s,side,space,'elder')
   a.seat=play?'watching':r()<.46?'reading':'resting'
   if(!play)return
   const game:Play={at:s,side,space:3.26+r()*.16,phase:r()*6,period:1.55+r()*.48,loft:.19+.22*r()}
   a.game=game
   for(const player of [-1,1] as const){
     const child=add(s+player*1.82,side,game.space,'child')
     child.game=game;child.player=player
   }
 }
 const quay=friends(222,1,4.04+r()*.62)
 quay[0].principal='merchant'
 quay[1].principal='florentine'
 if(r()<.59)bench(374,-1,4.92,true)
 else bench(374,1,4.49)
 friends(r()<.5?629:607,1)
 if(r()<.65)friends(808,-1)
 if(r()<.6)bench(825,-1,4.36)
 // Different locations and sides from one delivery to the next.
 // Protect the entire play area, including both ends of a pass.
 function place(choices:number[],kind:'game'|'bench'|'friends'){
   const start=Math.floor(r()*choices.length)
   const side=r()<.5?-1:1
   const clear=choices.map((_,j)=>choices[(start+j)%choices.length]).find(s=>
     !split(s-8)&&!split(s+8)&&clearCrossing(s,10)&&
     !route.some(o=>o.kind!=='florin'&&o.kind!=='seal'&&Math.abs(o.s-s)<6))
   if(clear===undefined)return
   reserved.push({s:clear,side,radius:kind==='bench'?3.6:6.2})
   if(kind==='friends')friends(clear,side)
   else bench(clear,side,4.44,kind==='game')
 }
 place([2065,2075,2083],'friends')
 place([2115,2125,2135,2145],'game')
 place([2305,2327,2353,2397],'bench')
 place([4520,4560,4587],'friends')
 place([4640,4650,4660,4670,4680,4690],r()<.78?'game':'bench')
 place([4730,4740,4784,4806],'bench')
 place([4852,4862,4876,4888],'friends')
 if(r()<.66)place([4954,4960,4980],'friends')
 // Pick an occasional companion on the wider, reserved pavements only.
 const pets=random(Math.imul(seed^0x165571,0x5228ed3))
 let last=-200
 for(const a of people){
   if(a.companion?.seat!==0||a.s-last<185)continue
   if(pets()<.37){a.dog=true;last=a.s}
 }
 return {people,reserved}
}

// A group stays intact even if only one member would occupy the bench.
export function makeRoom(residents:Resident[],reserved:ReturnType<typeof neighbourhood>['reserved']){
 const blocked=new Set<Part['scene']>()
 return residents.filter(a=>{
   if(a.s<1000)return true
   const conflict=reserved.some(v=>(v.side===a.side||a.activity==='cross')&&Math.abs(v.s-a.s)<v.radius)
   if(conflict&&a.part)blocked.add(a.part.scene)
   return !conflict
 }).filter(a=>!a.part||!blocked.has(a.part.scene))
}

// One analytic clock for the two children and the ball. A short kick,
// two diminishing bounces, a rolling finish and a pause to trap the ball.
export function passBall(game:Play,time:number){
 const clock=(time+game.phase)/game.period
 const n=Math.floor(clock),u=clock-n,from=n%2===0?-1:1
 const angle=game.phase+2.37*n
 const power=.5+.5*Math.sin(angle)
 const progress=Math.min(1,u/(.87-.13*power))
 const roll=progress*(1.46-.46*progress)
 const bounce=(a:number,b:number)=>{
   const f=Math.min(1,Math.max(0,(u-a)/(b-a)))
   return 4*f*(1-f)
 }
 const height=game.loft*(.48+.52*power)*(bounce(0,.34)+.29*bounce(.34,.53)+.067*bounce(.53,.626))
 const along=from*1.43*(1-2*roll)
 // A skewed pass sends the receiver a step out onto the pavement.
 // The next pass begins at precisely the same lateral contact.
 const start=.38*(.5+.5*Math.cos(angle))
 const end=.38*(.5+.5*Math.cos(angle+2.37))
 return {along,height,from,u,start,end,across:start+(end-start)*roll,spin:along/.127}
}
export function chaseBall(game:Play,player:number,t:number){
 const {u,from,start,end}=passBall(game,t)
 const returning=from===player
 const v=returning?u:1-u
 const target=returning?start:end
 const run=ease(v,.07,.84-.23*target)
 const progress=(.82+.21*Math.sin(game.phase))*run
 const kick=returning?(1-ease(u,.012,.16)):ease(u,.83,.992)
 const windup=returning?0:ease(u,.68,.78)*(1-ease(u,.79,.944))
 return {at:game.at+player*(1.71+progress),across:target*(1-run),distance:-progress,
   amount:Math.sin(Math.PI*ease(v,.055,.94)),kick,windup}
}

// One draw of the random stream per person at population time. The
// wardrobe and walk use separate streams, including for uniformed workers.
export function character(a:Neighbour){
 const person=figure(a.i,a.role,a.part,a.s)
 if(a.arrival)Object.assign(person,{child:false,young:false,cane:false,scale:.91+(a.i%12)*.013})
 if(a.meeting){
   const elder=a.meeting.kind==='chess'&&a.seatIndex===1
   Object.assign(person,{scale:.961+(a.i%8)*.009,build:.943+(a.i%11)*.012,child:false,
     young:!elder&&a.i%4===0,older:elder||a.i%9===1,cane:false})
 }
 if(a.principal){
   const lady=a.principal==='florentine'
   Object.assign(person,{older:false,young:false,child:false,cane:false,
     status:lady?'silk':'merchant',build:lady?.988:1.074,scale:lady?.961:1.047})
 }
 if(a.act&&a.act.craft!=='audience'){
   Object.assign(person,{scale:.98+(a.i%8)*.008,build:.94+(a.i%11)*.013,child:false,young:false,older:false,
     status:a.act.craft==='painter'?'plain':a.act.craft==='flag'?'silk':'merchant'})
 }
 const r=random(Math.imul(a.i+177,0x56372b1d))
 const {older,young,child,build}=person
 const heavy=build>1.13
 const busy=a.role==='porter'||a.role==='guard'||a.role==='monk'
 const temper=r()
 const mood=temper<.27?'quiet':temper<.53?'curious':temper<.8?'startled':'impatient'
 const habit=r()
 const action=!a.companion&&!busy&&a.activity==='pass'&&!person.cane?
    habit<.125?'turn':habit<.27?'stop':habit<.48?'hesitate':'go':'go'
 const timing=.74+r()*.69
 const duration=action==='turn'?.84+r()*.32:.41+r()*.54
 const manner=r()
 const habitName=manner<.24?'fold':manner<.44?'temple':manner<.62?'collar':manner<.84?'cuff':'chin'
 const stride=(.94+.14*r())*(a.stroll?.96:busy?1.09:1.16)*(older?.87:child?.92:young?1.04:1)
 return {person,mood,action,timing,duration,habitName,
   stride,heel:(.73+r()*.3)*(older?.71:heavy?.89:young?1.09:1),toe:.028+r()*.143,
   width:(.073+.023*r())*(heavy?1.09:1),pelvis:.019+.022*r(),rise:.013+.014*r(),
   arm:(.7+.35*r())*(older?.71:child?1.17:heavy?.84:1),lag:.035+.31*r(),
   asymmetry:r()*.24-.12,posture:r()*.053-.018,sway:.6+.58*r(),
   phase:r(),breath:1.15+.81*r(),pause:4.7+4.4*r(),durationGesture:1.06+r()*.8,
   handed:r()>.16?1:-1,expression:.48+.52*r(),bias:r()-.5,
   fatigue:Math.min(1,(older?.31:0)+(a.role==='porter'?.28:0)+r()**3*.62),
   imbalance:(r()-.5)*(older?.2:.095),drag:.38+.57*r()}
}
export type Character=ReturnType<typeof character>

// Integral of a ramp, with a continuous first derivative at both ends.
// The distance and cadence are functions of the same approach clock.
function ramp(x:number,w:number){
 if(x<=-w)return 0
 if(x>=w)return x
 return (x+w)**2/(4*w)
}
// Reserve at most 2.6 walking seconds on each side of a station.
// In the foreground use actual elapsed seconds, including the moment
// of hesitation. Ease into the walk further away, at an individual time.
export function walkingClock(seconds:number,phase:number){
 const span=1.36+.5*phase
 const tail=2.6-span
 const far=Math.max(0,Math.abs(seconds)-span)
 const f=Math.tanh(far/tail)
 return {time:seconds-Math.sign(seconds)*(far-tail*f),speed:1-f*f}
}

// Plan a crossing in seconds. A faster courier no longer makes a pedestrian
// sprint across the square. Leave time to settle on the opposite pavement.
export function crossing(p:Character,seconds:number){
 const start=5.34+p.phase*.99+(p.person.older?.42:0)
 const end=.85+.36*p.expression
 const duration=start-end
 const u=start-seconds
 const w=.43
 const fraction=(ramp(u-w,w)-ramp(u-duration+w,w))/(duration-2*w)
 const rate=Math.max(0,Math.min(1,u/(2*w),(duration-u)/(2*w)))
 return {fraction:Math.max(0,Math.min(1,fraction)),rate,turn:ease(end-seconds,-.28,.65)}
}
export function progress(p:Character,seconds:number){
 const {timing,duration,action}=p
 const u=-seconds+timing
 const late=u-duration*.5,early=u+duration*.5
 const slow=action==='go'?0:action==='hesitate'?.68:1
 const pivot=action==='turn'
 const release=pivot?-1:slow
 const travelled=(1-slow)*u-slow*ramp(-early,.19)+release*ramp(late,.19)
 const blend=(v:number)=>Math.max(0,Math.min(1,.5+v/.38))
 const speed=1-slow+slow*blend(-early)+Math.abs(release)*blend(late)
 const rotate=pivot?ease(u,-duration*.46,duration*.46):0
 const pause=1-speed
 // After a U-turn the direction reverses but the foot cycle continues
 // forward. Integrate the absolute speed, even on the first frame back.
 const origin=timing-slow*duration*.5
 const distance=travelled+(pivot?2*ramp(late,.19):0)-origin
 return {travelled:travelled-(pivot?-origin:origin),distance,speed,rotate,pause}
}

export function personalGesture(p:Character,time:number){
 const clock=(time+p.phase*p.pause)%p.pause
 const f=clock/p.durationGesture
 const a=p.habitName==='fold'?1.5:1
 const weight=ease(f,0,.33)*(1-ease(f,a*.69,a))
 return {weight,rub:weight*Math.sin(f*21),habit:p.habitName}
}
