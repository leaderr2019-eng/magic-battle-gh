'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SERVER=process.env.MB_SERVER_TEST_ROOT||path.join(ROOT,'..','magic-battle-server');
const MB=require(path.join(SERVER,'battle-core')),mock=require(path.join(SERVER,'test/mock-supabase')),NY=require(path.join(SERVER,'new-year-announcement'));
const OUT=process.env.QA_OUTPUT_DIR||'/tmp/ny-announcement-qa';fs.mkdirSync(OUT,{recursive:true});
const API=34986,DB=34985,WEB=34987,key='announcement-key-123456789012345';
const base='http://127.0.0.1:'+API,route='/announcements/new-year-2027';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let db,backend,web,browser;
async function call(method,p,body,k=key){const res=await fetch(base+p,{method,headers:{'Content-Type':'application/json','x-player-key':k},body:body?JSON.stringify(body):undefined});return {status:res.status,...await res.json()};}
const status=id=>call('GET',route+'/status?playerId='+id);
async function seed(id){const s=MB.newSave();Object.assign(s,{playerId:id,cloudKey:key,name:'Banner QA',seenIntro:true,_ts:Date.now(),gems:543,daily:{week:MB.weekInfo(new Date()).week,claimed:Array(7).fill(true)}});s.heroes.viking.lvl=25;s.heroes.knight.lvl=25;
  assert.equal((await call('POST','/players/upsert',{id,name:s.name})).status,200);
  const c={...s};delete c.cloudKey;const result=await call('PUT','/saves/'+id,{data:c,score:1});assert.equal(result.status,200,JSON.stringify(result));return s;}
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg'};
(async()=>{
  db=await mock.start(DB,'test');
  backend=spawn(process.execPath,['-r','./test/announcement-test-clock.js','server.js'],{cwd:SERVER,env:{...process.env,PORT:API,SUPABASE_URL:'http://127.0.0.1:'+DB,SUPABASE_KEY:'test',RATE_GET:100000,RATE_POST:100000,ANNOUNCEMENT_TEST_AT:String(NY.START+60000),MB_ACTIVE_SESSION_MODE:'off'},stdio:'ignore'});
  for(let i=0;i<100;i++){try{if((await call('GET','/health')).ready)break;}catch{}await sleep(50);}
  const a=await seed('player_announcement_a'),b=await seed('player_announcement_b'),c=await seed('player_announcement_c');
  const original=await call('GET','/saves/'+a.playerId);assert.equal((await status(a.playerId)).dismissed,false);
  assert.equal((await call('POST',route+'/dismiss',{playerId:a.playerId},'wrong-key-000000000000')).status,403);
  assert.equal((await status(a.playerId)).dismissed,false);assert.deepEqual((await call('GET','/saves/'+a.playerId)).data,original.data);
  web=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1'),p=path.join(ROOT,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname));if(!p.startsWith(ROOT+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end();return;}res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');if(p.endsWith('index.html'))res.end(fs.readFileSync(p,'utf8').replaceAll('https://magic-battle-server.onrender.com',base).replaceAll('wss://magic-battle-server.onrender.com/ws','ws://127.0.0.1:'+API+'/ws'));else res.end(fs.readFileSync(p));});
  await new Promise(r=>web.listen(WEB,'127.0.0.1',r));
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  async function open(s,viewport,live=false){const context=await browser.newContext({viewport,hasTouch:viewport.width<1000});await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();return r.abort();});
    if(live)await context.route('**/announcements/new-year-2027/status?*',async r=>{const response=await r.fetch(),data=await response.json();await r.fulfill({response,json:{...data,serverTime:NY.SALE_START+60000}});});
    await context.addInitScript(s=>{if(!localStorage.getItem('magicbattle_save_v1'))localStorage.setItem('magicbattle_save_v1',JSON.stringify(s));},s);
    const p=await context.newPage();p.on('pageerror',e=>console.warn('PAGE ERROR',e.message));p.on('response',async r=>{if(r.url().includes('/announcements/'))console.log('announcement response',r.status(),await r.text().catch(()=>''));});await p.goto('http://127.0.0.1:'+WEB);await p.locator('.hubmenu').waitFor({timeout:40000});await sleep(1800);for(let i=0;i<3;i++){const existing=p.locator('#modal.on [data-act=close]').first();if(!await existing.count())break;await existing.click();await sleep(500);}return {p,context};}
  async function waitClosed(id){for(let i=0;i<50;i++){if((await status(id)).dismissed)return;await sleep(100);}throw Error('dismissal not persisted');}
  let {p,context}=await open(a,{width:1280,height:720});try{await p.locator('.ny-announcement').waitFor({timeout:20000});}catch(e){console.log('DEBUG',await p.evaluate(()=>({modal:document.querySelector('#modal').innerText,modalClass:document.querySelector('#modal').className,tutorial:document.querySelector('#tutorial-overlay')?.className,save:(()=>{const s=JSON.parse(localStorage.getItem('magicbattle_save_v1'));return {id:s?.playerId,name:s?.name,seenIntro:s?.seenIntro,hasKey:!!s?.cloudKey}})(),net:MB.net.cloud.status(),module:!!window.MBNewYearAnnouncement,stage:document.querySelector('#stage')?.dataset.guide,hidden:document.hidden})));await p.screenshot({path:path.join(OUT,'debug.png')});throw e;}await p.screenshot({path:path.join(OUT,'desktop.png')});
  await p.locator('.ny-announcement-ok').click();await p.locator('.ny-announcement').waitFor({state:'detached'});await waitClosed(a.playerId);
  await p.reload();await p.locator('.hubmenu').waitFor({timeout:35000});await sleep(3500);assert.equal(await p.locator('.ny-announcement').count(),0);await context.close();
  ({p,context}=await open(a,{width:844,height:390}));await sleep(3500);assert.equal(await p.locator('.ny-announcement').count(),0);await context.close();
  ({p,context}=await open(b,{width:844,height:390}));await p.locator('.ny-announcement').waitFor({timeout:25000});await p.screenshot({path:path.join(OUT,'mobile.png')});const box=await p.locator('.ny-announcement-x').boundingBox();assert(box.x>0&&box.y>0&&box.x+box.width<=844.01&&box.y+box.height<=390.01);
  await p.locator('.ny-announcement-x').tap();await p.locator('.ny-announcement').waitFor({state:'detached'});await waitClosed(b.playerId);await context.close();
  ({p,context}=await open(c,{width:1280,height:720},true));await p.locator('.ny-announcement-live').waitFor({timeout:25000});await p.screenshot({path:path.join(OUT,'live.png')});await p.keyboard.press('Escape');await waitClosed(c.playerId);await context.close();
  // Repeated dismiss is immutable and touches nothing in the current game save.
  const pre=await call('GET','/saves/'+a.playerId);await Promise.all([call('POST',route+'/dismiss',{playerId:a.playerId}),call('POST',route+'/dismiss',{playerId:a.playerId})]);const post=await call('GET','/saves/'+a.playerId);assert.deepEqual(post,pre);assert.equal(post.data.gems,543);
  assert.equal(Object.keys(db.tables[NY.TABLE]).length,3);console.log('PASS isolated full game browser + actual API: OK/X/Escape, reload, second clean browser, other profile, mobile, sale text, duplicate dismiss, unchanged save');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();web?.close();backend?.kill('SIGTERM');db?.srv.close();});
