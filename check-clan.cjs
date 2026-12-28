const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',ignoreDefaultArgs:['--hide-scrollbars'],args:['--no-sandbox']});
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
    showClanHall();
    window.MB_NET_CONFIG.apiUrl='fixture';
    const list=[['Клан Сопрано',7,52929,7,'fist_crimson'],['Стражи Севера',10,48540,14,'frost_ice'],['Алые драконы',9,41980,12,'dragon_maroon'],['Белый Волк',8,37210,11,'wolf_slate'],['Легион',9,32150,15,'eagle_blue'],['Вороны',7,29840,10,'raven_slate'],['Ярость',6,22710,9,'axes_red'],['Львы Астории',5,18960,8,'lion_crimson'],['Шторм',6,14870,6,'bolt_navy'],['Орден теней',4,12130,5,'daggers_purple'],['Следопыты',4,9870,5,'bow_brown'],['Искра',3,7250,3,'flame_orange'],['AMO',12,4304,1,'crystal_purple'],['Дозор',2,2590,2,'hammer_navy'],['Siper',1,473,1,'tree_green']].map(([name,lvl,power,members,icon])=>({name,lvl,power,members,emblem:{icon}}));
    MB.net.fetch=async()=>({json:async()=>({list})});
    window.openTop=()=>ACT.clantop();
    window.longList=()=>{list.push(...Array(16).fill({...list[0],name:'Хранители Древнего Мира',power:12345678,members:30}));ACT.clantop()};
    window.redraw=fit;return;
    const pkb = window.PKBAUTH;
    if (pkb && pkb.expected)`);
 return r.fulfill({contentType:'application/javascript',body:f.replace('class="rrow" style="gap:10px"','class="rrow"').replace('class="panel win" style="position:relative;width:480px"><button class="x" data-act="close">✕</button><h2 class="out">Топ кланов','class="panel win clan-top-dialog"><button class="x" data-act="close">✕</button><h2 class="out">Топ кланов')})
});
await p.goto('http://127.0.0.1:8111/');await p.waitForSelector('.clanL',{timeout:14000});
await p.addStyleTag({path:'clan-clarity.css'});
await p.evaluate(()=>{window.openTop()});
await p.waitForSelector('.clan-top-dialog',{timeout:4000});
for(const [width,height] of [[1760,990],[1280,720],[1920,1080],[844,390]]){
 await p.setViewportSize({width,height});await p.waitForTimeout(500);
 const test=await p.evaluate(()=>{
 const w=document.querySelector('.clan-top-dialog'),rows=[...w.querySelectorAll('.rrow')];
 return [rows.length,rows.every(r=>r.scrollWidth<=r.clientWidth&&[...r.children].every(c=>Math.abs(c.getBoundingClientRect().top+c.getBoundingClientRect().height/2-r.getBoundingClientRect().top-r.getBoundingClientRect().height/2)<3)),w.getBoundingClientRect().width,rows[0].getBoundingClientRect().height]});
 console.log('MEASURE',width,JSON.stringify(test));

 for(const pos of ['top','bottom']){
 await p.locator('.ratelist').evaluate((el,pos)=>el.scrollTop=pos==='top'?0:el.scrollHeight,pos);
 await p.waitForTimeout(300);
 const visible=await p.locator('.ratelist').evaluate(el=>[el.clientHeight,el.scrollHeight,el.scrollTop,el.scrollWidth===el.clientWidth]);
 console.log('MEASURE',pos,visible.join(','));
 if(width===1760){
 const box=await p.locator('.clan-top-dialog').boundingBox();
 const img=await p.screenshot({clip:{x:box.x-36,y:box.y-36,width:box.width+72,height:box.height+72},path:'views/'+pos+'.png'});
 const str=img.toString('base64');for(let i=0;i<str.length;i+=3200)console.log('CLANPNG'+pos+':'+str.slice(i,i+3200)+':ENDPNG');
 }
 if(!test[1]||visible[0]!==400||visible[1]!==600||!visible[3]||visible[2]!== (pos==='top'?0:200))throw Error('overflow');
 }
}
await p.click('.clan-top-dialog .x');await p.waitForSelector('.clan-top-dialog',{state:'detached',timeout:3000});console.log('TABS OK');
}finally{await browser.close()}
})()
