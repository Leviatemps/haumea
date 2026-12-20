"""CC0 source material retrieval. Run from the temporary directory used for obstacles.py."""
from pathlib import Path
import hashlib, subprocess, json

def get(url,path,md5=None):
    if not Path(path).exists():
        Path(path).parent.mkdir(exist_ok=True,parents=True)
        subprocess.run(["curl","-A","EchoesAssetPipeline/1.0","--retry","2","-fsSL",url,"-o",path],check=True)
    if md5 and hashlib.md5(Path(path).read_bytes()).hexdigest()!=md5:
        raise RuntimeError(f"Unexpected checksum {path}, review upstream version")
    
def fetch(name,model=False,detail="1k"):
    index=name+".json"
    get("https://api.polyhaven.com/files/"+name,index)
    spec=json.load(open(index))["gltf"][detail]['gltf']
    if model: get(spec['url'],name+".gltf",spec['md5'])
    for path,entry in spec['include'].items():
        if model or 'nor_gl' in path or 'diff' in path or 'arm_' in path:
            get(entry['url'],path,entry['md5'])

if __name__=="__main__":
    fetch("rock_moss_set_01",True,"2k")
    fetch("mossy_sandstone")
    fetch("bark_brown_02")
