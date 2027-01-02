/* Magic Battle — сетевой слой, SDK-адаптер и синхронизация клана в реальном времени. */
(function (root) {
  'use strict';
  const MB = root.MB = root.MB || {};

  const session = root.MBActiveSession;
  const cfg = Object.assign({
    mode: 'auto',          // 'auto' | 'local' | 'remote'
    apiUrl: '',            // например 'https://your-clan-api.example.com'
    wsUrl: '',             // например 'wss://your-clan-api.example.com/ws'
    pollMs: 4000,          // резервный опрос состояния клана (мс)
    sharedClanId: 'global_astoria_clan', // общий клан всех игроков на площадке (или конкретный clanId)
    allowGuests: false     // true = можно кланы/рейтинг без SDK площадки (для тестов)
  }, root.MB_NET_CONFIG || {});

  const bc = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('mb_clan_sync_v1') : null;

  function randomKey() {
    try { const a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, b => ('0' + b.toString(16)).slice(-2)).join(''); }
    catch (e) { return (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 24); }
  }
  function uid(prefix) {
    return (prefix || 'tx') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- Валидация подлинности аккаунтов ---------- */
  // Источники ID: platform (SDK площадки) — доверенный; guest (локальный plr_*) — не для рейтинга/кланов на площадке
  const AUTH = {
    // Локальные/гостевые ID, сгенерированные клиентом
    guestIdRe: /^(plr_|tx_|m_\d+_)/i,
    // Запрещённые/тестовые префиксы и имена
    bannedIdRe: /^(bot_|npc_|test_|fake_|dummy_)/i,
    bannedNameRe: /^(bot|npc|test|admin|null|undefined|guest|гость)$/i,
    // Допустимый ID: 2–64 символа, буквы/цифры/_-:.@
    idRe: /^[A-Za-z0-9_.:\-@]{2,64}$/,
    nameMax: 24
  };

  function getPlatformSdk() {
    return root.PikabuSDK || root.GameSDK || root.YandexGamesSDK || null;
  }

  function sanitizeName(raw) {
    let n = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f<>&"'`]/g, '').trim();
    n = n.replace(/\s+/g, ' ').slice(0, AUTH.nameMax);
    return n;
  }

  function isGuestId(id) {
    return !id || AUTH.guestIdRe.test(String(id));
  }

  function isBannedId(id) {
    return !id || AUTH.bannedIdRe.test(String(id));
  }

  function isValidIdFormat(id) {
    return typeof id === 'string' && AUTH.idRe.test(id) && !isBannedId(id);
  }

  function isValidDisplayName(name) {
    const n = sanitizeName(name);
    if (!n || n.length < 2) return false;
    if (AUTH.bannedNameRe.test(n)) return false;
    return true;
  }

  // Читает игрока из SDK площадки (если доступен)
  function readSdkPlayer() {
    const pkb = root.PKBAUTH;
    if (pkb && pkb.expected && pkb.key) { const p = (root.PikabuSDK || {}).player || {}; return {id:pkb.id, name:sanitizeName(p.name || p.displayName || ''), avatar:p.avatar || '', source:'sdk'}; }
    // VK Play: аккаунт платформы (js/vkplay.js). id вида vkp_<uid> одинаков на всех устройствах игрока.
    try {
      const v = root.VKP;
      if (v && v.key && v.playerId === 'vkp_' + v.uid) return { id: v.playerId, name: sanitizeName(v.nick || ''), avatar: v.avatar || '', source: 'sdk' };
    } catch (e) { /* */ }
    // VK Games: аккаунт ВКонтакте (js/vkgames.js), подтверждён сервером по подписи параметров запуска. id вида vk_<uid>.
    try {
      const g = root.VKG;
      if (g && g.active && g.uid) return { id: 'vk_' + g.uid, name: sanitizeName(g.nick || ''), avatar: g.avatar || '', source: 'sdk' };
    } catch (e) { /* */ }
    const sdk = getPlatformSdk();
    if (!sdk) return null;
    try {
      if (typeof sdk.getPlayer === 'function') {
        const p = sdk.getPlayer();
        if (p && (p.id || p.uid || p.userId)) {
          return {
            id: String(p.id || p.uid || p.userId),
            name: sanitizeName(p.name || p.displayName || p.nickname || ''),
            avatar: p.avatar || p.photo || '',
            source: 'sdk'
          };
        }
      }
      if (sdk.player && (sdk.player.id || sdk.player.uid)) {
        return {
          id: String(sdk.player.id || sdk.player.uid),
          name: sanitizeName(sdk.player.name || sdk.player.displayName || ''),
          avatar: sdk.player.avatar || '',
          source: 'sdk'
        };
      }
    } catch (e) { /* SDK недоступен */ }
    return null;
  }

  /**
   * Проверка подлинности аккаунта.
   * verified = true только если ID пришёл с площадки (SDK) или уже помечен как platform.
   * guest/local — можно играть офлайн, но не попадают в общий рейтинг/кланы как «реальные».
   */
  function validateAccount(save, opts) {
    opts = opts || {};
    const sdkPlayer = readSdkPlayer();
    let id = '';
    let name = '';
    let source = 'guest';
    let verified = false;
    const reasons = [];

    if (sdkPlayer && isValidIdFormat(sdkPlayer.id) && !isGuestId(sdkPlayer.id)) {
      id = sdkPlayer.id;
      name = sdkPlayer.name || sanitizeName(save && save.name) || 'Игрок';
      source = 'platform';
      verified = true;
    } else if (save && save.playerId && isValidIdFormat(save.playerId) && !isGuestId(save.playerId) && save.authSource === 'platform') {
      // Ранее подтверждённый platform-ID (SDK был, сейчас недоступен — доверяем сохранённому флагу)
      id = String(save.playerId);
      name = sanitizeName(save.name) || 'Игрок';
      source = 'platform';
      verified = true;
      reasons.push('sdk_unavailable_cached');
    } else {
      // Гостевой режим: стабильный локальный ID
      id = (save && save.playerId && isValidIdFormat(save.playerId)) ? String(save.playerId) : uid('plr');
      if (!isValidIdFormat(id) || isGuestId(id) === false && isBannedId(id)) {
        id = uid('plr');
      }
      name = sanitizeName(save && save.name) || 'Игрок';
      source = 'guest';
      verified = false;
      if (!getPlatformSdk()) reasons.push('no_sdk');
      else reasons.push('sdk_no_player');
    }

    if (!isValidIdFormat(id)) {
      reasons.push('bad_id_format');
      verified = false;
    }
    if (isBannedId(id)) {
      reasons.push('banned_id');
      verified = false;
    }
    if (!isValidDisplayName(name)) {
      name = verified ? ('Игрок_' + id.slice(-4)) : 'Игрок';
      reasons.push('name_sanitized');
    }

    // Требование платформы (для сетевых действий)
    if (opts.requirePlatform && !verified) {
      return {
        ok: false,
        verified: false,
        source: source,
        id: id,
        name: name,
        reasons: reasons.concat(['platform_required']),
        error: 'Требуется вход через аккаунт площадки'
      };
    }

    return {
      ok: true,
      verified: verified,
      source: source,
      id: id,
      name: name,
      reasons: reasons,
      error: null
    };
  }

  // Фильтр участников/записей рейтинга: только валидные ID, без гостевых и забаненных префиксов
  function isAuthenticPlayerEntry(entry) {
    if (!entry || !entry.id) return false;
    const id = String(entry.id);
    if (!isValidIdFormat(id)) return false;
    if (isBannedId(id)) return false;
    if (isGuestId(id) && !cfg.allowGuests) return false;
    if (entry.name && AUTH.bannedNameRe.test(sanitizeName(entry.name))) return false;
    return true;
  }

  // On a confirmed VK Play identity change, never relabel another platform account's save.
  // The UI performs this before any network/cloud activity and supplies storage/normalization.
  // The transfer endpoint validates both identities; never relabel a progressed
  // guest snapshot locally once server ownership is enabled.
  async function transferGuestToVkPlay(save, id, key, hooks, caps) {
    if (!caps.guestMigration) throw Error('guest_migration_unavailable');
    const previous=save.playerId;
    if (!/^plr_[a-z0-9]+_[a-z0-9]+$/i.test(previous || '') || typeof save.cloudKey!=='string' || save.cloudKey.length<16)
      throw Error('guest_migration_review_required');
    if (!hooks.confirmGuest) throw Error('guest_migration_review_required');
    if (!await hooks.confirmGuest()) return hooks.fresh();
    // Only migrate a committed, current snapshot; never discard offline progress.
    // Cloud saves with special/financial state are checked by the server.
    const source=await cloudGet(previous,save.cloudKey);
    if(!source.found || source.data?.playerId!==previous || !Number.isSafeInteger(source.rev) ||
       source.score!==progressScore(save) || !Number.isFinite(Number(save._ts)) || Number(save._ts)<=0 || Number(save._ts)!==Number(source.data._ts))
      throw Error('guest_migration_review_required');
    if(root.VKP?.playerId!==id || root.VKP?.key!==key) throw Error('vkplay_account_changed');
    let result;
    try{
      result=await api('POST','/account/migrate-guest',{playerId:id,sourceId:previous,sourceKey:save.cloudKey,sourceRev:source.rev},{key,retries:0,timeoutMs:40000});
    }catch(e){
      if(e.code!=='target_already_exists')throw e;
      const target=await cloudGet(id,key);
      if(!target.found)throw e;
      result={save:target};
    }
    const data=result?.save?.data;
    if(data?.playerId!==id || data._mbSaveOwner?.id!==id || !data._mbSaveOwner.token)throw Error('vkplay_save_identity_mismatch');
    const next=hooks.normalize(data);
    if(!next)throw Error('vkplay_invalid_cloud_save');
    return next;
  }
  async function prepareVkPlayAccount(save, hooks) {
    const vk = root.VKP;
    if (!vk?.key || vk.playerId !== 'vkp_' + vk.uid) return save;
    const id = vk.playerId, key = vk.key;
    if (save.playerId === id) { if(save._mbSaveOwner && save._mbSaveOwner.id!==id)throw Error('vkplay_save_identity_mismatch'); return Object.assign(save, {cloudKey: key, authSource: 'platform', authVerified: true}); }
    const previous = save.playerId;
    if (previous) hooks.backup(previous, save);
    // Do not upload until the target account's existing cloud state has been checked.
    const remote = await cloudGet(id, key);
    let next;
    if (remote.found) {
      if (!remote.data || (remote.data.playerId && remote.data.playerId !== id)) throw Error('vkplay_save_identity_mismatch');
      next = hooks.normalize(remote.data);
      if (!next) throw Error('vkplay_invalid_cloud_save');
    } else {
      if (previous && !isGuestId(previous)) {
        const cached = hooks.readBackup(id);
        next = cached && cached.playerId === id ? cached : hooks.fresh();
      } else if(previous) {
        let caps=null;
        try{caps=await api('GET','/account/identity-capabilities',undefined,{key,retries:0});}
        catch(e){if(e.status!==404)throw e;}
        if(caps?.ownerMode==='enforce-vkplay') next=await transferGuestToVkPlay(save,id,key,hooks,caps);
        else if(save._mbSaveOwner) throw Error('guest_migration_unavailable');
        else next=save; // legacy server fallback before ownership is enabled
      } else {
        // An old local save may predate account IDs. Never silently discard it.
        if(save._mbSaveOwner || progressScore(save)>35){
          hooks.backup('unassigned',save);
          throw Error('guest_migration_review_required');
        }
        next=save;
      }
    }
    if (root.VKP?.playerId !== id || root.VKP?.key !== key) throw Error('vkplay_account_changed');
    if(next._mbSaveOwner && next._mbSaveOwner.id!==id)throw Error('vkplay_save_identity_mismatch');
    Object.assign(next, { playerId: id, cloudKey: key, authSource: 'platform', authVerified: true });
    if ((!next.name || next.name === 'Игрок') && vk.nick) next.name = sanitizeName(vk.nick);
    return next;
  }

  // Адаптер профиля игрока: SDK площадки → доверенный ID; иначе гость.
  function resolvePlayerProfile(save) {
    const v = validateAccount(save || {});
    if(session?.isPilot() && session.state.id!==v.id){session.revoke();throw Object.assign(new Error('session_account_changed'),{code:'session_account_changed'});}
    if (save) {
      if (save.playerId && save.playerId !== v.id && !isGuestId(save.playerId) && (/^vkp_/.test(save.playerId) || /^vkp_/.test(v.id))) {
        throw Object.assign(new Error('vkplay_account_changed'), {code:'vkplay_account_changed'});
      }
      // Аккаунт VK Play: ключ выдаёт сервер и он одинаков на всех устройствах игрока (иначе прогресс не переходит между устройствами)
      if (platformKey(v.id)) save.cloudKey = platformKey(v.id);
      else if (!save.cloudKey) save.cloudKey = randomKey();
      save.playerId = v.id;
      save.authSource = v.source;
      save.authVerified = !!v.verified;
      if (v.verified && v.name && (!save.name || save.name === 'Игрок')) {
        save.name = v.name;
      }
    }
    return {
      id: v.id,
      name: (save && save.name) || v.name || 'Игрок',
      power: MB.accountPower ? MB.accountPower(save) : 0,
      level: MB.accountLevel ? MB.accountLevel(save) : 1,
      verified: v.verified,
      source: v.source
    };
  }

  function isRemoteEnabled() {
    if (cfg.mode === 'local') return false;
    return Boolean(cfg.apiUrl || cfg.wsUrl);
  }

  // Применяет серверный снимок клана к локальному объекту clan и сохраняет его
  function applyServerClanSnapshot(save, snap, persistFn) {
    if (session?.blocked())return null;
    if (!snap || typeof snap !== 'object') return null;
    const c = MB.ensureClan(save) || MB.mkClan(save, snap.name || 'Астория', false, snap.lvl || 1);
    if (snap.name && !snap.name.startsWith('clan_') && snap.name !== 'Astoria' && snap.name !== 'Астория') c.name = String(snap.name).slice(0, MB.CLAN_NAME_MAX || 20);
    if (typeof snap.lvl === 'number') c.lvl = Math.max(1, snap.lvl);
    if (typeof snap.exp === 'number') c.exp = Math.max(0, snap.exp);
    if (typeof snap.pts === 'number') c.pts = Math.max(0, snap.pts);
    if (typeof snap.bossWeek === 'string') c.bossWeek=snap.bossWeek;
    if (typeof snap.bossHp === 'number') c.bossHp = Math.max(0, snap.bossHp);
    if (typeof snap.bossLvl === 'number') c.bossLvl = snap.bossLvl;
    if (typeof snap.bossDefeatedThisWeek === 'boolean') c.bossDefeatedThisWeek = snap.bossDefeatedThisWeek;
    if (snap.recruit) c.recruit = snap.recruit;
    if (snap.id) c.id = snap.id;
    if (typeof snap.desc === 'string') c.desc = snap.desc;
    if (snap.icon) c.icon = snap.icon;
    if (snap.emblem && typeof snap.emblem === 'object') c.emblem = Object.assign({}, snap.emblem);
    if (typeof snap.maxMembers === 'number') c.maxMembers = snap.maxMembers;
    if (typeof snap.membersTotal === 'number') c.membersTotal = snap.membersTotal;
    if (Array.isArray(snap.applicants)) c.applicants = snap.applicants;
    if (typeof snap.actPts === 'number') c.actPts = Math.max(0, snap.actPts);
    if (Array.isArray(snap.actClaimed)) c.actClaimed = snap.actClaimed.slice();
    if (snap.builds && typeof snap.builds === 'object') c.builds = Object.assign({}, snap.builds);
    if (Array.isArray(snap.members)) {
      c.members = snap.members
        .map(m => Object.assign({
          id: m.id,
          name: sanitizeName(m.name) || 'Игрок',
          power: m.power || 0,
          role: m.role || 'member',
          contrib: m.contrib || 0,
          bossDmg: m.bossDmg || 0
        }, m))
        // Отсекаем гостевые/фейковые записи; себя оставляем всегда
        .filter(m => m.id === save.playerId || m.isMe || isAuthenticPlayerEntry(m));
      const meRow = c.members.find(m => m.id === save.playerId || m.isMe);
      if (meRow) c.synced = true;       // сервер знает, что я участник этого клана
      if (meRow) {
        c.myContrib = meRow.contrib || 0;
        c.myBossDmg = meRow.bossDmg || 0;
        if (meRow.role) {
          c.myRole = meRow.role;
          c.own = meRow.role === 'leader';
        }
      }
    }
    if (Array.isArray(snap.bossRewards)) c.bossRewards = snap.bossRewards.slice();
    if (typeof snap.myContrib === 'number') c.myContrib = snap.myContrib;
    if (typeof snap.myBossDmg === 'number') c.myBossDmg = snap.myBossDmg;
    save.clan = c;
    if (typeof persistFn === 'function') persistFn();
    return c;
  }

  // Синхронизирует запись текущего игрока в списке участников клана
  function upsertSelfInMembers(clan, player, deltaContrib, deltaDmg) {
    if (!clan || !player) return;
    if (!Array.isArray(clan.members)) clan.members = [];
    let row = clan.members.find(m => m.id === player.id);
    if (!row) {
      row = {
        id: player.id,
        name: player.name,
        power: player.power,
        role: clan.myRole || (clan.own ? 'leader' : 'member'),
        contrib: 0,
        bossDmg: 0
      };
      clan.members.push(row);
    }
    row.name = player.name || row.name;
    row.power = player.power || row.power;
    if (deltaContrib) row.contrib = (row.contrib || 0) + deltaContrib;
    if (deltaDmg) row.bossDmg = (row.bossDmg || 0) + deltaDmg;
    clan.myContrib = row.contrib;
    clan.myBossDmg = row.bossDmg;
  }

  // Проверяет, не применялась ли уже транзакция (защита от двойного начисления при ретраях)
  function markTxOnce(save, txId) {
    if (!txId) return true;
    save._appliedClanTx = save._appliedClanTx || {};
    if (save._appliedClanTx[txId]) return false;
    save._appliedClanTx[txId] = Date.now();
    // Очищаем старые ключи, оставляя последние 200
    const keys = Object.keys(save._appliedClanTx);
    if (keys.length > 200) {
      keys.slice(0, keys.length - 200).forEach(k => delete save._appliedClanTx[k]);
    }
    return true;
  }

  const subscribers = new Set();
  let pollTimer = null;
  let lastPollAt = 0;
  let ws = null;
  let wsGen = 0, wsTimer = 0;
  let currentSaveRef = null;
  let currentPersistRef = null;

  function notifySubscribers(payload) {
    subscribers.forEach(fn => {
      try { fn(payload); } catch (e) { /* */ }
    });
  }

  /* ---------- Сетевой слой ----------
     • ключ игрока (x-player-key) — подтверждает, что действие совершает владелец id;
     • тайм-ауты и повторы: бесплатный Render «засыпает» и первый запрос может идти до минуты (502/503/таймаут);
     • идемпотентность: повторяются только запросы, безопасные к повтору (бой/донат защищены txId на сервере). */
  const NET = { awake: false, ready: false, lastOkAt: 0, lastError: null, onAuthProblem: null };
  const apiBase = () => String(cfg.apiUrl || '').replace(/\/+$/, '');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // Для аккаунта VK Play ключ всегда тот, что выдал сервер (VKP.key): старый случайный ключ из локального сохранения использовать нельзя — это давало 403 bad_key.
  const isVkpId = id => /^vkp_/.test(String(id || ''));
  // Объект платформенного аккаунта по id: VK Play (VKP) или VK Games (VKG)
  const platAcct = id => /^vkp_/.test(String(id || '')) ? root.VKP : (/^vk_\d/.test(String(id || '')) ? root.VKG : null);
  // Ключ аккаунта, подтверждённого платформой: VK Play (VKP.key) или Пикабу (PKBAUTH.key)
  const platformKey = id => {
    if (!id) return '';
    const pa = platAcct(id); if (pa && pa.key && (!isVkpId(id) || pa.playerId === String(id))) return pa.key;
    if (root.PKBAUTH && root.PKBAUTH.key && root.PKBAUTH.id === String(id)) return root.PKBAUTH.key;
    return '';
  };
  const effKey = sv => (root.PKBAUTH && root.PKBAUTH.expected && !root.PKBAUTH.guest) ? (sv && platformKey(sv.playerId) || '') : ((sv && platformKey(sv.playerId)) || (sv && sv.cloudKey) || '');
  const playerKey = () => effKey(currentSaveRef);

  async function netFetch(path, init, opts) {
    init = init || {}; opts = opts || {};
    const base = apiBase();
    if (!base) throw new Error('api disabled');
    const method = String(init.method || 'GET').toUpperCase();
    const retries = opts.retries != null ? opts.retries : (method === 'GET' || method === 'PUT' ? 2 : 1);
    let lastErr = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), opts.timeoutMs || (NET.awake ? 20000 : 55000)) : 0;
      try {
        const headers = Object.assign({}, init.headers || {});
        const key = opts.key !== undefined ? opts.key : playerKey();
        if (key) headers['x-player-key'] = key;
        const res = await fetch(base + path, Object.assign({}, init, { headers: headers, signal: ctrl ? ctrl.signal : undefined }));
        if (timer) clearTimeout(timer);
        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) { await sleep(1500 * (attempt + 1)); continue; }
        NET.awake = true; NET.lastOkAt = Date.now(); NET.lastError = null;
        return res;
      } catch (e) {
        if (timer) clearTimeout(timer);
        lastErr = e; NET.lastError = String((e && e.message) || e);
        if (attempt < retries) await sleep(1200 * (attempt + 1));
      }
    }
    throw lastErr || new Error('network');
  }
  /** Какого игрока касается запрос (по телу или адресу) — чтобы ключ всегда соответствовал именно ему, а не «текущему сохранению». */
  function requestPlayerId(path, body) {
    let id = body && (session?.isPilot() ? (body.actorId || (body.player && body.player.id) || body.playerId || body.id) : (body.playerId || (body.player && body.player.id) || body.actorId)) || '';
    if (!id) { const m = /[?&]playerId=([^&]+)/.exec(path) || (session?.isPilot() ? /^\/(?:saves|pets)\/([^/?]+)/.exec(path) : /^\/saves\/([^/?]+)/.exec(path)); if (m) { try { id = decodeURIComponent(m[1]); } catch (e) { id = m[1]; } } }
    return String(id || '');
  }
  async function api(method, path, body, opts) {
    const rid = requestPlayerId(path, body);
    // Signed provider reconciliation alone is session-independent. All other paths
    // including checkout preparation and cloud writes require the active token.
    const receipt=method==='POST'&&(/^\/(pikabu|yandex)\/reconcile$/.test(path)||path==='/pikabu/ad-finish');
    const pkb = root.PKBAUTH;
    if (pkb && pkb.expected) {
      await pkb.ready;
      if (!pkb.guest) {
        if (!pkb.key || (rid && rid !== pkb.id)) { const e = new Error('pkb_auth_required'); e.code = 'pkb_auth_required'; throw e; }
        opts = Object.assign({}, opts, {key:pkb.key});
      }
    }
    const rpa = platAcct(rid);
    if (isVkpId(rid) && root.VKP?.key && root.VKP.playerId !== rid) throw Object.assign(new Error('vkplay_account_changed'), {code:'vkplay_account_changed'});
    if (rid && rpa && !(opts && opts.key !== undefined)) {
      if (!rpa.key) { try { await rpa.ready; } catch (e) { /* */ } }
      if (rpa.key) opts = Object.assign({}, opts, { key: rpa.key });   // для платформенного аккаунта (VK Play / VK Games) — всегда ключ, выданный сервером
    } else if (rid && root.PKBAUTH && root.PKBAUTH.expected && !(opts && opts.key !== undefined)) {
      if (!root.PKBAUTH.key) { try { await root.PKBAUTH.ready; } catch (e) { /* */ } }
      const pk = platformKey(rid);
      if (pk) opts = Object.assign({}, opts, { key: pk });                         // аккаунт Пикабу, подтверждённый подписью — ключ от сервера
    }
    const cpa = currentSaveRef && platAcct(currentSaveRef.playerId);
    if (cpa && !cpa.key && !(opts && opts.key !== undefined)) {
      try { await cpa.ready; } catch (e) { /* */ }                              // ждём ключ от сервера, а не шлём запрос со старым ключом
      if (!cpa.key) { const err = new Error('no_key'); err.code = 'no_key'; err.status = 0; throw err; }
    }
    const init = { method: method };
    if (body !== undefined && body !== null) { init.headers = { 'Content-Type': 'application/json' }; init.body = JSON.stringify(body); }
    if(!receipt&&session?.isPilot() && rid) init.headers=Object.assign({},init.headers,session.headers(rid));
    let res;
    try{res=await netFetch(path,init,opts);}catch(e){if(!receipt&&session?.isPilot()&&rid===session.state.id&&method!=='GET')session.requireResync();throw e;}
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      const err = new Error((data && data.error) || ('HTTP ' + res.status));
      err.status = res.status; err.code = data && data.error; err.data = data;
      if(!receipt&&session?.enabled && rid===session.state.id)session.observe(err.code);
      if (res.status === 403 && (err.code === 'bad_key' || err.code === 'auth_required') && typeof NET.onAuthProblem === 'function') NET.onAuthProblem(err.code);
      throw err;
    }
    if(!receipt&&session?.isPilot()&&rid===session.state.id&&session.state.status==='replaced')throw Object.assign(new Error('session_replaced'),{code:'session_replaced',status:409});
    return data;
  }
  async function apiPost(path, body) { if (!cfg.apiUrl) return null; return api('POST', path, body || {}); }
  async function apiGet(path) { if (!cfg.apiUrl) return null; return api('GET', path); }
  /** «Разбудить» сервер заранее (Render засыпает через 15 мин простоя): к моменту открытия рейтинга/клана он уже отвечает. */
  function wake() {
    if (!apiBase()) return Promise.resolve(false);
    return netFetch('/health', { method: 'GET' }, { timeoutMs: 60000, retries: 3, key: '' })
      .then(r => r.json()).then(j => { NET.awake = true; NET.ready = !!(j && j.ready); return NET.ready; }).catch(() => false);
  }

  /* ---------- Облачное сохранение прогресса ----------
     Ключ — playerId + секретный cloudKey (хранится только у игрока; на сервере — его хеш). Код восстановления = id + ключ:
     по нему прогресс (и рейтинг, и клан) возвращается на любом устройстве, даже если localStorage очищен. */
  const CLOUD = { state: 'off', lastOkAt: 0, lastError: null, rev: 0, score: 0, started: false, dirty: false, timer: 0, lastPushAt: 0, pushing: false, getSave: null, hooks: null, changeSeq:0 };

  /** Монотонный «счёт прогресса»: не падает при трате ресурсов. Сервер не даёт менее продвинутому сохранению затереть более продвинутое. */
  function progressScore(save) {
    let n = 0;
    try {
      Object.keys(save.progress || {}).forEach(k => { n += Math.max(0, Math.min(10, +save.progress[k] || 0)); });
      Object.keys(save.bosses || {}).forEach(k => { if (save.bosses[k]) n += 10; });
      const un = save.unlocked || [];
      n += un.length * 5;
      un.forEach(k => { const h = save.heroes && save.heroes[k]; if (h) n += Math.max(1, +h.lvl || 1); });
      n += 3 * ((save.col && save.col.best) || 0);
      n += 2 * Object.keys(save.skins || {}).filter(k => save.skins[k]).length;
    } catch (e) { /* */ }
    return Math.round(n);
  }
  function eventRank(save) {
    const e = save && save.ev;
    return e && e.id === MB.EVENT.id ? [e.pts || 0, e.lvl || 0, e.runs || 0] : [0,0,0];
  }
  function eventCompare(a,b) { const x=eventRank(a), y=eventRank(b); for(let i=0;i<x.length;i++) if(x[i]!==y[i]) return x[i]-y[i]; return 0; }
  function cloudBlob(save) {
    const o = JSON.parse(JSON.stringify(save));
    delete o.cloudKey; delete o._appliedClanTx;          // секрет и служебное в облако не уходят
    return o;
  }
  const b64url = str => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64url = str => { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; return decodeURIComponent(escape(atob(str))); };
  function recoveryCode(save) { return save && save.playerId && save.cloudKey ? 'HOA1-' + b64url(save.playerId + '|' + save.cloudKey) : ''; }
  function parseRecoveryCode(code) {
    try {
      const c = String(code || '').trim().replace(/\s+/g, '');
      if (!/^HOA1-/.test(c)) return null;
      const p = unb64url(c.slice(5)).split('|');
      if (p.length !== 2 || !isValidIdFormat(p[0]) || p[1].length < 16) return null;
      return { id: p[0], key: p[1] };
    } catch (e) { return null; }
  }
  async function cloudGet(id, key) {
    try {
      const d = await api('GET', '/saves/' + encodeURIComponent(id), undefined, { key: key, retries: 2 });
      return { found: true, rev: d.rev, score: d.score, data: d.data, updatedAt: d.updatedAt };
    } catch (e) { if (e.status === 404) return { found: false }; throw e; }
  }
  function cloudPut(save, force, critical=false) {
    return api('PUT', '/saves/' + encodeURIComponent(save.playerId), { data: cloudBlob(save), score: progressScore(save), force: !!force, baseRev: CLOUD.rev }, { timeoutMs: 40000, ...(critical?{key:effKey(save),retries:0}:{}) });
  }
  async function cloudPush(force, eventSave=null) {
    const save = eventSave || (CLOUD.getSave && CLOUD.getSave());
    if (session?.blocked() || !save || !save.playerId || !effKey(save) || CLOUD.pushing || CLOUD.bossLocked || (CLOUD.eventLocked && !eventSave) || !isRemoteEnabled()) return false;
    CLOUD.pushing = true; CLOUD.state = 'syncing';
    const sentSeq=CLOUD.changeSeq;
    try {
      const baseRev=CLOUD.rev, r = await cloudPut(save, force,!!eventSave);
      if(eventSave&&(!r?.ok||!Number.isSafeInteger(r.rev)||r.rev!==baseRev+1))throw Error('ice_unconfirmed_save');
      if(r.owner?.id===save.playerId && (!save._mbSaveOwner || save._mbSaveOwner.id===save.playerId))save._mbSaveOwner=r.owner;
      CLOUD.rev = r.rev; CLOUD.score = r.score; CLOUD.lastOkAt = Date.now(); CLOUD.lastPushAt = Date.now(); CLOUD.state = 'ok'; CLOUD.lastError = null; CLOUD.dirty = !!(session?.isPilot() && CLOUD.changeSeq!==sentSeq);
      return true;
    } catch (e) {
      if(['save_account_mismatch','save_owner_invalid','save_owner_mismatch','guest_migration_required','guest_already_migrated'].includes(e.code)){
        CLOUD.state='error';CLOUD.lastError=e.code;CLOUD.dirty=false;CLOUD.started=false;return false;
      }
      if(session?.isSessionError(e.code)){CLOUD.state='session_blocked';CLOUD.lastError=e.code;return false;}
      if (session?.isPilot() && e.status===409){CLOUD.state='conflict';session.requireResync();return false;}
      if (e.status === 409) {       // на сервере прогресс продвинутее (играли с другого устройства) — предлагаем восстановить
        CLOUD.state = 'conflict';
        try { const remote = await cloudGet(save.playerId, effKey(save)); if (remote.found && CLOUD.hooks && CLOUD.hooks.onRestore) { CLOUD.rev = remote.rev; CLOUD.hooks.onRestore(remote, { reason: 'conflict' }); } } catch (e2) { /* */ }
      } else { CLOUD.state = 'error'; CLOUD.lastError = e.message; setTimeout(() => cloudTouch(), 30000); }
      return false;
    } finally { CLOUD.pushing = false; if(session?.isPilot()&&CLOUD.dirty&&!session.blocked()&&!CLOUD.eventLocked)cloudTouch(); }
  }
  /** Вызывается из persist(): откладываем отправку (не чаще раза в ~20 с). */
  function cloudTouch() {
    if (session?.blocked() || !CLOUD.started) return;
    CLOUD.dirty = true;
    if(session?.isPilot())CLOUD.changeSeq++;
    if (CLOUD.timer || CLOUD.eventLocked) return;
    const wait = session?.isPilot() ? Math.max(1000,2500-(Date.now()-CLOUD.lastPushAt)) : Math.max(6000, 20000 - (Date.now() - CLOUD.lastPushAt));
    CLOUD.timer = setTimeout(() => { CLOUD.timer = 0; cloudPush(false); }, wait);
  }
  /** Старт: сверяем локальное и облачное сохранение. Облако продвинутее → hooks.onRestore; иначе отправляем своё. */
  async function cloudStart(getSave, hooks) {
    if (!isRemoteEnabled()) return;
    CLOUD.getSave = getSave; CLOUD.hooks = hooks || {};
    if(session?.isPilot() && CLOUD.primed){CLOUD.started=true;return;}
    for (let attempt = 0; attempt < 6; attempt++) {
      const save = getSave();
      if (!save || !save.playerId || !effKey(save)) { await sleep(1500); continue; }
      try {
        CLOUD.state = 'syncing';
        const remote = await cloudGet(save.playerId, effKey(save));
        CLOUD.started = true;
        if (remote.found) {
          CLOUD.rev = remote.rev;
          const owner=remote.data?._mbSaveOwner;
          if(owner?.id===save.playerId && (!save._mbSaveOwner || save._mbSaveOwner.id===save.playerId && !save._mbSaveOwner.token))save._mbSaveOwner=owner;
        }
        if (remote.found && ((Number(remote.data._pikabuCreditRev)||0) > (Number(save._pikabuCreditRev)||0) || (Number(remote.data._yooCreditRev)||0) > (Number(save._yooCreditRev)||0) || (Number(remote.data._bossRev)||0) > (Number(save._bossRev)||0) || (Number(remote.data._petRev)||0) > (Number(save._petRev)||0) || (Number(remote.data._forgeRev)||0) > (Number(save._forgeRev)||0) || (Number(remote.data._newYear2027)||0) > (Number(save._newYear2027)||0) || (eventCompare(remote.data, save) > 0 || (eventCompare(remote.data, save) === 0 && (remote.score > progressScore(save) || (remote.data.ev && remote.updatedAt >= (save._ts || 0))))))) {
          CLOUD.state = 'ok'; CLOUD.score = remote.score; CLOUD.rev = remote.rev;
          if (CLOUD.hooks.onRestore) CLOUD.hooks.onRestore(remote, { reason: 'startup' });
          return;
        }
        await cloudPush(false);
        return;
      } catch (e) {
        CLOUD.state = 'error'; CLOUD.lastError = e.message;
        if (e.status === 403) { CLOUD.started = false; return; }      // id привязан к другому ключу — нужен код восстановления
        await sleep(Math.min(30000, 4000 * (attempt + 1)));
      }
    }
    CLOUD.started = true;          // сеть недоступна: работаем локально, облако догонит позже
  }
  const cloudApi = {
    // Initial pilot restore is completed before gameplay or any storage write.
    async prepareSession(save,allowBootstrap=false){
      const remote=await cloudGet(save.playerId,effKey(save));
      if(!remote.found&&allowBootstrap)return {found:false};
      if(!remote.found)throw Object.assign(new Error('session_cloud_save_required'),{code:'session_cloud_save_required'});
      CLOUD.rev=remote.rev;CLOUD.score=remote.score;CLOUD.state='ok';CLOUD.primed=true;CLOUD.lastOkAt=Date.now();
      return remote;
    },
    async createSessionSave(save){
      const r=await api('PUT','/saves/'+encodeURIComponent(save.playerId),{data:cloudBlob(save),score:progressScore(save),baseRev:0,force:false},{key:effKey(save),timeoutMs:40000,retries:0});
      if(!r?.ok||!Number.isSafeInteger(r.rev)||r.rev<1)throw Error('session_initial_save_failed');
      if(r.owner?.id===save.playerId && (!save._mbSaveOwner || save._mbSaveOwner.id===save.playerId))save._mbSaveOwner=r.owner;
      CLOUD.rev=r.rev;CLOUD.score=r.score;CLOUD.state='ok';CLOUD.primed=true;CLOUD.lastOkAt=Date.now();
    },
    // Lock the ordinary saving pipeline BEFORE changing the attempt/reward journal.
    // Wait for any earlier PUT to finish; never retry an ambiguous economic mutation.
    async commitIceRun(save,change){
      if(!session?.isPilot()||session.blocked()||CLOUD.eventLocked||CLOUD.bossLocked||!CLOUD.primed||!save||save.playerId!==session.state.id)return {ok:false};
      CLOUD.eventLocked=true;clearTimeout(CLOUD.timer);CLOUD.timer=0;
      try{
        for(let i=0;CLOUD.pushing&&i<400&&!session.blocked();i++)await sleep(100);
        if(CLOUD.pushing||CLOUD.bossLocked||session.blocked())return {ok:false};
        const value=change(save);
        if(!await cloudPush(false,save)||session.blocked()){if(!session.blocked())session.requireResync();return {ok:false};}
        return {ok:true,value};
      }catch(e){if(!session.blocked())session.requireResync();return {ok:false};}
      finally{CLOUD.eventLocked=false;if(CLOUD.dirty&&!session.blocked())cloudTouch();}
    },
    async refresh() {
      const save = CLOUD.getSave && CLOUD.getSave();
      if (session?.blocked() || !save || !CLOUD.started || CLOUD.pushing || CLOUD.bossLocked || CLOUD.eventLocked) return false;
      try {
        const remote = await cloudGet(save.playerId, effKey(save));
        if (remote.found && remote.rev !== CLOUD.rev) {
          if(session?.isPilot()){session.requireResync();return false;}
          CLOUD.rev = remote.rev;
          if (CLOUD.hooks && CLOUD.hooks.onRestore) CLOUD.hooks.onRestore(remote, {reason:'refresh'});
        }
        return true;
      } catch(e) { return false; }
    },
    async lockBoss(sync) {
      if(session?.blocked() || CLOUD.bossLocked || CLOUD.eventLocked) return false;
      for(let i=0;CLOUD.pushing&&i<100;i++) await sleep(100);
      if(CLOUD.pushing||CLOUD.eventLocked||!CLOUD.started)return false;
      if(sync && !await cloudPush(false)) return false;
      CLOUD.bossLocked=true;return true;
    },
    unlockBoss(){CLOUD.bossLocked=false;},
    acceptBoss(remote){CLOUD.rev=remote.rev;CLOUD.score=remote.score;CLOUD.lastOkAt=Date.now();CLOUD.dirty=false;CLOUD.state='ok';},
    start: cloudStart, touch: cloudTouch, pushNow: force => cloudPush(force), progressScore: progressScore,
    recoveryCode: recoveryCode, parseRecoveryCode: parseRecoveryCode,
    /** Для «Восстановить по коду»: возвращает { id, key, remote } или бросает ошибку. */
    async fetchByCode(code) {
      const c = parseRecoveryCode(code);
      if (!c) { const e = new Error('bad_code'); e.code = 'bad_code'; throw e; }
      const remote = await cloudGet(c.id, c.key);
      return { id: c.id, key: c.key, remote: remote };
    },
    status() { return { state: CLOUD.state, lastOkAt: CLOUD.lastOkAt, lastError: CLOUD.lastError, rev: CLOUD.rev, score: CLOUD.score, dirty: CLOUD.dirty }; }
  };

  function connectRealtime(clanId) {
    if (session?.blocked() || !isRemoteEnabled()) return;
    const targetId = clanId || cfg.sharedClanId;
    if (cfg.wsUrl && typeof WebSocket !== 'undefined') {
      // Одно активное соединение. Раньше connect() закрывал прежний сокет, а его onclose запускал ещё один connect —
      // соединения бесконечно закрывали друг друга («connected → disconnected, reconnecting…» в консоли).
      const gen = ++wsGen;
      if (wsTimer) { clearTimeout(wsTimer); wsTimer = 0; }
      let attempt = 0;
      const detach = sock => { if (!sock) return; sock.onopen = sock.onmessage = sock.onclose = sock.onerror = null; try { sock.close(); } catch (e) { /* */ } };
      const scheduleReconnect = () => {
        if (session?.blocked() || gen !== wsGen || wsTimer) return;
        const delay = Math.min(30000, 2000 * Math.pow(2, Math.min(attempt, 4))) + Math.floor(Math.random() * 1000);
        attempt++;
        wsTimer = setTimeout(() => { wsTimer = 0; connect(); }, delay);
      };
      const connect = () => {
        if (session?.blocked() || gen !== wsGen) return;
        try {
          detach(ws); ws = null;
          const sep = cfg.wsUrl.indexOf('?') >= 0 ? '&' : '?';
          const sock = new WebSocket(cfg.wsUrl + sep + 'clanId=' + encodeURIComponent(targetId));
          ws = sock;
          sock.onopen = () => { attempt = 0; console.log('[ws] connected', targetId); };
          sock.onmessage = evt => {
            if(session?.blocked())return;
            try {
              const msg = JSON.parse(evt.data);
              if (msg && msg.type === 'ping') {
                sock.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
                return;
              }
              if (msg && msg.type === 'clan_disbanded' && currentSaveRef && currentSaveRef.clan && currentSaveRef.clan.id === msg.clanId) {
                currentSaveRef.clan = null;
                if (typeof currentPersistRef === 'function') currentPersistRef();
                notifySubscribers({ source: 'ws', event: { kind: 'disbanded' }, clan: null });
                return;
              }
              if (msg && msg.type === 'clan_state' && msg.clan && currentSaveRef) {
                applyServerClanSnapshot(currentSaveRef, msg.clan, currentPersistRef);
                notifySubscribers({ source: 'ws', event: msg.event || null, clan: currentSaveRef.clan });
              }
            } catch (e) { /* */ }
          };
          sock.onclose = () => { if (ws === sock) ws = null; scheduleReconnect(); };
          sock.onerror = () => { /* за ошибкой всегда следует onclose — переподключение запланирует он */ };
        } catch (e) { scheduleReconnect(); }
      };
      connect();
    }

    if (pollTimer) clearInterval(pollTimer);
    if (cfg.apiUrl && cfg.pollMs > 0) {
      pollTimer = setInterval(() => {
        if (session?.blocked() || !currentSaveRef || !currentSaveRef.clan) return;
        // пока открыт WebSocket, обновления приходят сами — опрашиваем редко (подстраховка)
        if (ws && ws.readyState === 1 && Date.now() - lastPollAt < 20000) return;
        lastPollAt = Date.now();
        MB.net.refreshClanState(currentSaveRef, currentPersistRef).catch(() => {});
      }, cfg.pollMs);
    }
  }

  if (bc) {
    bc.onmessage = evt => {
      if(session?.blocked())return;
      const data = evt && evt.data;
      if (!data || data.type !== 'clan_update' || !currentSaveRef || !currentSaveRef.clan) return;
      if (data.senderId && currentSaveRef.playerId === data.senderId) return;
      if (data.clanSnap) {
        applyServerClanSnapshot(currentSaveRef, data.clanSnap, currentPersistRef);
        notifySubscribers({ source: 'broadcast', event: data.event || null, clan: currentSaveRef.clan });
      }
    };
  }

  function broadcastLocalClan(save, eventInfo) {
    if (!bc || !save || !save.clan) return;
    try {
      bc.postMessage({
        type: 'clan_update',
        senderId: save.playerId,
        event: eventInfo || null,
        clanSnap: {
          name: save.clan.name,
          lvl: save.clan.lvl,
          exp: save.clan.exp,
          pts: save.clan.pts,
          bossHp: save.clan.bossHp,
          bossLvl: save.clan.bossLvl,
          actPts: save.clan.actPts,
          actClaimed: save.clan.actClaimed,
          builds: save.clan.builds,
          members: save.clan.members
        }
      });
    } catch (e) { /* */ }
  }

  // Persistent per-account telemetry outbox; never blocks gameplay.
  const evQueueKey = id => 'mb_event_outbox_' + id;
  let evSending = false;
  async function flushEventTelemetry() {
    const sv = currentSaveRef; if (session?.blocked() || evSending || !sv || !sv.playerId || !isRemoteEnabled()) return;
    const k = evQueueKey(sv.playerId); evSending = true;
    try {
      for (;;) {
        const q = JSON.parse(localStorage.getItem(k)||'[]'); if (!q.length || currentSaveRef !== sv) break;
        await api('POST','/event-attempt',q[0]);
        const latest = JSON.parse(localStorage.getItem(k)||'[]');
        localStorage.setItem(k,JSON.stringify(latest.filter(x=>x.attemptId!==q[0].attemptId||x.phase!==q[0].phase)));
      }
    } catch(e) { /* retry on next tick */ } finally { evSending=false; }
  }
  setInterval(flushEventTelemetry,15000);
  MB.net = {
    eventTelemetry(sv, data) {
      if (!sv.playerId || !isRemoteEnabled()) return;
      try { const k=evQueueKey(sv.playerId), q=JSON.parse(localStorage.getItem(k)||'[]'); q.push(Object.assign({playerId:sv.playerId,eventId:MB.EVENT.id},data)); localStorage.setItem(k,JSON.stringify(q)); flushEventTelemetry(); } catch(e) { /* storage unavailable */ }
    },
    config: cfg,
    isRemote: isRemoteEnabled,
    getPlayerProfile: resolvePlayerProfile,
    prepareVkPlayAccount,
    /** Проверка подлинности текущего/переданного аккаунта */
    validateAccount: validateAccount,
    /** Аккаунт подтверждён площадкой (SDK) */
    isVerified: function (save) {
      const s = save || currentSaveRef;
      if (!s) return false;
      if (typeof s.authVerified === 'boolean') return s.authVerified;
      return !!(validateAccount(s).verified);
    },
    /** Можно ли участвовать в сетевом рейтинге/кланах */
    canJoinCompetitive: function (save) {
      const s = save || currentSaveRef;
      // Локальный режим — всегда можно (одиночная игра)
      if (!isRemoteEnabled()) return true;
      // Тесты без SDK площадки: allowGuests: true в MB_NET_CONFIG
      if (cfg.allowGuests) return !!(s && s.playerId);
      return !!(s && validateAccount(s, { requirePlatform: true }).ok);
    },
    isAuthenticEntry: isAuthenticPlayerEntry,
    /** Сетевой слой: api(method, path, body) → JSON (бросает ошибку со status/code), fetch(path, init) → Response */
    api: api,
    fetch: netFetch,
    wake: wake,
    state: NET,
    cloud: cloudApi,
    applySnapshot: applyServerClanSnapshot,
    sanitizeName: sanitizeName,
    stopSessionNetwork(){
      ++wsGen;clearTimeout(wsTimer);wsTimer=0;clearInterval(pollTimer);pollTimer=null;
      if(ws){ws.onclose=ws.onmessage=ws.onopen=ws.onerror=null;try{ws.close();}catch{}ws=null;}
      clearTimeout(CLOUD.timer);CLOUD.timer=0;
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
    attachContext(save, persistFn) {
      currentSaveRef = save;
      currentPersistRef = persistFn;
      resolvePlayerProfile(save);
      if (typeof persistFn === 'function') persistFn();
      if (save && save.clan && isRemoteEnabled()) {
        connectRealtime(save.clan && save.clan.id ? save.clan.id : cfg.sharedClanId);
      }
    },
    async refreshClanState(save, persistFn) {
      if(session?.blocked())return null;
      const clan = MB.ensureClan(save);
      if (!clan || !isRemoteEnabled() || !cfg.apiUrl) return clan;
      const clanId = clan.id || cfg.sharedClanId;
      const data = await apiGet('/clans/' + encodeURIComponent(clanId) + '?playerId=' + encodeURIComponent(save.playerId || ''));
      if (data && data.clan) {
        applyServerClanSnapshot(save, data.clan, persistFn);
        notifySubscribers({ source: 'poll', event: null, clan: save.clan });
      }
      return save.clan;
    },
    // Отправка результата битвы с клановым боссом и применение наград по формулам
    async confirmClanBattle(save, payload) {
      const clan = MB.ensureClan(save);
      if (!clan || !isRemoteEnabled() || !cfg.apiUrl) throw new Error('clan_server_unavailable');
      return api('POST', '/clans/' + encodeURIComponent(clan.id || cfg.sharedClanId) + '/battle', Object.assign({}, payload, {player: resolvePlayerProfile(save)}), {retries:0});
    },
    async submitClanBattle(save, payload, persistFn) {
      const clan = MB.ensureClan(save);
      if (!clan) return null;
      const player = resolvePlayerProfile(save);
      const txId = payload.txId || uid('boss_battle');
      if (!markTxOnce(save, txId)) {
        return { duplicate: true, dealt: payload.dealt || 0, sparks: 0, ore: 0, gems: 0, xp: 0, cc: 0, items: [], notes: [] };
      }

      if (isRemoteEnabled() && cfg.apiUrl) {
        try {
          const resp = await apiPost('/clans/' + encodeURIComponent(clan.id || cfg.sharedClanId) + '/battle', {
            txId: txId,
            player: player,
            dealt: payload.dealt || 0,
            fled: !!payload.fled,
            win: !!payload.win, telemetry: payload.telemetry
          });
          if (resp && resp.clan) {
            applyServerClanSnapshot(save, resp.clan, persistFn);
          }
          if (resp && resp.reward) {
            return resp.reward;
          }
        } catch (e) {
          throw e; // сетевой бой не выдаёт локальные награды при отказе
        }
        throw new Error('unconfirmed_battle');
      }

      const dealt = Math.max(0, Math.round(payload.dealt || 0));
      const fled = !!payload.fled;
      const out = { sparks: 0, ore: 0, gems: 0, xp: 0, cc: 0, items: [], notes: [], dealt: dealt };

      out.xp = MB.XP.clanFight;
      out.cc = MB.CCOIN.clanFight;
      save.ccoin = (save.ccoin || 0) + out.cc;
      (payload.partKeys || []).forEach(() => {});
      if (typeof payload.grantHeroXp === 'function') {
        payload.grantHeroXp(out.xp).forEach(u => out.notes.push(MB.HEROES[u.key].name + ' достиг ' + u.to + ' уровня!'));
      }

      let addedAct = 0;
      if (!fled && dealt > 0) {
        out.sparks = Math.round(dealt / 300);
        save.sparks += out.sparks;
        addedAct = 5;
        MB.clanAddActivity(save, addedAct, addedAct);
        MB.clanTaskProgress(save, 'dmg', dealt);
      }
      upsertSelfInMembers(clan, player, addedAct, (!fled && dealt > 0) ? dealt : 0);

      const ups = MB.clanAddExp(save, MB.CLAN.clanFightExp || 5);
      if (ups) out.notes.push('Клан вырос до ' + clan.lvl + ' уровня! Получено очко прокачки клана.');

      const bossDefeated = Boolean(payload.defeated) || (clan.bossHp - dealt <= 0 && !fled && dealt > 0);
      if (bossDefeated) {
        const bl = clan.bossLvl;
        out.gems = 200;
        save.gems += out.gems;
        out.ore = 200;
        save.ore += out.ore;
        if (typeof payload.grantPurpleChest === 'function') {
          out.items.push(payload.grantPurpleChest());
          out.chest = 'purple';
        }
        MB.clanAddExp(save, MB.CLAN.killExp);
        out.xp += MB.XP.clanKill;
        out.cc += MB.CCOIN.clanKill;
        save.ccoin += MB.CCOIN.clanKill;
        if (typeof payload.grantHeroXp === 'function') {
          payload.grantHeroXp(MB.XP.clanKill).forEach(u => out.notes.push(MB.HEROES[u.key].name + ' достиг ' + u.to + ' уровня!'));
        }
        out.notes.push('Победа над боссом: всем соклановцам +' + MB.XP.clanKill + ' XP и +' + MB.CCOIN.clanKill + ' клановых монет!');
        out.notes.push('Клановый босс повержен! Завтра его место займёт более сильный противник.');
        clan.bossLvl = MB.CLAN.bossLvl(1);
        clan.bossHp = MB.CLAN.bossHp(1);
      } else {
        clan.bossHp = Math.max(1, clan.bossHp - dealt);
      }

      if (typeof persistFn === 'function') persistFn();
      broadcastLocalClan(save, { kind: 'battle', playerName: player.name, dealt: dealt, defeated: bossDefeated });
      notifySubscribers({ source: 'local', event: { kind: 'battle', dealt: dealt }, clan: clan });
      return out;
    },
    // Синхронизация пожертвования руды в казну
    async submitClanDonate(save, n, persistFn) {
      const clan = MB.ensureClan(save);
      if (!clan) return null;
      const count = Math.max(1, +n || 1);
      const cost = MB.CLAN.donateOre * count;
      if (save.ore < cost) return null;
      const player = resolvePlayerProfile(save);
      const txId = uid('donate');
      if (!markTxOnce(save, txId)) return null;

      if (isRemoteEnabled() && cfg.apiUrl) {
        try {
          const resp = await apiPost('/clans/' + encodeURIComponent(clan.id || cfg.sharedClanId) + '/donate', {
            txId: txId,
            player: player,
            count: count,
            oreCost: cost,
            expGain: MB.CLAN.donateExp * count,
            actGain: 10 * count
          });
          if (resp && resp.clan) {
            save.ore = Math.max(0, save.ore - cost);
            applyServerClanSnapshot(save, resp.clan, persistFn);
            return { ups: resp.ups || 0, expGain: MB.CLAN.donateExp * count, actGain: 10 * count };
          }
        } catch (e) { if(session?.isPilot())return null; /* fallback на локальную логику */ }
      }

      if(session?.isPilot())return null;
      save.ore -= cost;
      const expGain = MB.CLAN.donateExp * count;
      const actGain = 10 * count;
      const ups = MB.clanAddExp(save, expGain);
      MB.clanAddActivity(save, actGain, actGain);
      upsertSelfInMembers(clan, player, actGain, 0);
      MB.clanTaskProgress(save, 'donate', cost);
      if (typeof persistFn === 'function') persistFn();
      broadcastLocalClan(save, { kind: 'donate', playerName: player.name, expGain: expGain, actGain: actGain });
      notifySubscribers({ source: 'local', event: { kind: 'donate' }, clan: clan });
      return { ups: ups, expGain: expGain, actGain: actGain };
    },
    // Синхронизация улучшения постройки клана лидером
    async submitClanBuildUpgrade(save, buildKey, persistFn) {
      const clan = MB.ensureClan(save);
      if (!clan) return false;
      const player = resolvePlayerProfile(save);
      const txId = uid('build');
      if (!markTxOnce(save, txId)) return false;

      if (isRemoteEnabled() && cfg.apiUrl) {
        try {
          const resp = await apiPost('/clans/' + encodeURIComponent(clan.id || cfg.sharedClanId) + '/build', {
            txId: txId,
            player: player,
            buildKey: buildKey
          });
          if (resp && resp.ok && resp.clan) {
            applyServerClanSnapshot(save, resp.clan, persistFn);
            return true;
          }
        } catch (e) { if(session?.isPilot())return null; /* fallback на локальную логику */ }
      }

      if(session?.isPilot())return false;
      const ok = MB.clanUpgradeBuild(save, buildKey);
      if (!ok) return false;
      if (typeof persistFn === 'function') persistFn();
      broadcastLocalClan(save, { kind: 'build', buildKey: buildKey });
      notifySubscribers({ source: 'local', event: { kind: 'build' }, clan: clan });
      return true;
    },
    // Синхронизация получения недельного сундука активности
    async submitClanChestClaim(save, chestIdx, persistFn) {
      const clan = MB.ensureClan(save);
      const ch = MB.CLAN_CHESTS && MB.CLAN_CHESTS[chestIdx];
      if (!clan || !ch) return null;
      const player = resolvePlayerProfile(save);
      const txId = uid('chest_' + chestIdx);
      if (!markTxOnce(save, txId)) return null;

      if (isRemoteEnabled() && cfg.apiUrl) {
        try {
          const resp = await apiPost('/clans/' + encodeURIComponent(clan.id || cfg.sharedClanId) + '/chest', {
            txId: txId,
            player: player,
            chestIdx: chestIdx
          });
          if (resp && resp.ok && resp.clan) {
            applyServerClanSnapshot(save, resp.clan, persistFn);
            save.sparks += ch.sparks || 0;
            save.ore += ch.ore || 0;
            save.ccoin = (save.ccoin || 0) + (ch.cc || 0);
            if (typeof persistFn === 'function') persistFn();
            return { ch: ch, serverHandled: true };
          }
        } catch (e) { if(session?.isPilot())return null; /* fallback на локальную логику */ }
      }

      if(session?.isPilot())return null;
      if (clan.actClaimed[chestIdx] || (clan.actPts || 0) < ch.pts) return null;
      clan.actClaimed[chestIdx] = true;
      save.sparks += ch.sparks || 0;
      save.ore += ch.ore || 0;
      save.ccoin = (save.ccoin || 0) + (ch.cc || 0);
      if (typeof persistFn === 'function') persistFn();
      broadcastLocalClan(save, { kind: 'chest', chestIdx: chestIdx });
      notifySubscribers({ source: 'local', event: { kind: 'chest' }, clan: clan });
      return { ch: ch, serverHandled: false };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
