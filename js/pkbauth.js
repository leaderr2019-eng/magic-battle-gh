/* Пикабу: не используем локальный ключ при ошибке авторизации. */
(function(root){
  'use strict';
  const P = root.PKBAUTH = {expected: !!root.__pkbExpected, id:'', key:'', guest:false, error:'', ready:null};
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  async function bounded(fn, ms){ let timer; try { return await Promise.race([Promise.resolve().then(fn),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),ms);})]); } finally {clearTimeout(timer);} }
  P.ready = (async()=>{
    if(!P.expected) return P;
    for(let i=0;i<4;i++){
      try {
        for(let n=0;n<30 && !root.__pkbSdk;n++){if(root.PkbSDK && root.__pkbSdkReady) root.__pkbSdkReady(); await sleep(500);}
        const sdk=root.__pkbSdk;
        if(!sdk) throw new Error('sdk_timeout');
        const signedData=await bounded(()=>sdk.player.getSignedData(),12000);
        const ctrl=new AbortController(); const timer=setTimeout(()=>ctrl.abort(),55000);
        let res,d; try {res=await fetch(root.MB_NET_CONFIG.apiUrl.replace(/\/+$/,'')+'/auth/pikabu',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({signedData}),signal:ctrl.signal});d=await res.json();} finally{clearTimeout(timer);}
        if(!res.ok || !d.playerId || (!d.key && !d.guest)) throw new Error(d.error || 'auth_failed');
        P.id=String(d.playerId); P.key=String(d.key||''); P.guest=d.guest===true; P.error=''; return P;
      } catch(e){P.error=String(e.message||'auth_failed'); console.warn('[pkb] authorization:',P.error); if(i<3) await sleep(1500*(i+1));}
    }
    return P;
  })();
})(window);
