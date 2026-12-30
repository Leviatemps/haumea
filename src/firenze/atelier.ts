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
