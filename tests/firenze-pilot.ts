import type {Dispatch} from '../src/firenze/course'

// The test courier sees the next obstacle and issues ordinary controls.
// Hold a side through both the pressure plate and its door. Wait to clear
// the first rank before crossing to the opening in the second.
export function steer(g:Dispatch,last:number){
 const n=g.next
 const seal=g.items.find(o=>o.kind==='seal'&&!o.done&&o.s>=g.s&&o.s-g.s<9&&(!o.branch||o.branch===g.branch))
 const aim=n&&(n.kind==='cart'||n.kind==='load'||n.kind==='parade'||n.kind==='lily'||n.kind==='portal')
 const lane=aim&&n.s-g.s<14?n.lane:seal?.lane??(n?.kind==='chimney'&&n.s-g.s<8&&n.lane===0?1:0)
 if(lane!==g.lane)g.input(lane>g.lane?'right':'left')
 if(n&&n.s!==last&&(n.s-g.s)/g.speed<.46&&n.kind!=='chimney'&&!aim){
   g.input(n.kind==='linen'||n.kind==='portcullis'||n.kind==='dyes'&&g.lane!==n.lane?'down':'up')
   return n.s
 }
 return last
}
