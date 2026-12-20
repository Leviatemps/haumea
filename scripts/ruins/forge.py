"""Echoes | generate sun dynasty architecture in Blender 4.3.
blender -b --factory-startup --python scripts/ruins/forge.py
All dimensions are metres. x is lateral, z vertical, d towards the camera.
"""
import bpy
import math, random, struct, json, sys, os
from math import sin, cos, pi, tau
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parents[2]/'public/assets/models'
stone=(0,1,1,1)
limestone=(0,1.15,1.05,.86)
slate=(0,.26,.33,.32)
shadow=(0,.085,.12,.12)
moss=(0,.32,.49,.21)
gold=(1,1,1,1)
aged=(1,.67,.48,.36)
jade=(2,.09,.98,.89)
blue=(0,.055,.52,.45)
def tint(material,factor):return material[:1]+tuple(c*factor for c in material[1:])
def add(rings,m=stone,caps=True,ao=None):
    """Sweep shaped rings, varying tone and contact shadow with position."""
    n=len(rings[0]); first=len(v)
    mult=random.uniform(.78,1.01) if m[0]==0 else 1
    for i,ring in enumerate(rings):
        for j,p in enumerate(ring):
            v.append(p)
            oc=mult*(ao[i] if ao else 1.)
            colors.append(tuple(min(1.,k*oc) for k in m[1:])+(1.,))
        if i:
            a=first+(i-1)*n
            for j in range(n):
                b=a+(j+1)%n
                faces.append((a+j,b,b+n,a+j+n))
                mats.append(m[0])
    if caps:
        faces.extend([tuple(reversed(range(first,first+n))),tuple(range(len(v)-n,len(v)))])
        mats.extend([m[0],m[0]])
def rect(w,l,c):
    a=w/2;b=l/2;c=min(c,a*.96,b*.96)
    return [(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]
def tier(x,z,d,levels,m=stone,chip=.0):
    """Coursed ashlar. Randomly broken corners persist over the course profile."""
    ring=[]
    corner=[(random.uniform(-chip,chip),random.uniform(-chip,chip)) for _ in range(8)]
    for h,w,l,c,*args in levels:
        ring.append([(x+a+u,b-d+t,z+h) for (a,b),(u,t) in zip(rect(w,l,c),corner)])
    add(ring,m,ao=[level[4] if len(level)>4 else 1 for level in levels])
def block(x,z,d,w,h,l,m=stone,b=.045,c=.1,chip=.0):
    b=min(h*.34,b,l*.2,w*.18)
    profile=[(0,w-b*2,l-b*2,c,.42),(b,w,l,c,.77),(h-b,w,l,c,1),(h,w-b*2,l-b*2,c,1)]
    if h < .17:profile.pop(1)
    tier(x,z,d,profile,m,chip)
def disc(x,z,d,profile,m,n=24,h=1):
    ring=[]
    for depth,r,*_ in profile:
        ring.append([(x+r*cos(tau*i/n),-d-depth,z+r*h*sin(tau*i/n)) for i in range(n)])
    add(ring,m,ao=[a[2] if len(a)>2 else 1 for a in profile])
def area(p):return sum(x*b-a*y for (x,y),(a,b) in zip(p,p[1:]+p[:1]))
def carving(x,z,d,p,h,m,bevel=.04):
    if area(p)<0:p=p[::-1]
    cx=sum(a for a,b in p)/len(p);cy=sum(b for a,b in p)/len(p)
    def ring(dep,size):return [(x+cx+(a-cx)*size,-d-dep,z+cy+(b-cy)*size) for a,b in p]
    rings=[ring(0,1),ring(h*(1-min(1,bevel*2)),1),ring(h,1-bevel)] if bevel else [ring(0,1),ring(h,1)]
    add(rings,m,ao=[.41,.84,1] if bevel else [.5,1])
def diamond(x,z,d,w,h,b,m):
    carving(x,z,d,[(-w,0),(0,h),(w,0),(0,-h)],b,m,.16)
def rosette(x,z,d,r,n=16):
    def D(profile,mat,k=n*2):disc(x,z,d,[(a*r,b*r) for a,b in profile],mat,k)
    D([(-.32,1.02),(.02,1.04),(.08,1.01)],slate)
    D([(.06,.96),(.10,.945),(.12,.935)],gold)
    D([(.108,.9),(.14,.886)],blue)
    D([(.135,.81),(.18,.79),(.19,.775)],gold)
    D([(.163,.74),(.20,.74)],shadow)
    for i in range(n):
        t=tau*i/n
        def petal(p,depth,thick,m):
            carving(x,z,d+depth*r,[(r*(a*cos(t)-b*sin(t)),r*(a*sin(t)+b*cos(t))) for a,b in p],r*thick,m,.12)
        petal([(.34,0),(.46,.057),(.69 if i%2 else .75,0),(.46,-.057)],.19,.08,gold if i%2==0 else aged)
        petal([(.80,0),(.85,.055),(.90,0),(.85,-.055)],.13,.05,jade if i%4==0 else gold)
    D([(.164,.355),(.25,.36),(.28,.334)],gold)
    D([(.257,.294),(.30,.29)],blue)
    D([(.282,.238),(.34,.195),(.39,.115),(.402,.056)],jade)
    diamond(x,z,d+.402*r,r*.053,r*.088,.026*r,gold)
def mask(x,z,d,r,detail=True):
    """Rain deity. Nose and jaw shaped with tapered sections, sweeping brows, inset jade eyes."""
    def carve(p,h,m,depth=0,b=.07):
        carving(x,z,d+depth*r,[(a*r,t*r) for a,t in p],r*h,m,b)
    def roundel(a,t,y,profile,m,n=16):
        disc(x+a*r,z+t*r,d+y*r,[(u*r,v*r) for u,v in profile],m,n)
    def cut(levels,m):
        add([[(x+a*r*w,-d-(y+b*dep)*r,z+t*r) for a,b in rect(2,2,c)] for t,w,y,dep,c in levels],m)
    cut([(-1.03,.22,.21,.23,.51),(-.98,.40,.22,.32,.65),(-.72,.63,.24,.31,.7),(-.15,.84,.25,.36,.55),(.41,.78,.28,.35,.42),(.76,.64,.20,.27,.25)],stone)
    for s in [-1,1]:
        def half(p,*args):carve([(s*a,b) for a,b in p],*args)
        half([(.62,-.54),(.89,-.30),(1.08,.12),(.85,.36),(.64,.19)],.32,slate,.1)
        roundel(s*.88,-.22,.28,[(0,.162),(.17,.18),(.22,.157)],gold)
        roundel(s*.88,-.22,.50,[(0,.13),(.017,.115)],blue)
        roundel(s*.88,-.22,.52,[(0,.075),(.032,.068)],gold,8)
        half([(.11,.074),(.31,-.15),(.55,-.08),(.627,.106),(.44,.16)],.141,shadow,.501)
        half([(.11,.032),(.285,-.058),(.47,-.021),(.53,.052),(.35,.069)],.046,jade,.64,.15)
        half([(.032,.081),(.15,.193),(.74,.298),(.617,.13),(.27,.088),(.106,.022)],.19,limestone,.55,.13)
        half([(.20,-.27),(.40,-.15),(.69,-.042),(.57,-.39),(.332,-.517)],.151,stone,.455,.165)
        half([(.58,-.50),(.69,-.24),(.64,-.058),(.744,.023),(.74,-.267),(.58,-.62)],.067,aged,.465,.05)
        if detail:
            for j in range(3):
                half([(.72,.19+j*.15),(.815,0+j*.14),(1.3-j*.04,.75+j*.22),(.97,.56+j*.22)],.10,gold if j==2 else blue,.18-j*.08)
    cut([(-.392,.119,.62,.109,.68),(-.324,.205,.65,.19,.59),(-.26,.196,.65,.22,.57),(-.104,.097,.638,.146,.49),(.121,.122,.583,.163,.41)],limestone)
    carve([(-.354,-.59),(-.21,-.475),(0,-.483),(.21,-.475),(.354,-.59),(0,-.662)],.088,shadow,.53)
    carve([(-.354,-.575),(-.11,-.44),(0,-.467),(.11,-.44),(.354,-.575),(0,-.554)],.121,stone,.52)
    carve([(-.32,-.60),(0,-.59),(.32,-.60),(.155,-.697),(-.155,-.697)],.137,limestone,.50)
    for h,w,m,dep in [(.22,1.,slate,.125),(.29,.95,gold,.06),(.34,.88,blue,.15),(.49,1.,aged,.055),(.545,.94,slate,.07)]:
        block(x,z+h*r,d+.24*r,2*w*r,dep*r,.913*r,m,.022*r,.12*r)
    diamond(x,z+.381*r,d+.69*r,.235*r,.317*r,.07*r,gold)
    diamond(x,z+.381*r,d+.75*r,.127*r,.184*r,.08*r,jade)
    if detail:
        for i in range(-4,5):
            if i:diamond(x+i*.18*r,z+.42*r,d+.68*r,.061*r,.079*r,.05*r,gold)
        for i in range(-4,5):
            t=i*.18
            a=.21-.014*abs(i)
            carve([(t-.08,.54),(t*1.35-a*.4,1.27-.10*abs(i)),(t*1.32,1.39-.11*abs(i)),(t*1.35+a*.4,1.27-.10*abs(i)),(t+.08,.54)],.206,limestone if i%2 else slate,.17)
            diamond(x+t*1.28*r,z+(.91-abs(i)*.055)*r,d+.35*r,.074*r,.244*r,.083*r,gold)
def pinnacle(x,z,d,r):
    for i in range(4):
        w=r*(1.46-i*.238)
        level=z+.37*r*i
        tier(x,level,d,[(0,w,w,.17*r,.54),(.31*r,w-.19*r,w-.19*r,.15*r),(.35*r,w,w,.16*r),(.41*r,w-.04*r,w-.04*r,.16*r)],limestone if i%2 else stone)
    tier(x,z+1.50*r,d,[(0,.67*r,.67*r,.13*r),(.38*r,.39*r,.39*r,.19*r),(.59*r,.51*r,.51*r,.18*r),(.71*r,.427*r,.427*r,.18*r),(1.45*r,.03*r,.03*r,.012*r)],aged)
def ivy(x,z,d,reach,width,side=1,scale=1):
    """Asymmetric trailing creepers with curling, folded leaves on exposed cornices."""
    seed=random.uniform(0,tau)
    def p(t):
        sway=(.82*sin(t*4+seed)+.18*sin(t*17+2*seed))
        return Vector((x+width*sway, -d-.085*sin(t*6+t**2)+.32*max(0.,1-t*6), z-reach*t))
    n=max(6,int(reach*4))
    # mesh section for the exposed root, tapered along the length
    add([[tuple(p(j/n)+Vector((sin(k*tau/4),cos(k*tau/4),0))*(1.1-j/n)*.021*scale) for k in range(4)] for j in range(n+1)],moss)
    for i in range(int(reach*13/scale)):
        t=random.random()
        f=min(n-1,int(t*n))
        a=p(f/n).lerp(p((f+1)/n),t*n-f)
        angle=side*random.uniform(.26,1.37)*(-1 if i%2 else 1)
        l=random.uniform(.12,.29)*(1.12-.46*t)*scale
        tilt=random.uniform(-.91,.73)
        axis=Vector((sin(angle)*cos(tilt),sin(tilt),-cos(angle)*cos(tilt)))*l
        cross=axis.cross(Vector((0,1,-.35))).normalized()*.325*l
        # ridge, tip and folded margins
        k=a+axis*.46
        leaf=[a,a+axis*.13-cross*.58,k-cross,a+axis*1.14+Vector((0,.23*l,-.14*l)),k+cross,a+axis*.13+cross*.58,k+Vector((0,-.076*l,0))]
        j=len(v)
        color=random.choice([(.12,.42,.04),(.22,.51,.048),(.47,.68,.054),(.056,.274,.073)])
        for ix,b in enumerate(leaf):
            v.append(tuple(b))
            colors.append(tuple(c*(1.54 if ix==6 else .63 if ix==0 else .97) for c in color)+(1.,))
        for q in range(6):
            faces.append((j+q,j+(q+1)%6,j+6))
            mats.append(0)
def patina(me,shape):
    """Diffuse occlusion bake. Integrate visibility over a cosine-weighted hemisphere, concentrating on nearby crevices."""
    from mathutils.bvhtree import BVHTree
    from mathutils.noise import noise_vector
    tree=BVHTree.FromPolygons(v,faces)
    seed=Vector((68.382,1.027,3.319))
    up=Vector((0,0,1))
    rays=[]
    for i in range(24):
        r=math.sqrt((i+.5)/24)
        a=i*2.39996323
        rays.append(Vector((r*cos(a),r*sin(a),math.sqrt(1-r*r))))
    for idx,vert in enumerate(me.vertices):
        point=vert.co
        normal=vert.normal
        rotation=up.rotation_difference(normal)
        aperture=0
        for ray in rays:
            origin=point+normal*.018
            hit=tree.ray_cast(origin,rotation@ray,1.53)
            if hit[-1]!=None: aperture+=1-hit[-1]/1.53
        val=max(.434,1.01-.919*aperture/len(rays))
        c=colors[idx]
        stain=noise_vector(point*.68+seed)[0]+.48*noise_vector(point*3.47+seed)[0]
        if max(c[:3])-min(c[:3])<.263:
            mossamount=min(.88,max(0,stain*1.7+.12-max(0,point[2])*.044))
            val*=1-mossamount*.16
            c=(c[0]*(1-mossamount*.59),c[1]*(1-mossamount*.20),c[2]*(1-mossamount*.77),1.)
        colors[idx]=tuple(min(1.,x*val) for x in c[:3])+(1.,)

def gate():
    """Large sunrise portal. Path opening 6.7 m wide, 6.1 m high."""
    for s in (-1,1):
        x=s*5.12
        block(x,-.79,0,3.54,1.71,4.2,stone,.125,.4,.055)
        block(x,.92,0,3.41,.245,4.12,slate,.056,.39,.027)
        block(x,1.16,0,3.48,.185,4.26,aged,.04,.32)
        tier(x,1.34,0,[(0,3.48,4.17,.41),(.42,3.10,3.86,.34),(.60,3.14,3.90,.34)],limestone,.043)
        for i in range(5):
            block(x,1.93+i*.725,0,3.02,.746,3.77-.055*i,stone,.06,.22,.043)
        for i in (-1,1):
            # raised stela on each tower
            px=x+i*1.18
            tier(px,1.74,1.807,[(0,.49,.5,.13),(1.13,.53,.47,.12),(3.46,.43,.37,.075)],slate,.01)
            block(px,2.01,2.016,.215,2.8,.071,aged,.018,.02)
            for k in range(5):
                diamond(px,2.21+.57*k,2.044,.126,.172,.051,blue if k%2 else gold)
        # chiseled radial halo and the tablet of each guardian
        diamond(x,3.675,1.743,1.421,1.861,.167,slate)
        diamond(x,3.675,1.901,1.132,1.654,.092,aged)
        diamond(x,3.675,1.977,1.092,1.556,.073,blue)
        mask(x,3.81,1.876,1.24,False)
        for k in [-1,0,1]:
            diamond(x+k*.32,2.403+.17*abs(k),2.042,.112,.29,.089,gold)
        for k in range(3):
            block(x,5.435+.186*k,0,3.02+k*.192,.192,3.84+k*.194,[slate,aged,stone][k],.038,.246)
        # petroglyphs along the moss-covered foundation
        for k in range(-2,3):
            u=x+k*.521
            diamond(u,.491,2.079,.243,.29,.085,slate)
            diamond(u,.491,2.157,.19,.228,.045,stone if abs(k)==1 else aged)
        # buttresses around the sides
        for i in range(3):
            h=5.1-1.10*i
            px=x+s*(2.14+i*1.265)
            for k in range(5-i):
                block(px,-.83+k*(h+.83)/(5-i),0,1.37,(h+.83)/(5-i),3.12-.07*k,stone,.075,.216,.054)
            block(px,h,0,1.57,.412,3.33,slate,.084,.162,.04)
            block(px,h+.4,0,1.492,.129,3.21,aged,.027,.257)
        # corbels on the gateway ceiling
        for k in range(3):
            block(x-s*(.72+.236*k),5.24+.269*k,0,1.671,.29,3.645+.117*k,[stone,slate,stone][k],.054,.182,.014)
        # triangular recess, ornamental inset on the inside of the portal
        for k in [-1,0,1]:
            Y=k*.903
            for dep,a,b,mat in [(1.502,.39,.78,slate),(1.56,.312,.676,gold),(1.598,.244,.59,blue),(1.659,.131,.264,jade)]:
                rings=[[(x-s*(dep+j),Y+da,3.58+db) for da,db in [(a,0),(0,b),(-a,0),(0,-b)][::(-s)]] for j in (0,.081)]
                add(rings,mat)
    block(0,5.99,0,14.215,.31,4.29,slate,.085,.347)
    block(0,6.292,0,14.38,.152,4.317,gold,.04,.237)
    block(0,6.44,0,14.21,.911,4.06,blue,.09,.19)
    for s in (-1,1):
        for i in range(8):
            x=s*(2.091+i*.604)
            diamond(x,6.866,2.019,.31,.405,.169,limestone)
            diamond(x,6.866,2.175,.233,.296,.074,aged)
            diamond(x,6.866,2.248,.103,.155,.029,jade if i%3==0 else shadow)
        for k in range(5):
            # winged corners surrounding altar disc
            x=s*(2.76+.73*k)
            z=7.878
            carving(x,z,1.51,[(s*a,b) for a,b in [(-.367,-.08),(-.32,.68-k*.09),(.18,.478-k*.09),(.394,-.08)]],.53,slate,.13)
    for z,w,h,l,m in [(7.32,14.24,.174,4.32,aged),(7.464,14.92,.293,4.638,limestone),(7.75,14.65,.161,4.396,slate)]:
        block(0,z,0,w,h,l,m,.046,.258)
    # central stepped sanctuary
    for i in range(5):
        w=9.11-1.18*i
        z=7.897+i*.831
        block(0,z,0,w,.664,3.42-.26*i,stone,.065,.227,.049)
        block(0,z+.629,0,w+.264,.226,3.681-.26*i,slate if i%2 else limestone,.055,.18)
    for s in (-1,1):
        block(s*5.902,7.88,0,2.37,.79,3.632,stone,.083,.32)
        block(s*5.902,8.65,0,2.61,.221,3.74,slate,.052,.25)
        pinnacle(s*5.902,8.856,0,1.404)
        for k in range(5):
            # wings inlaid as beaten gold relief
            x=2.26+(.13*k)
            z=7.408+.579*k
            carving(0,z,1.805,[(s*a,b) for a,b in [(1.22,-.187),(1.77,.265),(5.774-k*.613,1.136),(5.142-k*.633,.389)]],.45,slate,.08)
            carving(0,z,2.244,[(s*a,b) for a,b in [(1.51,-.079),(1.93,.176),(5.554-k*.614,.948),(5.06-k*.614,.457)]],.114,gold if k%2==0 else aged,.101)
    rosette(0,8.426,2.52,2.483,24)
    pinnacle(0,12.024,0,1.224)
    for s in (-1,1):pinnacle(s*2.186,11.233,0,.652)
    # Shed vines from the side returns and upper cornice.
    for p in [(-8.67,4.59,1.67,2.67,.208), (-8.56,4.61,1.68,1.90,.13),
              (7.534,5.51,1.72,2.773,.24), (7.221,5.53,1.69,1.514,.24),
              (7.81,5.53,1.69,1.12,.14), (-4.221,6.32,2.18,1.14,.229),
              (-4.416,6.29,2.17,1.82,.131), (3.448,6.19,2.22,1.73,.11),
              (-5.984,7.734,2.34,2.43,.25),(-6.202,7.68,2.34,1.304,.19),
              (-6.423,7.74,2.33,1.80,.325),(4.36,7.72,2.27,.915,.073),
              (4.11,7.62,2.32,1.212,.189),(2.391,10.05,2.245,1.91,.15),
              (-1.14,12.05,1.365,2.38,.276)]:
        ivy(*p,scale=1.34)
def pillar():
    """Octagonal votive pillar with a lacquered central shaft and cracked drums."""
    block(0,-.55,0,1.82,.782,1.82,stone,.069,.17,.036)
    block(0,.224,0,1.65,.251,1.65,slate,.044,.18,.016)
    tier(0,.47,0,[(0,1.65,1.65,.19,.75),(.29,1.426,1.426,.211),(.37,1.486,1.486,.2),(.51,1.394,1.394,.173)],stone,.027)
    for i in range(7):
        a=1.27-i*.019
        block(0,.959+i*.667,0,a,.684,a,stone,.047,.232,.029)
    for i in range(4):
        angle=i*pi/2
        # ritual frieze, repeated on each face
        start=len(v)
        diamond(0,3.16,.562,.41,1.69,.097,slate)
        diamond(0,3.16,.643,.347,1.434,.057,gold)
        diamond(0,3.16,.695,.287,1.29,.032,blue)
        for j in range(3):
            diamond(0,2.609+j*.536,.723,.112,.23,.041,gold)
        for j in range(start,len(v)):
            x,y,z=v[j]
            v[j]=(x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z)
    for i in range(2):
        z=.962+i*4.169
        for dz,w,h,mat in [(0,1.38,.13,aged),(.13,1.32,.251,blue),(.37,1.374,.116,gold)]:
            block(0,z+dz,0,w,h,w,mat,.028,.204)
    tier(0,5.58,0,[(0,1.134,1.134,.2,.77),(.138,1.327,1.327,.2),(.31,1.595,1.595,.2),(.44,1.67,1.67,.17)],stone,.027)
    block(0,6.02,0,1.83,.24,1.83,slate,.045,.112,.021)
    block(0,6.249,0,1.84,.093,1.84,aged,.02,.157)
    block(0,6.34,0,1.672,.317,1.672,limestone,.069,.232,.036)
    pinnacle(0,6.645,0,.495)
    ivy(-.429,6.30,.96,2.33,.143,scale=.89)
    ivy(-.6,6.32,.93,1.57,.108,scale=.82)
    ivy(.67,1.43,.609,.95,.12,scale=.78)
def idol():
    block(0,-.643,0,4.53,1.31,3.25,slate,.118,.41,.095)
    block(0,.566,0,4.264,.231,3.103,aged,.05,.22,.02)
    tier(0,.79,0,[(0,4.28,3.11,.26),(.49,3.86,2.98,.375),(.594,3.676,2.713,.42)],stone,.044)
    tier(0,1.38,-.16,[(0,3.76,2.698,.45,.58),(.41,3.65,2.594,.59),(1.26,2.71,2.25,.592),(2.31,3.67,2.63,.69),(3.144,3.54,2.61,.65),(3.61,2.61,2.39,.51)],slate,.049)
    mask(0,3.698,.451,2.045)
    for i in (-1,1):
        for j in range(3):
            diamond(i*(.45+j*.292),1.81+j*.134,1.126,.184,.324,.117,gold if j%2==0 else blue)
        rosette(1.43*i,1.895,1.187,.595,8)
    block(0,4.743,-.4,4.122,.45,3.084,stone,.056,.287,.02)
    block(0,5.152,-.72,3.613,.394,2.507,slate,.094,.21)
    block(0,5.54,-.84,2.892,.441,2.135,limestone,.102,.159,.05)
    rosette(0,5.564,1.549,.614,10)
    ivy(1.44,4.89,1.983,1.59,.131)
    ivy(1.65,4.9,1.957,.84,.111)
    ivy(-1.58,1.35,1.59,1.29,.11)
def temple():
    """Distant stepped temple and processional stairway."""
    for i in range(9):
        z=-1.24+i*2.46
        w=35.1-i*2.56
        tier(0,z,0,[(0,w,w,.623,.46),(1.83,w-1.74,w-1.74,.746), (2.062,w-.73,w-.73,.738),(2.451,w-.73,w-.73,.73)],stone,.117)
        block(0,z+2.42,0,w-1.35,.143,w-1.35,slate,.035,.68,.054)
        for s in (-1,1):
            for k in range(1+max(0,3-i//2)):
                x=s*(5.32+k*3.23)
                tier(x,z,w*.5-.426,[(0,2.465,1.926,.16,.51),(2.406,2.07,1.236,.14)],slate)
                diamond(x,z+1.226,w*.5-.05,.72,.957,.461,limestone)
            block(3.757*s,z,w*.5+.68,1.24,2.949,2.823,slate,.133,.107)
        for j in range(5):
            block(0,z+j*.492,w*.5+1.233-j*.261,6.38,.555,2.156,limestone,.086,.173)
    for s in (-1,1):
        for k in range(4):
            px=s*(15.44-2.56*k)
            pz=1.208+4.92*k
            block(px,pz,-2,3.536,2.61,3.411,stone,.147,.26)
            pinnacle(px,pz+2.58,-2,2.368)
    block(0,20.86,0,12.42,5.83,10.17,stone,.135,.29)
    for i in range(-2,3):
        block(2.41*i,20.94,5.042,1.267,5.02,1.46,slate,.115,.201)
        diamond(2.41*i,23.62,5.757,.46,1.943,.257,aged)
    for i in range(3):
        block(0,26.06+i*.56,0,13.16-i*.68,.611,11.794-i*.69,[slate,aged,stone][i],.091,.23)
    rosette(0,26.43,6.18,2.37,12)
    pinnacle(0,27.783,0,4.167)
    for s in (-1,1):pinnacle(s*4.173,27.782,0,2.315)
def materialize(path):
    """Reference shared PBR maps across GLBs and keep the normal scale adjustable."""
    data=path.read_bytes()
    n,=struct.unpack_from('<I',data,12)
    model=json.loads(data[20:20+n])
    rest=data[20+n:]
    model['images']=[dict(uri='ruins/'+name+'.jpg') for name in ['pierre','pierre_n','pierre_orm','laiton','laiton_n','laiton_orm']]
    model['textures']=[dict(source=i) for i in range(len(model['images']))]
    for mat in model['materials']:
        index={'Calcaire':0,'Or':3,'Jade':0}[mat['name']]
        mat['pbrMetallicRoughness']=dict(baseColorTexture=dict(index=index),metallicRoughnessTexture=dict(index=index+2),metallicFactor=1,roughnessFactor=1)
        mat['occlusionTexture']=dict(index=index+2,strength=.72)
        mat['normalTexture']=dict(index=index+1,scale=.65 if index==0 else .31)
        if mat['name']=='Jade':
            mat['pbrMetallicRoughness']['roughnessFactor']=.45
            mat['emissiveFactor']=[.055,.926,.725]
            mat['emissiveTexture']=dict(index=0)
        mat.pop('doubleSided',None)
    output=json.dumps(model,separators=(',',':')).encode('utf-8')
    output+=b' '*(-len(output)%4)
    header=struct.pack('<4sIII4s',b'glTF',2,20+len(output)+len(rest),len(output),b'JSON')
    path.write_bytes(header+output+rest)
    print(path,[(entry['name'],entry.get('emissiveFactor')) for entry in model['materials']],model['meshes'][0]['primitives'][0]['attributes'])
def build(shape):
    global v,faces,mats,colors
    v,faces,mats,colors=[],[],[],[]
    name=shape.__name__
    random.seed('echoes'+name)
    shape()
    me=bpy.data.meshes.new(name)
    me.from_pydata(v,[],faces)
    me.update()
    obj=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    for name_m in ['Calcaire','Or','Jade']:
        mat=bpy.data.materials.get(name_m) or bpy.data.materials.new(name_m)
        mat.use_backface_culling=True
        me.materials.append(mat)
    layer=me.color_attributes.new(name='patina',type='BYTE_COLOR',domain='POINT')
    patina(me,shape)
    for i,c in enumerate(colors):
        layer.data[i].color=c
    me.color_attributes.active_color_index=0
    uv=me.uv_layers.new(name='Grain')
    for f,m in zip(me.polygons,mats):
        f.material_index=m
        # Box projection follows the dominant face axis for each carved surface.
        axis=max(range(3),key=lambda j:abs(f.normal[j]))
        hor,vert=[(1,2),(0,2),(0,1)][axis]
        scale=(1/5.5 if shape!=temple else 1/10) if not m else 1/1.76
        for line in f.loop_indices:
            p=me.vertices[me.loops[line].vertex_index].co
            uv.data[line].uv=p[hor]*scale,p[vert]*scale
    me.calc_loop_triangles()
    print(name,len(v),len(me.loop_triangles))
    path=out/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_vertex_color='ACTIVE',export_animations=False,export_cameras=False,export_lights=False)
    materialize(path)
    obj.select_set(False)
bpy.ops.wm.read_factory_settings(use_empty=True)
for part in (gate,pillar,idol,temple):build(part)
