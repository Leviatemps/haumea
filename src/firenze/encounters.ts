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
 // Small tempo variations keep speakers from changing on a metronome.
 const clock=phase+t*tempo+.115*Math.sin(t*1.16+phase)-.115*Math.sin(phase)
 const turn=Math.floor(clock),u=clock-turn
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
 // Vary the pause and the strength of the gesture on every turn.
 const inflection=.5+.5*Math.sin(phase*3.1+turn*4.29)
 const emphasis=speaking?ease(u,.02,.22+inflection*.15)*(1-ease(u,.52+inflection*.18,.95))*(.62+.38*inflection):0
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

// Only react to the lane actually taken. Vary the anticipation by
// person and ease the shoulders back once the runner is behind them.
export function flinch(seconds:number,lateral:number,id:number){
 const notice=.48+(id%7)*.043
 const distance=1-ease(Math.abs(lateral),.84,1.79)
 return distance*ease(seconds,notice,.10)*(1-ease(-seconds,.02,.46))*(.64+.07*(id%6))
}

// Pick age, dress and proportions independently. Children only appear with
// company, never in the crossing traffic, at the workbench or on patrol.
export function figure(i:number,role?:string,part?:Part,at=0){
 const bits=Math.imul(i+31,0x9e3779b1)>>>0
 const cut=Math.imul(i^0x8713,0x6c8e9cf5)>>>0
 const age=role==='elder'?90:(bits>>>16)%100
 const child=role==='child'||role==='walker'&&part?.scene.kind==='chat'&&part.seat>0&&age<33
 const job=role==='carpenter'||role==='weaver'||role==='sorter'
 const young=child||role==='apprentice'||(!job&&role!=='guard'&&age<18)
 const older=!young&&age>=74&&role!=='guard'
 const size=((i>>3)%11)*.016
 const scale=role==='elder'?.93+size*.54:job?1:role==='guard'?1.01+size*.5:child?.625+size*.69:
   young?.814+size*.59:older?.866+size*.87:.926+size
 const build=(young?.855:.894)+((i>>7)%12)*(young?.018:.032)
 const station=(cut>>>16)%100
 const district=at>=4500?17:at>=1500&&at<2000?-12:0
 const status=role==='monk'||role==='guard'?'uniform':
   job||role==='apprentice'||role==='porter'?station<54?'patched':'plain':
   role==='seller'?station<34?'plain':'merchant':
   station+district<29?'patched':station+district<58?'plain':station+district<80?'merchant':'silk'
 const cane=older&&role==='walker'&&!part&&(bits&16)!==0
 return {scale,build,older,young,child,status,cane,cut:cut%17,shade:(bits>>>6)%13}
}

// Both participants use the same station. Each handover happens once
// as the player passes, and stays frozen when the game is paused.
export function transaction(part:Part,station:number){
 const {members,phase}=part.scene
 const mid=(members[0].s+members[1].s)/2
 // On the wider boulevard the stalls leave the portrait frame early.
 // Finish the handoff while the counter is still in view.
 const clock=station-mid+(mid>600?16:10)+phase*.55
 const facing=Math.atan2(members[1].x-members[0].x,members[0].s-members[1].s)
 const reach=(beat:number)=>ease(clock,beat-4,beat-.55)*(1-ease(clock,beat+.55,beat+4))
 return {mid,x:(members[0].x+members[1].x)/2,facing,coin:reach(-3),goods:reach(2),
   paid:clock>=-3,sold:clock>=2,inspect:ease(clock,3,6)*(1-ease(clock,9,14))}
}

// Differentiate neighbours even when they share a profession or dye.
// Independent bits control the outline, sleeve cut and head covering.
export function wardrobe(i:number){
 let bits=Math.imul(i^0x7219,0x45d9f3b)
 bits=Math.imul(bits^(bits>>>16),0x45d9f3b)
 bits=(bits^(bits>>>16))>>>0
 return {coat:bits&7,sleeve:(bits>>>3)&7,hat:(bits>>>6)&7,
   sash:(bits>>>9)&3,tone:(bits>>>11)%13,skirt:(bits>>>16)%5,
   habit:(bits>>>19)%5,dyer:(bits>>>23)%9}
}
