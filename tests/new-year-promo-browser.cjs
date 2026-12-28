const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),SERVER=process.env.MB_SERVER_TEST_ROOT||path.join(ROOT,'..','magic-battle-server');
const MB=require(path.join(SERVER,'battle-core')),mock=require(path.join(SERVER,'test/mock-supabase'));
const NY=require('../js/new-year-promo');
const SCR=process.env.QA_OUTPUT_DIR||path.join(ROOT,'qa-newyear');fs.mkdirSync(SCR,{recursive:true});
const API=34981,DB=34980,WEB=34982;
const key='newyear-ui-test-123456789012345';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let backend,db,server,browser;
async function api(method,p,body){const r=await fetch('http://127.0.0.1:'+API+p,{method,headers:{'Content-Type':'application/json','x-player-key':key},body:body?JSON.stringify(body):undefined});const j=await r.json();return {status:r.status,...j};}
function seed(pid,lvl,gems){
  const s=MB.newSave();s.playerId=pid;s.cloudKey=key;s.name='Tester';s.seenIntro=true;s.heroes.viking.lvl=lvl-50;s.heroes.knight.lvl=50;s.gems=gems;s.daily={week:MB.weekInfo(new Date(NY.START+7200000)).week,claimed:Array(7).fill(true)};s._ts=Date.now();return s;
}
async function account(pid,lvl,gems){
  const s=seed(pid,lvl,gems);
  assert.equal((await api('POST','/players/upsert',{id:pid,name:'Tester',power:100})).status,200);
  const c={...s};delete c.cloudKey;
  const r=await api('PUT','/saves/'+pid,{data:c,score:1});assert.equal(r.status,200,JSON.stringify(r));
  return s;
}
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
(async()=>{
  db=await mock.start(DB,'test');
  backend=spawn(process.execPath,['-r','./test/new-year-test-clock.js','server.js'],{cwd:SERVER,env:{...process.env,PORT:API,SUPABASE_URL:'http://127.0.0.1:'+DB,SUPABASE_KEY:'test',RATE_GET:100000,RATE_POST:100000},stdio:'ignore'});
  for(let i=0;i<100;i++){try{if((await api('GET','/health')).ready)break;}catch{}await sleep(50);}
  server=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1'),p=path.join(ROOT,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname));
    if(!p.startsWith(ROOT+'/')||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end();return;}
    res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');
    if(p.endsWith('index.html'))res.end(fs.readFileSync(p,'utf8').replaceAll('https://magic-battle-server.onrender.com','http://127.0.0.1:'+API).replaceAll('wss://magic-battle-server.onrender.com/ws','ws://127.0.0.1:'+API+'/ws'));
    else res.end(fs.readFileSync(p));
  });
  await new Promise(r=>server.listen(WEB,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  async function pageFor(s,viewport){
    const c=await browser.newContext({viewport});
    await c.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname==='127.0.0.1')return route.continue();return route.abort();});
    await c.addInitScript(s=>{localStorage.setItem('magicbattle_save_v1',JSON.stringify(s));},s);
    await c.addInitScript(at=>{const NativeDate=Date,offset=at-NativeDate.now();window.Date=new Proxy(NativeDate,{construct:(target,args)=>new target(...(args.length?args:[NativeDate.now()+offset])),apply:()=>new NativeDate(NativeDate.now()+offset).toString(),get:(target,prop)=>prop==='now'?()=>NativeDate.now()+offset:Reflect.get(target,prop)});},NY.START+7200000);
    const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
    await p.goto('http://127.0.0.1:'+WEB);await p.locator('.newyear-menu-btn').waitFor({timeout:30000});
    assert((await p.locator('.newyear-timer').textContent()).match(/\d{2}:\d{2}:\d{2}/));
    // Cloud initialization is asynchronous.
    await p.waitForFunction(()=>window.MB.net.cloud.status().state==='ok',{},{timeout:20000});
    if(await p.locator('#modal.on').count()){await p.locator('#modal [data-act="close"]').first().click().catch(()=>{});await sleep(400);}
    return {p,c};
  }
  const low=await account('player_ny_low',99,1800);
  let {p,c}=await pageFor(low,{width:1280,height:720});
  let icon=await p.locator('.newyear-menu-btn').boundingBox(),daily=await p.locator('.dailychest').boundingBox();
  assert(icon.x+icon.width<daily.x+1);console.log('icon',icon,'daily',daily);
  await p.locator('.newyear-menu-btn').click();await p.locator('.newyear-window').waitFor();assert.equal(await p.locator('.newyear-chests img[src$="chest_gold.webp"]').count(),3);await sleep(300);
  assert.equal(await p.locator('[data-act="newyearlocked"]').getAttribute('aria-disabled'),'true');
  await p.locator('[data-act="newyearlocked"]').click({force:true});await p.locator('.toast').filter({hasText:'Достигните 100 уровня'}).waitFor();
  await p.screenshot({path:path.join(SCR,'qa-low.png')});
  assert.equal((await api('GET','/saves/'+low.playerId)).data._newYear2027,undefined);await c.close();

  const high=await account('player_ny_high',100,1800);
  ({p,c}=await pageFor(high,{width:1280,height:720}));await p.screenshot({path:path.join(SCR,'qa-menu.png')});
  await p.locator('.newyear-menu-btn').click();await p.locator('.newyear-window').waitFor();await sleep(300);
  assert((await p.locator('.newyear-window').boundingBox()).height<680);
  await p.screenshot({path:path.join(SCR,'qa-free.png')});
  await p.locator('[data-act="newyearclaim"]').click();await p.locator('.newyear-result').waitFor({timeout:20000});
  assert.equal(await p.locator('.newyear-item').count(),3);await sleep(500);
  await p.screenshot({path:path.join(SCR,'qa-reward.png')});
  let r=await api('GET','/saves/'+high.playerId);assert.equal(r.data.gems,1800);assert.equal(r.data._newYear2027,1);
  await p.locator('.newyear-result [data-act="newyear"]').click();await sleep(350);
  await p.screenshot({path:path.join(SCR,'qa-paid.png')});
  for(let i=1;i<=3;i++){
    await p.locator('[data-act="newyearclaim"]').click();await p.locator('.newyear-confirm').waitFor();await sleep(300);
    await p.locator('[data-act="newyearbuy"]').click();await p.locator('.newyear-result').waitFor({timeout:20000});await sleep(350);
    await p.locator('.newyear-result [data-act="newyear"]').click();await sleep(350);
  }
  assert((await p.locator('.newyear-window').textContent()).includes('Все наборы получены'));
  r=await api('GET','/saves/'+high.playerId);assert.equal(r.data.gems,0);assert.equal(r.data._newYear2027,4);assert.equal(r.data.bag.length,high.bag.length+12);
  await c.close();
  // Fresh device with stale local progress gets authoritative counter and inventory.
  ({p,c}=await pageFor(high,{width:844,height:390}));await p.waitForFunction(()=>JSON.parse(localStorage.getItem('magicbattle_save_v1'))._newYear2027===4,{},{timeout:20000});if(await p.locator('#modal.on').count()){await p.locator('#modal [data-act="close"]').first().click().catch(()=>{});await sleep(350);}
  await p.locator('.newyear-menu-btn').click();await p.locator('.newyear-window').waitFor();await sleep(300);
  assert((await p.locator('.newyear-window').textContent()).includes('Все наборы получены'));
  const box=await p.locator('.newyear-window').boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=844.01&&box.y+box.height<=390.01);
  await p.screenshot({path:path.join(SCR,'qa-mobile.png')});await c.close();
  console.log('PASS actual browser UI and real server endpoints: icon position, blocked level 99 toast, 4 claims, 12 actual items, paid confirmation, second device/mobile bounds');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();backend?.kill('SIGTERM');db?.srv.close();});
