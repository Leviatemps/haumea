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
// Each round gives everyone a turn but changes the order. The short
// interjection is a separate gesture, so only one person holds the floor.
export function exchange({scene,seat,facing}:Part,t:number,arrival=1){
 const {members,kind,phase,tempo}=scene
 const clock=phase+t*tempo+.115*Math.sin(t*1.16+phase)-.115*Math.sin(phase)
 const turn=Math.floor(clock),u=clock-turn,count=members.length
 const participant=(beat:number)=>{
   const round=Math.floor(beat/count),slot=beat-round*count
   const reverse=count>2&&Math.sin(phase+round*2.71)<0
   return reverse&&slot!==0?count-slot:slot
 }
 const leader=participant(turn),previous=participant(turn-1),next=participant(turn+1)
 const chat=kind==='chat'
 const mood=Math.sin(phase*4.3+turn*2.19)
 const interrupted=chat&&mood>.62,quiet=chat&&mood<-.58
 const speaking=leader===seat
 const pulse=(a:number,b:number,c:number,d:number)=>ease(u,a,b)*(1-ease(u,c,d))
 const inflection=.5+.5*Math.sin(phase*3.1+turn*4.29)
 const line=pulse(.02,.18+.12*inflection,quiet?.36:interrupted?.68:.55+.16*inflection,quiet?.58:interrupted?.85:.96)
 const interject=interrupted&&seat===next?pulse(.56,.71,.86,1):0
 const laugh=chat&&!speaking&&seat===next&&mood>-.44&&mood<.11?
   pulse(.31,.53,.76,.98)*(.72+.28*Math.sin(28*u)):0
 const aside=quiet&&seat===next?pulse(.15,.43,.69,.97):0
 function gaze(index:number){
   const other=members[index===seat?(index+1)%count:index],me=members[seat]
   const yaw=Math.atan2(other.x-me.x,me.s-other.s)-facing
   return Math.atan2(Math.sin(yaw),Math.cos(yaw))
 }
 const from=gaze(previous),target=gaze(leader)
 let look=from+(target-from)*ease(u,.02,.29)
 if(interrupted)look+=(gaze(next)-look)*pulse(.59,.78,.85,1)
 const welcome=4*arrival*(1-arrival)
 if(arrival<1&&count===3&&seat!==2){
   const partner=gaze(1-seat)
   look=partner+(gaze(2)-partner)*ease(arrival,.04,.48)
   look+=(target-look)*ease(arrival,.76,1)
 }
 const ready=arrival<1&&seat===2?ease(arrival,.35,.91):1
 const emphasis=speaking?line*(.62+.38*inflection)*ready:0
 const nod=!speaking&&seat===next?Math.sin(Math.PI*ease(u,.45,.96))*(1-laugh)*ready:0
 return {look:look+aside*(seat%2?.54:-.54),nod,emphasis,interject:interject*ready,laugh:laugh*ready,
   greeting:kind==='greeting'?emphasis:seat===1?welcome:0,offer:kind==='bargain'?emphasis:0}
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
export function transaction(part:Part,station:number,speed=13){
 const {members,phase}=part.scene
 const mid=(members[0].s+members[1].s)/2
 // On the wider boulevard the stalls leave the portrait frame early.
 // Finish the handoff while the counter is still in view.
 const clock=(station-mid)*13/speed+(mid>600?16:10)+phase*.55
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
