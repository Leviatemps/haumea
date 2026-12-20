"""Bake seamless moss, eroded rock and patinated metal from CC0 scans. python scripts/ruins/textures.py /path/to/cache"""
import numpy as np
from pathlib import Path
import urllib.request, json, hashlib, sys, concurrent.futures
from PIL import Image
cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
base = Path(__file__).resolve().parents[2]/'public/assets/models/ruins'
base.mkdir(exist_ok=True,parents=True)
def get(url):
    request = urllib.request.Request(url,headers={'User-Agent':'EchoesGameAssetResearch/1.0'})
    with urllib.request.urlopen(request,timeout=40) as fd: return fd.read()
def source(k):
    specs=json.loads(get('https://api.polyhaven.com/files/'+k))
    data={}
    for channel in ['Diffuse','nor_gl','arm']:
        source=specs[channel]['2k']['jpg']
        path=cache/Path(source['url']).name
        if not path.exists(): path.write_bytes(get(source['url']))
        assert hashlib.md5(path.read_bytes()).hexdigest()==source['md5']
        data[channel]=np.array(Image.open(path),np.float32)/255
    return data
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    rock,moss=pool.map(source,['rock_boulder_cracked','concrete_moss'])
def save(key,col,size=1024,quality=84):
    im=Image.fromarray(np.uint8(np.clip(col*255,0,255)))
    im.resize((size,size),Image.Resampling.LANCZOS).save(base/(key+'.jpg'),quality=quality, optimize=True)
def grey(col):
    return col.mean(2)[:,:,None]
def sat(col): return np.clip(col,0,1)
def blend(first,last,mask): return first+(last-first)*mask
def tint(color):return np.array(color,np.float32)
rockbase=grey(rock['Diffuse'])
cracked=1-rock['arm'][:,:,:1]
# Use the moss itself to define a periodic, multiscale stain mask.
stain=sat((moss['Diffuse'][:,:,1:2]-.32)*9+(rockbase-.62)*2+cracked*2-.25)
beige=sat((rockbase-.5)*1.12+.62)*tint([1.13,1.055,.94])
greens=moss['Diffuse']*tint([1.15,1.43,1.05])
save('pierre',blend(beige,greens,stain)*(1-cracked*.6),size=2048,quality=78)
save('pierre_n',blend(rock['nor_gl'],moss['nor_gl'],stain),quality=88)
orm=blend(rock['arm'],moss['arm'],stain)
orm[:,:,1]=sat(orm[:,:,1]*.6+.38)
orm[:,:,2]=0
save('pierre_orm',orm,quality=84)
wear=sat(.46+cracked*1.6-rockbase*.75+stain*.8)
gold=sat((1.2*rockbase+.21)*tint([1.34,.9,.42]))
save('laiton',blend(gold,rockbase*tint([.27,.65,.55]),wear*.7),512)
save('laiton_n',moss['nor_gl'],512)
save('laiton_orm',np.concatenate((1-cracked,sat(.25+wear*.64),.8-wear*.7),axis=2),512)
