/* Pikabu: signed server-owned credits. No local entitlement or consume before commit. */
(function(root){
  'use strict';
  const PREFIX='astoria-pikabu-credit-v2:';
  const HERO_IDS=new Set(['hero_yarra','hero_pig','hero_archer','hero_boar','hero_hryundel']);
  const isLegacyHero=p=>HERO_IDS.has(p?.productId)&&p?.isConsumable===false;
  const eligible=p=>!!p&&typeof p.purchaseId==='string'&&(String(p.developerPayload||'').startsWith(PREFIX)||isLegacyHero(p));
  async function bounded(fn,ms){let timer;try{return await Promise.race([Promise.resolve().then(fn),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),ms);})]);}finally{clearTimeout(timer);}}
  function create({sdk,request,getPlayer,apply}){
    const checked=new Set(), retryAfter=new Map();
    function player(){const p=getPlayer();if(!p?.id||!p?.key)throw new Error('auth_required');return p;}
    async function prepare(productId){
      const p=player(),r=await request('/pikabu/prepare',{playerId:p.id,productId},p.key);
      if(!r?.ok||!String(r.developerPayload||'').startsWith(PREFIX))throw new Error('checkout_unavailable');
      return r.developerPayload;
    }
    async function creditAndConsume(purchase){
      if(!eligible(purchase)||typeof purchase.getSignedData!=='function')throw new Error('legacy_receipt_manual_review');
      const p=player(),signedData=await bounded(()=>purchase.getSignedData(),12000);
      if(typeof signedData!=='string'||!signedData)throw new Error('signed_data_unavailable');
      const r=await request('/pikabu/reconcile',{playerId:p.id,signedData},p.key);
      if(!r?.ok||r.purchaseId!==purchase.purchaseId||r.product!==purchase.productId||
        !Number.isInteger(r.rev)||!r.data||r.data.v!==1||
        (r.data.playerId&&r.data.playerId!==p.id)||r.consumable!==purchase.isConsumable||
        getPlayer()?.id!==p.id)throw new Error('credit_unavailable');
      if(!await apply(r))throw new Error('save_apply_failed');
      // Credit already committed and verified; never acknowledge a permanent product.
      if(r.consumable){
        const result=await bounded(()=>sdk.store.consumePurchase(purchase.purchaseId),12000);
        if(result?.success===false)throw new Error('consume_retry');
      }
      checked.add(purchase.purchaseId);
      return r;
    }
    async function claim(purchase){
      try{const r=await creditAndConsume(purchase);retryAfter.delete(purchase.purchaseId);return r;}
      catch(e){if(purchase?.purchaseId)retryAfter.set(purchase.purchaseId,Date.now()+30000);throw e;}
    }
    async function list(){
      if(typeof sdk.store.getPurchases!=='function')return [];
      const list=await bounded(()=>sdk.store.getPurchases(),12000);
      return Array.isArray(list)?list.filter(p=>eligible(p)&&!checked.has(p.purchaseId)&&(retryAfter.get(p.purchaseId)||0)<=Date.now()).sort((a,b)=>Number(String(b.developerPayload||'').startsWith(PREFIX))-Number(String(a.developerPayload||'').startsWith(PREFIX))):[];
    }
    async function checkout(productId){
      const developerPayload=await prepare(productId);
      const result=await bounded(()=>sdk.store.purchase({productId,developerPayload}),180000);
      if(!result?.success)return {success:false,reason:result?.reason};
      if(!result.purchase||result.purchase.productId!==productId)throw new Error('purchase_pending');
      return {success:true,receipt:await claim(result.purchase)};
    }
    return {checkout,claim,list,prepare};
  }
  const api={PREFIX,eligible,create};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MBPikabuPurchases=api;
})(typeof window==='undefined'?globalThis:window);
