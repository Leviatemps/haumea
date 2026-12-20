"""Reconstitue les fichiers de travail CC0 de Quaternius en local."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlretrieve
from urllib.parse import quote

REPO = "NafisRayan/Animate-Rigged-Humanoid-No-Blender"
REVISION = "5821923af517ac5fdc82505faa92a0d575fc1b1a"
def get(pair):
    remote, path = pair
    if not Path(path).exists():
        url = f'https://raw.githubusercontent.com/{REPO}/{REVISION}/'+quote(remote)
        print(url)
        urlretrieve(url, path)

base = "Universal Base Characters[Standard]/"*2
body = base + "Base Characters/Godot - UE/"
hair = base + "Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/"
files = [(base+'License_Standard.txt','License_Standard.txt')]
for i in [1,2]:
    lib = ('Universal Animation Library'+(' 2' if i==2 else '')+'[Standard]/')*2
    file=f"UAL{i}_Standard.glb"
    files.extend([(lib+'Unreal-Godot/'+file, file), (lib+'License.txt',f'UAL{i}_License.txt')])
for name in ['Superhero_Male_FullBody.gltf','Superhero_Male_FullBody.bin','T_Eye_Brown.png','T_Eye_Normal.png','T_Superhero_Male_Dark.png','T_Superhero_Male_Normal.png','T_Superhero_Male_Roughness.png','T_Hair_1_BaseColor.png','T_Hair_1_Normal.png','T_Hair_2_BaseColor.png','T_Hair_2_Normal.png']:
    files.append((body+name,name))
for name in ['Eyebrows_Regular','Hair_Beard','Hair_SimpleParted']:
    for ext in ['.bin','.gltf']:
        files.append((hair+name+ext,name+ext))
with ThreadPoolExecutor(5) as pool:
    list(pool.map(get, files))
