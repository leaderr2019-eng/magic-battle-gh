/* Heroes of Astoria — independent Yandex Games platform adapter. */
(function(root){
  'use strict';
  const DEFAULT_FLAGS={rewardedads:'true',interstitialads:'true',adinterval:'180'};
  const Y={sdk:null,player:null,uniqueID:'',id:'',key:'',lang:'ru',catalog:{},payments:null,available:false,authorized:false,
    flags:{rewardedads:true,interstitialads:true,adinterval:180},readySent:false,busy:false,paused:false};
  const reasons=new Set(); let onPause=()=>{}, lastAd=Date.now(), gamePlaying=false, scoreBusy=false, scores={};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const timeout=(promise,ms)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('timeout')),ms);
    Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});
  });
  const bool=(v,d)=>v==='true'?true:v==='false'?false:d;
  function normalizeFlags(x){
    x=x||{}; const n=Number(x.adinterval);
    return {rewardedads:bool(x.rewardedads,true),interstitialads:bool(x.interstitialads,true),adinterval:Number.isFinite(n)&&n>=180?Math.min(3600,Math.floor(n)):180};
  }
  function pause(reason,active) {
    if(active) reasons.add(reason); else reasons.delete(reason);
    const p=reasons.size>0;
    if(p!==Y.paused){Y.paused=p;onPause(p);}
  }
  Y.onPause=fn=>{onPause=fn;fn(Y.paused);};
  Y.lock=(r,b)=>pause(r,b);
  Y.isBlocked=()=>Y.paused||Y.busy;
  Y.storageKey=()=> 'astoria_yandex_v1_' + (Y.uniqueID ? encodeURIComponent(Y.uniqueID):'guest');
  Y.api=async(path,body,key)=>{
    // Checkout preparation must follow the same active-session gate as game APIs.
    if(path==='/yandex/prepare'&&root.MBActiveSession?.enabled){
      return root.MB.net.api('POST',path,body,{key:key||Y.key,retries:0,timeoutMs:40000});
    }
    const cfg=root.MB_NET_CONFIG||{};
    const ctrl=new AbortController(); const t=setTimeout(()=>ctrl.abort(),18000);
    try {
      const headers={}; if(body!==undefined)headers['Content-Type']='application/json';
      if(key||Y.key)headers['x-player-key']=key||Y.key;
      const res=await fetch(cfg.apiUrl+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),signal:ctrl.signal,cache:'no-store'});
      const data=await res.json(); if(!res.ok)throw Object.assign(new Error(data.error||'server_error'),{code:data.error,status:res.status});
      return data;
    }finally{clearTimeout(t);}
  };
  Y.init=async()=>{
    if(!root.YaGames)return;
    try{Y.sdk=await timeout(root.YaGames.init({signed:true}),10000);}catch(e){console.warn('[YA] SDK init',e.message);return;}
    Y.lang=Y.sdk.environment?.i18n?.lang==='ru'?'ru':'en';
    if(typeof Y.sdk.on==='function'){
      Y.sdk.on('game_api_pause',()=>pause('platform',true));
      Y.sdk.on('game_api_resume',()=>pause('platform',false));
    }
    const jobs=[];
    jobs.push(timeout(Promise.resolve().then(()=>Y.sdk.getFlags({defaultFlags:DEFAULT_FLAGS})),6000).then(x=>{Y.flags=normalizeFlags(x);}).catch(()=>{}));
    jobs.push(timeout(Promise.resolve().then(()=>Y.sdk.getPlayer()),7000).then(async p=>{
      Y.player=p; Y.uniqueID=String(p.getUniqueID()||''); Y.authorized=!!p.isAuthorized();
      if(!Y.authorized)return;
      // Authentication is optional for play. A verified key is mandatory for payment.
      try {
        const signed=await timeout(Y.sdk.getPlayer({signed:true}),6000);
        const a=await Y.api('/auth/yandex',{signature:signed.signature,uniqueID:Y.uniqueID});
        if(a.ok&&a.key&&/^ya_[a-f0-9]{48}$/.test(a.playerId)){Y.id=a.playerId;Y.key=a.key;}
      }catch(e){console.warn('[YA] server auth unavailable',e.code||e.message);}
    }).catch(()=>{}));
    jobs.push(timeout(Promise.resolve().then(()=>Y.sdk.getPayments({signed:true})),7000).then(async p=>{
      Y.payments=p;
      const list=await timeout(p.getCatalog(),7000);
      for(const row of list||[])if(row&&row.id)Y.catalog[row.id]=row;
    }).catch(()=>{}));
    jobs.push(Y.api('/yandex/status').then(r=>{Y.available=!!r.available;}).catch(()=>{}));
    await Promise.all(jobs);
  };
  Y.login=async()=>{
    if(!Y.sdk)throw new Error('SDK unavailable');
    if(Y.authorized) {location.reload();return;}
    pause('auth',true);
    try{await Y.sdk.auth.openAuthDialog();location.reload();}
    finally{pause('auth',false);}
  };
  Y.ready=()=>{
    if(Y.readySent||!Y.sdk)return;
    try{Y.sdk.features.LoadingAPI.ready();Y.readySent=true;lastAd=Date.now();}catch(e){console.warn('[YA] ready',e.message);}
  };
  Y.gameplay=active=>{
    if(active===gamePlaying||!Y.sdk)return;gamePlaying=active;
    try{const api=Y.sdk.features.GameplayAPI; if(api)active?api.start():api.stop();}catch(e){console.warn('[YA] gameplay',e.message);}
  };
  Y.product=d=>d.hero?({archer:'hero_yarra',boar:'hero_hryundel'}[d.hero]||''):('gems_'+root.MB.SHOP.gems[+d.g]?.gems);
  Y.canPay=id=>!!(Y.sdk&&Y.available&&Y.payments&&Y.catalog[id]&&Y.key&&Y.authorized);
  Y.price=id=>String(Y.catalog[id]?.price||'');
  Y.rewarded=()=>{
    if(!Y.sdk?.adv||!Y.flags.rewardedads||Y.busy||Y.paused)return Promise.resolve(false);
    Y.busy=true; pause('rewarded',true);
    return new Promise(resolve=>{
      let granted=false,done=false;
      const finish=()=>{if(done)return;done=true;Y.busy=false;pause('rewarded',false);lastAd=Date.now();resolve(granted);};
      try{Y.sdk.adv.showRewardedVideo({callbacks:{onOpen:()=>{},onRewarded:()=>{if(!done)granted=true;},onClose:finish,onError:finish}});}
      catch{finish();}
    });
  };
  Y.interstitial=()=>{
    if(!Y.sdk?.adv||!Y.flags.interstitialads||Y.busy||Y.paused||Date.now()-lastAd<Y.flags.adinterval*1000)return Promise.resolve(false);
    lastAd=Date.now();Y.busy=true;pause('interstitial',true);
    return new Promise(resolve=>{
      let done=false;
      const finish=wasShown=>{if(done)return;done=true;Y.busy=false;pause('interstitial',false);resolve(!!wasShown);};
      try{Y.sdk.adv.showFullscreenAdv({callbacks:{onOpen:()=>{},onClose:finish,onError:()=>finish(false),onOffline:()=>finish(false)}});}
      catch{finish(false);}
    });
  };
  Y.publishScores=async(power,level)=>{
    if(!Y.sdk||!Y.authorized||scoreBusy)return;scoreBusy=true;
    try{
      if(!await Y.sdk.isAvailableMethod('leaderboards.setScore'))return;
      for(const [id,value] of [['playerpower',power],['playerlevel',level]]){
        const n=Math.max(0,Math.floor(Number(value)||0));
        if(scores[id]===n)continue;
        await Y.sdk.leaderboards.setScore(id,n);scores[id]=n;await sleep(1100);
      }
    }catch(e){console.warn('[YA] leaderboard',e.message);}finally{scoreBusy=false;}
  };
  Y.reconcile=async()=>{
    if(!Y.available||!Y.payments||!Y.key)throw new Error('billing_unavailable');
    const pending=await Y.payments.getPurchases();
    const r=await Y.api('/yandex/reconcile',{playerId:Y.id,signature:pending.signature});
    if(!r.ok||!r.data)throw new Error('credit_unavailable');
    return r;
  };
  Y.consume=async tokens=>{
    for(const token of tokens||[])try{
      if(root.MBActiveSession?.isPilot()&&!await root.MBActiveSession.check())return;
      await Y.payments.consumePurchase(token);
    }catch(e){console.warn('[YA] will retry consume',e.message);}
  };
  root.ASTORIA_YA=Y;
  root.addEventListener('blur',()=>pause('focus',true));
  root.addEventListener('focus',()=>pause('focus',false));
  document.addEventListener('visibilitychange',()=>pause('hidden',document.hidden));
  document.addEventListener('contextmenu',e=>e.preventDefault());
})(window);
