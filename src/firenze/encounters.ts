import {ease} from './course'

// Each conversation uses one clock, shared by every participant. The
// active speaker, listener gaze and replies survive pause and replay.
type Point={x:number,s:number}
export type Conversation={
 kind:'chat'|'greeting'|'bargain'
 members:Point[]
 phase:number
 tempo:number
}
export type Part={scene:Conversation,seat:number,facing:number}
export function circle(members:Point[],kind:Conversation['kind'],roll:()=>number){
 const scene={members,kind,phase:roll()*8,tempo:.58+.32*roll()}
 const x=members.reduce((sum,p)=>sum+p.x,0)/members.length
 const s=members.reduce((sum,p)=>sum+p.s,0)/members.length
 return members.map((p,seat)=>({scene,seat,facing:Math.atan2(x-p.x,p.s-s)}))
}
export function exchange({scene,seat,facing}:Part,t:number){
 const {members,kind,phase,tempo}=scene
 const clock=phase+t*tempo,turn=Math.floor(clock),u=clock-turn
 const count=members.length,leader=turn%count
 const speaking=leader===seat
 // Blend from the last speaker to the next without snapping at ±π.
 function gaze(index:number){
   const other=members[index===seat?(index+1)%count:index],me=members[seat]
   const yaw=Math.atan2(other.x-me.x,me.s-other.s)-facing
   return Math.atan2(Math.sin(yaw),Math.cos(yaw))
 }
 const from=gaze((leader+count-1)%count)
 const look=from+(gaze(leader)-from)*ease(u,.03,.35)
 const emphasis=speaking?ease(u,0,.24)*(1-ease(u,.62,.97)):0
 const nod=!speaking&&seat===(leader+1)%count?Math.sin(Math.PI*ease(u,.48,.96)):0
 return {look,nod,emphasis,greeting:kind==='greeting'?emphasis:0,
   offer:kind==='bargain'?emphasis:0}
}

// Measure the reaction in seconds, so fast deliveries don't turn a sidestep
// into a teleport. The inner edge is cleared even if the player changes lanes.
export function yieldStep(d:number,speed:number,alert:number,i:number){
 if(!alert)return 0
 const seconds=d/speed
 return (.32+i%7*.041)*ease(seconds,.42,.63+alert*.046)
}

// Independent features avoid making every short pedestrian the same age,
// build, hair colour or gender. The bench and seller roles need a fixed reach.
export function figure(i:number,role?:string){
 const age=(Math.imul(i+31,2654435761)>>>16)%100
 const young=age<17||role==='apprentice'
 const older=!young&&age>=78
 const size=((i>>3)%11)*.016
 const scale=role==='carpenter'||role==='weaver'||role==='sorter'?1:
   role==='guard'?1.01+size*.5:young?.83+size*.62:older?.89+size*.72:.93+size
 const build=(young?.85:.91)+((i>>7)%12)*.024
 return {scale,build,older,young}
}
