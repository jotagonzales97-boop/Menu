"""
The picture of the 3D room: the fine render (render_room.py) matched to the photo thing by thing, since each one is a
bit brighter or of another tone there, and laid out piece by piece as mesh_room.py says.

  python tools/blender/texture_room.py <folder>

Writes src/assets/home/room-light.webp and copies room.bin next to it.
"""
import json, os, shutil, sys
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion as E, distance_transform_edt, gaussian_filter as G, map_coordinates

H = sys.argv[1].rstrip('/') + '/'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')).replace(os.sep, '/') + '/'
lin=lambda a: np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); gam=lambda a: np.where(a<=.0031308,a*12.92,1.055*np.clip(a,0,None)**(1/2.4)-.055)
photo=lin(np.asarray(Image.open(ROOT+'src/assets/site/room.webp').convert('RGB'))/255.)
names=json.load(open(H+'names.json')); _i=np.asarray(Image.open(H+'ids.png').convert('RGB')).astype(int); ids=_i[...,0]//16+_i[...,1]//16*16
def group(n):
    for k in ('sheer','drape','floor','puff','recess','window wall'): 
        if n.startswith(k): return k
    if n.startswith('pillow'): return n
    if n.startswith('door wall'): return 'door wall'
    if n=='door' or n.startswith('jamb'): return 'door' if n=='door' else 'jamb'
    if n.startswith(('left','right')):
        s,p=n.split(' ',1)
        if p.startswith(('leg','mid','under')): return None
        if p.startswith('spine'): p='back'
        if p.startswith('post'): return None
        return s+' '+p.rstrip('0123456789.') if not p.startswith(('panel','arm','welt')) else s+' '+('panel' if p.startswith(('panel','welt')) else 'arm')+('+' if '-1' not in p[:9] else '-')
    return None
FINE={'sheer':1.6,'drape':1.8,'floor':2.2}
def maps(render):
    out={}
    for g in sorted({group(n) for n in names}-{None}):
        m=np.isin(ids,[k+1 for k,n in enumerate(names) if group(n)==g])
        if m.sum()<60: continue
        e=E(m,iterations=5 if m.sum()>6000 else 3 if m.sum()>1500 else 1)
        if g=='floor': e&=~near(names,'leg','mid','post')
        w=e.astype(float); w[:,:9]=0
        blue=np.clip((photo[...,2]-photo[...,0]*1.12)/.05,0,1); w*=(blue if g=='drape' or (g.startswith('pillow') and 'P4' not in g) else 1-blue if g.startswith(('left','right','floor','pillow')) else 1)
        if (w>.5).sum()<20: continue
        def ratio(s,k):
            d=G(w,s)+1e-5*0; 
            a=np.stack([G(photo[...,c]*w,s) for c in range(3)],-1); b=np.stack([G(render[...,c]*w,s) for c in range(3)],-1)
            return d,(a+k*1e-6)/(b+k*1e-6)
        whole=(photo[w>.5].mean(0)/np.maximum(1e-4,render[w>.5].mean(0)))
        r=np.broadcast_to(whole,photo.shape).copy()
        for s in (30,12,FINE.get(g,2.0 if g.startswith('pillow') else 3.5 if 'seat' in g or 'arm' in g else 5)):
            d,q=ratio(s,1); t=np.clip(d/.25,0,1)[...,None]; t=t*t*(3-2*t); r=r*(1-t)+q*t
        # the picture fades to white on its right side: that is not light in the room
        x=np.arange(768)/767.; f=np.clip((x-.76)/.2,0,1)[None,:,None]; top=1.9*(1-f)+1.5*f
        r=np.clip(r,.3,top); out[g]=r
    return out
def near(names,*k):
    from scipy.ndimage import binary_dilation as D
    return D(np.isin(ids,[i+1 for i,n in enumerate(names) if any(x in n for x in k)]),iterations=5)
L=json.load(open(H+'layout.json')); N=L['side']; k=L['k']; Q=2; OX,OY=50,36
wide=lin(cv2.imread(H+'wide.png',cv2.IMREAD_UNCHANGED)[...,::-1].astype(np.float32)/65535.)
w=np.asarray(Image.open(H+'ids-wide.png').convert('RGB')).astype(int); w=w[...,0]//16+w[...,1]//16*16
wn=json.load(open(H+'names-wide.json')); assert wn==names
render=lin(np.asarray(Image.open(H+'render.png').convert('RGB').resize((768,548)))/255.)
M=maps(render); out=np.zeros((N,N,3)); lost=[]
for n,(ax,ay) in L['at'].items():
    x0,y0,x1,y1=L['rects'][n]; s=k*L['fine'][n]; W,HH=int(np.ceil((x1-x0)*s)),int(np.ceil((y1-y0)*s)); p=4
    Y,X=slice(max(0,ay-p),min(N,ay+HH+p)),slice(max(0,ax-p),min(N,ax+W+p))
    v,u=np.mgrid[Y,X]; px=x0+(u+.5-ax)/s; py=y0+(v+.5-ay)/s
    # its own pixels only, without the edge that mixes with what is behind; the rest is filled from the nearest one
    mine=w==wn.index(n)+1
    if not mine.any(): lost.append(n); continue
    a,b=np.where(mine.any(1))[0],np.where(mine.any(0))[0]; m=12
    ys,xs=slice(max(0,a[0]-m),a[-1]+m),slice(max(0,b[0]-m),b[-1]+m)
    c=mine[ys,xs]; e=E(c,iterations=1); e=e if e.sum()>.3*c.sum() else c
    t=wide[ys,xs]; j=distance_transform_edt(~e,return_distances=False,return_indices=True); t=t[tuple(j)]
    d=distance_transform_edt(~e); soft=np.stack([G(t[...,q],6) for q in range(3)],-1); z=np.clip(d/8,0,1)[...,None]; t=t*(1-z)+soft*z
    at=[(py+OY)*Q-.5-ys.start,(px+OX)*Q-.5-xs.start]
    q=np.stack([map_coordinates(t[...,q],at,order=1,mode='nearest') for q in range(3)],-1)
    g=group(n)
    if g in M: q=q*np.stack([map_coordinates(M[g][...,c],[np.clip(py-.5,0,547),np.clip(px-.5,0,767)],order=1,mode='nearest') for c in range(3)],-1)
    old=out[Y,X]; out[Y,X]=np.where(old.max(-1,keepdims=True)>0,old,q)
# what the photo hides (a leg behind the pouffe) takes the colour of its twin
for n in lost:
    twin=next((m for m in L['at'] if m not in lost and m.split()[0]==n.split()[0] and 'leg' in m),None)
    ax,ay=L['at'][n]; x0,y0,x1,y1=L['rects'][n]; s=k*L['fine'][n]
    c=wide[w==wn.index(twin)+1].mean(0) if twin else np.full(3,.02)
    out[max(0,ay-4):ay+int((y1-y0)*s)+5,max(0,ax-4):ax+int((x1-x0)*s)+5]=c
print('hidden:',lost)
im=Image.fromarray((np.clip(gam(out),0,1)*255+.5).astype('uint8'))
im.save(H+'light.png'); D=ROOT+'src/assets/home/'; im.save(D+'room-light.webp',quality=82,method=6)
shutil.copy(H+'room.bin',D+'room.bin'); print({f:os.path.getsize(D+f)//1024 for f in os.listdir(D)})
