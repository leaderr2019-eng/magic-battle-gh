/* Ice Assault: one journal in the same revisioned cloud save as the attempt and rewards.
 * Only used by the session-enforced pilot; legacy clients keep their existing flow. */
(function(root){
  'use strict';
  const MB=root.MB, field='_iceRunV1';
  const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id);
  function pending(s){
    const j=s[field];
    if(j==null)return null;
    if(j.v!==1||j.eventId!==MB.EVENT.id||!validId(j.id)||
      !Number.isSafeInteger(j.startedAt)||!MB.eventActive(j.startedAt)||
      j.day!==MB.adsDayKey(j.startedAt)||!['free','paid'].includes(j.kind)||
      !Number.isInteger(j.waves)||j.waves<0||j.waves>MB.EVENT.waves||
      !Array.isArray(j.squad)||!j.squad.length||j.squad.length>MB.EVENT.maxHeroes||
      new Set(j.squad).size!==j.squad.length||!j.squad.every(k=>MB.HERO_ORDER.includes(k)))throw Error('ice_invalid_journal');
    return j;
  }
  function begin(s,id,squad,now){
    if(pending(s))throw Error('ice_run_pending');
    const e=MB.eventState(s,now),kind=MB.eventAttempts(s,now).free?'free':'paid';
    const j={v:1,eventId:MB.EVENT.id,id,startedAt:now,day:e.day,kind,squad:squad.slice(),waves:0};
    // Validate before spending. A failed validation must not consume an attempt.
    const probe={[field]:j};pending(probe);
    if(!MB.eventSpendAttempt(s,now))return null;
    e.squad=squad.slice();s[field]=j;return j;
  }
  function checkpoint(s,id,wave){
    const j=pending(s);
    if(!j||j.id!==id||!Number.isInteger(wave)||wave<1||wave>MB.EVENT.waves||
      (wave!==j.waves&&wave!==j.waves+1))throw Error('ice_invalid_checkpoint');
    j.waves=wave;return j;
  }
  function settle(s,id,interrupted,now=Date.now()){
    const j=pending(s);
    if(!j||j.id!==id)throw Error('ice_run_missing');
    const e=MB.eventState(s,now);
    let refund=null,out=null,xp=0,ups=[];
    if(interrupted&&j.waves===0){
      // Never mint gems or a second daily free attempt; restore only the original ticket.
      if(j.kind==='paid'){e.extra++;refund='paid';}
      else if(e.day===j.day){e.freeUsed=0;refund='free';}
      else refund='expired';
    }else{
      const eligible=j.squad.filter(k=>s.unlocked.includes(k));
      out=MB.eventFinish(s,j.waves);
      xp=2+Math.floor(j.waves/5);ups=MB.grantXp(s,eligible,xp);
    }
    delete s[field]; // same cloud transaction as reward/refund, so never settled twice
    return {journal:j,out,xp,ups,refund};
  }
  MB.iceRun={pending,begin,checkpoint,settle};
})(typeof window==='object'?window:globalThis);
