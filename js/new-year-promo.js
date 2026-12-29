/* Holiday promotion display rules. The backend alone grants rewards and charges gems. */
(function(root){
  'use strict';
  const START=Date.parse('2027-01-01T00:00:00+03:00'),END=Date.parse('2027-01-15T00:00:00+03:00');
  const FIELD='_newYear2027',PRICES=Object.freeze([0,600,900,1200]),MIN_LEVEL=100,MAX=PRICES.length;
  // Anchor the countdown to server time, not the player's device clock or timezone.
  let anchor=0,stamp=0;
  const monotonic=()=>typeof performance!=='undefined'?performance.now():Date.now();
  function now(){return anchor?anchor+Math.max(0,Math.floor(monotonic()-stamp)):0;}
  function sync(serverTime){
    if(!Number.isFinite(serverTime)||serverTime<=0)return false;
    anchor=serverTime;stamp=monotonic();return true;
  }
  function active(at=now()){return at>=START&&at<END;}
  function countdown(at=now(),dayLabel='д'){
    if(!active(at))return '';
    let seconds=Math.ceil((END-at)/1000);
    const days=Math.floor(seconds/86400);seconds%=86400;
    const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60;
    const pad=n=>String(n).padStart(2,'0');
    return (days?days+dayLabel+' ':'')+pad(h)+':'+pad(m)+':'+pad(s);
  }
  function count(save){return Number.isSafeInteger(save?.[FIELD])&&save[FIELD]>=0&&save[FIELD]<=MAX?save[FIELD]:0;}
  function state(save,level,at=now()){
    const n=count(save),paidLeft=3-Math.max(0,n-1),cost=PRICES[n]??0;
    const reason=!active(at)?'closed':n>=MAX?'limit':level<MIN_LEVEL?'level':save.gems<cost?'gems':null;
    return {count:n,free:n===0,paidLeft,cost,reason,eligible:reason===null};
  }
  const api=Object.freeze({START,END,FIELD,PRICES,MIN_LEVEL,MAX,now,sync,active,countdown,count,state});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MBNewYear=api;
})(typeof window!=='undefined'?window:globalThis);
