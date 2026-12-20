"""Rebâtit les six modèles sous public/assets/models, y compris les textures.
Exécution : python scripts/flora/grow.py /chemin/vers/cache
Dépendances : Python 3.11+, numpy, Pillow, scipy, curl. Le cache est facultatif.
"""
from pathlib import Path
import io, json, struct, random, sys, subprocess
from math import sin,cos,pi
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

OUT=Path(__file__).resolve().parents[2]/'public/assets/models'
TMP=Path(sys.argv[1]) if len(sys.argv)>1 else Path('.botanic')
TMP.mkdir(parents=True,exist_ok=True)
OUT.mkdir(parents=True,exist_ok=True)

def get(file,url):
    f=TMP/file
    f.parent.mkdir(parents=True,exist_ok=True)
    if not f.exists():
        subprocess.run(['curl','-LsSf','--max-time','60',url,'-o',str(f)],check=True)
    return f

def stock(asset,channel,ext='jpg',scale='1k'):
    meta=json.loads(get(asset+'.json','https://api.polyhaven.com/files/'+asset).read_text())
    url=meta[channel][scale][ext]['url']
    return Image.open(get(asset+'-'+channel+'.'+ext,url))
def rgb(arr): return Image.fromarray(np.uint8(np.clip(arr,0,255)))
def grade(im,scale,offs=(0,0,0)): return rgb(np.asarray(im.convert('RGB'))*scale+offs)
def bark(name,w,h,tint):
    return [grade(stock(name,'Diffuse'),tint).resize((w,h)),stock(name,'nor_gl').convert('RGB').resize((w,h))]
def mask(albedo,alpha,scale=(1,1,1),offset=(0,0,0)):
    x=grade(albedo,scale,offset)
    if alpha.mode.startswith('I'):alpha=rgb(np.asarray(alpha,dtype=float)/257)
    x.putalpha(alpha.convert('L').point(lambda k:255 if k>=120 else 0))
    return x

def packed(im):
    stream=io.BytesIO()
    alpha=im.mode=='RGBA'
    if alpha:
        # Palette à deux niveaux de transparence. Propager les couleurs hors
        # silhouette évite les liserés noirs lors du calcul des mipmaps.
        im=im.copy()
        idx=ndi.distance_transform_edt(np.asarray(im.getchannel('A'))<128,return_distances=False,return_indices=True)
        arr=np.asarray(im)[tuple(idx)]
        padded=Image.fromarray(arr[:,:,:3]).quantize(colors=128,dither=Image.Dither.NONE)
        bits=np.asarray(padded).copy()
        bits[np.asarray(im.getchannel('A'))==0]+=128
        enc=Image.fromarray(bits,'P')
        pal=(padded.getpalette()+[0]*384)[:384]
        enc.putpalette(pal+pal)
        enc.save(stream,format='PNG',transparency=b'\xff'*128 + b'\x00'*128)
    else: im.save(stream,format='JPEG',quality=84,optimize=True)
    return stream.getvalue(),('image/png' if alpha else 'image/jpeg')

V=lambda *args:np.asarray(args,dtype=float)
Y=V(0,1,0)
def flat(a):return V(cos(a),0,sin(a))
def unit(t):return t/np.maximum(np.linalg.norm(t,axis=-1,keepdims=True),1e-8)
rnd=random.uniform
def fixed(i):
    global rng
    random.seed(i)
    rng=np.random.default_rng(i)

class Surface:
    def __init__(self,name,im,nor=None,rough=.7):
        self.name=name
        self.im=im
        self.nor=nor
        self.rough=rough
        self.p=[];self.uv=[];self.rgb=[];self.tris=[]
    def vertex(self,p,u,v,c):
        self.p.append(p)
        self.uv.append((u,v))
        self.rgb.append(c)
    def grid(self,n,m):
        first=len(self.p)-(n+1)*(m+1)
        for j in range(m):
            for i in range(n):
                a=first+j*(n+1)+i
                b=a+n+1
                self.tris.extend([(a,a+1,b),(b,a+1,b+1)])
    def smooth(self):
        p=np.asarray(self.p);t=np.asarray(self.tris)
        n=unit(np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]))
        norm=np.zeros_like(p)
        for i in range(3):np.add.at(norm,t[:,i],n)
        norm=unit(norm)
        norm[np.linalg.norm(norm,axis=1)<.01]=Y
        return norm

def tangents(s,n):
    # Projeter les dérivées UV sur les plans tangents, avec correction de parité.
    t=np.asarray(s.tris);p=np.asarray(s.p);uv=np.asarray(s.uv)
    a=p[t[:,1]]-p[t[:,0]]
    b=p[t[:,2]]-p[t[:,0]]
    du,dv=(uv[t[:,1]]-uv[t[:,0]]).T
    eu,ev=(uv[t[:,2]]-uv[t[:,0]]).T
    sign=np.sign(du*ev-dv*eu)[:,None]
    u=unit(a*ev[:,None]-b*dv[:,None])*sign
    v=unit(b*du[:,None]-a*eu[:,None])*sign
    U=np.zeros_like(n);V=np.zeros_like(n)
    for k in range(3):
        np.add.at(U,t[:,k],u)
        np.add.at(V,t[:,k],v)
    T=unit(U-n*(n*U).sum(axis=1,keepdims=True))
    bad=np.linalg.norm(T,axis=1)<.9
    T[bad]=unit(np.cross(n[bad],np.eye(3)[np.argmin(np.abs(n[bad]),axis=1)]))
    return np.c_[T,np.where((np.cross(n,T)*V).sum(axis=1)<0,-1.,1.)]

def save(name,*surfaces):
    doc={'asset':{'version':'2.0','generator':'Echoes / Canopée'},'scene':0,
         'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'materials':[],'textures':[],
         'images':[],'bufferViews':[],'accessors':[]}
    data=bytearray()
    def view(blob):
        pos=len(data)
        data.extend(blob)
        data.extend(bytes(-len(data)%4))
        doc['bufferViews'].append(dict(buffer=0,byteOffset=pos,byteLength=len(blob)))
        return len(doc['bufferViews'])-1
    def accessor(seq,ty='<f4',bounds=False):
        a=np.array(seq,dtype=ty)
        assert np.isfinite(a).all()
        shape=1 if a.ndim==1 else a.shape[-1]
        obj=dict(bufferView=view(a.tobytes()),componentType={'<f4':5126,'<u2':5123,'u1':5121}[ty],
                 count=len(a),type=['','SCALAR','VEC2','VEC3','VEC4'][shape])
        doc['bufferViews'][obj['bufferView']]['target']=34963 if ty=='<u2' else 34962
        if ty=='u1':obj['normalized']=True
        if bounds:obj.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        doc['accessors'].append(obj)
        return len(doc['accessors'])-1
    def image(im):
        blob,mime=packed(im)
        ix=len(doc['images'])
        doc['images'].append(dict(bufferView=view(blob),mimeType=mime))
        doc['textures'].append(dict(source=ix))
        return dict(index=ix)
    for i,s in enumerate(surfaces):
        material=dict(name=s.name,doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=image(s.im),
                      metallicFactor=0,roughnessFactor=s.rough))
        if s.im.mode=='RGBA':material.update(alphaMode='MASK',alphaCutoff=.31)
        if s.nor is not None:material.update(normalTexture=dict(**image(s.nor),scale=.72))
        doc['materials'].append(material)
        norm=s.smooth()
        attrs=dict(POSITION=accessor(s.p,bounds=True),TEXCOORD_0=accessor(s.uv),
                   NORMAL=accessor(norm),COLOR_0=accessor(np.clip(np.c_[s.rgb,np.ones(len(s.rgb))]*255,0,255),'u1'))
        if s.nor is not None: attrs['TANGENT']=accessor(tangents(s,norm))
        primitive=dict(material=i,indices=accessor(np.asarray(s.tris).ravel(),'<u2'),attributes=attrs)
        doc['meshes'].append(dict(name=s.name,primitives=[primitive]))
        doc['nodes'].append(dict(mesh=i,name=s.name))
        doc['scenes'][0]['nodes'].append(i)
    doc['buffers']=[dict(byteLength=len(data))]
    meta=json.dumps(doc,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    size=28+len(meta)+len(data)
    path=OUT/(name+'.glb')
    path.write_bytes(struct.pack('<4sIIII',b'glTF',2,size,len(meta),0x4e4f534a)+meta+struct.pack('<II',len(data),0x004e4942)+data)
    p=np.concatenate([s.p for s in surfaces])
    print(name,sum(len(s.tris) for s in surfaces),'tris',size//1024,'KiB',p.min(axis=0).round(2),p.max(axis=0).round(2),flush=True)

def tube(s,points,radii,sides,tint,repeat=1,period=1,groove=0,uv=None,start_axis=None):
    points=np.array(points)
    tangents=unit(np.gradient(points,axis=0))
    if start_axis is None:start_axis=flat(0) if abs(tangents[0,0])<.9 else flat(1.57)
    a=start_axis
    h=0
    phase=rnd(0,2*pi)
    for i,(p,t,r) in enumerate(zip(points,tangents,radii)):
        b=unit(np.cross(t,a))
        a=np.cross(b,t)
        if i:h+=np.linalg.norm(points[i]-points[i-1])
        for j in range(sides+1):
            arg=2*pi*j/sides
            bump=sin(5*arg+phase+1.5*i/len(points))*.64+cos(3*arg+phase)*.36
            fac=1+groove*bump
            delta=r*fac*(cos(arg)*a+sin(arg)*b)
            u,v=(j/sides*repeat,-h/period) if uv is None else uv(j/sides,i/(len(points)-1))
            s.vertex(p+delta,u,v,np.asarray(tint[i])*(1+min(.21,groove)*bump))
    s.grid(sides,len(points)-1)

def fern():
    fixed(410)
    d=json.loads(get('fern_02.json','https://api.polyhaven.com/files/fern_02').read_text())
    desc=d['gltf']['1k']['gltf']
    g=json.loads(get('fern_02_1k.gltf',desc['url']).read_text())
    dat=get('fern_02.bin',desc['include']['fern_02.bin']['url']).read_bytes()
    def extract(i,dtype='<f4'):
        a=g['accessors'][i]
        b=g['bufferViews'][a['bufferView']]
        return np.frombuffer(dat,dtype=dtype,offset=b['byteOffset'],count=b['byteLength']//np.dtype(dtype).itemsize).reshape(a['count'],-1)
    albedo=stock('fern_02','Diffuse','jpg','2k')
    alpha=stock('fern_02','Alpha','png','2k')
    im=mask(albedo.resize((1024,1024)),alpha.resize((1024,1024)),(1.07,1.44,2.1),(0,9,10))
    s=Surface('Fougère royale',im,stock('fern_02','nor_gl').convert('RGB').resize((512,512)),.63)
    attrs=g['meshes'][0]['primitives'][0]
    s.p=extract(attrs['attributes']['POSITION'])*[2.2,2.95,2.2]
    s.uv=extract(attrs['attributes']['TEXCOORD_0'])
    s.tris=extract(attrs['indices'],'<u2').reshape(-1,3)
    s.rgb=[V(.31,.52,.45)+V(.84,.5,.38)*min(1,max(0,p[1]*.6+np.linalg.norm(p)*.37)) for p in s.p]
    save('fern',s)

def elephant():
    return mask(stock('potted_plant_02','leaves_diff'),stock('potted_plant_02','leaves_alpha'),
                (1.13,1.31,1.59),(0,5,6)).crop((24,3,452,644))

def banana():
    # Deux nervures secondaires de pas légèrement différents et un sillon médian.
    y,x=np.mgrid[0:1024,0:512]
    t=1-y/1023
    d=(x-255.5)/256
    reach=np.abs(d)
    f=t-.154*reach-.019*reach**2+.005*np.sin(21*t+2*d)
    f+=.014*np.where(d>=0,1,-1)
    n=ndi.zoom(rng.normal(size=(64,32)),16,order=3)*6+rng.normal(0,4,x.shape)
    light=1+.088*np.sin(f*303)+.058*np.sin(f*1091)+.09*np.cos(71*f)
    light+=.17*(d<0)+.095*reach+.076*np.sin(28*f+9*d)
    light+=.42*np.exp(-np.power(d/(.008+.025*(1-t)),2))
    arr=np.stack([72+26*t+34*reach**4,138+23*t,82-11*t],axis=2)*light[:,:,None]+n[:,:,None]
    arr[:,:,:2]+=np.exp(-np.power(d*38,2))[:,:,None]*53
    alpha=Image.new('L',(512,1024),255)
    draw=ImageDraw.Draw(alpha)
    for sign in (-1,1):
        for ti in np.sort(rng.uniform(.27,.96,12)):
            depth=rnd(.16,.83)
            y=(1-ti)*1024
            edge=256+sign*263
            mid=(256+sign*256*(1-depth),y+depth*rnd(103,173))
            a=rnd(6,29)
            draw.polygon([(edge,y-a/2),mid,(edge,y+a/2)],fill=0)
    im=rgb(arr)
    im.putalpha(alpha)
    return im

def blade(mesh,root,az,length,w,pitch,drop,base,tip,n=9,across=4,
          box=(0,0,1,1),ear=False,curve=.12):
    a=flat(az); b=flat(az+pi/2)
    twist=rnd(-.39,.39)
    bend=rnd(-.19,.19)
    phase=rnd(0,2*pi)
    u0,v0,u1,v1=box
    for j in range(n+1):
        t=j/n
        width=w*(1 if ear else .012+.99*sin(pi*t)**.54*(1+.1*sin(t*12)))
        if ear:t=(t-.32)/.68
        if mesh.name=='Ramées':width=w*(.73+.27*sin(pi*t))
        P=root+(a*(.79*t+.21*t*t)+Y*(pitch*t-drop*t*t)+b*(bend*t*t))*length
        for i in range(across+1):
            d=i/across*2-1
            r=width*d
            undulation=curve*(.45*sin(19*t+phase+2*d)+.25*sin(34*t+d+phase))
            p=P+b*r+Y*(r*(twist*t)+abs(r)*(.18-.53*t+undulation))
            color=(base*(1-t)+tip*t)*(1+(.09*d-.12*abs(d)**2)+.052*cos(t*18+d*3))
            mesh.vertex(p,u0+(u1-u0)*(.015+.97*i/across),v1-(v1-v0)*(.008+.984*j/n),color)
    mesh.grid(across,n)

def plant():
    fixed(703)
    atlas=Image.new('RGBA',(1024,1024),(0,0,0,0))
    atlas.paste(banana(),(0,0))
    atlas.paste(elephant().resize((512,755)),(512,0))
    draw=ImageDraw.Draw(atlas)
    for j in range(768,1024):
        for i in range(512,1024,4):
            q=14*sin(i*.27)+7*sin(i*.67)+12*sin(j*.024)
            draw.line((i,j,i+3,j),fill=(int(118+q),int(154+q),int(70+q),255),width=1)
    # Microrelief des limbes et des nervures de l'alocasia.
    bump=ndi.gaussian_filter(np.asarray(atlas.convert('L'),dtype=float),1.25)
    dy,dx=np.gradient(bump)
    normal=unit(np.stack([-dx,dy,np.ones_like(dx)*21],axis=2))
    normal=rgb(127.5*normal+127.5).resize((512,512))
    s=Surface('Bananiers et oreilles d’éléphant',atlas,normal,rough=.58)
    for j in range(21):
        t=j/21
        ear=j<8
        az=j*2.39996+rnd(-.32,.32)
        h=.61+t*.94+rnd(-.13,.14)
        reach=rnd(.82,1.18)*(.68-.48*t)
        p0=flat(az+rnd(-.42,.42))*rnd(.06,.27)-Y*.14
        p1=p0+flat(az)*reach+Y*h
        tube(s,[p0,p0*.7+p1*.3-flat(az)*.074,p1,p1+.031*flat(az)],[.051,.039,.017,.007],5,
             [V(.15,.26,.18),V(.38,.56,.37),V(.67,.83,.44),V(.75,.85,.58)],uv=lambda u,v:(.53+.398*u,.79+v*.19))
        if ear:
            blade(s,p1,az,rnd(.54,.91),rnd(.29,.415),.48,.91,V(.31,.53,.52),V(.54,.87,.79),
                  n=6,box=(.5,0,1,755/1024),ear=True)
        else:
            blade(s,p1,az,rnd(1.13,1.53)-.32*t,rnd(.225,.384),
                  .11+1.55*t+rnd(-.16,.16),1.14-.56*t,
                  V(.18,.39,.33),V(.42+t*.59,.87+t*.1,.69),box=(0,0,.5,1))
    save('plant',s)

def vine():
    fixed(14)
    atlas=Image.new('RGBA',(256,512),(0,0,0,0))
    atlas.paste(elephant().resize((256,384)),(0,0))
    atlas.paste(stock('japanese_camphor_bark','Diffuse').convert('RGB').resize((256,128)),(0,384))
    s=Surface('Lianes du sanctuaire',atlas,rough=.63)
    for j,h in enumerate([4.18,3.04,2.1]):
        pts=[];radii=[];colors=[]
        az=j*2.4
        pieces=19-j*4
        for m in range(pieces+1):
            t=m/pieces
            p=flat(az)*(.22+.17*sin(t*7+j)*(.2+t))+flat(2*az+9*t)*(.075+.11*(1-t)**5)-Y*h*t
            pts.append(p);radii.append(.004+.028*(1-t))
            colors.append(V(.26,.39,.18)*rnd(.65,1.13))
            if m<pieces and rnd(0,1)<.89:
                length=(1-t*.58)*rnd(.26,.41)
                blade(s,p,az+m*2.39,length*.98,length*.61,-.72,.59,
                      V(.22,.41,.29),V(.67,.91,.66),n=3,across=2,box=(0,0,1,.744),ear=True)
        tube(s,pts,radii,5,colors,uv=lambda u,v:(.04+.9*u,.76+.227*v))
    save('vine',s)

def flowers():
    fixed(419)
    atlas=Image.new('RGBA',(512,512),(0,0,0,0))
    atlas.paste(banana().resize((256,512)),(0,0))
    x,y=np.meshgrid(np.linspace(-1,1,256),np.linspace(0,1,512))
    sparkle=8*np.sin(x*40+y*7)+9*np.cos(121*x)+rng.normal(0,5,x.shape)
    petal=rgb(np.stack((236-70*y+sparkle+18*np.sin(y*pi),37+148*(1-y)**3+sparkle,
                       18+13*np.abs(x)+sparkle),axis=2))
    atlas.paste(petal,(256,0))
    s=Surface('Héliconia de feu',atlas,rough=.48)
    for j in range(12):
        t=j/12; az=j*2.4
        blade(s,flat(az)*.093-Y*.05,az,rnd(.52,.9)*(1-.59*t),rnd(.086,.145),
              .95+2.52*t,.8,V(.32,.49,.48),V(.74,.97,.55),n=6,across=2,box=(0,0,.5,1))
    for j in range(5):
        h=.78+.39*sin(j*.73)
        az=j*2.4
        end=flat(az)*rnd(.15,.43)+Y*h
        tube(s,[-Y*.09,end*.48-flat(az)*.051,end-Y*.34,end],[.023,.016,.013,.008],5,
             [V(.19,.28,.16),V(.45,.71,.3),V(.83,.51,.21),V(1,.42,.18)],uv=lambda u,v:(.18+.04*u,.54-.46*v))
        for i in range(7):
            t=i/7
            p=end-Y*(.33*(1-t))
            direction=az+i*pi
            blade(s,p,direction,rnd(.18,.24)*(1-.71*t),.074*(1-.49*t),
                  -.14+t*1.36,-.62,V(.78,.45,.53),V(1,1,.92),n=4,across=2,box=(.5,0,1,1))
        # Petit bouton sommital.
        blade(s,end,az,.041,.020,2.64,.15,V(1,.68,.52),V(1,1,.71),n=3,across=2,box=(.5,0,1,1))
    save('flowers',s)

def pinnate():
    """Atlas du cocotier, chaque foliole se courbe autour du rachis."""
    tex=Image.new('RGBA',(768,2048),(0,0,0,0))
    draw=ImageDraw.Draw(tex)
    for sign in (-1,1):
        for j in range(68):
            t=.11+.812*j/68+rnd(-.003,.003)
            w=(sin((t-.05)*pi))**.61
            x0,y0=384,2048*(1-t)
            dx=sign*w*rnd(298,368)*(1-.32*t)
            dy=-rnd(24,92)-179*(t**1.25)
            spread=rnd(13,28)*(1-t*.54)
            c=rnd(.61,1.02)
            top=[];bot=[];line=[]
            for m in range(11):
                k=m/10
                x=x0+k*dx
                y=y0+dy*k-31*sin(k*pi)*w
                width=spread*((1-k)**.42)*(.45+.56*(1-(1-k)**9))
                top.append((x,y-width))
                bot.append((x,y+width))
                line.append((x,y))
            draw.polygon(top+bot[::-1],fill=(int(100*c),int(169*c),int(86*c),255))
            draw.polygon(top+line[::-1],fill=(int(116*c),int(189*c),int(91*c),255))
            draw.line(line,fill=(int(144*c),int(191*c),int(83*c),255),width=2)
    draw.polygon([(372,2048),(384,1),(396,2048)],fill=(177,189,81,255))
    draw.line([(384,2048),(384,261)],fill=(203,201,97,255),width=3)
    arr=np.array(tex)
    arr[:,:,:3]=np.clip(arr[:,:,:3]+rng.normal(0,7,(2048,768,1)),0,255)
    return Image.fromarray(arr).resize((384,1024))

def palm():
    fixed(761)
    trunk=Surface('Écorce annelée',*bark('palm_tree_bark',384,768,(.94,.98,.89)),rough=.94)
    fronds=Surface('Palmes',pinnate(),rough=.62)
    points=[];radii=[];colors=[]
    for j in range(43):
        t=j/42
        p=V(.77*sin(t*pi)+1.55*t,t*9.39-.3,.63*t**1.4)
        r=.185+.065*(1-t)+.234*(1-t)**20+.065*t**24+.012*cos(2.84*j)
        points.append(p);radii.append(r)
        colors.append(V(.7,.74,.56)*(.94-.49*t**18+rnd(-.095,.095)))
    tube(trunk,points,radii,13,colors,period=1.77,groove=.093)
    centre=points[-1]
    # Bases foliaires imbriquées autour du stipe
    for j in range(24):
        az=j*2.39996; direction=flat(az)
        p=centre-Y*(.78-j*.024)+direction*.156
        tube(trunk,[p+Y*.23,p+direction*.109,p+direction*rnd(.1,.22)-Y*.14],
             [.11,.106,.017],5,[V(.46,.29,.12),V(.63,.39,.18),V(.79,.66,.42)],period=1.32)
    for j in range(26):
        t=j/25
        az=j*2.39996+rnd(-.31,.31)
        f=flat(az); side=flat(az+pi/2)
        root=centre+Y*t*.28-Y*.19
        length=rnd(4.31,5.08)*(1-.35*t*t)
        bend=rnd(-.24,.24)
        start=.08+1.53*t+rnd(-.18,.19)
        sweep=1.46-.61*t+rnd(-.24,.24)
        if j<3:start-=.55
        mood=V(.99,.53,.27) if j<3 else V(.45+.48*t,.69+.45*t,.81-.31*t)
        p=root
        for k in range(15):
            u=k/14
            ang=start-sweep*u
            if k:p=p+(f*cos(ang)+Y*sin(ang)+side*bend*u)*length/14
            up=Y*cos(ang)-f*sin(ang)
            for i in range(5):
                d=(i-2)/2
                dr=side*d+up*(.21*d*(1-u)-.52*abs(d)**1.56-.27*u*abs(d))
                point=p+dr*.172*length
                color=mood*(.46+.56*u+.094*d+.079*sin(k))
                fronds.vertex(point,.003+.994*i/4,.999-.998*u,color)
        fronds.grid(4,14)
    save('palm',trunk,fronds)

def canopy():
    """Crée une grappe à partir d'une sélection de feuilles détourées."""
    leaves=mask(stock('island_tree_01','leaves_diff'),stock('island_tree_01','leaves_alpha'),
                (1.21,1.42,1.91),(4,17,22))
    shapes=[leaves.crop(c) for c in [(14,14,156,428),(164,12,308,397),(530,12,669,385),(210,599,380,1024)]]
    tex=Image.new('RGBA',(1024,1536))
    pen=ImageDraw.Draw(tex)
    pen.polygon([(492,1536),(512,80),(532,1536)],fill=(117,131,64,255))
    for j in range(6):
        y=1330-186*j
        for sign in (-1,1):
            length=316*(1-.12*j/5)
            slope=.46+j*.072
            stop=(512+sign*length,y-length*slope)
            pen.line([(512,y),stop],fill=(99,127,45,255),width=11-j)
            for i in range(9):
                t=.05+.91*i/8
                x0=512+sign*length*t;y0=y-length*t*slope
                size=rnd(.62,.85)*(1-.18*t)
                leaf=random.choice(shapes).resize((int(size*147),int(size*258)))
                az=sign*(rnd(13,33) if i%2 else rnd(65,112))
                tile=leaf.rotate(-az,resample=Image.Resampling.BICUBIC,expand=True)
                dx,dy=sin(az*pi/180)*113*size,-cos(az*pi/180)*113*size
                tex.alpha_composite(tile,(int(x0+dx-tile.width/2),int(y0+dy-tile.height/2)))
    return tex.resize((512,768))

def tree():
    fixed(321)
    trunk=Surface('Bois de la ceiba',*bark('japanese_camphor_bark',768,768,(.85,.94,.88)),rough=.89)
    leaf=Surface('Ramées',canopy(),rough=.74)
    def bole(t):
        return V(1.38*t-.66*sin(t*pi*1.56),16.7*t-.4,.87*sin(1.35*pi*t))
    def radius(t):
        return .25+1.08*(1-t)**.81+.77*(1-t)**13
    points=[];radii=[];colors=[]
    for t in np.linspace(0,1,25):
        points.append(bole(t));radii.append(radius(t))
        colors.append(V(.49,.54,.45)*(1.11-.67*(1-t)**5-.49*t**4))
    tube(trunk,points,radii,29,colors,repeat=2,period=3.82,groove=.28)
    # Contreforts à la base, racines aériennes serpentant sur le fût.
    for j in range(11):
        az=j*2.4+rnd(-.18,.18)
        high=rnd(4.1,10.6)
        dist=rnd(2.5,4.92)
        sweep=rnd(-1.35,1.26)
        points=[];radii=[];colors=[]
        for k in range(16):
            t=k/15
            h=high*(1-t)**1.68-.59*t**5
            arg=az+sweep*(1-t)+.27*sin(8*t+j)
            reach=.24+1.23*sin(t*pi/2)+(dist-1.47)*t**4.3
            p=bole(max(h,0)/16.7)+flat(arg)*reach
            p[1]=h
            points.append(p)
            radii.append(.12+.51*t+.18*sin(pi*t)-.49*t**8)
            colors.append(V(.33,.41,.32)*(.95+.34*sin(t*9+j)))
        tube(trunk,points,radii,8,colors,period=2.76,groove=.23)
    # Branches charpentières, fourches et bouquets de feuilles.
    for j in range(11):
        t=j/11
        az=j*2.4+rnd(-.22,.22)
        reach=rnd(6.7,8.35)*(1-.56*t*t)
        up=rnd(3.28,5.18)*(1-.31*t)
        base=bole(.46+t*.54)
        path=[];radii=[];colors=[]
        for k in range(10):
            a=k/9
            p=base+flat(az+.17*sin(a*7))*reach*a+Y*(up*(a+.11*sin(a*8)))
            r=.009+(.68-.33*t)*(1-a)**1.32
            path.append(p);radii.append(r)
            colors.append(V(.46,.52,.33)*(.65+.37*a))
        tube(trunk,path,radii,8,colors,period=3.12,groove=.14)
        for k in range(5):
            corner=az+(1 if k%2 else -1)*rnd(.64,1.57)
            p=path[k+4]
            h=rnd(.89,2.25)
            d=rnd(1.76,3.54)
            nodes=[p,p+flat(corner-.18)*.4*d+Y*h*.71,
                   p+flat(corner)*d*.75+Y*h,p+flat(corner+.14)*d+Y*(h-.17)]
            tube(trunk,nodes,[.235,.147,.079,.031],6,[V(.36,.43,.27)]*4,period=1.91)
            for m in range(7):
                a=m*2.4+corner
                start=nodes[2 if m%2 else 3]
                pitch=rnd(.31,1.22) if m%3 else rnd(-.24,.28)
                drop=rnd(.42,.91)
                size=rnd(2.16,3.83)
                width=size*rnd(.33,.51)
                mood=V(.45+.41*t,.72+.28*t,.58+.21*t)*rnd(.73,1.28)
                blade(leaf,start,a,size,width,pitch,drop,mood*.38,mood*1.12,n=3,across=2,curve=.25)
        if j%2==0:
            for n in range(3):
                base=path[3+n]
                length=rnd(1.86,5.92)
                pts=[base+flat(2.88*n+i*.46)*(.1*sin(i)) - Y*(length*i/9) for i in range(10)]
                tube(trunk,pts,np.linspace(.071,.006,10),4,[V(.23,.32,.17)]*10,period=2.9)
    save('tree',trunk,leaf)

if __name__=='__main__':
    fern(); plant(); vine(); flowers(); palm(); tree()
