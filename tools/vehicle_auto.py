# ---------------- the autorickshaw: 2.6 m long, black tub, yellow canvas hood, one wheel in front
def auto():
    m=Mesh();bk=lambda u,v:cuv('black',u,v);bs=cuv('black',np.array([.5]),np.array([.25]))[0];yel=sw((236,176,22),.38)
    # nose: a single curved cowl
    ys=np.concatenate([np.linspace(.40,.98,13),[1.03,1.055,1.06]]);hw=np.interp(ys,[.40,.55,.75,.95,1.03,1.06],[.30,.45,.55,.60,.59,.58]);z0=np.interp(ys,[.40,.5,.65,.8,.95,1.03,1.055,1.06],[1.06,1.13,1.17,1.14,1.05,.98,.86,.66]);zb=np.interp(ys,[.4,1.0,1.06],[.48,.56,.60]);an=np.linspace(-np.pi/2,np.pi/2,27);V=[];U=[]
    for y,h,z,b in zip(ys,hw,z0,zb):
        for a in an:s=np.sin(a);c=np.cos(a);V.append((h*np.sign(s)*abs(s)**.80,y,b+(z-b)*abs(c)**.72));U.append((.5+s*.48,1-(y-.3)/.85))
    U=np.array(U);V=np.array(V);t=grid(len(ys),27);n=trin(V,t);t=t if n[27*5+13][2]>0 else t[:,::-1];m.add(V,t,bk(U[:,0],U[:,1]))
    tube(m,[V[27*13+i]+[0,.012,.012] for i in range(27)],.013,yel,6);tube(m,[V[i]+[0,0,.004] for i in range(27)],.014,RUB(),6)
    # front wheel with its mudguard and fork
    wheel(m,.0,.225,.96,.225,.115,1);wheel(m,-.0,.225,.96,.225,.115,-1)
    q=np.linspace(.30,np.pi*.92,14);prof=[(-.082,.0),(-.074,.028),(0,.040),(.074,.028),(.082,0)];V=np.array([(x,.225+(.262+r)*np.sin(a),.96+(.262+r)*np.cos(a)) for a in q for x,r in prof]);t=grid(14,5);t=t if trin(V,t)[5*6+2][1]>0 else t[:,::-1];m.add(V,t,bs)
    for S in(-1,1):tube(m,[(S*.092,.225,.96),(S*.10,.62,.80)],.017,ALU(),6)
    # lamp, indicators, plate, bumper bar
    c=(0,.775,1.135);lathe(m,c,[(.125,-.05),(.130,.035),(.112,.050),(.104,.036)],CHR(),'z',26);lathe(m,c,[(0,.056),(.05,.052),(.106,.036)],None,'z',24,lambda X,Y,i,b:cuv('lamp',.5+X/.225,.5+Y/.225),glow=3.2)
    for S in(-1,1):lathe(m,(S*.36,.80,1.045),[(0,.05),(.040,.044),(.05,.01),(.05,-.03)],sw((255,146,24),.25),'z',14,glow=1.2)
    z=1.205;m.add([(-.15,.50,z-.03),(.15,.50,z-.03),(.15,.625,z),(-.15,.625,z)],[[0,1,2],[0,2,3]],cuv('plateA',np.array([0,1,1,0]),np.array([1,1,0,0])));tube(m,[(-.42,.45,.86),(-.40,.45,1.06),(-.24,.45,1.20),(.24,.45,1.20),(.40,.45,1.06),(.42,.45,.86)],.018,CHR(),7)
    # windscreen frame, wiper, visor
    A0=np.array([[-.545,1.055,.70],[-.50,1.60,.50],[.50,1.60,.50],[.545,1.055,.70]]);tube(m,[A0[0],A0[0]*.5+A0[1]*.5,A0[1],A0[1]*.5+A0[2]*.5+[0,.03,0],A0[2],A0[2]*.5+A0[3]*.5,A0[3],A0[0]*.5+A0[3]*.5],.021,yel,7,True);tube(m,[(.05,1.09,.72),(.22,1.36,.625)],.007,RUB(),5);tube(m,[(.10,1.24,.675),(.30,1.45,.60)],.009,RUB(),5)
    # floor and tub
    rbox(m,(0,.335,-.12),(1.16,.07,2.0),.03,DRK());m2=[];zs=np.array([-.32,-.36,-.6,-.9,-1.12,-1.22,-1.265,-1.275]);sx=np.array([.615,.628,.635,.632,.615,.575,.48,.0]);V=[];U=[];yy=np.array([.34,.37,.60,.86,.93,.95])
    for S in(-1,1):
        V=[];U=[]
        for y in yy:
            k=1-.03*(y<.36)-.05*(y>.94)
            for z_,x in zip(zs,sx):V.append((S*x*k,y,z_));U.append((abs(z_)*.7,1-(y-.3)/.8))
        V=np.array(V);U=np.array(U);t=grid(len(yy),len(zs));n=trin(V,t);t=t if n[8*2+2][0]*S>0 else t[:,::-1]
        if True:
            f=np.hypot(V[:,2]+.80,V[:,1]-.225)-.285;X,T_,_=clipmesh(np.c_[V,U],np.array(t),f);m.add(X[:,:3],T_,bk(X[:,3],X[:,4]))
        tube(m,[(S*.638,.225+.287*np.sin(a),-.80+.287*np.cos(a)) for a in np.linspace(.42,np.pi-.42,14)],.014,RUB(),6);wheel(m,S*.56,.225,-.80,.225,.14,S)
        tube(m,[(S*.638,.945,-.30),(S*.642,.945,-1.05),(S*.60,.945,-1.22),(S*.45,.945,-1.285),(0,.945,-1.292)],.014,yel,6)
        rbox(m,(S*.60,.36,.12),(.05,.09,.92),.02,yel)
        # pillars, grab rails, mirror
        tube(m,[(S*.565,1.05,.66),(S*.60,1.45,.44)],.016,yel,6);tube(m,[(S*.61,.40,-.34),(S*.615,.95,-.36),(S*.60,1.50,-.38)],.018,yel,7);tube(m,[(S*.60,.62,-.30),(S*.62,.64,-.05),(S*.62,.92,-.05),(S*.60,.93,-.30)],.012,CHR(),6);tube(m,[(S*.53,1.18,.68),(S*.70,1.22,.74),(S*.71,1.27,.75)],.009,CHR(),5);lathe(m,(S*.71,1.33,.75),[(0,.012),(.07,.010),(.078,0),(.07,-.02),(0,-.03)],DRK(),'z',18);lathe(m,(S*.71,1.33,.738),[(0,-.022),(.066,-.020)],sw((150,176,190),.05,.9),'z',18)
        rbox(m,(S*.47,.76,-1.255),(.13,.17,.05),.02,sw((190,20,24),.25),glow=.6)
    V=np.array([(x,y,-1.0+zz) for y in(.95,) for x in(-.6,.6) for zz in(-.27,.68)]);rbox(m,(0,.66,-.98),(1.10,.50,.46),.05,DRK())
    # canvas hood: stretched over hoops, rolled down the back
    P=np.array([(.53,1.605),(.50,1.655),(.42,1.685),(.10,1.705),(-.30,1.708),(-.62,1.695),(-.85,1.655),(-1.02,1.575),(-1.14,1.44),(-1.215,1.25),(-1.25,1.08),(-1.262,.95)]);from scipy.interpolate import CubicSpline;tt=np.linspace(0,1,34);pp=CubicSpline(np.linspace(0,1,len(P)),P)(tt);ss=np.sin(np.linspace(-1,1,25)*np.pi/2)*.999;V=[];U=[]
    for (z,y),q in zip(pp,tt):
        low=np.interp(z,[-1.3,-.52,-.40,.53],[.95,.95,1.455,1.455]);e=(1-(1-np.abs(ss)**5)**(1/4.));sag=.010*np.cos((z+.1)*np.pi/.46)
        for s,ee in zip(ss,e):V.append((.632*np.sign(s)*abs(s)**.96*(1-.02*(z>.4)),max(low,y-(y-low)*ee-sag*(1-s*s)*(z>-.8)),z+.10*ee*(z<-1.0)));U.append((q,(s+1)/2))
    V=np.array(V);U=np.array(U);t=grid(34,25);t=t if trin(V,t)[25*10+12][1]>0 else t[:,::-1];m.add(V,t,cuv('canvas',U[:,1],U[:,0]))
    for S in(-1,1):tube(m,[(S*.634,1.450,z) for z in np.linspace(.50,-.42,8)],.012,sw((190,136,18),.7),6)
    for i in range(16):x=-.60+i*.08;m.add([(x,1.60,.535),(x+.08,1.60,.535),(x+.04,1.545,.548)],[[0,2,1]],sw([(190,24,28),(250,246,236)][i%2],.8),nrm=np.tile([0,0,1.],(3,1))) if abs(x+.04)<.5 else None
    q=[(-.26,1.18,-1.262),(.26,1.18,-1.262),(.24,1.40,-1.185),(-.24,1.40,-1.185)];m.add([(x,y,z-.012) for x,y,z in q],[[0,2,1],[0,3,2]],sw((40,44,48),.12))
    # seats, handlebar, fare meter
    red=sw((120,24,34),.55);rbox(m,(0,.72,-.66),(1.08,.15,.50),.06,red);rbox(m,(0,1.06,-.98),(1.08,.56,.13),.055,red);tube(m,[(-.52,1.34,-.93),(.52,1.34,-.93)],.016,sw((236,226,200),.6),6);rbox(m,(0,.72,.10),(.52,.12,.34),.05,red);rbox(m,(0,.52,.08),(.46,.32,.30),.04,DRK());rbox(m,(0,.98,-.08),(.46,.30,.07),.03,red)
    tube(m,[(-.32,1.10,.50),(-.20,1.115,.62),(.20,1.115,.62),(.32,1.10,.50)],.015,RUB(),7);tube(m,[(0,1.11,.62),(0,.60,.80)],.022,DRK(),7);rbox(m,(.40,1.17,.56),(.13,.17,.11),.02,sw((206,206,196),.4));rbox(m,(.40,1.20,.502),(.09,.05,.01),.003,sw((230,40,30),.3),glow=1.6)
    r2=np.random.RandomState(5)
    for i in range(0 if m.lite else 13):
        x=-.42+i*.07;y=1.085-.045*np.sin(i/12*np.pi)+.03;a=np.linspace(0,np.pi,5);b=np.linspace(0,2*np.pi,8);AA,BB=np.meshgrid(a,b,indexing='ij');d=np.stack([np.sin(AA)*np.cos(BB),np.cos(AA),np.sin(AA)*np.sin(BB)],-1).reshape(-1,3);m.add(np.array([x,y,.735-.5*x*x*.2])+d*.040,grid(5,8),sw([(255,150,16),(250,246,236),(236,96,14)][i%3],.9),nrm=d)
    return m
def autoglass():
    m=Mesh();m.add([(-.535,1.065,.695),(.535,1.065,.695),(.49,1.595,.502),(-.49,1.595,.502)],[[0,1,2],[0,2,3]],np.array([.5,.5]));return m
