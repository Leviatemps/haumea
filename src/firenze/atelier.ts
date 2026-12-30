import * as T from 'three'

// Sections are specified in metres, from hem to neck. The front is +Z.
// A small pattern in the vertex colours keeps the folds readable in shade.
type Ring=[height:number,halfWidth:number,halfDepth:number,centreZ?:number,fold?:number,tone?:number]
function sections(rows:Ring[],n:number,pleats=0,face=false){
 const vertices:number[]=[],colors:number[]=[],triangles:number[]=[]
 for(const [j,[y,w,d,z=0,fold=0,tone=1]] of rows.entries()){
   for(let i=0;i<n;i++){
     const a=i*Math.PI*2/n
     const ridge=Math.cos(a*pleats+.32*Math.sin(3*a+y*4))
     const r=1+fold*ridge
     const x=w*r*Math.sin(a)
     let depth=z+d*r*Math.cos(a)
     let value=tone*(1+fold*ridge*2.7)
     let green=1,blue=1
     if(face&&Math.cos(a)>0){
       // Eye sockets, cheekbones, brow ridge, nose bridge and chin.
       const u=Math.abs(x)
       const spot=(cx:number,cy:number,sx:number,sy:number)=>
         Math.exp(-(((u-cx)/sx)**2+((y-cy)/sy)**2))
       const cheek=spot(.057,-.024,.029,.024),socket=spot(.042,.008,.024,.015)
       const nose=spot(0,-.015,.014,.034)
       depth+=.009*cheek-.009*socket+.023*nose+.015*spot(0,-.029,.016,.012)
         +.008*spot(.038,.03,.037,.012)+.005*spot(0,-.091,.022,.018)
       value*=1-.27*socket-.13*spot(0,-.046,.026,.008)
       green-=.20*cheek+.1*nose;blue-=.13*cheek+.08*nose
     }
     vertices.push(x,y,depth)
     colors.push(value,value*green,value*blue)
     if(j){
       const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n
       triangles.push(p,q,p+n,q,q+n,p+n)
     }
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(triangles);geo.computeVertexNormals()
 return geo
}

export function visage(){
 return sections([
   [-.122,.008,.015,.065,0,.62],[-.115,.037,.041,.045,0,.78],
   [-.1,.059,.063,.029],[-.085,.076,.079,.014],[-.067,.084,.093,.004],
   [-.056,.088,.096,.002],[-.045,.092,.098],[-.036,.094,.1],
   [-.026,.097,.102],[-.015,.099,.103],[-.005,.099,.103],
   [.008,.1,.104],[.021,.101,.105],[.032,.101,.106],[.045,.1,.106],
   [.067,.098,.104,-.001],[.09,.092,.098,-.004,0,.85],
   [.112,.075,.081,-.009],[.131,.044,.055,-.01],[.139,0,0]
 ],40,0,true)
}
export function doublet(){
 return sections([
   [.823,0,0],[.823,.247,.206,0,.038,.61],[.843,.243,.201,0,.034],
   [.886,.224,.167,0,.034],[.92,.201,.147,0,.028],[.966,.158,.113,0,.028,.68],
   [1.01,.153,.12,0,.022],[1.046,.163,.125,0,.016,.83],
   [1.092,.166,.133,0,.031],[1.124,.169,.134,0,.025,.89],
   [1.186,.185,.139,.005,.021],[1.252,.201,.147,.009,.012],
   [1.303,.214,.15,.011,.008],[1.368,.215,.14,0,.009],
   [1.397,.208,.129,0,.012],[1.424,.188,.115,0,.015,.88],
   [1.45,.099,.086,0,0,.65],[1.45,0,0]
 ],36,10)
}
export function gown(){
 return sections([
   [.066,.317,.3,-.03,.064,.64],[.084,.326,.311,-.03,.065],
   [.12,.322,.305,-.03,.068],[.35,.279,.267,-.026,.076],
   [.69,.221,.196,-.007,.065],[.83,.183,.148,0,.038],
   [.925,.121,.092,0,.025,.66],[.973,.095,.074,0,.015]
 ],36,12)
}
// Full cap sewn into the shoulder, then folds collecting at the elbow.
// Endpoints of the limb are ±.909 in this local space.
export function fittedSleeve(upper:boolean){
 const rows:Ring[]=upper?[
   [-1.26,0,0],[-1.11,.54,.56,0,.044,.63],[-.91,.773,.777,0,.05,.79],
   [-.77,.834,.871,.032,.057],[-.672,.751,.799,0,.062,.77],
   [-.525,.912,.893,.018,.061],[-.32,.865,.909,0,.046,.91],
   [.062,.942,.941,-.012,.041],[.61,1.012,.99,-.036,.05],
   [.827,1.033,1.049,0,.041],[1.07,.945,.93,0,.036],
   [1.269,.686,.682,0,.032],[1.38,.338,.343],[1.42,0,0]
 ]:[
   [-.934,0,0],[-.92,.609,.67,0,.03,.69],[-.791,.66,.72],
   [-.714,.721,.775,0,.087,.83],[-.596,.814,.828,0,.075],
   [-.471,.75,.812,0,.054,.78],[-.13,.91,.93,0,.068],
   [.4,1.025,1.061,0,.04],[.61,.95,.965,0,.056,.78],
   [.78,1.02,1.074,.042,.062],[.925,.94,1.013,0,.04,.89],
   [1.139,.64,.65,0,.061,.71],[1.236,0,0]
 ]
 return sections(rows,20,6)
}
// End the bare forearm inside the actual wrist (~6 cm short of the
// palm centre), leaving the thumb and metacarpals clear of the sleeve.
export function forearm(){
 return sections([[-.72,0,0,0,0,.49],[-.65,.43,.59,0,0,.76],
   [-.52,.514,.671,0,.007,.87],[-.42,.51,.685,0,0,.93],
   [-.06,.665,.733,0,0,.96],[.355,.898,.923,.021,.014],
   [.559,.941,.98,.014,.008,.94],[.784,.86,.956,.014,.01,.71],
   [1,.75,.781,0,.01,.58],[1.135,0,0]],20,5)
}
export function throat(){
 return sections([[1.397,.092,.084,-.009,0,.53],[1.455,.073,.07,0,0,.67],
   [1.476,.063,.06,.002,0,.73],[1.505,.057,.055,.003,0,.54],
   [1.54,.06,.059,.002,0,.49],[1.592,.045,.045,0,0,.47]],22)
}
export function waistband(){
 return sections([[-1,.91,.915,0,.006,.56],[-.945,1.01,1,0,.017,.74],
   [-.84,1,1,0,.021,1.14],[-.79,.991,.996,0,.018,.8],
   [-.36,.98,.982,0,.029],[.43,.963,.964,0,.014],
   [.826,.97,.966,0,.012,.82],[.924,.99,.983,0,.014,1.16],
   [1,.93,.938,0,.012,.74]],32,7)
}
export function collar(){
 return sections([[1.415,.146,.114,.004,.02,.4],
   [1.433,.154,.132,.007,.023,.8],[1.44,.151,.13,.006,.015,1.06],
   [1.454,.12,.099,.003,.022],[1.476,.086,.084,0,.031],
   [1.481,.079,.077,0,.021,1.24],[1.471,.05,.046,0,0,.38]],32,14)
}
export function sleeve(){
 return sections([
   [-1,0,0],[-.95,.72,.72,0,.02,.72],[-.64,.86,.86,0,.04],
   [.13,1,1,0,.054],[.68,.94,.94,0,.04],[.94,.73,.73,0,.03,.84],[1,0,0]
 ],12,5)
}
export function bonnet(){
 return sections([
   [0,.101,.113,0,.01,.58],[.019,.113,.124],[.025,.112,.12,0,.014,.7],
   [.034,.135,.141,0,.025],[.06,.144,.143,-.01,.028],
   [.085,.119,.122,-.02,.022],[.093,.052,.066,-.03,.023,.82],[.088,0,0]
 ],24,8)
}

// A woven border follows the skirt corrugations. The apron is a shallow
// curved panel in front of the skirt with its own gathering at the waist.
export function border(){
 return sections([[.096,.33,.316,-.03,.066,.8],[.109,.33,.316,-.03,.066],
   [.126,.328,.315,-.03,.068,.73]],36,12)
}
export function apron(){
 const g=new T.PlaneGeometry(1,1,16,6)
 const v=g.attributes.position
 for(let i=0;i<v.count;i++){
   const h=v.getY(i)+.5,u=v.getX(i)*2
   const x=u*(.185-.056*h)
   v.setXYZ(i,x,.245+.73*h+.013*u*u,.309-.16*h-.049*u*u+.007*Math.cos(u*11)+.052*Math.exp(-(((h-.833)/.13)**2)))
 }
 g.computeVertexNormals()
 return g
}

// A small seamless woven repeat, shared by every panel of the same cloth.
// Each texel stores reflectance, so dark wool and coloured silk take the
// light from the street rather than baking a particular dye into the map.
export function weave(silk:boolean){
 const n=96,texels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=2*Math.PI*x/n,v=2*Math.PI*y/n
   const warp=((x+2*y)%3===0?-.1:.02)+.047*Math.sin(37*u)*Math.cos(29*v)
   const leaf=Math.abs(Math.cos(u)*Math.cos(v))+.28*Math.sin(2*u)*Math.sin(2*v)
   const medallion=leaf>.64||Math.abs(leaf-.42)<.043
   const grain=.075*Math.cos(17*v+Math.sin(6*u))+.05*Math.sin(23*u+Math.sin(7*v))
   const a=silk?(medallion?.99:.61)+warp*.51:.81+grain+warp
   const value=Math.min(255,255*a)
   texels.set([value,value,value,255],4*(x+y*n))
 }
 const texture=new T.DataTexture(texels,n,n)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipMapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}

// An open mantle cut from the shoulders, a short coarse work tunic,
// a quilted long overgown, and a travelling hood with a trailing point.
export function garment(kind:'mantle'|'smock'|'overgown'|'hood'){
 const mantle=kind==='mantle',hood=kind==='hood'
 const rows:Ring[]=mantle?[
   [.34,.348,.306,-.056,.058,.61],[.37,.35,.31,-.056,.065,1.14],
   [.405,.346,.305,-.056,.063,.76],[.65,.31,.277,-.046,.058],
   [.96,.272,.219,-.046,.054],[1.26,.258,.21,-.019,.04],
   [1.382,.306,.173,-.012,.025],[1.456,.216,.147,0,.022],
   [1.49,.114,.106,0,.022,.7]
 ]:hood?[
   [1.263,.24,.191,-.012,.03,.69],[1.313,.291,.194,-.014,.055],
   [1.389,.302,.178,-.02,.04],[1.446,.214,.158,-.017,.026],
   [1.507,.131,.163,-.045,.056,.61],[1.57,.14,.153,-.026,.03],
   [1.692,.137,.157,-.025,.012],[1.751,.109,.13,-.014,.042],
   [1.787,.02,.025,-.016,.03,.86]
 ]:kind==='smock'?[
   [.655,.262,.245,0,.057,.52],[.706,.253,.226,0,.063,.82],
   [.821,.233,.206,0,.062],[.951,.195,.16,0,.032,.72],
   [.993,.16,.128,0,.019],[1.048,.18,.146,0,.025,.79],
   [1.19,.201,.154,0,.043],[1.359,.227,.157,0,.027],
   [1.426,.209,.132,0,.017],[1.455,.075,.089,0,.01,.65]
 ]:[
   [.459,.297,.271,0,.059,.61],[.477,.301,.274,0,.046,1.16],
   [.521,.29,.26,0,.053,.85],[.73,.26,.23,0,.057],
   [.914,.211,.183,0,.044],[.993,.16,.128,0,.021,.64],
   [1.059,.177,.14,0,.025],[1.221,.199,.151,.007,.021],
   [1.37,.218,.14,.006,.02],[1.437,.202,.125,0,.018],[1.457,.093,.092]
 ]
 const v:number[]=[],uv:number[]=[],color:number[]=[],indices:number[]=[]
 const count=32
 for(const [j,[height,width,depth,centre=0,fold=0,value=1]] of rows.entries()){
   const slit=mantle?1.38-.81*height:hood?(j<4?.36:.84):0
   for(let i=0;i<=count;i++){
     const a=slit+i/count*2*(Math.PI-slit)
     const pleat=Math.sin(11*a+.44*Math.cos(4*a+height*4))
     const r=1+fold*pleat
     const tail=hood&&j===0?.162:mantle?.122:kind==='smock'?.036:.015
     const hem=tail*(1+Math.cos(a))*.5*Math.max(0,1-j*.25)
     v.push(width*r*Math.sin(a),height+hem,centre+depth*r*Math.cos(a))
     uv.push(i/count*6,height*4.5)
     const b=value*(1+fold*pleat*3.4)
     color.push(b,b,b)
     if(j&&i){
       const end=j*(count+1)+i,start=end-count-1
       indices.push(start-1,start,end-1,start,end,end-1)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}

// Feathered contact shade. Unlike a solid oval it fades at the edges.
export function footprint(){
 const g=new T.CircleGeometry(1,14).rotateX(-Math.PI/2)
 const rgba=new Float32Array(g.attributes.position.count*4)
 rgba.set([1,1,1,.62])
 for(let i=1;i<g.attributes.position.count;i++)rgba.set([1,1,1,0],4*i)
 g.setAttribute('color',new T.BufferAttribute(rgba,4))
 return g
}

// A pleated shoulder wrap and a broad woven hat with a dipped brim.
export function capelet(){
 return sections([[1.146,.328,.209,-.01,.062,.61],[1.164,.331,.213,-.01,.064,1.14],
   [1.207,.329,.21,-.014,.06],[1.331,.32,.196,-.018,.046],
   [1.403,.296,.182,-.006,.024],[1.452,.19,.143,0,.03,.87],
   [1.479,.113,.113,0,.02,.72]],44,11)
}
export function strawHat(){
 const rings:Ring[]=[[-.026,0,0],[-.02,.224,.22,0,.012,.51],
   [-.013,.228,.222,0,.013,.93],[-.009,.227,.221,0,.013,1.14]]
 for(let j=0;j<=15;j++)rings.push([-.009+j*.0015,.225-j*.006,.22-j*.0055,0,.012,j%2?.74:1])
 rings.push([.017,.133,.137,0,.013,.46],[.021,.132,.136,0,.013,.168],
   [.047,.126,.132,0,.013,.224],[.049,.124,.13,0,.014,.63],
   [.053,.123,.131],[.089,.116,.122,0,.017],[.102,.11,.119,0,.02],
   [.114,.085,.09,0,.02],[.106,0,0])
 const g=sections(rings,36,7),p=g.attributes.position
 const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   const bend=.014*Math.sin(11*x+2*z)*Math.hypot(x,z)*4
   p.setY(i,p.getY(i)+bend)
   uv.setXY(i,3.8*x+2.6*z,6*p.getY(i)+4.2*z)
 }
 g.setAttribute('uv',uv)
 g.computeVertexNormals()
 return g
}

// A linen coif cut away at the temples. The sides and crown share
// vertices, including where the veil falls over the nape.
export function coif(){
 const g=new T.PlaneGeometry(1,1,32,14),p=g.attributes.position
 const c=new T.BufferAttribute(new Float32Array(p.count*3),3)
 for(let j=0;j<p.count;j++){
   const u=p.getX(j)+.5,h=p.getY(j)+.5
   const a=(u-.5)*(3.2+3.0831853*T.MathUtils.smoothstep(h,.54,.79))
   const r=Math.sqrt(1-.999*Math.pow(Math.max(0,(h-.68)/.32),2))*(1+.034*Math.cos(50*u+h))
   const tone=(.97+.1*Math.cos(47*u+h))*(.7+.3*h)
   p.setXYZ(j,.129*r*Math.sin(a),.345*h-.17+.023*Math.sin(u*11)*(1-h),
     -.154*r*Math.cos(a)-.007-(1-h)*.024)
   c.setXYZ(j,tone,tone,tone)
 }
 g.setAttribute('color',c);g.computeVertexNormals()
 return g
}

// A seated lap follows the thighs out over the front edge of the bench,
// breaking into loose, vertical folds below the knees.
export function seatedGown(){
 return sections([
   [.065,.259,.175,.391,.052,.74],[.087,.259,.176,.391,.051,1.08],
   [.166,.248,.17,.398,.064],[.377,.215,.156,.396,.061],
   [.492,.221,.186,.344,.05],[.538,.224,.325,.206,.032],
   [.598,.204,.295,.144,.032],[.664,.179,.165,.025,.02]
 ],28,10)
}

// Short Renaissance puffs, gathered at the armhole and elbow.
export function puff(){
 return sections([[-1,.55,.55,0,.03,.7],[-.76,.86,.86,0,.106],
   [-.26,1.08,1.08,0,.105],[.38,1.14,1.14,0,.128],
   [.81,.99,.99,0,.075],[1.13,.815,.817,0,.042,.86],
   [1.29,.52,.52,0,.027],[1.352,0,0]],24,8)
}

// A wide, lined merchant's coat and a separate fitted dress bodice.
// Both follow the existing waist and knee rig, including when walking.
export function fittedCoat(){
 return sections([
  [.513,.302,.261,-.02,.051,.48],[.528,.308,.267,-.02,.05,1.12],
  [.546,.303,.262,-.02,.05,.79],[.735,.257,.231,-.014,.042],
  [.912,.222,.187,.003,.022],[1.032,.201,.177,.011,.013],
  [1.124,.197,.167,.016,.02],[1.205,.204,.161,.014,.017],
  [1.323,.219,.154,.009,.019],[1.384,.227,.138,.004,.023,.94],
  [1.422,.191,.124,0,.013,.87],[1.451,.111,.094,0,.027,.69],
  [1.46,.062,.063,0,0,.47]
 ],48,12)
}
export function bodice(){
 return sections([
  [.87,.194,.151,0,.02,.67],[.899,.193,.15,0,.033],[.94,.173,.129,0,.02],
  [1.013,.152,.117,0,.012,.83],[1.086,.16,.122,0,.013],
  [1.21,.183,.141,.006,.009],[1.274,.201,.151,.012,.005],
  [1.318,.211,.152,.012,.006],[1.36,.213,.134,.008,.01],
  [1.394,.206,.122,.003,.018],[1.421,.187,.111,0,.023,.81],
  [1.45,.078,.073,0,.022,.62]
 ],44,11)
}
