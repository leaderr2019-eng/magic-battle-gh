'use strict';
// The production save functions and billing dispatch, with synthetic accounts only.
// No network, platform credentials, paid transactions or production database.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const MB=require('../js/core'),src=fs.readFileSync(require('node:path').join(__dirname,'../js/ui.js'),'utf8');
const read=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i,a);return src.slice(i,j);};
const old=MB.newSave();delete old.heroes.celestia;
Object.assign(old,{playerId:'synthetic-old-save',cloudKey:'synthetic-local-only',authSource:'platform',authVerified:true,name:'QA',seenIntro:true,gems:1700,sparks:8800,ore:254,energyElixir:true,paidOrders:['existing-purchase'],progress:{1:10,2:4},bosses:{1:true},_yooCreditRev:3,_yaCreditRev:5,_petRev:7,_bossRev:8,_forgeRev:9});
old.unlocked.push('gnome','archer');old.heroes.archer.lvl=25;old.energy.val=0;
old._expedition={slots:[{id:'sample'},null,null]};
const mem=new Map([['magicbattle_save_v1',JSON.stringify(old)]]),acks=[],purchases=[],sent=[],timers=[];
let persistCalls=0,mode='cancel';
const vkp={active:false,canPay:()=>true,pay:id=>{sent.push(id);return Promise.resolve();},pending:async()=>[{orderId:'existing-purchase',productId:'gems_100'},{orderId:'new-order',productId:'gems_100'}],ack:async id=>acks.push(id)};
const vkg={active:false};const provider=require('../js/pikabu-purchases');
const pkbauth={expected:true,id:old.playerId,key:old.cloudKey};
const sdk={store:{purchase:async arg=>{purchases.push(arg);return mode==='cancel'?{success:false,reason:'USER_CANCELLED'}:{success:true,purchase:{purchaseId:'receipt',productId:arg.productId,developerPayload:arg.developerPayload,isConsumable:true,getSignedData:async()=> 'signed-receipt'}};},getPurchases:async()=>[],consumePurchase:async id=>acks.push(id)}};
const ctx={MB,save:structuredClone(old),SAVE_KEY:'magicbattle_save_v1',localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},window:{PikabuSDK:sdk,PKBAUTH:pkbauth,VKP:vkp,VKG:vkg,MBPikabuPurchases:provider,addEventListener(){}},MBPikabuPurchases:provider,VKP:vkp,VKG:vkg,PKBAUTH:pkbauth,MBExperience:{newGuidedSave:()=>{throw Error('existing save reset');}},syncSkins(){},persist(){persistCalls++;},T:a=>a,heroLoc:k=>k,SFX:{play(){}},toast(){},showShop(){},openModal(){throw Error('real platform fell back to simulated purchase');},document:{querySelector:()=>null,addEventListener(){}},setTimeout:f=>{timers.push(f);return timers.length;},setInterval(){},gameAssetsReady:true,BV:null,trainingStarting:false,petBusy:false,forgeBusy:false,expeditionPending:false,newYearBusy:false,abyssBusy:false,console};
MB.net={cloud:{lockBoss:async()=>true,unlockBoss(){},acceptBoss(){},pushNow:async()=>true},api:async(method,path,body)=>{
  assert.equal(method,'POST');assert.equal(body.playerId,old.playerId);
  if(path.endsWith('/prepare'))return {ok:true,developerPayload:provider.PREFIX+'test'};
  assert.equal(body.signedData,'signed-receipt');sent.push('receipt');
  const data=structuredClone(ctx.save);data.gems+=100;data._pikabuCreditRev=9;
  return {ok:true,purchaseId:'receipt',product:'gems_100',rev:9,score:10,data,changed:true,consumable:true};
}};
vm.createContext(ctx);
vm.runInContext(read('  function normalizeLoaded(s)','  // Хранилище SDK площадки')+read('  function applyRemoteSave(remote','  function handleCloudRestore(remote')+read('  const vkgOn =','  function showChances(c)'),ctx);
const run=s=>vm.runInContext(s,ctx),flush=async()=>{await new Promise(r=>setImmediate(r));while(timers.length)timers.shift()();await new Promise(r=>setImmediate(r));};
(async()=>{
 ctx.save=run('loadSave()');assert(ctx.save.heroes.celestia);assert(!ctx.save.unlocked.includes('celestia'));
 for(const k of ['playerId','cloudKey','name','gems','sparks','ore','progress','bosses','unlocked','paidOrders','energyElixir','_yooCreditRev','_yaCreditRev','_petRev','_bossRev','_forgeRev','_expedition'])assert.equal(JSON.stringify(ctx.save[k]),JSON.stringify(old[k]),k);
 assert.equal(ctx.save.energy.val,0);assert.equal(ctx.save.heroes.archer.lvl,25);assert(!ctx.save._guideV2);
 ctx.remote=structuredClone(ctx.save);ctx.remote.gems+=100;delete ctx.remote.cloudKey;
 assert(run('applyRemoteSave(remote,"cloud")'));assert.equal(ctx.save.cloudKey,old.cloudKey);assert.equal(ctx.save.gems,1800);assert.equal(JSON.parse(mem.get('magicbattle_save_v1_backup')).gems,1700);assert.equal(JSON.stringify(ctx.save.paidOrders),JSON.stringify(old.paidOrders));
 const gems=ctx.save.gems;
 run('buyReal({g:0})');await flush();assert.equal(ctx.save.gems,gems);assert.equal(acks.length,0);
 mode='success';run('buyReal({g:0})');await flush();assert.equal(ctx.save.gems,gems+MB.SHOP.gems[0].gems);assert.equal(purchases[1].productId,'gems_'+MB.SHOP.gems[0].gems);assert(sent.includes('receipt'));assert(acks.includes('receipt'));assert.equal(ctx.save._pikabuCreditRev,9);
 vkp.active=true;run('buyReal({g:0})');await flush();assert(sent.includes('gems_'+MB.SHOP.gems[0].gems));const before=ctx.save.gems;
 run('vkpClaimPending()');await flush();assert.equal(ctx.save.gems,before+100);assert(ctx.save.paidOrders.includes('new-order'));
 run('vkpClaimPending()');await flush();assert.equal(ctx.save.gems,before+100);assert(acks.includes('new-order'));assert(persistCalls>0);
 console.log('PASS legacy save/identity/entitlements, cloud restore + backup, Pikabu SDK success/cancel/receipt and VK Play repeated pending order (isolated mocks)');
})().catch(err=>{console.error(err);process.exitCode=1;});
