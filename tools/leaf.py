# leaf atlas 2048x1024, coloured from photographed leaves. cells: x,y,w,h in pixels
from tex import *
W_,H_=2048,1024;AT=Image.new('RGBA',(W_,H_),(60,90,30,0));rg=np.random.RandomState(7)
pal=np.asarray(Image.open(N+'ezt/16_BA.png').convert('RGBA'),float).reshape(-1,4);pal=pal[pal[:,3]>250][:,:3];pal=pal[pal[:,1]>pal[:,0]*1.05];pal=pal[np.argsort(pal@[.3,.59,.11])];pick=lambda t:pal[int(np.clip(t,0,.999)*len(pal))]
def frond(w,h,dead=False): # coconut frond, tip at the top, ~70 pairs of leaflets
    S=3;im=Image.new('RGBA',(w*S,h*S),(70,96,36,0));d=ImageDraw.Draw(im);cx=w*S/2;n=112
    for pas in(0,1):
        for i in range(n):
            t=(i+.5)/n;y=h*S*(1-.02-t*.93)
            an0=.8
            for s in(-1,1):
                if dead and rg.rand()<.22:continue
                ln=w*S*.5*(.30+.78*np.sin(np.clip(t*.86+.20,0,1)*np.pi)**.75)/np.cos(an0*.35)*(.92+.14*rg.rand());ln=min(ln,w*S*.49);an=np.radians(38+30*t+rg.randn()*4);dr=.10+.22*rg.rand();pts=[];m=9;bw=h*S*.0036*(1.1-.35*t)
                for k in range(m+1):
                    u=k/m;x=cx+s*ln*u*np.cos(an)/np.cos(an*.25);yy=y-ln*u*np.sin(an)*(1-.25*u)+ln*dr*u*u*.55;pts.append((x,yy))
                pts=np.array(pts);dv=np.gradient(pts,axis=0);nv=np.stack([-dv[:,1],dv[:,0]],1);nv/=np.linalg.norm(nv,axis=1,keepdims=True)+1e-9;wd=bw*np.sin(np.clip(np.linspace(.22,1,m+1),0,1)*np.pi*.99)**.7;c=pick(.34+.34*rg.rand()+.12*(pas-.5))*.6+np.array([70,104,34.])*.4;c=np.array([150,112,62.])*(.65+.5*rg.rand()) if dead else c*(.72+.38*pas)
                for sg,k in((1,1.12),(-1,.82)):d.polygon([tuple(q) for q in np.concatenate([pts,(pts+nv*wd[:,None]*sg)[::-1]])],fill=tuple(int(v) for v in np.clip(c*k,0,255))+(255,))
                d.line([tuple(q) for q in pts],fill=tuple(int(v) for v in np.clip(c*1.28+8,0,255))+(255,),width=1)
    rc=np.array([168,150,78.]) if not dead else np.array([128,92,52.])
    for k in range(60):t0,t1=k/60,(k+1)/60;r=w*S*.013*(1-.85*t0);d.polygon([(cx-r,h*S*(1-t0)),(cx+r,h*S*(1-t0)),(cx+r*.97,h*S*(1-t1)-2),(cx-r*.97,h*S*(1-t1)-2)],fill=tuple(int(v) for v in rc*(.85+.2*(k%2)))+(255,))
    return im.resize((w,h),Image.LANCZOS)
def bananaleaf(w,h):
    S=2;Y,X=np.mgrid[0:h*S,0:w*S];t=1-(Y+.5)/(h*S);x=((X+.5)/(w*S)-.5)*2;half=.93*np.clip(np.sin(np.clip(t*.94+.045,0,1)*np.pi),0,1)**.42;tear=np.zeros_like(x)
    for _ in range(26):
        s=rg.choice([-1,1]);t0=.08+.84*rg.rand();dp=.25+.6*rg.rand();sl=.10+.05*rg.rand();e=np.abs(t-t0-np.abs(x)*sl);tear=np.maximum(tear,(np.sign(x)==s)*(np.abs(x)>1-dp)*sm(.0055,.002,e/(.35+1.2*np.maximum(0,np.abs(x)-1+dp))))
    a=sm(half+.004,half-.004,np.abs(x))*(1-tear);v=ns(np.stack([(t-np.abs(x)*.13)*210,np.abs(x)*1.2+(x>0)*9,x*0],-1),1,3,2);br=ns(np.stack([x*3,t*9,x*0],-1),1,5,3);c=pick(.62)*(.62+.42*v+.45*(br-.5))[...,None]*[1.02,1.08,.8];mid=np.exp(-(x/.028)**2);c=mixc(c,(196,206,128),mid*.9);c=mixc(c,(150,120,60),sm(.90,1.,np.abs(x)/np.maximum(half,.05))*.55);im=np.dstack([np.clip(c,0,255),np.maximum(a,(np.abs(x)<.03)*(t<.98))*255]).astype('uint8');return Image.fromarray(im).resize((w,h),Image.LANCZOS)
from scipy import ndimage as ND
PM=N+'pm2/'
def cut(f,lo=20,keep=1200,solid=True): # lift each leaf or tuft off its black background
    a=np.asarray(Image.open(PM+f).convert('RGB'),float);m=ND.binary_fill_holes(ND.binary_closing(a.max(-1)>lo,iterations=1)) if solid else a.max(-1)>lo*.7;al=np.maximum(sm(lo*.6,lo*1.6,a.max(-1)),ND.binary_erosion(m,iterations=2)*1.)*m if solid else sm(lo,lo*2.2,a.max(-1));lb,n=ND.label(ND.binary_dilation(m,iterations=3));o=[]
    for i,sl in enumerate(ND.find_objects(lb)):
        if (lb[sl]==i+1).sum()>keep:o.append((sl,Image.fromarray(np.dstack([np.clip(a[sl]*1.35+6,0,255),al[sl]*(lb[sl]==i+1)*255]).astype('uint8'))))
    return o
def put(T,im,x,y,s,rot,anchor=(.5,1),gain=1.): # place a cut-out by its stalk
    q=im.resize((max(2,int(im.width*s)),max(2,int(im.height*s))),Image.LANCZOS);R=int(np.hypot(*q.size))+4;b=Image.new('RGBA',(2*R,2*R),(0,0,0,0));b.alpha_composite(q,(int(R-q.width*anchor[0]),int(R-q.height*anchor[1])));b=b.rotate(rot,Image.BICUBIC);a=np.asarray(b,float).copy();a[...,:3]=np.clip(a[...,:3]*gain,0,255);b=Image.fromarray(a.astype('uint8'));dx,dy=int(x-R),int(y-R);sx,sy=max(0,-dx),max(0,-dy)
    if dx<T.width and dy<T.height and sx<b.width and sy<b.height:T.alpha_composite(b,(max(0,dx),max(0,dy)),(sx,sy))
TUFT=[im for sl,im in cut('grass_medium_01__grass_medium_01_diff_1k.jpg',26,900,False) if sl[0].start>740 and im.width>150];BLADE=[im for sl,im in cut('grass_medium_02__grass_medium_02_diff_1k.jpg',18,1500) if im.height>im.width*2.2]
MANGO=[im for sl,im in cut('island_tree_02__island_tree_02_leaves_diff_1k.jpg',18,3000)];FERN=sorted([im for sl,im in cut('jacaranda_tree__jacaranda_tree_leaves_diff_1k.jpg',30,9000,False)],key=lambda i:-i.width);BLOOM=[im for sl,im in cut('periwinkle_plant__periwinkle_plant_diff_1k.jpg',30,3000) if np.asarray(im,float)[...,:3][np.asarray(im)[...,3]>200].mean(0)[2]>110];BLOOM=sorted(BLOOM,key=lambda i:-min(i.size))
print('tufts',len(TUFT),'blades',len(BLADE),'mango',len(MANGO),'fern',[i.size for i in FERN],'bloom',len(BLOOM))
def realtuft(w,h,dry):
    S=2;T=Image.new('RGBA',(w*S,h*S),(0,0,0,0))
    for i in range(16):im=BLADE[rg.randint(len(BLADE))];sc=h*S*(.6+.38*rg.rand())/im.height;put(T,im,w*S*(.5+(rg.rand()-.5)*.62),h*S*1.0,sc,(rg.rand()-.5)*62,gain=.75+.5*rg.rand())
    for i in range(13):im=TUFT[rg.randint(len(TUFT))];put(T,im,w*S*(.5+(rg.rand()-.5)*.66),h*S*1.02,w*S*(.34+.24*rg.rand())/im.width*1.25,(rg.rand()-.5)*22,gain=.7+.05*i)
    a=np.asarray(T.resize((w,h),Image.LANCZOS),float).copy();g=a[...,:3];a[...,:3]=np.clip(g*([1.5,1.28,.78] if dry else [.98,1.16,.72]),0,255);return Image.fromarray(a.astype('uint8'))
def mangospray(sz): # drooping whorls of long leaves on a thin stem
    T=Image.new('RGBA',(sz*2,sz*2),(0,0,0,0));d=ImageDraw.Draw(T);st=[(sz,sz*2),(sz*.98,sz*1.45),(sz*1.05,sz*.95),(sz*1.0,sz*.55)];d.line(st,fill=(96,78,48,255),width=11,joint='curve');nodes=[(sz*.98,sz*1.45),(sz*1.05,sz*.95),(sz*1.0,sz*.55)]
    for bx,by,tx,ty in((sz*1.0,sz*1.35,sz*1.55,sz*.95),(sz*1.02,sz*1.15,sz*.45,sz*.80)):d.line([(bx,by),(tx,ty)],fill=(96,78,48,255),width=8);nodes.append((tx,ty))
    for k,(x,y) in enumerate(nodes):
        for i in range(11):put(T,MANGO[rg.randint(len(MANGO))],x,y,sz*(.52+.16*rg.rand())/420,i/11*360+rg.randn()*12,(.5,1.),(.62+.05*i)*np.array([.88,1.12,.62]))
    return T.resize((sz,sz),Image.LANCZOS)
def fernspray(sz):
    T=Image.new('RGBA',(sz*2,sz*2),(0,0,0,0));d=ImageDraw.Draw(T);d.line([(sz,sz*2),(sz*1.02,sz*1.2),(sz,sz*.6)],fill=(92,74,46,255),width=11,joint='curve');f=FERN[0]
    for i in range(12):t=i/11;put(T,FERN[0 if i%3 else 1],sz*(1+.02*np.sin(t*3)),sz*(1.75-1.2*t),sz*(1.02-.25*t)/f.width,(18+48*t if i%2 else 162-48*t),(0.,.5),(.75+.4*t)*np.array([.90,1.12,.66]))
    return T.resize((sz,sz),Image.LANCZOS)
def tuft(w,h,n,dry=.15):
    S=3;im=Image.new('RGBA',(w*S,h*S),(70,100,40,0));d=ImageDraw.Draw(im)
    for i in range(n):
        x0=w*S*(.5+.40*(rg.rand()-.5)*1.7);ln=h*S*(.45+.52*rg.rand());ben=(rg.rand()-.5)*w*S*.75;b=w*S*(.008+.008*rg.rand());p=[];c=(np.array([176,158,92.]) if rg.rand()<dry else pick(.2+.7*rg.rand()))*(.6+.55*i/n)
        L_,R_=[],[]
        for k in range(8):u=k/7;x=x0+ben*u*u;y=h*S-ln*u*(1-.12*u*u);r=b*(1-u)**.7;L_.append((x-r,y));R_.append((x+r,y))
        d.polygon(L_+R_[::-1],fill=tuple(int(v) for v in np.clip(c,0,255))+(255,))
    return im.resize((w,h),Image.LANCZOS)
AT.paste(frond(320,1024),(0,0));AT.paste(frond(256,1024,True),(320,0));AT.paste(bananaleaf(256,1024),(576,0))
for k,(f,xy) in enumerate((('16_BA.png',(832,0)),)):AT.paste(Image.open(N+'ezt/'+f).convert('RGBA').resize((512,512),Image.LANCZOS),xy)
AT.paste(fernspray(512),(1344,0));AT.paste(mangospray(512),(832,512));AT.paste(realtuft(384,256,0),(1344,512));AT.paste(realtuft(384,256,1),(1344,768))
for i in range(2):q=BLOOM[0];z=180/max(q.size);q=q.resize((int(q.width*z),int(q.height*z)),Image.LANCZOS);AT.paste(q,(1862+(180-q.width)//2,6+i*200+(180-q.height)//2))
# palmyra: one round fan of stiff blades
fn=Image.new('RGBA',(186*4,186*4),(60,90,40,0));d=ImageDraw.Draw(fn);C=186*2
for i in range(46):
    an=np.radians(-128+256*i/45-90);ln=186*1.96*(.93+.07*np.cos(np.radians(-128+256*i/45)*.8));c=pick(.25+.4*rg.rand())*(.62 if i%2 else .92);w_=.052
    p0=(C,C);p1=(C+ln*.74*np.cos(an-w_),C+ln*.74*np.sin(an-w_));p2=(C+ln*np.cos(an),C+ln*np.sin(an));p3=(C+ln*.74*np.cos(an+w_),C+ln*.74*np.sin(an+w_));d.polygon([p0,p1,p2,p3],fill=tuple(int(v) for v in np.clip(c,0,255))+(255,));d.line([p0,p2],fill=tuple(int(v) for v in np.clip(c*1.3+10,0,255))+(255,),width=3)
AT.paste(fn.resize((186,186),Image.LANCZOS),(1859,210))
# a cluster of broad leaves for hedges and tea
cl=Image.new('RGBA',(320,512),(50,80,28,0));sp=mangospray(512);s2=Image.open(N+'ezt/16_BA.png').convert('RGBA')
for k in range(30):
    im=(sp if k%4==0 else s2);z=rg.randint(130,210);q=im.resize((z,z),Image.LANCZOS).rotate(rg.rand()*120-60,expand=True);a=np.asarray(q,float).copy();a[...,:3]=np.clip(a[...,:3]*(.5+.65*k/30),0,255);q=Image.fromarray(a.astype('uint8'));cl.alpha_composite(q,(int(np.clip(rg.randint(-20,190),0,319)),int(np.clip(rg.randint(0,330),0,511))))
AT.paste(cl,(1728,512))
# spread leaf colour under the transparent edges so nothing gets a halo
a=np.asarray(AT,float).copy();al=a[...,3:]/255;c=a[...,:3]*al;w=al.copy()
for r in(2,5,12,30):
    cb=np.dstack([np.asarray(Image.fromarray(np.clip(c[...,i],0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float) for i in range(3)]);wb=np.asarray(Image.fromarray((w[...,0]*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)[...,None]/255;m=(w<.02)&(wb>.004);fill=cb/np.maximum(wb,.004);c=np.where(m,np.clip(fill,0,255),c);w=np.where(m,1.,w)
rgb=np.where(al>0.02,a[...,:3],np.where(w>.5,c,[62,92,32]));AT=Image.fromarray(np.dstack([np.clip(rgb,0,255),a[...,3]]).astype('uint8'));AT.save('atlas.png');bg=Image.new('RGB',AT.size,(140,170,210));bg.paste(AT,(0,0),AT);bg.save('atlas_view.png')
