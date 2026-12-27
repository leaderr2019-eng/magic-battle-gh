/* Обучение «Heroes of Astoria — Magic Battle».
   Как устроено:
   • Каждый шаг привязан к экрану игры (hub / campaign / prep / battle / result / heroes) и к элементу, на который нужно нажать.
   • Подсветка (кольцо, затемнение, стрелка) пересчитывается постоянно: поворот экрана, смена масштаба и перерисовка интерфейса её не ломают.
   • Подсказка сама выбирает место, где НЕ закрывает подсвеченный элемент и другие кнопки.
   • Шаги «нажмите на кнопку» блокируют нажатия вне подсвеченной области, чтобы игрок не ушёл с пути; поясняющие шаги ничего не блокируют.
   • Если игрок ушёл на другой экран, обучение подстраивается (переходит к ближайшему подходящему шагу), если на экран без подсказок — временно скрывается.
   • Прогресс хранится в localStorage: после перезагрузки обучение продолжится, а не начнётся заново. */
(function () {
  'use strict';
  const MB = window.MB;
  if (!MB) return;

  const FLAG = 'magicbattle_tutorial_done_v1', STEP_KEY = 'magicbattle_tutorial_step_v1';
  const lang = () => (MB.lang ? MB.lang() : 'ru');
  const T = (ru, en) => (lang() === 'en' ? en : ru);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  /* ---------- Определение экрана ---------- */
  function scene() {
    const modal = document.getElementById('modal');
    if (modal && modal.classList.contains('on')) {
      if ($('[data-act="fight"]', modal)) return 'prep';
      if ($('[data-act="heroesfrom"], [data-act="nextstage"], [data-act="retry"], [data-act="leave"]', modal)) return 'result';
      return 'modal';
    }
    if ($('.bhud')) return 'battle';
    if ($('.inv')) return 'heroes';
    if ($('.lvln')) return 'campaign';
    if ($('.hubmenu')) return 'hub';
    return 'other';
  }

  /* ---------- Цели подсветки ---------- */
  const rectOf = el => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
  function canvasBand(x0, y0, x1, y1) {                      // область холста боя в долях (враги, нижняя панель)
    const cv = document.getElementById('cv'); if (!cv) return null;
    const r = cv.getBoundingClientRect(); if (!r.width) return null;
    return { left: r.left + r.width * x0, top: r.top + r.height * y0, width: r.width * (x1 - x0), height: r.height * (y1 - y0), soft: true };
  }
  const byFirst = sels => { for (let i = 0; i < sels.length; i++) { const el = $(sels[i]); if (el && el.getBoundingClientRect().width > 0) return el; } return null; };

  /* ---------- Шаги ---------- */
  // kind: 'card' — окно по центру; 'click' — нужно нажать на подсвеченное; 'info' — пояснение с кнопкой «Далее»
  const STEPS = [
    { id: 'welcome', kind: 'card', scene: ['hub'],
      title: () => T('Добро пожаловать!', 'Welcome!'),
      text: () => T('Сначала освойте бой и экипировку. Новые возможности будут открываться постепенно после побед в кампании.', 'First learn combat and equipment. New features unlock gradually after campaign victories.'),
      buttons: () => [{ label: T('Начать обучение', 'Start tutorial'), act: 'next', primary: true }, { label: T('Пропустить', 'Skip'), act: 'skip' }] },
    { id: 'campaign', kind: 'click', scene: ['hub'], rewind: true,
      target: () => byFirst(['[data-act="campaign"]']),
      title: () => T('Кампания', 'Campaign'),
      text: () => T('Нажмите на кнопку <b>«Кампания»</b> (скрещённые мечи). Здесь проходят уровни и побеждают врагов.', 'Tap the <b>Campaign</b> button (crossed swords). This is where you play levels and defeat enemies.') },
    { id: 'level', kind: 'click', scene: ['campaign'], rewind: true,
      target: () => byFirst(['.lvln.open']),
      title: () => T('Выберите уровень', 'Pick a level'),
      text: () => T('Нажмите на подсвеченный <b>первый уровень</b>. Новые уровни открываются по порядку.', 'Tap the highlighted <b>first level</b>. New levels unlock one by one.') },
    { id: 'prep', kind: 'click', scene: ['prep'], rewind: true,
      target: () => byFirst(['#modal [data-act="fight"]']),
      title: () => T('Начало боя', 'Starting a fight'),
      text: () => T('Здесь видно врагов и награды. Нажмите <b>«В бой!»</b>. Первый учебный бой бесплатный до первой победы. В первом бою просто нажимайте на врага. После победы откроются следующие возможности.', 'See enemies and rewards. Tap <b>Fight!</b>. The tutorial battle is free until the first victory. In your first fight, simply tap an enemy. More options unlock after victory.') },
    { id: 'b_actions', kind: 'info', scene: ['battle'],
      target: () => { const a = $('#actions'); if (a && a.children.length && a.getBoundingClientRect().width > 0) return a; return canvasBand(0.18, 0.84, 0.82, 1.0); },
      title: () => T('Ваш ход', 'Your turn'),
      text: () => T('Когда наступает ход героя, внизу появляются его <b>действия</b>: обычная атака и навыки. После сильного навыка нужно подождать несколько ходов.', 'On your hero\'s turn the <b>actions</b> appear at the bottom: a basic attack and skills. After a strong skill you wait a few turns.') },
    { id: 'b_enemy', kind: 'info', scene: ['battle'],
      target: () => canvasBand(0.52, 0.26, 0.97, 0.9),
      title: () => T('Выбор цели', 'Choosing a target'),
      text: () => T('Выберите действие, затем <b>нажмите на врага</b> (или на союзника для лечения). Следите за очередью ходов сверху.', 'Pick an action, then <b>tap an enemy</b> (or an ally for healing). Watch the turn order at the top.') },
    { id: 'b_tools', kind: 'info', scene: ['battle'],
      target: () => byFirst(['.bhud .bright']),
      title: () => T('АВТО и ускорение', 'AUTO and speed'),
      text: () => T('<b>АВТО</b> сражается за вас (откроется после первого прохождения уровня), <b>×2</b> переключает скорость боя: ×1 → ×2 → ×3 → ×1. Сейчас сыграйте бой сами.', '<b>AUTO</b> fights for you (unlocks after you clear the level once), <b>×2</b> cycles battle speed: ×1 → ×2 → ×3 → ×1. For now, play this fight yourself.') },
    { id: 'chest', kind: 'click', scene: ['result'],
      target: () => byFirst(['#modal [data-act="openchest"]']),
      title: () => T('Первая добыча', 'First loot'),
      text: () => T('Откройте сундук, чтобы увидеть полученное снаряжение.', 'Open the chest to see your new equipment.') },
    { id: 'result', kind: 'click', scene: ['result'],
      target: () => byFirst(['#modal [data-act="heroesfrom"]', '#modal [data-act="leave"]']),
      title: () => T('Бой окончен', 'Fight over'),
      text: () => T('Награды получены! Нажмите <b>«Герои»</b>, чтобы усилить отряд.', 'Rewards collected! Tap <b>Heroes</b> to power up your squad.') },
    { id: 'heroes', kind: 'click', scene: ['hub', 'campaign'], rewind: true,
      target: () => byFirst(['[data-act="heroes"]', '[data-act="campheroes"]']),
      title: () => T('Герои и снаряжение', 'Heroes and gear'),
      text: () => T('Нажмите на кнопку <b>«Герои»</b> (шлем), чтобы открыть экран героя.', 'Tap the <b>Heroes</b> button (helmet) to open the hero screen.') },
    { id: 'equip', kind: 'info', scene: ['heroes'],
      target: () => byFirst(['.invL .doll', '.doll']),
      title: () => T('Снаряжение', 'Equipment'),
      text: () => T('Это слоты героя. Сейчас наденем первую найденную вещь. Улучшения откроются позже.', 'These are your hero’s slots. Equip your first piece of loot. Upgrades unlock later.') },
    { id: 'bag', kind: 'click', scene: ['heroes'],
      target: () => byFirst(['.bag [data-act="item"]']),
      title: () => T('Сумка', 'Bag'),
      text: () => T('Нажмите на найденный предмет и наденьте его на героя. Затем вернитесь к кампании и испытайте усиленный отряд.', 'Tap a piece of loot and equip it on your hero. Then return to the campaign and try your stronger squad.') },
    { id: 'wear', kind: 'click', scene: ['modal'],
      target: () => byFirst(['#modal [data-act="equip"]']),
      title: () => T('Усильте героя', 'Equip your hero'),
      text: () => T('Нажмите «Надеть». Теперь снаряжение усилит отряд в следующем бою.', 'Tap Equip. Your equipment will strengthen the squad in the next fight.') },
    { id: 'done', kind: 'card', scene: ['hub', 'campaign', 'heroes'],
      title: () => T('Обучение завершено!', 'Tutorial complete!'),
      text: () => T('Теперь вы знаете основы боя и снаряжения. Продолжайте кампанию: прокачка, магазин и питомцы будут открываться поэтапно.', 'You know combat and equipment basics. Continue the campaign to unlock talents, the shop and companions step by step.'),
      buttons: () => [{ label: T('В игру!', 'Let\'s play!'), act: 'finish', primary: true }] }
  ];

  /* ---------- Состояние ---------- */
  let idx = 0, active = false, timer = 0, stepSince = 0, lastSig = '', lastBoxSig = '', scrolledFor = '';
  let root, dims, ring, arrow, box, elTitle, elText, elBtns, elCount, elSkip;
  const done = () => { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } };
  const saveStep = id => { try { localStorage.setItem(STEP_KEY, id); } catch (e) { /* */ } };
  const loadStep = () => { try { const id = localStorage.getItem(STEP_KEY); const i = STEPS.findIndex(s => s.id === id); return i; } catch (e) { return -1; } };

  /* ---------- Разметка ---------- */
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'tutorial-overlay';
    root.innerHTML = '<div class="tut-dim" data-p="t"></div><div class="tut-dim" data-p="b"></div><div class="tut-dim" data-p="l"></div><div class="tut-dim" data-p="r"></div>' +
      '<div class="tut-ring"><i></i></div><div class="tut-arrow"><svg viewBox="0 0 48 32" aria-hidden="true"><path d="M2 16h30M24 4l16 12-16 12" fill="none" stroke="#2a160c" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 16h30M24 4l16 12-16 12" fill="none" stroke="#ffd45e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
      '<div class="tut-box" role="dialog" aria-live="polite"><div class="tut-top"><span class="tut-count"></span><button class="tut-skip" type="button"></button></div>' +
      '<div class="tut-title"></div><div class="tut-text"></div><div class="tut-buttons"></div></div>';
    document.body.appendChild(root);
    dims = $$('.tut-dim', root); ring = $('.tut-ring', root); arrow = $('.tut-arrow', root); box = $('.tut-box', root);
    elTitle = $('.tut-title', root); elText = $('.tut-text', root); elBtns = $('.tut-buttons', root); elCount = $('.tut-count', root); elSkip = $('.tut-skip', root);
    elSkip.onclick = function () { finish(); };
    // нажатие вне подсвеченной области на блокирующем шаге — подсказка «трясётся»
    dims.forEach(d => d.addEventListener('pointerdown', function (e) { if (!d.classList.contains('block')) return; e.preventDefault(); nudge(); }));
  }
  function nudge() { if (!ring) return; ring.classList.remove('shake'); void ring.offsetWidth; ring.classList.add('shake'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }

  /* ---------- Управление шагами ---------- */
  function go(i) {
    if (i < 0 || i >= STEPS.length) return finish();
    idx = i; stepSince = Date.now(); lastSig = ''; lastBoxSig = ''; scrolledFor = '';
    saveStep(STEPS[i].id); renderText();
  }
  const next = () => go(idx + 1);
  function renderText() {
    const s = STEPS[idx]; if (!root) return;
    elTitle.textContent = s.title(); elText.innerHTML = s.text(); elBtns.innerHTML = '';
    const total = STEPS.filter(x => x.kind !== 'card').length, n = STEPS.slice(0, idx + 1).filter(x => x.kind !== 'card').length;
    elCount.textContent = s.kind === 'card' ? '' : T('Шаг ', 'Step ') + n + ' / ' + total;
    elSkip.textContent = T('Пропустить обучение', 'Skip tutorial'); elSkip.style.display = s.id === 'welcome' || s.id === 'done' ? 'none' : '';
    const btns = s.buttons ? s.buttons() : (s.kind === 'info' ? [{ label: T('Понятно', 'Got it'), act: 'next', primary: true }] : []);
    btns.forEach(b => { const el = document.createElement('button'); el.type = 'button'; el.className = 'tut-btn' + (b.primary ? ' primary' : ''); el.textContent = b.label; el.onclick = function () { if (b.act === 'next') next(); else finish(); }; elBtns.appendChild(el); });
    box.classList.toggle('card', s.kind === 'card');
  }

  /* ---------- Расчёт геометрии ---------- */
  const vp = () => ({ w: window.innerWidth || document.documentElement.clientWidth, h: window.innerHeight || document.documentElement.clientHeight });
  function safe() {
    const p = document.getElementById('tut-safe') || (function () { const d = document.createElement('div'); d.id = 'tut-safe'; document.body.appendChild(d); return d; })();
    const cs = getComputedStyle(p), g = v => parseFloat(v) || 0;
    return { t: g(cs.paddingTop), r: g(cs.paddingRight), b: g(cs.paddingBottom), l: g(cs.paddingLeft) };
  }
  const inter = (a, b) => { const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left), h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top); return w > 0 && h > 0 ? w * h : 0; };
  function buttonsRects() {                                        // всё, на что игрок может нажать: подсказка старается их не закрывать
    const out = [];
    $$('#ui button, #modal button, #ui [data-act], #modal [data-act]').forEach(el => { const r = el.getBoundingClientRect(); if (r.width > 14 && r.height > 14) out.push({ left: r.left, top: r.top, width: r.width, height: r.height }); });
    return out;
  }
  function placeBox(tr) {
    const V = vp(), S = safe(), M = 10, ar = 46, cl = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));
    const full = Math.min(380, V.w - 2 * M - S.l - S.r), widths = full > 280 ? [full, Math.max(250, Math.round(full * 0.72))] : [full];   // на тесной области пробуем узкую подсказку
    const forb = buttonsRects(), tgt = tr ? { left: tr.left - 10, top: tr.top - 10, width: tr.width + 20, height: tr.height + 20 } : null;
    let best = null;
    widths.forEach(bw0 => {
      box.style.width = bw0 + 'px'; box.style.maxHeight = Math.max(120, V.h - 2 * M - S.t - S.b) + 'px';
      const bw = box.offsetWidth || bw0, bh = box.offsetHeight || 180;
      const minX = M + S.l, maxX = V.w - bw - M - S.r, minY = M + S.t, maxY = V.h - bh - M - S.b, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
      const cands = [];
      if (tr) {
        const cx = tr.left + tr.width / 2 - bw / 2, cy = tr.top + tr.height / 2 - bh / 2, pad = 14;
        cands.push([cx, tr.top + tr.height + pad + ar], [cx, tr.top - bh - pad - ar], [tr.left + tr.width + pad + ar, cy], [tr.left - bw - pad - ar, cy]);
      }
      cands.push([minX, minY], [maxX, minY], [minX, maxY], [maxX, maxY], [mx, minY], [mx, maxY], [minX, my], [maxX, my]);
      cands.forEach(c => {
        const r = { left: cl(c[0], minX, maxX), top: cl(c[1], minY, maxY), width: bw, height: bh };
        let sc = 0; if (tgt) { const o = inter(r, tgt); sc += o * 1000 + (o ? 1e9 : 0); }
        forb.forEach(f => { sc += inter(r, f) * 2; });
        if (tr) sc += Math.hypot(r.left + bw / 2 - (tr.left + tr.width / 2), r.top + bh / 2 - (tr.top + tr.height / 2)) * 3;
        sc += (bw0 === full ? 0 : 400);                                 // при равных условиях предпочитаем обычную ширину
        if (!best || sc < best.sc) best = { sc: sc, r: r, w: bw0 };
      });
    });
    box.style.width = best.w + 'px';
    box.style.left = best.r.left + 'px'; box.style.top = best.r.top + 'px'; box.style.right = 'auto'; box.style.bottom = 'auto';
    return best.r;
  }
  function placeCard() { const V = vp(), bw = Math.min(420, V.w - 24); box.style.width = bw + 'px'; box.style.maxHeight = (V.h - 24) + 'px'; const bh = box.offsetHeight || 200; box.style.left = Math.max(12, (V.w - bw) / 2) + 'px'; box.style.top = Math.max(12, (V.h - bh) / 2) + 'px'; }
  function setDims(tr, block, soft) {
    const V = vp(); const shade = soft ? 0.28 : (block ? 0.62 : 0.4);
    dims.forEach(d => { d.style.background = 'rgba(8,4,2,' + shade + ')'; d.classList.toggle('block', !!block); });
    const set = (d, l, t, w, h) => { d.style.left = l + 'px'; d.style.top = t + 'px'; d.style.width = Math.max(0, w) + 'px'; d.style.height = Math.max(0, h) + 'px'; };
    const [dt, db, dl, dr] = dims;
    if (!tr) { set(dt, 0, 0, V.w, V.h); set(db, 0, 0, 0, 0); set(dl, 0, 0, 0, 0); set(dr, 0, 0, 0, 0); return; }
    const p = 8, x = Math.max(0, tr.left - p), y = Math.max(0, tr.top - p), w = Math.min(V.w - x, tr.width + 2 * p), h = Math.min(V.h - y, tr.height + 2 * p);
    set(dt, 0, 0, V.w, y); set(db, 0, y + h, V.w, V.h - y - h); set(dl, 0, y, x, h); set(dr, x + w, y, V.w - x - w, h);
    ring.style.left = x + 'px'; ring.style.top = y + 'px'; ring.style.width = w + 'px'; ring.style.height = h + 'px';
  }
  function placeArrow(tr, boxR) {
    const tcx = tr.left + tr.width / 2, tcy = tr.top + tr.height / 2, bcx = boxR.left + boxR.width / 2, bcy = boxR.top + boxR.height / 2;
    let dx = bcx - tcx, dy = bcy - tcy; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    // точка на границе кольца в сторону подсказки
    const hw = tr.width / 2 + 12, hh = tr.height / 2 + 12, k = Math.min(hw / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6));
    const ex = tcx + dx * k, ey = tcy + dy * k, off = 30, ax = ex + dx * off, ay = ey + dy * off;
    const ang = Math.atan2(-dy, -dx) * 180 / Math.PI;                // стрелка смотрит на цель
    arrow.style.left = ax + 'px'; arrow.style.top = ay + 'px'; arrow.style.transform = 'translate(-50%,-50%) rotate(' + ang + 'deg)';
  }

  /* ---------- Основной цикл ---------- */
  function findStepFor(sc) {                                         // ближайший шаг, подходящий текущему экрану
    let best = -1, bd = 1e9;
    STEPS.forEach((s, i) => {
      if (s.scene.indexOf(sc) < 0 || s.kind === 'card') return;
      if (i < idx && !s.rewind) return;
      const d = Math.abs(i - idx) + (i < idx ? 0.5 : 0); if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  const disabledOnPlatform = () => typeof window.__skipVkPlayTutorial === 'function' && window.__skipVkPlayTutorial();
  function stopOverlay() {
    active = false; clearInterval(timer); timer = 0;
    if (root) root.classList.remove('on');
  }
  function hideAll() { root.classList.remove('on'); }
  function tick() {
    if (!active) return;
    if (disabledOnPlatform()) { stopOverlay(); return; }
    build(); const sc = scene();
    // В первом бою подсказка находится в самой панели, а кнопка — вне прокрутки.
    // Блокирующий оверлей не должен перехватывать прокрутку или нажатия.
    if (sc === 'prep' && $('#modal .training-prep')) { hideAll(); return; }
    // В первой миссии инструкции встроены в HUD; оверлей не заслоняет бой.
    if (sc === 'battle' && $('.training-battle')) {
      if (idx < STEPS.findIndex(x=>x.id==='chest')) go(STEPS.findIndex(x=>x.id==='chest'));
      hideAll(); return;
    }
    if(sc==='result'&&$('#modal .result.lose')){hideAll();return;}
    if(sc==='result'&&STEPS[idx].id==='chest'&&!$('#modal [data-act="openchest"]')){next();return;}
    if(sc==='heroes'&&STEPS[idx].id==='bag'&&!$('.bag [data-act="item"]')){go(STEPS.findIndex(x=>x.id==='done'));return;}
    if(sc==='modal'&&STEPS[idx].id==='wear'&&!$('#modal [data-act="equip"]')){go(STEPS.findIndex(x=>x.id==='done'));hideAll();return;}
    const s = STEPS[idx];
    if (s.scene.indexOf(sc) < 0) {                                   // игрок на другом экране
      const j = findStepFor(sc);
      if (j >= 0 && j !== idx) { go(j); return tick(); }
      if (sc === 'modal' || sc === 'other' || (s.kind === 'card' && sc !== 'hub')) { hideAll(); return; }
      hideAll(); return;
    }
    root.classList.add('on');
    if (s.kind === 'card') {                                          // окно по центру на затемнённом экране
      root.classList.remove('click'); ring.style.display = 'none'; arrow.style.display = 'none';
      setDims(null, true, false); dims[0].classList.add('block'); placeCard(); return;
    }
    const tEl = s.target ? s.target() : null;                          // элемент страницы либо готовый прямоугольник (область холста боя)
    const tr = tEl ? (tEl.nodeType ? rectOf(tEl) : tEl) : null;
    const isClick = s.kind === 'click';
    if (!tr) {                                                        // цель ещё не появилась
      ring.style.display = 'none'; arrow.style.display = 'none'; setDims(null, false, true); dims.forEach(d => d.classList.remove('block'));
      placeBox(null);
      const miss = Date.now() - stepSince > 6000;                      // долго не находим — даём пропустить шаг
      if (miss && !elBtns.querySelector('.tut-miss')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'tut-btn tut-miss'; b.textContent = T('Пропустить шаг', 'Skip step'); b.onclick = next; elBtns.appendChild(b); }
      return;
    }
    if (s.scroll && tEl && tEl.nodeType && scrolledFor !== s.id) { scrolledFor = s.id; scrollInto(tEl); }
    const sig = [Math.round(tr.left), Math.round(tr.top), Math.round(tr.width), Math.round(tr.height), vp().w, vp().h, idx].join(',');
    ring.style.display = ''; arrow.style.display = isClick ? '' : 'none';
    ring.classList.toggle('tap', isClick); ring.classList.toggle('soft', !!tr.soft);
    root.classList.toggle('click', isClick);
    if (sig !== lastSig) {
      lastSig = sig; setDims(tr, isClick, !!tr.soft);
      const br = placeBox(tr); if (isClick) placeArrow(tr, br);
    }
  }
  function scrollInto(el) {                                          // прокручиваем только внутреннюю панель, а не саму сцену
    let p = el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && p.scrollHeight > p.clientHeight + 2) {
        const pr = p.getBoundingClientRect(), er = el.getBoundingClientRect(), shift = er.top - pr.top - (pr.height - er.height) / 2;
        try { p.scrollTo({ top: p.scrollTop + shift, behavior: 'smooth' }); } catch (e) { p.scrollTop += shift; }
        return;
      }
      p = p.parentElement;
    }
  }

  /* ---------- Нажатие на подсвеченное ---------- */
  document.addEventListener('click', function (e) {
    if (!active) return; const s = STEPS[idx]; if (!s || s.kind !== 'click' || !s.target) return;
    const t = s.target(); if (!t || !t.nodeType || !t.contains(e.target)) return;
    const my = idx; setTimeout(function () {
      if (!active || idx !== my) return;
      const current = scene();
      // Не продвигаем обучение, если кнопка не выполнила действие (например, не хватило энергии).
      if (s.id === 'prep' && current === 'prep') return;
      next();
    }, 260);
  }, true);

  /* ---------- Запуск и завершение ---------- */
  function finish() {
    stopOverlay();
    try { localStorage.setItem(FLAG, '1'); localStorage.removeItem(STEP_KEY); } catch (e) { /* */ }
    if(typeof window.__finishTutorial==='function')window.__finishTutorial();
    try { const raw = localStorage.getItem('magicbattle_save_v1'); if (raw) { const sv = JSON.parse(raw); sv.seenIntro = true; localStorage.setItem('magicbattle_save_v1', JSON.stringify(sv)); } } catch (e) { /* */ }
  }
  function start() {
    if (disabledOnPlatform() || done() || active) return;
    build(); active = true;
    const saved = loadStep(); go(saved > 0 && saved < STEPS.length - 1 ? saved : 0);
    clearInterval(timer); timer = setInterval(tick, 110); tick();
  }
  ['resize', 'orientationchange'].forEach(ev => window.addEventListener(ev, function () { lastSig = ''; setTimeout(function () { lastSig = ''; tick(); }, 150); }));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { lastSig = ''; });
  function restart() { if (disabledOnPlatform()) { stopOverlay(); return; } try { localStorage.removeItem(FLAG); localStorage.removeItem(STEP_KEY); } catch (e) { /* */ } active = false; start(); }

  function retryBattle() { if (disabledOnPlatform()) { stopOverlay(); return; } const n = STEPS.findIndex(x=>x.id==='prep'); if (active) go(n); else if (!done()) { saveStep('prep'); start(); } }
  window.MBTutorial = { start: function () { setTimeout(start, 500); }, restart: restart, isDone: done, skip: finish, retryBattle: retryBattle, _steps: STEPS, _scene: scene };
  window.__startTutorialIfNeeded = window.MBTutorial.start;
})();
