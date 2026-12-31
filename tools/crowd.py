# real people for the roadside: built like the runners, posed from motion capture, then slimmed right down
from wardrobe import *;import inspect,re,bvh
import wardrobe,people
KEEP={}
def grab(s,quality=86): # intercept Person.done: keep arrays instead of writing a file
    old=people.open if hasattr(people,'open') else None;box={}
    class F:
        def write(self,t):box['t']=t
    people.open=lambda *a:F();
    gs=people.os.path.getsize;people.os.path.getsize=lambda p:0
    try:ORIG(s,quality)
    finally:
        people.os.path.getsize=gs;del people.open
    KEEP[s.id]=json.loads('{'+box['t'].split(', {',1)[1].rsplit('}',1)[0]+'}')
ORIG=Person.done;Person.done=grab
def variant(fn,name,subs):
    src=inspect.getsource(fn).replace(f'def {fn.__name__}(',f'def {name}(').replace(f"Person('{fn.__name__}'",f"Person('{name}'")
    for a,b in subs:assert a in src,(name,a);src=src.replace(a,b)
    exec(src,wardrobe.__dict__);wardrobe.__dict__[name]()
noglass=[("    ey=[p.v","    return p.done()\n    ey=[p.v")]
def build():
    variant(devi,'w1',noglass+[("K=(243,236,216)","K=(186,28,52)"),("(10,88,66)","(120,16,40)"),("(12,92,70)","(120,16,40)"),("(226,214,186)","(160,20,44)"),('seed=12','seed=41')])
    variant(devi,'w2',noglass+[("K=(243,236,216)","K=(28,84,150)"),("(10,88,66)","(216,140,30)"),("(12,92,70)","(216,140,30)"),("(226,214,186)","(22,70,130)"),('seed=12','seed=43'),('weight=.56','weight=.42'),('(156,104,72)','(132,84,56)')])
    variant(mohanan,'m1',[("(112,22,44)","(214,222,230)"),("(226,150,48)","(190,204,220)"),("(96,16,36)","(204,212,222)"),("(120,24,46)","(210,218,226)"),('seed=8','seed=51'),('weight=.66','weight=.5'),('age=.60','age=.5')])
    variant(vasu,'m2',[('seed=28','seed=53'),("(34,72,140)","(150,40,36)"),("(20,42,92)","(110,26,24)"),('weight=.84','weight=.5'),("{'stomach-pregnant-incr':.7}","{}")])
    variant(vasu,'m3',[('seed=28','seed=57'),("p.wear(top(0,.35,.95,vneck=1.15,strap=1.45),lambda c:lerp(.06,.14,(4-c[:,1])/3),vest,smooth=4,fold=.03,over=True)","pass"),("c=arr((34,72,140),X);","return border(X,Y,arr((242,236,222),X),(206,160,52),.86,.985),215.,0.\n        c=arr((34,72,140),X);"),('(118,74,50)','(104,64,42)'),('weight=.84','weight=.6')])
    variant(mohanan,'d1',[("(112,22,44)","(158,134,88)"),("(226,150,48)","(158,134,88)"),("(96,16,36)","(146,122,78)"),("(120,24,46)","(146,122,78)"),('seed=8','seed=71'),("c=arr((240,234,218),X);","c=arr((150,126,82),X);return c,215.,0.\n        c=arr((240,234,218),X);")])
    variant(ammu,'w3',[("(8,104,74)","(120,40,130)"),("(164,20,78)","(236,170,40)"),("(150,18,70)","(90,20,100)"),('seed=5','seed=61'),('age=.44','age=.60'),('(168,112,78)','(120,76,50)'),("q=braid(p);flowers(p,q+[0,.12,-.04],.27,13)","basket(p)")])
def basket(p): # tea picker: cloth over the head, basket on the back
    hb=p.hv;y1=hb[:,1].max();zc=(hb[:,2].min()+hb[:,2].max())/2;Y_=(246,206,70);p.lathe([0,y1-1.35,zc-.08],[(1.02,-.2),(.98,.2),(.93,.62),(.80,1.0),(.45,1.32),(0,1.42)],Y_,'head',seg=22,sq=(.93,1.06),rough=.9);n=p.J[ID['spC']];z=p.v[(np.abs(CV[:,0])<.4)&(np.abs(CV[:,1]-3.2)<.3)&(ARMW<.1)][:,2].min()
    W_=(168,122,66);p.lathe([0,1.5,z-.95],[(0,0),(.62,.02),(.72,.7),(.86,1.5),(.96,2.1),(1.0,2.15),(.90,2.1),(.80,1.9)],W_,'spB',seg=20,rough=.95)
    for k in range(6):p.ring([0,1.75+.33*k,z-.95],.70+.055*k,.03,(120,82,40),'spB',seg=20,tube=5,rough=.95)
    r=np.random.RandomState(2)
    for i in range(46):a=r.rand()*6.28;q=r.rand()**.5*.8;p.ball([q*np.cos(a),3.45+.28*r.rand()-.15*q,z-.95+q*np.sin(a)],[.17,.10,.17],[(86,150,44),(64,122,34),(120,176,62)][i%3],'spB',seg=5)
    for s in(-1,1):p.tubep([[s*.42,4.0,z-.35],[s*.55,p.J[ID['uarmL']][1]+.35,z+.5],[s*.52,3.7,p.v[(np.abs(CV[:,0]-.5)<.1)&(np.abs(CV[:,1]-3.7)<.2)][:,2].max()+.1]],.05,'spC',c=(120,82,40),seg=5)
wardrobe.basket=basket
CL={}
for k,v in re.findall(r"^  (\w+): \{ n: \d+, d: \"([^\"]+)\"",open(OUT+'/moves.js').read(),re.M):CL[k]=np.frombuffer(base64.b64decode(v),'i2').reshape(-1,len(BN)*4+1).astype(float)
qm=lambda q:(lambda x,y,z,w:np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]))(*(q/np.linalg.norm(q)))
def posed(o,clip,fr,extra={}):
    V=np.frombuffer(base64.b64decode(o['pos']),'i2').reshape(-1,3)/12000.;N_=np.frombuffer(base64.b64decode(o['nrm']),'i1').reshape(-1,3)/127.;U=np.frombuffer(base64.b64decode(o['uv']),'u2').reshape(-1,2)/65535.;I=np.frombuffer(base64.b64decode(o['bone']),'u1').reshape(-1,4);w=np.frombuffer(base64.b64decode(o['wt']),'u1').reshape(-1,4)/255.;T=np.frombuffer(base64.b64decode(o['idx']),'u2').reshape(-1,3).astype(int);J=np.array(o['joints']);f=CL[clip][fr];par=PAR+[ID[o['tail']],22,23];R=[];X=[]
    for i,p in enumerate(par):
        q=qm(f[i*4:i*4+4]) if i<22 else np.eye(3)
        if i<22 and BN[i] in extra:q=extra[BN[i]](q)
        R.append(q if p<0 else R[p]@q);X.append(np.array([0,f[-1]/10000*J[0][1]/HIP,0]) if p<0 else X[p]+R[p]@(J[i]-J[p]))
    R=np.array(R);X=np.array(X);out=np.zeros_like(V);nn=np.zeros_like(V)
    for k in range(4):b=I[:,k];out+=w[:,k:k+1]*(np.einsum('nij,nj->ni',R[b],V-J[b])+X[b]);nn+=w[:,k:k+1]*np.einsum('nij,nj->ni',R[b],N_)
    return out,U,T
HIP=float(re.search(r'CLIP_HIP = ([\d.]+)',open(OUT+'/moves.js').read())[1])
def slim(v,u,t,n):
    import pymeshlab as ml;m=ml.MeshSet();m.add_mesh(ml.Mesh(vertex_matrix=v,face_matrix=t,v_tex_coords_matrix=u));m.compute_texcoord_transfer_vertex_to_wedge();m.meshing_remove_unreferenced_vertices();m.meshing_decimation_quadric_edge_collapse_with_texture(targetfacenum=n,qualitythr=.3,extratcoordw=1.,preserveboundary=False,boundaryweight=.4,preservenormal=True);c=m.current_mesh();v,f=c.vertex_matrix(),c.face_matrix();wt=c.wedge_tex_coord_matrix();k=np.c_[f.ravel(),np.round(wt*4096).astype(int)];q,inv=np.unique(k,axis=0,return_inverse=True);V=v[q[:,0]];U=q[:,1:]/4096.;T=inv.reshape(-1,3);return V,U,T,weldn(V,trin(V,T))
