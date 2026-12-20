"""Retarget Quaternius clips to the dressed base rig, preserving model-space deltas."""
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R
import struct,json,sys

def read(path):
    b = Path(path).read_bytes()
    size = int.from_bytes(b[12:16], 'little')
    return json.loads(b[20:20+size]), bytearray(b[28+size:])

def write(path,j,b):
    js = json.dumps(j,separators=(',',':')).encode('utf-8')
    js+= b' ' * (-len(js) % 4)
    header = struct.pack('<4s3I4s',b'glTF',2,28+len(js)+len(b),len(js),b'JSON')
    Path(path).write_bytes(header + js + struct.pack('<I4s',len(b),b'BIN\0') + b)

def array(j,b,k):
    a=j['accessors'][k]
    v=j['bufferViews'][a['bufferView']]
    i=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(b,dtype='<f4',count=a['count']*{'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']],offset=i).reshape(a['count'],-1)

def bind(data):
    parents={}
    world={}
    def visit(i,parent=None):
        d=data['nodes'][i]; name=d['name']
        parents[name]=parent
        world[name]=world.get(parent,R.identity()) * R.from_quat(d.get('rotation',[0,0,0,1]))
        for c in d.get('children',[]): visit(c,name)
    for root in data['scenes'][0]['nodes']:visit(root)
    return world,parents

clips=['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Jump_Land','Jump_Start','Jump_Loop','Slide_Start','Slide_Loop','Slide_Exit','Roll','Hit_Chest','Death01','NinjaJump_Idle_Loop','Yes']

def pack(path):
    j,b=read('costume.glb')
    palette=json.loads(Path("palette.json").read_text())
    palette['MI_Hair_1']=[.135,.065,.037,1]
    for mat in j["materials"]:
        if mat["name"] in palette:mat["pbrMetallicRoughness"]["baseColorFactor"]=palette[mat["name"]]
    target,_=bind(j); j['animations']=[]
    nodes={n['name']:i for i,n in enumerate(j['nodes'])}
    def add(data):
        data = np.asarray(data,dtype='<f4')
        acc = dict(bufferView=len(j['bufferViews']),componentType=5126,count=len(data),type={1:"SCALAR",3:"VEC3",4:"VEC4"}[data.shape[1]])
        if data.shape[1]==1: acc.update(min=[float(data.min())],max=[float(data.max())])
        j['bufferViews'].append(dict(buffer=0,byteOffset=len(b),byteLength=data.nbytes))
        b.extend(data.tobytes()); j['accessors'].append(acc)
        return len(j['accessors'])-1
    for lib in [1,2]:
        src,raw=read(f'UAL{lib}_Standard.glb')
        source,parents=bind(src)
        delta={k:source[k].inv()*target[k] for k in source.keys()&target.keys()}
        for clip in src['animations']:
            name=clip['name']
            if name not in clips: continue
            dst=dict(name=name,samplers=[],channels=[])
            times={}
            for ch in clip['channels']:
                key=src['nodes'][ch['target']['node']]['name']
                prop=ch['target']['path']
                if key not in nodes or prop=='scale' or prop=='translation' and key!='pelvis':continue
                sampler=clip['samplers'][ch['sampler']]
                arr=array(src,raw,sampler['output']).astype(float)
                t=array(src,raw,sampler['input'])
                if prop=='rotation':
                    if 'leaf' in key:continue
                    arr=(delta.get(parents[key],R.identity()).inv()*R.from_quat(arr)*delta[key]).as_quat()
                    for i in range(1,len(arr)):
                        if np.dot(arr[i-1],arr[i])<0: arr[i]*=-1
                else:
                    print(name, t[-1],arr.min(0).round(3),arr.max(0).round(3))
                    arr[:,2]*=1.069
                    # Contact offsets measured on the dressed mesh in Blender at 30 Hz.
                    lifts={
                        'Idle_Loop':[(0,-.015)],
                        'Sprint_Loop':[(0,-.015),(2,-.017),(4,.003),(5,-.02),(10,-.015),(12,-.017),(14,.003),(15,-.02),(20,-.015)],
                        'Slide_Start':[(0,0),(4,-.01),(7,.055),(10,.079)],
                        'Slide_Loop':[(0,.079)],
                        'Slide_Exit':[(0,.079),(5,.066),(9,0),(11,-.02),(15,0)],
                        'Death01':[(0,-.015),(19,-.015),(24,.015),(27,.075),(30,.085),(33,.19),(40,.157)],
                        'Roll':[(0,-.02),(10,0),(14,.05),(18,.16),(20,.226),(22,.05),(24,.03),(26,-.016)],
                        'Jump_Land':[(0,.026),(3,-.03),(12,-.03),(20,0)],
                    }.get(name,[(0,0)])
                    arr[:,2]+=np.interp(t[:,0]*30,*zip(*lifts))
                const=np.max(np.abs(arr-arr[0]))<.001
                if const: arr=arr[:1]; t=t[:1]
                tk=t.tobytes()
                if tk not in times: times[tk]=add(t)
                dst['channels'].append(dict(sampler=len(dst['samplers']),target=dict(node=nodes[key],path=prop)))
                dst['samplers'].append(dict(input=times[tk],output=add(arr),interpolation='LINEAR'))
            j['animations'].append(dst)
    j['buffers'][0]['byteLength']=len(b)
    write(path,j,b)

if __name__=='__main__': pack(sys.argv[1])
