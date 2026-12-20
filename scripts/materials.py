"""Run in project root with Pillow and basisu 1.16 on PATH. Optional first argument is the local Poly Haven data cache."""
from pathlib import Path
import urllib.request as req, json,subprocess,sys
from PIL import Image
cache=Path(sys.argv[1] if len(sys.argv)>1 else '.poly')
cache.mkdir(exist_ok=True)
dst=Path('public/assets/textures')
def fetch(url,file):
 if not file.exists():
  file.write_bytes(req.urlopen(req.Request(url,headers={'User-Agent':'EchoesGameAssetStudy/1.0'}),timeout=45).read())
 return file
for name,short in [('monastery_stone_floor','slate'),('mossy_sandstone','wall'),('mossy_cobblestone','moss'),('cliff_side','cliff'),('rough_wood','planks'),('forest_ground_05','soil')]:
 meta=json.loads(fetch('https://api.polyhaven.com/files/'+name,cache/(name+'.json')).read_text())
 def img(key,res='1k'):
  return Image.open(fetch(meta[key][res]['jpg']['url'],cache/(name+'_'+(key if res=='1k' else res)+'.jpg')))
 dim=1024 if short in ['slate','moss','wall'] else 512
 img('nor_gl').convert('RGB').resize((dim,dim)).save(dst/(short+'-n.jpg'),quality=88)
 ao=img('AO').convert('L').resize((512,512))
 rough=img('Rough').convert('L').resize((512,512))
 Image.merge('RGB',(ao,rough,Image.new('L',ao.size))).save(dst/(short+'-arm.jpg'),quality=90)
 if short!='slate': img('Diffuse').convert('RGB').save(dst/(short+'.jpg'),quality=89)
 else:
  png=cache/'slate.png'
  img('Diffuse','2k').convert('RGB').save(png)
  subprocess.run(['basisu','-ktx2','-q','190','-comp_level','1','-mipmap','-max_threads','2','-file',str(png),'-output_file',str(dst/'slate.ktx2')],check=True)
