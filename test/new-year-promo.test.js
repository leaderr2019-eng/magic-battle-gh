'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const NY=require('../js/new-year-promo'),MB=require('../js/core');
const src=fs.readFileSync(path.join(__dirname,'../js/ui.js'),'utf8');
const range=src.slice(src.indexOf('  /* ---------- New Year 2027:'),src.indexOf('  function showHub()'));
const base=MB.newSave();base.playerId='test-promo';base.heroes.viking.lvl=49;base.heroes.knight.lvl=50;base.gems=2700;
const now=NY.START+7200000;
assert.equal(NY.START,Date.parse('2026-12-31T21:00:00Z'));
assert.equal(NY.END,Date.parse('2027-01-14T21:00:00Z'));
assert.equal(NY.countdown(NY.START-1),'');
assert.equal(NY.countdown(NY.START),'14д 00:00:00');
assert.equal(NY.countdown(NY.END-10001),'00:00:11');
assert.equal(NY.countdown(NY.END-1),'00:00:01');
assert.equal(NY.countdown(NY.END),'');
assert.equal(NY.state(base,120,NY.START-1).eligible,false);
assert.equal(NY.state(base,99,now).reason,'level');
assert.equal(NY.state(base,100,now).eligible,true);
assert.equal(NY.state({...base,gems:0},100,now).eligible,true);
assert.equal(NY.state({...base,_newYear2027:1,gems:599},100,now).reason,'gems');
for(let n=0;n<=4;n++){const q=NY.state({...base,_newYear2027:n},100,now);assert.equal(q.paidLeft,3-Math.max(n-1,0));assert.equal(q.cost,[0,600,900,1200,0][n]);}
assert.equal(NY.state({...base,_newYear2027:4},100,now).reason,'limit');
assert.equal(NY.active(NY.END),false);

const storage=new Map();let markup='',toastText='',refreshes=0,locked=0,calls=[],receiptCount=0,drop=false;
const save=structuredClone(base);
let testAt=now;
const context={window:{MBNewYear:{...NY,now:()=>testAt,active:()=>NY.active(testAt),state:(s,l)=>NY.state(s,l,testAt)}},MB,save,scene:{mode:'hub'},BV:null,trainingStarting:false,petBusy:false,forgeBusy:false,expeditionPending:false,normalAdBusy:false,
 localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
 T:ru=>ru,esc:v=>String(v),fmtN:v=>String(v),slotName:k=>MB.SLOT_NAME[k],slotBg:()=>'',ART:{itemIcon:()=>'<img alt="">'},
 openModal:html=>{markup=html;},closeModal:()=>{markup='';},toast:s=>{toastText=s;},
 modal:{querySelector:()=>null},netOn:()=>true,refreshTop:()=>refreshes++,setInterval:()=>{},SFX:{play:()=>{}},
 acceptBossResponse:r=>Object.assign(save,r.save.data)};
const remote=structuredClone(save);
MB.net={cloud:{lockBoss:async()=>{locked++;return true;},unlockBoss:()=>locked--},api:async(method,url,body)=>{
  calls.push(body.stage);
  if(body.stage===receiptCount){remote._newYear2027=++receiptCount;remote.gems-=[0,600,900,1200][body.stage];for(let i=0;i<3;i++)remote.bag.push(MB.rollItem(remote,1,'gold'));}
  if(drop){drop=false;throw Object.assign(Error('Network error'),{status:503});}
  return {receipt:{playerId:save.playerId,stage:body.stage,items:remote.bag.slice(-3)},save:{data:structuredClone(remote)}};
}};
vm.createContext(context);vm.runInContext(range+'\nthis.h={showNewYear,nyAsk,nyClaim,nyMenuButton,nyJournal,nyLevelMessage};',context);
const h=context.h;
(async()=>{
 testAt=NY.START-1;assert.equal(h.nyMenuButton(),'');h.showNewYear();assert.equal(markup,'');await h.nyClaim(false,0);assert.equal(calls.length,0);
 testAt=NY.START;assert(h.nyMenuButton().includes('14д 00:00:00'));
 testAt=now;assert(h.nyMenuButton().includes('newyear-menu-btn'));
 h.showNewYear();assert(markup.includes('99 / 100')&&markup.includes('aria-disabled="true"')&&markup.includes('newyearlocked'));
 assert(h.nyLevelMessage().includes('100 уровня'));assert.equal((markup.match(/assets\/ui\/chest_gold.webp/g)||[]).length,3);assert(!markup.includes('chest_legend.webp'));
 h.nyAsk();assert.equal(calls.length,0);
 save.heroes.viking.lvl=50;remote.heroes.viking.lvl=50;h.showNewYear();assert(markup.includes('Забрать бесплатно')&&!markup.includes('newyearlocked'));
 await h.nyClaim(false,0);assert.equal(save._newYear2027,1);assert.equal(save.gems,2700);assert(markup.includes('newyear-result'));assert.equal(locked,0);
 h.showNewYear();assert(markup.includes('Купить за')&&markup.includes('3 / 3'));h.nyAsk();assert(markup.includes('Купить ещё набор?'));
 drop=true;await h.nyClaim(false,1);assert.equal(save._newYear2027,1);assert.equal(h.nyJournal().stage,1);assert(markup.includes('Проверить результат'));
 await h.nyClaim(true);assert.equal(save._newYear2027,2);assert.equal(save.gems,2100);assert.equal(h.nyJournal(),null);
 for(const i of [2,3]){
  const cost=i===2?900:1200;
  assert.equal(NY.state({...save,gems:cost-1},100,now).reason,'gems');
  h.showNewYear();assert(markup.includes('<b>'+cost+'</b>'));h.nyAsk();assert(markup.includes('за '+cost+' изумрудов'));
  await h.nyClaim(false,i);
 }
 h.showNewYear();assert(markup.includes('Все наборы получены')&&markup.includes('0 / 3'));assert.equal(save.gems,0);
 const oldCalls=calls.length;await h.nyClaim(false,4);assert.equal(calls.length,oldCalls);
 assert.deepEqual(calls,[0,1,1,2,3]);assert.equal(save.bag.length,base.bag.length+12);
 testAt=NY.END;assert.equal(h.nyMenuButton(),'');await h.nyClaim(false,0);assert.equal(calls.length,oldCalls);
 console.log('PASS client promo: dates, level 99/100, locked action, free and paid display, confirm, failed response journal, retry, count 4 and 12 items, no extra request');
})().catch(e=>{console.error(e);process.exitCode=1;});
