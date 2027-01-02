'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.argv[2]||path.join(__dirname,'..');
const old=process.argv.includes('--expect-bug');
const id='vkp_777777', key='fixture-vk-play-key-1234567';
const local={playerId:id,cloudKey:key,name:'VK Play QA',v:1,authSource:'platform',authVerified:true,gems:300,sparks:1458,ore:60,paidOrders:['fixture-order-1'],progress:{1:10,2:2},bosses:{1:true},unlocked:['viking','knight'],heroes:{viking:{lvl:12},knight:{lvl:13}}};
const copy=o=>JSON.parse(JSON.stringify(o));
let data=copy(local);delete data.cloudKey;data._powerCards={owned:['viking_1'],slots:{viking:1}};
let rev=125,restores=0,writes=0,stales=0;
const res=(status,body)=>({ok:status>=200&&status<300,status,json:async()=>copy(body)});
const context=vm.createContext({console,MB:{EVENT:{id:'snow1'}},MB_NET_CONFIG:{mode:'remote',apiUrl:'https://fixture.invalid'},VKP:{uid:'777777',playerId:id,key,nick:'VK Play QA'},setInterval:()=>1,clearInterval:()=>{},setTimeout:()=>1,clearTimeout:()=>{},fetch:async(url,init)=>{
 assert.equal(url,'https://fixture.invalid/saves/'+id);assert.equal(init.headers['x-player-key'],key);
 if(init.method==='GET')return res(200,{ok:true,rev,score:57,updatedAt:Date.now(),data,powerCardsEnabled:true});
 assert.equal(init.method,'PUT');const b=JSON.parse(init.body);
 if(b.baseRev!==rev){stales++;return res(409,{error:'stale',rev});}
 writes++;rev++;data=copy(b.data);return res(200,{ok:true,rev,score:57,powerCardsEnabled:true,powerCards:data._powerCards,powerCardsSpendRev:0});
}});
context.window=context;
vm.runInContext('Object.hasOwn=undefined',context);
vm.runInContext(fs.readFileSync(path.join(root,'js/net.js'),'utf8'),context);
const cloud=context.MB.net.cloud;
(async()=>{
 await cloud.start(()=>local,{onRestore(remote){restores++;Object.assign(local,copy(remote.data));}});
 if(old){
  assert.equal(rev,126);assert.equal(cloud.status().rev,125);assert.match(cloud.status().lastError,/hasOwn/);
  assert.equal(await cloud.pushNow(false),false);
  assert.equal(stales,1);assert.equal(restores,1);assert.equal(cloud.status().rev,126);
  assert.equal(await cloud.pushNow(false),false);assert.equal(rev,127);assert.equal(cloud.status().rev,126);
  assert.equal(await cloud.pushNow(false),false);assert.equal(restores,2);
  console.log('REPRODUCED: successful server PUT -> Object.hasOwn TypeError -> stale rev -> restore -> repeat.');
 }else{
  assert.equal(rev,126);assert.equal(cloud.status().rev,rev);assert.equal(cloud.status().state,'ok');
  for(let i=0;i<5;i++){local.sparks+=5;assert.equal(await cloud.pushNow(false),true);assert.equal(cloud.status().rev,rev);}
  assert.equal(stales,0);assert.equal(restores,0);assert.equal(writes,6);assert.equal(data.gems,300);assert.deepEqual(data.paidOrders,['fixture-order-1']);assert.equal(data.sparks,1483);assert.deepEqual(data._powerCards.owned,['viking_1']);
  // A genuinely newer external save must still be restored rather than overwritten.
  data.gems+=550;rev++;assert.equal(await cloud.pushNow(false),false);assert.equal(restores,1);assert.equal(local.gems,850);assert.equal(cloud.status().rev,rev);
  assert.equal(await cloud.pushNow(false),true);assert.equal(data.gems,850);assert.deepEqual(data.paidOrders,['fixture-order-1']);
  const legacyCore=vm.createContext({console});legacyCore.window=legacyCore;
  vm.runInContext('Object.hasOwn=undefined',legacyCore);
  vm.runInContext(fs.readFileSync(path.join(root,'js/core.js'),'utf8'),legacyCore);
  const mb=legacyCore.MB,pack=mb.SKIN_PACKS[0];assert.equal(mb.publicHeroSkin({heroSkins:{[pack.hero]:pack.id}},pack.hero),pack.id);assert.equal(mb.publicHeroSkin({heroSkins:{}},pack.hero),null);
  console.log('PASS: 6 consecutive saves on legacy VM, no false restores, purchase balance/receipt preserved; genuine newer revision restored.');
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
