/* Guided progression and audio lifecycle shared by web, Android, and local preview. */
(function(root){
  'use strict';
  function newGuidedSave(MB){const s=MB.newSave();s._guideV2=true;return s;}
  function stage(s){
    if(!s||s._guideV2!==true||Object.values(s.bosses||{}).some(Boolean)||Object.entries(s.progress||{}).some(([k,v])=>Number(k)>1&&Number(v)>0))return 7;
    // Preserve access if this profile already owns companions or belongs to a clan.
    if(s.clan)return 7;
    if(Object.keys(s._pets?.levels||{}).length)return Math.max(4,Math.min(7,Number(s.progress?.[1])||0));
    return Math.max(0,Math.min(7,Math.floor(Number(s.progress?.[1])||0)));
  }
  const requirements={heroes:1,campheroes:1,heroesfrom:1,profile:1,stats:2,team:2,campteam:2,bio:2,lockedhero:2,pick:2,scrap:3,scrapall:3,upgrade:2,daily:3,shop:3,shoptab:3,pets:4,petshop:4,forge:4,rating:5,event:6,lair:7,coliseum:7,clans:7};
  function allowed(s,action,data){
    const p=stage(s);if(p>=7)return true;
    if(action==='skill'&&p===0)return Number(data?.i)===0;
    if((action==='auto'||action==='speed'||action==='skipresult')&&p===0)return false;
    if(action==='chapter'&&p===0)return Number(data?.ch)===1;
    if(action==='shoptab'&&data?.t==='elemental')return p>=4;
    if(action==='shoptab'&&data?.t==='clan')return false;
    return p>=(requirements[action]||0);
  }
  function lifecycle(onChange,initial={}){
    const hidden=new Set(Object.keys(initial).filter(k=>initial[k]));
    let suspended=hidden.size>0;
    return {set(reason,flag){if(flag)hidden.add(reason);else hidden.delete(reason);
      const next=hidden.size>0;if(next!==suspended){suspended=next;onChange(next);}return suspended;},
      isHidden:()=>hidden.size>0};
  }
  const api={newGuidedSave,stage,allowed,lifecycle,requirements};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.MBExperience=api;
})(typeof window!=='undefined'?window:globalThis);
