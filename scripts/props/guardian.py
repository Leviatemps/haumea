"""The Plumage Keeper. A weighted, articulated serpent with overlapping feather fans.
The sculpt lives in +Z-facing object space; in bind pose the pearl is at the origin.
"""
from mesh import *
from obstacles import patina
from scipy.spatial.transform import Rotation

def sculpt():
    out=Glb()
    tex=patina(out)
    mats=[out.mat("Peau de malachite",tex,.33,.41,tint=[.79,.94,.87]),
          out.mat("Masque martelé",tex,.74,.3,[.105,.045,.009],tint=[1,.52,.094]),
          out.mat("Sceau vivant",tex,.18,.26,[.03,1,.81],tint=[.12,1,.93])]
    skin,gold,flame=Geo(),Geo(),Geo()
    # Broad skull tapering into a long curled, flowing body.
    rows=[
        (-2.82,-.15,-.13,.004,.004),(-2.7,-.04,-.23,.063,.046),(-2.45,.16,-.28,.084,.093),
        (-2.23,.28,-.37,.115,.124),(-1.9,.26,-.27,.138,.152),(-1.7,.16,-.12,.176,.175),
        (-1.35,-.1,.035,.21,.206),(-1.12,-.22,.056,.241,.24),(-.85,-.16,-.01,.28,.266),
        (-.58,0,-.045,.332,.29),(-.22,0,-.034,.385,.354),(.015,0,.033,.445,.425),
        (.175,0,.076,.443,.397),(.291,0,.11,.383,.308),(.37,0,.077,.297,.219),
        (.485,0,.029,.298,.146),(.568,0,.006,.262,.111),(.621,0,.014,.194,.079),(.645,0,.011,.094,.051),(.648,0,.01,.001,.001)]
    z,x,y,w,h=arr(rows).T
    curve=CubicSpline(z,arr([x,y,w,h]).T)
    def surface(depth,a,puff=0):
        xx,yy,ww,hh=curve(depth)
        c,s=cos(a),sin(a)
        return arr([xx+(ww+puff)*copysign(abs(c)**.88,c),yy+(hh+puff)*copysign(abs(s)**.88,s),depth])
    xz=np.linspace(-2.82,.645,59)
    angles=np.linspace(0,tau,29)
    pts=[[surface(t,a) for a in angles] for t in xz]
    cols=[linear("073737") if sin(a)>-.43 else linear("376c5c") for a in angles]
    skin.grid(pts,color=np.tile(cols,(len(xz),1)))
    # Raised layered scales. Two side rows alternate with the gold dorsal seam.
    for i,t in enumerate(np.linspace(-2.6,-.36,17)):
        for j in range(10):
            a=(.5*(i%2)+j)*tau/10
            width=.347
            p=[]
            for dz,dr,b in [(-.09,.016,.06),(-.04,.024,.84),(.015,.017,1),(.083,.002,.61),(.097,.0,.13)]:
                p.append([surface(t+dz,a+width*k*b,dr*(1-.64*k**2)) for k in (-1,0,1)])
            c=['345348','368977','0c6a5e','167866','1aa286'][j%5] if sin(a)>.0 else '78916d'
            if j in [0,5] and i%3==2:gold.grid(p)
            else:skin.grid(p,color=c,reverse=True)
    def feather(start,tip,width,sweep,shade,detail=True):
        # Cambered, slightly split vane; raised rachis and contrasting distal tip.
        start,tip=arr(start),arr(tip)
        side=unit(np.cross(tip-start,[0,0,1]))
        levels=[0,.17,.4,.69,.88,1]
        p=[]
        c=[]
        for i,v in enumerate(levels):
            a=start+v*(tip-start)+sin(pi*v)*arr(sweep)
            w=width*[.23,.79,1,.82,.39,.01][i]
            row=[]
            for k in [1,0,-1]:
                row.append(a+w*side*k+[0,0,w*.51*(1-abs(k))])
                c.append(linear(shade)*(.57+.43*min(1,v*2)) if v<.88 else linear("ffad3e" if detail else "57dec1"))
            p.append(row)
        skin.grid(p,color=c,reverse=True)
        skin.grid(arr(p)-[0,0,.011],color=arr(c)*.72,reverse=False)
        if detail:gold.tube([r[1] for r in p[:-1]],[.018,.012,.002],4,4)
    for k in [-1,1]:
        # Full wings fan to either side and backwards, lower secondaries overlap.
        for j in range(13):
            v=j/12
            reach=(1.03+.77*(v**.86))*(1+.064*sin(v*pi*2))
            feather([k*(.22+.2*v),-.23+.5*v,-.16],[k*reach,-.79+1.6*v,-.85+.21*v],.13,[k*.115,.08,.115],['007a77','0d6963','228f76'][j%3])
        for j in range(11):
            v=j/10
            feather([k*.17,-.26+.54*v,-.014],[k*(.72+.65*v),-.673+1.39*v,-.36],.122,[k*.045,.072,.118],['1c7860','249973','489f77'][j%3],False)
        for j in range(7):
            v=j/6
            feather([k*.16,-.21+.53*v,.083],[k*(.52+.47*v),-.53+1.12*v,-.113],.138,[k*.06,.064,.128],['073935','114c46'][j%2])
        for j in range(3):
            feather([k*.23,.18,.02],[k*(.29+.17*j),1-.169*j,-.23],.113,[k*.08,.05,.056],['e24f1b','e78d2b','088573'][j])
        feather([k*.046,.24,.14],[k*.127,.94,-.093],.123,[k*.035,.02,.07],"108677")
        # Horns and rings.
        horn=[[.317,.225,.046],[.511,.337,.122],[.608,.568,.17],[.53,.81,.132],[.505,.853,.093]]
        gold.tube(arr(horn)*[k,1,1],[.155,.123,.082,.036,.001],17,10,noise=.094)
        gold.tube(arr([[.485,.277,.118],[.508,.316,.122],[.53,.354,.126]])*[k,1,1],[.143,.161,.136],4,12)
        # Eye sockets and temple inlays.
        def crest(g,path,z,d,shade=1):
            q=arr(path)*[k,1]
            if np.sum(np.cross(np.column_stack((q,np.zeros(len(q)))),np.roll(np.column_stack((q,np.zeros(len(q)))),1,axis=0))[:,2])>0:q=q[::-1]
            g.plaque(q,z,d,.79,color=shade)
        crest(gold,[(.079,.176),(.248,.119),(.398,.194),(.484,.402),(.339,.338),(.166,.281)],.164,.194)
        crest(skin,[(.079,.176),(.198,.054),(.327,.078),(.402,.228),(.403,.29),(.196,.228)],.204,.177,"13131a")
        crest(flame,[(.117,.166),(.202,.104),(.293,.121),(.358,.22),(.271,.199)],.285,.117)
        crest(gold,[(.107,.194),(.245,.242),(.356,.275),(.437,.382),(.308,.347),(.123,.306)],.307,.11)
        crest(gold,[(.238,.073),(.292,-.111),(.37,-.251),(.458,-.096),(.465,.213),(.32,.058)],.041,.277)
        crest(skin,[(.304,.014),(.377,-.139),(.424,-.07),(.425,.109),(.364,.024)],.217,.118,"1b6354")
        # Slim vertically split pupil.
        crest(skin,[(.22,.115),(.237,.164),(.222,.198),(.206,.159)],.395,.015,"04252b")
        # Nostrils and articulated ivory fangs.
        crest(skin,[(.056,.059),(.093,-.012),(.143,.013),(.158,.065)],.601,.054,"171015")
        for i in range(3):
            v=i/3
            a=arr([[.205,-.031,.528-.216*v],[.224,-.149,.544-.228*v],[.19,-.337+.19*v,.511-.223*v],[.165,-.405+.236*v,.426-.196*v]])*[k,1,1]
            skin.tube(a,[.075-i*.012,.065-i*.01,.03,.002],9,9,color="f6de97")
            gold.tube(a[:2],[.071,.081-i*.011,.062],5,8)
        for j in range(3):
            skin.tube([[k*(.058+j*.054),-.051,.56],[k*(.052+j*.047),-.132,.563],[k*(.052+j*.054),-.169,.536]],[.041,.024,.002],5,7,color='fce5a4')
        # Beard plumes hanging behind the jaw.
        for i in range(4):
            feather([k*(.125+.066*i),-.15,.003],[k*(.082+.173*i),-.91+.121*i,.1],.126,[k*.085,.011,.084],['1b6960','237f67','379474','d95624'][i])
        for i in range(3):
            feather([-.03,-.198,-2.62],[k*(.15+.095*i)-.22,-.027-i*.122,-3.15+.06*i],.056,[k*.056,.015,.029],"31a98f",False)
    # Floating crown with the keeper's eye.
    for shape,z,d,g in [([[-.17,.392],[0,.661],[.17,.392],[.087,.162],[0,.061],[-.087,.162]],.09,.331,gold),
                           ([[0,.249],[.083,.413],[0,.559],[-.083,.413]],.302,.159,flame)]:
        g.plaque(shape[::-1] if g is gold else shape,z,d,.76)
    # Lower jaw is a separate skin cluster, pivot just behind oral opening.
    skin.tube([[0,-.193,.061],[0,-.269,.174],[0,-.326,.371],[0,-.326,.506],[0,-.321,.552]],[.241,.258,.234,.18,.002],11,16,color="135346",flat=.32)
    gold.tube([[0,-.246,.061],[0,-.315,.174],[0,-.364,.371],[0,-.364,.506],[0,-.359,.532]],[.238,.254,.234,.18,.002],11,16,flat=.315)
    skin.tube([[0,-.107,.131],[0,-.186,.234],[0,-.217,.308],[0,-.263,.429],[0,-.285,.476]],[.23,.225,.188,.105,.032],9,14,color="491320",flat=.46)
    skin.tube([[0,-.231,.25],[0,-.248,.361],[0,-.255,.487]],[.09,.15,.002],6,9,color="c9294a",flat=.49)
    for i in range(7):
        x=(i-3)*.045
        skin.tube([[x,-.32,.481],[x,-.263,.483],[x,-.221,.461]],[.031,.022,.003],4,6,color="f7e9be")
    chunks=dict(zip(mats,[skin,gold,flame]))
    out.mesh("Keeper",chunks)
    rig(out,chunks)
    out.save("guardian")

def rig(out,chunks):
    # All rest transforms are translations. Joint quaternions are sampled over one breath.
    bind=[[0,0,0],[.28,.09,-.16],[-.28,.09,-.16],[1,.09,-.16],[-1,.09,-.16],[0,-.16,.112],[0,0,-.58],[0,0,-1.47],[0,0,-2.28]]
    names=['KeeperPivot','WingL','WingR','ArcL','ArcR','Jaw','Tail0','Tail1','Tail2']
    parents=[-1,0,0,1,2,0,0,6,7]
    bind_skin(out,bind,names,parents)
    for part,geo in zip(out.g["meshes"][0]["primitives"],chunks.values()):
        verts=geo.result()[0]
        ids=[]; weights=[]
        for x,y,z in verts:
            u=abs(x)
            h=int(x<0)
            a,b,w=0,0,0.
            if z<-.61 and u<.66:
                a,b,w=(0,6,(-z-.61)*1.6) if z>-1.27 else (6,7,(-z-1.27)*1.46) if z>-2.12 else (7,8,(-z-2.12)*1.35)
            elif z<.074 and u>.31:
                a,b,w=(0,1+h,(u-.31)*3.25) if u<.92 else (1+h,3+h,(u-.92)*2.12)
            elif z>.085 and y<-.149 and u<.254:
                a,b,w=0,5,(-y-.15)*6.37
            w=max(0,min(w,1.))
            ids.append([a if w<1 else 0,b if w>0 else 0,0,0]);weights.append([1-w,w,0,0])
        part["attributes"].update(JOINTS_0=out.accessor(ids,'H'),WEIGHTS_0=out.accessor(weights))
    times=np.linspace(0,1.32,25)
    t=times*tau/times[-1]
    inputs=out.accessor(times)
    out.g['accessors'][inputs].update(min=[0],max=[float(np.float32(times[-1]))])
    anim=dict(name="Veille",channels=[],samplers=[])
    curves=[('x',.049*np.sin(t)),('z',.48*np.sin(t)),('z',-.48*np.sin(t)),('z',.27*np.sin(t-1.02)),('z',-.27*np.sin(t-1.02)),('x',.162*np.sin(t+.71)+.071),('y',.145*np.sin(t)),('y',.274*np.sin(t-1.3)),('y',.33*np.sin(t-2.2))]
    for i,(axis,angles) in enumerate(curves):
        output=out.accessor(Rotation.from_euler(axis,angles.reshape(-1,1)).as_quat())
        anim['channels'].append(dict(sampler=i,target=dict(node=joints[i],path='rotation')))
        anim['samplers'].append(dict(input=inputs,output=output,interpolation="LINEAR"))
    out.g['animations']=[anim]




def bind_skin(out,bind,names,parents):
    inv=[]
    joints=[]
    for i,b in enumerate(bind):
        p=parents[i]
        t=arr(b)-arr(bind[p]) if p>=0 else arr(b)
        j=out.push("nodes",dict(name=names[i],translation=t.tolist()))
        joints.append(j)
        if p>=0:out.g["nodes"][joints[p]].setdefault("children",[]).append(j)
        else:out.g['scenes'][0]['nodes'].append(j)
        matrix=np.eye(4,dtype='f')
        matrix[3,:3]=-arr(b)
        inv.append(matrix)
    acc=out.push('accessors',dict(bufferView=out.buffer(arr(inv).tobytes()),componentType=5126,count=len(inv),type='MAT4'))
    out.g['skins']=[dict(joints=joints,skeleton=joints[0],inverseBindMatrices=acc)]
    out.g['nodes'][0]['skin']=0

if __name__=="__main__":sculpt()
