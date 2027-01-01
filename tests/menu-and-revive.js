require('./lib')(400,780,async(p,S)=>{await require('./pre')(p);await p.waitForTimeout(300);await p.click('#go');const st=()=>p.evaluate(()=>JSON.stringify([ottam.s.mode,ottam.s.save.coins,ottam.s.coins,ottam.s.save.who]));
await p.evaluate(()=>{const o=ottam;sim(20);o.s.save.coins=200;o.crash({kind:'bus'});sim(60,1/30);draw()});await p.screenshot({path:S+'p4.png'});console.log('over',await st());
await p.click('#pay');console.log('paid',await st());await p.keyboard.press('p');console.log('pause',await st());await p.click('#resume');console.log(await st());await p.keyboard.press('p');await p.click('#quit');console.log('menu',await st());
await p.evaluate(()=>{ottam.s.save.coins=20100});for(let i=0;i<7;i++)await p.click('#nextc');console.log(await p.textContent('#go'));await p.waitForTimeout(300);await p.click('#go');console.log(await p.textContent('#go'),await st());
await p.evaluate(()=>{sim(90,1/30);draw()});await p.screenshot({path:S+'p5.png'})})
