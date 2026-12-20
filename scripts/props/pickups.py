"""Engraved sun discs and the six signs of the valley."""
from mesh import *
from PIL import ImageDraw
from scipy.ndimage import gaussian_filter

def coin_material(out,name,shade):
    n=384 if name=="coin" else 256
    y,x=(np.indices((n,n))+.5-n/2)/(.49*n)
    a=np.arctan2(-y,x)
    r=np.hypot(x,y)
    rng=np.random.default_rng(4332)
    scratch=gaussian_filter(rng.normal(size=r.shape),(1,8))
    def ring(R,w=.02):return np.clip((w-abs(r-R))*140,0,1)
    def flank(R,n,w):return np.clip((R-r)*80,0,1)*np.clip((w-abs((a*n+pi)%tau-pi))*9,0,1)
    bevel=ring(.93,.041)+.42*ring(.84,.018)+.57*ring(.66,.016)+.36*ring(.55)+ring(.45,.024)*.85
    bevel+=.92*(flank(.81,24,.34)-flank(.698,24,.34))
    bevel+=.84*(flank(.8,24,.77)-flank(.75,24,.77))
    bevel+=.62*(flank(.63,12,.14)-flank(.49,12,.14))
    # Graphic relief is baked. All lettering is constructed from paths.
    mask=Image.new("L",(n,n))
    draw=ImageDraw.Draw(mask)
    def path(pt):
        draw.polygon([((1+u*.88)*n/2,(1-v*.88)*n/2) for u,v in pt],fill=255)
    def stroke(pt,width=.095):
        draw.line([((1+u*.88)*n/2,(1-v*.88)*n/2) for u,v in pt],width=int(.44*n*width),fill=255,joint="curve")
    if name=="coin":
        diamond=np.abs(x)+.73*np.abs(y)
        shape=np.clip((.3-diamond)*60,0,1)*1.3+np.clip((.16-diamond)*10,0,1)
        shape+=np.clip((.24-np.maximum(np.abs(y)*1.6,np.abs(x)*.55))*80,0,1)*np.clip((diamond-.33)*85,0,1)
        bevel+=shape
    elif name=="magnet":
        stroke([(-.27,.34),(-.27,-.12),(-.23,-.27),(-.12,-.36),(.12,-.36),(.23,-.27),(.27,-.12),(.27,.34)],.155)
        for i in [-1,1]:stroke([(.27*i,.38),(.27*i,.46)],.16)
    elif name=="shield":path([(0,-.47),(-.25,-.25),(-.35,.04),(-.35,.32),(0,.44),(.35,.32),(.35,.04),(.25,-.25)])
    elif name=="boost":path([(-.07,-.48),(.34,.08),(.09,.08),(.23,.48),(-.05,.48),(-.34,-.08),(-.065,-.08)])
    elif name=="double":
        stroke([(-.38,.115),(-.1,-.16)]);stroke([(-.38,-.16),(-.1,.115)])
        stroke([(-.02,.16),(.055,.242),(.22,.242),(.275,.18),(.275,.114),(-.012,-.2),(-.012,-.245),(.328,-.245)],.097)
    elif name=="star":
        path([(sin(pi*i/5)*(.5 if i%2==0 else .22),cos(pi*i/5)*(.5 if i%2==0 else .22)) for i in range(10)])
    elif name=="gem":
        path([(0,.49),(.28,.11),(0,-.49),(-.28,.11)])
        for k in [-1,1]:path([(k*.38,.24),(k*.45,.09),(k*.31,-.1)])
    sign=arr(mask)/255.
    bevel+=sign*2
    patina=.4*np.sin(a*4+.9*r)+.27*np.cos(a*2-1)+.32*np.sin(r*110)
    noise=rng.normal(size=r.shape)
    gray=1+.14*patina+.032*noise+.23*scratch
    h=gaussian_filter(bevel,1.8)+.065*scratch
    dy,dx=np.gradient(h)
    normal=unit(np.stack([-dx*5,dy*5,np.ones_like(r)],axis=2))
    occl=gaussian_filter(h,3.8)-h
    light=np.clip(.76+bevel*.38+(normal[...,0]*.37+normal[...,1]*.83)*.45-occl*.7,.43,1.46)*gray
    color=np.array([240.,146.,40.])
    gold=light[...,None]*color
    gold[...,1]+=np.maximum(0,(light-1.)*76)
    gold[...,2]+=np.maximum(0,(light-1.09)*223)
    if name!="coin":
        cut=r<.705
        gem=arr(shade)[None,None,:]*(light[...,None]+.17)
        gem=gem*.84+(sign[...,None]*[250,251,228])
        gold[cut]=gem[cut]
    base=pic(gold)
    return out.mat("Sceau_"+name,base,.68 if name=="coin" else .45,.32,
                   [.62,.43,.24] if name=="coin" else [.68,.68,.68],
                   pic((normal+1)*127.5),.72)

def bake():
    out=Glb()
    for name,color in dict(coin=None,gem=[0,197,124],magnet=[230,13,51],shield=[15,151,248],boost=[245,79,6],double=[157,39,232],star=[222,150,10]).items():
        mat=coin_material(out,name,color)
        g=Geo()
        if name=="coin":
            prof=[(0,-.03),(.194,-.03),(.23,-.028),(.25,-.04),(.266,-.038),(.275,-.028),(.275,.028),(.266,.038),(.25,.04),(.23,.028),(.194,.03),(0,.03)]
            g.spin(prof,n=36,radial=True)
        else:
            prof=[(0,-.125),(.194,-.105),(.277,-.051),(.31,-.052),(.334,-.076),(.35,-.054),(.35,.054),(.334,.076),(.31,.052),(.277,.051),(.194,.105),(0,.125)]
            g.spin(prof,n=12,radial=True)
            for i in range(6):
                a=tau*(i+.5)/6
                rot=arr([[cos(a),sin(a)],[-sin(a),cos(a)]])
                path=arr([(.27,0),(.338,-.047),(.456,0),(.338,.047)])@rot
                g.plaque(path,-.022,.052,.63)
        out.mesh(name,{mat:g})
    out.save('pickups')

if __name__=="__main__":bake()
