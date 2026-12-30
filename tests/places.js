const [zs,q,w,h]=[process.argv[2].split(',').map(Number),+process.argv[3],+(process.argv[4]||400),+(process.argv[5]||780)];
require('./lib')(w,h,async(p,S)=>{await require('./pre2')(p,q);
for(const z of zs){const t=Date.now();await p.evaluate(z=>{const o=ottam;o.reset(z);let k=0;for(let i=0;i<(z==0?45:75);i++){o.s.pl.inv=9;o.s.pl.near=0;sim(1,.05)}o.s.pl.inv=0;draw()},z);await p.screenshot({path:S+'g'+q+z+(w>500?'w':'')+'.png'});console.log('zone',z,'q',q,await p.evaluate(()=>[ottam.R.info.render.calls,ottam.R.info.render.triangles]),Date.now()-t+'ms')}})
