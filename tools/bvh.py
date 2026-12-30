import numpy as np,os
B=os.environ.get('OTTAM_SRC','sources')+'/cmu/b/'
def rx(a,ax):
    c,s=np.cos(a),np.sin(a);o=np.zeros(a.shape+(3,3));i,j=[(1,2),(2,0),(0,1)][ax];o[...,ax,ax]=1;o[...,i,i]=c;o[...,j,j]=c;o[...,i,j]=-s;o[...,j,i]=s;return o
def load(n,step=4):
    L=open(B+n+'.bvh').read().split('\n');names=[];par=[];off=[];ch=[];st=[];i=0;end=False
    while 'MOTION' not in L[i]:
        w=L[i].split()
        if w and w[0] in('ROOT','JOINT'):names.append(w[1]);par.append(st[-1] if st else -1);cur=len(names)-1
        elif w and w[0]=='End':names.append(names[-1]+'_end');par.append(st[-1]);cur=len(names)-1;ch.append([])
        elif w and w[0]=='{':st.append(cur)
        elif w and w[0]=='}':st.pop()
        elif w and w[0]=='OFFSET':off.append([float(x) for x in w[1:4]])
        elif w and w[0]=='CHANNELS':ch.append(w[2:])
        i+=1
    M=np.array([[float(x) for x in l.split()] for l in L[i+3:] if l.strip()]);M=np.concatenate([M[:1],M[1::step]])
    n=len(names);W=np.zeros((len(M),n,3,3));P=np.zeros((len(M),n,3));k=0;off=np.array(off)
    for j in range(n):
        R=np.broadcast_to(np.eye(3),(len(M),3,3)).copy();t=np.broadcast_to(off[j],(len(M),3)).copy()
        for c in ch[j]:
            v=M[:,k];k+=1;a='XYZ'.index(c[0])
            if 'pos' in c:t[:,a]=v+(off[j][a] if par[j]>=0 else 0)
            else:R=R@rx(np.radians(v),a)
        if par[j]<0:W[:,j]=R;P[:,j]=t
        else:p=par[j];W[:,j]=W[:,p]@R;P[:,j]=P[:,p]+np.einsum('fij,fj->fi',W[:,p],t)
    return names,par,W,P
def heading(P,a,b):
    d=P[b,0]-P[a,0];return np.arctan2(d[0],d[2])
def yawm(a): return rx(np.array(a),1)
