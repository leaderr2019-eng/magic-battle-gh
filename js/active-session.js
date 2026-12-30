/* One active session, negotiated rollout. Tokens are generated per document and never stored in localStorage. */
(function(root){
  'use strict';
  const cfg=root.MB_NET_CONFIG||{}, strict=cfg.activeSessionPilot===true;
  const negotiated=cfg.activeSessionMode==='negotiated', enabled=strict||negotiated;
  const state={status:enabled?'starting':'off',id:'',required:false,generation:null};
  let token='', key='', timer=0, inFlight=null, stopped=false, previousGeneration=null, pendingGeneration=null;
  let previousResume=null, autoGeneration=null, lease=null;
  const resumeKey=()=> 'mb_active_session_resume_v1_'+state.id;
  // A generation is a non-secret resume hint, not a session credential.  The
  // actual token stays in memory. An exclusive browser lock prevents a cloned
  // sessionStorage (e.g. Duplicate tab) from silently taking over a live tab.
  function releaseLease(){if(lease){lease.release();lease=null;}}
  async function acquireLease(gen){
    if(lease?.generation===gen)return true;
    const locks=root.navigator?.locks;
    if(!locks||typeof locks.request!=='function')return false;
    return new Promise(resolve=>{
      try{
        const pending=locks.request('mb-active-session:'+state.id+':'+gen,{mode:'exclusive',ifAvailable:true},lock=>{
          if(!lock){resolve(false);return;}
          if(stopped){resolve(false);return;}
          releaseLease();
          return new Promise(release=>{lease={generation:gen,release};resolve(true);});
        });
        Promise.resolve(pending).catch(()=>resolve(false));
      }catch{resolve(false);}
    });
  }
  function readResume(){try{return root.sessionStorage.getItem(resumeKey())||null;}catch{return null;}}
  function clearResume(){try{root.sessionStorage.removeItem(resumeKey());}catch{}}
  function saveResume(gen){try{root.sessionStorage.setItem(resumeKey(),gen);}catch{}}
  async function establishResume(gen){
    // Persist only after the new generation owns the browser lock.
    clearResume();
    if(await acquireLease(gen))saveResume(gen);else releaseLease();
  }
  const markerKey=()=> 'mb_active_session_generation_'+state.id;
  function sameLocalGeneration(){try{const v=root.localStorage.getItem(markerKey());return !v||v===state.generation;}catch{return true;}}
  function markGeneration(){try{root.localStorage.setItem(markerKey(),state.generation);}catch{}}
  function reloadHint(){try{const st=root.sessionStorage, k=markerKey(), v=st.getItem(k);st.setItem(k,v||'');return v||null;}catch{throw error('session_storage_unavailable');}}
  function storeHint(){try{root.sessionStorage.setItem(markerKey(),state.generation);}catch{throw error('session_storage_unavailable');}}
  function continueHere(){try{root.sessionStorage.removeItem(markerKey());clearResume();releaseLease();return true;}catch{return false;}}
  const sessionCodes=new Set(['session_required','session_replaced','session_conflict','session_busy','session_storage_unavailable','session_confirmation_required','session_upgrade_required']);
  const revokedCodes=new Set(['session_required','session_replaced','session_conflict']);
  const apiBase=()=>String(cfg.apiUrl||'').replace(/\/+$/,'');
  function error(code, data){const e=new Error(code);e.code=code;e.data=data;return e;}
  function emit(){if(typeof session.onChange==='function')session.onChange({...state});}
  function set(status){if(state.status!==status){state.status=status;emit();}}
  function makeToken(){const bytes=new Uint8Array(32);root.crypto.getRandomValues(bytes);return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');}
  async function rpc(action,generation){
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),action==='start-confirmed'?55000:12000);
    try{
      const r=await fetch(apiBase()+'/session/'+action,{method:'POST',headers:{'Content-Type':'application/json','x-player-key':key,'x-game-session':token},body:JSON.stringify({playerId:state.id,...(generation?{generation,confirmed:true}: {}),...(action==='start-confirmed'&&negotiated?{bootstrap:true,rollout:2}:{})}),signal:ctrl.signal,cache:'no-store'});
      let d;try{d=await r.json();}catch{throw error('session_storage_unavailable');}
      if(!r.ok)throw error(d?.error||'session_storage_unavailable',d);
      if(d?.ok!==true||typeof d.required!=='boolean')throw error('session_storage_unavailable');
      return d;
    }finally{clearTimeout(timeout);}
  }
  function revoke(){stopped=true;clearResume();releaseLease();clearInterval(timer);set('replaced');}
  function requireResync(){stopped=true;clearInterval(timer);set('resync');}
  async function claim(id,cloudKey,confirmGeneration=null){
    if(!enabled)return {required:false};
    if(stopped)throw error('session_replaced');
    if(state.id&&state.id!==id){revoke();throw error('session_replaced');}
    if(!id||!cloudKey||!apiBase())throw error('session_auth_required');
    state.id=id; key=cloudKey; if(!token){previousGeneration=reloadHint();previousResume=readResume();token=makeToken();}
    if(confirmGeneration!==null&&confirmGeneration!==pendingGeneration)throw error('session_confirmation_required');
    set('starting');
    try{
      // Distinct endpoint fails closed against servers that still auto-takeover.
      let res;
      try{res=await rpc('start-confirmed',confirmGeneration||autoGeneration);}
      catch(e){
        const gen=e.data?.generation;
        // Only a previously admitted upgraded tab may silently resume the
        // exact same generation, and only when its old browser lease is free.
        // Never auto-confirm a stale prompt or a different device's session.
        if(e.code!=='session_confirmation_required'||confirmGeneration!==null||autoGeneration||
           !previousGeneration||previousResume!==previousGeneration||gen!==previousGeneration||
           !await acquireLease(gen))throw e;
        autoGeneration=gen;
        res=await rpc('start-confirmed',gen);
      }
      if(!res.required){
        // Only an explicit session-aware API reply allows legacy operation.
        // Never downgrade a previously admitted or previously seen generation.
        if(strict||state.required||previousGeneration)throw error('session_not_enabled');
        state.required=false;state.generation=null;set('off');return res;
      }
      if(typeof res.generation!=='string'||!res.generation)throw error('session_storage_unavailable');
      state.required=true;state.generation=res.generation;pendingGeneration=null;autoGeneration=null;
      storeHint();markGeneration();await establishResume(res.generation);set('loading');return res;
    }catch(e){
      if(e.code==='session_confirmation_required'){
        const gen=e.data?.generation;
        if(typeof gen!=='string'||!gen){set('unavailable');throw error('session_storage_unavailable');}
        if(previousGeneration&&previousGeneration!==gen&&confirmGeneration===null){revoke();throw error('session_replaced');}
        autoGeneration=null;releaseLease();
        pendingGeneration=gen;set('confirmation');
      }else if(revokedCodes.has(e.code))revoke();else if(e.code==='session_busy')set('busy');else set('unavailable');
      throw e;
    }
  }
  async function ready(){
    if(!state.required||stopped)return false;
    try{const r=await rpc('check');if(!r.required)throw error('session_replaced');markGeneration();}
    catch(e){if(revokedCodes.has(e.code))revoke();else set('unavailable');throw e;}
    set('active');clearInterval(timer);timer=setInterval(check,10000);return true;
  }
  async function check(){
    if(!state.required||stopped||!['active','uncertain'].includes(state.status))return false;
    if(inFlight)return inFlight;
    inFlight=(async()=>{
      try{const r=await rpc('check');if(!r.required){revoke();return false;}if(!stopped){markGeneration();set('active');}return !stopped;}
      catch(e){if(revokedCodes.has(e.code)||e.code==='bad_key'||e.code==='account_banned'||e.code==='auth_required')revoke();else if(!stopped)set('uncertain');return false;}
      finally{inFlight=null;}
    })();
    return inFlight;
  }
  function observe(code){
    if(stopped)return;
    if(!state.required){
      // A newer tab enrolled this account while the current upgraded client
      // was still in compatibility mode. Stop instead of playing offline.
      if(state.id&&code==='session_required')revoke();
      return;
    }
    if(revokedCodes.has(code)||code==='bad_key'||code==='account_banned')revoke();
    else if(code==='session_storage_unavailable')set('uncertain');
  }
  function headers(id){
    if(!enabled||state.status==='off')return {};
    if(!id||id!==state.id)throw error('session_account_changed');
    if(!sameLocalGeneration()){set('uncertain');void check();throw error('session_unavailable');}
    if(!['active','loading'].includes(state.status))throw error(state.status==='replaced'?'session_replaced':'session_unavailable');
    return {'x-game-session':token};
  }
  const session=root.MBActiveSession={enabled,strict,negotiated,state,claim,ready,check,observe,headers,revoke,requireResync,continueHere,
    decline(){if(state.status!=='confirmation'||state.required)return false;pendingGeneration=null;stopped=true;clearResume();releaseLease();clearInterval(timer);set('declined');return true;},
    skipGuest(){if(state.id||state.required)throw error('session_account_changed');set('off');},
    onChange:null,blocked:()=>enabled&&(!['off','active'].includes(state.status)||(state.required&&!sameLocalGeneration())),
    canPersist:()=>!session.blocked(),isPilot:()=>state.required,
    isSessionError:code=>sessionCodes.has(code)||['session_unavailable','session_account_changed'].includes(code)};
  // BFCache/foreground check: never blindly re-claim or send a pending write.
  if(enabled){
    const recheck=()=>{if(state.required&&!stopped&&['active','uncertain'].includes(state.status)){set('uncertain');void check();}};
    if(root.document)root.document.addEventListener('visibilitychange',()=>{if(!root.document.hidden)recheck();});
    root.addEventListener('pageshow',e=>{if(e.persisted)recheck();});
    root.addEventListener('online',recheck);
    root.addEventListener('storage',e=>{if(state.required&&e.key===markerKey()&&e.newValue!==state.generation)recheck();});
    root.addEventListener('offline',()=>{if(state.required&&!stopped)set('uncertain');});
  }
})(typeof window==='object'?window:globalThis);
