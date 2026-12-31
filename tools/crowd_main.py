from crowd import *;import beasts
rx=lambda a:bvh.rx(np.array(a),0);rz=lambda a:bvh.rx(np.array(a),2)
build();ids=list(KEEP);AT=Image.new('RGB',(1024,1024))
for i,k in enumerate(ids):AT.paste(Image.open(io.BytesIO(base64.b64decode(KEEP[k]['map'].split(',')[1]))).resize((512,256),Image.LANCZOS),(i%2*512,i//2*256))
sit={'ulegL':lambda q:rz(.75)@rx(-1.25),'ulegR':lambda q:rz(-.75)@rx(-1.25),'llegL':lambda q:rx(1.15),'llegR':lambda q:rx(1.15)};bend={'spA':lambda q:rx(.28)@q,'spB':lambda q:rx(.22)@q,'head':lambda q:rx(.25)@q,'uarmL':lambda q:rx(-.9)@q,'uarmR':lambda q:rx(-.7)@q,'farmL':lambda q:rx(-.7)@q,'farmR':lambda q:rx(-.9)@q}
F_={}
chair={'ulegL':lambda q:rz(.10)@rx(-1.45),'ulegR':lambda q:rz(-.10)@rx(-1.45),'llegL':lambda q:rx(1.42),'llegR':lambda q:rx(1.42)};steer={'uarmL':lambda q:rx(-.62)@q,'uarmR':lambda q:rx(-.62)@q,'farmL':lambda q:rx(-.85)@q,'farmR':lambda q:rx(-.85)@q}
for name,who,clip,fr,ex,n in(('man','m1','idle',20,{},2600),('manUp','m1','wave',12,{},2400),('lady','w1','idle',90,{},2800),('ladyUp','w2','wave',20,{},2600),('lady2','w2','idle',140,{},2800),('fisher','m2','idle',60,{'uarmR':lambda q:rx(-.9)@q,'farmR':lambda q:rx(-.6)@q},2400),('drummer','m3','idle',40,{'uarmL':lambda q:rx(-.5)@q,'uarmR':lambda q:rx(-.8)@q,'farmL':lambda q:rx(-1.2)@q,'farmR':lambda q:rx(-1.0)@q},2400),('devotee','m3','wave',28,{},2300),('mahout','m3','idle',10,sit,2000),('picker','w3','idle',30,bend,3600),('picker2','w3','idle',120,{**bend,'spC':lambda q:rx(.15)@q},3600),('seatBusMan','m1','idle',20,chair,900),('seatBusLady','w1','idle',90,chair,1000),('seatBusLady2','w2','idle',140,chair,1000),('seatBusDriver','d1','idle',40,{**chair,**steer},1100),('seatDriver','d1','idle',60,{**chair,**steer},1900),('seatLady','w2','idle',30,chair,2000)):
    v,u,t=posed(KEEP[who],clip,fr,ex);
    if name[:4]=='seat': # seated people are placed by the hips; bus riders are only seen from the waist up
        v=v-[0,CL[clip][fr][-1]/10000*KEEP[who]['joints'][0][1]/HIP,0]
        if name[4:7]=='Bus':t=t[v[t][:,:,1].max(1)>-.06];q,inv=np.unique(t,return_inverse=True);v,u,t=v[q],u[q],inv.reshape(-1,3)
    V,U,T,Nn=slim(v,u,t,n);i=ids.index(who);U=np.c_[(U[:,0]+i%2)/2,(U[:,1]+i//2)/4];F_[name]=(V,U,T,Nn);print(name,len(V),len(T))
e=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode();b=io.BytesIO();AT.save(b,'WEBP',quality=84,method=5)
o='// Roadside people and animals, sculpted offline and slimmed down so whole crowds stay light.\nconst FIGURES = {\n  map: "data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()+'",\n  people: {\n'
for k,(V,U,T,N_) in F_.items():o+=f'    {k}: {{ pos: "{e(np.round(V*10000),"i2")}", nrm: "{e(np.round(np.clip(N_,-1,1)*127),"i1")}", uv: "{e(np.round(np.clip(U,0,1)*65535),"u2")}", idx: "{e(T,"u2")}" }},\n'
o+='  },\n  beasts: {\n'
for k in('elephant','cow'):
    V,T,N_=getattr(beasts,k)();print(k,len(V),len(T),V.min(0).round(2),V.max(0).round(2));o+=f'    {k}: {{ pos: "{e(np.round(V*8000),"i2")}", nrm: "{e(np.round(np.clip(N_,-1,1)*127),"i1")}", idx: "{e(T,"u2")}" }},\n'
o+='  },\n};\n';open(OUT+'/figures.js','w').write(o);print(len(o)//1024,'KB')
