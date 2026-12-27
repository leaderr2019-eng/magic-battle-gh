/* Production readiness client: use server time and fail closed.
 * Not a battle API. Integrate with existing authenticated network client.
 */
(function(root){
  'use strict';
  const OPENS_AT=Date.UTC(2026,11,31,21),TTL=90000;
  function createGate({fetchImpl,apiUrl,monotonicNow=()=>performance.now()}){
    let verified=null,receivedAt=0,request=0;
    async function refresh(){
      const seq=++request;
      try{
        const res=await fetchImpl(String(apiUrl).replace(/\/$/,'')+'/abyss/availability',{cache:'no-store'});
        if(!res.ok)throw Error('unavailable');
        const s=await res.json();
        if(s.opensAt!==OPENS_AT||!Number.isFinite(s.serverTime)||typeof s.available!=='boolean'||typeof s.engineReady!=='boolean')throw Error('invalid_status');
        if(seq===request){verified=s;receivedAt=monotonicNow();}
      }catch(e){if(seq===request)verified=null;}
      return available();
    }
    function available(){
      const age=monotonicNow()-receivedAt;
      return !!verified&&age>=0&&age<TTL&&verified.serverTime>=OPENS_AT&&verified.engineReady===true&&verified.available===true;
    }
    return {refresh,available};
  }
  const api={OPENS_AT,createGate};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.MBAbyssLaunch=api;
})(typeof window==='object'?window:globalThis);
