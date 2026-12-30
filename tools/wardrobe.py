from people import *
GOLD=(226,172,62);BLACK=(18,14,14)
def armmask(P):
    A=np.where((P[...,0]>=0)[...,None],CJ[ID['uarmL']],CJ[ID['uarmR']]);Bj=np.where((P[...,0]>=0)[...,None],CJ[ID['farmL']],CJ[ID['farmR']]);d=Bj-A;t=((P-A)*d).sum(-1)/(d**2).sum(-1);r=np.linalg.norm(P-A-t[...,None]*d,axis=-1);return ((t>0)&(r<.95))|(np.abs(P[...,0])>2.4),limb(P)['arm'],t
def top(sleeve,hem,neck=.66,vneck=0.,strap=0):
    def f(P):
        am,t,_=armmask(P);x=np.abs(P[...,0]);nk=np.sqrt(P[...,0]**2+((P[...,1]-6.02)*1.15)**2+(P[...,2]-.12)**2)-neck
        nk=np.where(P[...,1]>6.12,-1,nk);nk=np.where(P[...,2]>.25,np.minimum(nk,5.72-P[...,1]+x*.8),nk)
        if vneck:nk=np.minimum(nk,np.where(P[...,2]>.1,(x*1.5+6.0-P[...,1])-vneck,9))
        torso=np.minimum(P[...,1]-hem,nk)
        if strap:torso=np.minimum(torso,(strap-x)*1.+np.maximum(0,(4.3-P[...,1]))*1.2);return np.where(am,-1,np.minimum(torso,1))
        return np.minimum(np.where(am,np.minimum((sleeve-t)*2.44,nk),torso),1)
    return f
def pants(tl,wy=1.35):
    def f(P):
        t=limb(P)['leg'];o=np.minimum(wy-P[...,1],np.where(P[...,1]<.56,(tl-t)*3.95,9));return np.where((np.abs(P[...,0])>2.7)&(P[...,1]>-1),-1,np.minimum(o,1))
    return f
lerp=lambda a,b,t:a+(b-a)*np.clip(t,0,1)
def loose(base,arm,low):return lambda P:np.where(armmask(P)[0],arm+.05*np.clip(armmask(P)[1],0,1),lerp(base,low,(4.2-P[:,1])/3.6))
def armang(P):
    s=np.where(P[...,0]>=0,1.,-1.);A=np.where((s>0)[...,None],CJ[ID['uarmL']],CJ[ID['uarmR']]);q=P-A;return np.arctan2(q[...,0]*s*.74+q[...,1]*.67,q[...,2])
def flat(p):
    P=p.P;a=armmask(P)[1]*2.44;sd=np.abs(p.N[...,0])>.72;return np.where(p.aw>.4,a,np.where(sd,P[...,2]+.37,P[...,0])),np.where(p.aw>.4,armang(P)*.5,P[...,1])
arr=lambda c,X:np.broadcast_to(np.array(c,float),X.shape+(3,)).copy()
def border(X,Y,c,col,a,b=1.):return mixc(c,col,sm(a-.004,a+.004,Y)*sm(b+.004,b-.004,Y))
def jewels(p,ear=True,neck=True,bang=((198,34,44),GOLD,GOLD),nw=.62):
    J=p.J;hd=ID['head']
    if ear:
        for s in(-1,1):
            e=p.v[(HEADW>.9)&(np.arange(len(p.v))<13380)&(CV[:,1]<7.1)&(CV[:,1]>6.95)&(s*CV[:,0]>.66)].mean(0)+[s*.05,-.02,0];p.ball(e,.055,GOLD,hd,rough=.25,metal=1);p.lathe(e-[0,.24,0],[(.015,.17),(.07,.12),(.105,.02),(.1,0),(0,0)],GOLD,hd,seg=12,rough=.25,metal=1);[p.ball(e+[.09*np.cos(a),-.27,.09*np.sin(a)],.022,(240,230,210),hd,seg=5) for a in np.arange(6)*1.05]
    if neck:
        c=p.v[(np.abs(CV[:,1]-5.95)<.12)&(W0[:,ID['neck']]+HEADW+W0[:,ID['spC']]>.8)&(np.abs(CV[:,0])<.8)&(np.arange(len(CV))<13380)];z0=(c[:,2].min()+c[:,2].max())/2;fz=p.v[(np.abs(CV[:,0])<.1)&(np.abs(CV[:,1]-5.45)<.12)&(CV[:,2]>0)][:,2].max();yb=c[:,1].mean()
        for i in range(27):
            a=(i-13)/13*1.9;q=np.array([np.sin(a)*nw,yb+.12-.62*np.cos(a/1.9*1.57)**2.,z0+np.cos(a)*(fz-z0+.1)]);q[2]=max(q[2],z0-.4);p.ball(q,.05,GOLD,'spC',seg=6,rough=.28,metal=1)
        p.ball([0,yb-.58,fz+.08],[.09,.12,.05],(190,30,40),'spC',rough=.2)
    for S in 'LR':
        a,b=J[ID['farm'+S]],J[ID['hand'+S]];d=(b-a)/np.linalg.norm(b-a);fl=p.v[(W0[:,ID['farm'+S]]>.5)];
        for i,c in enumerate(bang):
            q=b-d*(.22+i*.085);pr=fl[np.abs((fl-q)@d)<.12];R=np.linalg.norm((pr-q)-((pr-q)@d)[:,None]*d,axis=1).max()+.035 if len(pr) else .32;x=np.cross(d,[0,0,1.]);x/=np.linalg.norm(x);y=np.cross(d,x);th=np.linspace(0,2*np.pi,19);p.tubep([q+R*(np.cos(t)*x+np.sin(t)*y) for t in th],.035,'farm'+S,c=c,seg=6,rough=.25,metal=1. if c==GOLD else 0.)
def tubetache(p,w=.26,thick=.055,curl=.0,y=6.955,tone=None):
    fr=np.where((np.arange(len(CV))<13380)&(CN[:,2]>.15)&(CV[:,2]>.8)&(HEADW>.8))[0]
    def on(x,yy):d=((CV[fr][:,:2]-[x,yy])**2).sum(1);k=np.argsort(d)[:5];w=1/(d[k]+1e-4);return (p.v[fr[k]]*w[:,None]).sum(0)/w.sum()+[x-(CV[fr[k]][:,0]*w).sum()/w.sum(),yy-(CV[fr[k]][:,1]*w).sum()/w.sum(),0]
    for s in(-1,1):
        path=[];r=[]
        for t in np.linspace(0,1,9):
            x=s*(.012+t*w);q=on(x,y+.022-.10*t**2.);path.append(q+[0,curl*max(0,t-.7)*1.6,.012]);r.append(thick*(np.sin(np.clip(.28+t*.9,0,1)*np.pi)**.7)+.004)
        p.tubep(path,r,'head',tile='hair',seg=8)
def beard(p,thick=.12,line=0.):
    f=lambda P:np.minimum(np.minimum(7.02+.38*sm(.38,.66,np.abs(P[...,0]))-P[...,1],P[...,1]-6.33),np.minimum((P[...,2]+.05*0-(.42))*1.,np.where((np.abs(P[...,0])<.27)&(P[...,1]>6.70)&(P[...,1]<6.93),-.2,1)))
    m=sm(-.05,.04,f(p.P))*p.hw;p.setc(arr((24,16,14),m),m*.95);fv=f(CV);sel=BODY&(fv[F].min(1)>-.05)&(HEADW[F].min(1)>.4)&(CN[F].mean(1)[:,2]>-.35);q=F[sel];uq,inv=np.unique(q,return_inverse=True);q=inv.reshape(-1,4);v,c,n=p.v[uq],CV[uq],CN[uq]
    for _ in range(2):v,c,n,q=subdiv([v,c,n],q)
    e=sm(-.04,.14,f(c));v=v+n*(thick*e*(.7+.9*ns(c*[1,.5,1],7,84,2))-.02*(1-e))[:,None]-np.array([0,1,0])*(e*.10*sm(6.8,6.45,c[:,1]))[:,None];w=np.zeros((len(v),len(B)));w[:,ID['head']]=1;p.push(v,tris(q),p.tuv('hair',np.stack([c[:,0]*.7+.5,(c[:,1]-6.2)/1.2],1)),w)
def flowers(p,c,R,n,bone='head',tilt=0,r=.075,col=(250,246,232)):
    for k in range(2):
        for i in range(n):a=(i+.5*k)/n*2*np.pi;q=np.array([np.cos(a)*R,np.sin(a)*R*np.cos(tilt),np.sin(a)*R*np.sin(tilt)])+c+np.array([0,0,-.07*k]);p.ball(q,r,col,bone,seg=5,rough=.8)
short=lambda a,b:lambda c,th:np.where(th<60,a,lerp(a,b,(8.1-c[:,1])/1.0))
def bindi(p,r=.028,c=(170,20,34)):p.setc(arr(c,p.hw),sm(r+.008,r-.008,np.hypot(p.P[...,0],p.P[...,1]-7.70))*p.hw*(p.P[...,2]>.8))
def braid(p,col=None):
    b=p.hv;q=np.array([0,b[:,1].min()+.55,b[:,2].min()+.12]);n=17;T=[];top=q.copy();ln=3.5
    p.tails=[q,q-[0,ln*.36,.05],q-[0,ln*.7,.02]];p.tailp='head'
    for i in range(n):
        t=i/n;y=q[1]-t*ln;r=.20*(1-.5*t);w=np.zeros((1,len(B)+3));k=t*3;j=min(2,int(k))
        for s in(-1,1):
            path=[[s*r*.75,y+.16,q[2]+.02],[s*r*.45,y+.03,q[2]-.09],[-s*r*.25,y-.12,q[2]-.03]];W=np.zeros((3,len(B)+3));W[:,len(B)+j]=1;p.tubep(path,[r*.42,r*.62,r*.4],'head',tile='hair',seg=7,w=W)
    p.ball([0,q[1]-ln-.05,q[2]],[.1,.16,.1],(190,30,60),len(B)+2);return q
def unni():
    p=Person('unni',1.62,(150,98,66),age=.33,weight=.4,muscle=.52,stub=.12,seed=3,extra={'mouth-corner-puller':.35})
    p.soften((CV[:,1]<-7.2)&(CV[:,2]>.55),60);p.fix();P=p.P;back=p.N[...,2]<0
    def shorts(m):
        c=arr((24,64,150),m);c=mixc(c,(245,196,30),(p.N[...,0]*np.sign(P[...,0])>.955)*1.);p.cloth(m,c,rough=170)
    p.wear(pants(.80),lambda c:.10+.16*np.clip((.5-c[:,1])/3,0,1),shorts,smooth=3,fold=.05)
    def jersey(m):
        c=arr((246,198,26),m);am=armmask(P)[1]*(p.aw>.4);c=mixc(c,(20,60,160),((am>.47)*(p.aw>.4))*1.);c=mixc(c,(20,60,160),(np.sqrt(P[...,0]**2+((P[...,1]-6.02)*1.15)**2+(P[...,2]-.12)**2)<.80)*1.)
        n7=stamp(text('10',210),-P[...,0],P[...,1],-.92,.92,2.75,4.45)*back;nm=stamp(text('UNNI',150),-P[...,0],P[...,1],-.62,.62,4.5,5.05)*back;fr=stamp(text('10',210),P[...,0],P[...,1],-.3,.3,3.7,4.25)*(~back);c=mixc(c,(20,60,160),np.clip(n7+nm+fr,0,1)*(p.aw<.4));side=np.exp(-((P[...,2]-.05)/.10)**2)*(np.abs(P[...,0])>1.0)*(p.aw<.4);c=mixc(c,(20,60,160),side*.9);p.cloth(m,c,rough=175,weave=30)
    p.wear(top(.62,.25),loose(.10,.13,.22),jersey,smooth=4,fold=.05)
    foot=lambda P:np.minimum(-7.02-P[...,1],1)
    def shoe(m):
        c=arr((236,236,232),m);c=mixc(c,(24,64,150),(np.abs(P[...,1]+7.45)<.13)*1.);c=mixc(c,(60,60,64),(P[...,1]<-8.02)*1.);p.cloth(m,c,rough=140,weave=20)
    p.wear(foot,.13,shoe,smooth=45,fold=0);p.sandals((232,232,228),None)
    sock=lambda P:np.minimum(np.minimum(-6.2-P[...,1],P[...,1]+7.3),1);p.wear(sock,.05,lambda m:p.cloth(m,(238,236,230),rough=230),fold=.01)
    p.hair('m',lambda c,th:np.where(th<75,.30,lerp(.26,.05,(7.9-c[:,1])/.7)),curl=.085,curlf=6.5,front=.05);p.done()
def ammu():
    p=Person('ammu',1.6,(168,112,78),fem=1,age=.44,weight=.42,stub=0,seed=5,race=(.65,.2,.15),lip=(158,62,66),extra={'mouth-corner-puller':.45})
    def pav(X,Y,h):
        c=arr((8,104,74),X);bt=((np.mod(X*46,1)-.5)**2*(.6)**2+(np.mod(Y*17+.5*np.floor(X*46),1)-.5)**2)<.018;c=mixc(c,GOLD,bt*(Y<.8)*1.);c=mixc(c,(150,18,70),(Y>.80)*1.);z=np.abs(np.mod(X*90,1)-.5)*.05;c=mixc(c,GOLD,(((Y>.80)&(Y<.815))|((Y>.86+z)&(Y<.965)))*1.);me=np.where(((Y>.8)&(Y<.815))|((Y>.86+z)&(Y<.965))|(bt&(Y<.8)),150,0);return c,120.,me
    p.skirt(1.15,-5.15,1.5,.13,17,pav,lower=.35,bell=1.1)
    def bl(m):
        a=armmask(p.P)[1];hem=((a>.50)&(p.aw>.4))|((p.aw<.4)&(p.P[...,1]<2.1));c=mixc(arr((164,20,78),m),GOLD,hem*.95);nk=np.sqrt(p.P[...,0]**2+((p.P[...,1]-6.02)*1.15)**2+(p.P[...,2]-.12)**2);c=mixc(c,GOLD,((nk<1.12)&(p.aw<.4))*.95);p.cloth(m,c,rough=110,metal=(hem|(nk<1.12))*120.,weave=24)
    p.wear(top(.62,1.15,1.0),lambda c:.07+.03*(c[:,1]<2.4),bl,smooth=16,fold=.0);bindi(p)
    p.hair('f',lambda c,th:np.where(c[:,1]>7.3,.10,.07),clump=.012);q=braid(p);flowers(p,q+[0,.12,-.04],.27,13);jewels(p);p.done()
def mohanan():
    p=Person('mohanan',1.75,(134,86,58),age=.60,weight=.66,muscle=.6,stub=.75,seed=8,brow=1.25,extra={'stomach-pregnant-incr':.25,'mouth-corner-puller':.2})
    def mundu(X,Y,h):
        c=arr((240,234,218),X);c=border(X,Y,c,(196,150,48),.93,.985);c=border(X,Y,c,(196,150,48),.40,.425);c=mixc(c,(196,150,48),(np.abs(X-.06-.02*Y)<.006)*1.);return c,215.,np.where((Y>.93)&(Y<.985),110,0)
    p.skirt(1.1,-3.55,.55,.10,9,mundu,off=.17,bell=.7)
    P=p.P
    def shirt(m):
        c=arr((112,22,44),m);Xf,Yf=flat(p);g=np.stack([Xf*3.2,Yf*3.2],-1);u=np.mod(g[...,0]+.5*np.floor(g[...,1]),1)-.5;v=np.mod(g[...,1],1)-.5;r=np.hypot(u,v);an=np.arctan2(v,u);c=mixc(c,(226,150,48),(r<.20+.07*np.cos(5*an))*1.);c=mixc(c,(112,22,44),(r<.06)*1.)
        fr=(P[...,2]>0)&(p.aw<.4);c=mixc(c,(96,16,36),(fr&(np.abs(P[...,0]-.02)<.13))*1.);c=mixc(c,(236,226,206),((np.hypot(P[...,0]-.02,np.mod(P[...,1],.62)-.31)<.045)&fr)*1.);p.cloth(m,c,rough=205)
    p.wear(top(.72,.12,.72,vneck=.95),loose(.13,.17,.40),shirt,smooth=5,fold=.06,over=True)
    # collar
    for s in(-1,1):p.tubep(p.at([[s*.10,5.0,.92],[s*.36,5.42,.74],[s*.66,5.86,.36],[s*.60,6.02,-.05],[0,6.06,-.30]])+[0,.02,.04],[.03,.09,.10,.09,.08],'spC',c=(120,24,46),rough=.8)
    p.sandals();p.hair('m',lambda c,th:np.where(th<70,.22,lerp(.17,.05,(7.9-c[:,1])/.8)),clump=.05,front=.06);tubetache(p,.27,.062);p.done()
def devi():
    p=Person('devi',1.64,(156,104,72),fem=1,age=.56,weight=.56,stub=0,seed=12,lip=(150,66,64),extra={'mouth-corner-puller':.3})
    K=(243,236,216)
    def sari(X,Y,h):
        c=arr(K,X);c=border(X,Y,c,GOLD,.89,.985);c=border(X,Y,c,(12,92,70),.875,.888);c=mixc(c,(226,214,186),(np.mod(Y*40,1)<.06)*.5);return c,170.,np.where((Y>.89)&(Y<.985),150,0)
    p.skirt(1.35,-6.2,.85,.10,12,sari,off=.13,lower=.55,bell=.8);P=p.P
    p.wear(top(.70,1.5,.98),lambda c:.07+.02*(c[:,1]<2.4),lambda m:p.cloth(m,mixc(arr((10,88,66),m),GOLD,((armmask(P)[1]>.6)&(p.aw>.4))*1.),rough=130,metal=((armmask(P)[1]>.6)&(p.aw>.4))*120.),smooth=16,fold=.0)
    # the pallu: over the left shoulder and down the back
    band=lambda P:np.where(P[...,2]>.05*0,np.minimum(.62-(P[...,1]-(3.35+1.52*P[...,0]))*.55,.62+(P[...,1]-(3.35+1.52*P[...,0]))*.55),np.minimum(P[...,0]-.05,1.55-P[...,0])) 
    fp=lambda P:np.where((armmask(P)[0]&(armmask(P)[2]>.12))|(P[...,1]>6.1),-1,np.minimum(np.minimum(band(P),P[...,1]-.9),np.sqrt(P[...,0]**2+(P[...,1]-6.02)**2+(P[...,2]-.12)**2)-.8))
    A,T_,_r=p.shell(fp,lambda c:.19+.03*np.sin(c[:,1]*6-c[:,0]*9),8,.03);cu=A[:,5:8];s_=(cu[:,1]-(3.35+1.52*cu[:,0]))*.55/.62;uu=np.where(cu[:,2]>0,s_*.5+.5,(cu[:,0]-.05)/1.5);p.push(A[:,:3],T_,p.tuv('drape',np.stack([cu[:,1]/7+.1,uu],1)),A[:,11:],.1,'',A[:,8:11]/np.linalg.norm(A[:,8:11],axis=1,keepdims=True))
    sh=p.v[(np.abs(CV[:,0]-1.0)<.2)&(CV[:,2]<-.1)&(np.abs(CV[:,1]-3.2)<.3)&(np.arange(len(CV))<13380)];bx=1.0;p.tails=[[.8,2.6,sh[:,2].min()-.1],[.8,1.2,sh[:,2].min()-.15],[.8,-.4,sh[:,2].min()-.2]];p.tailp='spB';R=26;C=12;V=[];U=[];W=[]
    for i in range(R):
        t=i/(R-1);y=3.0-t*4.6
        for j in range(C):
            a=j/(C-1);V.append([.05+a*1.5,y,sh[:,2].min()-.16-.22*t-.05*np.sin(a*15+t*2)*(0.4+t)-.12*np.sin(np.clip(t*2.2,0,1)*np.pi)]);U.append([.45-t*.42,a]);w=np.zeros(len(B)+3);k=np.clip(t*3.2-.2,0,2.999);
            if t<.06:w[ID['spB']]=1
            else:w[len(B)+min(2,int(k))]=1
            W.append(w)
    T=grid(R,C);p.push(V,np.concatenate([T]),p.tuv('drape',np.array(U)),np.array(W),.1)
    X,Y=p.drawn('drape');c=arr(K,X);e=(Y<.10)|(Y>.90)|(X<.12);c=mixc(c,GOLD,e*1.);c=mixc(c,(12,92,70),((np.abs(Y-.115)<.01)|(np.abs(Y-.885)<.01)|(np.abs(X-.14)<.006))*1.);f=ns(np.stack([X*3,Y*16,X*0],-1),1,33,2);c*=(.82+.32*f)[...,None];p.tile('drape',np.clip(c,0,255),np.stack([128+70*(f-.5),X*0+165,e*150.],-1))
    bindi(p,.03);p.sandals((60,24,26),(120,40,46));p.hair('f',lambda c,th:np.where(c[:,1]>7.3,.10,.07),clump=.010);b=p.hv;q=np.array([0,7.35,b[:,2].min()-.06]);q[1]=b[b[:,2]<b[:,2].min()+.3][:,1].mean()
    for k,r in enumerate((.30,.21,.11)):p.tubep([q+[r*np.cos(a),r*np.sin(a),-.05-.09*k] for a in np.linspace(0,2*np.pi,20)],.12,'head',tile='hair',seg=8)
    flowers(p,q+[0,0,.02],.44,17,r=.07);jewels(p,bang=(GOLD,GOLD))
    ey=[p.v[np.unique(F[G==GN.index(f'helper-{g}-eye')])] for g in 'lr']
    for e in ey:
        c=(e.max(0)+e.min(0))/2;z=e[:,2].max()+.09;p.tubep([[c[0]+.19*np.cos(a),c[1]-.01+.145*np.sin(a),z-.10*abs(np.cos(a))*(1 if (np.cos(a)*c[0])>0 else .1)] for a in np.linspace(0,2*np.pi,25)],.014,'head',c=(40,24,20),seg=6,rough=.3)
        s=np.sign(c[0]);p.tubep([[c[0]+s*.19,c[1]+.02,z-.10],[s*.70,c[1]+.03,z-.45],[s*.76,c[1]+.02,z-1.0]],.013,'head',c=(40,24,20),seg=5,rough=.3)
    p.tubep([[-.10,ey[0][:,1].mean(),z+.0],[0,ey[0][:,1].mean()+.05,z+.05],[.10,ey[0][:,1].mean(),z+.0]],.013,'head',c=(40,24,20),seg=5,rough=.3);p.done()
def gurpreet():
    p=Person('gurpreet',1.82,(182,130,94),age=.5,weight=.58,muscle=.72,race=(.8,.1,.1),stub=0,seed=15,brow=1.2,extra={'mouth-corner-puller':.35})
    P=p.P;p.skirt(1.1,-6.0,.55,.10,11,lambda X,Y,h:(border(X,Y,border(X,Y,arr((226,112,20),X),(24,70,170),.93,.98),GOLD,.90,.925),190.,0.),off=.2,lower=.5,bell=.7)
    def kurta(m):
        c=arr((238,230,210),m);p.cloth(m,c,rough=215)
    p.wear(top(1.25,.12,.66),loose(.12,.18,.36),kurta,smooth=6,fold=.06,over=True)
    def vest(m):
        Xf,Yf=flat(p);c=arr((22,58,150),m);u=np.mod(Xf*2.4,1)-.5;v=np.mod(Yf*2.4,1)-.5;c=mixc(c,GOLD,(np.abs(np.hypot(u,v)-.22)<.05)*1.);c=mixc(c,(230,60,60),(np.hypot(u,v)<.09)*1.);ed=((np.abs(P[...,0])<.48)&(P[...,2]>0))|(P[...,1]<1.15);c=mixc(c,GOLD,ed*.95);p.cloth(m,c,rough=150,metal=ed*110.)
    ft=top(.0,.9,.9);fv=lambda P:np.minimum(np.where(armmask(P)[0]&(armmask(P)[2]>.03),-1,ft(P)),np.where(P[...,2]>0,np.abs(P[...,0])-.36,1))
    keep=p.hide.copy();p.wear(fv,.36,vest,smooth=5,fold=.03,over=True);p.sandals((120,60,20),(200,150,40));p.hair('m',lambda c,th:.06+0*th,sub=1);beard(p,.16);tubetache(p,.29,.058,curl=.16)
    b=p.v[(HEADW>.95)&(CV[:,1]>7.75)&(np.arange(len(CV))<13380)];c=np.array([0,0,(b[:,2].min()+b[:,2].max())/2]);y0=np.percentile(p.v[(np.abs(CV[:,1]-7.95)<.06)&(np.abs(CV[:,0])<.2)&(CV[:,2]>1)][:,1],50)
    rx=b[:,0].max();rz=(b[:,2].max()-b[:,2].min())/2
    p.lathe([0,y0-.05,c[2]],[(1.02,-.25),(1.12,0),(1.12,.4),(.95,.8),(.5,1.08),(0,1.15)],(214,92,10),'head',sq=(rx,rz),rough=.85)
    for i in range(8): # turban wraps
        t=i/7;Rk=1.10+.06*np.sin(t*3.1)-.33*t**2;path=[]
        for a in np.linspace(0,2*np.pi,33):s=np.sin(a);fr=max(0,np.cos(a));path.append([Rk*rx*s*1.03,y0-.10+t*.80+.34*fr*(1-abs(s))*(1-.5*t)-.10*(1-fr)*(1-t),c[2]+Rk*rz*np.cos(a)*1.03])
        p.tubep(path,.115,'head',c=(238,122,22) if i%2 else (226,104,14),seg=8,rough=.9)
    q=np.array([0,y0+1.0,c[2]+.35]);v=[q]
    for a in np.linspace(-1.1,1.1,15):v.append(q+[np.sin(a)*.62,np.cos(a)*.75,-.12+.07*np.cos(a*13)])
    t=[[0,i,i+1] for i in range(1,15)];p.prim(np.array(v),np.array(t),(250,196,40),'head',rough=.7);jewels(p,ear=False,bang=((200,204,210),));p.done()
def rukmini():
    p=Person('rukmini',1.63,(142,92,62),fem=1,age=.5,weight=.46,stub=0,seed=18,race=(.75,.1,.15),lip=(150,50,54),extra={'mouth-corner-puller':.35});P=p.P
    def gh(X,Y,h):
        k=np.floor(X*24).astype(int)%3;c=np.stack([np.choose(k,[v[i] for v in((178,18,44),(214,96,16),(120,16,84))]) for i in range(3)],-1).astype(float);dot=((np.mod(X*96,1)-.5)**2+(np.mod(Y*22,1)-.5)**2*.6)<.05;c=mixc(c,(250,236,200),dot*(Y<.78)*.9);mir=((np.mod(X*48,1)-.5)**2*1.2+((Y-.86)*11)**2)<.13;c=mixc(c,(24,60,130),((Y>.79)&(Y<.93))*1.);c=mixc(c,(226,232,238),mir*1.);e=(Y>.94)|((Y>.78)&(Y<.795));c=mixc(c,GOLD,e*1.);return c,np.where(mir,30.,190.),np.where(mir,240,np.where(e,150,0))
    p.skirt(1.0,-5.9,2.7,.16,19,gh,lower=.35,bell=1.25)
    p.wear(top(.80,1.75,1.0),.08,lambda m:p.cloth(m,mixc(mixc(arr((232,150,14),m),(178,18,44),((np.mod(flat(p)[0]*3,1)-.5)**2+(np.mod(flat(p)[1]*3,1)-.5)**2<.03)*1.),(24,60,130),(((armmask(P)[1]>.66)&(p.aw>.4))|((p.aw<.4)&(P[...,1]<2.1)))*1.),rough=190),smooth=16,fold=.0)
    bindi(p,.035);p.sandals((120,60,30),(190,60,40));p.hair('f',lambda c,th:.08+0*th,clump=.01)
    # odhni: a veil over the head and down the back
    hb=p.hv;y1=hb[:,1].max()+.07;zc=(hb[:,2].min()+hb[:,2].max())/2;V=[];U=[];W=[];R=34;C=30;p.tails=[[0,4.9,-.75],[0,3.1,-.85],[0,1.2,-.9]];p.tailp='spC'
    for i in range(R):
        t=i/(R-1)
        for j in range(C):
            a=(j/(C-1)-.5)*2
            if t<.42:
                k=t/.42;ph=-.62+k*2.25;rx=.84+.06*k;ry=y1-7.35;x=np.sin(a*1.52)*rx;cs=np.cos(a*1.52);V.append([x,7.35+ry*np.cos(ph)*(.25+.75*cs) -.45*abs(a)**3*(1-.2*k)-(1-cs)*.35,zc+(-np.sin(ph))*1.02*(.55+.45*cs)-.10*abs(a)*0]);w=np.zeros(len(B)+3);w[ID['head']]=1
            else:
                k=(t-.42)/.58;x=np.sin(a*1.4)*(.86+.55*np.sin(min(1,k*2.2)*1.57));y=7.2-1.0*0-(k*6.4)-.45*abs(a)**2*(1-k);z=-.62-.42*np.sin(min(1,k*2.5)*1.57)+.62*abs(a)**2.2*(1-.6*k)-.05*np.sin(a*22)*k;V.append([x,y,z]);w=np.zeros(len(B)+3)
                if k<.10:w[ID['head']]=1-k*7;w[ID['spC']]=k*7
                elif k<.25:w[ID['spC']]=1
                else:w[len(B)+min(2,int((k-.25)/.75*3))]=1
            U.append([t,j/(C-1)]);W.append(w)
    T=grid(R,C);p.push(V,T,p.tuv('drape',np.array(U)),np.array(W),.35)
    X,Y=p.drawn('drape');c=arr((224,34,108),X);d=((np.mod(X*22,1)-.5)**2+(np.mod(Y*12+.5*np.floor(X*22),1)-.5)**2)<.035;c=mixc(c,(255,206,90),d*1.);e=(Y<.05)|(Y>.95)|(X<.02)|(X>.97);c=mixc(c,GOLD,e*1.);f=ns(np.stack([X*4,Y*18,X*0],-1),1,35,2);c*=(.80+.36*f)[...,None];p.tile('drape',np.clip(c,0,255),np.stack([128+70*(f-.5),X*0+170,e*140.],-1))
    m=[0,y1+.10,zc];p.ring(m,.42,.12,(190,30,40),'head',rough=.9);p.ring([0,y1+.12,zc],.42,.05,GOLD,'head',rough=.4,metal=1.)
    p.lathe([0,y1+.12,zc],[(0,0),(.42,.02),(.80,.32),(.92,.66),(.84,1.0),(.52,1.28),(.40,1.40),(.46,1.55),(.56,1.62),(.50,1.62),(.36,1.42),(0,1.40)],(168,84,48),'head',seg=30,rough=.85)
    for i in range(28):a=i/28*2*np.pi;p.ball([.915*np.cos(a),y1+.78+.05*(i%2),zc+.915*np.sin(a)],.035,(244,232,210),'head',seg=5)
    p.ring(p.at([.135,7.09,1.33])+[.02,-.03,.05],.085,.012,GOLD,'head',ax=2,rough=.2,metal=1);jewels(p,bang=((245,238,222),(245,238,222),(178,18,44),(245,238,222),GOLD));p.done()
def stripes(P,s=3):
    q=ns(P,1.4,s,2);v=np.sin((P[...,1]*3.1+q*5+np.abs(P[...,0])*.9)*1.55);return sm(.45,.62,v*.75+.45*ns(P,3.3,s+4,2))
def puli():
    p=Person('puli',1.74,(150,96,62),age=.58,weight=.93,muscle=.5,stub=0,seed=21,extra={'stomach-pregnant-incr':1.0,'stomach-tone-decr':.6});P=p.P
    c=arr((236,132,20),P[...,0]);c=mixc(c,(250,206,90),sm(.0,.7,p.N[...,2])*(np.abs(P[...,0])<1.1)*(p.hw<.5)*.7);c*=(.86+.28*ns(P,2.2,5,3))[...,None];st=stripes(P)*(1-np.exp(-(P[...,0]/.8)**2-((P[...,1]-2.4)/1.2)**2)*(P[...,2]>0));c=mixc(c,(22,14,12),st)
    # the tiger's face painted on the belly
    X,Y=P[...,0],P[...,1]-2.55;fr=(P[...,2]>0)&(p.aw<.4);e=lambda x,y,a,b:sm(1.06,.94,np.hypot((np.abs(X)-x)/a,(Y-y)/b));c=mixc(c,(252,240,214),fr*e(0,0,1.02,1.12));c=mixc(c,(240,140,24),fr*e(0,.55,.85,.5)*.9);c=mixc(c,(255,255,250),fr*e(.40,.30,.24,.20));c=mixc(c,(20,12,10),fr*e(.38,.30,.11,.15));c=mixc(c,(255,225,60),fr*e(.40,.30,.24,.20)*(1-e(.39,.30,.19,.15)));c=mixc(c,(190,30,40),fr*e(0,-.12,.17,.12));c=mixc(c,(150,16,26),fr*e(0,-.60,.5,.22));c=mixc(c,(255,250,240),fr*(np.abs(Y+.47)<.07)*(np.mod(np.abs(X)*9,1)<.62)*(np.abs(X)<.42)*1.);c=mixc(c,(20,12,10),fr*np.clip(sum(np.exp(-((Y-.70-k*.16-.12*np.abs(X))/.035)**2)*(np.abs(X)<.42-.09*k) for k in range(3)),0,1));c=mixc(c,(20,12,10),fr*np.clip(sum(np.exp(-((Y+.25+k*.10-(np.abs(X)-.4)*(.2-.15*k))/.018)**2)*(np.abs(X)>.42)*(np.abs(X)<.95) for k in range(3)),0,1))
    w=np.clip(1-.0*p.hw,0,1);old=p.col[:,:SZ].copy();hand=np.clip(.92-.35*(p.hw)*0,0,1);p.setc(np.clip(c*(old.mean(-1)/max(1,old[p.ok].mean()))[...,None]**.5,0,255),p.ok*hand);p.mat[:,:SZ,1]=np.clip(p.mat[:,:SZ,1]-45,60,255)
    p.wear(pants(.42,1.0),lambda c:.10+0*c[:,1],lambda m:p.cloth(m,mixc(arr((176,20,30),m),GOLD,(np.mod(P[...,1]*2.2,1)<.10)*1.),rough=170),smooth=4,fold=.03)
    J=p.J;lv=p.v[(np.abs(CV[:,1]-.85)<.2)&(ARMW<.2)&(np.arange(len(CV))<13380)];cx=(lv[:,2].min()+lv[:,2].max())/2;rx,rz=lv[:,0].max()+.16,(lv[:,2].max()-lv[:,2].min())/2+.16;yb=lv[:,1].mean()
    for i in range(30):a=i/30*2*np.pi;p.ball([rx*np.cos(a),yb,cx+rz*np.sin(a)],.13,GOLD,'hips',seg=8,rough=.3,metal=1.)
    # mask: papier-mache tiger head worn like a cap
    hv=p.v[(HEADW>.95)&(np.arange(len(CV))<13380)];y1=hv[:,1].max();zc=(hv[:,2].min()+hv[:,2].max())/2;O=(240,136,22);p.hair('m',lambda c,th:.05+0*th,sub=1)
    p.lathe([0,y1-.78,zc],[(.80,0),(.86,.25),(.80,.62),(.55,.92),(.25,1.04),(0,1.06)],O,'head',sq=(1,1.18),rough=.5)
    f=np.array([0,y1-.42,zc+.86]);p.ball(f+[0,.12,.02],[.56,.46,.30],O,'head',seg=18,rough=.45);p.ball(f+[0,-.10,.22],[.36,.24,.24],(253,240,212),'head',seg=16,rough=.5);p.ball(f+[0,.03,.45],[.11,.08,.06],(26,14,12),'head',rough=.2)
    for s in(-1,1):
        p.ball(f+[s*.25,.22,.24],[.13,.13,.07],(255,232,70),'head',seg=12,rough=.15);p.ball(f+[s*.24,.22,.30],[.055,.075,.03],(14,10,8),'head',rough=.1);p.ball([s*.58,y1+.02,zc+.10],[.24,.28,.10],O,'head',seg=12,rough=.5);p.ball([s*.58,y1+.02,zc+.17],[.14,.17,.07],(250,190,170),'head',seg=10);p.lathe(f+[s*.13,-.42,.34],[(0,0),(.03,.08),(.045,.18),(0,.19)],(255,252,240),'head',seg=8,rough=.3)
        for k in range(3):p.tubep([f+[s*(.50-.02*k),.40-.2*k,.12],f+[s*(.38-.02*k),.36-.2*k,.24],f+[s*.30,.33-.2*k,.28]],[.012,.045,.012],'head',c=(20,12,10),seg=6);p.tubep([f+[s*.28,-.10-.05*k,.38],f+[s*.85,-.02-.13*k,.30]],.010,'head',c=(250,250,240),seg=4)
    for k in range(4):p.ring([0,y1-.66+.24*k,zc-.03],[.87,.86,.74,.50][k],.035,(20,12,10),'head',sq=(1,1.18),arc=(.55,.95),rough=.6)
    for k in range(3):p.tubep([f+[-.18+.05*k,.42+.09*k,.16-.04*k],f+[0,.36+.10*k,.20-.04*k],f+[.18-.05*k,.42+.09*k,.16-.04*k]],.03,'head',c=(20,12,10),seg=6)
    b=[0,yb-.3,cx-rz+.05];p.tails=[b,[0,b[1]-1.1,b[2]-.7],[0,b[1]-2.3,b[2]-1.1]];p.tailp='hips';pts=[[0,b[1]-2.9*t,b[2]-1.45*np.sin(t*1.57)] for t in np.linspace(0,1,19)]
    for i in range(18):W=np.zeros((2,len(B)+3));p.tubep(pts[i:i+2],.115,len(B)+min(2,i//6),c=(20,12,10) if i%3==2 else O,seg=8,rough=.6)
    p.ball(pts[-1],.16,(20,12,10),len(B)+2)
    for S in 'LR':
        q=p.J[ID['foot'+S]]
        for i in range(12):a=i/12*2*np.pi;p.ball(q+[.40*np.cos(a),.30,.42*np.sin(a)-.05],.075,GOLD,'lleg'+S,seg=6,rough=.3,metal=1.)
    p.done()
def ashan():
    p=Person('ashan',1.74,(150,98,64),age=.55,weight=.62,stub=0,seed=24);P=p.P;x,y=np.abs(P[...,0]),P[...,1];fz=p.hw*sm(-.05,.2,p.N[...,2]+.25*(x<.6))*sm(6.40,6.5,y)*(P[...,2]>.35)
    # pacha: the green face of a noble hero
    base=p.col[:,:SZ].copy();lum=(base.mean(-1)/108.)[...,None];g=arr((18,150,62),x)*np.clip(.35+.65*lum,.35,1.25);p.setc(np.clip(g,0,255),fz*.96)
    el=np.hypot((x-.30)/.25,(y-7.475)/.115);wing=np.exp(-((y-7.50-.10*(x-.42))/.035)**2)*(x>.40)*(x<.68);p.setc(arr((12,9,10),x),np.clip(sm(1.12,.92,el)*(np.hypot((x-.292)/.135,(y-7.468)/.058)>1.0)+wing,0,1)*p.hw*(P[...,2]>.5));bc=7.70+.13*sm(.08,.40,x)-.10*sm(.42,.62,x);p.setc(arr((12,9,10),x),np.exp(-((y-bc)/.036)**4)*(x>.075)*(x<.62)*p.hw*(P[...,2]>.4))
    lip=sm(-.012,.012,6.93-.10*sm(.12,.27,x)-y)*sm(-.012,.012,y-(6.70+.11*sm(.08,.27,x)))*(x<.27)*p.hw*(P[...,2]>.7);p.setc(arr((196,20,26),x),lip);p.setc(arr((44,10,12),x),np.exp(-((y-6.818)/.012)**2)*(x<.22)*p.hw*(P[...,2]>.7));nam=np.exp(-((x-.055-.03*(y-7.8))/.016)**2)*(y>7.62)*(y<7.95);p.setc(arr((250,214,60),x),np.clip(nam,0,1)*p.hw*(P[...,2]>.7));p.setc(arr((206,24,30),x),(x<.030)*(y>7.64)*(y<7.9)*p.hw*(P[...,2]>.7)*1.)
    W_=(246,242,232);ruff=[]
    def sk(X,Y,h):
        c=arr(W_,X);k=(np.mod(X*60,1)<.5);c=mixc(c,(232,226,210),k*.5);c=mixc(c,(216,72,14),((Y>.70)&(Y<.80))*1.);c=mixc(c,(24,60,130),((Y>.80)&(Y<.83))*1.);c=mixc(c,(196,24,30),((Y>.93))*1.);c=mixc(c,GOLD,((Y>.675)&(Y<.70)|((Y>.90)&(Y<.93)))*1.);return c,200.,np.where(((Y>.675)&(Y<.70))|((Y>.90)&(Y<.93)),150,0)
    p.skirt(1.2,-4.4,3.3,.15,26,sk,off=.42,bell=.35,lower=.1)
    p.wear(pants(1.86,1.0),.10,lambda m:p.cloth(m,(240,234,220),rough=220),smooth=4,fold=.05)
    def jk(m):
        c=arr((182,16,26),m);a=armmask(P)[1]*(p.aw>.4);t=np.where(p.aw>.4,a*2.44,P[...,1]);b=np.mod(t*1.25,1);c=mixc(c,GOLD,(b<.10)*1.);c=mixc(c,(250,246,236),((b>.12)&(b<.17))*1.);p.cloth(m,c,rough=165,metal=(b<.10)*140.)
    p.wear(top(1.86,.9,.70),lambda c:.20+.0*c[:,1],jk,smooth=8,fold=.04)
    J=p.J;zf=p.v[(np.abs(CV[:,0])<.3)&(np.abs(CV[:,1]-4.6)<.2)&(np.arange(len(CV))<13380)][:,2].max()
    p.lathe(p.at([0,3.0,zf-.05])+[0,0,.12],[(0,.0),(.55,.03),(.60,.10),(.40,.16),(0,.22)],GOLD,'spC',seg=20,tilt=1.45,rough=.28,metal=1.)
    for s in(-1,1):
        q=J[ID['uarmL' if s>0 else 'uarmR']];p.lathe(q+[s*.05,.18,.0],[(.62,0),(.56,.14),(.34,.30),(0,.40)],GOLD,'clavL' if s>0 else 'clavR',seg=18,rough=.3,metal=1.)
        for k in range(2):p.tubep(p.at([[s*(.34+.16*k),5.6,.45],[s*(.42+.16*k),4.8,zf+.12],[s*(.40+.14*k),3.4,zf+.20],[s*(.36+.12*k),2.0,zf+.25]])+[0,0,.27],[.05,.075,.085,.11],'spB',c=(250,246,236) if k else (196,24,30),seg=8,rough=.9)
        p.ball(p.at([s*.36,1.85,zf+.27])+[0,0,.27],[.15,.17,.08],GOLD,'spB',rough=.3,metal=1.)
    for k in range(3):
        n=34
        for i in range(n):a=i/n*2*np.pi;p.ball(p.at([np.sin(a)*(.62+.12*k),5.72-.16*k-.30*max(0,np.cos(a))*(1+k*.5),.10+np.cos(a)*(.62+.16*k)])+[0,.03,.05],.06,[GOLD,(196,24,30),(250,246,236)][k],'spC',seg=6,rough=.35,metal=1. if k==0 else 0.)
    # chutti: white paper frame along the jaw
    hv=p.v;V=[];jl=[]
    for a in np.linspace(-1.75,1.75,41):
        sx=np.sin(a);yy=6.42+.95*(1-np.cos(a*.92))*.62;cand=hv[(HEADW>.6)&(np.arange(len(CV))<13380)&(np.abs(CV[:,1]-yy)<.10)&(np.abs(CV[:,0]-sx*.70*np.clip(.55+abs(a)*.35,0,1))<.09)];z=cand[:,2].max() if len(cand) else .7;q=np.array([sx*.70*np.clip(.55+abs(a)*.35,0,1),yy,z]);jl.append(q)
    jl=np.array(jl);k=np.ones(7)/7;jl[:,2]=np.convolve(np.pad(jl[:,2],3,mode='edge'),k,'valid')
    for r,(o,z) in enumerate(((0,.0),(.12,.10),(.26,.16),(.30,.10))):V.append(jl+np.stack([np.sin(np.linspace(-1.75,1.75,41))*o,-np.cos(np.linspace(-1.75,1.75,41))*o,np.full(41,z)],1))
    V=np.concatenate(V);t=grid(4,41);p.prim(V,t,(250,248,240),'head',rough=.7)
    p.hair('m',lambda c,th:.05+0*th,sub=1);hb=p.v[(HEADW>.95)&(np.arange(len(CV))<13380)];y1=hb[:,1].max();zc=(hb[:,2].min()+hb[:,2].max())/2;y0=y1-.62
    R=(178,18,28);Gn=(18,140,60);pr=lambda q,c,**k:p.lathe([0,y0,zc],q,c,'head',seg=30,rough=k.get('rough',.3),metal=k.get('metal',1.))
    pr([(.86,-.06),(.92,0),(.92,.14),(.86,.2)],GOLD);pr([(.86,.2),(.90,.34),(.82,.46)],R,metal=0.,rough=.5);pr([(.82,.46),(.86,.54),(.72,.70)],GOLD);pr([(.70,.70),(.72,.84),(.58,.98)],Gn,metal=0.,rough=.5);pr([(.58,.98),(.60,1.06),(.46,1.24)],GOLD);pr([(.44,1.24),(.42,1.38),(.30,1.5)],R,metal=0.,rough=.5);pr([(.30,1.5),(.30,1.56),(.12,1.76),(.13,1.84),(0,2.05)],GOLD)
    for i in range(26):a=i/26*2*np.pi;p.ball([.93*np.cos(a),y0+.07,zc+.93*np.sin(a)],.05,(250,246,236),'head',seg=6);p.ball([.88*np.cos(a),y0+.54,zc+.88*np.sin(a)],.04,(200,30,40),'head',seg=6,rough=.2)
    c0=np.array([0,y1+.42,zc-.62])
    for r0,r1,c,z,mt in((1.62,1.40,GOLD,0,1.),(1.42,1.16,R,.02,0.),(1.18,.95,GOLD,.05,1.),(.97,.70,Gn,.07,0.),(.72,.40,GOLD,.10,1.),(.42,0,R,.12,0.)):
        for side in(1,-1):p.lathe(c0+[0,0,side*z],[(r0,0),((r0+r1)/2,.05*side),(r1,.03*side)],c,'head',seg=44,tilt=1.5708,rough=.32 if mt else .55,metal=mt)
    for i in range(44):a=i/44*2*np.pi;p.ball(c0+[1.60*np.cos(a),1.60*np.sin(a),0],.065,(250,246,236),'head',seg=6);
    for i in range(22):a=i/22*2*np.pi;[p.ball(c0+[1.06*np.cos(a),1.06*np.sin(a),z],.05,(120,220,255),'head',seg=6,rough=.1) for z in(.09,-.09)]
    for s in(-1,1):p.lathe([s*.92,7.30,zc+.12],[(0,0),(.26,.02),(.30,.10),(.14,.2),(0,.22)],GOLD,'head',seg=18,tilt=1.4,rough=.28,metal=1.)
    p.tails=[[0,6.6,-.7],[0,4.9,-.95],[0,3.1,-1.0]];p.tailp='head';V=[];U=[];W=[]
    for i in range(24):
        t=i/23
        for j in range(12):a=(j/11-.5)*2;V.append([a*(.62+.12*t),7.3-t*5.4,-.62-.42*np.sin(min(1,t*2)*1.57)+.18*a*a-.04*np.sin(a*17)]);U.append([j/11,t]);w=np.zeros(len(B)+3);w[ID['head'] if t<.1 else len(B)+min(2,int(t*3))]=1;W.append(w)
    p.push(V,grid(24,12),p.tuv('hair',np.array(U)),np.array(W));jewels(p,ear=False,neck=False,bang=(GOLD,R,GOLD,R,GOLD))
    for S in 'LR':
        q=J[ID['foot'+S]]
        for i in range(12):a=i/12*2*np.pi;p.ball(q+[.42*np.cos(a),.30,.44*np.sin(a)-.05],.08,GOLD,'lleg'+S,seg=6,rough=.3,metal=1.)
    p.done()
def vasu():
    p=Person('vasu',1.70,(118,74,50),age=.74,weight=.84,muscle=.45,stub=.9,seed=28,brow=1.35,extra={'stomach-pregnant-incr':.7});P=p.P
    def lungi(X,Y,h):
        c=arr((34,72,140),X);u,v=np.mod(X*22,1),np.mod(Y*7.5,1);c=mixc(c,(240,240,236),((u<.10)|(v<.10))*.9);c=mixc(c,(180,34,44),((np.abs(u-.5)<.05)|(np.abs(v-.5)<.05))*.85);c=mixc(c,(20,42,92),((u>.10)&(u<.3)&(v>.1)&(v<.3))*.6);return c,225.,0.
    p.skirt(.95,-3.4,.55,.10,8,lungi,off=.16,bell=.7)
    def vest(m):
        c=arr((232,228,216),m);c=mixc(c,(206,198,176),ns(P,1.3,5,3)*.55);c*=(1-.10*(np.mod(P[...,0]*16,1)<.4))[...,None];p.cloth(m,c,rough=225)
    p.wear(top(0,.35,.95,vneck=1.15,strap=1.45),lambda c:lerp(.06,.14,(4-c[:,1])/3),vest,smooth=4,fold=.03,over=True)
    p.sandals((30,34,60),(30,50,120));p.hair('m',lambda c,th:np.where(th<70,.09,lerp(.10,.04,(7.9-c[:,1])/.8)),clump=.02,line=.06,tone=(44,38,36));tubetache(p,.29,.062,curl=-.03)
    hb=p.v[(HEADW>.95)&(np.arange(len(CV))<13380)];y1=hb[:,1].max();zc=(hb[:,2].min()+hb[:,2].max())/2;W_=(240,236,224)
    for i in range(3):p.tubep([[ (.83-.05*i)*np.sin(a),y1-.55+.15*i+.06*np.sin(a*2+i),zc+(.97-.05*i)*np.cos(a)] for a in np.linspace(0,2*np.pi,29)],.12,'head',c=[W_,(196,36,44),W_][i],seg=8,rough=.95)
    p.lathe([0,y1-.42,zc],[(.80,0),(.74,.28),(.45,.52),(0,.60)],W_,'head',sq=(1,1.15),rough=.95);p.tubep([[.55,y1-.45,zc-.75],[.72,y1-.75,zc-.95],[.70,y1-1.2,zc-1.0]],[.12,.14,.16],'head',c=W_,seg=8,rough=.95);p.done()
if __name__=='__main__':
    for n in sys.argv[1].split(','):globals()[n]()
