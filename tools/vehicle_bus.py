# ---------------- the bus: 10 m long, 2 m wide, roof at 3 m to match the game's collision box
TH=lambda y:1-.055*sm(1.35,2.9,y)              # sides lean in towards the roof
RK=lambda y:.17*sm(1.25,2.95,y)                # the front leans back
def cor(x,r=.24):d=np.maximum(0,np.abs(x)-(1-r));return r-np.sqrt(np.maximum(0,r*r-d*d))
BD=[.42,1.36,1.62,1.88,2.12,2.34,2.55,2.74] # heights where the curve of the sides is sampled
def bus():
    m=Mesh();zf=lambda y:5-.24-RK(y)
    for S in(-1,1):
        def f(z,y,S=S):
            o=np.minimum(zf(y)-z,z+4.80);o=np.minimum(o,np.minimum(y-.42,2.74-y))
            for a,b in WB:o=np.minimum(o,sdr(z,y,(a+b)/2,1.85,b-a,.84,.07))
            o=np.minimum(o,sdr(z,y,4.0,1.46,.92,1.72,.07) if S>0 else sdr(z,y,4.0,1.85,.92,.84,.07))
            for zc in(2.45,-2.75):o=np.minimum(o,np.hypot(z-zc,y-.47)-.575)
            return o
        P=lambda z,y,S=S:np.stack([S*TH(y),y,z],-1);full=lambda z,y:cuv('side',(5-z)/10,(SY[1]-y)/(SY[1]-SY[0]))
        if S>0:panel(m,(-4.82,4.80),(.40,2.76),.055,f,P,full,(S,0,0),region=1,bands=BD)
        else: # this side is seen in mirror image, so the lettered parts use their own pictures
            nm=lambda z,y:np.minimum(np.minimum(z-NB[0],NB[1]-z),np.minimum(y-NB[2],NB[3]-y));bd=lambda z,y:np.minimum(y-BAND[0],BAND[1]-y)
            panel(m,(-4.82,4.80),(.40,2.76),.055,lambda z,y:np.minimum(f(z,y),np.minimum(-nm(z,y),-bd(z,y))),P,full,(S,0,0),region=1,bands=BD)
            panel(m,(-4.82,4.80),(.40,2.76),.055,lambda z,y:np.minimum(f(z,y),nm(z,y)),P,lambda z,y:cuv('nameB',(NB[1]-z)/(NB[1]-NB[0]),(NB[3]-y)/(NB[3]-NB[2])),(S,0,0),region=4,bands=BD)
            panel(m,(-4.82,4.80),(2.30,2.56),.055,lambda z,y:np.minimum(f(z,y),bd(z,y)),P,lambda z,y:cuv('bandB',(5-z)/10,(BAND[1]-y)/(BAND[1]-BAND[0])),(S,0,0),region=5,bands=BD)
        X=lambda y,o=0.:S*(TH(np.asarray(y,float))+o)
        for i,(a,b) in enumerate(WB+[(3.54,4.46)]):
            if i==7 and S>0:tube(m,[(X(q[1],.004),q[1],q[0]) for q in rrect(4.0,1.46,.92,1.72,.07)],.022,ALU(),6,True);continue
            q=rrect((a+b)/2,1.85,b-a,.84,.07,4);tube(m,[(X(y_,.004),y_,z_) for z_,y_ in q],.019,ALU(),5,True)
            for yy in(1.56,1.69):tube(m,[(X(yy,-.012),yy,a+.01),(X(yy,-.012),yy,b-.01)],.010,ALU(),4)
            rbox(m,(X(2.21,-.03),2.205,(a+b)/2),(.03,.10,b-a-.06),.012,sw((92,84,66),.8)) # rolled-up rain shutter
        for zc in(2.45,-2.75): # arch lips, wells and wheels
            tube(m,[(S*1.006,.47+.578*np.sin(q),zc+.578*np.cos(q)) for q in np.linspace(-.08,np.pi+.08,22)],.022,RUB(),7)
            an=np.linspace(-.1,np.pi+.1,15);v=np.array([(S*x,.47+.60*np.sin(q),zc+.60*np.cos(q)) for q in an for x in(1.0,.48)]);m.add(v,grid(15,2),DRK());wheel(m,S*.84,.47,zc,.47,.30,S)
        rbox(m,(S*1.012,1.335,-.02),(.028,.055,9.4),.012,ALU());rbox(m,(S*1.010,.60,-.15),(.026,.075,4.2),.012,RUB())
        for zc in(4.35,1.2,-1.0,-4.4):rbox(m,(S*1.012,1.05 if zc<4 else 1.12,zc),(.03,.05,.09),.012,sw((255,140,20),.3),glow=1.)
        rbox(m,(S*.86,.335,zc-0),(.02,.34,.40),.008,RUB()) if False else None
    # front
    FX=lambda x,y:np.stack([x*TH(y),y,5-RK(y)-cor(x)],-1);PW=[(-.445,1.84,.80,.88,.10),(.445,1.84,.80,.88,.10)]
    def f(x,y):
        o=np.minimum(y-.42,2.74-y);o=np.minimum(o,1.0001-np.abs(x))
        for a in PW:o=np.minimum(o,sdr(x,y,*a))
        return o
    panel(m,(-1,1),(.40,2.76),.074 if m.lite else .058,f,FX,lambda x,y:cuv('front',(x*TH(y)+1.02)/2.04,(2.98-y)/2.63),(0,0,1),region=2)
    for a in PW:q=rrect(*a);p=FX(q[:,0],q[:,1]);p[:,2]+=.006;tube(m,p,.026,RUB(),7,True)
    # roof: one skin that rounds over at both ends
    K=9 if m.lite else 23;s=np.sin(np.linspace(-1,1,K)*np.pi/2);zz=np.concatenate([np.linspace(4.83,4.45,4),[0.],np.linspace(-4.5,-4.80,3)]) if m.lite else np.concatenate([np.linspace(4.83,4.45,8),np.linspace(4.1,-4.3,15),np.linspace(-4.5,-4.80,6)]);V=[];U=[]
    for z in zz:
        e=max(0,(z-4.38)/.46,(-4.42-z)/.39);h=(1-min(1,e)**3.)**(1/3.);w=.945*(1-.10*max(0,e)**4)
        for x in s:V.append((w*x,2.735+.262*h*(1-abs(x)**5)**(1/3.2)+.006*np.cos(z*5.2)**20*(abs(x)<.9),z-.10*(z>4.4)*abs(x)**6));U.append(((z+4.9)/9.8,(x+1)/2))
    U=np.array(U);t=grid(len(zz),K);t=t[:,::-1] if trin(np.array(V),t)[K*4+K//2][1]<0 else t;m.add(V,t,cuv('roof',U[:,0],U[:,1]))
    # visor band above the windscreen carries the painted name
    q=np.linspace(-.93,.93,19);V=np.array([(x*TH(y),y,5-RK(y)-cor(x)+.035+o) for y,o in((2.735,-.03),(2.745,.03),(2.90,.01),(2.925,-.10)) for x in q]);U=np.array([((x*TH(y)+1.02)/2.04,(2.98-y)/2.63) for y in(2.74,2.755,2.915,2.93) for x in q]);t=grid(4,19);t=t if trin(V,t)[25][2]>0 else t[:,::-1];m.add(V,t,cuv('front',U[:,0],U[:,1]),region=2)
    # rear
    def fr(x,y):o=np.minimum(np.minimum(y-.42,2.74-y),1.0001-np.abs(x));return np.minimum(o,sdr(x,y,0,1.88,1.5,.72,.10))
    panel(m,(-1,1),(.40,2.76),.12 if m.lite else .095,fr,lambda x,y:np.stack([x*TH(y),y,-5+cor(x,.2)*1.0+.0*y],-1),lambda x,y:cuv('rear',(1.02-x*TH(y))/2.04,(2.80-y)/2.4),(0,0,-1),region=3)
    q=rrect(0,1.88,1.5,.72,.10);tube(m,[(x,y,-5.005) for x,y in q],.024,RUB(),6,True)
    for x in(.52,.80):tube(m,[(x,.75,-5.05),(x,2.6,-5.06),(x*.97,3.02,-4.95),(x*.97,3.03,-4.6)],.016,ALU(),6)
    for i in range(8):tube(m,[(.52,.85+i*.25,-5.055),(.80,.85+i*.25,-5.055)],.012,ALU(),6)
    for S in(-1,1):rbox(m,(S*.80,.98,-5.0),(.15,.36,.05),.02,sw((190,20,24),.25),glow=.6);rbox(m,(S*.80,1.21,-5.0),(.15,.09,.05),.02,sw((255,140,20),.3))
    rbox(m,(0,.52,-5.03),(1.9,.17,.10),.03,DRK());rbox(m,(-.30,.78,-5.01),(.46,.20,.02),.006,cuv('plateB',np.array([.5]),np.array([.08]))[0])
    # face: bumper, grille, lamps, wipers, mirrors, number plate
    rbox(m,(0,.545,5.055),(1.94,.21,.14),.05,sw((222,222,216),.38));rbox(m,(0,.545,5.13),(1.90,.045,.015),.006,sw((190,24,28),.5))
    for S in(-1,1):rbox(m,(S*.90,.545,4.93),(.18,.21,.22),.05,sw((222,222,216),.38))
    x0,x1,y0,y1,z=-.42,.42,.74,.985,5.028;V=[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)];m.add(V,[[0,1,2],[0,2,3]],cuv('grille',np.array([0,1,1,0]),np.array([1,1,0,0])));tube(m,[(x,y,5.03) for x,y in rrect(0,.8625,.88,.285,.05)],.018,CHR(),7,True)
    for S in(-1,1):
        c=(S*.70,.875,5.0-.0);lathe(m,c,[(.150,-.02),(.152,.045),(.128,.052),(.120,.035)],CHR(),'z',24);lathe(m,c,[(0,.050),(.06,.047),(.122,.034)],None,'z',22,lambda X,Y,i,b:cuv('lamp',.5+X/.26,.5+Y/.26),glow=3.2);lathe(m,(S*.70,.655+.02,5.02),[(0,.03),(.045,.025),(.052,0)],sw((255,146,24),.25),'z',14,glow=1.4)
        a=(S*.10,1.42,5.0-RK(1.42)+.03);b_=(S*.62,1.78,5.0-RK(1.78)+.025);tube(m,[a,((a[0]+b_[0])/2,(a[1]+b_[1])/2-.02,(a[2]+b_[2])/2+.02),b_],.009,RUB(),5);d=np.array([.26*S,-.30,.0]);p=np.array(b_);tube(m,[p-d*.62+[0,0,.03],p+d*.62+[0,0,-.0]],.011,RUB(),5)
        tube(m,[(S*.90,2.38,4.80),(S*1.07,2.40,5.05),(S*1.09,2.30,5.10)],.013,ALU(),6);rbox(m,(S*1.09,2.10,5.10),(.17,.36,.05),.04,DRK());rbox(m,(S*1.09,2.10,5.072),(.13,.31,.01),.004,sw((150,176,190),.05,.9))
    V=[(-.20,.60,5.152),(.20,.60,5.152),(.20,.775,5.152),(-.20,.775,5.152)];m.add([(x,y-.0-.145,z_) for x,y,z_ in V],[[0,1,2],[0,2,3]],cuv('plateB',np.array([0,1,1,0]),np.array([1,1,0,0])))
    r2=np.random.RandomState(3)
    for i in range(0 if m.lite else 23): # marigold garland across the windscreen sill
        x=-.88+i*.08;y=1.425-.05*np.sin(i/22*np.pi*3)**2;p=FX(np.array([x]),np.array([y]))[0]+[0,0,.05];a=np.linspace(0,np.pi,5);b=np.linspace(0,2*np.pi,8);AA,B2=np.meshgrid(a,b,indexing='ij');d=np.stack([np.sin(AA)*np.cos(B2),np.cos(AA),np.sin(AA)*np.sin(B2)],-1).reshape(-1,3);m.add(p+d*[.05,.045,.045],grid(5,8),sw([(255,150,16),(250,196,30),(236,96,14)][i%3],.9),nrm=d)
    # inside
    if m.lite:
        for x in(-.62,.62):rbox(m,(x,1.52,-.45),(.60,.86,7.6),.05,sw((34,50,86),.7))
        return m
    rbox(m,(0,.93,-.05),(1.9,.08,9.5),.02,cuv('cab',np.array([.5]),np.array([.5]))[0]);rbox(m,(0,.60,-.05),(1.5,.5,9.3),.05,DRK());rbox(m,(0,1.24,4.52),(1.72,.34,.34),.08,sw((62,60,58),.8));rbox(m,(.0,1.18,3.95),(.55,.42,.75),.12,sw((86,82,76),.85))
    st=cuv('seat',np.array([.5]),np.array([.5]))[0]
    for i in range(8):
        z=2.95-i*.96
        for x in(-.62,.62):
            if x>0 and i==0:pass
            rbox(m,(x,1.30,z),(.60,.13,.42),.05,st);rbox(m,(x,1.66,z-.24),(.60,.66,.10),.045,st);tube(m,[(x-.27,1.72,z-.25),(x-.27,2.04,z-.27),(x+.27,2.04,z-.27),(x+.27,1.72,z-.25)],.012,CHR(),5)
    rbox(m,(-.55,1.24,3.60),(.50,.13,.45),.05,st);rbox(m,(-.55,1.62,3.36),(.50,.70,.10),.045,st);an=np.linspace(0,2*np.pi,20,endpoint=False);tube(m,[(-.55+.22*np.cos(q),1.60+.12*np.sin(q),4.18+.18*np.sin(q)) for q in an],.015,RUB(),6,True);tube(m,[(-.55,1.60,4.18),(-.55,1.36,4.45)],.02,RUB(),6)
    for S in(-1,1):tube(m,[(S*.28,2.50,3.2),(S*.28,2.50,-4.5)],.012,CHR(),5)
    for x in(3.56,4.44):tube(m,[(.93,.95,x),(.91,2.25,x)],.014,CHR(),6)
    for i in range(2):rbox(m,(.80,.56+i*.20,4.0),(.36,.04,.86),.01,ALU())
    for S in(-1,1):tube(m,[(S*.86,3.045,3.9),(S*.86,3.045,-4.5)],.013,ALU(),5);[tube(m,[(S*.86,2.93,z),(S*.86,3.045,z)],.010,ALU(),5) for z in np.linspace(3.9,-4.5,9)]
    return m
def busglass():
    m=Mesh();FX=lambda x,y:np.stack([x*TH(y),y,5-RK(y)-cor(x)-.004],-1)
    for a in((-.445,1.84,.80,.88,.10),(.445,1.84,.80,.88,.10)):
        X,Y=np.meshgrid(np.linspace(a[0]-a[2]/2,a[0]+a[2]/2,9),np.linspace(a[1]-a[3]/2,a[1]+a[3]/2,7),indexing='ij');v=FX(X.ravel(),Y.ravel());t=grid(9,7);t=t if trin(v,t)[30][2]>0 else t[:,::-1];m.add(v,t,np.array([.5,.5]))
    q=[(-.75,1.52),(.75,1.52),(.75,2.24),(-.75,2.24)];m.add([(x,y,-4.995) for x,y in q],[[0,2,1],[0,3,2]],np.array([.5,.5]));return m
