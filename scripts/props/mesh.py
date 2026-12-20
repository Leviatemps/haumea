"""Small indexed surface authoring library. Coordinates metres, Y up, face +Z."""
import json,struct,io
import numpy as np
from PIL import Image
from math import *
from pathlib import Path
from scipy.interpolate import CubicSpline

DEST=Path(__file__).resolve().parents[2]/'public/assets/models'
DEST.mkdir(exist_ok=True,parents=True)
arr=np.asarray

def unit(v):
    return v / np.maximum(1e-10,np.linalg.norm(v,axis=-1,keepdims=True))

def linear(hexrgb):
    return (np.array(list(bytes.fromhex(hexrgb)))/255.)**2.2

def pic(a):
    return Image.fromarray(np.uint8(np.clip(a,0,255)))

def tangents(pos,uv,n,idx):
    # Area-weighted tangents, orthogonally projected onto each vertex tangent plane.
    p=pos[idx]
    tex=uv[idx]
    dx=p[:,1]-p[:,0];dy=p[:,2]-p[:,0]
    a,b=(tex[:,1]-tex[:,0]).T
    c,d=(tex[:,2]-tex[:,0]).T
    det=a*d-b*c
    weight=np.linalg.norm(np.cross(dx,dy),axis=1)*np.sign(det)
    tangent=np.zeros_like(n)
    bitangent=np.zeros_like(n)
    for result,raw in [(tangent,dx*d[:,None]-dy*b[:,None]),(bitangent,dy*a[:,None]-dx*c[:,None])]:
        np.add.at(result,idx.ravel(),np.repeat(unit(raw)*weight[:,None],3,axis=0))
    tangent=tangent-(tangent*n).sum(axis=1,keepdims=True)*n
    bad=np.linalg.norm(tangent,axis=1)<1e-8
    tangent[bad]=np.cross(n[bad],np.eye(3)[np.argmin(abs(n[bad]),axis=1)])
    tangent=unit(tangent)
    sign=np.where((np.cross(n,tangent)*bitangent).sum(axis=1)>0,1,-1)
    return np.column_stack((tangent,sign))

class Glb:
    def __init__(self):
        self.data=bytearray()
        self.g=dict(asset=dict(generator="Echoes • Ateliers du soleil",version="2.0"),scene=0,scenes=[{'nodes':[]}],buffers=[],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[])
    def push(self,key,item):
        self.g[key].append(item)
        return len(self.g[key])-1
    def buffer(self,b):
        off=len(self.data)
        self.data+=b
        self.data+=b'\0'*(-len(b)%4)
        return self.push('bufferViews',dict(buffer=0,byteOffset=off,byteLength=len(b)))
    def accessor(self,x,typ='f',is_pos=False):
        x=np.ascontiguousarray(x,dtype=typ)
        attr=dict(bufferView=self.buffer(x.tobytes()),componentType={'H':5123,'f':5126,'B':5121}[typ],count=len(x),type='SCALAR' if x.ndim==1 else f'VEC{x.shape[1]}')
        if is_pos:
            attr.update(min=x.min(axis=0).tolist(),max=x.max(axis=0).tolist())
        if typ=='B': attr.update(normalized=True)
        return self.push('accessors',attr)
    def tex(self,img,quality=88):
        if type(img)==dict: return img
        b=io.BytesIO()
        img.convert('RGB').save(b,'JPEG',quality=quality,subsampling=0,optimize=True)
        source=self.push("images",dict(bufferView=self.buffer(b.getvalue()),mimeType="image/jpeg"))
        return dict(index=self.push("textures",dict(source=source)))
    def mat(self,name,color,metal=0,rough=.7,emission=None,normal=None,nscale=1,orm=None,tint=None,dual=False):
        tex=self.tex(color)
        pbr=dict(baseColorTexture=tex,metallicFactor=metal,roughnessFactor=rough)
        if tint is not None:pbr['baseColorFactor']=[*tint,1]
        m=dict(name=name,pbrMetallicRoughness=pbr,doubleSided=dual)
        if normal is not None:m.update(normalTexture=dict(**self.tex(normal),scale=nscale))
        if orm is not None:
            arm=self.tex(orm)
            pbr.update(metallicRoughnessTexture=arm)
            m.update(occlusionTexture=arm)
        if emission is not None:m.update(emissiveFactor=list(emission),emissiveTexture=tex)
        return self.push('materials',m)
    def mesh(self,name,surfaces):
        tris=0
        parts=[]
        for mat,geo in surfaces.items():
            pos,uv,col,indices,normals=geo.result()
            tris+=len(indices)
            attrs={'POSITION':self.accessor(pos,is_pos=True),'NORMAL':self.accessor(normals),'TEXCOORD_0':self.accessor(uv)}
            if col.min()<.999:attrs['COLOR_0']=self.accessor(np.column_stack([np.clip(np.round(col*255),0,255),np.full(len(col),255)]),'B')
            if "normalTexture" in self.g["materials"][mat]:
                attrs["TANGENT"]=self.accessor(tangents(pos,uv,normals,indices))
            assert len(pos)<65535
            assert indices.max()<len(pos) and indices.min()>=0 and len(normals)==len(uv)==len(pos)
            parts.append(dict(attributes=attrs,indices=self.accessor(indices.flatten(),'H'),material=mat))
        mesh=self.push('meshes',dict(name=name,primitives=parts))
        self.g['scenes'][0]['nodes'].append(self.push('nodes',dict(name=name,mesh=mesh)))
        print(name,tris,'tris')
    def save(self,name):
        self.g['buffers']=[dict(byteLength=len(self.data))]
        for mesh in self.g['meshes']:
            for part in mesh['primitives']:
                for k,v in {**part['attributes'],'indices':part['indices']}.items():
                    self.g['bufferViews'][self.g['accessors'][v]['bufferView']]['target']=34963 if k=='indices' else 34962
        j=json.dumps(self.g,separators=(',',':'),ensure_ascii=False).encode()
        j+=b' '*(-len(j)%4)
        b=struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(self.data),len(j),b'JSON')+j+struct.pack('<I4s',len(self.data),b'BIN\0')+self.data
        (DEST/(name+".glb")).write_bytes(b)

class Geo:
    def __init__(self):
        self.parts=[]
        self.size=0
    def add(self,pos,idx,uv=None,color=1.,normals=None,reverse=False):
        pos=arr(pos).reshape(-1,3)
        idx=arr(idx).reshape(-1,3)
        if reverse:idx=idx[:,::-1]
        if normals is None:
            t=pos[idx]
            n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
            nz=np.linalg.norm(n,axis=1)>1.e-10
            idx=idx[nz]
            normals=np.zeros(pos.shape)
            np.add.at(normals,idx.flatten(),np.repeat(n[nz],3,axis=0))
            normals=unit(normals)
            normals[np.linalg.norm(normals,axis=-1)<.01]=[0,0,1]
        if uv is None:uv=np.stack((pos[:,0]+.37*pos[:,2],-pos[:,1]-.23*pos[:,2]),axis=1)
        if isinstance(color,str): color=linear(color)
        self.parts.append((pos,arr(uv).reshape(-1,2),np.broadcast_to(color,pos.shape),idx+self.size,normals))
        self.size+=len(pos)
    def result(self):
        return [np.concatenate(a) for a in zip(*self.parts)]
    def grid(self,p,uv=None,color=1.,reverse=False):
        m,n,_=arr(p).shape
        idx=(np.arange(m-1)[:,None]*n+np.arange(n-1)).reshape(-1,1)
        self.add(p,idx+[0,1,n+1,0,n+1,n],uv,color,reverse=reverse)
    def plaque(self,path,z,d,bevel=.85,color=1.,origin=(0,0)):
        # outline is ccw, centred on plaque; slightly sloped bevel and raised front
        xy=arr(path)
        center=np.mean(xy,axis=0)
        pts=np.vstack([xy,xy[0]])-center
        base=center+arr(origin)
        side=[[[*(p*s+base),z+v*d] for p in pts] for v,s in [(0,.98),(.72,1),(1,bevel)]]
        self.grid(side,color=color)
        self.add([(*base,z+d*1.05)]+side[-1],[[0,i+1,i+2] for i in range(len(xy))],color=color)
        self.add([(*base,z)]+side[0],[[0,i+2,i+1] for i in range(len(xy))],color=color)
    def spin(self,profile,n=16,center=(0,0,0),color=1,radial=False,phase=0):
        # Profile (radius,z), increasing z. 
        a=np.arange(n+1)*tau/n+phase
        r,z=arr(profile).T
        x,y=np.outer(r,np.cos(a)),np.outer(r,np.sin(a))
        pos=np.stack([x,y,np.broadcast_to(z[:,None],x.shape)],axis=2)
        uv=np.stack([.5+.49*x/max(r),.5-.49*y/max(r)],axis=2) if radial else None
        self.grid(pos+center,uv,color=color)
    def tube(self,path,radius,steps=12,sides=8,color=1,uvScale=1,noise=0,flat=1):
        cs=CubicSpline(np.linspace(0,1,len(path)),path)
        t=np.linspace(0,1,steps+1)
        points=cs(t)
        tangent=unit(cs(t,1))
        axis=arr([1.,0.,0.]) if abs(tangent[0,0])<.9 else arr([0.,1.,0.])
        a=np.linspace(0,tau,sides+1)
        rows=[]
        coords=[]
        rad=np.interp(t,np.linspace(0,1,len(radius)),radius)
        travel=np.cumsum(np.linalg.norm(np.diff(points,axis=0,prepend=points[0:1]),axis=1))
        for i,k in enumerate(tangent):
            b=unit(np.cross(k,axis))
            axis=np.cross(b,k)
            local=rad[i]*(1+noise*(.56*np.sin(a*5+t[i]*3)+.58*np.cos(3*a-t[i]*5)))
            rows.append(points[i]+np.outer(np.cos(a)*local,axis)+np.outer(np.sin(a)*local,b*flat))
            coords.append(np.stack([a*max(radius),np.full_like(a,-travel[i])],axis=1)*uvScale)
        self.grid(rows,coords,color=color)
