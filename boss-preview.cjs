const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',ignoreDefaultArgs:['--hide-scrollbars'],args:['--no-sandbox']});
fs.mkdirSync('views',{recursive:true});
try{
const p=await browser.newPage({viewport:{width:2112,height:1188}});
p.on('pageerror',e=>console.log(e.stack));
await p.route('**/*',r=>{
 if(!r.request().url().startsWith('http://127.0.0.1:8111/'))return r.abort();
 if(!r.request().url().includes('/js/ui.js'))return r.continue();
 const f=fs.readFileSync('js/ui.js','utf8').replace('    const pkb = window.PKBAUTH;\n    if (pkb && pkb.expected)',`
    save=MB.newSave();save.seenIntro=true;save.name='Герой';save.playerId='fixture';save.bosses[4]=true;
    await ART.load(()=>{},{unlocked:save.unlocked,topChapter:1});
    MB.net.config.apiUrl='';window.MB_NET_CONFIG.apiUrl='';MB.net.attachContext=()=>{};
    const c=save.clan=MB.mkClan(save,'Клан Сопрано',true,7,{icon:'fist_crimson'});
    Object.assign(c,{exp:300,myContrib:365,myBossDmg:348033,bossHp:4334231});
    c.members=Array.from({length:6},(_,i)=>({id:'member_'+i,name:'Страж '+(i+1),role:i?'member':'officer',power:9200-i*1123,bossDmg:i===0?44403:i===1?33533:0}));
    window.keys=n=>{MB.clanKeys(save);save.ckeys.free=0;save.ckeys.paid=n;showClanHall('boss')};window.keys(3);return;
    const pkb = window.PKBAUTH;
    if (pkb && pkb.expected)`);
 return r.fulfill({contentType:'application/javascript',body:f})
});
await p.goto('http://127.0.0.1:8111/');await p.waitForSelector('.boss-key-link',{timeout:14000});
let ok=true;
for(const [width,height] of [[2112,1188],[1280,720],[1920,1080],[844,390]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(600);
 const check=await p.evaluate(()=>{
 const a=s=>document.querySelector(s),w=a('.clanR'),r=a('.clanboss-info'),k=a('.boss-key-link'),last=r.lastElementChild;
 return [w.scrollHeight-w.clientHeight,w.scrollWidth-w.clientWidth,r.children.length,k.innerText,a('.clanboss-artbox img').naturalWidth,k.querySelector('img').naturalWidth,Math.round(w.getBoundingClientRect().bottom-last.getBoundingClientRect().bottom)]});
 console.log('MEASURE',width,check.join(','));
 if(check[0]||check[1]||check[2]!==5||check[3]!=='3'||!check[4]||!check[5]||check[6]<0)ok=false;
 if(width===2112){
 const box=await p.locator('.clanR').boundingBox();
 const img=await p.screenshot({clip:{x:box.x-10,y:box.y-10,width:box.width+20,height:box.height+25},path:'views/boss.png'});
 const str=img.toString('base64');for(let i=0;i<str.length;i+=3200)console.log('BOSSPNG:'+str.slice(i,i+3200)+':ENDPNG');
 }
}
for(const n of [3,0]){
 await p.evaluate(n=>window.keys(n),n);await p.waitForTimeout(400);
 if(await p.locator('.boss-key-link span').innerText()!==String(n))throw Error('wrong count');
 await p.click('.boss-key-link',{timeout:3000});await p.waitForSelector('.boss-key-product',{timeout:3500});
 console.log('SHOP OK',n,await p.locator('.boss-key-product b').innerText());
}
if(!ok)throw Error('layout');
}finally{await browser.close()}
})()
