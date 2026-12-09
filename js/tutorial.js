// Tutorial system for Heroes of Astoria — Magic Battle
// Guides new players through core mechanics with highlights and tooltips.
// Can be skipped at the start.
(function () {
  const MB = window.MB;
  if (!MB) return;

  const TUTORIAL_KEY = 'tutorialStep';
  let currentStep = 0;
  let overlay = null;
  let tooltip = null;
  let highlight = null;
  let active = false;

  // Steps definition
  const STEPS = [
    {
      id: 'welcome',
      title: 'Добро пожаловать!',
      text: 'Это короткое обучение по основным механикам игры.<br>Вы узнаете, как сражаться, качать снаряжение и навыки.',
      buttons: [
        { label: 'Начать обучение', action: 'next', primary: true },
        { label: 'Пропустить', action: 'skip' }
      ]
    },
    {
      id: 'campaign',
      title: 'Кампания',
      text: 'Нажмите на кнопку <b>Кампания</b> (мечи), чтобы начать проходить уровни и сражаться с врагами.',
      highlight: '[data-act="campaign"]',
      waitClick: true,
      onEnter: function () {
        // Ensure we're on hub
        if (typeof showHub === 'function') showHub();
      }
    },
    {
      id: 'fight',
      title: 'Начало боя',
      text: 'Выберите первый уровень и нажмите <b>«В бой!»</b>.<br>Каждый бой стоит энергию.',
      highlight: '[data-act="fight"]',
      waitClick: true,
      optional: true
    },
    {
      id: 'battle',
      title: 'Как сражаться',
      text: 'В бою:<br>• Выберите действие внизу (атака или навык)<br>• Нажмите на врага, чтобы применить<br>• Кнопка <b>АВТО</b> включает автобой<br>• <b>×2</b> ускоряет бой<br><br><i>Нажмите в любом месте, чтобы продолжить</i>',
      waitClickAnywhere: true
    },
    {
      id: 'heroes',
      title: 'Герои и снаряжение',
      text: 'Нажмите на кнопку <b>Герои</b> (шлем), чтобы открыть экран героя.',
      highlight: '[data-act="heroes"]',
      waitClick: true,
      onEnter: function () {
        if (typeof showHub === 'function') showHub();
      }
    },
    {
      id: 'equip',
      title: 'Снаряжение',
      text: 'Здесь вы можете:<br>• Надеть предметы из сумки на слоты героя<br>• Улучшить уровень предмета за <b>Искры</b><br>• Смотреть характеристики героя<br><br><i>Нажмите на слот или предмет, чтобы продолжить</i>',
      highlight: '.doll, .slot, .bag',
      waitClick: true
    },
    {
      id: 'skills',
      title: 'Навыки',
      text: 'Прокрутите вниз до дерева навыков.<br>За уровень героя дают очки — тратьте их на узлы дерева, чтобы усиливать героя.<br><br><i>Нажмите на дерево навыков, чтобы продолжить</i>',
      highlight: '.tree, .lvlrow',
      waitClick: true
    },
    {
      id: 'done',
      title: 'Обучение завершено!',
      text: 'Теперь вы знаете основы.<br>Проходите кампанию, качайте героев и собирайте сильное снаряжение. Удачи!',
      buttons: [{ label: 'В игру!', action: 'finish', primary: true }]
    }
  ];

  const TUTORIAL_FLAG = 'magicbattle_tutorial_done_v1';

  function persistTutorial() {
    try {
      localStorage.setItem(TUTORIAL_FLAG, '1');
    } catch (e) {}
  }

  function isTutorialDone() {
    try {
      return localStorage.getItem(TUTORIAL_FLAG) === '1';
    } catch (e) { return false; }
  }

  function createOverlay() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'tutorial-overlay';
    overlay.innerHTML = `
      <div class="tut-spotlight"></div>
      <div class="tut-box">
        <div class="tut-title"></div>
        <div class="tut-text"></div>
        <div class="tut-buttons"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    // Click outside to advance if waiting for click
    overlay.addEventListener('click', function (e) {
      if (!active) return;
      const step = STEPS[currentStep];
      if (step && step.waitClick && e.target === overlay) {
        // Allow click-through for highlighted element
      }
    });
  }

  function showStep(idx) {
    if (idx < 0 || idx >= STEPS.length) {
      finishTutorial();
      return;
    }
    currentStep = idx;
    const step = STEPS[idx];
    createOverlay();
    active = true;
    overlay.classList.add('on');

    const titleEl = overlay.querySelector('.tut-title');
    const textEl = overlay.querySelector('.tut-text');
    const btnsEl = overlay.querySelector('.tut-buttons');
    const spotlight = overlay.querySelector('.tut-spotlight');

    titleEl.textContent = step.title || '';
    textEl.innerHTML = step.text || '';
    btnsEl.innerHTML = '';

    // Position box
    const box = overlay.querySelector('.tut-box');
    box.style.display = 'block';

    // Highlight
    spotlight.style.display = 'none';
    if (step.highlight) {
      const el = document.querySelector(step.highlight);
      if (el) {
        const rect = el.getBoundingClientRect();
        spotlight.style.display = 'block';
        spotlight.style.left = (rect.left - 8) + 'px';
        spotlight.style.top = (rect.top - 8) + 'px';
        spotlight.style.width = (rect.width + 16) + 'px';
        spotlight.style.height = (rect.height + 16) + 'px';
        // Scroll into view if needed
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    // Buttons — только те, что заданы в шаге (без авто-«Далее»)
    if (step.buttons) {
      step.buttons.forEach(function (b) {
        const btn = document.createElement('button');
        btn.className = 'tut-btn' + (b.primary ? ' primary' : '');
        btn.textContent = b.label;
        btn.onclick = function () {
          if (b.action === 'next') nextStep();
          else if (b.action === 'skip' || b.action === 'finish') finishTutorial();
        };
        btnsEl.appendChild(btn);
      });
    }

    // If waiting for click on highlighted element — advance only on click
    if (step.waitClick && step.highlight) {
      const el = document.querySelector(step.highlight);
      if (el) {
        const handler = function (e) {
          el.removeEventListener('click', handler, true);
          setTimeout(nextStep, 250);
        };
        el.addEventListener('click', handler, true);
      } else if (!step.optional) {
        // Element not found — skip after short delay
        setTimeout(nextStep, 800);
      }
    }

    // Advance on any click outside the tooltip (for info steps)
    if (step.waitClickAnywhere) {
      const handler = function (e) {
        if (e.target.closest && e.target.closest('.tut-box')) return;
        document.removeEventListener('click', handler, true);
        setTimeout(nextStep, 200);
      };
      setTimeout(function () {
        document.addEventListener('click', handler, true);
      }, 300);
    }

    if (step.onEnter) {
      try { step.onEnter(); } catch (e) {}
    }
  }

  function nextStep() {
    showStep(currentStep + 1);
  }

  function finishTutorial() {
    active = false;
    if (overlay) overlay.classList.remove('on');
    persistTutorial();
    // Also mark seenIntro in the main save so old help doesn't pop
    try {
      const raw = localStorage.getItem('magicbattle_save_v1');
      if (raw) {
        const save = JSON.parse(raw);
        save.seenIntro = true;
        localStorage.setItem('magicbattle_save_v1', JSON.stringify(save));
      }
    } catch (e) {}
  }

  function startTutorial() {
    if (isTutorialDone()) return;
    // Small delay so hub is rendered
    setTimeout(function () {
      showStep(0);
    }, 600);
  }


  // Следим за сменой сцены и авто-продвигаем обучение
  let lastMode = '';
  function watchScene() {
    if (!active) return;
    const step = STEPS[currentStep];
    if (!step) return;

    // Определяем текущий режим (хак: смотрим на наличие элементов)
    let mode = 'unknown';
    if (document.querySelector('.hubmenu')) mode = 'hub';
    else if (document.querySelector('.bhud') || document.querySelector('[data-act="skill"]')) mode = 'battle';
    else if (document.querySelector('.inv') || document.querySelector('.doll')) mode = 'heroes';
    else if (document.querySelector('.lvln') || document.querySelector('.chbtn')) mode = 'campaign';

    if (mode !== lastMode) {
      lastMode = mode;
      // Авто-продвижение по смене сцены
      if (step.id === 'fight' && mode === 'battle') {
        // Бой начался — переходим к объяснению боя
        setTimeout(nextStep, 400);
      } else if (step.id === 'battle' && mode !== 'battle' && mode !== 'unknown') {
        // Бой закончился — переходим к героям
        setTimeout(nextStep, 400);
      } else if (step.id === 'campaign' && mode === 'campaign') {
        // Игрок открыл кампанию — ждём клика на уровень, но если уже на экране подготовки — дальше
        if (document.querySelector('[data-act="fight"]')) setTimeout(nextStep, 300);
      }
    }
    setTimeout(watchScene, 500);
  }

  // Запускаем наблюдатель при старте обучения
  const origStart = startTutorial;
  startTutorial = function () {
    origStart();
    setTimeout(watchScene, 800);
  };

  // Public API
  window.MBTutorial = {
    start: startTutorial,
    isDone: isTutorialDone,
    skip: finishTutorial
  };

  // Auto-start after hub if needed (hooked from ui.js)
  window.__startTutorialIfNeeded = startTutorial;
})();
