# sculpts the elephant and the cow as one smooth skin by blending simple volumes together
import numpy as np,sys,json
sys.path.insert(0,'.')
from skimage.measure import marching_cubes
from people import ns,sm,vnorm,trin
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def ell(P,c,r,rx=0,ry=0,rz=0):
    q=P-np.array(c,float)
    for a,i,j in((rz,0,1),(ry,2,0),(rx,1,2)):
        if a:u=q[...,i].copy();v=q[...,j].copy();q=q.copy();q[...,i]=u*np.cos(a)+v*np.sin(a);q[...,j]=-u*np.sin(a)+v*np.cos(a)
    r=np.array(r,float);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/r**2,axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(P,a,b,ra,rb):a=np.array(a,float);b=np.array(b,float);t=np.clip(((P-a)@(b-a))/((b-a)@(b-a)),0,1);return np.linalg.norm(P-a-t[...,None]*(b-a),axis=-1)-(ra+(rb-ra)*t)
def grid3(lo,hi,h):ax=[np.arange(l,u,h) for l,u in zip(lo,hi)];return np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
def mesh(D,lo,h,n):
    import pymeshlab as ml;v,f,_,_=marching_cubes(D,0);v=v*h+np.array(lo);m=ml.MeshSet();m.add_mesh(ml.Mesh(v,f[:,::-1]));m.apply_coord_laplacian_smoothing(stepsmoothnum=2);m.meshing_decimation_quadric_edge_collapse(targetfacenum=n,preservenormal=True);c=m.current_mesh();v,f=c.vertex_matrix(),c.face_matrix();N=trin(v,f);N/=np.linalg.norm(N,axis=1,keepdims=True)
    e=.02;g=(v-v.mean(0));return v,(f[:,::-1] if (N*g).sum()<0 else f),(-N if (N*g).sum()<0 else N)
def elephant():
    lo,h=(-1.35,-.02,-2.0),.036;P=grid3(lo,(1.35,3.5,2.65),h);ax=P.copy();ax[...,0]=np.abs(P[...,0]);A=ax
    d=ell(P,(0,2.02,-.25),(.83,.86,1.25));d=smin(d,ell(P,(0,2.28,.55),(.66,.72,.72)),.25);d=smin(d,ell(P,(0,2.12,-1.0),(.70,.74,.60)),.25);d=smin(d,ell(P,(0,1.72,-.25),(.74,.62,1.05)),.2)
    d=smin(d,ell(P,(0,2.62,1.22),(.48,.58,.50),rx=-.2),.16);d=smin(d,ell(A,(.19,3.02,1.16),(.25,.27,.30)),.16);d=smin(d,ell(P,(0,2.38,1.55),(.33,.36,.32)),.16);d=smin(d,ell(A,(.30,2.38,1.28),(.17,.34,.28)),.10);d=smin(d,ell(P,(0,2.0,1.35),(.18,.13,.32),rx=.5),.10)
    tr=[(0,2.32,1.72,.235),(0,1.98,1.90,.205),(0,1.60,1.97,.175),(0,1.22,1.98,.148),(0,.88,1.99,.125),(0,.62,2.05,.108),(0,.46,2.18,.096),(0,.44,2.32,.086)]
    t=None
    for a,b in zip(tr,tr[1:]):c=cap(P,a[:3],b[:3],a[3],b[3]);t=c if t is None else smin(t,c,.05)
    ring=.010*np.sin(P[...,1]*46+P[...,2]*20)*(P[...,1]<2.1);d=smin(d,t+ring,.13);d=smin(d,cap(A,(.17,2.12,1.60),(.26,1.92,1.86),.115,.10),.08)
    for z,zk,zf in((.62,.68,.66),(-1.02,-.92,-1.06)):
        l=cap(A,(.46,1.75,z),(.47,.95,zk),.34,.235);l=smin(l,cap(A,(.47,.95,zk),(.47,.16,zf),.225,.235),.08);l=smin(l,ell(A,(.47,.09,zf+.04),(.275,.15,.295)),.06);l=np.maximum(l,-P[...,1]+.0);d=smin(d,l,.16)
    y,z=P[...,1],P[...,2];ear=ell(A,(.80+.0,2.48,.92),(.60,.72,.085),ry=.62);edge=.03*np.sin(y*9+A[...,0]*5);fold=ell(A,(.55,2.62,1.02),(.24,.42,.10),ry=.7);d=smin(d,np.minimum(ear+edge*.4,fold),.07)
    d=smin(d,cap(P,(0,2.28,-1.56),(0,1.55,-1.86),.075,.045),.10);d=smin(d,cap(P,(0,1.55,-1.86),(0,.95,-1.80),.045,.03),.03);d=smin(d,ell(P,(0,.82,-1.80),(.07,.17,.07)),.04)
    d-=.018*(ns(P,3.2,3,2)-.5)+.010*np.sin((ns(P,2.2,5,2)*14+P[...,1]*13))*((P[...,1]>1.2)|(P[...,2]>1.6));return mesh(d,lo,h,4600)
def cow(): # lying down, legs folded, head up and turned to the side; faces +z, body along x
    lo,h=(-1.12,-.02,-.75),.020;P=grid3(lo,(1.15,1.40,.95),h);d=ell(P,(-.12,.44,-.05),(.70,.42,.37));d=smin(d,ell(P,(-.55,.46,-.05),(.40,.42,.39)),.12);d=smin(d,ell(P,(.32,.52,-.05),(.36,.42,.33)),.12);d=smin(d,ell(P,(.34,.95,-.05),(.17,.19,.12)),.10);d=np.maximum(d,-P[...,1])
    d=smin(d,cap(P,(.48,.62,.0),(.66,.98,.12),.235,.135),.10);d=smin(d,ell(P,(.52,.52,.10),(.10,.26,.09)),.08);d=smin(d,ell(P,(.68,1.06,.20),(.13,.14,.155)),.06);d=smin(d,cap(P,(.69,1.02,.28),(.71,.86,.50),.105,.078),.05);d=smin(d,ell(P,(.71,.84,.52),(.092,.072,.062)),.03)
    q=P.copy();q[...,0]=.68+np.abs(P[...,0]-.68);d=smin(d,ell(q,(.88,1.05,.13),(.16,.052,.075),rz=.25),.03)
    for a,b,c,r in(((.30,.22,.28),(.62,.12,.44),(.24,.07,.56),.095),((-.55,.30,.30),(-.18,.14,.50),(-.62,.07,.55),.13)):l=smin(cap(P,a,b,r,r*.72),cap(P,b,c,r*.70,r*.42),.05);l=smin(l,ell(P,(c[0]-.05,.06,c[2]),(.085,.055,.055)),.03);d=smin(d,l,.07)
    d=smin(d,cap(P,(-.92,.55,-.10),(-1.0,.20,.10),.035,.025),.05);d=smin(d,cap(P,(-1.0,.20,.10),(-.86,.05,.34),.025,.045),.03);d-=.010*(ns(P,6,3,2)-.5);return mesh(d,lo,h,2600)
