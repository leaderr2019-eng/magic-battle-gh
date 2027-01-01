'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../js/ui.js'),'utf8');
const MBExperience=require('../js/experience');
function segment(start,end){
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
  assert(a>=0&&b>a);
  return source.slice(a,b);
}
const resultCode=segment('  function abyssFinish(bv){','  function abyssPause(bv){');
const clickCode=segment('  function onClick(e) {','  function renderLayoutBar()');
const actions=source.match(/abyss:enterAbyss,abyssreturn:abyssReturn,/);
assert(actions,'Hub entry and result return must use separate handlers');
assert.match(source,/class="abyss-portal[\s\S]{0,100}data-act="abyss"/);
assert.match(source,/function showAbyss\(reset=false\)[\s\S]{0,600}closeModal\(\);scene=\{mode:'menu',bg:'fon_abyss'\};BV=null;clock.speed=1/);
for(const scenario of [
  {name:'defeat',depth:60,result:'lose',title:'Забег завершён'},
  {name:'completed',depth:100,result:'win',title:'Бездна покорена!'},
  {name:'expired',depth:40,result:'lose',season:'old',title:'Сезон завершён'},
  {name:'save error',depth:40,result:'lose',abyssSaveError:true,title:'Ошибка сохранения'}
]){
  let html='',menuCalls=0,portalCalls=0,campCalls=0;
  const save={bosses:{1:true},gems:42,abyss:{depth:scenario.depth-1}};
  const snapshot=JSON.stringify(save);
  const context={
    save,AB:{season:()=> 'current',state:s=>s.abyss,MAX:100,attempts:()=>0,paidLeft:()=>9},
    BV:{ctx:{type:'abyss',season:scenario.season||'current',depth:scenario.depth,startDepth:1},b:{result:scenario.result},abyssCleared:scenario.depth-1,abyssSaveError:scenario.abyssSaveError,abyssLoot:{gems:5,energy:40,items:[]}},
    clock:{speed:3},SFX:{play(){}},MBExperience,T:x=>x,toast:()=>assert.fail('unexpected toast'),
    abyssResultLoot:loot=>'<p>'+loot.gems+' / '+loot.energy+'</p>',abyssOwnTitle:()=>false,
    openModal:s=>{html=s;},closeModal:()=>{html='';},
    showAbyss:reset=>{assert.equal(reset,true);menuCalls++;context.BV=null;html='';},
    enterAbyss:()=>{portalCalls++;assert.fail('Result must not need a camp portal');},
    showHub:()=>{campCalls++;},
    sessionBlocked:()=>false,pkbBillingBusy:false,sessionPilot:()=>false,evSyncBusy:false,abyssBusy:false,
    petBusy:false,forgeBusy:false,expeditionPending:false,newYearBusy:false
  };
  vm.createContext(context);
  vm.runInContext(resultCode+clickCode+'\nconst ACT={'+actions[0]+'abysshub:()=>{closeModal();showHub();}};',context);
  // No camp portal exists while the result dialog overlays battle.
  vm.runInContext('abyssFinish(BV)',context);
  assert.equal(context.BV.abyssFinished,true);
  assert(html.includes(scenario.title));
  const act=html.match(/data-act="([^"]+)">В Бездну<\/button>/)[1];
  assert.equal(act,'abyssreturn');
  const click=a=>context.onClick({target:{closest:()=>({dataset:{act:a},disabled:false})},stopPropagation(){}});
  click(act);
  assert.equal(menuCalls,1);
  assert.equal(portalCalls,0);
  assert.equal(html,'');
  assert.equal(context.BV,null);
  click(act); // Ignore a stale double-click; no second transition.
  assert.equal(menuCalls,1);
  assert.equal(JSON.stringify(save),snapshot,'Navigation does not modify run progress or rewards');
  // Preserve the alternative Camp button.
  click('abysshub');
  assert.equal(campCalls,1);
  console.log('PASS Abyss result navigation:',scenario.name);
}
