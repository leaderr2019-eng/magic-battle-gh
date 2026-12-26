/* Forge preview only. All spending and random results are calculated on the server. */
(function(root){
  'use strict';
  const MB=typeof module==='object'&&module.exports?require('./core.js'):root.MB;
  const COSTS=Object.freeze([20,50,100,200]);
  const fail=code=>{throw new Error(code);};
  function available(s,it){
    return !!it&&Number.isSafeInteger(it.id)&&it.id>0&&Number.isInteger(it.r)&&it.r>=0&&it.r<MB.RARITY.length&&
      MB.SLOTS.includes(it.slot)&&Number.isInteger(it.ch)&&it.ch>=1&&it.ch<=5&&
      (it.slot!=='amulet'||Object.prototype.hasOwnProperty.call(MB.AMULETS,it.amu))&&!it.locked&&!it.heroOnly&&!it.skinIcon&&!it.customName&&
      !MB.ownerOf(s,it.id);
  }
  function eligible(s,it,r){
    return available(s,it)&&it.r<COSTS.length&&(r===undefined||it.r===r);
  }
  function preview(s,ids){
    if(!Array.isArray(ids)||ids.length!==5||new Set(ids).size!==5||ids.some(id=>!Number.isSafeInteger(id)||id<1))fail('five');
    const items=ids.map(id=>MB.findItem(s,id));
    if(items.some(it=>!eligible(s,it)))fail('unavailable');
    const r=items[0].r;
    if(items.some(it=>it.r!==r))fail('rarity');
    return {rarity:r+1,cost:COSTS[r],items};
  }
  const api=Object.freeze({COSTS,available,eligible,preview});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MBForge=api;
})(typeof window!=='undefined'?window:globalThis);
