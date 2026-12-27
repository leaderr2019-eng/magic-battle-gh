/* Shared visual geometry. This module has no effect on battle statistics. */
(function(root){
  'use strict';
  const keys=['abyss_hound','abyss_guardian','abyss_whisper','abyss_eater','abyss_archon','abyss_rift',"abyss_goblin","abyss_imp","abyss_kobold","abyss_mosquito","abyss_rat","abyss_shard","abyss_spider","abyss_trollkid","abyss_yeti","abyss_bear","abyss_beetle","abyss_frog","abyss_hedgehog"];
  const poses=['idle','attack','hit','defeat'];
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const num=(v,d,lo,hi)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,lo,hi):d;
  function clean(raw,meta){
    const out={version:1,units:{},poses:{}};
    for(const [key,u] of Object.entries(raw?.units||{})){
      if(meta[key+'_idle']&&u&&typeof u==='object')out.units[key]={scale:num(u.scale,1,.25,3)};
    }
    for(const [id,p] of Object.entries(raw?.poses||{})){
      const m=meta[id];if(!m||!p||typeof p!=='object')continue;
      out.poses[id]={ax:num(p.ax,m.ax??m.w/2,-m.w*.5,m.w*1.5),ay:num(p.ay,m.ay??m.h,-m.h*.5,m.h*1.5),s:num(p.s,m.s||1,.25,3),sx:num(p.sx,m.sx||1,.4,2),sy:num(p.sy,m.sy||1,.4,2)};
    }
    return out;
  }
  function resolve(meta,id,settings){
    const m=meta[id];if(!m)return null;
    const k=id.slice(0,id.lastIndexOf('_'));
    const p=k?settings?.poses?.[id]:null,u=k?settings?.units?.[k]:null;
    return {...m,ax:p?.ax??m.ax??m.w/2,ay:p?.ay??m.ay??m.h,s:(p?.s??m.s??1)*(u?.scale??1),sx:p?.sx??m.sx??1,sy:p?.sy??m.sy??1};
  }
  function rect(s,k,breathe=1){
    const kx=k*(s.s||1)*(s.sx||1),ky=k*(s.s||1)*(s.sy||1)*(breathe||1);
    return {x:-(s.ax??s.w/2)*kx,y:-(s.ay??s.h)*ky,w:s.w*kx,h:s.h*ky,kx,ky};
  }
  function idleLayout(key,s,th){
    const k=th/s.h,r=rect(s,k);
    if(!keys.includes(key))return {k,h:th,w:s.w*k};
    return {k,h:Math.max(1,-r.y),w:r.w,hitRect:r};
  }
  function hit(d,x,y,margin=0,topMargin=0,bottomMargin=14){
    if(d.hitRect){const r=d.hitRect;return x>d.x+r.x-margin&&x<d.x+r.x+r.w+margin&&y>d.y+r.y-topMargin&&y<d.y+r.y+r.h+bottomMargin;}
    return x>d.x-d.w/2-margin&&x<d.x+d.w/2+margin&&y>d.y-d.h-topMargin&&y<d.y+bottomMargin;
  }
  const api={keys,poses,clamp,clean,resolve,rect,idleLayout,hit};
  root.MB_SPRITE_GEOMETRY=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
