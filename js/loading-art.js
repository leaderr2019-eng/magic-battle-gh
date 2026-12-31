/* Approved Astoria loading illustrations. Cosmetic state only; no game save or combat RNG changes. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory;
  else root.MBLoadingArt=factory(root);
})(typeof window==='object'?window:globalThis,function(env){
  'use strict';
  env=env||{};
  const KEYS=Object.freeze(['01-forest','02-mine','03-swamp','04-crystal','05-tower','06-foundry','07-lich']);
  const STARTUP_KEY='07-lich', STORE_KEY='astoria_loading_art_last_v1', version='v=18826-loading-art';
  let last=null;
  const getStore=()=>{try{return env.localStorage||null;}catch(e){return null;}};
  const getLast=()=>{try{const k=getStore()?.getItem(STORE_KEY);return KEYS.includes(k)?k:null;}catch(e){return null;}};
  const remember=k=>{last=k;try{getStore()?.setItem(STORE_KEY,k);}catch(e){/* optional cosmetic preference */}};
  const randomIndex=n=>{
    // Keep visual randomness independent of the battle simulation when crypto is available.
    try{
      if(env.crypto?.getRandomValues){const a=new Uint32Array(1);const limit=0x100000000-(0x100000000%n);do{env.crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%n;}
    }catch(e){/* unsupported older WebView */}
    const r=(env.random||Math.random)();
    return Math.max(0,Math.min(n-1,Math.floor(r*n)));
  };
  function choose(){
    const prev=last||getLast();
    const available=KEYS.filter(k=>k!==prev);
    const key=available[randomIndex(available.length)];remember(key);return key;
  }
  const startupKey=()=>STARTUP_KEY;
  const url=key=>'assets/loading/'+(KEYS.includes(key)?key:KEYS[0])+'.webp?'+version;
  function preloadStartup(doc){
    const key=startupKey(),src=url(key);
    if(!doc||!doc.head||typeof doc.createElement!=='function')return src;
    if(!doc.getElementById('astoria-loading-preload')){
      const link=doc.createElement('link');link.id='astoria-loading-preload';link.rel='preload';link.as='image';link.href=src;link.setAttribute('fetchpriority','high');doc.head.appendChild(link);
    }
    return src;
  }
  const escape=s=>String(s||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  function show(root,kind,label){
    const key=kind==='startup'?startupKey():choose();
    if(kind==='startup')remember(key);
    const lead=kind==='startup'?'':String(label||'');
    root.innerHTML='<div class="loading loading-art" data-loading-art="'+key+'">'+
      '<img class="loading-bg" src="'+url(key)+'" alt="" fetchpriority="high" decoding="async">'+
      '<img class="loading-logo" src="assets/ui/title_logo.png" alt="Heroes of Astoria: Magic Battle">'+
      '<div class="bar loading-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="'+escape(lead||'Loading')+'"><i'+(kind==='startup'?' id="ld"':'')+' style="width:0%"></i><div class="load-label">'+escape(lead?lead+' 0%':'0%')+'</div></div>'+
      '<img class="studio-mark" src="assets/ui/alex-leader-games.webp" alt="Alex Leader Games"></div>';
    const el=root.querySelector('.loading-art');
    const screen={el,img:el.querySelector('.loading-bg'),bar:el.querySelector('.loading-bar'),fill:el.querySelector('.loading-bar i'),label:el.querySelector('.load-label'),lead,progress:0,key};
    // Empty-alt decorative image can fail without blocking the game or showing a broken-image symbol.
    const hideBroken=()=>{if(screen.img)screen.img.style.visibility='hidden';};
    if(screen.img){if(screen.img.complete&&!screen.img.naturalWidth)hideBroken();else screen.img.addEventListener('error',hideBroken,{once:true});}
    return screen;
  }
  function update(screen,fraction){
    if(!screen||!Number.isFinite(fraction))return;
    const value=Math.max(screen.progress,Math.min(100,Math.max(0,Math.round(fraction*100))));
    screen.progress=value;
    if(screen.fill)screen.fill.style.width=value+'%';
    if(screen.label)screen.label.textContent=(screen.lead?screen.lead+' ':'')+value+'%';
    if(screen.bar)screen.bar.setAttribute('aria-valuenow',String(value));
  }
  // Race a decorative asset against a deadline. Neither image failures nor a hidden tab can stall gameplay.
  const setTimer=(fn,ms)=>env.setTimeout?env.setTimeout(fn,ms):setTimeout(fn,ms),clearTimer=id=>env.clearTimeout?env.clearTimeout(id):clearTimeout(id);
  function waitForImage(img,maxMs){
    return new Promise(resolve=>{
      if(!img||img.complete){resolve(!!img?.naturalWidth);return;}
      let finished=false,timer;
      const done=ok=>{if(finished)return;finished=true;clearTimer(timer);img.removeEventListener('load',onLoad);img.removeEventListener('error',onError);resolve(ok);};
      const onLoad=()=>done(!!img.naturalWidth),onError=()=>done(false);
      timer=setTimer(()=>done(false),maxMs);
      img.addEventListener('load',onLoad);img.addEventListener('error',onError);
      if(img.complete)done(!!img.naturalWidth);
    });
  }
  function afterPaint(){
    // Two frame callbacks permit one actual paint when cached requests finish instantly.
    // The timer is a fallback for WebViews/tabs where animation frames are suspended.
    return new Promise(resolve=>{
      if(typeof env.requestAnimationFrame!=='function'){resolve();return;}
      let finished=false;const done=()=>{if(!finished){finished=true;clearTimer(timer);resolve();}};
      const timer=setTimer(done,90);
      env.requestAnimationFrame(()=>env.requestAnimationFrame(done));
    });
  }
  function waitForArt(screen,maxMs=700){
    return waitForImage(screen?.img,maxMs).then(ok=>afterPaint().then(()=>ok));
  }
  // Three real-time seconds of viewing after the selected art has had a chance to paint.
  // Run this alongside asset preparation; battle speed does not affect the timer.
  const BATTLE_ART_MS=3000, BATTLE_IMAGE_TIMEOUT_MS=4000;
  function waitForBattleArt(screen,onProgress){
    return waitForArt(screen,BATTLE_IMAGE_TIMEOUT_MS).then(()=>new Promise(resolve=>{
      const now=()=>env.performance?.now?env.performance.now():Date.now();
      const started=now();
      const tick=()=>{
        const elapsed=Math.max(0,now()-started);
        if(onProgress)onProgress(Math.min(1,elapsed/BATTLE_ART_MS));
        if(elapsed>=BATTLE_ART_MS){resolve();return;}
        setTimer(tick,Math.min(50,BATTLE_ART_MS-elapsed));
      };
      tick();
    }));
  }
  return Object.freeze({KEYS,STARTUP_KEY,STORE_KEY,BATTLE_ART_MS,BATTLE_IMAGE_TIMEOUT_MS,url,choose,preloadStartup,show,update,waitForImage,waitForArt,waitForBattleArt});
});
