require('./lib')(400,780,async(p,S)=>{await require('./pre')(p);await p.waitForTimeout(300);await p.click('#go');
const shot=async(n,f)=>{await p.evaluate(f);await p.evaluate(()=>draw());await p.screenshot({path:S+n+'.png'})};
await shot('p1',()=>{ottam.s.objs.forEach(o=>o.hit=1);ottam.grab('board');document.getElementById('ride').click();for(let i=0;i<50;i++){ottam.s.pl.inv=3;sim(1)}ottam.s.pl.inv=0});
await shot('p2',()=>{const o=ottam;o.s.pow.board=0;o.grab('kuda');sim(130)});
await shot('p3',()=>{const o=ottam;o.s.pow.kuda=0;for(let k=0;k<80;k++){o.reset(1);const r=o.s.objs.find(q=>q.kind==='ramp');if(r){while(o.s.pl.lane!==r.lane)o.move(Math.sign(r.lane-o.s.pl.lane));let g=0;while(o.s.dist<r.d+12&&g++<900){o.s.pl.inv=o.s.dist<r.d-6?9:0;sim(1,1/60)}break}}window.y=o.s.pl.y});
console.log('roof y',await p.evaluate(()=>[y,ottam.s.mode]))})
