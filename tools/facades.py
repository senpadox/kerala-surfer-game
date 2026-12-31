# Paints everything flat that houses and shops need: doors, windows, stocked shop interiors, carving and shop signs.
from tex import *;from PIL import ImageFont
OUT=os.environ.get('OTTAM_OUT','..');rg=np.random.RandomState(12);A=2048;AT=Image.new('RGB',(A,A),(120,110,96));RO=np.full((A,A),190.);CE={}
FT=lambda s:ImageFont.truetype(N+'baloo.ttf',s,layout_engine=ImageFont.Layout.RAQM)
WD=op(N+'env/package/asset/Wood027_2K-JPG/Wood027_2K_Color.jpg',1024)*1.5;SH=op(PH+'painted_metal_shutter_diff_1k.jpg',1024);PW=lum(op(PH+'painted_plaster_wall_diff_1k.jpg',1024))
S=3
def cell(n,x,y,w,h,im,rough=190):CE[n]=[x/A,y/A,w/A,h/A];AT.paste(im.convert('RGB').resize((w,h),Image.LANCZOS),(x,y));RO[y:y+h,x:x+w]=rough
def wood(w,h,c,v=True,sc=1.):a=WD if not v else np.rot90(WD);Y,X=np.mgrid[0:h,0:w];t=a[(Y*sc).astype(int)%1024,(X*sc).astype(int)%1024];t=lum(t)/lum(t).mean();return Image.fromarray(np.clip(np.array(c,float)*(.35+.65*t)[...,None],0,255).astype('uint8'))
def bevel(im,b,up=True,k=.35): # a raised or sunken rectangle: light on one edge, shadow on the other
    a=np.asarray(im,float).copy();x0,y0,x1,y1=[int(v) for v in b];t=max(2,int((x1-x0)*.045));hi,lo=(1+k,1-k*1.4) if up else (1-k*1.4,1+k);a[y0:y0+t,x0:x1]*=hi;a[y0:y1,x0:x0+t]*=hi;a[y1-t:y1,x0:x1]*=lo;a[y0:y1,x1-t:x1]*=lo;return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def grime(im,amt=.35,seed=1):
    a=np.asarray(im,float);h,w=a.shape[:2];Y,X=np.mgrid[0:h,0:w];n=ns(np.stack([X/w*9,Y/h*2.2,X*0.],-1),1,seed,3);b=sm(.55,1.,Y/h);a=a*(1-amt*.5*sm(.45,.8,n)-amt*.4*b)[...,None];return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def glassy(w,h,warm=0,seed=0): # dark pane with the sky in it
    Y,X=np.mgrid[0:h,0:w]/np.array([h,w])[:,None,None];n=ns(np.stack([X*3+seed,Y*3,X*0],-1),1,seed+3,3);c=mixc(np.ones((h,w,3))*[30,40,44],np.array([128,160,176.]),sm(.35,.9,1-Y+.35*(n-.5)-.25*X)*.75);c=mixc(c,(255,206,120),np.full((h,w),warm*.7));return Image.fromarray(np.clip(c,0,255).astype('uint8'))
# ---------------- doors and windows
def kdoor():
    w,h=128*S,256*S;im=wood(w,h,(124,70,38));d=ImageDraw.Draw(im)
    for k in(0,1):
        x0=w*(.06+.45*k);x1=x0+w*.43
        for a,b in((.05,.24),(.28,.50),(.54,.74),(.78,.95)):im=bevel(im,(x0+w*.05,h*a,x1-w*.05,h*b));im=bevel(im,(x0+w*.11,h*(a+.03),x1-w*.11,h*(b-.03)),False)
    d=ImageDraw.Draw(im);d.rectangle((w*.49,0,w*.51,h),fill=(40,20,10))
    for y in(.26,.52,.76):
        for i in range(8):x=w*(.10+i*.115);d.ellipse((x-7,h*y-7,x+7,h*y+7),fill=(214,170,72));d.ellipse((x-4,h*y-6,x+1,h*y-1),fill=(255,232,160))
    for x in(.44,.56):d.ellipse((w*x-13,h*.51-13,w*x+13,h*.51+13),outline=(226,184,84),width=6)
    return grime(im,.3,2)
def pdoor():
    w,h=128*S,256*S;im=wood(w,h,(150,92,52),sc=.8)
    for a,b in((.06,.40),(.46,.92)):
        for k in(0,1):x0=w*(.12+.40*k);im=bevel(im,(x0,h*a,x0+w*.35,h*b));im=bevel(im,(x0+w*.05,h*(a+.025),x0+w*.30,h*(b-.025)),False)
    ImageDraw.Draw(im).rectangle((w*.86,h*.45,w*.91,h*.53),fill=(206,196,170));return grime(im,.25,3)
def cdoor():
    w,h=160*S,256*S;im=wood(w,h,(110,62,36));d=ImageDraw.Draw(im)
    for i in range(1,8):d.line((w*i/8,0,w*i/8,h),fill=(44,24,14),width=6)
    for y in(.2,.5,.8):d.rectangle((0,h*y-9,w,h*y+9),fill=(38,36,38));[d.ellipse((w*(i+.5)/8-7,h*y-7,w*(i+.5)/8+7,h*y+7),fill=(96,94,98)) for i in range(8)]
    return grime(im,.3,4)
def bars(): # Kerala window: thick wooden frame, upright bars, dark room behind, half the shutter open
    w=h=192*S;im=Image.new('RGB',(w,h),(18,14,12));a=np.asarray(im,float).copy();Y,X=np.mgrid[0:h,0:w]/h;a=mixc(a,(92,66,40),sm(.7,.1,np.hypot(X-.3,Y-.75))*.5);im=Image.fromarray(a.astype('uint8'));fr=wood(w,h,(112,62,34));m=Image.new('L',(w,h));d=ImageDraw.Draw(m);t=int(w*.075);d.rectangle((0,0,w,h),fill=255);d.rectangle((t,t,w-t,h-t),fill=0);d.rectangle((0,h*.32,w,h*.32+t*.8),fill=255);d.rectangle((w*.5-t*.4,0,w*.5+t*.4,h),fill=255)
    for i in range(11):x=t+(w-2*t)*(i+.5)/11;d.rectangle((x-6,t,x+6,h-t),fill=255)
    im.paste(fr,(0,0),m);a=np.asarray(im,float).copy();e=np.asarray(m.filter(ImageFilter.GaussianBlur(7)),float)/255;mm=np.asarray(m,float)/255;a*=(1-.55*np.roll(e,(5,5),(0,1))*(1-mm))[...,None]*1.;return grime(Image.fromarray(np.clip(a,0,255).astype('uint8')),.2,5)
def louvre(): # neutral grey, so each house can tint its own shutters
    w,h=144*S,256*S;a=np.full((h,w,3),214.);Y,X=np.mgrid[0:h,0:w]/np.array([h,w])[:,None,None];s=np.mod(Y*34,1);leaf=np.minimum(np.abs(X-.27),np.abs(X-.73))<.17;ins=leaf&(((Y>.05)&(Y<.47))|((Y>.53)&(Y<.95)));a*=np.where(ins,.42+.70*s,1.)[...,None];a*=(1-.7*np.exp(-((X-.5)/.008)**2))[...,None]
    for k in(.27,.73):a*=(1-.45*np.exp(-((np.abs(X-k)-.172)/.008)**2)*((Y>.05)&(Y<.95)))[...,None]
    a*=(.9+.16*tile_n(PW,h,w))[...,None];return grime(Image.fromarray(np.clip(a,0,255).astype('uint8')),.35,6)
def tile_n(t,h,w):Y,X=np.mgrid[0:h,0:w];u=t[Y%1024,X%1024];return u/t.mean()
def glasswin(warm=0): # modern house: aluminium sliders behind a welded grille
    w=h=192*S;im=glassy(w,h,warm,2);d=ImageDraw.Draw(im);a=np.asarray(im,float).copy();cur=(np.arange(w)/w>.62);a[:,cur]=a[:,cur]*.4+np.array([190,176,150.])*.5*(.8+.3*np.sin(np.arange(w)[cur]*.12))[None,:,None];im=Image.fromarray(np.clip(a,0,255).astype('uint8'));d=ImageDraw.Draw(im);c=(226,226,220)
    for x in(0,.5,1):d.rectangle((w*x-10,0,w*x+10,h),fill=c)
    for y in(0,1):d.rectangle((0,h*y-12,w,h*y+12),fill=c)
    g=(236,232,220)
    for i in range(1,7):d.line((w*i/7,0,w*i/7,h),fill=g,width=5)
    for y in(.28,.72):d.line((0,h*y,w,h*y),fill=g,width=5)
    for i in range(7):x=w*(i+.5)/7;d.polygon([(x,h*.40),(x+30,h*.5),(x,h*.60),(x-30,h*.5)],outline=g,width=5)
    return grime(im,.15,7)
def gothic():
    w,h=112*S,256*S;im=Image.new('RGB',(w,h),(30,26,30));d=ImageDraw.Draw(im);pal=[(190,40,46),(40,90,176),(240,190,60),(44,140,84),(150,60,150),(226,226,210)]
    for j in range(16):
        for i in range(6):c=np.array(pal[rg.randint(6)])*(.55+.6*rg.rand());d.polygon([(w*(i+.5)/6,h*j/16),(w*(i+1)/6,h*(j+.5)/16),(w*(i+.5)/6,h*(j+1)/16),(w*i/6,h*(j+.5)/16)],fill=tuple(int(min(255,v)) for v in c),outline=(24,22,26),width=5)
    d.rectangle((w*.47,0,w*.53,h),fill=(226,220,204));[d.rectangle((0,h*y-8,w,h*y+8),fill=(226,220,204)) for y in(.33,.66)];return im
def sash(): # colonial paned window
    w,h=144*S,224*S;im=glassy(w,h,0,5);d=ImageDraw.Draw(im);c=(238,234,222)
    for x in(0,.333,.667,1):d.rectangle((w*x-9,0,w*x+9,h),fill=c)
    for y in(0,.25,.5,.75,1):d.rectangle((0,h*y-9,w,h*y+9),fill=c)
    return grime(im,.2,8)
def shutterdoor(open_=0):
    n=256*S;a=np.asarray(Image.fromarray(np.clip(SH,0,255).astype('uint8')).resize((n,n),Image.LANCZOS),float).copy();a=a/a.mean()*150;im=Image.fromarray(np.clip(a,0,255).astype('uint8'));d=ImageDraw.Draw(im);d.rectangle((0,n-30,n,n),fill=(70,70,72));d.rectangle((n*.46,n-26,n*.54,n-10),fill=(190,186,170));return grime(im,.4,9)
def jali():
    n=192*S;Y,X=np.mgrid[0:n,0:n]/n;u,v=np.mod(X*4,1)-.5,np.mod(Y*4,1)-.5;r=np.hypot(u,v);an=np.arctan2(v,u);hole=(r<.30+.08*np.cos(4*an))&(r>.13);c=np.ones((n,n,3))*[236,230,214];c=mixc(c,(40,34,30),hole*1.);sh=np.roll(hole,(9,9),(0,1))&~hole;c=mixc(c,(170,160,140),sh*.6);return grime(Image.fromarray(c.astype('uint8')),.3,10)
def lattice(): # wooden gable screen
    n=200*S;im=wood(n,n,(122,70,38));a=np.asarray(im,float).copy();Y,X=np.mgrid[0:n,0:n]/n;h=(np.abs(np.mod((X+Y)*9,1)-.5)<.30)&(np.abs(np.mod((X-Y)*9,1)-.5)<.30);a=mixc(a,(22,12,8),h*1.);return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def clock():
    n=200*S;im=Image.new('RGB',(n,n),(226,220,204));d=ImageDraw.Draw(im);d.ellipse((12,12,n-12,n-12),fill=(250,248,238),outline=(60,48,40),width=22);f=FT(62)
    for i in range(12):an=np.radians(i*30-60);t=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][i];b=d.textbbox((0,0),t,font=f);x,y=n/2+n*.36*np.cos(an),n/2+n*.36*np.sin(an);d.text((x-(b[0]+b[2])/2,y-(b[1]+b[3])/2),t,fill=(30,24,22),font=f)
    for an,l,wd in((-60,.20,20),(60,.31,13)):r=np.radians(an);d.line((n/2,n/2,n/2+n*l*np.cos(r),n/2+n*l*np.sin(r)),fill=(24,20,20),width=wd)
    return im
for n,x,w,h,f,r in(('kdoor',0,128,256,kdoor,120),('pdoor',128,128,256,pdoor,110),('cdoor',256,160,256,cdoor,130),('bars',416,192,192,bars,140),('louvre',608,144,256,louvre,170),('glass',752,192,192,glasswin,60),('gothic',944,112,256,gothic,70),('sash',1056,144,224,sash,60),('shutter',1200,256,256,shutterdoor,120),('jali',1456,192,192,jali,200),('lattice',1648,200,200,lattice,150),('clock',1848,200,200,clock,120)):cell(n,x,600,w,h,f(),r)
# ---------------- shop interiors, stocked to the ceiling
IW,IH=512*2,300*2
def room(back,light=(255,226,170)):
    Y,X=np.mgrid[0:IH,0:IW]/np.array([IH,IW])[:,None,None];c=np.ones((IH,IW,3))*back;c*=(.35+.75*sm(1.1,.2,np.hypot((X-.5)*1.1,Y-.05)))[...,None];c+=np.array(light)*(np.exp(-(((X-.5)/.10)**2+((Y-.03)/.09)**2))*.6)[...,None];return Image.fromarray(np.clip(c,0,255).astype('uint8'))
def shelf(im,y,c=(92,58,34),x0=0,x1=1,t=9):d=ImageDraw.Draw(im,'RGBA');d.rectangle((IW*x0,y,IW*x1,y+t),fill=c+(255,));d.rectangle((IW*x0,y+t,IW*x1,y+t+13),fill=(0,0,0,100));d.line((IW*x0,y,IW*x1,y),fill=(196,140,90,255),width=2)
def jar(d,x,y,w,h,c,lid=(200,40,36)): # stands on y
    d.rounded_rectangle((x,y-h,x+w,y),8,fill=(206,220,216));d.rounded_rectangle((x+3,y-h*.78,x+w-3,y-3),6,fill=tuple(c));d.rectangle((x+w*.12,y-h+5,x+w*.24,y-5),fill=(255,255,250));d.rounded_rectangle((x+2,y-h-9,x+w-2,y-h+5),4,fill=lid)
def pack(d,x,y,w,h,c):d.rectangle((x,y-h,x+w,y),fill=tuple(c));d.rectangle((x+w*.12,y-h*.72,x+w*.88,y-h*.40),fill=tuple(int(min(255,v*.4+150)) for v in c));d.line((x+w-2,y-h,x+w-2,y),fill=tuple(int(v*.5) for v in c),width=3)
def bunch(d,x,y,s,c=(240,196,40)):
    for r_ in range(6):
        for i in range(6):a=(i-2.5)*.26;X_=x+np.sin(a)*s*.42;Y_=y+r_*s*.20;k=.62+.09*i;d.ellipse((X_-s*.075,Y_,X_+s*.075,Y_+s*.30),fill=tuple(int(v*k) for v in c))
def person_(d,x,y,s,sh):d.ellipse((x-s*.16,y-s*1.0,x+s*.16,y-s*.64),fill=(112,72,48));d.pieslice((x-s*.17,y-s*1.04,x+s*.17,y-s*.66),180,360,fill=(22,16,14));d.rounded_rectangle((x-s*.34,y-s*.62,x+s*.34,y+s*.3),18,fill=sh)
BR=[(212,60,44),(244,190,52),(46,118,190),(60,150,84),(240,236,224),(226,110,40),(140,50,120),(250,220,120)]
def stock(im,rows,fn,y0=.10,y1=.70):
    for r_ in range(rows):y=IH*(y0+(y1-y0)*(r_+1)/rows);shelf(im,y);fn(ImageDraw.Draw(im),y,IH*(y1-y0)/rows*.80,r_)
    return im
def rowof(d,y,h,mk,a=22,b=48):
    x=8
    while x<IW-40:w=rg.randint(a,b);mk(d,x,y,w,h*(.6+.38*rg.rand()));x+=w+rg.randint(2,7)
def tea():
    im=stock(room((120,150,136)),3,lambda d,y,h,r_:rowof(d,y,h,(lambda d,x,y,w,h:jar(d,x,y,w,h,BR[rg.randint(8)])) if r_<2 else (lambda d,x,y,w,h:pack(d,x,y,w,h,BR[rg.randint(8)])),34,58));d=ImageDraw.Draw(im);[bunch(d,IW*x,6,110,c) for x,c in((.10,(242,198,44)),(.20,(200,70,50)),(.88,(242,198,44)))];person_(d,IW*.42,IH*.80,210,(236,232,220));return im
def grocery():
    im=stock(room((150,128,96)),4,lambda d,y,h,r_:rowof(d,y,h,lambda d,x,y,w,h:pack(d,x,y,w,h,BR[rg.randint(8)]),20,44),.05,.62);d=ImageDraw.Draw(im)
    for i in range(7):
        x=IW*(.07+i*.143);d.rounded_rectangle((x-64,IH*.74,x+64,IH*1.02),20,fill=(186,154,106));d.ellipse((x-60,IH*.69,x+60,IH*.80),fill=[(232,224,204),(170,60,30),(222,176,70),(120,80,44),(240,234,220),(94,110,50),(206,140,60)][i]);[d.point((x+rg.randint(-50,50),IH*.745+rg.randint(-22,22)),fill=(255,250,236)) for _ in range(150)]
    for i in range(9):x=IW*(.05+i*.11);d.rectangle((x,0,x+34,70+rg.randint(40)),fill=BR[rg.randint(8)])
    return im
def cloth():
    im=room((190,170,140));d=ImageDraw.Draw(im)
    for r_ in range(6):
        y=IH*(.10+.095*(r_+1));x=0
        while x<IW:w=rg.randint(50,90);c=np.array(BR[rg.randint(8)])*(.7+.4*rg.rand());[d.rectangle((x,y-46+k*11,x+w-4,y-46+k*11+9),fill=tuple(int(min(255,v*(.8+.1*k))) for v in c)) for k in range(4)];x+=w
        shelf(im,y,(110,80,50));d=ImageDraw.Draw(im)
    for i in range(8): # sarees on display
        x=IW*(.03+i*.122);c=np.array([(186,28,52),(20,110,80),(30,70,150),(238,226,190),(150,40,120),(230,150,30),(20,120,130),(238,226,190)][i]);[d.line((x+k*5,IH*.66,x+k*5+6*np.sin(k),IH),fill=tuple(int(min(255,v*(.7+.35*np.sin(k*1.1)**2))) for v in c),width=6) for k in range(19)];d.rectangle((x,IH*.90,x+96,IH*.95),fill=(222,176,72))
    return im
def fruit():
    im=room((110,130,90));d=ImageDraw.Draw(im);[bunch(d,IW*(.05+i*.10),4+rg.randint(20),130,[(242,198,44),(150,176,60),(200,70,50)][i%3]) for i in range(10)]
    for r_ in range(3):
        y=IH*(.60+.17*r_)
        for k in range(6):
            c=[(236,120,30),(200,40,40),(110,160,50),(246,190,60),(120,50,110),(90,130,40)][(k+r_*2)%6];x0=IW*k/6
            for _ in range(75):x=x0+rg.rand()*IW/6.2;q=y+rg.rand()*60;s=13+rg.rand()*5;v=.62+.5*rg.rand();d.ellipse((x-s,q-s,x+s,q+s),fill=tuple(int(min(255,u*v)) for u in c));d.ellipse((x-s*.5,q-s*.6,x-s*.1,q-s*.2),fill=tuple(int(min(255,u*v+70)) for u in c))
        d.rectangle((0,y+66,IW,y+80),fill=(140,98,58))
    return im
def halwa():
    im=stock(room((176,150,110),(255,236,190)),2,lambda d,y,h,r_:rowof(d,y,h,lambda d,x,y,w,h:jar(d,x,y,w,h,[(150,80,40),(230,180,80),(120,60,30)][rg.randint(3)]),44,64),.04,.42);d=ImageDraw.Draw(im)
    for r_ in range(3):
        for k in range(9):
            c=np.array([(196,34,40),(238,150,36),(40,130,70),(120,60,30),(240,206,80),(150,40,90),(60,30,24),(224,90,60),(230,220,170)][(k+r_*4)%9]);x=IW*(.012+k*.111);y=IH*(.48+r_*.17);d.rounded_rectangle((x,y,x+104,y+74),8,fill=tuple(int(v) for v in c*.62));d.rounded_rectangle((x,y,x+104,y+44),8,fill=tuple(int(v) for v in c));d.polygon([(x+10,y+6),(x+50,y+6),(x+24,y+36),(x+6,y+36)],fill=tuple(int(min(255,v+70)) for v in c));[d.ellipse((x+q,y+p,x+q+7,y+p+5),fill=(250,240,210)) for q,p in zip(rg.randint(6,92,7),rg.randint(4,36,7))]
        d.rectangle((0,y+76,IW,y+84),fill=(226,226,222))
    return im
def gold():
    im=room((150,30,44),(255,236,180));d=ImageDraw.Draw(im)
    for r_ in range(3):
        for k in range(7):
            x,y=IW*(.075+k*.142),IH*(.16+r_*.21);d.ellipse((x-52,y-44,x+52,y+56),fill=(110,14,28))
            for q in range(3):s=20+q*12;d.arc((x-s,y-42,x+s,y-30+s*1.6),10,170,fill=(252,206,84),width=5);[d.ellipse((x+s*np.cos(a)-4,y-36+s*.8+s*.8*np.sin(a)-4,x+s*np.cos(a)+4,y-36+s*.8+s*.8*np.sin(a)+4),fill=(255,232,140)) for a in np.linspace(.2,2.9,9)]
    d.rectangle((0,IH*.78,IW,IH),fill=(120,150,150));d.rectangle((0,IH*.78,IW,IH*.80),fill=(240,220,160));[d.ellipse((x,IH*.86+q,x+20,IH*.86+q+22),outline=(255,214,90),width=5) for x,q in zip(range(10,IW,34),rg.randint(-14,40,99))];return im
def spice():
    im=room((130,100,64));d=ImageDraw.Draw(im)
    for i in range(16):x=IW*(.02+i*.062);[d.ellipse((x+rg.randint(-12,12),k*13,x+rg.randint(14,28),k*13+22),fill=(176+rg.randint(-30,30),40,28)) for k in range(rg.randint(6,14))]
    for r_ in range(2):
        for k in range(7):
            c=np.array([(214,140,30),(150,36,24),(98,64,38),(196,170,90),(52,34,24),(170,96,40),(120,130,60)][(k+r_*3)%7]);x=IW*(.07+k*.143);y=IH*(.56+.27*r_);d.rounded_rectangle((x-70,y,x+70,y+130),24,fill=(180,148,102));d.polygon([(x-66,y+16),(x,y-64),(x+66,y+16)],fill=tuple(int(v) for v in c));d.polygon([(x-66,y+16),(x,y-64),(x-8,y+16)],fill=tuple(int(min(255,v*1.3)) for v in c));d.rectangle((x-26,y-30,x+26,y-6),fill=(250,246,230))
    return im
def craft():
    im=room((140,104,66));d=ImageDraw.Draw(im)
    for r_ in range(3):
        y=IH*(.30+.24*r_);shelf(im,y);d=ImageDraw.Draw(im);x=20
        while x<IW-80:
            k=rg.randint(4);w=rg.randint(50,90);h=rg.randint(70,120)
            if k==0:d.ellipse((x,y-h,x+w,y),fill=(206,160,60));d.ellipse((x+w*.2,y-h*.85,x+w*.5,y-h*.5),fill=(255,226,140))
            elif k==1:d.rectangle((x,y-h,x+w,y),fill=(120,66,36));d.ellipse((x+10,y-h+10,x+w-10,y-h*.35),fill=(40,140,70));d.ellipse((x+w*.3,y-h*.6,x+w*.7,y-h*.45),fill=(200,30,36))
            elif k==2:d.polygon([(x,y),(x+w*.2,y-h),(x+w*.8,y-h),(x+w,y)],fill=(196,150,96));[d.line((x,y-j*12,x+w,y-j*12),fill=(120,84,46),width=3) for j in range(1,h//12)]
            else:d.rounded_rectangle((x,y-h*.7,x+w,y),12,fill=(70,40,26));d.arc((x+w*.2,y-h,x+w*.8,y-h*.4),180,360,fill=(70,40,26),width=9)
            x+=w+14
    return im
for i,(n,f) in enumerate((('tea',tea),('grocery',grocery),('cloth',cloth),('fruit',fruit),('halwa',halwa),('gold',gold),('spice',spice),('craft',craft))):cell(n,i%4*512,i//4*300,512,300,f(),170)
# ---------------- carved bands
def carve(w,h,c,deity): # one storey of a gopuram: pillared niches full of figures
    im=Image.new('RGB',(w*2,h*2),tuple(c));d=ImageDraw.Draw(im);W_,H_=w*2,h*2;n=15;dk=tuple(int(v*.42) for v in c);lt=tuple(int(min(255,v*1.12)) for v in c)
    d.rectangle((0,0,W_,H_*.10),fill=lt);d.rectangle((0,H_*.90,W_,H_),fill=lt)
    for i in range(n):
        x=W_*(i+.5)/n;s=W_/n;d.rounded_rectangle((x-s*.34,H_*.20,x+s*.34,H_*.90),int(s*.3),fill=dk);hd=H_*.30+rg.rand()*8;q=tuple(int(v*(.80+.2*rg.rand())) for v in c);d.ellipse((x-s*.10,hd-s*.02,x+s*.10,hd+s*.22),fill=q);d.polygon([(x-s*.06,hd),(x,hd-s*.22),(x+s*.06,hd)],fill=lt);d.polygon([(x-s*.20,hd+s*.24),(x+s*.20,hd+s*.24),(x+s*.12,H_*.88),(x-s*.12,H_*.88)],fill=q)
        for sg in(-1,1):d.line((x+sg*s*.16,hd+s*.30,x+sg*s*.30,hd+s*(.10 if rg.rand()<.5 else .55)),fill=q,width=int(s*.08));d.rectangle((x+sg*s*.42-s*.05,H_*.10,x+sg*s*.42+s*.05,H_*.90),fill=lt);d.ellipse((x+sg*s*.42-s*.09,H_*.12,x+sg*s*.42+s*.09,H_*.24),fill=lt)
    for i in range(n*3):x=W_*(i+.5)/n/3;d.pieslice((x-W_/n/6.4,H_*.02,x+W_/n/6.4,H_*.20),0,180,fill=q)
    return grime(im,.45,20)
cell('tier',0,860,1024,176,carve(1024,176,(222,206,170),1),200)
def stripes(): # Napier Museum's banded brick
    w,h=512*2,176*2;Y,X=np.mgrid[0:h,0:w];b=np.mod(Y/h*8,1);c=np.ones((h,w,3))*[196,92,74];c=mixc(c,(238,226,196),(b>.5)*1.);c=mixc(c,(70,96,140),((b>.44)&(b<.5))*1.);br=((np.mod(Y,11)<1.4)|(np.mod(X+(Y//11%2)*16,32)<1.6))*1.;c*=(1-.22*br)[...,None]*tile_n(PW,h,w)[...,None];return grime(Image.fromarray(np.clip(c,0,255).astype('uint8')),.25,21)
cell('stripes',1024,860,512,176,stripes(),200)
def arches(): # pointed arcade, neutral, tinted per building
    w,h=512*2,176*2;im=Image.new('RGB',(w,h),(236,234,226));d=ImageDraw.Draw(im)
    for i in range(7):
        x=w*(i+.5)/7;s=w/7*.33;y0=h*.42
        for o,c in((10,(190,186,174)),(0,(40,46,50))):d.polygon([(x-s-o,h),(x-s-o,y0)]+[(x-(s+o)*np.cos(a)**1.,y0-(s+o)*1.25*np.sin(a)) for a in np.linspace(0,np.pi/2,9)]+[(x+(s+o)*np.cos(a),y0-(s+o)*1.25*np.sin(a)) for a in np.linspace(np.pi/2,0,9)]+[(x+s+o,y0),(x+s+o,h)],fill=c)
        [d.line((x-s+k*s*.4,h*.45,x-s+k*s*.4,h),fill=(120,130,134),width=5) for k in range(1,5)]
    d.rectangle((0,0,w,14),fill=(250,248,240));d.rectangle((0,22,w,26),fill=(180,176,164));return grime(im,.3,22)
cell('arches',1536,860,512,176,arches(),180)
# ---------------- shop signs, Malayalam over English
SG=[('chaya','ചായക്കട','Tea & snacks',0),('store','പലചരക്ക് കട','General store',1),('fruits','പഴം പച്ചക്കറി','Fruits & vegetables',2),('bakery','ബേക്കറി','Bakery & cool bar',3),('meals','ഊണ് റെഡി','Kerala meals',0),('medical','മെഡിക്കൽസ്','Medicals',2),('textile','തുണിക്കട','Textiles & kasavu',4),('barber','ബാർബർ ഷോപ്പ്','Gents salon',5),
 ('beachcafe','ബീച്ച് കഫേ','Beach café, Kovalam',6),('ayur','ആയുർവേദം','Ayurveda & massage',2),('eastfort','കിഴക്കേകോട്ട സ്റ്റോഴ്സ്','East Fort stores',1),('books','പുസ്തകശാല','Book house',5),('cliffcafe','ക്ലിഫ് കഫേ','Cliff café, Varkala',6),('surf','സർഫ് ഷോപ്പ്','Surf & yoga',3),('hboat','ഹൗസ് ബോട്ട്','Houseboat booking',5),('naadan','നാടൻ ഭക്ഷണം','Karimeen & kappa',0),
 ('spices','സുഗന്ധവ്യഞ്ജനം','Mattancherry spices',1),('antique','പുരാവസ്തു','Antiques, Jew Town',4),('kathakali','കഥകളി','Kathakali tonight',0),('teashop','മൂന്നാർ തേയില','Munnar tea',2),('choco','ഹോംമെയ്ഡ് ചോക്ലേറ്റ്','Homemade chocolate',4),('honey','കാട്ടുതേൻ','Forest honey',1),('goldshop','സ്വർണ്ണക്കട','Gold & diamonds, Thrissur',4),('pooram','പൂരം എക്സിബിഷൻ','Pooram exhibition',0),
 ('swaraj','സ്വരാജ് റൗണ്ട്','Swaraj Round stores',5),('matta','പാലക്കാടൻ മട്ട','Palakkadan rice',1),('kalpathy','കൽപ്പാത്തി കോഫി','Kalpathy filter coffee',4),('halwas','കോഴിക്കോടൻ ഹൽവ','Kozhikodan halwa',0),('biriyani','ബിരിയാണി','Malabar biriyani',2),('smstreet','മിഠായിത്തെരുവ്','Sweet Meat Street',3),('coffee','വയനാടൻ കാപ്പി','Wayanad coffee',1),('bamboo','മുള ഉൽപ്പന്നങ്ങൾ','Bamboo crafts',2),
 ('elaneer','ഇളനീർ','Tender coconut',2),('fortview','ഫോർട്ട് വ്യൂ','Fort view, Bekal',6),('mobile','മൊബൈൽ ഷോപ്പ്','Mobiles & recharge',5),('hardware','ഹാർഡ്‌വെയർ','Hardware & paints',1)]
PALS=[((176,18,28),(255,226,90),(255,255,240)),((246,196,34),(150,16,24),(40,20,10)),((12,104,66),(255,240,120),(255,255,250)),((236,240,240),(190,24,40),(30,50,110)),((92,14,40),(250,206,96),(255,240,210)),((20,64,140),(255,255,250),(255,220,90)),((16,120,140),(255,250,220),(255,236,150))]
for i,(n,ml,en,p) in enumerate(SG):
    w,h=512*2,92*2;bg,a,b=PALS[p];im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im);d.rectangle((8,8,w-9,h-9),outline=a,width=5)
    def fit(t,s,mw):
        f=FT(s)
        while d.textlength(t,font=f)>mw:s-=3;f=FT(s)
        return f
    f=fit(ml,112,w*.90);q=d.textbbox((0,0),ml,font=f);d.text((w/2-(q[0]+q[2])/2,h*.36-(q[1]+q[3])/2),ml,fill=a,font=f);f=fit(en,46,w*.8);q=d.textbbox((0,0),en,font=f);d.text((w/2-(q[0]+q[2])/2,h*.80-(q[1]+q[3])/2),en,fill=b,font=f);x,y=i%4*512,1044+i//4*92;cell('s_'+n,x,y,512,92,grime(im,.28,30+i),130)
# ---------------- wall posters: invented films and notices
for i,(t,u,c1,c2) in enumerate((('ഓട്ടം','A Vasu film',(190,30,40),(250,190,50)),('പൂരം','Coming soon',(30,40,110),(240,120,40)),('ഓണം','Mega sale',(20,120,70),(250,220,90)),('വള്ളംകളി','This Saturday',(16,110,150),(250,240,220)),('ചായ','₹10',(120,60,30),(250,220,160)),('നാടകം','Drama tonight',(110,20,90),(250,200,120)))):
    w,h=170*3,112*3;Y,X=np.mgrid[0:h,0:w]/np.array([h,w])[:,None,None];a=mixc(np.ones((h,w,3))*c1,c2,sm(.1,1.1,Y+.3*X));im=Image.fromarray(a.astype('uint8'));d=ImageDraw.Draw(im);d.ellipse((w*.60,h*.18,w*.86,h*.60),fill=(120,76,50));d.pieslice((w*.59,h*.14,w*.87,h*.56),180,360,fill=(24,18,16));d.pieslice((w*.48,h*.58,w*.98,h*1.5),180,360,fill=tuple(int(v*.6) for v in c1));f=FT(120);d.text((22,h*.12),t,fill=(255,250,230),font=f,stroke_width=5,stroke_fill=(30,16,16));d.text((26,h*.66),u,fill=(255,255,240),font=FT(44));cell(f'p{i}',i*172,1912,170,112,grime(im,.45,60+i),200)
# ---------------- pack
def b64(im,s,q):b=io.BytesIO();im.resize((s,s),Image.LANCZOS).save(b,'WEBP',quality=q,method=5);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
g=np.asarray(AT.convert('L'),float);orm=np.stack([np.clip(128+(g-blur(np.repeat(g[...,None],3,-1),6)[...,0])*1.3,0,255),RO,np.zeros_like(g)],-1)
o='// Doors, windows, shop interiors, carving and signs, painted by tools/facades.py.\nconst FACADES = {\n  map: "'+b64(AT,2048,80)+'",\n  orm: "'+b64(Image.fromarray(orm.astype('uint8')),1024,72)+'",\n  cells: '+json.dumps({k:[round(x,5) for x in v] for k,v in CE.items()})+',\n};\n'
open(OUT+'/facades.js','w').write(o);AT.save('facade_view.png');print(len(CE),'cells',len(o)//1024,'KB')
