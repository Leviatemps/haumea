// The street, platform and train share a single odometer and three logical lanes.
// Only the rendering frame narrows, so swipes still mean one lane in the aisle.
export const station=700,stationEnd=station+400,depth=9
export const boarding=station+130,leaving=boarding+144,carCenter=5.35
export const doors=[boarding,leaving]
function ease(s:number){
 const u=Math.min(1,Math.max(0,s))
 return u*u*(3-2*u)
}
export const underground=(s:number)=>ease(Math.min(s-station,stationEnd-s)/32)
export const metroY=(s:number)=>s<=station||s>=stationEnd?0:-depth*underground(s)
export const onboard=(s:number)=>ease((Math.min(s-boarding,leaving-s)+10)/20)
export const laneScale=(s:number)=>1-.53*ease((Math.min(s-boarding,leaving-s)+20)/17)
export const metroX=(s:number,x=0)=>carCenter*onboard(s)+laneScale(s)*x
export const railLabels={traveler:'Voyageurs',gate:'Portillon',cases:'Bagages',cart:'Chariot',shutter:'Grille',bag:'Valise'}
export type Rail=keyof typeof railLabels
export function stationName(s:number){
 if(s<station+56)return 'Métro · Nanjing Est'
 if(s<boarding)return 'Quai · Ligne 2'
 if(s<leaving)return 'Dans la rame · Ligne 2'
 if(s<stationEnd-65)return 'Quai · Ligne 2'
 return 'Sortie · Le Bund'
}
