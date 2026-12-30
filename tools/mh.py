import numpy as np, json, os, glob
from numba import njit
SRC=os.environ.get('OTTAM_SRC','sources')+'/';OUT=os.environ.get('OTTAM_OUT','..')
D=SRC+'mh/d/'
def load():
    V=[];T=[];F=[];FT=[];G=[];names=[];cur=0
    for l in open(D+'base.obj'):
        if l[:2]=='v ':V.append([float(x) for x in l.split()[1:4]])
        elif l[:3]=='vt ':T.append([float(x) for x in l.split()[1:3]])
        elif l[:2]=='g ':
            n=l.split()[1]
            if n not in names:names.append(n)
            cur=names.index(n)
        elif l[:2]=='f ':
            p=[q.split('/') for q in l.split()[1:]];a=[int(q[0])-1 for q in p];t=[int(q[1])-1 if len(q)>1 and q[1] else 0 for q in p]
            if len(a)==3:a.append(a[0]);t.append(t[0])
            F.append(a);FT.append(t);G.append(cur)
    return np.array(V),np.array(T),np.array(F),np.array(FT),np.array(G),names
V0,UV,F,FT,G,GN=load()
def tgt(n):
    f=D+n+'.target'
    if not os.path.exists(f): print('MISSING',n); return np.zeros_like(V0)
    o=np.zeros_like(V0)
    for l in open(f):
        if l[0]=='#' or not l.strip():continue
        p=l.split();o[int(p[0])]=[float(x) for x in p[1:4]]
    return o
def body(sex=1.,age=.5,muscle=.5,weight=.5,race=(.55,.27,.18),extra={}):
    """sex 1 male; age 0 child(~12) .5 young 1 old; race = caucasian, african, asian"""
    v=V0.copy()
    A={'child':max(0,1-age*2),'young':1-abs(age-.5)*2,'old':max(0,age*2-1)}
    M={'min':max(0,1-muscle*2),'average':1-abs(muscle-.5)*2,'max':max(0,muscle*2-1)}
    W={'min':max(0,1-weight*2),'average':1-abs(weight-.5)*2,'max':max(0,weight*2-1)}
    for s,ws in (('male',sex),('female',1-sex)):
        if ws<=0:continue
        for a,wa in A.items():
            if wa<=0:continue
            for r,wr in zip(('caucasian','african','asian'),race):
                if wr: v+=ws*wa*wr*tgt(f'{r}-{s}-{a}')
            for m,wm in M.items():
                for w,ww in W.items():
                    if wm*ww>0: v+=ws*wa*wm*ww*tgt(f'universal-{s}-{a}-{m}muscle-{w}weight')
    for n,w in extra.items(): v+=w*tgt(n)
    return v
def vnorm(v,f=F):
    n=np.zeros_like(v);e=np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]])
    for i in range(4):np.add.at(n,f[:,i],e)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def tris(f): return np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]])
@njit(cache=True)
def raster(P,Z,A,W,H):
    """P: tri x 3 x 2 pixels, Z: tri x 3, A: tri x 3 x k -> image of attrs"""
    k=A.shape[2];img=np.zeros((H,W,k));zb=np.full((H,W),-1e18);idx=np.full((H,W),-1)
    for t in range(P.shape[0]):
        a=P[t,0];b=P[t,1];c=P[t,2];d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-12:continue
        x0=max(0,int(np.floor(min(a[0],b[0],c[0])-.5)));x1=min(W-1,int(np.ceil(max(a[0],b[0],c[0])+.5)));y0=max(0,int(np.floor(min(a[1],b[1],c[1])-.5)));y1=min(H-1,int(np.ceil(max(a[1],b[1],c[1])+.5)))
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px=x+.5;py=y+.5
                w1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/d;w2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/d;w0=1-w1-w2
                if w0<-1e-3 or w1<-1e-3 or w2<-1e-3:continue
                z=w0*Z[t,0]+w1*Z[t,1]+w2*Z[t,2]
                if z>zb[y,x]:
                    zb[y,x]=z;idx[y,x]=t
                    for i in range(k):img[y,x,i]=w0*A[t,0,i]+w1*A[t,1,i]+w2*A[t,2,i]
    return img,idx
def shot(v,T,col,W,H,c,s,yaw=0):
    """quick grey preview; T tris, col per-tri-vertex colours"""
    r=np.array([[np.cos(yaw),0,np.sin(yaw)],[0,1,0],[-np.sin(yaw),0,np.cos(yaw)]]);p=(v-c)@r.T
    n=np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]]);vn=np.zeros_like(p)
    for i in range(3):np.add.at(vn,T[:,i],n)
    vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9)
    P=np.stack([p[T][:,:,0]*s+W/2,H/2-p[T][:,:,1]*s],-1);A=np.concatenate([vn[T],col],-1)
    im,ix=raster(P,p[T][:,:,2],A,W,H);L=np.array([-.4,.5,.77]);sh=np.clip(im[...,:3]@L,0,1)*.8+.25
    o=im[...,3:6]*sh[...,None];o[ix<0]=.55;return np.clip(o,0,1)
