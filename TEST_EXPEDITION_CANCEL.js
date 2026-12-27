'use strict';
// Run the production expedition UI block with a mock DOM and atomic API.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const MB=require('./js/core'),EX=require('./js/expedition');
const src=fs.readFileSync(__dirname+'/js/ui.js','utf8');
const start=src.indexOf('  /* Expeditions — server-owned timers and rewards */');
const end=src.indexOf('  function skipVkPlayTutorial()',start);
assert(start>=0&&end>start);
const s=MB.newSave();s.playerId='unit-test';s.unlocked=MB.HERO_ORDER.slice();s.team=['viking','knight'];s.bosses[1]=true;
for(const k of s.unlocked)s.heroes[k].lvl=30;
const spare=s.unlocked.filter(k=>!s.team.includes(k));
const route={id:'11111111-1111-4111-8111-111111111111',route:'forest',heroes:[spare[0]],start:Date.now(),end:Date.now()+7200000,bonus:10,ch:1};
s._expedition={slots:[route,null,null]};
let modalOn=false,modalHTML='',calls=[],toasts=[];const store=new Map();
const ui={innerHTML:'',querySelector:selector=>selector==='.exp-page'?{}:null,querySelectorAll:()=>[]};
const ctx={window:{MBExp:EX},MB,save:s,ui,modal:{classList:{contains:()=>modalOn}},scene:{mode:'menu'},BV:null,petBusy:false,forgeBusy:false,normalAdBusy:false,clock:{},MUSIC:{sync(){}},
  netOn:()=>true,forgeEnabled:()=>true,T:a=>a,esc:a=>String(a),ic:()=>'',pt:()=>'',heroLoc:k=>k,topbar:()=>'',syncGuideStage(){},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},bossUuid:()=> '22222222-2222-4222-8222-222222222222',
  openModal:h=>{modalHTML=h;modalOn=true;},closeModal:()=>{modalOn=false;},toast:t=>toasts.push(t),setInterval:()=>0,
  acceptBossResponse:r=>{ctx.save=r.save.data;},showHub(){},Date,Math,JSON
};
MB.net={cloud:{lockBoss:async()=>true,unlockBoss(){}},api:async(method,path,body)=>{
  calls.push({method,path,body});assert.equal(body.action,'cancel');assert.equal(body.expeditionId,route.id);
  const out=structuredClone(ctx.save);out._expedition.slots[0]=null;
  return {receipt:{id:body.id,result:{route:'forest',cancelled:true,slot:0,heroes:route.heroes}},save:{data:out},serverTime:Date.now()};
}};
vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
const run=x=>vm.runInContext(x,ctx);
(async()=>{
 run('expSelectRoute("forest")');assert(ui.innerHTML.includes('data-act="expcancel"'));assert(ui.innerHTML.includes('data-act="expclaim"'));
 run('expCancelAsk(0)');assert(modalHTML.includes('Отменить экспедицию?'));assert(modalHTML.includes('Награда за эту экспедицию не будет получена'));assert(modalHTML.includes(route.id));
 assert.equal(calls.length,0);run('closeModal()');assert.equal(calls.length,0);
 run('expCancelAsk(0)');await run('expCancelConfirm(0,"wrong")');assert.equal(calls.length,0);assert(modalOn);
 const sparks=s.sparks;await run('expCancelConfirm(0,"'+route.id+'")');
 assert.equal(calls.length,1);assert.equal(ctx.save._expedition.slots[0],null);assert.equal(ctx.save.sparks,sparks);
 assert.equal(EX.busy(ctx.save,spare[0]),false);assert(toasts.some(x=>x.includes('Герои вернулись')));
 assert(!ui.innerHTML.includes('data-act="expcancel"'));assert(ui.innerHTML.includes('data-act="expstart"'));assert.equal(store.size,0);
 console.log('PASS production expedition UI: button, confirmation, keep, stale identity, cancel API, no reward, unlocked hero and operation journal');
})().catch(e=>{console.error(e);process.exitCode=1;});
