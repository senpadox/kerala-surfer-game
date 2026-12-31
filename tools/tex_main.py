from tex import *
P=lambda n,s=1:np.stack(list(np.meshgrid(np.linspace(0,s,n,endpoint=False),np.linspace(0,s,n,endpoint=False)))+[np.zeros((n,n))],-1)
# 0 asphalt
a=op(N+'got/asphalt_02_diff_1k.jpg',1024);a2,n2,r2=ph('asphalt_04');fa=flatten(a,120,.8);m=.62*sm(6,40,np.abs(lum(blur(fa,14))-lum(fa)))+.22;c=flatten(a2,120,.8)*(1-m[...,None])*.80+fa*m[...,None]*1.0;n1=nfromh(lum(op(N+'got/asphalt_02_diff_1k.jpg',512)),.03);layer('asphalt',c,(n1+n2)/2,r2,.92,1024)
# 1 grass
g=op(N+'ez/package/src/app/public/grass.jpg',1024);g=tilesafe(flatten(g,100));lg=flatten(ph('leafy_grass')[0],120,.8);mk=sm(.50,.66,ns(np.stack([np.cos(P(1024)[...,0]*6.283)*1.6,np.sin(P(1024)[...,0]*6.283)*1.6+np.cos(P(1024)[...,1]*6.283)*1.6,np.sin(P(1024)[...,1]*6.283)*1.6],-1),1,31,3));g=mixc(g*1.25,lg*.72,mk*.8);layer('grass',g,rough=.92,own=.62,size=1024,hk=.09)
# 2 soil
p=ph('red_laterite_soil_stones');layer('soil',p[0]*1.25,p[1],p[2],.35,1024)
# 3 sand
p=ph('coast_sand_01') or ph('sand_01')
if p:layer('sand',*p,.75,1024)
else:f=A+'sandstone_cracks_2k_jpg/sandstone_cracks_';s=op(f+'diff_2k.jpg',1024);layer('sand',blur(s,1.5)*.6+op(A+'forrest_ground_03_2k_jpg/forrest_ground_03_diff_2k.jpg',1024)*.4,rough=.95,own=.2,size=512,hk=.03)
# 4 palm trunk: real bark, greyed, with the leaf-scar rings of a coconut palm
p=ph('palm_tree_bark')
b=op(N+'ezt/13_None.jpeg',1024);gr=lum(b)[...,None]*np.array([1.02,.95,.86]);c=b*.35+gr*.65;c=c*.62+58;Y=P(1024,1)[...,1];X=P(1024,1)[...,0];w=ns(np.stack([np.cos(X*6.283)*1.4,Y*2,np.sin(X*6.283)*1.4],-1),1,3,2);ph_=np.mod(Y*9+(w-.5)*.55,1);ring=np.exp(-((ph_-.5)/.045)**2)+.45*np.exp(-((ph_-.62)/.05)**2);c=c*(1-.5*ring)[...,None];c=c*(.86+.28*ns(np.stack([np.cos(X*6.283)*2,Y*6,np.sin(X*6.283)*2],-1),1,9,3))[...,None]
if p:fx=lambda a:(lambda q,m:q*(1-m[...,None])+np.roll(q,q.shape[1]//2,1)*m[...,None])(a if a.ndim==3 else a[...,None],(lambda t:sm(.02,.07,t[...,0])*sm(.42,.36,t[...,0])*sm(.10,.15,t[...,1])*sm(.68,.62,t[...,1]))(P(a.shape[0])));layer('palmbark',flatten(fx(p[0]),140,.7),fx(p[1]),fx(p[2])[...,0],.85,512)
else:layer('palmbark',c,nfromh(np.asarray(Image.fromarray(np.clip(lum(c)-90*ring,0,255).astype('uint8')).resize((512,512)),float),.05),.9,.85,512)
# 5 bark
layer('bark',op(A+'bark_brown_02_2k_jpg/bark_brown_02_diff_2k.jpg',1024),op(A+'bark_brown_02_2k_jpg/bark_brown_02_nor_2k.jpg',512),op(A+'bark_brown_02_2k_jpg/bark_brown_02_rough_2k.jpg',512)[...,0],.9,512)
# 6 planks, 7 dark wood
f=A+'brown_planks_04_2k_jpg/brown_planks_04_';layer('planks',op(f+'diff_2k.jpg',1024),op(f+'nor_2k.jpg',512),op(f+'rough_2k.jpg',512)[...,0],.3,512)
f=A+'Wood027_2K-JPG/Wood027_2K_';layer('wood',op(f+'Color.jpg',1024),op(f+'Normal.jpg',512),op(f+'Roughness.jpg',512)[...,0],.25,512)
# 8 stone, 9 laterite blocks
f=A+'mossy_rock_2k_jpg/mossy_rock_';layer('stone',op(f+'diff_2k.jpg',1024),op(f+'nor_2k.jpg',512),op(f+'rough_2k.jpg',512)[...,0],.6,512)
f=A+'rock_05_2k_jpg/rock_05_';p=ph('red_laterite_soil_stones') or ph('laterite');r=(p[0] if p else op(f+'diff_2k.jpg',1024));r=lum(r)[...,None]/lum(r).mean()*np.array([150,74,46.])*.55+r*np.array([1.12,.72,.55])*.45;x=np.mod(X*4+.5*np.floor(np.mod(Y*8,8)),1);y=np.mod(Y*8,1);jit=.02*(ns(P(1024,24),1,7,2)-.5);m=np.minimum(np.minimum(x,1-x)*2,np.minimum(y,1-y))+jit;mor=sm(.055,.015,m);bid=np.floor(X*4+.5*np.floor(Y*8))*7.3+np.floor(Y*8)*3.1;tone=.82+.36*np.mod(np.sin(bid*12.9898)*43758.5453,1);c=r*tone[...,None]*(1-.55*mor)[...,None];h=lum(r)*.7-140*mor;layer('laterite',c,nfromh(np.asarray(Image.fromarray(np.clip(h+60,0,255).astype('uint8')).resize((512,512),Image.LANCZOS),float),.05),.93,.8,512)
# 10 plaster: lime-washed wall with damp streaks
p=ph('painted_plaster_wall')
if p:layer('plaster',lum(p[0])[...,None]*np.ones(3)*(205/lum(p[0]).mean()),p[1],p[2],.0,512)
else:
    s=op(A+'Snow003_2K-JPG/Snow003_2K_Color.jpg',1024);r=lum(op(A+'sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg',1024));st=ns(np.stack([X*22,Y*2,X*0],-1),1,5,3);layer('plaster',(lum(s)*.5+r/r.mean()*105)[...,None]*np.ones(3)*(.9+.16*st)[...,None],nfromh(np.asarray(Image.fromarray(r.astype('uint8')).resize((512,512)),float),.022),.88,.0,512)
# 11 Mangalore roof tiles, clay grain from a photo
p=ph('clay_roof_tiles_03')
if p:layer('roof',*p,.8,1024)
else:
    s=op(A+'sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg',1024);g=lum(s)/lum(s).mean();U=np.mod(X*6,1);V=np.mod(Y*6,1);hh=.55*np.abs(np.sin(U*np.pi))**.7+.35*np.exp(-((U-.5)/.10)**2);lip=sm(.86,1,V);h=hh*.75+(1-V)*.25;h=np.where(U<.05,.1,h);idt=np.mod(np.sin((np.floor(X*6)*7+np.floor(Y*6)*13)*12.99)*43758.5,1);c=np.array([176,84,54.])*(g*(.66+.45*h)*(.80+.34*idt)*(1-.55*lip))[...,None];moss=sm(.55,.75,ns(np.stack([np.cos(X*6.28)*1.5,np.sin(X*6.28)*1.5,Y*3],-1),1,8,3));c=mixc(c,np.array([70,58,44.]),moss*.45);h2=np.asarray(Image.fromarray(np.clip((h-.5*lip)*200+20,0,255).astype('uint8')).resize((512,512),Image.LANCZOS),float);layer('roof',c,nfromh(h2,.045),.82,.85,1024)
# 12 dense foliage for tea and hedges, scattered from photographed leaves
br=[Image.open(N+f'ezt/{k}').convert('RGBA') for k in('16_BA.png','16_BA.png')];T=Image.new('RGBA',(1024,1024),(18,34,12,255));rg=np.random.RandomState(4)
sp=br[0];leafs=[]
for k in range(900):
    t=k/900;im=br[0 if rg.rand()<.8 else 1];s=int(rg.randint(150,260));q=im.resize((s,s),Image.LANCZOS).rotate(rg.rand()*360,expand=True);a=np.asarray(q,float);v=.35+.85*t*(.75+.5*rg.rand());a[...,:3]=np.clip(a[...,:3]*v*[1.02,1.0,.8],0,255);q=Image.fromarray(a.astype('uint8'));x,y=rg.randint(0,1024,2)
    for dx in(-1024,0,1024):
        for dy in(-1024,0,1024):
            if -q.width<x+dx<1024 and -q.height<y+dy<1024:T.alpha_composite(q,(max(0,x+dx),max(0,y+dy)),(max(0,-(x+dx)),max(0,-(y+dy))))
c=np.asarray(T.convert('RGB'),float);layer('foliage',c*1.15,rough=.55,own=.55,size=1024,hk=.05)
# 13 thatch and coir, 14 animal hide, 15 scuffed paint
p=ph('thatch_roof_angled');g=lum(p[0])[...,None]/lum(p[0]).mean();layer('thatch',g**1.1*np.array([150,116,72.]),p[1],p[2],.6,512)
r=op(A+'sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg',1024);wr=ns(np.stack([X*30,Y*30,X*0],-1),1,12,3);cr=np.exp(-((np.mod(ns(np.stack([X*9,Y*14,X*0],-1),1,13,3)*7,1)-.5)/.09)**2);c=lum(r)[...,None]/lum(r).mean()*np.array([128,122,120.])*(.82+.3*wr-.28*cr)[...,None];layer('hide',c,nfromh(np.asarray(Image.fromarray(np.clip(lum(c),0,255).astype('uint8')).resize((512,512)),float),.06),.8,.0,512)
m=op(A+'Metal009_2K-JPG/Metal009_2K_Color.jpg',1024);sc=.5*sm(.72,.84,ns(np.stack([X*14,Y*14,X*0],-1),1,21,4));c=np.full((1024,1024,3),205.)*(.94+.12*ns(np.stack([X*5,Y*9,X*0],-1),1,22,4)-.26*sc)[...,None];layer('paint',c,nfromh(np.asarray(Image.fromarray(np.clip(200-80*sc,0,255).astype('uint8')).resize((512,512)),float),.01),.30+.45*np.asarray(Image.fromarray((sc*255).astype('uint8')).resize((512,512)),float)/255 if 0 else np.clip(70+150*sc,0,255),.0,512)
# 16 Varkala's cliff, 17 river rock, 18 dressed granite, 19 paving, 20 corrugated sheet, 21 forest floor
layer('cliff',ph('cliff_side')[0]*1.05,ph('cliff_side')[1],ph('cliff_side')[2],.95,1024)
layer('rock',*ph('rock_face_03'),.5,512);layer('granite',*ph('granite_wall'),.7,512);layer('paving',*ph('pavement_03'),.75,512)
p=ph('box_profile_metal_sheet');layer('sheet',(lum(p[0])/lum(p[0]).mean()*190)[...,None]*np.ones(3),p[1],p[2]*.8,.0,512)
layer('forest',*ph('forest_leaves_03'),.85,512)
json.dump(L,open('layers.json','w'));print(len(L),'layers')
