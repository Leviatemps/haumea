"""Model and bake six families of encounter props for the runner."""
from mesh import *
from scipy.ndimage import gaussian_filter
import random

def pbr(out,name,diff,rough=.72,orm=None):
    base=Image.open(f'textures/{name}_diff_1k.jpg')
    uv=Image.open(f'textures/{name}_nor_gl_1k.jpg')
    normal=uv.resize((768,768),Image.Resampling.LANCZOS)
    tex=pic(arr(base)*arr(diff))
    return out.mat(name,tex,0,rough,normal=normal,nscale=.87,orm=orm)

def patina(out):
    rng=np.random.default_rng(4332)
    a=rng.normal(size=(256,256))
    broad=gaussian_filter(a,7,mode="wrap")*11
    small=gaussian_filter(a,1,mode="wrap")
    b=gaussian_filter(a,(.64,9),mode="wrap")
    intensity=.88+.094*broad+.053*small+.17*b+.025*a
    metallic=pic(intensity[...,None]*arr([255,248,225]))
    return out.tex(metallic)

def metals(out):
    paint=patina(out)
    gold=out.mat("Or des ancêtres",paint,.65,.39,[.17,.07,.009],tint=[1,.52,.092])
    jade=out.mat("Pierre de jade",paint,.26,.38,[.006,.095,.073],tint=[.046,.39,.33])
    return gold,jade

def rock(out):
    """Rock 04 is most vertical; preserve scan's original UVs by cropping its atlas page."""
    d=json.load(open("rock_moss_set_01.gltf"))
    b=Path("rock_moss_set_01.bin").read_bytes()
    def read(i,n):
        a=d["accessors"][12+i]
        v=d["bufferViews"][a['bufferView']]
        return np.frombuffer(b,dtype='H' if i==3 else 'f',count=n*a['count'],offset=v['byteOffset']).reshape((-1,n)).copy()
    p=read(0,3)
    p-=(p.max(axis=0)+p.min(axis=0))*.5
    scale=arr([1.86,2.13,1.56])/np.ptp(p,axis=0)
    p*=scale
    p[:,1]+=.93
    normals=unit(read(1,3)/scale)
    uv=read(2,2)
    low=np.maximum(0,(uv.min(axis=0)*2048).astype(int)-3)
    high=np.minimum(2048,(uv.max(axis=0)*2048).astype(int)+4)
    uv=(uv*2048-low)/(high-low)
    def crop(channel):return Image.open(f'textures/rock_moss_set_01_{channel}_2k.jpg').crop((*low,*high))
    color=arr(crop('diff'))*arr([1.13,1.16,1.2])
    moss=np.clip((color[:,:,1]-color[:,:,0]*.91)/17,0,1)
    color*=arr([1,1,1])+moss[:,:,None]*[-.24,.23,.06]
    print('Rock atlas region',color.shape)
    rough=arr(crop("rough"))
    if rough.ndim==3:rough=rough[...,0]
    orm=pic(np.stack([np.full_like(rough,255),rough,np.zeros_like(rough)],axis=2))
    mat=out.mat("Mousse de la vallée",pic(color),rough=1,normal=crop("nor_gl"),orm=orm)
    g=Geo()
    g.add(p,read(3,1).reshape(-1,3),uv, np.clip(.64+p[:,1:2]*1.18,.53,1),normals)
    out.mesh('rock',{mat:g})

def rune(g,x,y,z,s,direction=-1):
    p=arr([[-1,.35],[0,-.34],[1,.35],[1,.8],[0,.14],[-1,.8]])*s
    if direction>0:p=p[::-1]*[1,-1]
    g.plaque(p,z,.047,.89,origin=[x,y])

def column(g,x,z,levels,n=16,ruin=False):
    a=np.linspace(0,-tau,n+1)+pi/n
    damage=np.sin(a*2-.38)+.46*np.cos(a*7)+.52*np.sin(a*3+1.39)
    rows=[]
    colors=[]
    uv=[]
    for i,(y,r) in enumerate(levels):
        v=damage*.009
        if ruin and i>=len(levels)-3:
            v+=.31*np.cos(a)+damage*.065
        radius=r*(1+damage*.013)
        p=np.stack([x+radius*np.cos(a),y+v,z+radius*np.sin(a)],axis=1)
        rows.append(p)
        uv.append(np.stack([a*.46+x,-y*.64-v*.7],axis=1))
        color=1 if i not in (0,1) else .71
        colors.extend([color]*len(a))
    g.grid(rows,uv,color=arr(colors)[:,None])
    g.add([[x,levels[-1][0],z],*rows[-1]],[[0,i+1,i+2] for i in range(n)],uv=[[x*.33,z*.33],*((rows[-1][:,[0,2]])*.33)])

def architecture(out,stone,gold,jade):
    g=Geo(); m=Geo(); j=Geo()
    column(g,0,0,[(-.13,.7),(.03,.89),(.19,.89),(.23,.84),(.23,.72),(.33,.79),(.47,.79),(.53,.71),(.56,.64),(.59,.65),(.64,.69),(.7,.69),(.75,.64),(.77,.61),(.89,.59),(.92,.56),(1.73,.54),(1.74,.56),(1.8,.61),(1.96,.61),(2.02,.54),(2.21,.55),(2.25,.51)],ruin=True)
    for y,r,t in [(.22,.85,.042),(.58,.68,.045),(.77,.64,.04),(1.73,.58,.04)]:
        column(m,0,0,[(y-t,r*.95),(y-.5*t,r),(y+.4*t,r),(y+t,r*.95)])
    for i in range(12):
        a=tau*i/12
        x,z=sin(a)*.56,cos(a)*.56
        rot=arr([[cos(a),0,-sin(a)],[0,1,0],[sin(a),0,cos(a)]])
        for mesh,s,y,d in [(m,.123,1.32,.035),(j,.083,1.32,.063)]:
            p=arr([[0,-.343],[s,.04],[0,.36],[-s,.04]])*[1,s/.123]
            tmp=Geo()
            tmp.plaque(p,-.04,d+.045)
            v,u,c,i,n=tmp.result()
            mesh.add(v@rot+[x,y,z],i,u,c,n@rot)
    out.mesh('pillar',{stone:g,gold:m,jade:j})

    g=Geo();m=Geo();j=Geo()
    for x in [-3.35,3.35]:
        column(g,x,0,[(-.62,.49),(.35,.52),(.42,.46),(.48,.4),(2.44,.37),(2.6,.47),(2.77,.47),(2.82,.4),(2.87,.32),(3.1,.23),(3.17,.11)],10)
        for y in [.49,.68,2.45,2.67]:column(m,x,0,[(y-.039,.455),(y,.476),(y+.048,.442)],10)
    path=[[-3.29,1.25],[-3.13,1.12],[3.13,1.12],[3.29,1.25],[3.29,2.43],[3.11,2.6],[-3.11,2.6],[-3.29,2.43]]
    g.plaque(path,-.34,.64,.95)
    def bar(y,r,z):
        m.plaque([[-3.15,y-r],[3.15,y-r],[3.15,y+r],[-3.15,y+r]],z,.098,.96)
    for y,r in [(1.15,.058),(1.32,.028),(2.29,.033),(2.51,.068)]:bar(y,r,.25)
    for i in range(-4,5):
        x=i*.667
        side=.31
        j.plaque([[-side,-.41],[side,-.41],[side,.4],[-side,.4]],.28,.071,.88,origin=[x,1.8])
        for y in [1.61,1.92]:
            rune(m,x,y,.349,.23)
    for jx in [-2.895,-1.02,1.02,2.895]:
        m.plaque([[-.069,1.13],[.069,1.13],[.069,2.54],[-.069,2.54]],.261,.113,.87,origin=[jx,0])
    out.mesh("gate",{stone:g,gold:m,jade:j})

def clockwork(out,gold,jade):
    # Three linked solar wheels turn at the lintel. Each disk clears a slide.
    brass,lacquer=Geo(),Geo()
    brass.spin([(0,-.045),(.41,-.045),(.452,-.016),(.452,.043),(.424,.074),(.376,.065),(.348,.04),(0,.04)],36,radial=True)
    lacquer.spin([(0,.041),(.352,.041),(.344,.064),(0,.064)],40,radial=True)
    for i in range(12):
        a=tau*i/12
        rot=arr([[cos(a),sin(a)],[-sin(a),cos(a)]])
        c=arr([[.116,0],[.231,-.059],[.32,.014],[.206,.053]])@rot
        brass.plaque(c,.064,.043,.79)
        t=arr([[.41,-.062],[.521,-.045],[.521,.045],[.41,.062]])@rot
        brass.plaque(t,-.026,.082,.85)
    brass.spin([(.001,.065),(.14,.065),(.111,.134),(.071,.138),(0,.146)],24,radial=True)
    lacquer.plaque([[0,-.087],[.061,0],[0,.087],[-.061,0]],.139,.037,.81)
    out.mesh('wheel',{gold:brass,jade:lacquer})

def branchwork(out,bark,gold,jade):
    rng=random.Random(1155)
    rand=rng.uniform
    def add_lianas(g,path,count,radius):
        cs=CubicSpline(np.linspace(0,1,len(path)),path)
        for j in range(count):
            angle=rand(0,tau)
            freq=rand(-7,7)
            points=[]
            for t in np.linspace(.035,.965,13):
                a=t*freq+angle+.52*cos(11*t+angle)
                points.append(cs(t)+radius*arr([0,cos(a),sin(a)]))
            g.tube(points,[.003,.036,.03,.044,.002],27,5,color='a0d772',noise=.12)
    def growth(g,path,r):
        cs=CubicSpline(np.linspace(0,1,len(path)),path)
        for i in range(7):
            t=rand(.05,.95)
            d=rand(-.4,.4)
            h=rand(.15,.43)
            base=cs(t)+[0,r*.17,r*.62]
            g.tube([base,base+[d*.35,.063,h*.56],base+[d,.15,h*.91],base+[1.35*d,.12,h]],[.129,.085,.057,.002],6,7,noise=.17)
    for name in ['log','branch','root']:
        g=Geo();m=Geo();j=Geo()
        if name=='log':
            path=[[-3.55,.29,-.13],[-2.15,.416,.025],[-.9,.37,-.087],[.04,.392,.035],[1.2,.43,.048],[2.13,.39,-.06],[3.55,.36,.158]]
            g.tube(path,[.53,.425,.384,.43,.375,.403,.496],38,24,noise=.079,uvScale=.747)
            growth(g,path,.41);add_lianas(g,path,5,.406)
            for k in [-1,1]:
                g.tube([[k*2.7,.26,0],[k*3.23,.42,.26],[k*3.52,.68,.38],[k*3.93,.77,.39]],[.32,.28,.1,.005],7,8,noise=.23)
        elif name=='branch':
            path=[[-3.61,.91,0],[-2.66,1.37,.07],[-1.42,1.55,-.118],[-.31,1.42,.09],[1.21,1.58,.089],[2.63,1.6,-.04],[3.65,2.04,-.015]]
            g.tube(path,[.468,.318,.347,.326,.391,.36,.25],37,21,noise=.09,uvScale=.77)
            growth(g,path,.29);add_lianas(g,path,4,.34)
            for k in [-1,1]:
                g.tube([[3.7*k,-.22,.19],[3.34*k,.65,.15],[3.43*k,1.6,.025],[3.56*k,2.73,-.125],[3.24*k,3.44,-.146],[3.31*k,3.6,-.178]],[.51,.36,.42,.21,.092,.002],18,12,noise=.159)
                g.tube([[3.45*k,1.82,.055],[2.27*k,2.21,.16],[1.36*k,2.04,.03],[.33*k,1.39,0]],[.249,.14,.123,.082],13,8,noise=.105)
            for i in [-2,0,2]:
                for y in [1.4,1.66]:rune(m,i,y,.516,.24)
                j.plaque([[0,-.336],[.307,-.208],[.307,.406],[-.307,.406],[-.307,-.208]],.291,.218,.91,origin=[i,1.531])
        else:
            for k in range(4):
                z=(k-1.5)*.216
                path=[[(i-4)*.877,rand(.26,.64) if i not in (0,8) else -.34,z+.09*cos(i+k*.47)] for i in range(9)]
                path[4][1]=.614 if k==1 else path[4][1]
                g.tube(path,[.13,.286,.196,.239,.133],32,12,noise=.159,uvScale=.89)
                add_lianas(g,path,1,.187)
            growth(g,path,.213)
        out.mesh(name,{bark:g,gold:m,jade:j} if name=='branch' else {bark:g})

if __name__=="__main__":
    out=Glb()
    rock(out)
    gold,jade=metals(out)
    arm=Image.open("textures/mossy_sandstone_arm_1k.jpg").resize((384,384))
    stone=pbr(out,"mossy_sandstone",[1.42,1.42,1.35],rough=1,orm=arm)
    bark=pbr(out,"bark_brown_02",[1.31,1.075,.89])
    architecture(out,stone,gold,jade)
    clockwork(out,gold,jade)
    branchwork(out,bark,gold,jade)
    out.save('obstacles')
