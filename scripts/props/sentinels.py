"""Generate the four duelling guardians. Run with Python, scipy, numpy and Pillow."""
from mesh import *
from guardian import bind_skin, Rotation
from obstacles import patina, gaussian_filter

def carve(index,name):
    jade,stone,fire,sea=[index==k for k in range(4)]
    dark,base,light,glow=[
        ('073338','14845b','85dc78','dfff36'),
        ('252335','514958','928378','ff8109'),
        ('481328','bb3023','f87636','ffb417'),
        ('091739','2058a4','409fd2','22ffef')][index]
    out=Glb()
    # Broad mineral veins on the titan, staggered scales on the reptiles.
    y,x=np.mgrid[:256,:256]/256
    noise=np.random.default_rng(42).standard_normal(x.shape)
    if stone:
        h=gaussian_filter(noise,4,mode='wrap')*9
        h=np.tanh(h*2)+noise*.11
    else:
        u=(x*5+np.floor(y*6)*.5)%1-.5
        v=(y*6+u*u*1.5)%1
        h=np.sin(v*pi)**.42*(1-u*u)+noise*.017
    dy,dx=np.gradient(h)
    normal=pic(127+127*unit(np.stack([-dx,-dy,np.ones_like(h)*.38],2)))
    tex=patina(out)
    skin,trim,lit,ivory=[Geo() for _ in range(4)]
    parts={
        out.mat('Basalt' if stone else 'Scales',pic((215+36*h[...,None])*np.ones(3)),.14,.6 if stone else .39,normal=normal,dual=True):skin,
        out.mat('Antique gold',tex,.68,.32,[.08,.031,.004],tint=[1,.52,.11]):trim,
        out.mat('Heart',tex,.1,.2,linear(glow),tint=linear(glow).tolist()):lit,
        out.mat('Enamel',tex,.06,.28):ivory}
    names=[];parents=[];bind=[];curves=[]
    weights={geo:[] for geo in parts.values()}
    def joint(label,pivot,parent,axis,amp,phase=0):
        names.append(label);bind.append(pivot);parents.append(parent)
        curves.append((axis,amp,phase))
        return len(names)-1
    def seal(j):
        for geo,w in weights.items():
            w.extend([j]*(geo.size-len(w)))
    def oval(g,c,r,col,tilt=0,n=16):
        a,b=np.meshgrid(np.linspace(0,tau,n+1),np.linspace(-pi/2,pi/2,n//2+1))
        p=np.stack([np.cos(a)*np.cos(b),np.sin(a)*np.cos(b),np.sin(b)],2)*r
        p=p@Rotation.from_euler('z',tilt).as_matrix().T
        g.grid(p+c,color=col)
    def plate(g,x,y,z,w,h,d,col=1,slope=0):
        path=arr([[-1,-.55],[-.65,-1],[.55,-1],[1,-.52],[1,.68],[.66,1],[-.65,1],[-1,.54]])*[w,h]
        path[:,1]+=slope*path[:,0]
        g.plaque(path,z,d,.76,col,(x,y))
    def jewel(x,y,z,w,h):
        for g,f,d in [(trim,1,0),(lit,.62,.105)]:
            g.plaque(arr([[0,-1],[1,0],[0,1],[-1,0]])*[w*f,h*f],z+d,.14,.56,origin=(x,y))
    root=joint('Breath',[0,0,0],-1,'x',.042)
    head=joint('Mask',[0,0,0],root,'y',.105,.7)
    if stone:
        plate(skin,0,0,-.91,1.24,1,1.66,dark)
        plate(trim,0,.24,.63,1.17,.77,.17)
        plate(skin,0,.22,.71,1.09,.73,.19,base)
        plate(skin,0,-.37,.86,.27,.54,.42,light)
    else:
        # Continuous skull with flared cheeks and a narrowing muzzle.
        rows=arr([[-1.42,.02,.02,0],[-1,.88,.71,0],[-.32,1.28,.97,0],[.26,1.31,.91,0],
                  [.79,1.13,.7,-.02],[1.06,.87,.49,-.13],[1.39,.76,.32,-.24],[1.57,.64,.26,-.23],[1.69,.035,.02,-.25]])
        zs=np.linspace(rows[0,0],rows[-1,0],30)
        pts=[]
        for z,(w,h,b) in zip(zs,CubicSpline(rows[:,0],rows[:,1:])(zs)):
            pts.append([[w*cos(a),b+h*sin(a),z] for a in np.linspace(0,tau,33)])
        skin.grid(pts,color=base)
        oval(ivory,(0,-.63,.93),(.8,.33,.68),'350d26')
        for s in (-1,1):
            oval(skin,(s*.4,-.17,1.5),(.32,.23,.2),light,s*.18)
            oval(ivory,(s*.43,-.14,1.66),(.116,.078,.055),'1b1423',s*.44,10)
            for k in range(4):
                x=.11+.147*k
                ivory.tube([[s*x,-.39,1.51-x*.23],[s*x,-.56,1.53-x*.23],[s*x*.95,-(.99 if k==3 else .66),1.43-x*.23]],[.118 if k==3 else .075,.065,.002],6,8,'fff3cf')
            for k in range(4):
                y=.13-.21*k
                skin.tube([[s*.82,y,.53],[s*1.22,y,.41],[s*(1.81-.12*k),y+.24-.13*k,-.23]],[.23,.235,.005],8,9,[light,base,dark,light][k],flat=.67)
    eyes=[]
    for s in (-1,1):
        for g,z,r,c in [(ivory,.87,(.525,.29,.247),'140e23'),(lit,1.035,(.37,.149,.143),1),(ivory,1.158,(.049,.132,.029),'1c1323')]:
            if g is lit: start_lit,start_iris=lit.size,ivory.size
            oval(g,(s*.665,.106,z),r,c,s*.32 if g!=ivory or z<1 else 0)
        oval(ivory,(s*.58,.156,1.17),(.041,.032,.018),'ffffff',0,8)
        eyes.append((s,start_lit,lit.size,start_iris,ivory.size))
        if stone:
            plate(skin,s*.73,.47,.86,.63,.21,.36,light,.33*s)
            plate(trim,s*.8,-.4,.74,.38,.26,.23,1,.42*s)
            for k in range(3):
                plate(skin,s*(.42+.32*k),.88,-.39,.148,.63-.13*k,.97,light)
        else:
            crest=[[.1,.22,1.04],[.58,.38,1.03],[1.08,.57,.72],[1.54,.95,.16]]
            skin.tube(arr(crest)*[s,1,1],[.065,.205,.226,.003],14,10,light,flat=.78)
            trim.tube((arr(crest)+[0,-.08,.124])*[s,1,1],[.03,.064,.079,.002],12,7)
            horn=[[.86,.52,.03],[1.27,1,-.28],[1.64,1.6,-.93],[1.49,2.1,-1.52]] if fire else [[.66,.58,0],[.91,1.04,-.23],[.81,1.45,-.58],[.62,1.62,-.69]]
            horn=arr(horn)*[s,1,1]
            ivory.tube(horn,[.35,.24,.124,.002],18,12,'fbe2b1' if fire else light,noise=.11)
            trim.tube(horn[:2],[.39,.367,.28,.315],8,12)
        for k in range(3):
            plate(trim,s*(.23+.16*k),.56+.156*k,.79-.17*k,.14,.22,.13,1,-s*.54)
    jewel(0,.66,.94,.33,.61)
    if sea:
        skin.tube([[0,.77,-.28],[0,1.77,-.11],[0,2.1,1.18],[0,1.7,1.49]],[.17,.108,.073,.054],18,9,light)
        oval(lit,(0,1.61,1.49),(.19,.235,.19),1)
        for s in [-1,1]:
            for k in range(2):
                path=arr([[.69,-.61,.64],[1.08,-1.23,.99],[1.21,-.91,1.55],[.97,-.39,1.91]])*[s,1,1]
                ivory.tube(path+[s*.31*k,.31*k,-.28*k],[.24,.17,.115,.002],14,9,'acefea')
    if stone:
        for s in [-1,1]:
            for k in range(3):
                trim.tube(arr([[1.25,-1.06,.54],[1.04,-1.36,.54],[1.52,-1.27,.54]])*[s,1,1]+[0,-k*.235,0],[.03,.054,.03],6,6)
    seal(head)
    jaw=joint('Jaw',[0,-.53,.32],head,'x',.065,.6)
    if stone:
        plate(skin,0,-.91,.02,.93,.34,1.06,base)
        for k in range(-2,3):
            plate(lit,k*.28,-.85,1.11,.045,.147,.05)
    else:
        oval(skin,(0,-.91,.9),(.82,.22,.79),light)
        oval(ivory,(0,-.76,1.19),(.525,.13,.43),'b62648')
        for k in range(-3,4):
            x=k*.136
            ivory.tube([[x,-.89,1.605],[x,-.69,1.59]],[.074,.003],3,7,'ffedd7')
        trim.tube([[-.74,-.86,1.12],[0,-1,1.67],[.74,-.86,1.12]],[.026,.067,.026],14,7)
    if jade:
        ivory.tube([[0,-.76,1.46],[0,-.85,1.97],[.11,-1.34,2.24]],[.08,.089,.056],12,8,'ef1f4a',flat=.5)
        for s in (-1,1):
            ivory.tube([[.11,-1.34,2.24],[.14+s*.17,-1.69,2.32]],[.056,.002],5,7,'fa2949')
    seal(jaw)
    if stone:
        plate(skin,0,-1.69,-1.78,1.98,1.25,1.89,dark)
        for s in [-1,1]:
            plate(skin,s*1.08,-1.53,-.42,.85,.58,.91,light,s*.32)
            for k in range(3):
                plate(skin,s*.72,-2.16-k*.28,-.38,.67-.09*k,.121,.68,base,s*.19)
        jewel(0,-1.84,.49,.59,.78)
    else:
        skin.tube([[0,0,-.62],[0,-.65,-1.39],[0,-1.68,-1.58],[0,-2.8,-1.93]],[.82,1.06,.83,.57],18,22,dark)
        for k in range(8):
            y=-.97-.227*k
            skin.tube([[-.74,y,-1],[0,y-.18,-.22-.097*k],[.74,y,-1]],[.076,.164,.076],10,7,light)
    seal(root)
    for s,side in [(-1,'L'),(1,'R')]:
        arm=joint('Shoulder'+side,[s*.8,-.52,-1],root,'z',s*(.31 if fire else .085))
        if stone:
            plate(skin,s*2.15,-.93,-1.62,1,.91,1.92,base)
            for k in range(3):
                plate(trim if k==1 else skin,s*(2.15+.09*k),-.5-.27*k,.29,.87,.115,.18,light if k!=1 else 1,s*-.25)
            jewel(s*2.32,-.85,.56,.27,.39)
            seal(arm)
            joint('Tip'+side,[s*2.34,-1.18,0],arm,'x',.17,s)
            plate(skin,s*2.51,-1.98,-.31,.84,.83,1.35,dark)
            for k in range(4):
                x=s*(1.88+k*.412)
                plate(skin,x,-1.84,.77,.193,.49,.59,light)
                plate(lit,x,-1.81,1.39,.045,.23,.04)
            plate(trim,s*2.49,-2.36,.9,.78,.096,.32)
        else:
            if fire:
                hub=arr([s*3.35,1.53,-1.41])
                tips=[[.75,-1.74,-2],[2.12,-2.01,-2.33],[3.62,-1.85,-2.4],[5.04,-1.49,-2.17],[6.26,-.74,-1.69]]
                skin.tube([[s*.6,-.65,-1],[s*1.98,.2,-1.74],hub],[.48,.26,.191],13,10,base)
                ivory.tube([hub,hub+[s*.18,.69,.19]],[.17,.003],6,9,'ffe8b1')
            else:
                hub=arr([s*.46,-.57,-1.23])
                tips=[]
                for k in range(13):
                    a=1.48-k*.244
                    r=2.27 if jade else (3.17 if k%2==0 else 2.45)
                    tips.append([.28+r*cos(a),-.56+r*sin(a),-1.42+.5*cos(a)])
            last=None
            for k,tip in enumerate(tips):
                end=arr(tip)*[s,1,1]
                def rib(t):
                    return hub+(end-hub)*t+sin(pi*t)*arr([s*.22,.48 if fire else .12,.25])
                path=arr([rib(t) for t in np.linspace(0,1,12)])
                if last is not None:
                    web=[];cols=[]
                    for j,(a,b) in enumerate(zip(last,path)):
                        row=[]
                        for f in np.linspace(0,1,7):
                            t=j/11
                            p=a+(b-a)*f
                            row.append(p+arr([0,.33 if fire else 0,-.17])*sin(pi*f)*t**3)
                            cols.append(linear(light if jade and j in [7,8] else base if j<10 else dark)*(.44+.59*sin(pi*f)))
                        web.append(row)
                    skin.grid(web,color=cols,reverse=s<0)
                skin.tube(path,[.145,.096,.012],11,7,light if sea else dark)
                (lit if sea else trim).tube(path[4:]+[0,0,.071],[.012,.051,.003],7,6)
                last=path
            if jade:
                oval(trim,(1.89*s,.15,-.65),(.49,.65,.16),1,s*.31)
                oval(ivory,(1.89*s,.15,-.51),(.397,.56,.13),dark,s*.31)
                jewel(1.89*s,.15,-.37,.23,.39)
            if sea:
                for k in range(3):
                    path=arr([[.91,-.41,.03],[1.56+k*.33,-.77,.5],[1.94+k*.34,-1.9,.94],[1.66+k*.44,-2.4,.74],[1.43+k*.37,-2.12,.34]])*[s,1,1]
                    skin.tube(path,[.22,.184,.135,.084,.004],19,10,base)
                    for t in np.linspace(.19,.82,6):
                        p=CubicSpline(np.linspace(0,1,5),path)(t)
                        oval(lit,p+[0,0,.15*(1-t)+.058],(.068,.063,.042),1,0,8)
            joint('Tip'+side,hub if fire else [1.58*s,-.6,-1],arm,'z',s*(.19 if fire else .063),-.89)
        seal(len(names)-1)
    # Socket stays rigid. The pupil follows the eyelid and can also look around.
    for s,a,b,c,d in eyes:
        side='L' if s<0 else 'R'
        pivot=[.665*s,.106,1.035]
        eye=joint('Eye'+side,pivot,head,'x',0)
        pupil=joint('Pupil'+side,pivot,eye,'x',0)
        weights[lit][a:b]=[eye]*(b-a)
        weights[ivory][c:d]=[pupil]*(d-c)
    out.mesh(name,parts)
    bind_skin(out,bind,names,parents)
    for part,geo in zip(out.g['meshes'][0]['primitives'],parts.values()):
        ids=np.zeros((geo.size,4),dtype='H')
        ids[:,0]=weights[geo]
        w=np.zeros(ids.shape)
        w[:,0]=1
        if not stone:
            for j in [4,6]:
                mask=ids[:,0]==j
                u=abs(geo.result()[0][mask,0])
                f=np.clip((u-(2.94 if fire else 1.24))/(1.32 if fire else .88),0,1)
                ids[mask,1]=j-1
                w[mask,0]=f
                w[mask,1]=1-f
        part['attributes'].update(JOINTS_0=out.accessor(ids,'H'),WEIGHTS_0=out.accessor(w))
    times=np.linspace(0,1.58 if fire else 2.2,33,dtype='f')
    inp=out.accessor(times)
    out.g['accessors'][inp].update(min=[0],max=[float(times[-1])])
    anim=dict(name='Veille',channels=[],samplers=[])
    for j,(axis,amp,phase) in enumerate(curves[:7]):
        q=Rotation.from_euler(axis,amp*np.sin(times[:,None]*tau/times[-1]+phase)).as_quat()
        anim['channels'].append(dict(sampler=j,target=dict(node=out.g['skins'][0]['joints'][j],path='rotation')))
        anim['samplers'].append(dict(input=inp,output=out.accessor(q)))
    out.g['animations']=[anim]
    out.save(name)

if __name__=='__main__':
    for i,name in enumerate(['serpent','golem','dragon','leviathan']):
        carve(i,name)
