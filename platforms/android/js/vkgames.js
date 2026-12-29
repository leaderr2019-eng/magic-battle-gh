/* VK Games (vk.ru/games): единый аккаунт, оплата голосами и реклама с наградой.
   Работает только когда игра открыта внутри ВКонтакте (в адресе есть подписанные параметры запуска vk_app_id + sign и подключён VK Bridge);
   на других площадках ничего не делает (VKG.active === false).

   После готовности (VKG.ready): VKG.uid / VKG.nick / VKG.avatar (профиль ВК), VKG.playerId = vk_<uid> и VKG.key (ключ для нашего сервера;
   сервер выдаёт его только после проверки подписи параметров запуска защищённым ключом игры).
   Платежи: VKG.pay(productId) → окно покупки ВК; оплату подтверждает сервер (уведомление order_status_change), клиент забирает заказ через
   VKG.pending() и подтверждает VKG.ack() — тот же интерфейс, что у VKP (VK Play), поэтому логика выдачи товара в ui.js общая.
   Реклама: VKG.rewarded() → Promise<'ok' | 'no_ads' | 'failed'>; 'ok' означает, что ролик показан и награду можно выдавать. */
(function (root) {
  'use strict';
  const cfgOf = () => root.MB_NET_CONFIG || {};
  let qp; try { qp = new URLSearchParams(root.location.search || ''); } catch (e) { qp = new URLSearchParams(''); }
  const bridge = root.vkBridge || null;

  const VKG = root.VKG = {
    active: !!(bridge && qp.get('vk_app_id') && qp.get('sign')),
    platform: qp.get('vk_platform') || '',
    uid: '', nick: '', avatar: '', key: '', playerId: '',
    ready: null,
    onPaid: null,      // вызывается после успешной оплаты (ui.js забирает заказ и начисляет товар)
    viewHidden: false,
    onHide: null,      // игру свернули / закрыли — остановить звук (требование площадки)
    onShow: null       // игра снова на экране
  };
  let resolveReady; VKG.ready = new Promise(r => { resolveReady = r; });
  const done = () => { try { resolveReady(VKG); } catch (e) { /* */ } };
  if (!VKG.active) { done(); return; }

  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

  /* ---------- Вход ---------- */
  async function login() {
    try {
      // VKWebAppInit вызывается в index.html; ждём его (не дольше 4 с — игру не задерживаем)
      if (root.__vkInit) { try { await withTimeout(root.__vkInit, 4000); } catch (e) { /* продолжаем */ } }
      const res = await withTimeout(fetch(String(cfgOf().apiUrl || '').replace(/\/+$/, '') + '/auth/vk', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ params: String(root.location.search || '').replace(/^\?/, '') })
      }), 60000);                                                                                     // бесплатный Render может «просыпаться» до минуты
      const d = await res.json();
      if (res.ok && d && d.key && d.playerId) { VKG.key = d.key; VKG.playerId = d.playerId; VKG.uid = String(d.playerId).replace(/^vk_/, ''); }
      else console.warn('[vk] /auth/vk', res.status, d && (d.reason || d.error));
    } catch (e) { console.warn('[vk] auth failed', e); }
    if (VKG.uid) {                                                                                    // имя для рейтинга: только имя, без фамилии
      try {
        const u = await withTimeout(bridge.send('VKWebAppGetUserInfo'), 5000);
        if (u) { VKG.nick = String(u.first_name || '').slice(0, 24); VKG.avatar = String(u.photo_200 || u.photo_100 || ''); }
      } catch (e) { /* имя можно ввести в игре */ }
    }
    done();
  }
  login();

  /* ---------- Звук: пауза при сворачивании (VKWebAppViewHide) ---------- */
  try {
    bridge.subscribe(function (e) {
      const t = e && e.detail && e.detail.type;
      if (t === 'VKWebAppViewHide') { VKG.viewHidden=true; if(typeof VKG.onHide==='function')VKG.onHide(); }
      if (t === 'VKWebAppViewRestore') { VKG.viewHidden=false; if(typeof VKG.onShow==='function')VKG.onShow(); }
    });
  } catch (e) { /* */ }

  /* ---------- Платежи ---------- */
  function apiCall(method, path, body) {
    if(root.MBActiveSession?.enabled && root.MB?.net) return root.MB.net.api(method,path,body,{key:VKG.key,retries:0});
    const init = { method: method, headers: { 'x-player-key': VKG.key } };
    if (body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
    return fetch(String(cfgOf().apiUrl || '').replace(/\/+$/, '') + path, init).then(r => r.json().then(d => { if (!r.ok) { const e = new Error(d && d.error || 'http_' + r.status); e.code = d && d.error; throw e; } return d; }));
  }
  /** Окно покупки ВК поддерживается не везде (по документации — Android, мобильная и полная версии сайта; на iOS нет). Недоступное прячем/блокируем. */
  VKG.platformPay = function () {
    try { return !!bridge.supports('VKWebAppShowOrderBox') && !/^mobile_(iphone|ipad)/.test(VKG.platform); } catch (e) { return false; }
  };
  VKG.canPay = function () { return !!(VKG.active && VKG.uid && VKG.key && VKG.platformPay()); };
  VKG.pending = function () { return apiCall('GET', '/pay/pending?playerId=' + encodeURIComponent(VKG.playerId)).then(d => d.list || []); };
  VKG.ack = function (orderId) { return apiCall('POST', '/pay/ack', { playerId: VKG.playerId, orderId: orderId }); };

  /** Открывает окно покупки. productId — идентификатор товара (тот же, что в каталоге сервера: gems_550, hero_archer …).
   *  Цену и название окну сообщает сервер (get_item), клиенту цену доверять нельзя. Reject с code 'cancelled' — игрок закрыл окно. */
  VKG.pay = function (productId) {
    if (!VKG.canPay()) { const e = new Error('unsupported'); e.code = 'unsupported'; return Promise.reject(e); }
    return bridge.send('VKWebAppShowOrderBox', { type: 'item', item: String(productId) }).then(function (d) {
      const success = !!(d && d.success);
      if (success && typeof VKG.onPaid === 'function') VKG.onPaid();
      return { success: success, orderId: d && d.order_id };
    }).catch(function (e) {
      const code = e && e.error_data && e.error_data.error_code;
      const err = new Error((e && e.error_data && e.error_data.error_reason) || (e && e.message) || 'bridge_error');
      err.code = (code === 4 || /denied|cancel/i.test(err.message)) ? 'cancelled' : 'bridge_error';   // 4 — пользователь отказался
      err.data = e; throw err;
    });
  };

  /* ---------- Реклама ---------- */
  let lastPreload = 0, adBusy = false;
  /** Заранее просит у ВК ролик (Bridge кэширует его на устройстве), чтобы кнопка «Смотреть» не ждала. Не чаще раза в 20 с. */
  VKG.preloadAds = function () {
    if (Date.now() - lastPreload < 20000) return;
    lastPreload = Date.now();
    bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(function () { /* нет сети — проверим при показе */ });
  };
  /** Ролик с наградой. Вызывать только по нажатию кнопки игроком; награда должна быть названа на кнопке/карточке.
   *  Сначала обязательная проверка VKWebAppCheckNativeAds, затем показ. Один вызов — не более одного ролика. */
  VKG.rewarded = function () {
    if (adBusy) return Promise.resolve('busy');
    adBusy = true;
    const check = () => bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).then(c => !!(c && c.result));
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    // Первая проверка сама запрашивает ролик у ВК и может вернуть «нет», пока он грузится, — повторяем до 3 раз с паузой 2 с
    const waitReady = async () => { for (let i = 0; i < 3; i++) { if (await check()) return true; if (i < 2) await sleep(2000); } return false; };
    return waitReady().then(function (ready) {
      if (!ready) return 'no_ads';
      return bridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' }).then(function (d) { return d && d.result ? 'ok' : 'failed'; });
    }).catch(function (e) { console.warn('[vk] ads', e); return 'failed'; }).then(function (r) { adBusy = false; lastPreload = 0; return r; });
  };
})(window);
