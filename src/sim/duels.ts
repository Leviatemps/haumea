import {Course,RULES,type Item,type Turn,type Biome} from './course'
export const titles=['Serpent ancestral','Golem de pierre','Dragon volcanique','Léviathan']
export const codes=['serpent','golem','dragon','leviathan']
const arenas:Biome[]=['grove','quarry','caldera','reef']
export const length=432
export const duelSpeed=(boss:number)=>12+boss*.5
export const telegraph=2.35
export const actionCue=.9
export const dodgeDuration=1.18
export interface Arena {start:number;end:number;boss:number;source:number;attacks:Item[]}
// Only an explicit training choice creates an arena. Its entry distance and
// the stretch after it stay compatible with the existing practice records.
export class PracticeDuel{
  readonly encounter:Arena
  items:Item[]=[]
  turns:Turn[]=[]
  private copies=new Map<number,Item>()
  private bends=new Map<number,Turn>()
  constructor(private route:Course,seed:number,boss:number){
    const source=route.duelBoundary((boss+1)*1000-boss*length)
    const start=source+boss*length
    const attacks:Item[]=[]
    let id=-1
    const add=(kind:Item['kind'],s:number,lane:number,y=0)=>attacks.push({id:id--,kind,s,x:lane*RULES.lane,y,taken:false})
    const sign=(seed^boss)&1?1:-1
    let safe=0
    for(let j=0;j<10;j++){
      const s=start+54+38*j

      const move=['LLJLD','LJLJL','JLDJL','LJLJJ'][boss][j%5]
      if(move==='L'){
        // Only the last suggested lane is threatened. One swipe always suffices.
        add('rock',s,safe)
        safe=safe===0?sign*((j+boss)%3===0?-1:1):0
      }else add(move==='J'?'log':'branch',s,0)
      for(let k=-3;k<=2;k++)add(k===0?'gem':'coin',s+k*3,safe,move==='J'? .88+Math.max(0,1.66-.36*k*k):move==='D'?.44:.88)
    }
    this.encounter={start,end:start+length,boss,source,attacks}
  }
  arena(s:number){
    const a=this.encounter
    return s>=a.start&&s<a.end?a:undefined
  }
  local(s:number){
    const {source,start,end}=this.encounter
    if(s<start)return source+(s-start)
    return source+Math.max(0,s-end)
  }
  private physical(s:number){
    const {source,start,end}=this.encounter
    return (s<source?start:end)+(s-source)
  }
  extend(s:number){
    this.route.extend(this.local(s))
    const lo=s-RULES.trail,turnLo=s-RULES.turnTrail,hi=s+RULES.horizon
    for(const [id,o] of this.copies)if(o.s<lo)this.copies.delete(id)
    for(const [id,o] of this.bends)if(o.s<turnLo)this.bends.delete(id)
    for(const o of this.route.items){
      const at=this.physical(o.s)
      if(at>=lo&&at<=hi&&!this.copies.has(o.id))this.copies.set(o.id,{...o,s:at})
    }
    for(const t of this.route.turns){
      const at=this.physical(t.s)
      if(at>=turnLo&&at<=hi&&!this.bends.has(t.s))this.bends.set(t.s,{...t,s:at})
    }
    this.items=Array.from(this.copies.values())
    const a=this.encounter
    if(a.end<lo)a.attacks.length=0
    else for(const o of a.attacks)if(o.s>=lo&&o.s<=hi)this.items.push(o)
    this.items.sort((a,b)=>a.s-b.s)
    this.turns=Array.from(this.bends.values())
  }
  biome(s:number):Biome{
    const a=this.arena(s)
    if(a)return arenas[a.boss]
    return this.route.biome(this.local(s))
  }
}
