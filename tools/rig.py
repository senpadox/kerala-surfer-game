from mh import *
SK=json.load(open(D+'default.mhskel'));WT=json.load(open(D+'default_weights.mhw'))['weights']
B=[('hips',-1,'root'),('spA',0,'spine04'),('spB',1,'spine03'),('spC',2,'spine01'),('neck',3,'neck01'),('head',4,'head')]
for s in 'LR':
    n=len(B);B+=[('clav'+s,3,f'clavicle.{s}'),('uarm'+s,n,f'upperarm01.{s}'),('farm'+s,n+1,f'lowerarm01.{s}'),('hand'+s,n+2,f'wrist.{s}'),('uleg'+s,0,f'upperleg01.{s}'),('lleg'+s,n+4,f'lowerleg01.{s}'),('foot'+s,n+5,f'foot.{s}'),('toe'+s,n+6,f'toe1-1.{s}')]
BN=[b[0] for b in B];PAR=[b[1] for b in B];ID={n:i for i,n in enumerate(BN)}
def keep(n):
    while n:
        s=n[-1] if n[-2:] in('.L','.R') else '';b=n.split('.')[0]
        for k,t in (('pelvis','hips'),('root','hips'),('spine05','hips'),('spine04','spA'),('spine03','spB'),('spine02','spB'),('spine01','spC'),('neck','neck'),('head','head'),('clavicle','clav'),('shoulder','clav'),('upperarm','uarm'),('lowerarm','farm'),('wrist','hand'),('upperleg','uleg'),('lowerleg','lleg'),('foot','foot'),('toe','toe')):
            if b.startswith(k): return ID[t+(s if t+s in ID and t not in ID else '')]
        n=SK['bones'][n]['parent']
W0=np.zeros((len(V0),len(B)))
for n,l in WT.items():
    j=keep(n)
    if l: a=np.array(l);np.add.at(W0[:,j],a[:,0].astype(int),a[:,1])
W0/=np.maximum(W0.sum(1,keepdims=True),1e-6)
def joints(v):
    o=[]
    for n,p,m in B: o.append(v[SK['joints'][SK['bones'][m]['head']]].mean(0))
    return np.array(o)
def tail(v,m): return v[SK['joints'][SK['bones'][m]['tail']]].mean(0)
