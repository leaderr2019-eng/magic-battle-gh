/* Интеграция с VK Play (браузерные игры): единый аккаунт и платежи.
   Работает только внутри iframe VK Play (когда доступна window.iframeApi из mailru.core.js); на других площадках ничего не делает.
   После готовности: VKP.uid / VKP.nick / VKP.avatar (аккаунт платформы) и VKP.key (ключ для нашего сервера).
   Платежи: VKP.pay(productId) → сервер создаёт заказ и ссылку на платёжное окно, окно открывается поверх игры. */
(function (root) {
  'use strict';
  const cfgOf = () => root.MB_NET_CONFIG || {};
  const VKP = root.VKP = {
    active: false,          // открыты внутри VK Play
    loginStatus: null,      // 0 — не авторизован, 1 — авторизован, не зарегистрирован, 2 — зарегистрирован
    uid: '', nick: '', avatar: '', hash: '', key: '', playerId: '',
    api: null, onPaid: null, ready: null
  };
  let resolveReady; VKP.ready = new Promise(r => { resolveReady = r; });
  const done = () => { try { resolveReady(VKP); } catch (e) { /* */ } };

  const GMRID = cfgOf().vkplayGmrid || 52280;
  const timeout = setTimeout(done, 3000);       // игру не задерживаем дольше 3 секунд, даже если платформа не отвечает (например, на другой площадке)

  async function fetchKey() {
    if (!VKP.uid || !cfgOf().apiUrl) return;
    try {
      const res = await fetch(cfgOf().apiUrl + '/auth/vkplay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: VKP.uid, hash: VKP.hash }) });
      const d = await res.json();
      if (res.ok && d && d.key) { VKP.key = d.key; VKP.playerId = d.playerId; }
      else console.warn('[vkp] /auth/vkplay', res.status, d && d.error);
    } catch (e) { console.warn('[vkp] auth failed', e); }
  }

  function finish() { clearTimeout(timeout); fetchKey().then(done); }

  const callbacks = {
    appid: GMRID,
    getLoginStatusCallback: function (st) {
      if (!st || st.status !== 'ok') { done(); return; }
      VKP.active = true;
      // VK Play-only compositor fallback for unstable GPU layer rendering.
      if (root.MBVkUi) root.MBVkUi.enable();
      else document.documentElement.classList.add('vkplay-ui-safe');                                                                // платформа ответила — мы точно внутри VK Play
      VKP.loginStatus = +st.loginStatus;
      if (VKP.loginStatus === 0) { clearTimeout(timeout); done(); return; }           // гость: играем без аккаунта, войти можно в настройках
      if (VKP.loginStatus === 1) { VKP.api.registerUser(); return; }                     // авторизован на платформе, но не зарегистрирован в игре
      VKP.api.userInfo();
    },
    registerUserCallback: function () { VKP.api.reloadWindow(); },                       // после регистрации нужна перезагрузка, чтобы пришли параметры подписи
    userInfoCallback: function (info) {
      if (!info || info.status !== 'ok' || !info.uid) { clearTimeout(timeout); done(); return; }
      VKP.uid = String(info.uid); VKP.hash = '';
      VKP.api.getAuthToken();                                                              // одноразовый токен: сервер проверит его через GAS и выдаст ключ
    },
    userProfileCallback: function (p) {
      if (p && p.status === 'ok') { VKP.nick = String(p.nick || ''); VKP.avatar = String(p.avatar || ''); }
      finish();
    },
    getAuthTokenCallback: function (t) {
      if (t && t.status === 'ok' && t.hash) { VKP.uid = String(t.uid || VKP.uid); VKP.hash = String(t.hash); }
      else console.warn('[vkp] getAuthToken', t);
      VKP.api.userProfile();
    },
    paymentFrameUrlCallback: function () {},
    paymentReceivedCallback: function () { if (typeof VKP.onPaid === 'function') VKP.onPaid(); },
    paymentWindowClosedCallback: function () { if (typeof VKP.onPaid === 'function') VKP.onPaid(); },
    userConfirmCallback: function () {},
    paymentFrame: function () {},
    getGameInventoryItems: function () {}
  };

  (function handshake() {
    let host = ''; try { host = (document.referrer || '') + ' ' + (root.location.ancestorOrigins ? Array.prototype.join.call(root.location.ancestorOrigins, ' ') : ''); } catch (e) { /* */ }
    if (/pikabu/i.test(host) && !/vkplay/i.test(host)) { clearTimeout(timeout); done(); return; }   // Пикабу: этот модуль не участвует
    if (typeof root.iframeApi !== 'function') { clearTimeout(timeout); done(); return; }   // не в VK Play
    root.iframeApi(callbacks).then(function (api) { VKP.api = api; api.getLoginStatus(); }, function (e) { console.warn('[vkp] iframeApi', e); clearTimeout(timeout); done(); });
  })();

  /** Вход на платформе (откроет окно авторизации и перезагрузит страницу). */
  VKP.login = function () { if (VKP.api) VKP.api.authUser(); };

  /* ---------- Платежи ---------- */
  function apiCall(method, path, body) {
    if(root.MBActiveSession?.enabled && root.MB?.net) return root.MB.net.api(method,path,body,{key:VKP.key,retries:0});
    const init = { method: method, headers: { 'x-player-key': VKP.key } };
    if (body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
    return fetch(cfgOf().apiUrl + path, init).then(r => r.json().then(d => { if (!r.ok) { const e = new Error(d && d.error || 'http_' + r.status); e.code = d && d.error; throw e; } return d; }));
  }
  VKP.canPay = function () { return !!(VKP.active && VKP.uid && VKP.key); };
  VKP.pending = function () { return apiCall('GET', '/pay/pending?playerId=' + encodeURIComponent(VKP.playerId)).then(d => d.list || []); };
  VKP.ack = function (orderId) { return apiCall('POST', '/pay/ack', { playerId: VKP.playerId, orderId: orderId }); };

  /** Показывает платёжное окно поверх игры. Возвращает Promise<{orderId}>; оплата подтверждается через VKP.onPaid / VKP.pending(). */
  VKP.pay = function (productId) {
    return apiCall('POST', '/pay/create', { playerId: VKP.playerId, vkUid: VKP.uid, productId: productId }).then(function (r) {
      const box = document.createElement('div');
      box.id = 'vkp-pay';
      box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;box-sizing:border-box';
      const bar = document.createElement('div');
      bar.style.cssText = 'width:100%;max-width:760px;display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;font:600 15px sans-serif;color:#fff';
      const open = document.createElement('a'); open.textContent = 'Открыть в новой вкладке'; open.href = r.url; open.target = '_blank'; open.rel = 'noopener'; open.style.color = '#9cf';
      const close = document.createElement('button'); close.textContent = 'Закрыть'; close.style.cssText = 'padding:6px 16px;font:700 15px sans-serif;cursor:pointer';
      bar.appendChild(open); bar.appendChild(close);
      const fr = document.createElement('iframe'); fr.src = r.url; fr.allow = 'payment'; fr.style.cssText = 'width:100%;max-width:760px;flex:1;min-height:0;border:0;border-radius:10px;background:#fff';
      box.appendChild(bar); box.appendChild(fr); document.body.appendChild(box);
      let polls = 0;
      const timer = setInterval(function () {                               // окно закрывается само, когда сервер получил уведомление об оплате
        if (++polls > 200) { cleanup(); return; }
        apiCall('GET', '/pay/status?playerId=' + encodeURIComponent(VKP.playerId) + '&orderId=' + encodeURIComponent(r.orderId)).then(function (s) {
          if (s.status !== 'created') { cleanup(); if (typeof VKP.onPaid === 'function') VKP.onPaid(); }
        }).catch(function () { /* повторим */ });
      }, 3000);
      function cleanup() { clearInterval(timer); if (box.parentNode) box.parentNode.removeChild(box); }
      close.onclick = function () { cleanup(); if (typeof VKP.onPaid === 'function') VKP.onPaid(); };
      return { orderId: r.orderId };
    });
  };
})(window);
