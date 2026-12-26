/* Пикабу: не используем локальный ключ при ошибке авторизации. */
(function(root){
  'use strict';
  const P = root.PKBAUTH = {expected: !!root.__pkbExpected, id:'', key:'', guest:false, error:'', ready:null};
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  async function bounded(fn, ms){ let timer; try { return await Promise.race([Promise.resolve().then(fn),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),ms);})]); } finally {clearTimeout(timer);} }
  // Receipts are only for owner notifications. They do not award any rewards.
  const queueKey='astoria-pikabu-telegram-v1';
  const marker='astoria-notify-v1';
  let pending=[];
  try {const saved=JSON.parse(localStorage.getItem(queueKey)||'[]');if(Array.isArray(saved))pending=saved.filter(x=>typeof x==='string'&&x.length<=4000);} catch {}
  const persistQueue=()=>{try{localStorage.setItem(queueKey,JSON.stringify(pending));}catch{}};
  let flushing=false;
  async function flush(){
    if(flushing||!pending.length)return;
    flushing=true;
    try{
      while(pending.length){
        const id=pending[0],ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
        try{
          const res=await fetch(root.MB_NET_CONFIG.apiUrl.replace(/\/+$/,'')+'/pikabu/purchase-notify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({signedData:id}),signal:ctrl.signal});
          if(!res.ok&&res.status!==403)break;
          if(res.ok&&!(await res.json()).ok)break;
          pending.shift();persistQueue();
        }catch{break;}finally{clearTimeout(timer);}
      }
    }finally{flushing=false;}
  }
  async function recordPurchase(purchase){
    if(!purchase||typeof purchase.getSignedData!=='function')return;
    try{
      const data=await bounded(()=>purchase.getSignedData(),5000);
      if(typeof data==='string'&&data.length<=4000&&!pending.includes(data)){pending.push(data);persistQueue();}
      void flush();
    }catch{}
  }
  P.recordPurchase=recordPurchase;
  P.purchaseNotificationMarker=marker;
  async function recoverReceipts(){
    const sdk=root.PikabuSDK||root.__pkbSdk;
    if(!sdk?.store||typeof sdk.store.getPurchases!=='function')return;
    try{
      const purchases=await bounded(()=>sdk.store.getPurchases(),10000);
      for(const p of purchases||[])if(p.developerPayload===marker)await recordPurchase(p);
    }catch{}
  }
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
  if(P.expected){
    P.ready.then(()=>{void flush();void recoverReceipts();});
    setInterval(flush,15000);
    root.addEventListener('online',()=>{void flush();void recoverReceipts();});
  }
})(window);
