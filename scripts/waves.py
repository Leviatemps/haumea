"""Generate one periodic linear RGBA map for the river, lake and waterfalls."""
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image

rng=np.random.default_rng(413)
n=384
v,u=np.mgrid[:n,:n]/n
ky,kx=np.meshgrid(np.fft.fftfreq(n)*n,np.fft.fftfreq(n)*n,indexing='ij')

def field(freq,stretch=1):
    r=np.hypot(kx*stretch,ky)/freq
    spectrum=np.fft.fft2(rng.normal(size=u.shape))*r**2*np.exp(-r**2)
    a=np.fft.ifft2(spectrum).real
    return a/a.std()

height=field(4,1.4)+.44*field(10,1.65)+.17*field(23,1.2)+.052*field(49)
slopes=[]
for axis in [1,0]:
    delta=np.roll(height,-1,axis)-np.roll(height,1,axis)
    slopes.append(.5+delta/delta.std()*(.165 if axis else -.165))
# Domain-warped foam cells with independent noise to break the edges.
coords=np.stack([u+.022*field(4),v+.021*field(4)],axis=-1)%1
d=cKDTree(rng.random((620,2)),boxsize=1).query(coords,k=2)[0]
foam=np.exp(-((d[:,:,1]-d[:,:,0])/.005)**2)
crest=.5+.153*height+.049*field(32)
data=np.stack([*slopes,crest,foam*.75+.18+.07*field(70)],axis=-1)
Image.fromarray(np.uint8(np.clip(data*255,0,255))).save(Path(__file__).resolve().parents[1]/'public/assets/textures/waves.png')
