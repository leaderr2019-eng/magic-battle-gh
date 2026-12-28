const {chromium}=require('playwright'),fs=require('fs');
(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
try{let p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log(e.stack));
await p.route('**/*',r=>{if(!r.request().url().startsWith('http://127.0.0.1:8111/'))return r.abort();
if(r.request().url().includes('/js/ui.js'))return r.fulfill({contentType:'application/javascript',body:fs.readFileSync('js/ui.js','utf8').replace('    const pkb = window.PKBAUTH;\n    if (pkb && pkb.expected)',`    save=MB.newSave();await ART.load(()=>{},{unlocked:save.unlocked,topChapter:1});save.name='ALGames';save.playerId='fixture';save.avatar='viking';save.seenIntro=true;scene.mode='hub';let f={ok:true,active:'lich',lich:true,abyss:true,notify:false};MB.net.api=async(m,path,q)=>({...f,active:q.select||f.active});frameState={...f,id:'fixture'};showProfile();return;
    const pkb = window.PKBAUTH;
    if (pkb && pkb.expected)`)});
return r.continue()});
await p.goto('http://127.0.0.1:8111/');p.setDefaultTimeout(15000);await p.waitForSelector('.frame-picker');console.log(await p.locator('.frame-picker').innerText());await p.locator('#modal .panel').screenshot({path:'/tmp/profile.png'});
for(let key of ['abyss','normal','lich']){await p.waitForTimeout(320);await p.click('.frame-option[data-k='+key+']');await p.waitForSelector('.chosen[data-k='+key+']');console.log(key,'ok')}
}finally{await b.close()}})()
