import {bends,crossings} from './avenue'
import {entry,smooth} from './course'

// Wider junctions receive more direct sun. The arcade and market get
// a cooler fill from the sky, with eased transitions at the boundaries.
export function exposure(s:number){
 const roof=smooth(s,entry,entry+56)
 let plaza=0
 for(const {s:at} of crossings)plaza=Math.max(plaza,1-smooth(Math.abs(s-at),4,24))
 for(const {s:at} of bends)plaza=Math.max(plaza,.76*(1-smooth(Math.abs(s-at),3,20)))
 const arcade=smooth(s,107,148)*(1-smooth(s,285,335))+
   smooth(s,411,457)*(1-smooth(s,564,614))
 const canopy=smooth(s,2228,2257)*(1-smooth(s,2336,2355))
 const market=smooth(s,1990,2023)*(1-smooth(s,2136,2178))
 const shade=.34*canopy+.17*market+(.22+.6*arcade)*(1-plaza)*(1-roof)
 return {sun:2.56+.21*roof+.15*plaza-1.09*shade,fill:1.75+.29*shade-.07*roof,
   density:.0101+.0014*shade-.0021*roof,shade,roof}
}
