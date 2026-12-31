// The chase: seen at the start, gone soon after, back when you trip, caught if you trip again: node chase.js
require('./lib')(400,700,async(p,S)=>{await require('./pre2')(p,1);const shot=n=>p.screenshot({path:S+'chase'+n+'.png'}),clear=()=>p.evaluate(()=>{ottam.s.objs.forEach(k=>{k.d=-999})});
const run=n=>p.evaluate(n=>{for(let i=0;i<n;i++){ottam.s.objs.forEach(k=>{if(!k.keep)k.d=-999});for(const k in ottam.s.pow)ottam.s.pow[k]=0;sim(1,1/60)}draw();return JSON.stringify({t:+(n/60).toFixed(1),gap:+ottam.gap.toFixed(2),seen:ottam.vasu.visible,near:+ottam.s.pl.near.toFixed(1),powers:JSON.stringify(ottam.s.pow)+ottam.s.board,mode:ottam.s.mode})},n);
await p.evaluate(()=>ottam.reset(4));console.log('start ',await run(40));await shot(0);console.log('+2 s  ',await run(120));console.log('+8 s  ',await run(480));await shot(1);
const trip=()=>p.evaluate(()=>{const o=ottam;const m=new THREE.Group();o.s.objs.push({m,d:o.s.dist+3,lane:o.s.pl.lane,kind:'crates',len:1,h:1,v:0,keep:1});});
await trip();console.log('trip  ',await run(20));console.log('+0.6 s',await run(36));await shot(2);console.log('+9 s  ',await run(540));await shot(3);
await trip();await run(60);await trip();console.log('twice ',await run(40));await shot(4)})
