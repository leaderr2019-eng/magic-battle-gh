const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
fs.mkdirSync('views',{recursive:true});
try{
const p=await browser.newPage({viewport:{width:1760,height:990}});
p.on('pageerror',e=>console.log(e.stack));
await p.route('**/*',r=>{
 if(!r.request().url().startsWith('http://127.0.0.1:8111/'))return r.abort();
 if(!r.request().url().includes('/js/ui.js'))return r.continue();
 const f=fs.readFileSync('js/ui.js','utf8').replace('    const pkb = window.PKBAUTH;\n    if (pkb && pkb.expected)',`
    save=MB.newSave();save.seenIntro=true;save.name='Герой';save.playerId='fixture';save.bosses[4]=true;
    await ART.load(()=>{},{unlocked:save.unlocked,topChapter:1});
    MB.net.config.apiUrl='';window.MB_NET_CONFIG.apiUrl='';MB.net.attachContext=()=>{};
    const c=save.clan=MB.mkClan(save,'Клан Сопрано',true,7,{icon:'fist_crimson'});
    Object.assign(c,{exp:300,myContrib:365,myBossDmg:348033,bossHp:4574211});
    c.members=Array.from({length:6},(_,i)=>({id:'member_'+i,name:'Страж '+(i+1),role:i?'member':'officer',power:9200-i*1123,bossDmg:i?0:44403}));
    showClanHall(); window.redraw=fit;return;
    const pkb = window.PKBAUTH;
    if (pkb && pkb.expected)`);
 return r.fulfill({contentType:'application/javascript',body:f})
});
await p.goto('http://127.0.0.1:8111/');await p.waitForSelector('.clanL',{timeout:14000});
const css=fs.readFileSync('clan-clarity.css','utf8');
for(const [width,height] of [[1760,990],[1280,720],[1920,1080],[844,390]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(500);
 for(const variant of ['before','zoom','after']){
 await p.evaluate(({variant,css})=>{
  document.querySelector('#pilot')?.remove();
  document.documentElement.classList.toggle('vkplay-ui-safe',variant!=='before');
  window.redraw(); document.documentElement.classList.remove('vkplay-ui-safe');
  if(variant==='after'){let el=document.createElement('style');el.id='pilot';el.textContent=css;document.head.appendChild(el)}
 },{variant,css});
 await p.waitForTimeout(280);
 console.log('MEASURE',width,variant,await p.evaluate(()=>{
 const a=s=>document.querySelector(s),b=a('.clanL'),buttons=[...b.querySelectorAll('.clan-recruit-btns button')];
 return JSON.stringify([a('#stage').style.zoom,b.scrollWidth-b.clientWidth,buttons.map(x=>Math.round(x.getBoundingClientRect().top)),a('.clanmembers').clientHeight,a('.clan-emb-img').naturalWidth])}));
 if(width===1760){
 const box=await p.locator('.clanL').boundingBox();
 const img=await p.screenshot({clip:box,path:'views/'+variant+'.png'});
 if(variant!=='zoom'){
 const str=img.toString('base64');for(let i=0;i<str.length;i+=3200)console.log('CLANPNG'+variant+':'+str.slice(i,i+3200)+':ENDPNG');
 }
 }
 }
}
await p.click('[data-act=clantab][data-t=builds]');await p.waitForSelector('[data-act=clantab][data-t=builds].gold',{timeout:4000});
console.log('TABS OK');
}finally{await browser.close()}
})()
