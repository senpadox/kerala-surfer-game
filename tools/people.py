from rig import *;from PIL import Image,ImageDraw,ImageFont;import base64,io,sys
from numba import njit,prange
BODY=G==GN.index('body');CV=body(.5,.5,.5,.45);CJ=joints(CV);CN=vnorm(CV,F[BODY])
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a+1e-12),0,1))
@njit(parallel=True,cache=True)
def vn3(P,s):
    o=np.empty(P.shape[0])
    for n in prange(P.shape[0]):
        r=0.;ix=np.floor(P[n]);fx=P[n]-ix;fx=fx*fx*(3-2*fx)
        for c in range(8):
            a,b,d=c&1,(c>>1)&1,c>>2;h=(int(ix[0]+a)*73856093)^(int(ix[1]+b)*19349663)^(int(ix[2]+d)*83492791)^(s*2654435);h=(h^(h>>13))*1274126177;h=(h^(h>>16))&0xffffff
            r+=(fx[0] if a else 1-fx[0])*(fx[1] if b else 1-fx[1])*(fx[2] if d else 1-fx[2])*h/16777215.
        o[n]=r
    return o
def ns(P,f,s=1,o=1):
    sh=P.shape[:-1];Q=P.reshape(-1,3)*np.asarray(f);r=0;w=0
    for k in range(o):r=r+vn3(Q*2.03**k+k*5.7,s+k)*.55**k;w+=.55**k
    return (r/w).reshape(sh)
mixc=lambda a,b,m:a*(1-m[...,None])+np.asarray(b,float)*m[...,None]
# canonical limb coordinates, per point
def limb(P,W=None):
    out={}
    for n,(a,b,c) in {'arm':('uarm','farm','hand'),'leg':('uleg','lleg','foot')}.items():
        s=np.where(P[...,0]>=0,1,0);A,Bj,C=[np.where(s[...,None]==1,CJ[ID[k+'L']],CJ[ID[k+'R']]) for k in(a,b,c)]
        t1=((P-A)*(Bj-A)).sum(-1)/((Bj-A)**2).sum(-1);t2=((P-Bj)*(C-Bj)).sum(-1)/((C-Bj)**2).sum(-1);out[n]=np.where(t2>0,1+t2,np.minimum(t1,1))
    return out
ARMW=W0[:,[ID[k+s] for k in('uarm','farm','hand') for s in 'LR']].sum(1);HEADW=W0[:,ID['head']]
SZ=1024
def rast(attr,faces=BODY):
    t=tris(FT[faces]);tv=tris(F[faces]);im,ix=raster(np.stack([UV[t][:,:,0]*SZ,SZ-UV[t][:,:,1]*SZ],-1),np.zeros((len(t),3)),attr[tv],SZ,SZ);return im,ix
_lap=None
def cavity(v,n):
    s=np.zeros_like(v);c=np.zeros(len(v));f=F[BODY]
    for a,b in((0,1),(1,2),(2,3),(3,0)):
        for i,j in((a,b),(b,a)):np.add.at(s,f[:,i],v[f[:,j]]);np.add.at(c,f[:,i],1)
    return ((s/np.maximum(c,1)[:,None]-v)*n).sum(1)
def dilate(img,mask,n=6):
    for _ in range(n):
        a=np.zeros_like(img);w=np.zeros(mask.shape)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            m=np.roll(mask,(dy,dx),(0,1));a+=np.roll(img,(dy,dx),(0,1))*m[...,None];w+=m
        new=(~mask)&(w>0);img[new]=a[new]/w[new][:,None];mask=mask|new
    return img
ZC=CV[(np.arange(len(CV))<13380)&(CV[:,1]>7.7)&(HEADW>.9)][:,2];ZC=(ZC.min()+ZC.max())/2
def hairline(P,st='m'):
    th=np.degrees(np.arctan2(np.abs(P[...,0]),P[...,2]-ZC))
    X,Y={'m':([0,22,38,52,66,80,95,108,122,145,180],[8.10,8.10,8.14,7.96,7.55,7.2,7.5,7.6,7.12,6.85,6.75]),'f':([0,20,40,56,70,84,100,115,140,180],[8.20,8.15,8.02,7.80,7.48,7.36,7.62,7.3,6.95,6.85])}[st]
    return P[...,1]-np.interp(th,X,Y)
class Person:
    def __init__(s,id,h,tone,fem=0,age=.5,weight=.5,muscle=.5,race=(.6,.25,.15),extra={},stub=.5,seed=1,brow=1.,lip=None,cheek=1.):
        s.id=id;s.v=curl(body(0. if fem else 1.,age,muscle,weight,race,extra));s.skR=None;s.slim(.24 if fem else .17)
        if fem:s.soften((np.abs(np.abs(CV[:,0])-.72)<.75)&(CV[:,1]>2.6)&(CV[:,1]<5.0)&(CN[:,2]>-.1)&(ARMW<.25),22)
        s.fix();s.h=h;s.fem=fem;s.tone=np.array(tone,float);s.stub=stub;s.seed=seed;s.brow=brow;s.lip=lip;s.age=age
        s.n=vnorm(s.v,F[BODY]);s.J=joints(s.v);s.hide=np.zeros(len(F),bool);s.V=[];s.T=[];s.U=[];s.W=[];s.S=[];s.nv=0;s.sw=[];s.NM=[]
        im,ix=rast(np.concatenate([CV,CN,cavity(CV,CN)[:,None],ARMW[:,None],HEADW[:,None]],1));s.ok=ix>=0;s.P=im[...,:3];s.N=im[...,3:6];s.cav=im[...,6];s.aw=im[...,7];s.hw=im[...,8]
        s.L=limb(s.P);s.col=np.zeros((SZ,SZ*2,3));s.mat=np.zeros((SZ,SZ*2,3));s.mat[...,0]=128;s.mat[...,1]=180;s.skin()
    def slim(s,d):
        # arms brought down from the resting pose bulk up at the shoulder, so start a little narrower
        x=CV[:,0];S=np.sign(x);A=np.where((x>=0)[:,None],CJ[ID['uarmL']],CJ[ID['uarmR']]);Bj=np.where((x>=0)[:,None],CJ[ID['farmL']],CJ[ID['farmR']]);D_=Bj-A;t=((CV-A)*D_).sum(1)/(D_**2).sum(1);near=(np.linalg.norm(CV-A-t[:,None]*D_,axis=1)<1.1)|(np.abs(x)>2.4);ax=s.v[SK['joints'][SK['bones']['upperarm01.L']['head']]].mean(0);bx=s.v[SK['joints'][SK['bones']['lowerarm01.L']['head']]].mean(0)
        L=np.where((x>=0)[:,None],1,-1)*np.array([1,0,0])+np.array([0,1,1])*1.;a=ax*np.c_[S+(S==0),np.ones(len(x)),np.ones(len(x))];b=bx*np.c_[S+(S==0),np.ones(len(x)),np.ones(len(x))];dd=b-a;tt=((s.v-a)*dd).sum(1)/(dd**2).sum(1);c=a+tt[:,None]*dd;k=.17*sm(-.25,.05,tt)*sm(.95,.35,tt)*near;s.v=s.v+(c-s.v)*k[:,None];s.v[:,0]-=S*d*sm(.7,1.7,np.abs(x))*sm(-.2,1.2,np.where(np.abs(x)>2.3,2,CV[:,1]))
    def soften(s,m,it):
        f=F[BODY];u=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,3]],f[:,[3,0]]]),1),axis=0);m=m&(np.arange(len(CV))<13380)
        for _ in range(it):
            a=np.zeros_like(s.v);k=np.zeros(len(s.v));np.add.at(a,u[:,0],s.v[u[:,1]]);np.add.at(a,u[:,1],s.v[u[:,0]]);np.add.at(k,u[:,0],1);np.add.at(k,u[:,1],1);s.v[m]=s.v[m]*.5+.5*a[m]/k[m][:,None]
    def fix(s):s.n=vnorm(s.v,F[BODY]);s.J=joints(s.v)
    def at(s,q):
        q=np.atleast_2d(np.asarray(q,float));o=[]
        for a in q:d=((CV[:13380]-a)**2).sum(1);i=np.argsort(d)[:10];w=1/(d[i]+.02);o.append(a+((s.v[i]-CV[i])*w[:,None]).sum(0)/w.sum())
        return np.array(o) if len(o)>1 else o[0]
    def skin(s):
        P,N=s.P,s.N;x,y,z=np.abs(P[...,0]),P[...,1],P[...,2];face=s.hw*sm(1.0,1.25,z+.25*(y>7.7)) ;fr=s.hw*sm(-.1,.35,N[...,2])
        c=np.broadcast_to(s.tone,P.shape).copy();c*=(1+.10*(ns(P,1.1,3,3)-.5)+.10*(ns(P,6,5,3)-.5)+.07*(ns(P,34,9,2)-.5))[...,None]
        c=mixc(c,c*[1.05,1.0,.96],ns(P,2.3,11,2)*.5)
        warm=np.zeros(P.shape[:2]);g=lambda cx,cy,rx,ry:np.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2))
        warm+=fr*(g(.42,7.12,.2,.16)*.8+g(0,7.15,.13,.12)*.7)+s.hw*sm(.66,.74,x)*.7*(y<7.6);c=mixc(c,c*[1.13,.88,.82],np.clip(warm,0,1)*.65)
        light=fr*(g(0,7.85,.35,.17)+g(0,7.4,.05,.2)*.8+g(.4,7.27,.13,.06)*.7+g(0,6.52,.12,.07)*.5);c=mixc(c,np.minimum(255,c*1.2+6),np.clip(light,0,1)*.45)
        dark=fr*(g(.29,7.41,.2,.07)*.55+g(.29,7.56,.2,.06)*.5+g(.15,7.45,.05,.07)*.4+g(.25,6.8,.05,.07)*.4+g(0,6.64,.13,.035)*.45);c=mixc(c,c*[.66,.58,.56],np.clip(dark,0,1))
        # creases collect shadow, ridges catch light
        c*=np.clip(1-s.cav*3.2,.55,1.12)[...,None]
        a=s.L['arm']*(s.aw>.5);l=s.L['leg']*(y<-1)*(s.aw<.5);joint=np.exp(-((a-1.0)/.09)**2)*(s.aw>.5)*sm(.1,-.5,N[...,2])+np.exp(-((l-1.0)/.08)**2)*sm(0,.5,N[...,2])*(y<-1);c=mixc(c,c*[.72,.66,.64],np.clip(joint,0,1)*.7)
        palm=(a>1.98)*sm(0,.45,-N[...,1]*.8+N[...,2]*.3);sole=(y<-7.9)*sm(.4,.8,-N[...,1]);c=mixc(c,s.tone*[1.28,1.22,1.18]+[18,14,12],np.clip(np.maximum(palm,sole),0,1)*.75)
        # lips
        yt=6.9-.02*sm(0,.05,.05-x)+.012*np.exp(-((x-.055)/.03)**2);yt=yt-(yt-6.815)*sm(.09,.235,x);yb=6.705+(6.815-6.705)*sm(.07,.235,x)**1.0;lip=sm(-.012,.012,yt-y)*sm(-.012,.012,y-yb)*(x<.24)*s.hw*sm(.6,.9,z)
        lc=np.array(s.lip if s.lip is not None else s.tone*[.86,.66,.66]);lt=np.broadcast_to(lc,P.shape)*(.9+.2*ns(P*[1,.12,1],70,21,2))[...,None];lt=lt*(1+.12*(y<6.8))[...,None];c=c*(1-lip[...,None]*.88)+lt*lip[...,None]*.88
        c=mixc(c,[38,16,14],np.exp(-((y-6.818+.012*sm(.1,.23,x))/.011)**2)*(x<.235)*s.hw*sm(.6,.9,z)*.8)
        c=mixc(c,[34,16,12],s.hw*np.exp(-((x-.072)/.04)**2-((y-7.07)/.03)**2)*sm(-.2,-.75,N[...,1])*(z>.9))
        # eyelids and lash line
        ex=(x-.292)/.135;ey=(y-7.468)/np.where(y>7.468,.062,.052);ed=np.sqrt(ex**2+ey**2);rim=np.exp(-((ed-1.02)/.13)**2)*fr*(x>.13)*(x<.46);c=mixc(c,[26,15,13],np.clip(rim*(1. if s.fem else .72)*np.where(y>7.468,1,.75 if s.fem else .4),0,1))
        c=mixc(c,s.tone*[.95,.6,.55],s.hw*np.exp(-((x-.165)/.02)**2-((y-7.45)/.02)**2)*.6)
        # eyebrows, drawn as individual hairs
        t=np.clip((x-.12)/.40,0,1);bc=7.628+.075*np.sin(np.clip(t*1.15,0,1)*np.pi*.72)-.028*t;bw=(.036-.022*t)*(.8 if s.fem else 1.15)*s.brow;d=(y-bc)/bw;st=ns(np.stack([x*18-y*22,y*95+x*46,z*0],-1),1,31,2);bm=np.exp(-np.abs(d)**2.4)*sm(.095,.15,x)*(1-sm(.47,.54,x))*fr;c=mixc(c,[24,16,13],np.clip(bm*(.45+1.25*sm(.32,.62,st)),0,1)*.95)
        s.brm=bm
        # stubble and beard shadow
        if s.stub:
            jaw=s.hw*sm(7.12,6.98,y+.0*x)*sm(6.2,6.42,y)*sm(-.15,.3,N[...,2]+.6*(x>.4))*(z>.25);jaw=jaw*(1-lip)*(1-.6*np.exp(-((x-.4)/.12)**2-((y-6.95)/.09)**2));dots=sm(.52,.7,ns(P,95,41,1));c=mixc(c,c*[.6,.6,.64],np.clip(jaw,0,1)*s.stub*.55);c=mixc(c,[28,20,18],np.clip(jaw,0,1)*dots*s.stub*.75)
        if not s.fem: # a little hair on forearms and shins
            hb=np.maximum(sm(.9,1.2,a)*(a<1.95),sm(1.1,1.3,l)*(l<1.9));c=mixc(c,[30,20,16],sm(.66,.8,ns(P*[70,9,70],1,43,1))*hb*.12)
        rg=np.random.RandomState(s.seed)
        for _ in range(9):
            i=rg.randint(13380);q=CV[i];c=mixc(c,[52,30,22],np.exp(-((P-q)**2).sum(-1)/(.011*(1+rg.rand()))**2)*.8)
        s.setc(c,None);hgt=128+60*(ns(P,60,51,2)-.5)+26*(ns(P,18,52,2)-.5)-s.cav*400+lip*30*(ns(P*[1,.1,1],60,53,1)-.5);ro=158+36*(ns(P,9,55,2)-.5)-30*fr*g(0,7.4,.3,.5)-70*lip+18*(s.hw<.5);s.mat[:,:SZ,0]=np.clip(hgt,0,255);s.mat[:,:SZ,1]=np.clip(ro,0,255)
    def setc(s,c,m):
        if m is None:s.col[:,:SZ]=c
        else:s.col[:,:SZ]=s.col[:,:SZ]*(1-m[...,None])+c*m[...,None]
    def cloth(s,m,c,rough=205,weave=46,metal=None,hgt=None):
        c=np.broadcast_to(np.asarray(c,float),(SZ,SZ,3)) if np.ndim(c)<3 else c;P=s.P;w=ns(P,[52,52,52],61,1);f=ns(P*[1,.45,1],3.2,63,3);c=c*(.80+.34*f+.12*(w-.5))[...,None];s.setc(np.clip(c,0,255),m)
        k=m[...,None];M=s.mat[:,:SZ];nh=128+weave*(w-.5)+90*(f-.5) if hgt is None else hgt;v=np.stack([nh,np.full(nh.shape,float(rough)) if np.ndim(rough)==0 else rough,np.zeros(nh.shape) if metal is None else metal],-1);s.mat[:,:SZ]=M*(1-k)+v*k
    def fmask(s,sel):
        im,ix=rast(np.ones((len(V0),1)),BODY&sel);return (ix>=0)
    # ---- mesh parts
    def push(s,v,t,u,w,sss=0.,name='',nrm=None):
        s.V.append(np.asarray(v,float));s.T.append(np.asarray(t)+s.nv);s.U.append(np.asarray(u,float));s.W.append(np.asarray(w,float));s.S.append(np.full(len(v),sss) if np.ndim(sss)==0 else sss);s.nv+=len(v);s.NM.append(nrm)
    def pushbody(s,v,sel,sss,name=''):
        f,ft=F[sel],FT[sel];n=vnorm(v,f);key=f.astype(np.int64)*100000+ft;uq,inv=np.unique(key,return_inverse=True);vi=uq//100000;ti=uq%100000;q=inv.reshape(f.shape);uv=np.stack([UV[ti,0]*.5,1-UV[ti,1]],1);s.push(v[vi],tris(q),uv,W0[vi],sss,name,n[vi])
    def shell(s,f,off,smooth=2,fold=.03,lift=None,over=False):
        """clothing: the part of the body where f>0 (canonical space), eased off the skin and cut cleanly at f=0"""
        fv=f(CV);sel=BODY&(fv[F].max(1)>0);fc=F[sel];v=s.v.copy();used=np.unique(fc)
        ed=np.sort(np.concatenate([fc[:,[0,1]],fc[:,[1,2]],fc[:,[2,3]],fc[:,[3,0]]]),1);ed=ed[ed[:,0]!=ed[:,1]];u,c=np.unique(ed,axis=0,return_counts=True);isb=np.zeros(len(v),bool);isb[np.unique(u[c==1])]=1
        for _ in range(smooth):
            a=np.zeros_like(v);k=np.zeros(len(v));np.add.at(a,u[:,0],v[u[:,1]]);np.add.at(a,u[:,1],v[u[:,0]]);np.add.at(k,u[:,0],1);np.add.at(k,u[:,1],1);m=used[~isb[used]];v[m]=v[m]*.4+.6*a[m]/k[m][:,None]
        n=vnorm(v,fc);o=off(CV) if callable(off) else np.full(len(v),float(off));o=o+fold*(ns(CV*[1,.5,1],2.6,71,2)-.35)*2;sk=((s.v-v)*n).sum(1);v[used]+=n[used]*np.maximum(o,sk+.05)[used][:,None]
        if s.skR is not None and over:
            an,R,y0,y1,cz=s.skR;i=used[(v[used][:,1]<y0+.35)&(ARMW[used]<.3)];p=v[i];th=np.mod(np.arctan2(p[:,0],p[:,2]-cz),2*np.pi);t=np.clip((y0-p[:,1])/(y0-y1),0,1)*(len(R)-1);a=th/(2*np.pi)*(len(an)-1);need=np.maximum(R[t.astype(int),a.astype(int)],R[np.minimum(t.astype(int)+1,len(R)-1),np.minimum(a.astype(int)+1,len(an)-1)])+.12;rr=np.hypot(p[:,0],p[:,2]-cz);k=np.where(p[:,1]<y0+.05,np.maximum(1,need/rr),np.maximum(1,1+(need/rr-1)*sm(y0+.35,y0+.05,p[:,1])));v[i,0]=p[:,0]*k;v[i,2]=cz+(p[:,2]-cz)*k
        n=vnorm(v,fc);ft=FT[sel];key=fc.astype(np.int64)*100000+ft;uq,inv=np.unique(key,return_inverse=True);vi=uq//100000;ti=uq%100000;A=np.concatenate([v[vi],np.c_[UV[ti,0]*.5,1-UV[ti,1]],CV[vi],n[vi],W0[vi]],1);A,T,rim=clipmesh(A,tris(inv.reshape(fc.shape)),fv[vi]);s.lastsel=sel;return A,T,rim
    def wear(s,f,off,paint,smooth=2,fold=.03,margin=.22,sss=0.,over=False):
        A,T,rim=s.shell(f,off,smooth,fold,None,over);fv=f(CV);s.hide|=BODY&(fv[F].min(1)>margin);N_=A[:,8:11]/np.linalg.norm(A[:,8:11],axis=1,keepdims=True);s.push(A[:,:3],T,A[:,3:5],A[:,11:],sss,'',N_)
        if len(rim): # turned-in hem so edges look like cloth, not paper
            idx=np.unique(rim);mp=np.zeros(len(A),int);mp[idx]=np.arange(len(idx));k=len(idx);a,b=mp[rim[:,0]],mp[rim[:,1]];s.push(np.concatenate([A[idx,:3],A[idx,:3]-N_[idx]*.10]),np.concatenate([np.c_[b,a,a+k],np.c_[b,a+k,b+k]]),np.concatenate([A[idx,3:5]]*2),np.concatenate([A[idx,11:]]*2),0.,'',np.concatenate([N_[idx],-N_[idx]*.3+[0,-.6,0]]))
        paint(s.fmask(s.lastsel)*sm(-.05,-.02,f(s.P)))
    TILE={'skirt':(1024,512,1024,512),'hair':(1024,0,512,512),'eye':(1536,0,256,256),'drape':(1536,256,512,256),'sw':(1792,0,256,256)}
    def tuv(s,t,u):
        x,y,w,h=s.TILE[t];p=3;return np.stack([(x+p+np.clip(u[:,0],0,1)*(w-2*p))/2048,(y+p+np.clip(u[:,1],0,1)*(h-2*p))/1024],1)
    def tile(s,t,c,mat):
        x,y,w,h=s.TILE[t];s.col[y:y+h,x:x+w]=c;s.mat[y:y+h,x:x+w]=mat
    def swatch(s,c,rough=.6,metal=0.):
        k=(tuple(c),rough,metal)
        if k not in s.sw:s.sw.append(k)
        i=s.sw.index(k);assert i<64;return np.array([(i%8+.5)/8,(i//8+.5)/8])
    def prim(s,v,t,c,bone,rough=.6,metal=0.,sss=0.):
        v=np.asarray(v,float);u=np.tile(s.swatch(c,rough,metal),(len(v),1));w=np.zeros((len(v),len(B)+3));w[:,bone if isinstance(bone,int) else ID[bone]]=1;s.push(v,t,s.tuv('sw',u),w,sss)
    def ball(s,p,r,c,bone,seg=8,**k):
        r=np.broadcast_to(np.asarray(r,float),3);a=np.linspace(0,np.pi,seg//2+2);b=np.linspace(0,2*np.pi,seg+1);A,Bb=np.meshgrid(a,b,indexing='ij');v=np.stack([np.sin(A)*np.cos(Bb),np.cos(A),np.sin(A)*np.sin(Bb)],-1).reshape(-1,3)*r+p;s.prim(v,grid(len(a),len(b)),c,bone,**k)
    def ring(s,p,R,r,c,bone,ax=1,seg=20,tube=6,sq=(1,1),tilt=0,arc=(0,1),**k):
        a=np.linspace(arc[0]*2*np.pi,arc[1]*2*np.pi,seg+1);b=np.linspace(0,2*np.pi,tube+1);A,Bb=np.meshgrid(a,b,indexing='ij');v=np.stack([(R*sq[0]+r*np.cos(Bb))*np.cos(A),r*np.sin(Bb),(R*sq[1]+r*np.cos(Bb))*np.sin(A)],-1).reshape(-1,3)
        if ax==2:v=v[:,[0,2,1]]*[1,1,-1]
        if ax==0:v=v[:,[1,0,2]]*[-1,1,1]
        c_,s_=np.cos(tilt),np.sin(tilt);v=v@np.array([[1,0,0],[0,c_,-s_],[0,s_,c_]]).T;s.prim(v+p,grid(seg+1,tube+1),c,bone,**k)
    def lathe(s,p,prof,c,bone,seg=24,sq=(1,1),tilt=0,**k):
        pr=np.array(prof,float);b=np.linspace(0,2*np.pi,seg+1);v=np.stack([pr[:,0][:,None]*np.cos(b)*sq[0],np.repeat(pr[:,1][:,None],seg+1,1),pr[:,0][:,None]*np.sin(b)*sq[1]],-1).reshape(-1,3);c_,s_=np.cos(tilt),np.sin(tilt);v=v@np.array([[1,0,0],[0,c_,-s_],[0,s_,c_]]).T;s.prim(v+p,grid(len(pr),seg+1)[:,::-1],c,bone,**k)
    def tubep(s,path,rad,bone,c=None,tile=None,seg=8,w=None,**k):
        p=np.array(path,float);n=len(p);rad=np.broadcast_to(np.asarray(rad,float),n);d=np.gradient(p,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;up=np.array([0,0,1.]) if abs(d[0][2])<.8 else np.array([0,1.,0]);x=np.cross(d,up);x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9;y=np.cross(x,d);b=np.linspace(0,2*np.pi,seg+1);v=(p[:,None]+rad[:,None,None]*(np.cos(b)[None,:,None]*x[:,None]+np.sin(b)[None,:,None]*y[:,None])).reshape(-1,3)
        if tile is None:return s.prim(v,grid(n,seg+1),c,bone,**k)
        u=np.stack([np.tile(b/(2*np.pi)*.35+.2,n),np.repeat(np.linspace(0,1,n),seg+1)],1);ww=np.zeros((len(v),len(B)+3))
        if w is None:ww[:,ID[bone]]=1
        else:ww[:]=np.repeat(w,seg+1,0)
        s.push(v,grid(n,seg+1),s.tuv(tile,u),ww,0.)
    # ---- hair
    def hair(s,st,thick,curl=0.,clump=.03,sub=2,line=0.,tone=(20,14,13),curlf=7.,front=0.):
        f=lambda P:hairline(P,st)-line;hv=f(s.P);m=sm(-.10,.05,hv+.10*(ns(s.P,[40,7,40],81,2)-.5))*s.hw;s.setc(np.broadcast_to(np.array(tone,float)*1.15,s.P.shape),m*.96)
        fv=f(CV);sel=BODY&(fv[F].max(1)>-.02)&(HEADW[F].min(1)>.6)&(CV[F][:,:,1].max(1)>6.6)&~((np.abs(CV[F][:,:,0]).mean(1)>.735)&(CV[F][:,:,1].mean(1)<7.62));q=F[sel];uq,inv=np.unique(q,return_inverse=True);q=inv.reshape(-1,4);v=s.v[uq];c=CV[uq];n=CN[uq]
        for _ in range(sub):v,c,n,q=subdiv([v,c,n],q)
        n=n/np.linalg.norm(n,axis=1,keepdims=True);h=f(c);edge=sm(-.02,.26,h);th=np.degrees(np.arctan2(np.abs(c[:,0]),c[:,2]-ZC));T=thick(c,th)*edge
        cl=ns(c*[1.,.6,1.] if not curl else c,curlf if curl else 5.5,83,2)-.5;v=v+n*(T+cl*2*(curl or clump)*edge-.02*(1-edge))[:,None];v[:,2]+=front*edge*sm(50,0,th)*sm(8.0,8.3,c[:,1])
        phi=np.arctan2(c[:,0],np.maximum(c[:,1]-7.15,-.4)+.45);u=np.stack([phi/np.pi+.5,np.clip((c[:,2]-ZC)/2.2+.5,0,1)],1);nn=weldn(v,trin(v,tris(q)));A,T,_=clipmesh(np.concatenate([v,u,nn],1),tris(q),h+.03*(ns(c,[30,3,30],85,2)-.5));w=np.zeros((len(A),len(B)));w[:,ID['head']]=1;s.push(A[:,:3],T,s.tuv('hair',A[:,3:5]),w,0.,'',A[:,5:]/np.linalg.norm(A[:,5:],axis=1,keepdims=True));s.hairtile(tone,curl,part=s.fem);s.hv=v
    def hairtile(s,tone=(20,14,13),curl=0,part=0):
        X,Y=np.meshgrid(np.linspace(0,1,512),np.linspace(0,1,512));P=np.stack([X*150,Y*(3 if not curl else 40),X*0],-1);a=ns(P,1,91,2);b=ns(P*[.22,1.4,1],1,92,2);k=np.clip(.35+1.0*(a-.3)*b*2,0,1.6);c=np.array(tone,float)*(.55+.9*k[...,None])+np.array([26,18,13.])*sm(.62,.95,a*.6+b*.5)[...,None];c=mixc(c,s.tone*.8,sm(.0065,.003,np.abs(X-.5))*sm(.60,.66,Y)*1.) if part else c;s.tile('hair',np.clip(c,0,255),np.stack([95+90*a,150+60*(1-b),X*0],-1))
    def drawn(s,t):
        x,y,w,h=s.TILE[t];return np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h)
    # ---- draped cloth from the waist down
    def skirt(s,y0,y1,flare,pleat,npl,paint,off=.12,front=.0,rows=30,cols=144,bell=1.,lower=0.,tuck=0,rough=200):
        v=s.v[np.unique(F[BODY&(ARMW[F].max(1)<.2)])];y0=s.J[0][1]+y0;y1=s.J[0][1]+y1;cz=s.J[0][2]*.4+.6*np.median(v[(v[:,1]>y0-.3)&(v[:,1]<y0+.1)][:,2]);an=np.linspace(0,2*np.pi,cols+1);D2=np.stack([np.sin(an),np.cos(an)],1);R=[];prev=None
        for r in range(rows+1):
            t=r/rows;y=y0+(y1-y0)*t;b=v[(np.abs(v[:,1]-y)<.28)][:,[0,2]]-[0,cz];ra=np.max(b@D2.T,axis=0) if len(b) else prev*0;ra=np.array([np.median(np.roll(ra,k)[:5]) for k in range(2,-cols+1,-1)]) if False else ra;ra=ra+off
            if prev is not None:ra=np.maximum(ra,prev+flare*(1/rows)*(.4+1.6*t*bell))
            prev=ra;R.append(ra)
        R=np.array(R);R0=R;tt=np.linspace(0,1,rows+1)[:,None];rn=np.random.RandomState(s.seed);ph=np.cumsum(rn.rand(cols)+.6);ph=np.concatenate([[0],ph/ph[-1]])*2*np.pi*npl;w=np.sin(ph)+.35*np.sin(ph*2.0+1);R=R+pleat*w*sm(.02,.75,tt)+pleat*.35*np.sin(an*3+2)*tt
        V=np.stack([np.sin(an)*R,np.repeat(y0+(y1-y0)*tt,cols+1,1)+.05*np.cos(an*2)*tt,np.cos(an)*R+cz+front*tt],-1);V[0,:,1]+=.03;x=np.sin(an)[None]*np.ones_like(R);lw=np.clip(.5+x*1.15,0,1);lw=lw*lw*(3-2*lw);leg=sm(.02,.55,tt)*.93*np.ones_like(R);kn=lower*sm(.55,1.,tt)*np.ones_like(R);Wt=np.zeros(R.shape+(len(B),));Wt[...,ID['ulegL']]=leg*lw*(1-kn);Wt[...,ID['ulegR']]=leg*(1-lw)*(1-kn);Wt[...,ID['llegL']]=leg*lw*kn;Wt[...,ID['llegR']]=leg*(1-lw)*kn;Wt[...,0]=1-leg
        u=np.stack([np.repeat(an[None]/(2*np.pi),rows+1,0),np.repeat(tt,cols+1,1)],-1).reshape(-1,2);V=V.reshape(-1,3);Wt=Wt.reshape(-1,len(B));T=grid(rows+1,cols+1);n=trin(V,T)
        s.push(V,T,s.tuv('skirt',u),Wt,.12,'',weldn(V,n));X,Y=s.drawn('skirt');PP=np.stack([X*60,Y*2,X*0],-1);sh=np.interp(X[0],an/(2*np.pi),w)[None]*sm(0,.6,Y);c,ro,me=paint(X,Y,abs(y0-y1));wv=ns(np.stack([X*400,Y*200,X*0],-1),1,95,1);c=c*(.93+.13*np.clip(sh,-1,1)+.10*(ns(PP,1,96,3)-.5)*2+.06*(wv-.5))[...,None];s.tile('skirt',np.clip(c,0,255),np.stack([128+60*(wv-.5)+30*sh,np.broadcast_to(ro,X.shape),np.broadcast_to(me,X.shape)],-1))
        f=lambda P:np.minimum(CJ[0][1]+(y0-s.J[0][1])-.15-P[:,1],0*P[:,1]+1);top=s.v[:,1];s.skR=(an,R,y0,y1,cz);s.hide|=BODY&(top[F].max(1)<y0-.12)&(top[F].min(1)>y1+1.3)&(ARMW[F].max(1)<.1);s.waist=(y0,cz)
    # ---- finish
    def eyes(s):
        for g in 'lr':
            e=s.v[np.unique(F[G==GN.index(f'helper-{g}-eye')])];c=(e.max(0)+e.min(0))/2;r=(e.max(0)-e.min(0)).max()/2*.985;a=np.linspace(0,np.pi*.62,13);b=np.linspace(0,2*np.pi,21);A,Bb=np.meshgrid(a,b,indexing='ij');d=np.stack([np.sin(A)*np.cos(Bb),np.sin(A)*np.sin(Bb),np.cos(A)],-1).reshape(-1,3);u=np.stack([.5+A.ravel()/np.pi*.8*np.cos(Bb.ravel()),.5-A.ravel()/np.pi*.8*np.sin(Bb.ravel())],1);w=np.zeros((len(d),len(B)));w[:,ID['head']]=1;s.push(c+d*r,grid(13,21)[:,::-1],s.tuv('eye',u),w,.0,'',d)
        X,Y=s.drawn('eye');X-=.5;Y-=.5;r=np.hypot(X,Y);an=np.arctan2(Y,X);P=np.stack([an*9,r*9,X*0],-1);R=.128;c=np.broadcast_to([222.,208,196],X.shape+(3,)).copy();c=mixc(c,[190,120,104],np.clip(sm(.17,.5,r)*(.35+.6*sm(.6,.8,ns(np.stack([an*14,r*5,X*0],-1),1,3,2))),0,.8));ir=np.array([58.,33,19])*(.55+.9*ns(np.stack([an*22,r*6,X*0],-1),1,5,2))[...,None]+np.array([34,18,8.])*np.exp(-((r-.085)/.03)**2)[...,None];c=mixc(c,ir,sm(R+.006,R-.006,r));c=mixc(c,[14,9,8],np.exp(-((r-R)/.013)**2)*.85);c=mixc(c,[5,4,4],sm(.056,.048,r));c*=(1-.35*sm(-.02,-.17,Y))[...,None];c=mixc(c,[255,252,245],np.exp(-(((X+.035)/.017)**2+((Y+.045)/.02)**2))*.95);s.tile('eye',np.clip(c,0,255),np.stack([X*0+128,X*0+26,X*0],-1))
    def sandals(s,c=(46,28,22),strap=(70,40,26)):
        for S in 'LR':
            b=ID['foot'+S];sel=BODY&(W0[:,[ID['foot'+S],ID['toe'+S]]].sum(1)[F].min(1)>.5);vi=np.unique(F[sel]);p=s.v[vi];ym=p[:,1].min();q=p[p[:,1]<ym+.45];from scipy.spatial import ConvexHull;h=ConvexHull(q[:,[0,2]]).vertices;o=q[h][:,[0,2]];cc=o.mean(0);o=cc+(o-cc)*1.05;k=len(o);v=np.concatenate([np.c_[o[:,0],np.full(k,ym+.02),o[:,1]],np.c_[o[:,0],np.full(k,ym-.2),o[:,1]],[[cc[0],ym+.02,cc[1]]],[[cc[0],ym-.2,cc[1]]]]);t=[]
            for i in range(k):j=(i+1)%k;t+=[[i,2*k,j],[i,j,k+j],[i,k+j,k+i],[k+i,k+j,2*k+1]]
            s.prim(v,np.array(t)[:,::-1],c,b,rough=.8);ank=s.J[b];tz=q[:,2].max();mid=[cc[0],ym+.42,tz-1.0];top=lambda x,z:p[(np.abs(p[:,0]-x)<.14)&(np.abs(p[:,2]-z)<.14)][:,1].max() if ((np.abs(p[:,0]-x)<.14)&(np.abs(p[:,2]-z)<.14)).any() else ym+.2
            if strap is None:continue
            fx=(tz-.42)
            for d in(-1,1):
                path=[]
                for a in np.linspace(0,1,8):x=cc[0]+d*a*.42;z=fx-a*1.05;path.append([x,max(ym+.05,top(np.clip(x,p[:,0].min()+.1,p[:,0].max()-.1),z)*(1-a**4)+(ym+.05)*a**4)+.05,z])
                s.tubep(path,.055,'foot'+S,c=strap,rough=.6)
    def done(s,quality=86):
        s.eyes();vis=BODY&~s.hide;mouth=(HEADW[F].min(1)>.9)&(np.abs(CV[F][:,:,0]).max(1)<.4)&(CV[F][:,:,2].max(1)<.86)&(CV[F][:,:,1].max(1)<7.2)&(CV[F][:,:,1].min(1)>6.5);s.pushbody(s.v,vis&~mouth,1.)
        X,Y=s.drawn('sw');sw=np.zeros((256,256,3));sm_=np.zeros((256,256,3))
        for i,(c,r,m) in enumerate(s.sw):a,b=i//8*32,i%8*32;sw[a:a+32,b:b+32]=c;sm_[a:a+32,b:b+32]=[128,r*255,m*255]
        s.tile('sw',sw,sm_);s.col[:,:SZ]=dilate(s.col[:,:SZ].copy(),s.ok.copy(),8);s.mat[:,:SZ]=dilate(s.mat[:,:SZ].copy(),s.ok.copy(),8)
        V=np.concatenate(s.V);T=np.concatenate(s.T);U=np.concatenate(s.U);S=np.concatenate(s.S);W=np.zeros((len(V),len(B)+3));o=0
        for w in s.W:W[o:o+len(w),:w.shape[1]]=w;o+=len(w)
        N=np.zeros_like(V);o=0
        for v,t,n in zip(s.V,s.T,s.NM):N[o:o+len(v)]=weldn(v,trin(v,t-o)) if n is None else n;o+=len(v)
        bv=s.v[np.unique(F[BODY])];lo=min(V[:,1].min(),bv[:,1].min());k=s.h/(bv[:,1].max()-bv[:,1].min());V=(V-[0,lo,0])*k;J=(s.J-[0,lo,0])*k;V[:,2]-=J[0][2];J[:,2]-=J[0][2]
        tl=getattr(s,'tails',np.repeat(s.J[ID['head']][None],3,0));tl=(np.array(tl)-[0,lo,0])*k;tl[:,2]-=s.J[0][2]*k
        i4=np.argsort(-W,1)[:,:4];w4=np.take_along_axis(W,i4,1);w4/=w4.sum(1,keepdims=True);w8=np.round(w4*255);w8[:,0]+=255-w8.sum(1)
        e=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
        def jpg(a,q,sz=None):
            im=Image.fromarray(np.clip(a,0,255).astype('uint8'));im=im.resize(sz,Image.LANCZOS) if sz else im;b=io.BytesIO();im.save(b,'JPEG',quality=q,subsampling=0 if q>84 else 2);return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
        o=dict(n=len(V),joints=[[round(float(x),4) for x in p] for p in np.concatenate([J,tl])],tail=getattr(s,'tailp','head'),pos=e(np.round(V*12000),'i2'),nrm=e(np.round(np.clip(N,-1,1)*127),'i1'),uv=e(np.round(np.clip(U,0,1)*65535),'u2'),bone=e(i4,'u1'),wt=e(w8,'u1'),sss=e(S*255,'u1'),idx=e(T,'u2'),map=jpg(s.col,quality),orm=jpg(s.mat,80,(1024,512)))
        assert len(V)<65536;p=f'{OUT}/people/{s.id}.js';os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w').write('PEOPLE.add('+json.dumps(s.id)+', {\n'+',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k,v in o.items())+'\n});\n');print(s.id,len(V),'verts',len(T),'tris',os.path.getsize(p)//1024,'KB')
def clipmesh(A,T,f):
    """keep the part of a triangle mesh where f>0, adding points exactly on the line"""
    f=np.where(np.abs(f)<1e-4,1e-4,f);out=[];new={};X=list(A);rim=[]
    def cut(i,j):
        k=(min(i,j),max(i,j))
        if k not in new:t=f[k[0]]/(f[k[0]]-f[k[1]]);t=min(max(t,.02),.98);new[k]=len(X);X.append(A[k[0]]*(1-t)+A[k[1]]*t)
        return new[k]
    for t in T:
        p=[f[i]>0 for i in t];n=sum(p)
        if n==3:out.append(t)
        elif n==1:
            a=p.index(True);a,b,c=t[a],t[(a+1)%3],t[(a+2)%3];q,w=cut(a,b),cut(a,c);out.append((a,q,w));rim.append((q,w))
        elif n==2:
            a=p.index(False);a,b,c=t[a],t[(a+1)%3],t[(a+2)%3];q,w=cut(a,b),cut(a,c);out+=[(q,b,c),(q,c,w)];rim.append((w,q))
    X=np.array(X);out=np.array(out);u,inv=np.unique(out,return_inverse=True);m=np.zeros(len(X),int);m[u]=np.arange(len(u));return X[u],inv.reshape(-1,3),m[np.array(rim,int).reshape(-1,2)]
def curl(v,ang=.50):
    v=v.copy()
    for S in 'LR':
        jt=lambda b,e='head':v[SK['joints'][SK['bones'][b][e]]].mean(0)
        i1,i4,wr=jt(f'finger2-1.{S}'),jt(f'finger5-1.{S}'),jt(f'wrist.{S}');n=np.cross(i1-wr,i4-wr)*(1 if S=='L' else -1);n/=np.linalg.norm(n)
        for f in range(1,6):
            ch=[f'finger{f}-{k}.{S}' for k in(1,2,3)];P0=[jt(b) for b in ch];d=jt(ch[2],'tail')-P0[0];d/=np.linalg.norm(d);ax=np.cross(d,n);ax/=np.linalg.norm(ax);M=np.eye(4);out=np.zeros_like(v);tot=np.zeros(len(v))
            for k,b in enumerate(ch):
                a=ang*(.35 if f==1 else [.8,1.1,.8][k]);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);R=np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K;m=np.eye(4);m[:3,:3]=R;m[:3,3]=P0[k]-R@P0[k];M=M@m;w=np.zeros(len(v));q=np.array(WT[b]);w[q[:,0].astype(int)]=q[:,1];out+=(v@M[:3,:3].T+M[:3,3])*w[:,None];tot+=w
            v=v*(1-tot)[:,None]+out
    return v
def grid(a,b):
    i=np.arange((a-1)*b).reshape(a-1,b)[:,:-1].ravel();return np.concatenate([np.c_[i,i+b,i+b+1],np.c_[i,i+b+1,i+1]])[:, ::-1]
def trin(v,t):
    n=np.zeros_like(v);c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    for i in range(3):np.add.at(n,t[:,i],c)
    return n
def weldn(v,n):
    k=np.round(v*2000).astype(np.int64);_,i=np.unique(k,axis=0,return_inverse=True);i=i.ravel();o=np.zeros((i.max()+1,3));np.add.at(o,i,n);o=o[i];return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-9)
def subdiv(A,q):
    n=len(A[0]);e=np.sort(np.stack([q,np.roll(q,-1,1)],-1).reshape(-1,2),1);u,inv=np.unique(e,axis=0,return_inverse=True);inv=inv.ravel().reshape(-1,4)+n;c=np.arange(len(q))+n+len(u);O=[np.concatenate([a,(a[u[:,0]]+a[u[:,1]])/2,a[q].mean(1)]) for a in A]
    # pull new points toward a smooth surface rather than leaving flat facets
    return O+[np.concatenate([np.stack([q[:,i],inv[:,i],c,inv[:,(i+3)%4]],1) for i in range(4)])]
FNT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def text(t,sz=220,w=512,h=256):
    im=Image.new('L',(w,h));d=ImageDraw.Draw(im)
    try:f=ImageFont.truetype(FNT,sz)
    except Exception:f=ImageFont.load_default(sz)
    b=d.textbbox((0,0),t,font=f);d.text(((w-b[2]-b[0])/2,(h-b[3]-b[1])/2),t,fill=255,font=f);return np.array(im)/255.
def stamp(M,X,Y,x0,x1,y0,y1): # sample a text mask over a rectangle
    u=(X-x0)/(x1-x0);v=(y1-Y)/(y1-y0);h,w=M.shape;ok=(u>0)&(u<1)&(v>0)&(v<1);return np.where(ok,M[np.clip((v*h).astype(int),0,h-1),np.clip((u*w).astype(int),0,w-1)],0)
