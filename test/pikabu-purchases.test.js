'use strict';
const assert=require('node:assert/strict');
const P=require('../js/pikabu-purchases');
const player={id:'pkb-player',key:'platform-key'};
const product='gems_550',payload=P.PREFIX+'abc';
let balance=100,rev=10,consume=0,applied=0,purchases=0,failCredit=false,failApply=false,failConsume=false,failPrepare=false,dropResponse=false,receiptId='receipt-1';
let seen=new Set(),pending=[];
const make=(id=receiptId,prod=product,marker=payload,isConsumable=true)=>({purchaseId:id,productId:prod,developerPayload:marker,isConsumable,getSignedData:async()=>JSON.stringify({id,prod})});
const sdk={store:{
  purchase:async ({productId,developerPayload})=>{purchases++;const p=make(receiptId,productId,developerPayload);pending.push(p);return{success:true,purchase:p};},
  getPurchases:async()=>pending,
  consumePurchase:async id=>{if(failConsume)throw Error('offline');consume++;pending=pending.filter(p=>p.purchaseId!==id);}
}};
const request=async(path,b,key)=>{
 assert.equal(b.playerId,player.id);assert.equal(key,player.key);
 if(path.endsWith('/prepare')){if(failPrepare)throw Error('offline');return{ok:true,developerPayload:payload};}
 if(failCredit)throw Error('offline');
 const {id,prod}=JSON.parse(b.signedData),changed=!seen.has(id);
 if(changed){seen.add(id);rev++;if(prod===product)balance+=550;}
 if(dropResponse){dropResponse=false;throw Error('response lost');}
 return {ok:true,changed,rev,score:10,purchaseId:id,product:prod,consumable:prod===product,data:{v:1,playerId:player.id,gems:balance}};
};
const provider=()=>P.create({sdk,request,getPlayer:()=>player,apply:async r=>{assert.equal(r.data.gems,balance);if(failApply)return false;applied++;return true;}});
(async()=>{
 let p=provider();failPrepare=true;await assert.rejects(p.checkout(product));assert.equal(purchases,0);failPrepare=false;
 failCredit=true;await assert.rejects(p.checkout(product));assert.equal(balance,100);assert.equal(consume,0);assert.equal(pending.length,1);failCredit=false;
 dropResponse=true;await assert.rejects(p.claim(pending[0]));assert.equal(balance,650);assert.equal(consume,0);
 p=provider();failApply=true;await assert.rejects(p.claim(pending[0]));assert.equal(balance,650);assert.equal(consume,0);failApply=false;
 failConsume=true;await assert.rejects(p.claim(pending[0]));assert.equal(balance,650);assert.equal(consume,0);failConsume=false;
 await p.claim(pending[0]);assert.equal(balance,650);assert.equal(consume,1);assert.equal((await p.list()).length,0);
 receiptId='receipt-2';await p.checkout(product);assert.equal(balance,1200);assert.equal(consume,2);
 const legacyGem=make('legacy-gem',product,'astoria-notify-v1',true);pending.push(legacyGem);
 assert.equal(P.eligible(legacyGem),false);assert.equal((await p.list()).length,0);await assert.rejects(p.claim(legacyGem));
 const oldHero=make('hero-1','hero_yarra','legacy',false);pending.push(oldHero);assert.equal((await p.list()).length,1);
 await p.claim(oldHero);assert.equal(consume,2);assert.equal(balance,1200);
 const oldHeroAgain=provider();await oldHeroAgain.claim(oldHero);assert.equal(balance,1200);assert.equal(consume,2);
 assert(applied>=4);
 console.log('PASS client: checkout preflight, interruption before credit, lost response after credit, reload, local apply failure, consume failure, new purchase, legacy gems ignored, legacy permanent goods recovered without consume');
})().catch(e=>{console.error(e);process.exit(1)});
