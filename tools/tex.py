# builds the photo-texture set: every layer starts from a real photograph
import numpy as np,io,base64,json,sys,os
from PIL import Image,ImageDraw,ImageFilter
from people import ns,sm,mixc
N=os.environ.get('OTTAM_SRC','sources')+'/net/';A=N+'env/package/asset/';PH=N+'ph/'
op=lambda f,sz=None,crop=None:(lambda im:np.asarray((im.crop(crop) if crop else im).resize((sz,sz),Image.LANCZOS) if sz else im,float))(Image.open(f).convert('RGB'))
def blur(a,r):
    im=Image.fromarray(np.clip(a,0,255).astype('uint8'));w,h=im.size;T=Image.new(im.mode,(w*2,h*2));[T.paste(im,(x,y)) for x in(-w//2,w//2,w+w//2) for y in(-h//2,h//2,h+h//2)];return np.asarray(T.filter(ImageFilter.GaussianBlur(r)).crop((w//2,h//2,w//2+w,h//2+h)),float)
def nfromh(h,k):
    dx=np.roll(h,-1,1)-np.roll(h,1,1);dy=np.roll(h,-1,0)-np.roll(h,1,0);n=np.stack([-dx*k,dy*k,np.ones_like(h)],-1);return n/np.linalg.norm(n,axis=-1,keepdims=True)*127.5+127.5
lum=lambda c:c@np.array([.3,.59,.11])
def tilesafe(c,w=.14): # hide the seam of a photo that does not repeat by itself
    n=c.shape[0];r=np.roll(c,(n//2,n//2),(0,1));x=np.abs(np.linspace(-1,1,n));m=np.maximum(sm(1-w*2,1,x)[None],sm(1-w*2,1,x)[:,None])[...,None];return c*(1-m)+r*m
def flatten(c,r=90,k=.85):b=blur(c,r);return np.clip(c+(c.mean((0,1))-b)*k,0,255)
L=[]
def layer(name,col,nor=None,rough=.85,own=.8,size=512,hk=.05):
    if nor is None:nor=nfromh(lum(col),hk)
    if np.ndim(rough)==0:rough=np.full(nor.shape[:2],rough*255.)
    if rough.shape[0]!=nor.shape[0]:rough=np.asarray(Image.fromarray(np.clip(rough,0,255).astype('uint8')).resize((nor.shape[1],nor.shape[0]),Image.LANCZOS),float)
    nr=np.stack([nor[...,0],nor[...,1],rough],-1);f=lambda a,s,q:(lambda b:(Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((s,s),Image.LANCZOS).save(b,'WEBP',quality=q,method=5),'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
    lin=(np.clip(col,0,255)/255)**2.2;L.append(dict(name=name,own=own,avg=[round(float(x),4) for x in lin.mean((0,1))],map=f(col,size,80),nr=f(nr,512,84)));Image.fromarray(np.clip(col,0,255).astype('uint8')).resize((256,256)).save(f'lay_{name}.png')
def ph(name,sz=1024): # Poly Haven set, when present
    g=lambda k:[PH+f for f in (os.listdir(PH) if os.path.isdir(PH) else []) if f.startswith(name+'_') and k in f]
    if not g('diff'):return None
    return op(g('diff')[0],sz),op(g('nor')[0],512),op(g('rough')[0],512)[...,0]
