/* Holiday promotion display rules. The backend alone grants rewards and charges gems. */
(function(root){
  'use strict';
  const START=Date.parse('2026-12-28T00:00:00+03:00'),END=Date.parse('2027-01-15T00:00:00+03:00');
  const FIELD='_newYear2027',PRICE=600,MIN_LEVEL=100,MAX=4;
  function active(at=Date.now()){return at>=START&&at<END;}
  function count(save){return Number.isSafeInteger(save?.[FIELD])&&save[FIELD]>=0&&save[FIELD]<=MAX?save[FIELD]:0;}
  function state(save,level,at=Date.now()){
    const n=count(save),paidLeft=3-Math.max(0,n-1),cost=n===0?0:PRICE;
    const reason=!active(at)?'closed':n>=MAX?'limit':level<MIN_LEVEL?'level':save.gems<cost?'gems':null;
    return {count:n,free:n===0,paidLeft,cost,reason,eligible:reason===null};
  }
  const api=Object.freeze({START,END,FIELD,PRICE,MIN_LEVEL,MAX,active,count,state});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MBNewYear=api;
})(typeof window!=='undefined'?window:globalThis);
