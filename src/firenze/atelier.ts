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
   [1.22,.195,.141,.008,.012],[1.303,.215,.149,.012,.008],
   [1.371,.212,.133,0,.009],[1.424,.186,.114,0,.018,.88],
   [1.45,.099,.086,0,0,.65],[1.45,0,0]
 ],28,10)
}
export function gown(){
 return sections([
   [.066,.317,.3,-.03,.064,.64],[.084,.326,.311,-.03,.065],
   [.12,.322,.305,-.03,.068],[.35,.279,.267,-.026,.076],
   [.69,.221,.196,-.007,.065],[.83,.183,.148,0,.038],
   [.925,.121,.092,0,.025,.66],[.973,.095,.074,0,.015]
 ],36,12)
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
   [1.403,.29,.166,-.017,.024],[1.469,.154,.116,0,.03,.87],
   [1.507,.093,.092,0,.02,.72]],28,11)
}
export function strawHat(){
 return sections([[-.036,0,0],[-.021,.239,.23,0,.016,.68],
   [-.009,.242,.232,0,.016,1.07],[.011,.133,.137],[.024,.129,.135,0,.016,.55],
   [.049,.128,.132,0,.016,.63],[.054,.129,.133],[.116,.104,.112],[.13,0,0]],28,7)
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
   [.81,.87,.87,0,.075],[1,.54,.54,0,.042,.86]],24,8)
}
