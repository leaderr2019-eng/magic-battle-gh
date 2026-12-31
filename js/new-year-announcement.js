/* One-time, account-scoped holiday notice. Independent from cloud game saves and purchases. */
(function(root){
  'use strict';
  const PATH='/announcements/new-year-2027';
  const storageKey=id=>'mb_new_year_2027_announcement:'+id;
  const mono=()=>performance.now();
  function create({request,storage,show,hide,clock=mono}){
    const records=new Map();let current=null,shown=null;
    function record(id){if(!records.has(id))records.set(id,{next:0,mark:null,offer:null,flight:false,finished:false});return records.get(id);}
    function markOf(id){const s=record(id);try{const v=storage.getItem(storageKey(id));if(v==='done'||(v==='pending'&&s.mark!=='done'))s.mark=v;}catch{}return s.mark;}
    function mark(id,value){record(id).mark=value;try{storage.setItem(storageKey(id),value);}catch{}}
    function conceal(){if(shown){shown=null;hide();}}
    function sendDismiss(ctx,s){
      if(s.flight||clock()<s.next)return;
      s.flight=true;
      Promise.resolve(request('POST',PATH+'/dismiss',{playerId:ctx.id},ctx.key)).then(r=>{
        if(r?.ok&&r.dismissed)mark(ctx.id,'done');
        else if(r?.ok&&r.active===false)s.finished=true;
        else s.next=clock()+15000;
      }).catch(()=>{s.next=clock()+15000;}).finally(()=>{s.flight=false;});
    }
    function dismiss(id){
      if(shown!==id||current?.id!==id)return;
      const ctx=current,s=record(id);mark(id,'pending');s.offer=null;s.next=0;conceal();sendDismiss(ctx,s);
    }
    function tryShow(ctx,s){
      const offer=s.offer,t=clock();
      if(!offer||t>=offer.until||t>=offer.freshUntil){s.offer=null;return false;}
      if(!ctx.canShow||shown||markOf(ctx.id))return false;
      // A loaded image is required: no blank popup and no receipt until the player closes it.
      if(show({live:t>=offer.saleAt,onClose:()=>dismiss(ctx.id)})){shown=ctx.id;return true;}
      return false;
    }
    function tick(ctx){
      current=ctx&&ctx.id&&ctx.key?ctx:null;
      const t=clock();
      if(shown&&(!current||shown!==current.id||!current.canShow||markOf(shown)||t>=record(shown).offer?.until))conceal();
      if(!current)return;
      const c=current,s=record(c.id),seen=markOf(c.id);
      if(seen==='done'||s.finished)return;
      if(seen==='pending'){sendDismiss(c,s);return;}
      if(shown||!c.canShow||s.flight)return;
      if(s.offer){tryShow(c,s);if(shown||s.offer)return;}
      if(t<s.next)return;
      s.flight=true;
      Promise.resolve(request('GET',PATH+'/status?playerId='+encodeURIComponent(c.id),undefined,c.key)).then(r=>{
        if(!r?.ok||![r.serverTime,r.startsAt,r.endsAt,r.saleStart].every(Number.isFinite))throw Error('announcement_response');
        const stamp=clock();
        if(r.dismissed){mark(c.id,'done');return;}
        if(!r.active||r.serverTime<r.startsAt||r.serverTime>=r.endsAt){
          if(r.serverTime>=r.endsAt)s.finished=true;
          else s.next=stamp+Math.max(1000,Math.min(60000,r.startsAt-r.serverTime));
          return;
        }
        s.offer={until:stamp+r.endsAt-r.serverTime,saleAt:stamp+r.saleStart-r.serverTime,freshUntil:stamp+30000};
        s.next=stamp+3000;
        if(current?.id===c.id&&current.key===c.key)tryShow(current,s);
      }).catch(()=>{s.next=clock()+15000;}).finally(()=>{s.flight=false;});
    }
    return {tick};
  }
  function install({getContext,getApiUrl}){
    const src='assets/promos/new-year-2027-announcement.webp?v=1';
    let overlay=null,asset=null,focus=null,keydown=null;
    async function request(method,path,body,key){
      // Independent request: an unavailable informational notice must never trigger game-session resync.
      const ctrl=typeof AbortController==='function'?new AbortController():null;
      const timeout=ctrl?setTimeout(()=>ctrl.abort(),12000):0;
      try{
        const response=await fetch(getApiUrl().replace(/\/+$/,'')+path,{method,headers:{'x-player-key':key,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body),keepalive:true}:{}),...(ctrl?{signal:ctrl.signal}:{})});
        if(!response.ok)throw Error('announcement_http_'+response.status);
        return await response.json();
      }finally{clearTimeout(timeout);}
    }
    function hide(){if(!overlay)return;overlay.remove();overlay=null;if(keydown)document.removeEventListener('keydown',keydown,true);keydown=null;try{if(focus?.isConnected)focus.focus({preventScroll:true});}catch{}focus=null;}
    function show({live,onClose}){
      if(!asset){asset=new Image();asset.src=src;}
      if(!asset.complete||!asset.naturalWidth)return false;
      const stage=document.getElementById('stage');if(!stage)return false;
      overlay=document.createElement('div');overlay.className='ny-announcement';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Новогодняя акция, 1–14 января 2027');
      const img=asset.cloneNode();img.className='ny-announcement-art';img.alt=live?'Новогодняя акция уже началась! Праздничная распродажа с особыми наборами и ценными наградами.':'Скоро стартует праздничная распродажа с особыми наборами и ценными наградами. Старт 1 января в 00:00 МСК.';img.draggable=false;
      overlay.appendChild(img);
      // After midnight the approved artwork stays the same; only its first sentence is updated.
      if(live){const label=document.createElement('div');label.className='ny-announcement-live';label.textContent='Уже стартовала';label.setAttribute('aria-hidden','true');overlay.appendChild(label);}
      for(const [cls,label] of [['ny-announcement-x','Закрыть'],['ny-announcement-ok','Отлично!']]){
        const button=document.createElement('button');button.type='button';button.className=cls;button.setAttribute('aria-label',label);button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();onClose();});overlay.appendChild(button);
      }
      overlay.addEventListener('pointerup',e=>e.stopPropagation());overlay.addEventListener('click',e=>e.stopPropagation());
      keydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();onClose();}else if(e.key==='Tab'){const b=Array.from(overlay.querySelectorAll('button'));e.preventDefault();b[document.activeElement===b[0]?1:0].focus();}};
      document.addEventListener('keydown',keydown,true);focus=document.activeElement;stage.appendChild(overlay);overlay.querySelector('.ny-announcement-ok').focus({preventScroll:true});return true;
    }
    let storage;try{storage=root.localStorage;}catch{}
    const controller=create({request,storage,show,hide});
    // Do not block opening the game, cloud recovery, tutorial or normal dialogs.
    const tick=()=>{try{controller.tick(getContext());}catch{}};
    setInterval(tick,1000);document.addEventListener('visibilitychange',tick);window.addEventListener('pageshow',tick);return controller;
  }
  const api={create,install,PATH,storageKey};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MBNewYearAnnouncement=api;
})(typeof window!=='undefined'?window:globalThis);
