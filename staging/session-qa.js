/* Dedicated web manual QA login; no platform or live credentials. */
(function(){
  'use strict';
  const cfg=window.MB_NET_CONFIG;
  if(!cfg?.activeSessionPilot||cfg.sessionQa!==true)return;
  const url=cfg.apiUrl, codeKey='astoria_session_qa_access';
  const valid=/^https:\/\/astoria-session-qa-server(?:-[a-z0-9]+)?\.onrender\.com$/.test(url);
  if(!valid)throw Error('QA API configuration not isolated');
  window.MB_SESSION_QA_READY=new Promise(resolve=>{
    const overlay=document.createElement('div');
    overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(13,9,6,.94);font:500 16px Fira Sans,system-ui;color:#fff4d8';
    const panel=document.createElement('form');panel.style.cssText='box-sizing:border-box;width:100%;max-width:420px;padding:24px;border:2px solid #ba9142;border-radius:16px;background:#302016;text-align:center;box-shadow:0 12px 50px #0008;';
    const h=document.createElement('h2');h.textContent='Тест игровой сессии';h.style.cssText='color:#f7d58d;margin:0 0 14px;font-size:23px';panel.append(h);
    const p=document.createElement('p');p.textContent='Введи один и тот же тестовый код на двух устройствах. Настоящие аккаунты и платежи не используются.';p.style.cssText='line-height:1.55;margin:0 0 16px';panel.append(p);
    const input=document.createElement('input');Object.assign(input,{type:'password',placeholder:'Тестовый код',autocomplete:'off',required:true,spellcheck:false});input.setAttribute('aria-label','Тестовый код');input.style.cssText='box-sizing:border-box;width:100%;padding:12px;border:1px solid #b68b46;border-radius:8px;background:#20150f;color:#fff;font-size:16px';panel.append(input);
    const btn=document.createElement('button');btn.type='submit';btn.textContent='Войти в тестовую игру';btn.style.cssText='display:block;width:100%;margin-top:12px;padding:12px;background:#805a30;color:#fff4d8;border:2px solid #d5a74e;border-radius:9px;font:700 16px system-ui;cursor:pointer';panel.append(btn);
    const msg=document.createElement('p');msg.setAttribute('role','status');msg.style.cssText='min-height:20px;color:#edc66b;margin:12px 0 0;font-size:14px';panel.append(msg);overlay.append(panel);document.body.append(overlay);
    let busy=false;
    async function login(code){
      if(busy)return;busy=true;btn.disabled=true;input.disabled=true;msg.textContent='Подключаем тестовый сервер…';
      try{
        const r=await fetch(url+'/qa/session/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code}),cache:'no-store',signal:AbortSignal.timeout(60000)});
        const d=await r.json();if(!r.ok||!d.ok||d.playerId!=='plr_sessionpilot'||!d.cloudKey)throw Error(d.error||'qa_login_failed');
        // Only a QA test code lives in this tab; auth/identity are never placed in the repository or URL.
        try{sessionStorage.setItem(codeKey,code);}catch{throw Error('qa_storage_unavailable');}
        overlay.remove();resolve(d);
      }catch(e){try{sessionStorage.removeItem(codeKey);}catch{}msg.textContent=e.message==='invalid_qa_code'?'Неверный тестовый код.':'Не удалось подключиться. Подожди немного и повтори вход.';busy=false;btn.disabled=false;input.disabled=false;input.focus();}
    }
    panel.addEventListener('submit',e=>{e.preventDefault();void login(input.value.trim());});
    try{const prior=sessionStorage.getItem(codeKey);if(prior){input.value=prior;void login(prior);}else input.focus();}catch{msg.textContent='Разреши хранение данных вкладки.';}
  });
})();
