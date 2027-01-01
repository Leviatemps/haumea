// Neighbours draw from the same seasonal wardrobe, with a different mix
// near offices, shops and the old lanes. Colours are paired by fabric.
const palettes=[
 [0x27323c,0x283b53,0x6a6863,0x424e5b,0x4c3538,0x313530,0x535363], // tailored jacket
 [0x943834,0x244864,0x345752,0x8e816e,0x292d3b,0x737552,0xa47846,0xbbbdcb,0x785973,0xced0c1], // hooded sweatshirt
 [0x967555,0x384843,0xb7a58c,0x614d43,0x27313e,0x735143,0xaaaa9f], // belted coat
 [0x35575c,0x943d52,0xc79559,0x414970,0x617254,0x42343e,0x3e775e], // patterned dress
 [0xe8e4d7,0x7d99af,0xe3c4ba,0xbacccc,0xbfb5aa,0x9ca99e,0xb99784], // button shirt
 [0x274769,0x944f41,0x416462,0x454451,0x373f55,0x506671,0x44333b], // Breton stripe
 [0xd37632,0x24649b,0x186c65,0x394252,0x773153,0x595b78,0xb5b7ad], // training jacket
 [0x89554c,0x3e5164,0x6c6451,0x563243,0x535f46,0x867261,0x563f4b], // checked overshirt
 [0x233141,0x457397,0x477370,0x93534c,0x453636,0x494647,0xb3854f], // quilted vest
 [0xe4ddca,0x7d9eae,0x75988c,0x925970,0xc6a271,0x9babc7,0x829773,0xd4c0ac,0x273b4d,0xc0aac1], // light knit
]
const trousers=[0x232e39,0x43413d,0x253d55,0x344452,0x606465,0x514b47,0x7d725b,0xac9f87]
const bags=[0xac6142,0x38524a,0x303443,0xdbbc8f]
const shoes=[0x352923,0xdedbcf,0x353942,0x887968]
const business=[0,0,4,0,4,8,7,9,2,1,6,5]
const casual=[1,2,5,6,7,8,9,1,4,5,0,6]
const evening=[0,4,2,7,9,1,0,8,4,5,0,6]
const transit=[6,1,7,0,4,8,2,9,5,0,9,1,7,4]
const classic=[2,2,4,8,9,7,0,5,4,9]
export function wardrobe(r:()=>number,s:number,female:boolean,older:boolean,previous=-1){
 const pick=(list:number[])=>list[Math.floor(r()*list.length)]
 const pool=older?classic:s>=3160?evening:s>700?transit:s>320?business:casual
 let cut=female&&r()<(s>=3160?.39:.21)?3:pick(pool)
 if(cut===previous)cut=pick(pool.filter(n=>n!==previous))
 const top=pick(palettes[cut])
 const base=cut===3?top:cut===0&&r()<.65?top:pick(trousers)
 const casualShoes=cut===1||cut===6
 const width=(female?.85:.93)+r()*.235
 return {cut,top,base,width,bag:pick(bags),shoes:casualShoes?0xf0eee4:pick(shoes),
   skirt:female&&(cut===3||cut===9&&r()<.42||cut===4&&r()<.25),shorts:cut===6&&r()<.56,
   stride:.92+.16*r(),swing:.72+r()*.54,hat:!older&&casualShoes&&r()<.35}
}
