'use strict';
// Real candidate index + asset boot, synthetic legacy save, network intercepted.
// This test must never write to Render, Supabase or store APIs.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),MB=require('../js/core');
const root=path.resolve(__dirname,'..'),origin='http://release-fixture.test';
const old=MB.newSave();delete old.heroes.celestia;
Object.assign(old,{name:'QA release 187',seenIntro:true,progress:{1:10},bosses:{1:true},gems:1700,sparks:8800,ore:254,paidOrders:['existing-purchase'],energyElixir:true,_guideV2:false});
old.unlocked.push('gnome','archer');old.heroes.archer.lvl=25;
MB.eventState(old,Date.now()).announcementSeen=true;
old.daily={week:MB.weekInfo(new Date()).week,claimed:Array(7).fill(true)};
(async()=>{const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:2});
 const errors=[],actions=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.routeWebSocket('**/*',ws=>ws.close());
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.origin===origin){
   const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
   if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
   return r.fulfill({path:f});
  }
  if(u.hostname==='magic-battle-server.onrender.com'){
   actions.push([r.request().method(),u.pathname]);
   if(u.pathname==='/abyss/availability')return r.fulfill({json:{serverTime:Date.UTC(2026,11,27,18),opensAt:Date.UTC(2026,11,31,21),launchLocked:true,engineReady:true,available:false},headers:{'access-control-allow-origin':'*'}});
   return r.fulfill({status:503,json:{error:'fixture_offline'},headers:{'access-control-allow-origin':'*'}});
  }
  return r.abort();
 });
 await page.addInitScript(saved=>{if(!localStorage.getItem('magicbattle_save_v1'))localStorage.setItem('magicbattle_save_v1',JSON.stringify(saved));},old);
 await page.goto(origin+'/',{waitUntil:'load'});
 await page.locator('.hubmenu').waitFor({timeout:60000});
 assert.equal(await page.locator('.pnick').textContent(),old.name);
 await page.locator('.abyss-portal.launch-locked').waitFor();
 // High DPI must change only the backing store, never crop the 1280x720 game stage.
 await page.waitForFunction(()=>document.querySelector('#cv').width>1280);
 const geometry=await page.evaluate(()=>{const c=document.querySelector('#cv'),s=document.querySelector('#stage'),a=c.getBoundingClientRect(),b=s.getBoundingClientRect();return {cw:a.width,ch:a.height,sw:b.width,sh:b.height,dx:a.left-b.left,dy:a.top-b.top,ratio:c.width/c.height};});
 for(const d of [geometry.cw-geometry.sw,geometry.ch-geometry.sh,geometry.dx,geometry.dy])assert(Math.abs(d)<1,JSON.stringify(geometry));
 assert(Math.abs(geometry.ratio-1280/720)<.002);
 if(await page.locator('#modal.on').count()){
  const heading=await page.locator('#modal h2').textContent();
  assert(/Награда за вход|Ледяной штурм начался/.test(heading),'Unexpected startup modal: '+heading);
  await page.locator('#modal [data-act=close]').first().click();
  await page.waitForTimeout(300);
 }
 await page.locator('#modal.on').waitFor({state:'hidden'});
 await page.locator('.abyss-portal').click();
 assert.equal(await page.locator('.abyss-page').count(),0);
 assert(!actions.some(([m,p])=>m==='POST'&&p==='/abyss/action'));
 await page.waitForTimeout(300);
 await page.locator('[data-act="shop"]').click();
 await page.locator('.shop').waitFor();
 await page.waitForTimeout(300);
 await page.reload({waitUntil:'load'});
 await page.locator('.hubmenu').waitFor({timeout:60000});
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('magicbattle_save_v1')));
 for(const k of ['name','gems','sparks','ore','progress','bosses','unlocked','paidOrders','energyElixir'])assert.deepEqual(after[k],old[k],k);
 assert.equal(after.heroes.archer.lvl,25);assert(after.heroes.celestia);assert(!after.unlocked.includes('celestia'));
 assert.deepEqual(errors,[]);
 console.log('PASS candidate browser boot, legacy profile, reload, shop, locked portal and no Abyss actions before launch');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
