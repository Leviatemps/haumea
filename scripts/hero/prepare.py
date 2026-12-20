"""Bake tileable thread structure, weathering and tangent-space textiles."""
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
import shutil
for name in ['T_Hair_1_Normal','T_Eye_Normal']:
    shutil.copyfile(name+'.png',name+'_png.png')

rng=np.random.default_rng(954)
n=512
y,x=np.mgrid[:n,:n]*np.pi/2
def noise(s):
    a=gaussian_filter(rng.normal(size=(n,n)),s,mode='wrap')
    return a/a.std()
thread=np.sin(x)*np.cos(y)+.5*np.sin(x+y)
wear=noise(36)*8+noise(9)*5+noise(2)*4
value=np.clip(217+wear+thread*15+noise(0)*10,0,255)
Image.fromarray(value.astype(np.uint8)).convert('RGB').save('thread.png')
rough=np.clip(190-wear-thread*12-noise(.5)*8,0,255)
Image.fromarray(np.stack([rough,rough,rough],axis=-1).astype(np.uint8)).save('rough.png')
h=thread*.19 + noise(1)*.14+noise(0)*.05
normal=np.stack([np.roll(h,-1,1)-np.roll(h,1,1),np.roll(h,1,0)-np.roll(h,-1,0),np.ones_like(h)],-1)
normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
Image.fromarray((127.5+127.5*normal).astype(np.uint8)).save('normal.png')
# Cross-grain leather and crack traces; periodic so seams stay unobtrusive.
grain=noise(.68)*.12+noise(4)*.035+noise(.2)*.07
vein=np.maximum(.0,1-7*np.abs(noise(5)))**1.8
scratch=np.maximum(.0,1-20*np.abs(noise(15)))**1.5*np.maximum(0,noise(45))
grain-=vein*.12+scratch*.27
hide=213+noise(54)*11+noise(10)*8+grain*43-vein*25-scratch*68
Image.fromarray(np.clip(hide,0,255).astype(np.uint8)).convert('RGB').save('leather.png')
normal=np.stack([np.roll(grain,-1,1)-np.roll(grain,1,1),np.roll(grain,1,0)-np.roll(grain,-1,0),np.ones_like(h)],-1)
normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
Image.fromarray((127.5+127.5*normal).astype(np.uint8)).save('grain.png')
gloss=np.clip(141-grain*29+noise(6)*8+vein*28+scratch*35,50,239)
Image.fromarray(np.stack([gloss,gloss,gloss],axis=-1).astype(np.uint8)).save('patina.png')
