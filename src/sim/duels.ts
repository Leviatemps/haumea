import {Course,RULES,type Item,type Turn,type Biome} from './course'
export const titles=['Serpent ancestral','Golem de pierre','Dragon volcanique','Léviathan']
export const codes=['serpent','golem','dragon','leviathan']
export const length=432
export const duelSpeed=(boss:number)=>12+boss*.5
export const telegraph=2.35
export const actionCue=.9
export const dodgeDuration=1.18
export interface Arena {start:number;end:number;boss:number;source:number;attacks:Item[]}
export class Duels{
  arenas:Arena[]=[]
  items:Item[]=[]
  turns:Turn[]=[]
  private copies=new Map<number,Item>()
  private bends=new Map<number,Turn>()
  constructor(private route:Course,private seed:number){}
  arena(s:number){return this.arenas.find(a=>s>=a.start&&s<a.end)}
  local(s:number){
    for(let i=this.arenas.length-1;i>=0;i--){
      const a=this.arenas[i]
      if(s>=a.end)return s-(i+1)*length
      if(s>=a.start)return a.source
    }
    return s
  }
  private physical(s:number){
    let d=s
    for(const a of this.arenas)if(s>=a.source)d+=length
    return d
  }
  plan(n:number){
    while(this.arenas.length<n){
      const i=this.arenas.length
      let start=i===0?1056:Math.ceil((i+1)*1000/48)*48
      // Never interrupt a vehicle, a key hall or a paired ascent/descent.
      while(['mine','crystal','rapids','torrent','volcano','eruption','stairs','ridge'].includes(this.route.biome(start-i*length-1)))start+=48
      const boss=i%4,attacks:Item[]=[]
      let id=-1000*(i+1)
      const add=(kind:Item['kind'],s:number,lane:number,y=0)=>attacks.push({id:id--,kind,s,x:lane*RULES.lane,y,taken:false})
      const sign=(this.seed^i)&1?1:-1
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
      this.arenas.push({start,end:start+length,boss,source:start-i*length,attacks})
    }
  }
  extend(s:number){
    this.plan(Math.floor((s+600)/1000)+1)
    this.route.extend(this.local(s))
    const lo=s-48,hi=s+216
    for(const [id,o] of this.copies)if(o.s<lo)this.copies.delete(id)
    for(const [id,o] of this.bends)if(o.s<lo)this.bends.delete(id)
    for(const o of this.route.items){
      const at=this.physical(o.s)
      if(at>=lo&&at<=hi&&!this.copies.has(o.id))this.copies.set(o.id,{...o,s:at})
    }
    for(const t of this.route.turns){
      const at=this.physical(t.s)
      if(at>=lo&&at<=hi&&!this.bends.has(t.s))this.bends.set(t.s,{...t,s:at})
    }
    this.items=Array.from(this.copies.values())
    for(const a of this.arenas){
      if(a.end<lo){a.attacks.length=0;continue}
      if(a.start<=hi)for(const o of a.attacks)if(o.s>=lo&&o.s<=hi)this.items.push(o)
    }
    this.items.sort((a,b)=>a.s-b.s)
    this.turns=Array.from(this.bends.values())
  }
  biome(s:number):Biome{
    const a=this.arena(s)
    if(a)return a.boss===3?'falls':a.boss===1?'cliff':'jungle'
    return this.route.biome(this.local(s))
  }
}
