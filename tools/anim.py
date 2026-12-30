from rig import *;import bvh,base64
MAP={'hips':'Hips','spA':'LowerBack','spB':'Spine','spC':'Spine1','neck':'Neck1','head':'Head'}
for s,S in(('L','Left'),('R','Right')):MAP.update({'clav'+s:S+'Shoulder','uarm'+s:S+'Arm','farm'+s:S+'ForeArm','hand'+s:S+'Hand','uleg'+s:S+'UpLeg','lleg'+s:S+'Leg','foot'+s:S+'Foot','toe'+s:S+'ToeBase'})
v=body(1,.5,.55,.4);J=joints(v)*.1;gy=v[G==0][:,1].min()*.1 if False else v[np.unique(F[G==GN.index('body')])][:,1].min()*.1
ends={'uarm':'farm','farm':'hand','uleg':'lleg','lleg':'foot','foot':'toe'}
def arc(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);d=a@b;K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+d)
def quat(R):
    q=np.empty(4);t=np.trace(R)
    if t>0:s=np.sqrt(t+1)*2;q[:]=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4]
    else:
        i=np.argmax(np.diag(R));j,k=(i+1)%3,(i+2)%3;s=np.sqrt(1+R[i,i]-R[j,j]-R[k,k])*2;q[i]=s/4;q[j]=(R[j,i]+R[i,j])/s;q[k]=(R[k,i]+R[i,k])/s;q[3]=(R[k,j]-R[j,k])/s
    return q
HH=J[0,1]-gy
def clip(n,a,b,mode,head=None,mirror=False):
    nm,par,W,P=bvh.load(n);ix={k:i for i,k in enumerate(nm)};A={}
    for b_ in BN:
        k=b_[:-1] if b_[-1] in 'LR' else b_
        if k in ends:
            t=J[ID[ends[k]+b_[-1]]]-J[ID[b_]];src=P[0,ix[MAP[ends[k]+b_[-1]]]]-P[0,ix[MAP[b_]]];A[b_]=arc(t,src)
        else:A[b_]=np.eye(3)
        if k in('neck','head'):A[b_]=bvh.rx(np.array({'neck':-.10,'head':-.30}[k]),0)
        if k=='hand':A[b_]=A['farm'+b_[-1]]
        if k=='toe':A[b_]=A['foot'+b_[-1]]
    fw=W[a,0]@W[0,0].T@np.array([0,0,1.]);h=bvh.heading(P,a,b) if head is None else np.arctan2(fw[0],fw[2]);Y=bvh.yawm(-h);Q=[];H=[];sc=HH/(P[0,0,1]-P[0,:,1].min())
    fl=np.percentile(P[1:,[ix['LeftToeBase'],ix['RightToeBase']],1].min(1),8)
    for f in range(a,b+1):
        R=[Y@W[f,ix[MAP[k]]]@W[0,ix[MAP[k]]].T@A[k] for k in BN];pos=[None]*len(BN);q=[]
        for i,p in enumerate(PAR):
            if BN[i][:4]=='clav': # shoulders move, but less than the actor's
                D_=R[p].T@R[i];w=np.array([D_[2,1]-D_[1,2],D_[0,2]-D_[2,0],D_[1,0]-D_[0,1]])/2;an=np.linalg.norm(w);th=np.arctan2(an,(np.trace(D_)-1)/2)*.35;ax=w/max(an,1e-9);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);R[i]=R[p]@(np.eye(3)+np.sin(th)*K+(1-np.cos(th))*K@K)
            pos[i]=np.zeros(3) if p<0 else pos[p]+R[p]@(J[i]-J[p]);q.append(quat(R[i] if p<0 else R[p].T@R[i]))
        ex=[pos[ID['toe'+s]]+R[ID['toe'+s]]@np.array([0,-.02,.05]) for s in 'LR'];foot=min(e[1] for e in ex);low=min(foot,min(p[1] for p in pos)-.09)
        y=(P[f,0,1]-fl)*sc*1.0+.03 if mode=='run' else -(foot if mode=='air' else low)
        Q.append(q);H.append(y)
    Q=np.array(Q);H=np.array(H)
    for f in range(1,len(Q)):
        s=(Q[f]*Q[f-1]).sum(-1)<0;Q[f][s]*=-1
    if mode!='run':H=np.convolve(np.pad(H,2,mode='edge'),np.ones(5)/5,'valid')
    if mirror:
        sw=[ID[(b_[:-1]+('R' if b_[-1]=='L' else 'L')) if b_[-1] in 'LR' else b_] for b_ in BN];Q=Q[:,sw]*[1,-1,-1,1]
    return Q,H
def loop(Q,H,L0,L1):
    best=None
    for i in range(len(Q)-L1-1):
        for L in range(L0,L1+1):
            d=sum(1-np.abs((Q[i+k]*Q[i+L+k]).sum(-1)).mean() for k in(0,1))+abs(H[i]-H[i+L])*.2
            if best is None or d<best[0]:best=(d,i,L)
    d,i,L=best;q=Q[i:i+L].copy();h=H[i:i+L].copy();print('loop',best)
    for k in range(4): # ease the seam
        w=(4-k)/5*.5;o=Q[i+L+k] if i+L+k<len(Q) else Q[i+k];s=np.sign((q[k]*o).sum(-1,keepdims=True));q[k]=q[k]*(1-w)+o*s*w
    return q/np.linalg.norm(q,axis=-1,keepdims=True),h
if __name__=='__main__':
    C={}
    C['run']=loop(*clip('127_06',1,44,'run'),18,24);C['run2']=loop(*clip('127_08',1,34,'run'),18,24)
    C['vault']=clip('127_25',16,40,'air');C['vault2']=clip('127_28',15,38,'air');C['leap']=clip('49_04',38,58,'air');C['spring']=clip('90_11',1,17,'low')
    C['dive']=clip('127_24',14,60,'low');C['roll']=clip('128_11',20,56,'low');C['duck']=clip('127_31',40,96,'low');C['duck2']=clip('127_29',14,38,'low')
    C['fall']=clip('90_16',94,130,'low',0.);C['idle']=clip('139_02',10,190,'low',0.);C['wave']=clip('143_25',100,134,'low',0.)
    nm,par,W,P=bvh.load('139_02');
    o=[]
    for k,(q,h) in C.items():
        dt='i2';a=np.concatenate([np.round(q.reshape(len(q),-1)*32767),np.round(h[:,None]*10000)],1).astype(dt);o.append(f'  {k}: {{ n: {len(q)}, d: "{base64.b64encode(a.tobytes()).decode()}" }}');print(k,len(q),h.min().round(2),h.max().round(2))
    open(OUT+'/moves.js','w').write('// Motion-capture clips at 30 frames a second: each frame is one rotation per bone, then hip height.\n// Source: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), free for any use.\n'+f'const BONES = {json.dumps(BN)}, BONE_PARENT = {json.dumps(PAR)}, CLIP_HIP = {HH:.4f};\nconst CLIPS = {{\n'+',\n'.join(o)+'\n};\n')
