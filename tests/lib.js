// Opens the game in a headless browser. Set THREE_JS to a local three.min.js to run offline. Pictures go to tests/out.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');const S=path.join(__dirname,'out')+'/';fs.mkdirSync(S,{recursive:true});
module.exports=async(w,h,fn)=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:w,height:h}});const seen=new Set();const log=(t)=>{t=t.slice(0,900);if(!seen.has(t)&&!/deprecated|GPU stall/.test(t)){seen.add(t);console.log(t)}};
p.on('console',m=>m.type()!='log'&&log(m.type()+' '+m.text()));p.on('pageerror',e=>log('ERR '+e.stack));
if(process.env.THREE_JS)await p.route('**/three.min.js',r=>r.fulfill({path:process.env.THREE_JS,contentType:'text/javascript'}));
await p.addInitScript(N=>{if(!localStorage['ottam-v1'])localStorage['ottam-v1']=JSON.stringify({gfx:0,name:N||undefined})},process.env.BOARD_TEST?'':'Test runner');await p.route(/firebasedatabase\.app|identitytoolkit\.googleapis\.com\/|securetoken\.googleapis\.com\//,r=>/127\.0\.0\.1/.test(r.request().url())?r.continue():r.abort());await p.goto('file://'+path.join(__dirname,'..','index.html'));await p.waitForFunction(()=>document.body.dataset.mode=='menu'&&!document.getElementById('load'),null,{timeout:40000});
try{await fn(p,S)}catch(e){console.log('FAIL',e.message)}await b.close()};
