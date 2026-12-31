# Builds the bus and the autorickshaw: curved panels with real openings, and hand-painted liveries weathered with photographs.
from tex import *;from people import grid,trin,weldn,clipmesh
from PIL import ImageFont
SRC_=os.environ.get('OTTAM_SRC','sources');OUT=os.environ.get('OTTAM_OUT','..');rg=np.random.RandomState(9);A=2048;AH=2688
FT=lambda s:ImageFont.truetype(SRC_+'/net/baloo.ttf',s,layout_engine=ImageFont.Layout.RAQM)
CELL={'side':(0,0,2048,460),'front':(0,1380,400,540),'rear':(1260,1380,260,330),'roof':(1260,1714,400,330),'canvas':(1664,1714,250,330),'black':(1918,1714,130,130),'sw':(1918,1848,128,128),'tread':(0,1924,512,120),'wheel':(516,1922,124,124),'grille':(644,1922,250,60),'plateB':(644,1986,120,58),'plateA':(768,1986,120,58),'lamp':(898,1922,120,120),'seat':(1022,1922,120,120),'cab':(1146,1922,110,120),'nameB':(0,2050,880,180),'bandB':(0,2594,2048,30)}
NB=(-2.32,1.98,.45,1.33) # the part of a side that carries the name: back, front, bottom, top
BAND=(2.355,2.50)
COL=np.zeros((AH,A,3));ORM=np.zeros((AH,A,3));ORM[...,0]=128;ORM[...,1]=140
ph1=lambda n:lum(op(PH+n+'_diff_1k.jpg',1024))
SCR=ph1('green_metal_rust');SCR=SCR/blur(np.repeat(SCR[...,None],3,-1),40)[...,0];SEAM=ph1('blue_metal_plate');SEAM=SEAM/blur(np.repeat(SEAM[...,None],3,-1),60)[...,0];RUST=op(PH+'rusty_metal_02_diff_1k.jpg',1024)*1.25;RC=op(PH+'rust_coarse_01_diff_1k.jpg',1024)
def tile_(a,h,w,s=1.,oy=0,ox=0):Y,X=np.mgrid[0:h,0:w];return a[((Y*s+oy)%1024).astype(int),((X*s+ox)%1024).astype(int)]
def put(cell,c,rough,metal=0.,bump=None,at=(0,0)):
    x,y,w,h=CELL[cell];x+=at[0];y+=at[1];h,w=c.shape[:2];COL[y:y+h,x:x+w]=np.clip(c,0,255);ORM[y:y+h,x:x+w,0]=128 if bump is None else np.clip(bump,0,255);ORM[y:y+h,x:x+w,1]=np.clip(rough,0,255);ORM[y:y+h,x:x+w,2]=metal
def lettering(w,h,t,size,cx,cy,maxw=None):
    im=Image.new('L',(w,h));d=ImageDraw.Draw(im);f=FT(size);b=d.textbbox((0,0),t,font=f)
    while maxw and b[2]-b[0]>maxw and size>10:size-=2;f=FT(size);b=d.textbbox((0,0),t,font=f)
    d.text((cx-(b[0]+b[2])/2,cy-(b[1]+b[3])/2),t,fill=255,font=f);return np.asarray(im,float)/255
def outlined(c,m,ink,edge,r=5):
    e=np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(r)),float)/255;return mixc(mixc(c,edge,e),ink,m)
def weather(c,Zm,Ym,seams,seed,low=.42,mud=(142,86,54),amt=1.):
    """road dirt, dull patches, chips and rust runs. Zm, Ym: metres along and up"""
    h,w=c.shape[:2];o=seed*137;s1=tile_(SCR,h,w,1.1,o,o*2);s2=tile_(SEAM,h,w,.8,o*3,o);c=c*np.clip(1+(s1-1)*.9,.55,1.25)[...,None]*np.clip(1+(s2-1)*.35,.8,1.15)[...,None]
    P=np.stack([Zm*1.3,Ym*2,Zm*0+seed],-1);n=ns(P,1,3,4);fade=ns(P,.6,8,2);c=c*(.90+.18*fade)[...,None];g=np.full((h,w),58.)+70*(n>.5)*(n-.5)*2+30*np.abs(s1-1)*4
    runs=ns(np.stack([Zm*22,Ym*.8,Zm*0+seed],-1),1,5,2);c=c*(1-.20*amt*sm(.55,.8,runs)*sm(1.5,1.0,Ym))[...,None]
    d=sm(low+.75,low,Ym+.35*(n-.5)*2)*(.55+.55*ns(P,4,11,3))*amt;c=mixc(c,mud,np.clip(d,0,.86));g=g+150*np.clip(d,0,1)
    bump=np.full((h,w),128.)
    for z in seams: # panel joins: a dark line, a row of rivets, a little rust
        k=np.abs(Zm-z);c=c*(1-.55*np.exp(-(k/.006)**2))[...,None];bump-=60*np.exp(-(k/.008)**2);rv=np.exp(-((np.abs(k-.028)/.0085)**2+((np.mod(Ym,.075)-.0375)/.0085)**2));c=c*(1+.18*rv)[...,None];bump+=90*rv;ru=np.exp(-(k/.03)**2)*sm(.62,.78,ns(np.stack([Zm*30,Ym*5,Zm*0+seed+3],-1),1,6,2))*amt;rs=tile_(RUST,h,w,1.);c=c*(1-ru[...,None]*.8)+rs*ru[...,None]*.8;g=g+120*ru
    chip=sm(.80,.86,ns(np.stack([Zm*9,Ym*9,Zm*0+seed],-1),1,21,4))*amt;c=mixc(c,(96,60,42),chip*.85);g=g+100*chip;bump-=50*chip;return c,np.clip(g,0,255),bump
LIV=[dict(low=(176,22,30),mid=(246,190,28),top=(238,226,196),line=(120,12,20),name='സൂപ്പർ ഫാസ്റ്റ്',ink=(255,244,214),edge=(90,6,14)),
     dict(low=(18,72,150),mid=(236,238,240),top=(34,120,196),line=(232,60,40),name='ചങ്ങാതി',ink=(255,214,40),edge=(8,30,84)),
     dict(low=(8,96,66),mid=(250,214,60),top=(238,240,226),line=(200,40,34),name='മലബാർ എക്സ്പ്രസ്',ink=(255,250,230),edge=(4,48,34))]
WB=[(3.25-i*1.08-.96,3.25-i*1.08) for i in range(7)] # window bays, back edge and front edge in metres
SY=(.40,2.78) # what the side pictures cover
def paint_side(k,flip=False): # flip: lettering reversed, for the side the picture is mirrored on
    L=LIV[k];x,y,w,h=CELL['side'];FL=(lambda m:m[:,::-1]) if flip else (lambda m:m);pos_=lambda z:(5+z) if flip else (5-z);Z,Y=np.meshgrid(5-(np.arange(w)+.5)/w*10,SY[1]-(np.arange(h)+.5)/h*(SY[1]-SY[0]));c=np.empty((h,w,3));c[:]=L['low'];f=lambda e:sm(e-.006,e+.006,Y)
    if k==0:c=mixc(c,L['mid'],f(1.16)*(1-f(1.36)));c=mixc(c,L['line'],f(1.10)*(1-f(1.14)));c=mixc(c,L['top'],f(1.36));c=mixc(c,L['low'],f(2.36)*(1-f(2.52)))
    else:
        c=mixc(c,L['top'],f(1.34));c=mixc(c,L['mid'],f(2.34)*(1-f(2.46)))
        for a,b,cc,ph in((.34,.17,L['mid'],0.),(.34,.07,L['line'],.9),(.30,.05,L['top'],1.7)): # airbrushed swooshes
            e=.92+a*np.sin(Z*.62+ph)*sm(-5,2,Z);t=b*(.35+.9*sm(-5,4.5,Z));c=mixc(c,cc,sm(t+.012,t-.012,np.abs(Y-e))*(1-f(1.31)))
        for z0,s in((-4.45,.20),(4.1,.15)): # painted flowers
            r=np.hypot(Z-z0,(Y-.98));an=np.arctan2(Y-.98,Z-z0);c=mixc(c,(255,250,240),sm(.01,-.01,r-s*(.72+.28*np.cos(an*6))));c=mixc(c,L['line'],sm(.01,-.01,r-s*(.50+.22*np.cos(an*6))));c=mixc(c,L['ink'] if k==1 else (250,200,40),sm(.01,-.01,r-s*.22))
    px=w/10.;mir=lettering(w,h,L['name'],150 if k!=1 else 175,pos_(-.17)*px,(SY[1]-.93)/(SY[1]-SY[0])*h,3.6*px);c=outlined(c,FL(mir),L['ink'],L['edge'],9)
    for t,z,yy,s in(('ചവിട്ടുപടിയിൽ നിൽക്കരുത്',3.0,2.43,24),('KERALA' if k==0 else 'LIMITED STOP',-1.6,2.43,34)):c=outlined(c,FL(lettering(w,h,t,s,pos_(z)*px,(SY[1]-yy)/(SY[1]-SY[0])*h)),(60,20,20) if k==2 else (255,250,236),L['line'],3)
    for a,b in WB:c=c*(1-.30*np.exp(-((Y-1.40)/.035)**2)*(Z>a-.03)*(Z<b+.03))[...,None]
    c,g,bm=weather(c,Z,Y,[4.62,3.4,2.2,1.05,-.05,-1.15,-2.2,-3.45,-4.7],k+1);bm-=70*np.exp(-((Y-1.36)/.008)**2)+70*np.exp(-((Y-2.32)/.008)**2)
    for z in(2.45,-2.75):r=np.hypot(Z-z,Y-.47);soot=np.exp(-np.maximum(0,r-.56)/.10);c=mixc(c,(52,40,34),soot*.75);g=np.maximum(g,200*soot)
    if not flip:return put('side',c,g,0,bm,(0,460*k))
    def crop(cell,z0,z1,y0,y1,dy):
        i0,i1=int((5-z1)*px),int((5-z0)*px);j0,j1=int((SY[1]-y1)/(SY[1]-SY[0])*h),int((SY[1]-y0)/(SY[1]-SY[0])*h);_,_,W_,H_=CELL[cell];r=lambda a:np.asarray(Image.fromarray(np.clip(a[j0:j1,i0:i1],0,255).astype('uint8')).resize((W_,H_),Image.LANCZOS),float);put(cell,r(c),r(g),0,r(bm),(0,dy))
    crop('nameB',*NB,181*k);crop("bandB",-5,5,*BAND,31*k)
def paint_front(k):
    L=LIV[k];x,y,w,h=CELL['front'];X,Y=np.meshgrid(((np.arange(w)+.5)/w-.5)*2.04,2.98-(np.arange(h)+.5)/h*2.63);c=np.empty((h,w,3));c[:]=L['low'];f=lambda e:sm(e-.006,e+.006,Y);ax=np.abs(X)
    c=mixc(c,L['top'],f(1.32));c=mixc(c,L['mid'],sm(.012,-.012,np.abs(Y-(1.10+.18*np.cos(X*2.1)))-.055));c=mixc(c,L['line'],sm(.010,-.010,np.abs(Y-(1.01+.18*np.cos(X*2.1)))-.018));c=mixc(c,L['low'],f(2.30))
    s=h/2.63;c=outlined(c,lettering(w,h,L['name'],46,w/2,(2.98-2.83)*s,w*.8),L['ink'],L['edge'],5);c=outlined(c,lettering(w,h,{0:'സ്വാഗതം',1:'ശുഭയാത്ര',2:'ശുഭയാത്ര'}[k],30,w/2,(2.98-1.255)*s),L['ink'],L['edge'],5)
    c,g,b=weather(c,X*1.0,Y,[],k+5,.38);b-=60*np.exp(-((Y-1.34)/.008)**2)
    put('front',c,g,0,b,(400*k,0))
    x,y,w,h=CELL['rear'];X,Y=np.meshgrid(((np.arange(w)+.5)/w-.5)*2.04,2.80-(np.arange(h)+.5)/h*2.4);c=np.empty((h,w,3));c[:]=L['low'];c=mixc(c,L['top'],sm(1.30,1.31,Y));c=mixc(c,L['mid'],sm(1.14,1.15,Y)*sm(1.29,1.28,Y));c=outlined(c,lettering(w,h,'STOP',34,w*.80,h*.80),(255,240,90),(90,10,10),3);c=outlined(c,lettering(w,h,L['name'],30,w*.5,h*.545,w*.7),L['edge'],(255,250,236),3);c,g,b=weather(c,X,Y,[-.55,.55],k+9,.5,amt=1.2);put('rear',c,g,0,b,(262*k,0))
SWATCH={}
def paint_rest():
    x,y,w,h=CELL['roof'];Z,Y=np.meshgrid(np.linspace(0,10,w),np.linspace(0,2,h));c=np.empty((h,w,3));c[:]=(206,200,184);c,g,b=weather(c,Z,Y+2,[1,2.2,3.4,4.6,5.8,7,8.2,9.2],14,amt=1.3);gr=ns(np.stack([Z*1.2,Y*3,Z*0],-1),1,31,4);c=mixc(c,(112,92,70),sm(.45,.8,gr)*.55);put('roof',c,g+60,0,b)
    x,y,w,h=CELL['canvas'];X,Y=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h));wr=ns(np.stack([X*7,Y*3,X*0],-1),1,41,4);fd=np.sin((X*3+wr*2.2)*9)*.5+.5;c=np.array([238,174,20.])*(.76+.30*wr+.10*fd)[...,None];c=mixc(c,(120,86,40),sm(.60,.85,ns(np.stack([X*5,Y*5,X*0],-1),1,43,4))*.5);seam=np.exp(-((np.mod(Y*4,1)-.5)/.012)**2);c*=(1-.5*seam)[...,None];st=np.exp(-((np.abs(np.mod(Y*4,1)-.5)-.035)/.006)**2)*(np.mod(X*46,1)<.6);c=mixc(c,(255,236,170),st*.7);put('canvas',c,np.full((h,w),165.),0,128+110*(wr-.5)+40*(fd-.5)-60*seam)
    x,y,w,h=CELL['black'];X,Y=np.meshgrid(np.linspace(0,1.2,w),np.linspace(0,1.2,h));c=np.empty((h,w,3));c[:]=(22,22,25);c,g,b=weather(c,X,Y+.25,[],23,.22,(120,82,56),.55);put('black',c,g*.8,0,b)
    x,y,w,h=CELL['tread'];X,Y=np.meshgrid(np.arange(w)/w,np.arange(h)/h);v=np.abs(Y-.5)*2;lug=np.mod(X*30+np.sign(Y-.5)*.5+v*.9,1);gv=((np.abs(v-.32)<.05)|(np.abs(v-.02)<.04)|((lug<.24)&(v>.42)))*1.;t=np.asarray(Image.fromarray(tile_(ph1('metal_plate'),h,w,2).astype('uint8')),float);c=(np.array([46,43,41.])*(1-.72*gv[...,None]))*(.8+.4*t/t.mean())[...,None];c=mixc(c,(118,88,64),sm(.45,.8,ns(np.stack([X*30,Y*4,X*0],-1),1,51,3))*.45);put('tread',c,np.full((h,w),215.),0,170-120*gv)
    n=124;X,Y=np.meshgrid(np.linspace(-1,1,n),np.linspace(-1,1,n));r=np.hypot(X,Y);an=np.arctan2(Y,X);c=np.empty((n,n,3));c[:]=(40,38,37);c*=(1+.25*np.exp(-((r-.86)/.015)**2)+.2*np.exp(-((r-.74)/.01)**2))[...,None];rim=r<.62;c[rim]=(188,60,44);c=mixc(c,(210,206,196),((r<.62)&(r>.555))*1.);c=mixc(c,(60,20,16),np.exp(-((r-.42)/.05)**2)*.7);holes=np.exp(-((np.hypot(r-.46,(np.mod(an/6.2832*8,1)-.5)*.36))/.055)**2);c=mixc(c,(14,12,12),holes);c=mixc(c,(150,146,140),(r<.24)*1.);nut=np.exp(-((np.hypot(r-.31,(np.mod(an/6.2832*8+.5,1)-.5)*.24))/.030)**2);c=mixc(c,(200,196,186),nut);c=mixc(c,(52,48,46),np.exp(-((r-.24)/.012)**2)+np.exp(-((r-.10)/.012)**2)*.7);d=ns(np.stack([X*5,Y*5,X*0],-1),1,61,4);c=mixc(c,(128,90,62),sm(.42,.75,d)*.55);put('wheel',c,np.where(r<.62,120.,215.),0,128+60*nut-60*holes)
    x,y,w,h=CELL['grille'];X,Y=np.meshgrid(np.arange(w)/w,np.arange(h)/h);s=np.abs(np.mod(Y*7,1)-.5)*2;c=np.array([176,178,182.])*(.12+.9*sm(.35,.7,s))[...,None];c*=(1-.6*(np.abs(np.mod(X*9,1)-.5)>.47))[...,None];put('grille',c,90+80*(1-s),190,60+140*s)
    for cell,bg,ink,t in(('plateB',(248,206,30),(16,16,18),'KL 00\nAB 4321'),('plateA',(248,206,30),(16,16,18),'KL 00\nT 2468')):
        x,y,w,h=CELL[cell];c=np.empty((h,w,3));c[:]=bg;m=sum(lettering(w,h,l,30,w/2,h*(.28+.46*i)) for i,l in enumerate(t.split('\n')));c=mixc(c,ink,np.clip(m,0,1));X,Y=np.meshgrid(np.arange(w),np.arange(h));e=(X<2)|(Y<2)|(X>w-3)|(Y>h-3);c[e]=(30,30,30);put(cell,c*(.9+.15*ns(np.stack([X*.1,Y*.1,X*0.],-1),1,3,2))[...,None],np.full((h,w),110.))
    n=120;X,Y=np.meshgrid(np.linspace(-1,1,n),np.linspace(-1,1,n));r=np.hypot(X,Y);c=np.empty((n,n,3));c[:]=(236,238,232);c*=(.72+.28*np.cos(X*34))[...,None];c*=(1-.35*sm(.5,1,r))[...,None];c=mixc(c,(255,250,220),np.exp(-(r/.3)**2));put('lamp',c,np.full((n,n),30.))
    x,y,w,h=CELL['seat'];X,Y=np.meshgrid(np.arange(w)/w,np.arange(h)/h);wr=ns(np.stack([X*6,Y*6,X*0],-1),1,71,3);q=np.minimum(np.abs(np.mod(X*4,1)-.5),np.abs(np.mod(Y*4,1)-.5));c=np.array([44,72,128.])*(.65+.5*wr)[...,None]*(1-.35*(np.abs(np.mod(X*4,1))<.05))[...,None];put('seat',c,np.full((h,w),130.),0,128+80*(wr-.5))
    x,y,w,h=CELL['cab'];X,Y=np.meshgrid(np.arange(w)/w,np.arange(h)/h);c=np.array([150,146,130.])*(.7+.4*ns(np.stack([X*5,Y*5,X*0],-1),1,81,3))[...,None];put('cab',c,np.full((h,w),190.))
def sw(c,rough=.5,metal=0.):
    k=(tuple(c),rough,metal)
    if k not in SWATCH:
        i=len(SWATCH);assert i<64;SWATCH[k]=i;x,y,_,_=CELL['sw'];x+=i%8*16;y+=i//8*16;COL[y:y+16,x:x+16]=c;ORM[y:y+16,x:x+16]=(128,rough*255,metal*255)
    i=SWATCH[k];x,y,_,_=CELL['sw'];return np.array([(x+i%8*16+8)/A,(y+i//8*16+8)/AH])
# ---------------- shapes
class Mesh:
    lite=False # the light version, for vehicles in the distance, leaves out everything too small to see
    def __init__(s):s.v=[];s.t=[];s.u=[];s.g=[];s.r=[];s.n=0;s.N=[]
    def add(s,v,t,u,glow=0.,region=0,nrm=None):
        v=np.asarray(v,float);u=np.asarray(u,float);u=np.tile(u,(len(v),1)) if u.ndim==1 else u;t=np.asarray(t,int);s.N.append(weldn(v,trin(v,t)) if nrm is None else nrm);s.v.append(v);s.t.append(t+s.n);s.u.append(u);s.g.append(np.full(len(v),float(glow)));s.r.append(np.full(len(v),region));s.n+=len(v)
    def out(s):return [np.concatenate(a) for a in(s.v,s.N,s.u,s.g,s.r,s.t)]
def cuv(cell,u,v,k=0):x,y,w,h=CELL[cell];return np.stack([(x+1+np.clip(u,0,1)*(w-2))/A,(y+1+np.clip(v,0,1)*(h-2))/AH],-1)
def rbox(m,c,s,r,uv,seg=3,rot=None,**k): # box with rounded edges
    if m.lite and sorted(s)[1]<.13:return
    if m.lite:
        q=np.array([[x,y,z] for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)])*s+c;f=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];v=q[np.array(f)].reshape(-1,3);t=[[i*4,i*4+a,i*4+a+1] for i in range(6) for a in(1,2)];return m.add(v,t,uv,**k)
    c=np.array(c,float);s=np.array(s,float)/2;r=min(r,s.min()*.98);V=[];T=[];n=0;q=np.sin(np.linspace(-1,1,2*seg+2)*np.pi/2)
    for ax in range(3):
        for sg in(-1,1):
            a,b=(ax+1)%3,(ax+2)%3;ga=np.concatenate([[-1.],np.linspace(-.7,-0,seg)[:0],[-.55,.55],[1.]]);P=np.zeros((4,4,3));P[...,ax]=sg;P[...,a]=ga[:,None];P[...,b]=ga[None];
            full=P.copy();core=np.clip(full,-1,1);pos=np.zeros_like(P);
            for i in range(3):inner=s[i]-r;pos[...,i]=np.where(np.abs(core[...,i])<.99,np.sign(core[...,i])*inner,np.sign(core[...,i])*inner)
            d=np.where(np.abs(core)>=.99,np.sign(core),0.);d=d/np.linalg.norm(d,axis=-1,keepdims=True);v=(pos+d*r).reshape(-1,3);nn=d.reshape(-1,3);t=grid(4,4);t=t if sg>0 else t[:,::-1];
            f=np.cross(v[t[4,1]]-v[t[4,0]],v[t[4,2]]-v[t[4,0]]);t=t if f[ax]*sg>0 else t[:,::-1];V.append(np.c_[v,nn]);T.append(t+n);n+=16
    V=np.concatenate(V);p,nn=V[:,:3],V[:,3:]
    if rot is not None:p=p@rot.T;nn=nn@rot.T
    m.add(p+c,np.concatenate(T),uv,nrm=nn,**k)
def tube(m,path,r,uv,seg=8,closed=False,**k):
    if m.lite and r<.021:return
    if m.lite:seg=4
    p=np.array(path,float);n=len(p);d=(np.roll(p,-1,0)-np.roll(p,1,0)) if closed else np.gradient(p,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9;up=np.array([0,1.,0]) if abs(d[:,1]).mean()<.8 else np.array([0,0,1.]);x=np.cross(d,up);x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9;y=np.cross(x,d);b=np.linspace(0,2*np.pi,seg+1);v=(p[:,None]+r*(np.cos(b)[None,:,None]*x[:,None]+np.sin(b)[None,:,None]*y[:,None]));nn=(np.cos(b)[None,:,None]*x[:,None]+np.sin(b)[None,:,None]*y[:,None])
    if closed:v=np.concatenate([v,v[:1]]);nn=np.concatenate([nn,nn[:1]]);n+=1
    t=grid(n,seg+1);v=v.reshape(-1,3);nn=nn.reshape(-1,3);f=np.cross(v[t[0,1]]-v[t[0,0]],v[t[0,2]]-v[t[0,0]]);t=t if f@nn[t[0,0]]>0 else t[:,::-1];m.add(v,t,uv,nrm=nn,**k)
def lathe(m,c,prof,uv,axis='z',seg=20,uvf=None,flip=1,**k): # profile of (radius, offset along the axis)
    if m.lite:seg=10
    pr=np.array(prof,float);b=np.linspace(0,2*np.pi,seg+1);R=pr[:,0][:,None];o=pr[:,1][:,None]*np.ones(seg+1);X,Y=R*np.cos(b),R*np.sin(b);v={'z':np.stack([X,Y,o*flip],-1),'x':np.stack([o*flip,Y,X],-1),'y':np.stack([X,o*flip,Y],-1)}[axis].reshape(-1,3);t=grid(len(pr),seg+1);n=trin(v,t);cen=np.array([0,0,0.]);cen['xyz'.index(axis)]=pr[:,1].mean()*flip;t=t if ((v-cen)*n).sum()>0 else t[:,::-1];u=uv if uvf is None else uvf(X.ravel(),Y.ravel(),np.repeat(np.arange(len(pr)),seg+1),np.tile(b,len(pr)));m.add(v+np.array(c,float),t,u,**k)
def rrect(cx,cy,w,h,r,n=5):
    o=[]
    for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for a in np.radians(np.linspace(a0,a0+90,n)):o.append((cx+sx*(w/2-r)+r*np.cos(a),cy+sy*(h/2-r)+r*np.sin(a)))
    return np.array(o)
def sdr(x,y,cx,cy,w,h,r):qx=np.abs(x-cx)-w/2+r;qy=np.abs(y-cy)-h/2+r;return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
def outline(T): # the closed loops round a flat mesh
    e={}
    for t in T:
        for i in range(3):e[(t[i],t[(i+1)%3])]=1
    nx={}
    for a,b in e:
        if (b,a) not in e:nx.setdefault(a,[]).append(b)
    L=[]
    while nx:
        a=next(iter(nx));l=[a]
        while True:
            b=nx[l[-1]].pop()
            if not nx[l[-1]]:del nx[l[-1]]
            if b==a:break
            l.append(b)
        L.append(l)
    return L
def simpler(p,tol=.0022): # drop points that lie on a straight run
    p=list(map(tuple,p));k=True
    while k and len(p)>4:
        k=False;o=[];n=len(p);skip=False
        for i in range(n):
            a,b,c=np.array(o[-1] if o else p[i-1]),np.array(p[i]),np.array(p[(i+1)%n]);d=c-a;l=np.hypot(*d);h=abs(d[0]*(b-a)[1]-d[1]*(b-a)[0])/max(l,1e-9)
            if not skip and h<tol and (b-a)@(c-b)>0 and n>4:k=True;skip=True;continue
            skip=False;o.append(p[i])
        p=o
    return np.array(p)
def panel(m,a,b,step,f,pos,uv,out,region=0,bands=None):
    """a sheet over (p,q) cut where f<0 and shaped by pos. With bands, each strip is flat enough to fill straight from its outline."""
    import mapbox_earcut as ec;P=np.linspace(a[0],a[1],round((a[1]-a[0])/step)+1);Q=np.linspace(b[0],b[1],round((b[1]-b[0])/step)+1);p,q=[x.ravel() for x in np.meshgrid(P,Q,indexing='ij')];g=grid(len(P),len(Q));out=np.array(out,float);e=1e-3
    for y0,y1 in zip(bands,bands[1:]) if bands else [(None,None)]:
        h=f if y0 is None else (lambda x,y:np.minimum(f(x,y),np.minimum(y-y0,y1-y)));v=h(p,q)
        if v.max()<=0:continue
        X,T,_=clipmesh(np.c_[p,q],g,v)
        if bands:
            L=[simpler(X[l]) for l in outline(T)];ar=lambda l:np.sum(l[:,0]*np.roll(l[:,1],-1)-np.roll(l[:,0],-1)*l[:,1])/2;sg=np.sign(ar(max(L,key=lambda l:abs(ar(l)))));outer=[l for l in L if ar(l)*sg>1e-5];holes=[l for l in L if ar(l)*sg<-1e-5];VX=[];TT=[];n=0
            for o in outer:
                lo,hi=o.min(0),o.max(0);mine=[l for l in holes if (l.min(0)>=lo-1e-6).all() and (l.max(0)<=hi+1e-6).all()];pts=np.concatenate([o]+mine);ends=np.cumsum([len(o)]+[len(l) for l in mine]).astype('u4');t=ec.triangulate_float64(pts,ends).reshape(-1,3).astype(int);VX.append(pts);TT.append(t+n);n+=len(pts)
            X=np.concatenate(VX);T=np.concatenate(TT)
        mid=X[T].mean(1);assert h(mid[:,0],mid[:,1]).min()>-.03,'a panel bridges an opening'
        x,y=X.T;N=np.cross(pos(x+e,y)-pos(x-e,y),pos(x,y+e)-pos(x,y-e));N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;N*=np.sign(N@out)[:,None]+(N@out==0)[:,None];V=pos(x,y);fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);bad=(fn@out)<0;T=T.copy();T[bad]=T[bad][:,::-1];m.add(V,T,uv(x,y),region=region,nrm=N)
RUB=lambda:sw((20,20,22),.75);CHR=lambda:sw((205,208,212),.22,.9);ALU=lambda:sw((168,170,172),.42,.8);DRK=lambda:sw((26,25,25),.85)
def wheel(m,x,y,z,r,w,side):
    uvf=lambda X,Y,i,b:np.where((i[:,None]<4)|(i[:,None]>99),cuv('wheel',.5+X/r*.5*.99,.5+Y/r*.5*.99),cuv('tread',b/(2*np.pi),np.clip((i-3)/4.,0,1)))
    lathe(m,(x,y,z),[(0,w*.36),(r*.24,w*.36),(r*.26,w*.22),(r*.60,w*.10),(r*.60,w*.10),(r*.64,w*.44),(r*.90,w*.50),(r,w*.34)],None,'x',20,lambda X,Y,i,b:cuv('wheel',.5+X/r*.495,.5+Y/r*.495),flip=side);lathe(m,(x,y,z),[(r,w*.34),(r*1.01,w*.15),(r*1.01,-w*.15),(r,-w*.34),(r*.6,-w*.4)],None,'x',20,lambda X,Y,i,b:cuv('tread',b/(2*np.pi),np.clip(i/3.,0,1)),flip=side)
def finish(m,n0=''):v,N,u,g,r,t=m.out();print(n0,len(v),'verts',len(t),'tris',v.min(0).round(2),v.max(0).round(2));return v,N,u,g,r,t
exec(open('vehicle_bus.py').read());exec(open('vehicle_auto.py').read())
if __name__=='__main__':
    for k in range(3):paint_side(k);paint_side(k,True);paint_front(k)
    paint_rest();B=bus();G_=busglass();T_=auto();H_=autoglass();Mesh.lite=True;BF=bus();TF=auto()
    e=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
    def jpg(a,s,q):b=io.BytesIO();Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((s,s*AH//A),Image.LANCZOS).save(b,'WEBP',quality=q,method=5);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    o='// The bus and the autorickshaw, built and painted by tools/vehicles.py.\nconst VEHICLES = {\n  map: "'+jpg(COL,2048,84)+'",\n  orm: "'+jpg(ORM,1024,80)+'",\n  // how far to slide the picture for each livery: side, front, rear, far-side name, far-side band\n  shift: '+json.dumps([[0,0],[0,460/AH],[400/A,0],[262/A,0],[0,181/AH],[0,31/AH]])+',\n'
    for k,x in(('bus',B),('busGlass',G_),('auto',T_),('autoGlass',H_),('busFar',BF),('autoFar',TF)):
        v,N,u,g,r,t=finish(x,k);assert len(v)<65536;o+=f'  {k}: {{ pos: "{e(np.round(v*6000),"i2")}", nrm: "{e(np.round(N*127),"i1")}", uv: "{e(np.round(u*65535),"u2")}", glow: "{e(g*40,"u1")}", part: "{e(r,"u1")}", idx: "{e(t,"u2")}" }},\n'
    open(OUT+'/vehicles.js','w').write(o+'};\n');print(len(o)//1024,'KB');Image.fromarray(np.clip(COL,0,255).astype('uint8')).save('vehicle_paint.png')
