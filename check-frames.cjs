const {chromium}=require('playwright'),fs=require('fs');
(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{let p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log(e.stack));
await p.route('**/*',r=>{if(!r.request().url().startsWith('http://127.0.0.1:8111/'))return r.abort();
if(r.request().url().includes('/js/ui.js'))return r.fulfill({contentType:'application/javascript',body:fs.readFileSync('js/ui.js','utf8').replace('    const pkb = window.PKBAUTH;\n    if (pkb && pkb.expected)',`    save=MB.newSave();save.unlocked=MB.HERO_ORDER.slice();await ART.load(()=>{},{unlocked:save.unlocked,topChapter:1});save.name='ALGames';save.playerId='fixture';save.avatar='viking';save.seenIntro=true;scene.mode='hub';let f={ok:true,active:'lich',lich:true,abyss:true,notify:false};MB.net.api=async(m,path,q)=>({...f,active:q.select||f.active});frameState={...f,id:'fixture'};window.demo=(n,awards)=>{save.unlocked=MB.HERO_ORDER.slice(0,n);frameState=awards?{...f,id:'fixture'}:{id:'fixture',active:'normal'};showProfile()};showProfile();return;
    const pkb = window.PKBAUTH;
    if (pkb && pkb.expected)`)});
return r.continue()});
await p.goto('http://127.0.0.1:8111/');p.setDefaultTimeout(15000);await p.waitForSelector('.frame-picker');
for(const [width,height] of [[1218,698],[844,390],[1920,1080]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(500);
 for(const [n,earned] of [[2,false],[8,false],[10,true]]){
 const check=await p.evaluate(([n,earned])=>{
 window.demo(n,earned);
 const w=document.querySelector('.player-profile'),x=w.querySelector('.x'),rect=x.getBoundingClientRect(),body=w.lastElementChild;
 const c=[.15,.5,.85].every(t=>document.elementFromPoint(rect.left+rect.width*t,rect.top+rect.height/2)===x&&document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height*t)===x);
 return [c,!!w.querySelector('.frame-picker')===earned,getComputedStyle(w).overflow==='visible',body.scrollWidth<=body.clientWidth,w.getBoundingClientRect().bottom<=innerHeight,body.clientHeight,body.scrollHeight];
 },[n,earned]);console.log(width,n,check.join(','));
 if(check.includes(false)||check[5]<100||(!earned&&check[6]>check[5]))throw Error('profile layout');
 await p.waitForTimeout(300);await p.click('.player-profile .x');await p.waitForSelector('.player-profile',{state:'detached'});
 }
}
await p.evaluate(()=>window.demo(10,true));
for(let key of ['abyss','normal','lich']){await p.waitForTimeout(320);await p.click('.frame-option[data-k='+key+']');await p.waitForSelector('.chosen[data-k='+key+']');console.log(key,'ok')}
}finally{await b.close()}})()
