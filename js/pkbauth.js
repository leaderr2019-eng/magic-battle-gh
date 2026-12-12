/* Пикабу Игры: единый аккаунт. Берёт у SDK подписанные данные игрока (sdk.player.getSignedData()), отправляет их на наш сервер,
   сервер проверяет подпись и выдаёт ключ игрока, одинаковый на всех устройствах. Гости и другие площадки не затрагиваются.
   После готовности: PKBAUTH.id (id игрока) и PKBAUTH.key (ключ для нашего сервера). */
(function (root) {
  'use strict';
  const PKB = root.PKBAUTH = { expected: false, id: '', key: '', ready: null };
  let resolveReady; PKB.ready = new Promise(r => { resolveReady = r; });
  const done = () => { try { resolveReady(PKB); } catch (e) { /* */ } };

  // то же условие, по которому index.html подключает SDK Пикабу
  PKB.expected = (location.hostname.indexOf('pikabu') >= 0) || ((document.referrer || '').indexOf('pikabu') >= 0);
  if (!PKB.expected) { done(); return; }

  const cfg = root.MB_NET_CONFIG || {};
  const started = Date.now();
  async function run(sdk) {
    try {
      if (!sdk.player || typeof sdk.player.getSignedData !== 'function' || !cfg.apiUrl) { done(); return; }
      const signedData = await sdk.player.getSignedData();
      const res = await fetch(cfg.apiUrl + '/auth/pikabu', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signedData: signedData }) });
      const d = await res.json();
      if (res.ok && d && d.key) { PKB.id = String(d.playerId || ''); PKB.key = String(d.key); }
      else if (!(res.ok && d && d.guest)) console.warn('[pkb] /auth/pikabu', res.status, d && d.error);
    } catch (e) { console.warn('[pkb] auth failed', e); }
    done();
  }
  (function wait() {
    const sdk = root.PikabuSDK || root.__pkbSdk;
    if (sdk) { run(sdk); return; }
    if (Date.now() - started > 5000) { done(); return; }                // SDK так и не появился — играем как раньше
    setTimeout(wait, 100);
  })();
})(window);
