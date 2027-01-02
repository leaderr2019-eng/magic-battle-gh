/* Magic Battle — экраны, бой на canvas, сохранение. */
(function () {
  'use strict';
  const DEV_DEBUG=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
  const MB = window.MB, ART = MB.ART, W = 1280, H = 720, SAVE_KEY = 'magicbattle_save_v1', UIFONT = "'Fira Sans', 'PT Sans', 'Trebuchet MS', sans-serif";
  const $ = s => document.querySelector(s);
  let save, cv, g, ui, modal, scene = { mode: 'load', bg: 'fon_polyana' }, BV = null, heroTab = 'viking', bagFilter = 'all', campCh = 1, scrapRar = 'all', scrapSel = {};

  /* ---------- Локализация RU / EN ---------- */
  const I18N = {
    lang: 'ru',
    dict: {
      ru: {
        settings: 'Настройки', done: 'Готово', close: 'Закрыть', cancel: 'Отмена', back: '← Назад',
        music: 'Музыка', sfx: 'Звуки', language: 'Язык', on: 'Вкл', off: 'Выкл',
        music_on: 'Музыка включена', music_off: 'Музыка выключена',
        sfx_on: 'Звуки включены', sfx_off: 'Звуки выключены',
        lang_ru: 'Русский', lang_en: 'English',
        save_browser: 'Сохранение — в этом браузере',
        campaign: 'Кампания', heroes: 'Герои', lair: 'Логово боссов', coliseum: 'Колизей',
        shop: 'Магазин', rating: 'Рейтинг', clans: 'Кланы', profile: 'Профиль',
        energy: 'Энергия', sparks: 'Искры', ore: 'Руда', clan_coin: 'Клановая монета', gems: 'Изумруды',
        daily_reward: 'Награда за вход',
        player_level: 'Уровень игрока', power: 'Сила', heroes_unlocked: 'Героев открыто',
        my_heroes: 'Мои герои', my_heroes_hint: '— нажмите на героя, и он станет вашим аватаром',
        no_clan: 'Не состоит в клане', clan: 'Клан', lvl_short: 'ур.',
        no_name: 'Без имени', make_avatar: 'Сделать аватаром',
        flee: 'Сдаться', victory: 'Победа', defeat: 'Поражение',
        team: 'Отряд', stats: 'Характеристики', bio: 'Биография', equip: 'Снаряжение',
        upgrade: 'Улучшить', rank_up: 'Повысить ранг', buy: 'Купить', claim: 'Забрать',
        fight: 'В бой!', prepare: 'Подготовка', chapter: 'Глава', stage: 'Уровень',
        boss: 'Босс', locked: 'Закрыто', free: 'Бесплатно',
        by_power: 'По силе', by_level: 'По уровню',
        welcome: 'Добро пожаловать', name_hint: 'Имя от 2 до 16 символов',
        save_name: 'Сохранить',
        toast_music_on: 'Музыка включена', toast_music_off: 'Музыка выключена',
        toast_sfx_on: 'Звуки включены', toast_sfx_off: 'Звуки выключены',
        toast_lang_ru: 'Язык: Русский', toast_lang_en: 'Language: English',
        need_prev: 'Сначала пройдите предыдущий уровень',
        after_clear: 'Доступно после прохождения уровня',
        energy_low: 'Недостаточно энергии',
        settings_title: 'Настройки'
      },
      en: {
        settings: 'Settings', done: 'Done', close: 'Close', cancel: 'Cancel', back: '← Back',
        music: 'Music', sfx: 'Sounds', language: 'Language', on: 'On', off: 'Off',
        music_on: 'Music on', music_off: 'Music off',
        sfx_on: 'Sounds on', sfx_off: 'Sounds off',
        lang_ru: 'Русский', lang_en: 'English',
        save_browser: 'Progress is saved in this browser',
        campaign: 'Campaign', heroes: 'Heroes', lair: 'Boss Lair', coliseum: 'Coliseum',
        shop: 'Shop', rating: 'Ranking', clans: 'Clans', profile: 'Profile',
        energy: 'Energy', sparks: 'Sparks', ore: 'Ore', clan_coin: 'Clan Coin', gems: 'Emeralds',
        daily_reward: 'Daily reward',
        player_level: 'Player level', power: 'Power', heroes_unlocked: 'Heroes unlocked',
        my_heroes: 'My heroes', my_heroes_hint: '— tap a hero to set as your avatar',
        no_clan: 'Not in a clan', clan: 'Clan', lvl_short: 'lv.',
        no_name: 'No name', make_avatar: 'Set as avatar',
        flee: 'Surrender', victory: 'Victory', defeat: 'Defeat',
        team: 'Team', stats: 'Stats', bio: 'Biography', equip: 'Equipment',
        upgrade: 'Upgrade', rank_up: 'Rank up', buy: 'Buy', claim: 'Claim',
        fight: 'Fight!', prepare: 'Prepare', chapter: 'Chapter', stage: 'Stage',
        boss: 'Boss', locked: 'Locked', free: 'Free',
        by_power: 'By power', by_level: 'By level',
        welcome: 'Welcome', name_hint: 'Name must be 2–16 characters',
        save_name: 'Save',
        toast_music_on: 'Music enabled', toast_music_off: 'Music disabled',
        toast_sfx_on: 'Sounds enabled', toast_sfx_off: 'Sounds disabled',
        toast_lang_ru: 'Язык: Русский', toast_lang_en: 'Language: English',
        need_prev: 'Clear the previous stage first',
        after_clear: 'Available after clearing the stage',
        energy_low: 'Not enough energy',
        settings_title: 'Settings'
      }
    },
    t(key) {
      const d = this.dict[this.lang] || this.dict.ru;
      return (d && d[key] != null) ? d[key] : ((this.dict.ru && this.dict.ru[key]) || key);
    },
    setLang(code) {
      this.lang = (code === 'en') ? 'en' : 'ru';
      try { document.documentElement.lang = this.lang; } catch (e) { /* */ }
    }
  };
  const t = (key) => I18N.t(key);

  function T(ru, en) { return I18N.lang === 'en' ? (en != null ? en : ru) : ru; }

  const HERO_I18N = {
    celestia:{en:{name:'Celestia',full:'Celestia',role:'Divine mage · damage and resurrection',bioTitle:'Fallen Star',bio:['Nobody knows her past. A flash brighter than the sun lit the sky of Astoria. A winged stranger fell from the heavens, splitting the earth and opening the entrance to the Abyss.','Travelers found her unconscious at the rift. No one knows where she came from. The light of her staff can bring fallen allies back to life.'],skills:[{name:'Heavenly Ray',desc:'100% Attack against a single enemy. No cooldown.'},{name:'Heavenly Judgment',desc:'100% Attack against all enemies and restores 5–10% maximum HP to each living ally, including Celestia. Cooldown: 3 turns.'},{name:'Resurrection',desc:'Revives one fallen ally with 30% of maximum health. Cooldown: 6 turns.'}]}},

    viking: {
      en: {
        name: 'Torvald', full: 'Torvald Redbeard', role: 'Warrior · AoE damage',
        bioTitle: 'Terror of the Northern Fjords',
        bio: [
          'Torvald comes from the Northern Fjords, where children learn to throw an axe before they learn to walk. Once he bet he could hurl his axe across the entire fjord. The axe flew past the horizon and is still missing — and ever since Torvald has been proving to every stranger that he throws farther than anyone.',
          'He has never trimmed his beard. By his own account it hides a spare axe, a chunk of smoked cheese, and a lucky coin. No one dares check.',
          'Torvald is loud, stubborn, and always charges first. He fears only one thing — tickling — but it is best not to remind him.'
        ],
        skills: [
          { name: 'Axe Throw', desc: 'Basic attack on one target.' },
          { name: 'Ground Slam', desc: 'Hits all enemies for 80% Attack.' },
          { name: 'War Cry', desc: 'Whole team deals 20% more damage for 2 turns.' }
        ]
      }
    },
    knight: {
      en: {
        name: 'Lyra', full: 'Lyra Shining Blade', role: 'Fast single-target damage',
        bioTitle: 'Young Guard of the Sun Outpost',
        bio: [
          'Lyra is the youngest daughter of a guard at the Sun Outpost. From the age of eight she trained on straw dummies and dreamed of a real sword. When her father gave her a blade of pure light, the dummies never stood a chance again.',
          'She is polite, disciplined, and slightly embarrassed by how much she enjoys a fair fight. In battle the light of her blade blinds foes before they even raise a shield.',
          'Lyra left the outpost to prove that courage is not measured in years — and to find a worthy company of heroes.'
        ],
        skills: [
          { name: 'Light Wave', desc: 'Basic attack on one target.' },
          { name: 'Radiant Strike', desc: '140% Attack, always crits.' },
          { name: 'Stance', desc: '+50% dodge until your next turn.' }
        ]
      }
    },
    gnome: {
      en: {
        name: 'Born', full: 'Born the Anvil', role: 'Tank · team defense',
        bioTitle: 'Master of the Deep Forge',
        bio: [
          'Born spent half his life in the mines and the other half at the anvil. His hammer can crack rock and still carefully straighten a bent horseshoe.',
          'He speaks little, eats a lot, and trusts only those who have stood with him under a collapsing ceiling. His iron guard has saved more than one squad.',
          'Born joined the heroes after a cave-in: he held the tunnel alone until everyone escaped, then calmly walked out last.'
        ],
        skills: [
          { name: 'Throwing Hammer', desc: 'Basic attack on one target.' },
          { name: 'Molten Hammer', desc: '220% Attack on one target.' },
          { name: 'Iron Guard', desc: 'Shields the team.' }
        ]
      }
    },
    witch: {
      en: {
        name: 'Burlya', full: 'Burlya', role: 'Support · heal & poison',
        bioTitle: 'Swamp Brewmistress',
        bio: [
          'Burlya cooked a soup of swamp lilies and climbed into the cauldron to taste it. She never climbed out: the cauldron became her home, her armor, and her way of travel.',
          'Her potions heal almost anything, though they taste like mud and an old boot. Her poisons are even better than her cures — Burlya calls that her greatest talent.',
          'The Mushroom King banished her from the swamp, deciding her brews were more dangerous than his spores. Now she dreams of going home and turning the king into stew.'
        ],
        skills: [
          { name: 'Flask', desc: 'Basic attack, 90% Attack.' },
          { name: 'Poison Brew', desc: 'Poisons all enemies for 3 turns.' },
          { name: 'Healing Draught', desc: 'Heals the whole team for 25% HP.' }
        ]
      }
    },
    wizard: {
      en: {
        name: 'Merlius', full: 'Merlius the Stargazer', role: 'Mage · crowd control',
        bioTitle: 'Star Keeper of Crystal Peak',
        bio: [
          'For three hundred years Merlius lived atop Crystal Peak and counted the stars. He almost finished when a Crystal Wyrmling settled on the peak and stars began falling from the sky. Merlius lost count and was deeply offended.',
          'His magic is powerful but absent-minded. Sometimes ice shackles become a snowfall, and a fireball becomes a cabbage pie. The pies, however, are excellent.',
          'Merlius wants to restore peace to the sky and finally finish counting the stars. He says only a few million remain.'
        ],
        skills: [
          { name: 'Magic Bolt', desc: 'Basic attack on one target.' },
          { name: 'Ice Shackles', desc: '120% Attack and freeze: target skips a turn.' },
          { name: 'Curse', desc: '60% Attack to all enemies; they take 25% more damage.' }
        ]
      }
    },
    archer: {
      en: {
        name: 'Yarra', full: 'Yarra Flamebloom', role: 'Archer · fire damage',
        bioTitle: 'Archer of the Burning Grove',
        bio: [
          'Yarra grew up in an elven grove where trees bloom with fire and leaves never burn. She learned to shoot before she could speak, and still answers questions with a bullseye shot.',
          'Her arrows ignite on their own the moment she gets angry. Even dragons prefer not to annoy her.',
          'She seeks her grandmother’s ancient bow, said to be hidden somewhere on Crystal Peak.'
        ],
        skills: [
          { name: 'Fire Arrow', desc: '100% Attack. On a burning target, adds a burn stack (max 3) and refreshes it for 3 turns.' },
          { name: 'Arrow Rain', desc: '70% Attack to all enemies.' },
          { name: 'Ignite', desc: 'Deals 110% of Attack as damage and sets the enemy on fire for 3 turns. Burn damage depends on the target’s maximum HP and decreases each turn. Stacks up to 3 times. Fire Arrow strengthens the burn and refreshes its duration.' }
        ]
      }
    },
    boar: {
      en: {
        name: 'Sir Grunt', full: 'Sir Grunt', role: 'Paladin · tank & heal',
        bioTitle: 'Knight of the Crystal Trough',
        bio: [
          'Sir Grunt is the only boar ever knighted. It happened after he single-handedly pulled the royal carriage from a swamp and barely got dirty. Almost.',
          'He wears armor polished to a shine and always speaks very politely — even to trolls. Especially to trolls, because after talking to him they are usually on the ground.',
          'Grunt believes the best medicine is a warm word and a sturdy shield. Friends agree: under his shield it is genuinely warm.'
        ],
        skills: [
          { name: 'Mace Smash', desc: 'Charges and hits one target.' },
          { name: 'Holy Light', desc: 'Heals the whole team for 18% HP.' },
          { name: 'Shield Oath', desc: 'Shield an ally for 30% of their HP.' }
        ]
      }
    },
    ninja: {
      en: {
        name: 'Kira', full: 'Kira the Shadow', role: 'Assassin · crits & dodge',
        bioTitle: 'Champion of the Coliseum',
        bio: [
          'No one knows where Kira came from. One day she simply appeared in the Coliseum, defeated every champion in a row, and vanished in a puff of smoke — forgetting her reward.',
          'They say she can walk a tightrope of spider silk and hide in her own shadow. Kira says little, but every word hits hard.',
          'She will join only those who prove their strength on all ten Coliseum arenas.'
        ],
        skills: [
          { name: 'Shuriken', desc: 'Basic attack on one target.' },
          { name: 'Shadow Strike', desc: 'Sneaks in: 180% Attack, always crits.' },
          { name: 'Smoke Screen', desc: '+50% dodge until your next turn; stealth from targeted attacks and guaranteed hits with double damage next turn.' }
        ]
      }
    },
    burum: {
      en: {
        name: 'Burum', full: 'Burum', role: 'Druid · healing & shields',
        bioTitle: 'Forest Healer of the Quiet Thicket',
        bio: [
          'Burum was supposed to sleep every winter, like any decent bear. But every winter a queue formed at his den: a hedgehog with a splinter, a squirrel with a toothache, an elk with a cold. After the third sleepless winter Burum waved his paw at sleep and became a healer: at least the queue moved faster.',
          'He carved his staff from a branch of the oak he once finally dozed off under, and the golden acorn on it grew by itself, probably out of gratitude. The bell on his belt rings whenever someone nearby is in pain. Burum never cuts the mushrooms on his hood: he gave each one a name and greets them every morning. All his potions are brewed with honey, so a happy swarm of bees always follows him.'
        ],
        skills: [
          { name: 'Staff Strike', desc: 'Runs up and hits one target with the staff.' },
          { name: 'Healing Honey', desc: 'Heals the whole team for 20% HP.' },
          { name: 'Bark Guard', desc: 'Shields the whole team for 12% of each ally\'s HP.' }
        ]
      }
    }
  };

  const ENEMY_EN = {
    goblin: 'Forest Goblin', wolf: 'Grey Wolf', penek: 'Stump Cone-thrower', kobold: 'Kobold Bomber',
    bat: 'Bat', beetle: 'Stone Beetle', frog: 'Spear Frog', mosquito: 'Blood Mosquito',
    sporeling: 'Spore Mushroom', trollkid: 'Troll Cub', spider: 'Cave Spider', shaman: 'Goblin Shaman',
    imp: 'Ice Imp', yeti: 'Baby Yeti', guard: 'Crystal Guard', hedgehog: 'Spiky Hedgehog',
    rat: 'Ore Rat', bear: 'Cave Bear', wisp: 'Swamp Wisp', shard: 'Crystal Shard'
  };
  const BOSS_EN = {
    golem: { name: 'Meadow Golem', mech: 'Every 3 turns smashes the ground, hitting all heroes.' },
    kirka: { name: 'Foreman Kirka', mech: 'Throws dynamite at a group of heroes.' },
    king: { name: 'Mushroom King', mech: 'Every 3 turns heals itself and minions; attacks poison.' },
    troll: { name: 'Cave Troll', mech: 'Enrage: below 50% HP acts twice per round.' },
    dragon: { name: 'Crystal Wyrmling', mech: 'Every second turn breathes ice and freezes a hero; every 4 turns shields itself.' },
    minotaur: { name: 'Arena Minotaur', mech: 'Blind rage: below 50% HP acts twice; axe hits stun (15%).' },
    andoor: { name: 'Lich King Andoor', mech: 'Two attacks: blight orb hits one hero, soul vortex is the second. Attacks curse (30%); every 4 turns self-shields and gains poison immunity for 2 turns.' }
  };
  const CHAPTER_EN = {
    1: 'Magic Meadow', 2: 'Abandoned Mine', 3: 'Mushroom Swamp', 4: "Troll's Lair", 5: 'Crystal Peak'
  };
  const RARITY_EN = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  const LAIR_EN = ['Normal', 'Hard', 'Nightmare'];
  const SLOT_EN = { weapon: 'Weapon', helmet: 'Helmet', chest: 'Armor', gloves: 'Gloves', boots: 'Boots', amulet: 'Amulet' };
  const STATUS_EN = { poisonImmune: 'Poison immunity', poison: 'Poison', burn: 'Burn', freeze: 'Freeze', curse: 'Curse', warcry: 'War Cry', stance: 'Stance', stun: 'Stun', enrage: 'Enrage', noheal: 'No healing', rage: 'Rage' };
  const CHEST_EN = { wood: 'Wooden Chest', green: 'Green Chest', blue: 'Blue Chest', purple: 'Purple Chest', gold: 'Golden Chest' };
  const POTION_EN = { s: 'Small Energy Flask', m: 'Medium Energy Flask', l: 'Large Energy Flask' };

  function heroLoc(key, field) {
    const pack = HERO_I18N[key];
    if (I18N.lang === 'en' && pack && pack.en && pack.en[field] != null) return pack.en[field];
    const h = MB.HEROES[key];
    if (!h) return key;
    return h[field] != null ? h[field] : key;
  }
  function heroBio(key) {
    const pack = HERO_I18N[key];
    if (I18N.lang === 'en' && pack && pack.en && Array.isArray(pack.en.bio)) return pack.en.bio;
    const h = MB.HEROES[key];
    return (h && Array.isArray(h.bio)) ? h.bio : [];
  }
  function skillLoc(heroKey, idx, field) {
    const pack = HERO_I18N[heroKey];
    if (I18N.lang === 'en' && pack && pack.en && pack.en.skills && pack.en.skills[idx] && pack.en.skills[idx][field] != null)
      return pack.en.skills[idx][field];
    const h = MB.HEROES[heroKey];
    return h && h.skills && h.skills[idx] ? (h.skills[idx][field] || '') : '';
  }
  function enemyLoc(key) {
    if (I18N.lang === 'en' && ENEMY_EN[key]) return ENEMY_EN[key];
    const e = MB.ENEMIES[key]; return e ? e.name : key;
  }
  function bossLoc(key, field) {
    field = field || 'name';
    if (I18N.lang === 'en' && BOSS_EN[key] && BOSS_EN[key][field]) return BOSS_EN[key][field];
    const b = MB.BOSSES[key];
    if (!b) return key;
    return field === 'mech' ? (b.mechText || '') : (b.name || key);
  }
  function chapterLoc(n) {
    if (I18N.lang === 'en' && CHAPTER_EN[n]) return CHAPTER_EN[n];
    const c = MB.CHAPTERS[n - 1]; return c ? c.name : '';
  }
  function rarityLoc(r) {
    if (I18N.lang === 'en' && RARITY_EN[r] != null) return RARITY_EN[r];
    return (MB.RARITY[r] && MB.RARITY[r].name) ? MB.RARITY[r].name : '';
  }
  function unitName(u) {
    if (!u) return '';
    if (u.side === 'hero' || (u.key && MB.HEROES[u.key])) return heroLoc(u.key, 'name');
    if (u.boss || (u.key && MB.BOSSES[u.key])) return bossLoc(u.key, 'name');
    return enemyLoc(u.key || u.type);
  }

  /* ---------- Передний план локации (редактируемые части) ---------- */
  const FG_DEF = {
    fon_polyana: { sw: 2741, sh: 1530, parts: { l: { img: 'fon_polyana_fg_l', bx: [0, 1018, 723, 1529] }, r: { img: 'fon_polyana_fg_r', bx: [2162, 978, 2740, 1529] } } },
    fon_shahta: { sw: 2752, sh: 1536, parts: { l: { img: 'fon_shahta_fg_l', bx: [0, 1023, 1094, 1535] }, r: { img: 'fon_shahta_fg_r', bx: [2210, 996, 2751, 1535] } } },
    fon_mashroom: { sw: 2752, sh: 1536, parts: { l: { img: 'fon_mashroom_fg_l', bx: [0, 1069, 874, 1535] }, r: { img: 'fon_mashroom_fg_r', bx: [1812, 1036, 2751, 1535] } } },
    fon_cavetroll: { sw: 2752, sh: 1536, parts: { l: { img: 'fon_cavetroll_fg_l', bx: [0, 597, 805, 1535] }, r: { img: 'fon_cavetroll_fg_r', bx: [1613, 996, 2751, 1535] } } },
    fon_crystaallsnow: { sw: 2752, sh: 1536, parts: { l: { img: 'fon_crystaallsnow_fg_l', bx: [0, 1204, 637, 1535] }, r: { img: 'fon_crystaallsnow_fg_r', bx: [2218, 1136, 2751, 1535] } } },
    fon_lich: { sw: 1280, sh: 720, parts: { b: { img: 'fon_lich_fg_b', bx: [0, 502, 1279, 719] } } },
    fon_abyss: { sw: 1672, sh: 941, parts: { b: { img: 'fon_abyss_fg_b', bx: [0, 0, 1671, 940] } } }
  };
  const FG_LABEL = { fon_polyana: 'Поляна', fon_shahta: 'Шахта', fon_mashroom: 'Болото', fon_cavetroll: 'Логово', fon_crystaallsnow: 'Пик', fon_lich: 'Арена Лича', fon_abyss: 'Бездна' };
  // зафиксированные вручную позиции частей фона (редактор «Передний план») — умолчания, localStorage может перекрывать
  const FG_POS_DEF = {
    fon_polyana: { l: [-3.94, 0, 1], r: [4.92, 0.98, 1] },
    fon_shahta: { l: [0, 0, 1], r: [0, 0, 1] },
    fon_mashroom: { l: [-4.92, 0, 1], r: [0, 0, 1] },
    fon_cavetroll: { l: [-3.94, -0.98, 1], r: [3.94, -1.97, 1] },
    fon_crystaallsnow: { l: [-4.92, 0.98, 1], r: [3.94, 1.97, 1] },
    fon_lich: { b: [0, 0, 1] },
    fon_abyss: { b: [0, 0, 1] }
  };
  const FG_PART_LABEL = { l: 'Левая', r: 'Правая', b: 'Слой' };
  let FG = { sel: 'l', drag: null }, FG_POS = {};
  try { FG_POS = JSON.parse(localStorage.getItem('magicbattle_fg_v1')) || {}; } catch (e) { FG_POS = {}; }
  const fgSave = () => { try { localStorage.setItem('magicbattle_fg_v1', JSON.stringify(FG_POS)); } catch (e) { /* хранилище недоступно */ } };
  function fgParts(bg) { const def = FG_DEF[bg]; return def ? Object.keys(def.parts) : []; }
  function fgPos(bg) { const d = FG_POS[bg] || (FG_POS[bg] = {}); fgParts(bg).forEach(k => { if (!d[k]) d[k] = (FG_POS_DEF[bg] && FG_POS_DEF[bg][k]) ? FG_POS_DEF[bg][k].slice() : [0, 0, 1]; }); return d; }
  function fgRect(def, part) {
    const kx = (W + 20) / def.sw, ky = (H + 20) / def.sh;
    const x = -10 + part.bx[0] * kx, y = -10 + part.bx[1] * ky;
    const w = (part.bx[2] - part.bx[0] + 1) * kx, h = (part.bx[3] - part.bx[1] + 1) * ky;
    return { x: x, y: y, w: w, h: h, cx: x + w / 2, cy: y + h / 2 };
  }
  function drawFgParts(ctx, editor) {
    const def = FG_DEF[scene.bg]; if (!def) return; const d = fgPos(scene.bg);
    fgParts(scene.bg).forEach(k => {
      const part = def.parts[k], pos = d[k] || [0, 0, 1], r = fgRect(def, part), s = pos[2] || 1;
      const x = r.cx + (pos[0] || 0) - r.w * s / 2, y = r.cy + (pos[1] || 0) - r.h * s / 2, w = r.w * s, h = r.h * s;
      const im = ART.fg(part.img);
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x, y, w, h);
      if (editor) {
        ctx.save(); ctx.setLineDash(FG.sel === k ? [] : [10, 7]); ctx.lineWidth = FG.sel === k ? 4 : 2;
        ctx.strokeStyle = FG.sel === k ? '#ffd45e' : 'rgba(255,255,255,.55)'; ctx.strokeRect(x, y, w, h);
        if (FG.sel === k) { ctx.fillStyle = '#ffd45e'; ctx.font = '800 22px ' + UIFONT; ctx.textAlign = 'left'; ctx.fillText(FG_PART_LABEL[k] || k, x + 10, y + 28); }
        ctx.restore();
      }
    });
  }
  let ptSel = 'viking';
  const now = () => new Date();

  /* ---------- Сохранение ---------- */
  function normalizeLoaded(s) {
    if (!s || s.v !== 1) return null;
    const d = MB.newSave(); for (const k in d) if (s[k] === undefined) s[k] = d[k];
    // Existing accounts with real progress or purchases retain full access. Only unfinished novices join the new guide.
    if(s._guideV2===undefined&&!s.seenIntro&&!Object.values(s.progress||{}).some(v=>Number(v)>0)&&!Object.values(s.bosses||{}).some(Boolean)&&!s.clan&&!Object.keys(s._pets?.levels||{}).length&&!(s.paidOrders||[]).length&&Object.values(s.heroes||{}).every(h=>(h?.lvl||1)<=2))s._guideV2=true;
    // Защита старых сохранений: 0 — допустимо; отрицательные/нечисловые значения
    // не должны блокировать восстановление, а дата из будущего — замораживать его.
    const en = s.energy;
    const num = en && (typeof en.val === 'number' || typeof en.val === 'string') ? Number(en.val) : NaN;
    const enVal = Number.isFinite(num) ? Math.max(0, Math.floor(num)) : 0;
    const oldTs = en && (typeof en.ts === 'number' || typeof en.ts === 'string') ? Number(en.ts) : NaN;
    const ts = Number.isFinite(oldTs) && oldTs > 0 ? Math.min(oldTs, Date.now()) : Date.now();
    s.energy = {val: enVal, ts: ts};
    MB.HERO_ORDER.forEach(k => { if (!s.heroes[k]) s.heroes[k] = d.heroes[k]; const h = s.heroes[k]; if (!h.tr) { h.tr = MB.newTree(); delete h.pts; } if (h.xp == null) h.xp = 0; });
    s.bag.forEach(i => { if (i.rank == null) i.rank = 0; i.up = Math.min(i.up || 0, MB.RARITY[i.r].maxUp); i.rank = Math.min(i.rank, MB.rankCap(i)); });
    MB.HERO_ORDER.forEach(k=>{const eq=s.heroes[k].equip||{};for(const sl of MB.SLOTS){const it=eq[sl]&&MB.findItem(s,eq[sl]);if(it?.heroOnly&&it.heroOnly!==k)delete eq[sl];}});
    if (MB.ensureClan) MB.ensureClan(s);
    return s;
  }
  function loadSave() {
    try {
      const n = normalizeLoaded(JSON.parse(localStorage.getItem(SAVE_KEY)));
      if (n) return n;
    } catch (e) { /* нет сохранения */ }
    return MBExperience.newGuidedSave(MB);
  }
  // Хранилище SDK площадки (если есть). Работает и с синхронным, и с Promise-API (раньше результат get() читался синхронно,
  // а у SDK это почти всегда Promise — облако молча не срабатывало).
  function sdkStorage() {
    try { const sdk = window.PikabuSDK; if (sdk && sdk.storage && typeof sdk.storage.get === 'function' && typeof sdk.storage.set === 'function') return sdk.storage; } catch (e) { /* */ }
    return null;
  }
  function cloudSaveGet() {
    try {
      const st = sdkStorage();
      if (!st) return Promise.resolve(null);
      return Promise.resolve(st.get('save')).then(v => { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } } return v || null; }).catch(() => null);
    } catch (e) { return Promise.resolve(null); }
  }
  function cloudSaveSet(data) {
    if (sessionBlocked()||sessionPilot()||!data || (window.PKBAUTH && window.PKBAUTH.key)) return;
    try { const st = sdkStorage(); if (st) Promise.resolve(st.set('save', data)).catch(() => {}); } catch (e) { /* SDK недоступен */ }
  }
  const activeSession=window.MBActiveSession;
  let vkIdentityChanged=false;
  const sessionBlocked=()=>vkIdentityChanged||!!activeSession?.blocked();
  const sessionPilot=()=>!!activeSession?.isPilot();
  // Overlay is outside the VK canvas compositor and captures all gameplay input.
  let sessionOverlay=null;
  function sessionNotice(title,detail,action,label,decline){
    if(!sessionOverlay){
      sessionOverlay=document.createElement('div');sessionOverlay.id='mb-session-notice';sessionOverlay.setAttribute('role','alertdialog');sessionOverlay.setAttribute('aria-modal','true');
      sessionOverlay.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:rgba(13,9,6,.86);font:500 16px Fira Sans,system-ui,sans-serif;color:#f8edd0;text-align:center;';
      document.body.appendChild(sessionOverlay);
    }
    sessionOverlay.replaceChildren();
    const panel=document.createElement('div');panel.style.cssText='max-width:540px;width:100%;padding:24px 20px 20px;box-sizing:border-box;border:2px solid #b78a37;border-radius:16px;background:#302016;box-shadow:0 12px 50px #0008';
    const shield=document.createElement('div');shield.setAttribute('aria-hidden','true');shield.textContent='⛨';shield.style.cssText='font-size:36px;color:#edc66b;line-height:1;margin-bottom:12px';panel.appendChild(shield);
    const heading=document.createElement('h2');heading.textContent=title;heading.style.cssText='margin:0 0 14px;font-size:24px;color:#ffe1a0;';panel.appendChild(heading);
    const p=document.createElement('p');p.textContent=detail;p.style.cssText='line-height:1.55;margin:0 0 22px;white-space:pre-line';panel.appendChild(p);
    if(action){
      const actions=document.createElement('div');actions.style.cssText='display:flex;gap:12px;justify-content:center;flex-wrap:wrap';
      const buttons=[];
      const button=(caption,fn,primary)=>{
        const btn=document.createElement('button');btn.textContent=caption;
        btn.style.cssText='flex:1;min-width:120px;background:'+(primary?'#805a30':'#493c32')+';color:#fff4d8;padding:13px 18px;font:700 16px system-ui;border:2px solid '+(primary?'#d5a74e':'#8c7661')+';border-radius:9px;cursor:pointer';
        btn.onclick=()=>{if(btn.disabled)return;buttons.forEach(b=>b.disabled=true);fn();};buttons.push(btn);actions.appendChild(btn);return btn;
      };
      button(label||'Повторить',action,true);
      if(decline)button('НЕТ',decline,false);
      panel.appendChild(actions);
    }
    sessionOverlay.appendChild(panel);
  }
  function sessionNoticeClear(){if(sessionOverlay){sessionOverlay.remove();sessionOverlay=null;}}
  function sessionStateChanged(st){
    if(st.status==='replaced'||st.status==='resync'){
      clearTimeout(persistTimer);persistTimer=0;MB.net?.stopSessionNetwork?.();
      try{MUSIC.setSuspended(true);SFX.setSuspended(true);}catch{}
      if(st.status==='resync')sessionNotice('Облачный прогресс изменился','Игра приостановлена, чтобы не перезаписать новые данные сервера. Откройте игру заново для загрузки актуального сохранения.',()=>location.reload(),'Загрузить сохранение');
      else sessionNotice('Сессия завершена','В ваш аккаунт выполнен вход с другого устройства.\n\nЧтобы избежать перезаписи прогресса, текущая сессия приостановлена.',()=>{if(activeSession.continueHere())location.reload();else sessionNotice('Хранилище недоступно','Разрешите хранение данных вкладки и повторите вход.',()=>location.reload());},'Продолжить на этом устройстве');
    }else if(st.status==='uncertain'){
      try{MUSIC.setSuspended(true);SFX.setSuspended(true);}catch{}
      sessionNotice('Проверка соединения','Игра временно приостановлена. Проверяем, что эта сессия всё ещё активна. Прогресс не отправляется.');
    }else if(st.status==='active'){
      sessionNoticeClear();try{MUSIC.setSuspended(document.hidden);SFX.setSuspended(document.hidden);}catch{}
      if(gameAssetsReady&&MB.net?.cloud.status().dirty)MB.net.cloud.touch();
    }
  }
  if(activeSession?.enabled)activeSession.onChange=sessionStateChanged;
  async function prepareActiveSession(){
    if(!activeSession?.enabled)return true;
    const pkb=window.PKBAUTH;
    if(!pkb?.expected||!pkb.key||pkb.guest){activeSession.skipGuest();return true;}
    const playerId=pkb.id;
    if(!save||save.playerId!==playerId||save.cloudKey!==pkb.key)return false;
    let busyRetries=0,confirmedGeneration=null;
    for(;;){
      try{
        sessionNotice('Подключение','Проверяем активную сессию и облачное сохранение…');
        const info=await activeSession.claim(playerId,pkb.key,confirmedGeneration);
        if(!info.required){sessionNoticeClear();return true;}
        // A server-confirmed missing save is the only permitted bootstrap.
        // Never replace an existing cloud save with a new local character.
        const remote=await MB.net.cloud.prepareSession(save,info.bootstrap===true);
        const bootstrap=remote.found===false&&info.bootstrap===true;
        const next=normalizeLoaded(JSON.parse(JSON.stringify(bootstrap?save:remote.data)));
        if(!next||(!bootstrap&&remote.data.playerId&&remote.data.playerId!==playerId))throw Error('session_invalid_save');
        const existing=localStorage.getItem(SAVE_KEY);
        if(existing){
          const backupKey=SAVE_KEY+'_session_backup_'+playerId;
          const previous=localStorage.getItem(backupKey);
          if(!previous)localStorage.setItem(backupKey,existing);
          else if(previous!==existing)localStorage.setItem(backupKey+'_'+Date.now(),existing);
        }
        Object.assign(next,{playerId,cloudKey:pkb.key,authSource:'platform',authVerified:true});
        if(bootstrap)await MB.net.cloud.createSessionSave(next);
        await activeSession.ready();
        if(sessionBlocked())return false;
        save=next;syncSkins();sessionNoticeClear();return true;
      }catch(e){
        if(e.code==='session_confirmation_required'){
          // No cloud load/save and no token takeover before an explicit Yes.
          const generation=e.data?.generation;
          const accepted=await new Promise(resolve=>sessionNotice(
            'Игра уже запущена на другом устройстве',
            'Завершить предыдущую сессию и продолжить игру здесь?\n\nЕсли на первом устройстве идёт покупка или бой, лучше сначала завершить его.',
            ()=>resolve(true),'ДА',()=>resolve(false)
          ));
          if(!accepted){
            activeSession.decline();
            sessionNotice('Вход отменён','Игра продолжает работать на первом устройстве. На этом устройстве игра не запущена. Можете закрыть вкладку.',()=>location.reload(),'Проверить снова');
            return false;
          }
          confirmedGeneration=generation;busyRetries=0;continue;
        }
        if(e.code==='session_replaced'||e.code==='session_conflict'){activeSession.revoke();return false;}
        if(e.code==='session_not_enabled'){
          sessionNotice('Режим совместимости','Защита сессий отключена на сервере. Продолжить после повторного подключения?',()=>{if(activeSession.continueHere())location.reload();},'Продолжить');return false;
        }
        if(e.code==='session_busy'){
          if(busyRetries++<8){sessionNotice('Сохранение на другом устройстве','Дожидаемся завершения текущей операции…');await new Promise(resolve=>setTimeout(resolve,1500));}
          else await new Promise(resolve=>sessionNotice('Сохранение на другом устройстве','Операция пока не завершилась. Повторите проверку, не закрывая это окно.',resolve,'Повторить'));
          continue;
        }
        sessionNotice('Не удалось подготовить сессию','Облачное сохранение не изменено. Попробуйте открыть игру заново.',()=>location.reload());return false;
      }
    }
  }
  let persistTimer = 0;
  function persist() {
    if (sessionBlocked() || persistTimer) return;
    persistTimer = setTimeout(() => {
      persistTimer = 0;
      if(sessionBlocked())return;
      save._ts = Date.now();
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* хранилище недоступно */ }
      cloudSaveSet(save);
      if (MB.net && MB.net.cloud) MB.net.cloud.touch();     // облачная копия на нашем сервере (с задержкой и защитой от затирания)
    }, 120);
  }
  // Критическая запись: энергия и метка учебной попытки сохраняются одним JSON.
  function persistTraining() {
    if(sessionBlocked())throw Error("session_replaced");
    save._ts = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    persist();
  }
  function isTrainingStage(ctx) { return !!ctx && ctx.type === 'stage' && ctx.ch === 1 && ctx.st === 1 && !(save.progress[1] > 0); }
  function trainingPending() {
    const a = save && save._tutorialAttempt;
    return !!(a && a.v === 1 && typeof a.id === 'string' && (a.cost === 0 || a.cost === MB.ENERGY.cost) && !(save.progress[1] > 0) && a.id !== save._tutorialSettled);
  }
  let trainingStarting = false, trainingOwner = null;
  let gameAssetsReady = false;
  function recoverTraining(ctx, e, bv) {
    if (trainingOwner !== ctx || (bv && BV !== bv) || (!bv && (!trainingStarting || (BV && BV.ctx !== ctx)))) return;
    console.warn('[training] battle interrupted', e);
    trainingStarting = false; trainingOwner = null;
    BV = null;
    if (bv) { clearInterval(bv.trainingWatch); if (bv.waiting) bv.waiting.cancel(); }
    clock.speed = 1; closeModal();
    if (skipVkPlayTutorial()) {
      showHub();
      toast(trainingPending() ? T('Бой прерван. Повторите попытку без списания энергии.', 'Battle interrupted. Retry without spending energy.') : T('Бой завершён. Прогресс сохранён.', 'Battle ended. Progress saved.'));
      return;
    }
    showCampaign(1);
    if (trainingPending()) {
      if (!skipVkPlayTutorial() && window.MBTutorial) window.MBTutorial.retryBattle();
      openPrep({type:'stage',ch:1,st:1});
      toast(T('Бой прерван. Повторите попытку без списания энергии.', 'Battle interrupted. Retry without spending energy.'));
    } else toast(T('Бой завершён. Прогресс сохранён.', 'Battle ended. Progress saved.'));
  }
  function launchTraining(ctx) {
    if (!isTrainingStage(ctx) || trainingStarting || (BV && BV.training && !BV.trainingCommitted)) return;
    trainingStarting = true;
    // Только первое прохождение 1-1 бесплатно. Первая победа возвращает обычную цену.
    // Единовременная компенсация для застрявших новичков: не требуем ждать час
    // или покупать энергию, если старое сохранение уже пустое.
    const before = {...save.energy}, old = save._tutorialAttempt, oldRecovery = save._starterEnergyRecovered;
    const stamp = Date.now();
    if (MB.energy(save, stamp).val < MB.ENERGY.cost && !save._starterEnergyRecovered) {
      save.energy.val = MB.ENERGY.max;
      save.energy.ts = stamp;
      save._starterEnergyRecovered = true;
    }
    if (!trainingPending()) {
      save._tutorialAttempt = {v:1,id:stamp.toString(36)+'-'+Math.random().toString(36).slice(2),cost:0};
    }
    try { persistTraining(); }
    catch (e) {
      save.energy = before;
      if (old) save._tutorialAttempt = old; else delete save._tutorialAttempt;
      if (oldRecovery === undefined) delete save._starterEnergyRecovered; else save._starterEnergyRecovered = oldRecovery;
      trainingStarting = false;
      toast(T('Не удалось сохранить попытку. Энергия не списана.', 'Could not save attempt. No energy charged.'));
      return;
    }
    if (!oldRecovery && save._starterEnergyRecovered) toast(T('Стартовая энергия восстановлена. Первый бой бесплатный.', 'Starter energy restored. The first battle is free.'));
    ctx.training = true; ctx.trainingId = save._tutorialAttempt.id; trainingOwner = ctx;
    try { Promise.resolve(startBattle(ctx)).catch(e => recoverTraining(ctx,e, BV && BV.ctx === ctx ? BV : null)); }
    catch(e) { recoverTraining(ctx,e,null); }
  }
  function settleTraining(ctx) {
    if (!ctx.training || save._tutorialAttempt?.id !== ctx.trainingId) throw Error('training attempt missing');
    save._tutorialSettled = ctx.trainingId;
    delete save._tutorialAttempt;
    persistTraining();
  }
  // досохранение при закрытии вкладки (в т.ч. то, что ещё ждёт в таймере persist)
  window.addEventListener('beforeunload', () => {
    if(sessionBlocked())return;
    try { save._ts = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* */ }
    if (save) cloudSaveSet(save);
  });

  /* ---------- Сетевые помощники ---------- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const enc = encodeURIComponent;
  const netOn = () => !!(MB.net && MB.net.isRemote && MB.net.isRemote() && MB.net.config && MB.net.config.apiUrl);
  function errText(e) {
    const c = (e && (e.code || e.message)) || '';
    const m = {
      forbidden: T('Недостаточно прав', 'Not enough rights'), not_member: T('Вы не состоите в этом клане', 'You are not in this clan'),
      closed: T('Клан закрыт для вступления', 'The clan is closed'), clan_full: T('В клане нет свободных мест', 'The clan is full'),
      name_taken: T('Клан с таким названием уже существует', 'A clan with this name already exists'), bad_name: T('Недопустимое название клана', 'Invalid clan name'),
      clan_not_found: T('Клан больше не существует', 'The clan no longer exists'), boss_defeated: T('Босс уже повержен на этой неделе', 'The boss is already defeated this week'),
      bad_key: T('Это устройство не привязано к аккаунту: введите код восстановления в Настройках', 'This device is not linked to the account: enter the recovery code in Settings'),
      auth_required: T('Это устройство не привязано к аккаунту: введите код восстановления в Настройках', 'This device is not linked to the account: enter the recovery code in Settings'),
      no_boss_keys:T('Нет ключей босса','No boss keys'), update_required:T('Обновите игру для боя с Личем','Update the game for Lich battles'),
      invalid_hero_save:T('Не удалось проверить характеристики отряда. Проверьте снаряжение и таланты.','Could not validate squad stats. Check equipment and talents.'),
      too_many_requests: T('Слишком часто, подождите немного', 'Too many requests, please wait')
    };
    return m[c] || T('Сервер недоступен, попробуйте позже', 'Server unavailable, try again later');
  }
  /** Заменяет текущее сохранение полученным из облака (локальное — в резервную копию). */
  function applyRemoteSave(remote, source, opts) {
    if(sessionBlocked())return false;
    opts = opts || {};
    const vk=window.VKP;
    if(vk?.key && ((remote?.playerId && remote.playerId!==vk.playerId) || (opts.identity && opts.identity.id!==vk.playerId)))return false;
    let n = null;
    try { n = normalizeLoaded(JSON.parse(JSON.stringify(remote))); } catch (e) { n = null; }
    if (!n) return false;
    try { localStorage.setItem(SAVE_KEY + '_backup', JSON.stringify(save)); } catch (e) { /* */ }
    const keep = { playerId: save.playerId, cloudKey: save.cloudKey, authSource: save.authSource, authVerified: save.authVerified };
    if (opts.identity) { n.playerId = opts.identity.id; n.cloudKey = opts.identity.key; n.authSource = 'guest'; n.authVerified = false; }
    else { Object.assign(n, keep); }
    if(save._abyssIntroSeen===true&&(!opts.identity||opts.identity.id===keep.playerId)&&(!remote.playerId||remote.playerId===keep.playerId))n._abyssIntroSeen=true;
    save = n; syncSkins(); save._ts = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* */ }
    if (MB.net && MB.net.attachContext) MB.net.attachContext(save, persist);
    return true;
  }
  function handleCloudRestore(remote) {
    const go = () => {
      if(sessionBlocked())return;
      if (Number(remote.data?._powerCardsSpendRev||0)<Number(save._powerCardsSpendRev||0) || Number(remote.data?._pikabuCreditRev||0)<Number(save._pikabuCreditRev||0) || Number(remote.data?._bossRev||0)<Number(save._bossRev||0) || Number(remote.data?._petRev||0)<Number(save._petRev||0) || Number(remote.data?._forgeRev||0)<Number(save._forgeRev||0) || Number(remote.data?._newYear2027||0)<Number(save._newYear2027||0)) return;
      if (!gameAssetsReady || BV || pcBusy || trainingStarting || petBusy || forgeBusy || expeditionPending || newYearBusy || pkbBillingBusy) { setTimeout(go, 5000); return; }          // бой не прерываем
      if (save._tutorialSettled && remote.data?._tutorialAttempt?.id === save._tutorialSettled &&
          Number(remote.data._powerCardsSpendRev||0)<=Number(save._powerCardsSpendRev||0) && Number(remote.data._pikabuCreditRev||0)<=Number(save._pikabuCreditRev||0) && Number(remote.data._yooCreditRev||0)<=Number(save._yooCreditRev||0) &&
          Number(remote.data._bossRev||0)<=Number(save._bossRev||0) && Number(remote.data._petRev||0)<=Number(save._petRev||0) && Number(remote.data._forgeRev||0)<=Number(save._forgeRev||0) && Number(remote.data._newYear2027||0)<=Number(save._newYear2027||0) &&
          MB.net.cloud.progressScore(remote.data)<=MB.net.cloud.progressScore(save)) { persist(); return; }
      if (applyRemoteSave(remote.data, 'cloud')) {
        persist(); closeModal(); showHub(); resumeTrainingPrep(); pcResumeReveal(); pushRating(true);
        toast(T('Прогресс восстановлен из облака', 'Progress restored from the cloud'));
      }
    };
    go();
  }
  let authToastShown = false;
  /** Запуск сетевой части: «будим» сервер, сверяем облачное сохранение, лечим регистрацию клана. */
  function bootNetwork() {
    if (!netOn()) return;
    MB.net.state.onAuthProblem = code => { if (authToastShown) return; authToastShown = true; toast(errText({ code: code })); };
    MB.net.wake().then(() => { pushRating(true); healClan(); });
    MB.net.cloud.start(() => save, { onRestore: handleCloudRestore }).then(async()=>{
      if(!save.playerId||!MB.net.cloud.status().rev)return;
      if(pcEnabled()){persist();if(gameAssetsReady&&!BV&&scene.mode==='hub'&&!modal.classList.contains('on')){showHub();pcResumeReveal();}}
      try{
        const j=bossJournal();
        if(j?.phase==='finish'||j?.phase==='buy'){
          if(await MB.net.cloud.lockBoss(false)){try{await recoverBossPending();if(!BV)showHub();}finally{MB.net.cloud.unlockBoss();}}
        } else {
          const r=await bossRequest('/boss/recover',{});
          if(r.session && !j)setBossJournal({phase:'active',clanId:r.session.clanId,payload:{sessionId:r.session.id}});
        }
      }catch(e){}
    });
    // «хвост» сохранения при закрытии/сворачивании вкладки
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && MB.net.cloud.status().dirty) MB.net.cloud.pushNow(false); });
    setInterval(() => { if (save && save.clan && save.clan.id && !save.clan.synced) healClan(); }, 60000);
  }
  /** Сверка «мой клан» ↔ сервер. НИКОГДА не стирает клан из-за временной недоступности или потери данных сервером:
   *  клан есть на сервере, но меня нет → пробуем вступить заново; клана нет (сервер потерял) и я лидер → создаём заново. */
  async function healClan() {
    if(sessionBlocked())return "session_blocked";
    const c = save && save.clan;
    if (!c || !c.id || !netOn() || c.id === MB.net.config.sharedClanId) return 'none';
    const prof = MB.net.getPlayerProfile(save);
    const player = { id: prof.id, name: prof.name || save.name || 'Игрок', power: MB.accountPower(save) };
    try {
      const d = await MB.net.api('GET', '/clans/' + enc(c.id) + '?playerId=' + enc(prof.id));
      if (d.clan.members.some(m => m.id === prof.id)) { c.synced = true; return 'ok'; }
      try { await MB.net.api('POST', '/clans/' + enc(c.id) + '/join', { player: player }); c.synced = true; persist(); return 'rejoined'; }
      catch (e) {
        if (e.code === 'closed' || e.code === 'apply_required' || e.code === 'clan_full') { save.clan = null; persist(); return 'removed'; }
        return 'error';
      }
    } catch (e) {
      if (e.status === 404) {
        if (c.own || c.myRole === 'leader') {
          try {
            await MB.net.api('POST', '/clans/' + enc(c.id) + '/create', { name: c.name, emblem: c.emblem, desc: c.desc, icon: c.icon, recruit: c.recruit || 'free', player: player });
            c.synced = true; persist(); return 'recreated';
          } catch (e2) { return 'error'; }
        }
        return 'missing';
      }
      return 'error';
    }
  }
  /** Действие над кланом «сначала сервер»: роли, исключение, передача лидерства — иначе следующий снимок отменит локальную правку. */
  function clanServerAction(path, body, okMsg, after) {
    const c = save.clan;
    return MB.net.api('POST', '/clans/' + enc(c.id) + path, Object.assign({ playerId: save.playerId, actorId: save.playerId }, body || {})).then(r => {
      if (r && r.clan) MB.net.applySnapshot(save, r.clan, persist);
      persist();
      if (after) after(r); else showClanHall();
      if (okMsg) toast(okMsg);
      return r;
    }).catch(e => { toast(errText(e)); throw e; });
  }

  // активные облики героев -> префиксы спрайтов в ART (облик применяется только если он куплен)
  function syncSkins() { ART.heroArt = {}; for (const k of MB.HERO_ORDER) { const skin=MB.ownedActiveSkin(save,k); if(skin)ART.heroArt[k]=skin; } }

  /* ---------- Часы и анимации ---------- */
  const clock = { t: 0, speed: 1 }, tweens = [];
  const normalizeBattleSpeed = value => [2, 3].includes(Number(value)) ? Number(value) : 1;
  const nextBattleSpeed = value => normalizeBattleSpeed(value) % 3 + 1;
  const battleSpeedLabel = value => value === 3 ? '×3' : '×2';
  const battleSpeedTitle = value => T('Скорость боя', 'Battle speed') + ': ×' + value;
  function tween(o, p, to, ms) { return new Promise(r => tweens.push({ o: o, p: p, from: o[p], to: to, t0: clock.t, ms: ms, r: r })); }
  function sleep(ms) { return new Promise(r => tweens.push({ t0: clock.t, ms: ms, r: r })); }
  let lastTs = 0, frameAcc = 0;
  function frame(ts) {
    requestAnimationFrame(frame); // даже исключение отрисовки не останавливает следующие кадры
    if(sessionBlocked()){lastTs=ts;return;}
    const dt = Math.min(50, ts - lastTs || 16); lastTs = ts; clock.t += dt * clock.speed;
    for (let i = tweens.length - 1; i >= 0; i--) {
      const w = tweens[i], k = Math.min(1, (clock.t - w.t0) / w.ms);
      if (w.o) w.o[w.p] = w.from + (w.to - w.from) * (1 - (1 - k) * (1 - k));
      if (k >= 1) { tweens.splice(i, 1); w.r(); }
    }
    // В меню хватает ~30 кадров: меньше нагрузки на телефон
    const cap = (scene && scene.mode === 'battle') ? 16 : 33;
    frameAcc += dt;
    if (frameAcc >= cap) {
      frameAcc = 0;
      try { const then=performance.now();draw();renderQuality.observe(performance.now()-then,!!BV); if (window.MBVkCanvasUi) MBVkCanvasUi.paint(g); if (BV) BV.drawErrors = 0; }
      catch(e) {
        const bv = BV;
        if (bv && bv.training && !bv.trainingCommitted && (bv.drawErrors = (bv.drawErrors||0)+1) >= 3) recoverTraining(bv.ctx,e,bv);
        else if (!frame.lastError || Date.now()-frame.lastError>5000) { frame.lastError=Date.now(); console.warn('[draw]',e); }
      }
    }
  }

  /* ---------- Фоновая музыка (меню / бой) с плавным затуханием ---------- */
  const MUSIC = (function () {
    let targetVol = 0.3;
    const FADE_MS = 850;
    const STEP_MS = 35;

    const tracks = {
      menu: new Audio('assets/audio/menu_theme.mp3'),
      battle: new Audio('assets/audio/battle_theme.mp3')
    };
    tracks.menu.loop = true;
    tracks.battle.loop = true;
    tracks.menu.preload = 'auto';
    tracks.battle.preload = 'none';
    tracks.menu.volume = 0;
    tracks.battle.volume = 0;

    const timers = { menu: null, battle: null };
    let wantTrack = null;
    let activeTrack = null;
    let muted = false, suspended = false;

    function clearFade(key) {
      if (timers[key]) {
        clearInterval(timers[key]);
        timers[key] = null;
      }
    }

    function fadeTo(key, toVol, pauseOnDone) {
      const audio = tracks[key];
      if (!audio) return;
      clearFade(key);
      const startVol = Math.max(0, Math.min(1, audio.volume || 0));
      const clampedTo = Math.max(0, Math.min(1, toVol));
      if (Math.abs(startVol - clampedTo) < 0.01) {
        audio.volume = clampedTo;
        if (pauseOnDone && clampedTo === 0) {
          try { audio.pause(); } catch (e) { /* */ }
        }
        return;
      }
      const steps = Math.max(1, Math.round(FADE_MS / STEP_MS));
      let curStep = 0;
      timers[key] = setInterval(() => {
        curStep++;
        const t = Math.min(1, curStep / steps);
        const eased = 1 - Math.pow(1 - t, 2);
        audio.volume = Math.max(0, Math.min(1, startVol + (clampedTo - startVol) * eased));
        if (t >= 1) {
          clearFade(key);
          audio.volume = clampedTo;
          if (pauseOnDone && clampedTo === 0) {
            try { audio.pause(); } catch (e) { /* */ }
          }
        }
      }, STEP_MS);
    }

    function playTrack(key) {
      if (suspended || muted || !key || targetVol <= 0) return;
      const next = tracks[key];
      if (!next) return;

      Object.keys(tracks).forEach(otherKey => {
        if (otherKey !== key) {
          fadeTo(otherKey, 0, true);
        }
      });

      activeTrack = next;
      if (next.paused) {
        next.volume = Math.min(next.volume || 0, 0.02);
      }
      clearFade(key);
      const p = next.play();
      if (p && typeof p.catch === 'function') {
        p.then(()=>{if(suspended||muted||wantTrack!==key)next.pause();}).catch(() => { /* autoplay blocked */ });
      }
      fadeTo(key, targetVol, false);
    }

    function sync(mode) {
      const targetKey = (mode === 'battle') ? 'battle' : 'menu';
      wantTrack = targetKey;
      if (suspended || muted || targetVol <= 0) {
        stopAll(!suspended);
        return;
      }
      if (activeTrack === tracks[targetKey] && !tracks[targetKey].paused) {
        fadeTo(targetKey, targetVol, false);
        return;
      }
      playTrack(targetKey);
    }

    function stopAll(fade) {
      Object.keys(tracks).forEach(k => {
        if (fade) {
          fadeTo(k, 0, true);
        } else {
          clearFade(k);
          tracks[k].volume = 0;
          try { tracks[k].pause(); } catch (e) { /* */ }
        }
      });
    }

    function setMuted(m) {
      muted = !!m;
      if (suspended || muted) {
        stopAll(!suspended);
      } else if (wantTrack) {
        playTrack(wantTrack);
      }
    }

    function isMuted() {
      return suspended || muted || targetVol <= 0;
    }

    function setVolume(v) {
      targetVol = Math.max(0, Math.min(1, +v || 0));
      if (suspended || muted || targetVol <= 0) {
        stopAll(!suspended);
      } else if (wantTrack) {
        if (activeTrack && !activeTrack.paused) {
          fadeTo(wantTrack === 'battle' ? 'battle' : 'menu', targetVol, false);
        } else {
          playTrack(wantTrack);
        }
      }
    }

    function getVolume() {
      return targetVol;
    }

    function resumeOnGesture() {
      if (!suspended && !muted && targetVol > 0 && wantTrack) {
        playTrack(wantTrack);
      }
    }

    function setSuspended(value){
      if(suspended===!!value)return;
      suspended=!!value;
      if(suspended)stopAll(false);
      else if(!muted&&targetVol>0&&wantTrack)playTrack(wantTrack);
    }
    return { setSuspended, sync: sync, setMuted: setMuted, isMuted: isMuted, setVolume: setVolume, getVolume: getVolume, resumeOnGesture: resumeOnGesture };
  })();

  const SFX = (function () {
    const MAP = {
      ui_click: 'assets/audio/sfx/ui_sounds/ui_click.mp3',
      ui_back: 'assets/audio/sfx/ui_sounds/ui_back.mp3',
      ui_open: 'assets/audio/sfx/ui_sounds/ui_open.mp3',
      ui_tab: 'assets/audio/sfx/ui_sounds/ui_tab.mp3',
      ui_error: 'assets/audio/sfx/ui_sounds/ui_error.mp3',
      ui_toast: 'assets/audio/sfx/ui_sounds/ui_toast.mp3',
      coin_gain: 'assets/audio/sfx/ui_sounds/coin_gain.mp3',
      gem_gain: 'assets/audio/sfx/ui_sounds/gem_gain.mp3',
      ore_gain: 'assets/audio/sfx/ui_sounds/ore_gain.mp3',
      spark_gain: 'assets/audio/sfx/ui_sounds/spark_gain.mp3',
      purchase: 'assets/audio/sfx/ui_sounds/purchase.mp3',
      daily_reward: 'assets/audio/sfx/ui_sounds/daily_reward.mp3',

      equip_item: 'assets/audio/sfx/item_sounds/equip_item.mp3',
      item_upgrade: 'assets/audio/sfx/item_sounds/item_upgrade.mp3',
      rank_up: 'assets/audio/sfx/item_sounds/rank_up.mp3',
      level_up: 'assets/audio/sfx/item_sounds/level_up.mp3',
      hero_unlock: 'assets/audio/sfx/item_sounds/hero_unlock.mp3',
      chest_open_wood: 'assets/audio/sfx/item_sounds/chest_open_wood.mp3',
      chest_open_gold: 'assets/audio/sfx/item_sounds/chest_open_gold.mp3',
      potion_drink: 'assets/audio/sfx/item_sounds/potion_drink.mp3',
      energy_elixir: 'assets/audio/sfx/item_sounds/energy_elixir.mp3',

      hit_axe: 'assets/audio/sfx/heroes_sounds/hit_axe.mp3',
      hit_sword: 'assets/audio/sfx/heroes_sounds/hit_sword.mp3',
      hit_hammer: 'assets/audio/sfx/heroes_sounds/hit_hammer.mp3',
      throw_flask: 'assets/audio/sfx/heroes_sounds/throw_flask.mp3',
      cast_magic: 'assets/audio/sfx/heroes_sounds/cast_magic.mp3',
      cast_ice: 'assets/audio/sfx/heroes_sounds/cast_ice.mp3',
      shot_arrow: 'assets/audio/sfx/heroes_sounds/shot_arrow.mp3',
      hit_boar: 'assets/audio/sfx/heroes_sounds/hit_boar.mp3',
      throw_shuriken: 'assets/audio/sfx/heroes_sounds/throw_shuriken.mp3',

      battle_start: 'assets/audio/sfx/common_sounds/battle_start.mp3',
      hit_crit: 'assets/audio/sfx/common_sounds/hit_crit.mp3',
      hit_miss: 'assets/audio/sfx/common_sounds/hit_miss.mp3',
      block: 'assets/audio/sfx/common_sounds/block.mp3',
      heal: 'assets/audio/sfx/common_sounds/heal.mp3',
      unit_defeat: 'assets/audio/sfx/common_sounds/unit_defeat.mp3',
      enemy_defeat: 'assets/audio/sfx/common_sounds/enemy_defeat.mp3',
      abyss_impact: 'assets/audio/sfx/common_sounds/abyss_impact.mp3',
      boss_intro: 'assets/audio/sfx/common_sounds/boss_intro.mp3',
      boss_defeat: 'assets/audio/sfx/common_sounds/boss_defeat.mp3',
      victory: 'assets/audio/sfx/common_sounds/victory.mp3',
      defeat: 'assets/audio/sfx/common_sounds/defeat.mp3'
    };

    const base = {};
    Object.keys(MAP).forEach(k => {
      const a = new Audio(MAP[k]);
      a.preload = 'auto';
      a.volume = 0.72;
      base[k] = a;
    });

    let sfxVol = 0.2;
    let sfxMuted = false, suspended = false;
    const playing = new Set();
    function stopEffects(){for(const node of Array.from(playing)){try{node.pause();}catch(e){} playing.delete(node);}}
    const lastPlayed = {};
    // Плавное затухание в конце клипа: не длиннее FADE_OUT_MS и не больше 40% длительности
    const FADE_OUT_MS = 140;

    function attachFadeOut(node, peakVol) {
      if (!node || peakVol <= 0) return;
      let fadeTimer = null;
      let fadeIv = null;
      const clear = () => {
        if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
        if (fadeIv) { clearInterval(fadeIv); fadeIv = null; }
      };
      const schedule = () => {
        const dur = node.duration;
        if (!isFinite(dur) || dur <= 0.08) return;
        const fadeMs = Math.min(FADE_OUT_MS, dur * 1000 * 0.4);
        if (fadeMs < 40) return;
        const startAtMs = Math.max(0, dur * 1000 - fadeMs);
        const delay = Math.max(0, startAtMs - (node.currentTime || 0) * 1000);
        clear();
        fadeTimer = setTimeout(() => {
          const steps = Math.max(6, Math.round(fadeMs / 20));
          const stepMs = fadeMs / steps;
          let i = 0;
          fadeIv = setInterval(() => {
            i++;
            const t = Math.min(1, i / steps);
            // ease-out quadratic — мягкое затухание
            node.volume = peakVol * (1 - t) * (1 - t);
            if (t >= 1) {
              clear();
              try { node.pause(); } catch (e) { /* */ }
            }
          }, stepMs);
        }, delay);
      };
      node.addEventListener('ended', clear, { once: true });
      node.addEventListener('pause', clear, { once: true });
      if (node.readyState >= 1 && isFinite(node.duration) && node.duration > 0) {
        schedule();
      } else {
        node.addEventListener('loadedmetadata', schedule, { once: true });
      }
    }

    function play(key, vol) {
      if (!key || !MAP[key]) return;
      if (suspended || sfxMuted || sfxVol <= 0) return;
      const nowMs = Date.now();
      const minGap = key === 'ui_click' || key === 'ui_tab' ? 45 : 35;
      if (lastPlayed[key] && nowMs - lastPlayed[key] < minGap) return;
      lastPlayed[key] = nowMs;

      try {
        const src = base[key] || new Audio(MAP[key]);
        const node = src.cloneNode ? src.cloneNode() : new Audio(MAP[key]);
        const baseVol = vol != null ? vol : 0.72;
        const peakVol = Math.max(0, Math.min(1, baseVol * sfxVol));
        node.volume = peakVol;
        playing.add(node);
        const forget=()=>playing.delete(node);
        ['ended','pause','error'].forEach(ev=>node.addEventListener(ev,forget,{once:true}));
        const p = node.play();
        if (p && typeof p.catch === 'function') p.then(()=>{if(suspended||sfxMuted)node.pause();}).catch(forget);
        attachFadeOut(node, peakVol);
      } catch (e) { /* */ }
    }

    function setVolume(v) {
      sfxVol = Math.max(0, Math.min(1, +v || 0));
    }

    function getVolume() {
      return sfxVol;
    }

    function setMuted(m) {
      sfxMuted = !!m;if(sfxMuted)stopEffects();
    }

    function isMuted() {
      return suspended || sfxMuted || sfxVol <= 0;
    }

    function heroAttack(attacker, sk, r) {
      if (!attacker || !attacker.u) return;
      const key = attacker.u.key;
      if (attacker.u.side === 'hero') {
        if (key === 'viking') return play('hit_axe', 0.78);
        if (key === 'knight') return play('hit_sword', 0.76);
        if (key === 'gnome') return play('hit_hammer', 0.78);
        if (key === 'witch') return play('throw_flask', 0.76);
        if (key === 'wizard') {
          const isIce = (sk && (sk.proj === 'ice' || sk.proj === 'snowball' || sk.fx === 'freeze')) || (r && r.status === 'freeze');
          return play(isIce ? 'cast_ice' : 'cast_magic', 0.78);
        }
        if (key === 'archer') return play('shot_arrow', 0.75);
        if (key === 'boar') return play('hit_boar', 0.78);
        if (key === 'ninja') return play('throw_shuriken', 0.76);
      }
      // Для атак врагов/боссов, у которых нет отдельного озвученного файла в ассетах,
      // подбираем ближайший ударный/магический/дальнего боя звук из имеющихся:
      if (sk && (sk.proj === 'ice' || sk.proj === 'snowball' || sk.fx === 'freeze' || (r && r.status === 'freeze'))) {
        return play('cast_ice', 0.74);
      }
      if (sk && (sk.proj === 'arrow' || sk.proj === 'pick' || sk.proj === 'shuriken')) {
        return play('shot_arrow', 0.72);
      }
      if (sk && (sk.proj === 'flask' || sk.proj === 'spore' || sk.proj === 'orbg' || sk.fx === 'poison')) {
        return play('throw_flask', 0.72);
      }
      if (sk && (sk.proj === 'orb' || sk.proj === 'lich_orb' || sk.proj === 'lich_vortex' || sk.fx === 'curse' || sk.fx === 'abyss_ray')) {
        return play('cast_magic', 0.74);
      }
      if (sk && (sk.fx === 'slam' || sk.fx === 'abyss_meteor' || sk.melee)) {
        return play('hit_hammer', 0.74);
      }
      return play('hit_axe', 0.72);
    }

    function setSuspended(value){suspended=!!value;if(suspended)stopEffects();}
    return { setSuspended, play: play, heroAttack: heroAttack, setVolume: setVolume, getVolume: getVolume, setMuted: setMuted, isMuted: isMuted };
  })();



  /* ---------- Мелочи интерфейса ---------- */
  const ic = n => ART.icon(n);
  // картинки из сгенерированного арта (assets/ui)
  const mImg = (f, cls) => '<img class="' + (cls || 'mb-ic') + '" src="assets/ui/' + f + '" alt="">';
  // портрет: D — диаметр в пикселях (по умолчанию 64)
  const pt = (key, cls, extra, D, skin) => '<span class="pt ' + (cls || '') + '" style="' + (D ? 'width:' + D + 'px;height:' + D + 'px;' : '') + ART.ptStyle(key, (D || 64) - 6, skin) + '">' + (extra || '') + '</span>';
  function topbar(title, back) {
    const e = MB.energy(save, Date.now());
    const dly = MB.dailyState(save, now());
    const dq = MB.dailyQuestState(save, now());
    const hasQuestReward = MB.DAILY_QUESTS.some((q, i) => dq.wins >= q.wins && !dq.claimed[i]);
    const glow = dly.canClaim || hasQuestReward;
    return '<div class="top">' + (back ? '<button class="btn small" data-act="' + back + '">' + t('back') + '</button>' : '') + '<h1 class="out">' + title + '</h1>' +
      (scene.mode==='hub'&&!back?nyMenuButton():'') +
      '<button class="dailychest' + (glow ? ' glow' : '') + '" data-act="daily" title="' + t('daily_reward') + '"><img src="assets/ui/daily_chest.webp" alt=""></button>' +
      '<div class="res energy" data-act="energy" title="' + t('energy') + (e.next ? ' · ' + fmtT(e.next) : '') + '"><img src="assets/ui/energy.webp" alt=""><span class="val" id="en">' + e.val + '/' + (e.max || MB.ENERGY.max) + '</span><img class="pls" src="assets/ui/plus_btn.webp" alt="+"></div>' +
      '<div class="res sparks" data-act="shoptab" data-t="free" title="' + t('sparks') + '"><img src="assets/ui/spark.webp" alt=""><span class="val">' + save.sparks + '</span><img class="pls" src="assets/ui/plus_btn.webp" alt="+"></div>' +
      '<div class="res ore" data-act="shoptab" data-t="ore" title="' + t('ore') + '"><img src="assets/ui/ore.webp" alt=""><span class="val">' + save.ore + '</span><img class="pls" src="assets/ui/plus_btn.webp" alt="+"></div>' +
      '<div class="res ccoin" data-act="shoptab" data-t="clan" title="' + t('clan_coin') + '"><img src="assets/ui/clan_coin.webp" alt=""><span class="val">' + (save.ccoin || 0) + '</span><img class="pls" data-act="shoptab" data-t="clan" src="assets/ui/plus_btn.webp" alt="+"></div>' +
      '<div class="res gems" data-act="shoptab" data-t="gems" title="' + t('gems') + '"><img src="assets/ui/gem.webp" alt=""><span class="val">' + save.gems + '</span><img class="pls" data-act="shoptab" data-t="gems" src="assets/ui/plus_btn.webp" alt="+"></div>' +
      '<button type="button" class="settings-gear" data-act="settings" title="' + t('settings') + '"><img src="assets/ui/set_gear.png" alt=""></button></div>';
  }
  function fmtT(ms) { if (!ms) return ''; const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), x = t % 60; return m + ':' + String(x).padStart(2, '0'); }
  setInterval(() => {
    if (BV && BV.ctx.type !== 'abyss' && BV.ctx.type !== 'ev' && BV.ctx.type !== 'clan' && BV.cleared && !BV.resultReady && !BV.b.result && Date.now() - BV.startMs >= 5000) {
      BV.resultReady = true;
      const rb = $('#btn-result');
      if (rb) { rb.disabled = false; rb.removeAttribute('title'); }
    }
    const a = $('#en'); if (!a || !save) return; const e = MB.energy(save, Date.now()); a.textContent = e.val + '/' + (e.max || MB.ENERGY.max);
  }, 250);
  function openModal(html) { modal.innerHTML = HT(html); modal.classList.add('on'); SFX.play('ui_open', 0.65); }
  function closeModal(startingBattle = false) {
    if(modal?.querySelector('.pc-drop-modal')&&pcEnabled()&&PC.state(save).pendingReveal)return;
    const wasOpen = modal && modal.classList.contains('on');
    modal.classList.remove('on'); modal.innerHTML = '';
    // A next-level preparation is still part of the current musical battle sequence.
    // Cancelling it returns to the ordinary map theme; entering the fight does not.
    if (scene.nextBattlePrep) {
      scene.nextBattlePrep = false;
      if (startingBattle !== true) MUSIC.sync('menu');
    }
    if (wasOpen) SFX.play('ui_back', 0.65);
  }
  let toastT = 0;
  function toast(text) {
    let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; $('#stage').appendChild(el); }
    el.textContent = localizeToast(String(text || '')); el.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { el.style.display = 'none'; }, 2200);
    const s = String(text || '').toLowerCase();
    const isErr = /недостаточно|нет |нельзя|сначала|уже |ошибк|заблокирован|отклоняет|огранич|лимит|not enough|cannot|first|already|error|blocked|limit/.test(s);
    SFX.play(isErr ? 'ui_error' : 'ui_toast', 0.65);
  }
  /* Полный словарь UI-фраз RU→EN + автоперевод тостов и подписей */
    const PHRASE_EN = {
      'Заходите каждый день с понедельника по субботу — и в воскресенье заберёте 20 изумрудов. Пропущенный день сгорает, в понедельник серия начинается заново.': 'Log in every day Mon–Sat to claim 20 emeralds on Sunday. A missed day breaks the streak; it resets on Monday.',
      'Шкала активности и сундуки клана обновляются раз в неделю. Очки активности (и личный вклад) зарабатываются общими усилиями участников:': 'The activity bar and clan chests refresh weekly. Activity points (and personal contribution) are earned by members together:',
      'Покупка разовая и действует навсегда, повторно купить эликсир нельзя. Саму энергию он не добавляет: шкала просто становится больше.': 'One-time permanent purchase; cannot buy again. It does not add energy — the bar simply becomes larger.',
      'Дуэли 1 на 1: выберите одного героя. Каждую арену можно пройти только один раз. На 5-й — босс, на 10-й — финал.': '1v1 duels: pick one hero. Each arena can be cleared only once. Arena 5 is a boss, arena 10 is the finale.',
      'Пока нет открытых кланов для вступления. Создайте свой или дождитесь, когда появятся кланы других игроков.': 'No open clans to join yet. Create your own or wait for other players’ clans.',
      'Это прототип: покупки за рубли тестовые, деньги не списываются. В игре здесь откроется оплата площадки.': 'Prototype: ruble purchases are simulated and not charged. Platform billing will appear in the live build.',
      'За бой с клановым боссом: +20 монет, за победу: +400 всем соклановцам. Ключи: 2 бесплатно раз в неделю.': 'Clan boss battle: +20 coins, victory: +400 to all members. Keys: 2 free every day.',
      'за успешный бой с нанесением урона боссу начисляется +5 очков активности (и +5 к личному вкладу).': 'a successful fight that damages the boss grants +5 activity (+5 personal contribution).',
      'Монеты уже начислены. Если закрыть окно, опыт можно будет забрать позже — награда не пропадёт.': 'Coins already granted. If you close this, XP can be claimed later — the reward will not be lost.',
      'Нет ключей кланового босса — 2 новых дадут завтра, ещё можно купить в клановом магазине': 'No clan boss keys — 2 free tomorrow, or buy more in the clan shop',
      'Одно очко за каждый уровень героя. Узел открывается, если все предыдущие в ветке взяты.': 'One point per hero level. A node unlocks when all previous nodes in the branch are taken.',
      'Вам доступен золотой сундук за лучший урон прошлой недели — нажмите «Забрать награду».': 'Golden chest for last week’s top damage is ready — tap “Claim reward”.',
      'Вы единственный участник клана — сначала примите игрока и передайте ему статус лидера': 'You are the only member — accept a player first and transfer leadership',
      'Новая неделя: клановый босс обновлён. Вы лучший по урону — заберите золотой сундук!': 'New week: clan boss refreshed. You dealt the most damage — claim your golden chest!',
      'Сила аккаунта — сумма силы всех ваших героев, уровень — сумма их уровней. Вы на ': 'Account power is the sum of all hero power; level is the sum of their levels. You are #',
      'Сила аккаунта — сумма силы всех ваших героев, уровень — сумма их уровней. ': 'Account power is the sum of all hero power; level is the sum of their levels. ',
      'Логово боссов откроется после прохождения 1-й главы (победа над боссом).': 'Boss Lair unlocks after clearing chapter 1 (defeat the boss).',
      'Открыто «Логово боссов»! Теперь можно сражаться с боссами повторно.': 'Boss Lair unlocked! You can now refight bosses.',
      'Открыты «Кланы»! Вступайте в клан и сражайтесь с клановым боссом.': 'Clans unlocked! Join a clan and fight the clan boss.',
      'Кланы откроются после прохождения 4-й главы (победа над боссом).': 'Clans unlock after clearing chapter 4 (defeat the boss).',
      'Весь прогресс, герои и вещи будут удалены. Это нельзя отменить.': 'All progress, heroes and items will be deleted. This cannot be undone.',
      'руды — +50 очков активности) и продвигает клан к новому уровню.': 'ore — +50 activity) and progresses the clan level.',
      'Герб выбирается только при создании клана и больше не меняется': 'The emblem is chosen at clan creation and cannot be changed',
      'У вас закончились ключи для боя с клановым боссом (осталось: ': 'You have no keys left for the clan boss (remaining: ',
      'Недостаточно очков прокачки или достигнут максимум (20 ур.)': 'Not enough upgrade points or max level (20) reached',
      'Тащите бойцов мышкой. Позиции запоминаются для этой локации': 'Drag fighters with the mouse. Positions are saved for this location',
      'Для вступления в клан на площадке нужен вход через аккаунт': 'Sign in with a platform account to join a clan',
      '(1 раз в неделю) — забрать вместе с наградой за победу.': '(once per week) — claim with the victory reward.',
      'Вещи лежат в сумке на экране «Герои» и подходят только ': 'Items are in your bag on the Heroes screen and fit only ',
      'Для создания клана на площадке нужен вход через аккаунт': 'Sign in with a platform account to create a clan',
      'или дождаться бесплатного пополнения завтра (+2 ключа).': 'or wait for free keys tomorrow (+2).',
      'Сброс в понедельник 00:00 · 1-е место — золотой сундук': 'Resets Monday 00:00 · 1st place — golden chest',
      'Вещи лежат в сумке — наденьте их на экране «Герои».': 'Items are in your bag — equip them on the Heroes screen.',
      '. В рейтинге только проверенные аккаунты площадки.': '. Only verified platform accounts appear in the ranking.',
      'Колизей откроется после победы над боссом главы ': 'Coliseum unlocks after defeating the chapter ',
      'Пройдите 10 уровней, чтобы открыть бой с боссом.': 'Clear 10 stages to unlock the boss fight.',
      'а с ростом уровня расширяется (на 10 уровне — до': 'and grows with level (at level 10 — up to',
      '(+2 бесплатно раз в неделю, ещё — в лавке клана)': '(+2 free per week, more in the clan shop)',
      'Урон сохраняется в течение недели. За урон дают': 'Damage carries through the week. Damage grants',
      '— нажмите на героя, и он станет вашим аватаром': '— tap a hero to set as your avatar',
      'В отряде уже 3 героя — сначала уберите одного': 'Team already has 3 heroes — remove one first',
      'Вы лучший по урону — заберите золотой сундук!': 'You dealt the most damage — claim your golden chest!',
      'Введите никнейм — он будет виден в рейтинге.': 'Enter a nickname — it will appear on the ranking.',
      'Менять режим приёма может только лидер клана': 'Only the Leader can change recruitment mode',
      '✔ Куплено — облик переключается в меню героя': '✔ Owned — switch skin in the hero menu',
      'Улучшать постройки клана может только Лидер': 'Only the Leader can upgrade clan buildings',
      '(до 20 символов: буквы, пробел, «-» и «+»)': '(up to 20 characters: letters, space, “-” and “+”)',
      'Герб клана нельзя изменить после создания': 'Clan emblem cannot be changed after creation',
      'клановых монет. Выберите героя для опыта.': 'clan coins. Choose a hero for XP.',
      'Менять описание клана может только Лидер': 'Only the Leader can edit the clan description',
      'Отряд пал. Герои получают меньше опыта.': 'Your party fell. Heroes gain less XP.',
      '— приносит опыт клану и очки активности': '— grants clan XP and activity points',
      'Золотой сундук за лучший урон недели: ': 'Golden chest for weekly top damage: ',
      'Имя выбирается один раз и не меняется.': 'The name is chosen once and cannot be changed.',
      'Обновление в Пн 00:00 (+3 UTC) через: ': 'Resets Mon 00:00 (+3 UTC) in: ',
      'руды даёт +10 очков активности (взнос ': 'ore gives +10 activity (donation of ',
      'Вещь лежит в сумке на экране «Герои».': 'The item is in your bag on the Heroes screen.',
      'Вы лидируете по урону на этой неделе.': 'You lead in damage this week.',
      'Ключ кланового босса куплен! Ключей: ': 'Clan boss key purchased! Keys: ',
      'Опыт героя: даётся за битвы (победа +': 'Hero XP: earned in battles (win +',
      'Новая неделя: клановый босс обновлён': 'New week: clan boss refreshed',
      'Посмотрите короткий ролик и получите': 'Watch a short video and get',
      'Имя должно быть от 2 до 16 символов': 'Name must be 2–16 characters',
      'Сначала пройдите предыдущий уровень': 'Clear the previous stage first',
      'Попытки на этой неделе закончились': 'No attempts left this week',
      'Босс откроется после 10-го уровня': 'Boss unlocks after stage 10',
      'Доступно после прохождения уровня': 'Available after clearing the stage',
      'Нет ключей — 2 новых дадут завтра': 'No keys — 2 free keys tomorrow',
      'Нет предметов выбранной редкости.': 'No items of the selected rarity.',
      'Сначала пройдите предыдущую арену': 'Clear the previous arena first',
      'Выберите героя, который получит ': 'Choose a hero to receive ',
      'Станет доступно через 5 сек. боя': 'Available after 5 sec of battle',
      '↻ Поверните телефон для удобства': '↻ Rotate your phone for a better view',
      'Как начисляются очки активности': 'How activity points work',
      'роли (Лидер, Офицер, Участник)': 'roles (Leader, Officer, Member)',
      'Максимум энергии вырастет на ': 'Energy cap will increase by ',
      'Нет ключей — докупить в лавке': 'No keys — buy in the shop',
      'Передать права лидера игроку ': 'Transfer leadership to ',
      'Эту вещь может носить только ': 'Only this hero can equip: ',
      'Ключ кланового босса куплен!': 'Clan boss key purchased!',
      'Локальный профиль (гостевой)': 'Local profile (guest)',
      'Скопировать для разработчика': 'Copy for developer',
      'Недостаточно клановых монет': 'Not enough clan coins',
      'Пожертвования руды в казну:': 'Ore donations to the treasury:',
      'Расскажите о вашем клане...': 'Tell about your clan...',
      'Сумка общая на всех героев.': 'The bag is shared by all heroes.',
      'наибольшим уроном за неделю': 'the highest weekly damage',
      'Восстановление: +1 каждые ': 'Regen: +1 every ',
      'Атаки на кланового босса:': 'Clan boss attacks:',
      'Заблокировано от разборки': 'Locked from scrapping',
      'Лимиты рекламы обновлены!': 'Ad limits refreshed!',
      'Постройка клана улучшена!': 'Clan building upgraded!',
      'При создании клан вмещает': 'A new clan holds',
      'В бой с боссом! (1 ключ)': 'Fight the boss! (1 key)',
      'Надето — сначала снимите': 'Equipped — unequip first',
      'Обновление каждый день в': 'Refreshes every day at',
      'Описание клана обновлено': 'Clan description updated',
      'Попыток на этой неделе: ': 'Attempts this week: ',
      'Вместимость: 10 игроков': 'Capacity: 10 players',
      'Суммарный урон по боссу': 'Total damage to boss',
      'прокачка построек клана': 'clan building upgrades',
      'В клане вас ждёт общий': 'In a clan you get a shared',
      'Вернулся обычный облик': 'Default skin restored',
      'Недостаточно изумрудов': 'Not enough emeralds',
      'Эта арена уже пройдена': 'This arena is already cleared',
      'нажмите кнопку ещё раз': 'tap the button again',
      'Большая банка энергии': 'Large Energy Flask',
      'Золотой облик включён': 'Golden skin enabled',
      'Очки прокачки клана: ': 'Clan upgrade points: ',
      'Перейти в Лавку клана': 'Go to Clan Shop',
      'Пожертвование в казну': 'Donate to the treasury',
      'Сброс лимитов рекламы': 'Ad limits reset',
      'Соклановцы принесли +': 'Clan members brought +',
      'Средняя банка энергии': 'Medium Energy Flask',
      'для рангов снаряжения': 'for gear ranks',
      'награды за активность': 'activity rewards',
      'Вы вступили в клан «': 'You joined clan «',
      'Награда уже получена': 'Reward already claimed',
      'Недостаточно энергии': 'Not enough energy',
      'Вы можете перейти в': 'You can go to the',
      'Малая банка энергии': 'Small Energy Flask',
      'нажмите на союзника': 'tap an ally',
      'понедельник в 00:00': 'Monday at 00:00',
      'Вы станете лидером': 'You will be the Leader',
      'Добро пожаловать, ': 'Welcome, ',
      'Заявки отклоняются': 'Applications closed',
      'Исключить из клана': 'Kick from clan',
      'Максимум энергии: ': 'Energy cap: ',
      'Назначить Офицером': 'Promote to Officer',
      'Не состоит в клане': 'Not in a clan',
      'Победа над боссом:': 'Boss victory:',
      'Сбросить прогресс?': 'Reset progress?',
      'Снять роль Офицера': 'Remove Officer role',
      'Это имя недоступно': 'This name is not available',
      'и докупить ключ за': 'and buy a key for',
      'снята роль офицера': 'officer role removed',
      ' и покинуть клан?': ' and leave the clan?',
      ' — клан вырос до ': ' — clan reached level ',
      'Language: English': 'Language: English',
      'Деревянный сундук': 'Wooden Chest',
      'Клановые монеты: ': 'Clan coins: ',
      'Максимум (20 ур.)': 'Max (lv. 20)',
      'Награды за победу': 'Victory rewards',
      'Недостаточно искр': 'Not enough sparks',
      'Недостаточно руды': 'Not enough ore',
      'Осталось сегодня:': 'Left today:',
      'Только для Лидера': 'Leader only',
      'Улучшить (1 очко)': 'Upgrade (1 point)',
      'Фиолетовый сундук': 'Purple Chest',
      'исключён из клана': 'kicked from the clan',
      'назначен офицером': 'promoted to officer',
      'Аккаунт площадки': 'Platform account',
      'Бонус к Искрам: ': 'Sparks bonus: ',
      'Вы покинули клан': 'You left the clan',
      'Колизей · арена ': 'Coliseum · arena ',
      'Музыка выключена': 'Music disabled',
      'Награда за босса': 'Boss reward',
      'Нет ключей босса': 'No boss keys',
      'Одобрение заявки': 'Application required',
      'Подготовка к бою': 'Battle prep',
      'Редактор позиций': 'Position editor',
      'Реклама за Искры': 'Ad for Sparks',
      'Сделать аватаром': 'Set as avatar',
      'Сохранить иконку': 'Save icon',
      'всем соклановцам': 'to all clan members',
      'нажмите на врага': 'tap an enemy',
      '+1 бой · есть: ': '+1 fight · owned: ',
      'Забрать награду': 'Claim reward',
      'Заявка в клан «': 'Application to clan «',
      'Звуки выключены': 'Sounds disabled',
      'Клановая монета': 'Clan Coin',
      'Клановый босс: ': 'Clan boss: ',
      'Музыка включена': 'Music enabled',
      'Набор изумрудов': 'Emerald pack',
      'Награда за вход': 'Daily reward',
      'Награды и вклад': 'Rewards & contribution',
      'Покинуть клан «': 'Leave clan «',
      'Сдаться и выйти': 'Surrender and leave',
      'Уровень клана: ': 'Clan level: ',
      'Эликсир энергии': 'Energy Elixir',
      'очки активности': 'activity points',
      ' принят в клан': ' accepted into the clan',
      'Босс повержен!': 'Boss defeated!',
      'Героев открыто': 'Heroes unlocked',
      'До обновления:': 'Until reset:',
      'Заявка игрока ': 'Application from ',
      'Звуки включены': 'Sounds enabled',
      'Зелёный сундук': 'Green Chest',
      'Золотой сундук': 'Golden Chest',
      'Как вас зовут?': 'What is your name?',
      'Клан вырос до ': 'Clan reached level ',
      'Лечение за ход': 'Heal per turn',
      'Название клана': 'Clan name',
      'Описание клана': 'Clan description',
      'Открыта арена ': 'Arena unlocked: ',
      'Открыта глава ': 'Chapter unlocked: ',
      'Прокачка клана': 'Clan upgrades',
      'Разблокировать': 'Unlock',
      'Ранг повышен: ': 'Rank up: ',
      'Свободный вход': 'Open join',
      'Уровень игрока': 'Player level',
      'Урон за неделю': 'Weekly damage',
      'Урон по боссам': 'Boss damage',
      'Характеристики': 'Stats',
      'золотой сундук': 'a golden chest',
      'клановых монет': 'clan coins',
      'присоединяется': 'joins',
      ', поражение +': ', loss +',
      'Банки энергии': 'Energy flasks',
      'Заблокировать': 'Lock',
      'Закрытый клан': 'Closed clan',
      'Заявка подана': 'Application sent',
      'Клановый босс': 'Clan boss',
      'Логово боссов': 'Boss Lair',
      'Новый герой: ': 'New hero: ',
      'Повысить ранг': 'Rank up',
      'Подать заявку': 'Apply',
      'Покинуть клан': 'Leave clan',
      'Сила отряда: ': 'Team power: ',
      'Скорость хода': 'Turn speed',
      'Сменить отряд': 'Change team',
      'Снять офицера': 'Demote Officer',
      'Тестовый клан': 'Test clan',
      'Топ-20 кланов': 'Top 20 clans',
      'Язык: Русский': 'Language: Russian',
      'клановый босс': 'clan boss',
      'особый амулет': 'special amulet',
      'пак за монеты': 'pack for coins',
      '-м месте из ': ' of ',
      '» отправлена': '» sent',
      'Иконка клана': 'Clan icon',
      'Сброс босса:': 'Boss reset:',
      'Сила бойца: ': 'Fighter power: ',
      'Синий сундук': 'Blue Chest',
      'Создать клан': 'Create clan',
      'Урон боссу: ': 'Damage to boss: ',
      'Участников: ': 'Members: ',
      ' (Ваш клан)': ' (Your clan)',
      ' · уровень ': ' · stage ',
      ' активности': ' activity',
      'Боевой клич': 'War Cry',
      'Босс главы ': 'Chapter boss ',
      'Босс уцелел': 'Boss survived',
      'Ваш вклад: ': 'Your contribution: ',
      'Ваш никнейм': 'Your nickname',
      'Ваша роль: ': 'Your role: ',
      'Доп. атака!': 'Extra attack!',
      'Каждый бой:': 'Each battle:',
      'Лавка Клана': 'Clan Shop',
      'Лавка клана': 'Clan shop',
      'Лавку клана': 'Clan Shop',
      'Легендарная': 'Legendary',
      'Лучшая цена': 'Best value',
      'Новый герой': 'New hero',
      'Разобрано: ': 'Scrapped: ',
      'Сложность: ': 'Difficulty: ',
      ' · Искры +': ' · Sparks +',
      ' · элитный': ' · elite',
      ' опыта и +': ' XP and +',
      ' отклонена': ' rejected',
      'Арена Лича': 'Lich Arena',
      'Выделить (': 'Select (',
      'До сброса:': 'Until reset:',
      'Доп. атака': 'Extra attack',
      'Заморожен!': 'Frozen!',
      'Как играть': 'How to play',
      'Ключ босса': 'Boss key',
      'Крит. урон': 'Crit damage',
      'Мастерство': 'Mastery',
      'Надеть на ': 'Equip on ',
      'Подготовка': 'Prepare',
      'Получено ✔': 'Claimed ✔',
      'Получено: ': 'Received: ',
      'Пробивание': 'Pierce',
      'Противники': 'Enemies',
      'Реклама за': 'Ad for',
      'Снаряжение': 'Equipment',
      'активности': 'activity',
      'доп. атака': 'extra attack',
      'пробивание': 'pierce',
      '✔ В отряде': '✔ In roster',
      ' · глава ': ' · chapter ',
      ' получил ': ' gained ',
      '» создан!': '» created!',
      'Без имени': 'No name',
      'Бесплатно': 'Free',
      'Биография': 'Biography',
      'В Колизей': 'To Coliseum',
      'Ваш отряд': 'Your team',
      'Загрузка…': 'Loading…',
      'Заморозка': 'Freeze',
      'Изумрудов': 'Emeralds',
      'Куплено: ': 'Purchased: ',
      'Логово · ': 'Lair · ',
      'Мои герои': 'My heroes',
      'Награда: ': 'Reward: ',
      'Настройки': 'Settings',
      'Необычная': 'Uncommon',
      'Нет очков': 'No points',
      'Оглушение': 'Stun',
      'По вкладу': 'By contribution',
      'По уровню': 'By level',
      'Повторить': 'Retry',
      'Популярно': 'Popular',
      'Поражение': 'Defeat',
      'Пройдено ': 'Cleared ',
      'Проклятие': 'Curse',
      'Разобрать': 'Scrap',
      'Результат': 'Result',
      'С игрока ': 'From player ',
      'Свой клан': 'Your clan',
      'Сохранить': 'Save',
      'Спецатаки': 'Specials',
      'Стойкость': 'Fortitude',
      'Эпическая': 'Epic',
      'оглушение': 'stun',
      ' · мест ': ' · slots ',
      ' достиг ': ' reached level ',
      ' уровня!': '!',
      '1 вещь (': '1 item (',
      'В логово': 'To Lair',
      'Вступить': 'Join',
      'Загрузка': 'Loading',
      'Здоровье': 'Health',
      'Изумруды': 'Emeralds',
      'Кампания': 'Campaign',
      'Ключей: ': 'Keys: ',
      'Надето: ': 'Equipped: ',
      'Оглушён!': 'Stunned!',
      'Перчатки': 'Gloves',
      'Прокачка': 'Upgrades',
      'Сбросить': 'Reset',
      'Смотреть': 'Watch',
      'Создать ': 'Create ',
      'Улучшить': 'Upgrade',
      'Уровень ': 'Level ',
      'Участник': 'Member',
      'получает': 'gets',
      ' · ур. ': ' · lv. ',
      'Автобой': 'Auto-battle',
      'Ещё раз': 'Again',
      'Забрать': 'Claim',
      'Закрыто': 'Locked',
      'Закрыть': 'Close',
      'Игрок с': 'The player with',
      'Искры +': 'Sparks +',
      'История': 'Story',
      'К карте': 'To map',
      'Колизей': 'Coliseum',
      'Магазин': 'Shop',
      'Награды': 'Rewards',
      'Обычная': 'Common',
      'Отлично': 'Great',
      'По силе': 'By power',
      'Понятно': 'Got it',
      'Приём: ': 'Recruitment: ',
      'Профиль': 'Profile',
      'Рейтинг': 'Ranking',
      'Реклама': 'Ads',
      'Русский': 'Russian',
      'Сдаться': 'Surrender',
      'Сложная': 'Hard',
      'Создать': 'Create',
      'Сундуки': 'Chests',
      'Уворот!': 'Dodge!',
      'Уровень': 'Level',
      'Энергия': 'Energy',
      'игроков': 'players',
      'энергии': 'energy',
      'энергия': 'energy',
      '← Назад': '← Back',
      '0м 00с': '0m 00s',
      'Амулет': 'Amulet',
      'Болото': 'Swamp',
      'В бой!': 'Fight!',
      'В клан': 'To clan',
      'Вы на ': 'You are #',
      'Глава ': 'Chapter ',
      'Готово': 'Done',
      'Защита': 'Defense',
      'Клан «': 'Clan «',
      'Кошмар': 'Nightmare',
      'Купить': 'Buy',
      'Логово': 'Lair',
      'Музыка': 'Music',
      'Оружие': 'Weapon',
      'Отмена': 'Cancel',
      'Офицер': 'Officer',
      'Победа': 'Victory',
      'Поляна': 'Meadow',
      'Правая': 'Right',
      'Ранг: ': 'Rank: ',
      'Редкая': 'Rare',
      'Сапоги': 'Boots',
      'Стойка': 'Stance',
      'Тестер': 'Tester',
      'Уворот': 'Dodge',
      'Ярость': 'Enrage',
      'вещь: ': 'item: ',
      'взнос ': 'a donation of ',
      'каждый': 'every',
      'мест: ': 'slots: ',
      'Атака': 'Attack',
      'Броня': 'Armor',
      'Герои': 'Heroes',
      'Звуки': 'Sounds',
      'Игрок': 'Player',
      'Искры': 'Sparks',
      'Кланы': 'Clans',
      'Левая': 'Left',
      'Лидер': 'Leader',
      'Назад': 'Back',
      'Отряд': 'Team',
      'Снять': 'Unequip',
      'Шахта': 'Mine',
      'Щит +': 'Shield +',
      'мест ': 'slots ',
      'монет': 'coins',
      'опыта': 'XP',
      ' XP.': ' XP.',
      ' мин': ' min',
      'АВТО': 'AUTO',
      'Блок': 'Block',
      'Босс': 'Boss',
      'Выкл': 'Off',
      'Искр': 'Sparks',
      'Клан': 'Clan',
      'Крит': 'Crit',
      'Руда': 'Ore',
      'Руды': 'Ore',
      'Сила': 'Power',
      'Слой': 'Layer',
      'Ур. ': 'Lv. ',
      'Ход:': 'Turn:',
      'Шлем': 'Helmet',
      'Язык': 'Language',
      'блок': 'block',
      'есть': 'owned',
      'опыт': 'XP',
      'Вкл': 'On',
      'Все': 'All',
      'Нет': 'No',
      'Пик': 'Peak',
      'ур.': 'lv.',
      'щит': 'shield',
      '»?': '»?',
      'Вы': 'You',
      'Да': 'Yes',
      'Яд': 'Poison',
      'из': 'of',
      'и': 'and',
  };

  function L(text) {
    if (I18N.lang !== 'en' || text == null) return text;
    const s = String(text);
    if (!s) return s;
    if (PHRASE_EN[s]) return PHRASE_EN[s];
    return localizeToast(s);
  }

  function chestName(key) {
    if (I18N.lang === 'en' && CHEST_EN[key]) return CHEST_EN[key];
    return (MB.CHESTS[key] && MB.CHESTS[key].name) || key;
  }
  function potionName(key) {
    if (I18N.lang === 'en' && POTION_EN[key]) return POTION_EN[key];
    return (MB.POTIONS[key] && MB.POTIONS[key].name) || key;
  }
  function statusName(key) {
    if (I18N.lang === 'en' && STATUS_EN[key]) return STATUS_EN[key];
    return (MB.STATUS[key] && MB.STATUS[key].name) || key;
  }
  function slotName(sl) {
    if (I18N.lang === 'en' && SLOT_EN[sl]) return SLOT_EN[sl];
    return MB.SLOT_NAME[sl] || sl;
  }
  function elixirName() {
    return T('Эликсир энергии', 'Energy Elixir');
  }

  let _phraseKeysCache = null;
  function phraseKeysSorted() {
    if (!_phraseKeysCache || _phraseKeysCache.length !== Object.keys(PHRASE_EN).length) {
      _phraseKeysCache = Object.keys(PHRASE_EN).sort((a, b) => b.length - a.length);
    }
    return _phraseKeysCache;
  }
  /** Переводит HTML/текст целиком по словарю (для экранов с жёстко прошитым русским). */
  function HT(html) {
    if (I18N.lang !== 'en' || html == null) return html;
    let s = String(html);
    if (!s || !/[А-Яа-яЁё]/.test(s)) return s;
    const keys = phraseKeysSorted();
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      // Короткие/корневые ключи («опыт» внутри «попыток») ломают HTML
      if (k.length < 8) continue;
      if (s.indexOf(k) >= 0) s = s.split(k).join(PHRASE_EN[k]);
    }
    return s;
  }
  window.__finishTutorial=()=>{if(save){save.seenIntro=true;persist();}};
  function guideStage(){return MBExperience.stage(save);}
  function syncGuideStage(){
    const st=$('#stage');if(st)st.dataset.guide=String(guideStage());
  }
  function guideHint(area="result"){
    const p=guideStage();
    const hints=[
      T('Начните с кампании. Выберите первый уровень и проведите бой.','Start with the campaign. Choose the first stage and fight.'),
      T('Открыты герои. Наденьте снаряжение и попробуйте специальный навык во втором бою.','Heroes unlocked. Equip your loot and try a special skill in stage 2.'),
      T('Открыта прокачка: улучшите способности героя в разделе «Герои».','Talents unlocked: improve a hero in the Heroes screen.'),
      T('Открыты магазин и ежедневные награды. Продолжайте кампанию.','Shop and daily rewards unlocked. Continue the campaign.'),
      T('Открыты питомцы! Выберите спутника, чтобы он помогал в бою.','Companions unlocked! Equip one to help in combat.'),
      T('Открыт рейтинг. Сравните силу отряда с другими игроками.','Ranking unlocked. Compare your squad with other players.'),
      T('Открыты события. Остальные режимы появятся по мере прохождения глав.','Events unlocked. More modes unlock as you clear chapters.')
    ];
    return p<7?'<div class="guide-hint guide-'+area+'"><b>'+T('Путь героя','Hero journey')+' · '+(p+1)+'/7</b><span>'+hints[p]+'</span></div>':'';
  }
  function applyUILang() {
    if(!ui)return;
    if(I18N.lang==='en'){try { ui.innerHTML = HT(ui.innerHTML); } catch (e) { /* */ }}
    syncGuideStage();
  }

  function localizeToast(text) {
    if (I18N.lang !== 'en' || !text) return text;
    let s = String(text);
    if (PHRASE_EN[s]) return PHRASE_EN[s];
    // longest-key substring replace for composite messages
    const keys = Object.keys(PHRASE_EN).sort((a, b) => b.length - a.length);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k.length >= 4 && s.indexOf(k) >= 0) s = s.split(k).join(PHRASE_EN[k]);
    }
    let m = s.match(/^(.+) reached level (\d+)!$/);
    if (m) return s;
    m = s.match(/^(.+) достиг (\d+) уровня!$/);
    if (m) return m[1] + ' reached level ' + m[2] + '!';
    m = s.match(/^Новый герой: (.+)!$/);
    if (m) return 'New hero: ' + m[1] + '!';
    m = s.match(/^New hero: (.+)!$/);
    if (m) return s;
    m = s.match(/^\+(\d+) энергии$/);
    if (m) return '+' + m[1] + ' energy';
    m = s.match(/^\+(\d+) energy$/);
    if (m) return s;
    m = s.match(/^\+(\d+) Изумрудов$/);
    if (m) return '+' + m[1] + ' Emeralds';
    m = s.match(/^\+(\d+) Искр$/);
    if (m) return '+' + m[1] + ' Sparks';
    m = s.match(/^\+(\d+) Руды$/);
    if (m) return '+' + m[1] + ' Ore';
    m = s.match(/^\+(\d+) монет/);
    if (m) return s.replace('монет', 'coins').replace('клановых ', 'clan ');
    m = s.match(/^(.+) в вашем отряде!$/);
    if (m) return m[1] + ' joined your team!';
    m = s.match(/^Добро пожаловать, (.+)!$/);
    if (m) return 'Welcome, ' + m[1] + '!';
    m = s.match(/^Welcome, (.+)!$/);
    if (m) return s;
    m = s.match(/^Вы вступили в клан «(.+)»$/);
    if (m) return 'You joined clan «' + m[1] + '»';
    m = s.match(/^Клан «(.+)» создан!$/);
    if (m) return 'Clan «' + m[1] + '» created!';
    m = s.match(/^Заявка в клан «(.+)» отправлена$/);
    if (m) return 'Application to clan «' + m[1] + '» sent';
    m = s.match(/^Ключ кланового босса куплен! Ключей: (\d+)$/);
    if (m) return 'Clan boss key purchased! Keys: ' + m[1];
    m = s.match(/^Максимум энергии: (\d+)$/);
    if (m) return 'Energy cap: ' + m[1];
    m = s.match(/^Куплено: (.+)$/);
    if (m) return 'Purchased: ' + m[1];
    m = s.match(/^Награда: (.+)$/);
    if (m) return 'Reward: ' + m[1];
    m = s.match(/^(.+) получил (\d+) XP/);
    if (m) return m[1] + ' gained ' + m[2] + ' XP' + s.slice(m[0].length);
    m = s.match(/^Клан вырос до (\d+) уровня!/);
    if (m) return 'Clan reached level ' + m[1] + '!';
    m = s.match(/^Золотой сундук за лучший урон недели: (.+)!$/);
    if (m) return 'Golden chest for weekly top damage: ' + m[1] + '!';
    return s;
  }
  // фон и рамка слота под редкость вещи (легендарная — золотая пластина с сиянием)
  const RAR_BG = ['rgba(70, 72, 80, .55)', 'rgba(46, 104, 52, .5)', 'rgba(34, 84, 156, .5)', 'rgba(102, 48, 158, .5)', 'linear-gradient(#ffdf8e, #d9a32a 60%, #b87f14)'];
  const slotBg = it => 'border-color:' + MB.RARITY[it.r].color + ';background:' + RAR_BG[it.r] + (it.r === 4 ? ';box-shadow:0 0 12px rgba(245,179,1,.55), inset 0 0 10px rgba(255,246,210,.65)' : '');
  function itemCell(it, opts) {
    opts = opts || {};
    const R = MB.RARITY[it.r], own = MB.ownerOf(save, it.id);
    const act = opts.act || 'item';
    const extraCls = opts.cls ? ' ' + opts.cls : '';
    const lockBadge = it.locked ? '<span class="lock-ic" title="Заблокировано от разборки">' + ic('lock') + '</span>' : '';
    return '<div class="slot' + extraCls + (MB.isExclusiveItem(it) ? ' exclusive-slot' : '') + '" style="' + slotBg(it) + '" data-act="' + act + '" data-id="' + it.id + '">' + ART.itemIcon(it, opts.hero || own || heroTab) +
      lockBadge +
      (it.up ? '<u>+' + it.up + '</u>' : '') + (it.rank ? '<b class="rk">' + '★'.repeat(it.rank) + '</b>' : '') + (own && !opts.noOwner ? '<q style="' + ART.ptStyle(own, 20) + '" title="' + T('Надето: ', 'Equipped: ') + heroLoc(own, 'name') + '"></q>' : '') + '</div>';
  }

  let forgeFilter='all',forgeFilterOpen=false,forgeSel=[],forgePending=null,forgeLast=null,forgeBusy=false;
  const forgeEnabled=()=>window.MB_FORGE_ENABLED===true&&!window.Capacitor&&!/^ya_/i.test(save.playerId||'');
  const forgeJournalKey=()=> 'mb_forge_operation_v1_'+save.playerId;
  function forgeJournal(){try{return JSON.parse(localStorage.getItem(forgeJournalKey()))||null;}catch(e){return null;}}
  function setForgeJournal(v){if(sessionBlocked())return;if(v)localStorage.setItem(forgeJournalKey(),JSON.stringify(v));else localStorage.removeItem(forgeJournalKey());}
  const forgeNames=['Common','Uncommon','Rare','Epic','Legendary'];
  const forgeName=r=>I18N.lang==='en'?forgeNames[r]:MB.RARITY[r].name;
  const forgeSlot=it=>I18N.lang==='en'?({weapon:'Weapon',helmet:'Helmet',chest:'Chestplate',gloves:'Gloves',boots:'Boots',amulet:'Amulet'}[it.slot]):MB.itemName(it);
  const forgeCoin=n=>'<img class="forge-gem" src="assets/ui/gem.webp" alt="">'+fmtN(n);
  const forgeError=e=>({five:T('Выберите ровно 5 разных предметов','Select exactly 5 different items'),rarity:T('Нужны предметы одной редкости','Items must have the same rarity'),unavailable:T('Один из предметов уже недоступен','An item is no longer available'),gems:T('Не хватает изумрудов','Not enough gems')})[(e.code||e.message||'').replace(/^forge_/,'')]||T('Не удалось подтвердить ковку. Повторите проверку результата.','Could not confirm forging. Retry to check the result.');
  function forgeAvailable(r=forgeFilter){
    return save.bag.filter(it=>MBForge.available(save,it)&&(r==='all'||it.r===r)).sort((a,b)=>a.r-b.r||a.id-b.id);
  }
  function forgeItemArt(it){return ART.itemIcon(it,heroTab);}
  function forgeItemTitle(it){
    return forgeSlot(it)+' · '+forgeName(it.r)+' · '+T('глава ','chapter ')+it.ch+' · '+MB.itemLines(it).join(', ');
  }
  function showForge(keep=false){
    if(!forgeEnabled()){showHub();return;}
    const pending=forgeJournal();
    const sc=keep?ui.querySelector('.forge-inv-scroll')?.scrollTop||0:0;
    closeModal();forgePending=null;scene={mode:'menu',bg:'fon_menu'};BV=null;MUSIC.sync('menu');clock.speed=1;
    forgeSel=forgeSel.filter(id=>MBForge.eligible(save,MB.findItem(save,id))).slice(0,5);
    const r=forgeSel.length?MB.findItem(save,forgeSel[0]).r:null;
    forgeSel=forgeSel.filter(id=>MBForge.eligible(save,MB.findItem(save,id),r));
    const items=forgeSel.map(id=>MB.findItem(save,id)),cost=r===null?null:MBForge.COSTS[r];
    const available=forgeAvailable();
    const recipes=MBForge.COSTS.map((c,i)=>'<div class="forge-recipe'+(i===r?' active':'')+'" title="'+forgeName(i)+' → '+forgeName(i+1)+'" style="--from:'+MB.RARITY[i].color+';--to:'+MB.RARITY[i+1].color+'"><span class="forge-recipe-colors"><i></i><b>→</b><i></i></span><span class="forge-recipe-price">'+forgeCoin(c)+'</span></div>').join('');
    const cards=available.map(it=>{
      const selected=forgeSel.includes(it.id),legend=it.r===4;
      const title=forgeItemTitle(it)+(legend?' · '+T('Высшая редкость','Highest rarity'):'');
      return '<button class="forge-inv-card'+(selected?' selected':'')+(legend?' max-rarity':'')+'" data-act="forgepick" data-id="'+it.id+'" aria-pressed="'+selected+'" title="'+esc(title)+'" style="--rar:'+MB.RARITY[it.r].color+';'+slotBg(it)+'"'+(legend||forgeBusy||pending?' disabled':'')+'><span class="forge-item-img">'+forgeItemArt(it)+'</span><span class="forge-item-name">'+forgeSlot(it)+'</span><small>'+T('Гл. ','Ch. ')+it.ch+' · +'+(it.up||0)+(it.rank?' · '+'★'.repeat(it.rank):'')+'</small>'+(selected?'<span class="forge-check">✓</span>':'')+'</button>';
    }).join('');
    const sockets=Array.from({length:5},(_,i)=>{const a=items[i];return a?'<button class="forge-socket filled" data-act="forgepick" data-id="'+a.id+'" title="'+T('Убрать ','Remove ')+esc(forgeSlot(a))+'" style="'+slotBg(a)+'"'+(forgeBusy||pending?' disabled':'')+'>'+forgeItemArt(a)+'<small>×</small></button>':'<div class="forge-socket"><span>+</span></div>';}).join('');
    const filterLabel=forgeFilter==='all'?T('Все редкости','All rarities'):forgeName(forgeFilter);
    const filterOptions=['all',0,1,2,3,4].map(f=>'<button class="forge-filter-option'+(f===forgeFilter?' current':'')+'" data-act="forgefilter" data-r="'+f+'">'+(f==='all'?T('Все редкости','All rarities'):'<i style="background:'+MB.RARITY[f].color+'"></i>'+forgeName(f))+'</button>').join('');
    const last=forgeLast;
    const result='<div class="forge-result-frame'+(last?' revealed':'')+'"'+(last?' style="'+slotBg(last)+'" title="'+esc(forgeItemTitle(last))+'"':'')+'>'+(last?forgeItemArt(last):'')+'</div>';
    const reason=pending&&!forgeBusy?T('Проверьте результат предыдущей ковки','Check your previous forging result'):forgeBusy?T('Ковка…','Forging…'):items.length<5?T('Выберите 5 предметов одной редкости','Select 5 items of the same rarity'):save.gems<cost?T('Не хватает изумрудов','Not enough gems'):T('Тип нового предмета определяется случайно','Item type is determined randomly');
    ui.innerHTML=topbar('', 'hub')+'<section class="forge-page'+(forgeBusy?' forging':'')+'"><section class="forge-panel forge-station"><div class="forge-heading"><h2>'+T('Кузня','Forge')+'</h2></div><div class="forge-scene"><div class="forge-born"><img src="assets/sprites/gnome_idle.webp" class="forge-born-idle" alt="'+T('Борн','Born')+'"><img src="assets/sprites/gnome_special.webp" class="forge-born-hit" alt=""></div><div class="forge-result"><h3>'+T('Результат ковки','Forge result')+'</h3>'+result+(last?'<span class="forge-result-name" style="color:'+MB.RARITY[last.r].color+'">'+esc(forgeSlot(last))+'</span>':'')+'</div><img class="forge-anvil-img" src="assets/forge/anvil.webp" alt="'+T('Наковальня','Anvil')+'"><div class="forge-sparks">'+Array.from({length:9},(_,i)=>'<i style="--a:'+(i*40)+'deg;--d:'+(35+i%3*13)+'px"></i>').join('')+'</div></div><h3 class="forge-section-title">'+T('Стоимость ковки','Forging cost')+'</h3><div class="forge-recipes">'+recipes+'</div><h3 class="forge-section-title">'+T('Материалы для ковки','Forging materials')+' <span>'+items.length+'/5</span></h3><div class="forge-sockets">'+sockets+'</div><div class="forge-footer"><button class="btn gold" data-act="'+(pending?'forgeretry':'forgeconfirm')+'"'+(forgeBusy||(!pending&&(items.length!==5||save.gems<cost))?' disabled':'')+'>'+(pending?T('Проверить результат','Check result'):T('Сковать','Forge')+(cost===null?'':' '+forgeCoin(cost)))+'</button><span class="forge-state">'+reason+'</span></div></section><section class="forge-panel forge-inventory"><div class="forge-heading"><h2>'+T('Снаряжение','Equipment')+'</h2><div class="forge-filter"><button class="btn small" data-act="forgefiltertoggle" aria-expanded="'+forgeFilterOpen+'"'+(forgeBusy||pending?' disabled':'')+'>'+filterLabel+' <span>▾</span></button>'+(forgeFilterOpen?'<div class="forge-filter-menu">'+filterOptions+'</div>':'')+'</div></div><h3 class="forge-inv-sub">'+T('Доступные материалы','Available materials')+'</h3><div class="forge-inv-scroll">'+(cards||'<div class="forge-empty">'+T('Нет свободных предметов этой редкости.','No available items of this rarity.')+'</div>')+'</div></section></section>';
    applyUILang();
    const list=ui.querySelector('.forge-inv-scroll');if(list)list.scrollTop=sc;
  }
  function forgePick(id){
    if(forgeBusy||forgeJournal()||!forgeEnabled())return;
    const it=MB.findItem(save,id);
    if(forgeSel.includes(id))forgeSel=forgeSel.filter(x=>x!==id);
    else{
      if(!MBForge.eligible(save,it)){toast(T('Этот предмет нельзя перековать','This item cannot be forged'));return;}
      if(forgeSel.length&&MB.findItem(save,forgeSel[0]).r!==it.r){toast(T('Нужны предметы одной редкости','Items must have the same rarity'));return;}
      if(forgeSel.length>=5){toast(T('Уже выбрано 5 предметов','5 items are already selected'));return;}
      forgeSel.push(id);forgeLast=null;
    }
    forgeFilterOpen=false;showForge(true);
  }
  function forgeConfirm(){
    if(forgeBusy||forgeJournal()||!forgeEnabled())return;
    try{
      const p=MBForge.preview(save,forgeSel);
      if(save.gems<p.cost)throw Error('gems');
      forgePending=forgeSel.slice();
      openModal('<div class="panel win forge-confirm"><h2 class="out">'+T('Подтвердите ковку','Confirm forging')+'</h2><div class="paper"><div class="forge-confirm-list">'+p.items.map(it=>'<span class="forge-confirm-item" style="'+slotBg(it)+'">'+forgeItemArt(it)+'</span>').join('')+'</div><p>'+T('Пять выбранных предметов будут уничтожены. Новый предмет будет следующей редкости, без заточки и звёзд.','The five selected items will be consumed. The result will be one rarity higher, with no upgrades or stars.')+'</p><p class="forge-confirm-cost">'+T('Стоимость: ','Cost: ')+forgeCoin(p.cost)+'</p></div><div class="foot"><button class="btn" data-act="close">'+T('Отмена','Cancel')+'</button><button class="btn gold" data-act="forgecommit">'+T('Сковать','Forge')+' '+forgeCoin(p.cost)+'</button></div></div>');
    }catch(e){toast(forgeError(e));}
  }
  async function forgeCommit(retry=false){
    if(forgeBusy||!forgeEnabled()||BV||trainingStarting||petBusy||normalAdBusy)return;
    const existing=forgeJournal();
    if(retry?!existing:(!forgePending||!modal.classList.contains('on')||existing))return;
    if(!netOn()){toast(forgeError(Error('cloud_sync_required')));return;}
    const pid=save.playerId,body=retry?existing:{id:bossUuid(),items:forgePending.slice()};
    forgePending=null;forgeBusy=true;forgeLast=null;forgeFilterOpen=false;showForge(true);
    let locked=false;
    try{
      locked=await MB.net.cloud.lockBoss(!retry);
      if(!locked||save.playerId!==pid)throw Error('cloud_sync_required');
      setForgeJournal(body);
      const r=await MB.net.api('POST','/forge/craft',{...body,playerId:pid},{timeoutMs:40000,retries:0});
      if(save.playerId!==pid||r?.receipt?.id!==body.id||!r.receipt.item)throw Error('forge_storage_unavailable');
      acceptBossResponse(r);
      setForgeJournal(null);forgeSel=[];forgeLast=r.receipt.item;
      SFX.play('hit_hammer',0.78);
      await new Promise(resolve=>setTimeout(resolve,800));
      SFX.play('gem_gain',0.65);
    }catch(e){
      if(save.playerId===pid){
        if([400,403,422].includes(e.status))setForgeJournal(null);
        toast(forgeError(e));
      }
    }finally{
      if(locked)MB.net.cloud.unlockBoss();
      forgeBusy=false;
      if(save.playerId===pid&&ui.querySelector('.forge-page'))showForge(true);
    }
  }

  /* ---------- Elemental companions ---------- */
  let petBusy=false, petPage='pets', petTimeOffset=0;
  const petJournalKey=()=> 'mb_pet_operation_v1_'+save.playerId;
  function petJournal(){try{return JSON.parse(localStorage.getItem(petJournalKey()))||null;}catch(e){return null;}}
  function setPetJournal(v){if(sessionBlocked())return;if(v)localStorage.setItem(petJournalKey(),JSON.stringify(v));else localStorage.removeItem(petJournalKey());}
  const petTitle=k=>I18N.lang==='en'?MB.PETS[k].en:MB.PETS[k].name;
  const petEnergyIcon=()=>'<img class="pet-energy-icon" src="assets/pets/energy.webp" alt="">';
  const petDay=()=>MB.adsDayKey(Date.now()+petTimeOffset);
  const petAdCount=p=>p.day===petDay()?p.ads:0;
  // One platform provider for all reward buttons. No paid reward without SDK confirmation.
  function rewardProvider(){
    if(sessionBlocked()||(sessionPilot()&&!pkbSession()))return null;
    if(adsOff())return null;
    if(vkgOn())return async()=>await VKG.rewarded()==='ok';
    if(window.__IS_VK)return null; // never fall through to another SDK inside VK Games
    const a=window.AndroidSDK?.ads?.rewarded||window.PikabuSDK?.ads?.rewarded;
    if(typeof a?.canShow!=='function'||typeof a?.show!=='function')return null;
    return async()=>{if(!await a.canShow())throw Error('no_ads');return !!(await a.show())?.reward;};
  }
  function petAdAvailable(){return !!rewardProvider();}
  function petAdsLeft(){
    return petAdAvailable() ? Math.max(0, MB.PET_AD_LIMIT - petAdCount(MB.petState(save))) : 0;
  }
  function refreshPetAdBadge(){
    if(!save||!ui)return;
    const btn=ui.querySelector('.pet-menu-btn');
    if(btn)syncCountDot(btn,petAdsLeft());
  }
  setInterval(refreshPetAdBadge,1000);
  function petError(e){const code=e?.code||e?.message;const m={
    pet_owned:T('Питомец уже куплен','Companion already owned'),pet_max:T('Достигнут 60-й уровень','Maximum level reached'),
    pet_level_changed:T('Уровень уже изменился на другом устройстве','Level changed on another device'),
    not_enough_elemental_energy:T('Не хватает элементальной энергии','Not enough elemental energy'),
    pet_ad_platform:T('Реклама недоступна на этой площадке','Ads unavailable on this platform'),
    pet_ad_limit:T('Лимит рекламы на сегодня исчерпан','Daily ad limit reached'),
    pet_ad_ticket:T('Срок записи рекламы истёк. Попробуйте снова.','Ad ticket expired. Try again.'),
    pet_storage_unavailable:T('Система питомцев временно недоступна','Companions temporarily unavailable'),
    cloud_sync_required:T('Сначала дождитесь облачной синхронизации','Wait for cloud sync first'),
    account_changed:T('Аккаунт изменился','Account changed'),
    pet_pending:T('Завершите предыдущую операцию','Complete the previous operation'),
    no_ads:T('Реклама сейчас недоступна','No ads available right now')
  };return m[code]||errText(e);}
  function petPrep(){const p=MB.petSnapshot(save);return p?'<div class="pet-prep"><img src="assets/pets/'+p.key+'.webp" alt=""><b>'+petTitle(p.key)+' · '+T('ур. ','Lv. ')+p.level+'</b><span>'+T('Спутник в бою','Battle companion')+'</span></div>':'';}
  function showPets() {
    petPage='pets'; closeModal(); scene={mode:'menu',bg:'fon_menu'};BV=null;MUSIC.sync('menu');clock.speed=1;
    const p=MB.petState(save),used=petAdCount(p),pending=petJournal(),dis=petBusy||!!pending,disabled=d=>d?' disabled':'';
    const cards=Object.keys(MB.PETS).map(key=>{
      const d=MB.PETS[key],l=p.levels[key]||0,showLevel=l||1,active=p.active===key,max=l===60,cost=MB.petCost(l+1);
      const role=d.role==='heal'?T('Целитель','Healer'):d.role==='hit'?T('Урон','Attacker'):T('Защитник','Guardian');
      const skills=(I18N.lang==='en'?d.skillsEn:d.skills).map((nm,i)=>'<div class="pet-skill"><img src="assets/pets/'+key+'-'+(i+1)+'.webp" alt=""><div><b>'+nm+'</b><span>'+T(i?'Все цели · каждые 3 раунда':'1 цель · каждый раунд',i?'All targets · every 3 rounds':'1 target · every round')+'</span></div><strong>'+MB.petValue(key,showLevel,!!i)+'</strong></div>').join('');
      return '<article class="pet-card '+(active?'active':'')+'" style="--pet-color:'+d.color+'"><div class="pet-name"><h2>'+petTitle(key)+'</h2><span>'+role+'</span></div><div class="pet-portrait tier-'+Math.floor(showLevel/10)+'"><img src="assets/pets/'+key+'.webp" alt="'+petTitle(key)+'"><i class="pet-pedestal"></i></div><div class="pet-level"><b>'+(l?T('Уровень ','Level ')+l+'/60':T('Не куплен','Not owned'))+'</b>'+(active?'<span class="pet-active">'+T('В отряде','Equipped')+'</span>':'')+'</div><div class="pet-progress"><i style="width:'+Math.round(l/60*100)+'%"></i></div><div class="pet-skills">'+skills+'</div><div class="pet-buttons">'+(l?'<button class="btn small green" data-act="petupgrade" data-k="'+key+'"'+disabled(dis||max||p.energy<cost)+'>'+(max?T('Максимум','Max level'):T('Улучшить','Upgrade')+' '+petEnergyIcon()+cost)+'</button><button class="btn small '+(active?'':'blue')+'" data-act="petselect" data-k="'+key+'"'+disabled(dis)+'>'+(active?T('Снять','Unequip'):T('Взять в бой','Equip'))+'</button>':'<button class="btn gold" data-act="petbuy" data-k="'+key+'"'+disabled(dis||save.gems<d.price)+'>'+T('Купить','Buy')+' '+ic('gem')+d.price+'</button>')+'</div></article>';
    }).join('');
    const adBtn=petAdAvailable()?'<button class="btn small green" data-act="petad"'+disabled(dis||used>=MB.PET_AD_LIMIT)+'>▶ '+T('Реклама','Watch ad')+' +10 ('+used+'/5)</button>':'<span class="pet-ad-note">'+T('На этой площадке реклама недоступна','Ads are unavailable on this platform')+'</span>';
    ui.innerHTML=topbar(T('Питомцы','Companions'),'hub')+'<section class="pet-page"><div class="pet-toolbar"><div class="pet-balance">'+petEnergyIcon()+'<div><span>'+T('Элементальная энергия','Elemental energy')+'</span><b>'+fmtN(p.energy)+'</b></div></div><button class="btn small gold" data-act="petshop"'+disabled(petBusy)+'>'+T('Купить энергию','Buy energy')+'</button>'+adBtn+(pending?'<button class="btn small blue" data-act="petretry"'+disabled(petBusy)+'>'+T('Восстановить операцию','Recover operation')+'</button>':'')+'</div><div class="pet-grid">'+cards+'</div><p class="pet-rules">'+T('Один питомец в отряде. Автоход после всех бойцов; массовая способность каждый 3-й полный раунд.','One companion per squad. Acts after all units; area skill every third full round.')+'</p></section>';
    applyUILang();
  }
  function petRender(){if(petPage==='shop')showShop('elemental','pets');else showPets();}
  async function petRequest(payload){
    const pid=save.playerId,r=await MB.net.api('POST','/pets/action',{...payload,playerId:pid},{timeoutMs:40000,retries:0});
    if(save.playerId!==pid)throw Error('account_changed');
    if(!r?.save?.data||r.receipt?.id!==payload.id)throw Error('pet_storage_unavailable');
    petTimeOffset=Number.isFinite(r.serverTime)?r.serverTime-Date.now():0;
    acceptBossResponse(r);setPetJournal(null);return r;
  }
  function isPetDefinitive(e){return e?.status===400||e?.status===403||e?.code==='pet_level_changed';}
  async function petAction(payload,recovery=false){
    if(petBusy||BV||trainingStarting)return;
    if(!netOn()){toast(petError(Error('cloud_sync_required')));return;}
    const pid=save.playerId,existing=petJournal();
    if(existing&&!recovery){toast(petError(Error('pet_pending')));return;}
    if(recovery&&!existing)return;
    const body=recovery?existing:{...payload,id:bossUuid()};
    petBusy=true;let locked=false;petRender();
    try{
      locked=await MB.net.cloud.lockBoss(!recovery);if(!locked)throw Error('cloud_sync_required');
      if(save.playerId!==pid)throw Error('account_changed');
      // Record before network request; retrying the same UUID cannot spend twice.
      setPetJournal(body);
      await petRequest(body);
      toast(body.action==='ad_claim'?T('+10 элементальной энергии','+10 elemental energy'):T('Готово','Done'));
    }catch(e){if(save.playerId===pid&&isPetDefinitive(e))setPetJournal(null);toast(petError(e));}
    finally{if(locked)MB.net.cloud.unlockBoss();petBusy=false;if(save.playerId===pid&&!BV){petRender();}}
  }
  async function watchPetAd(){
    if(sessionPilot()){void pikabuAd('pet');return;}
    if(petBusy||normalAdBusy||BV||!petAdAvailable()||petJournal()||petAdCount(MB.petState(save))>=5)return;
    const pid=save.playerId;petBusy=true;let locked=false;petRender();
    try{
      locked=await MB.net.cloud.lockBoss(true);if(!locked)throw Error('cloud_sync_required');
      if(save.playerId!==pid)throw Error('account_changed');
      const start={action:'ad_start',id:bossUuid()};setPetJournal(start);await petRequest(start);
      const provider=rewardProvider();if(!provider)throw Error('no_ads');
      audioLifecycle.set('rewarded',true);
      const awarded=await provider();
      if(save.playerId!==pid)throw Error('account_changed');
      if(!awarded){toast(T('Реклама не просмотрена','Ad was not completed'));return;}
      const claim={action:'ad_claim',ticket:start.id,id:bossUuid()};
      setPetJournal(claim);await petRequest(claim);
      toast(T('+10 элементальной энергии','+10 elemental energy'));
    }catch(e){if(save.playerId===pid&&isPetDefinitive(e))setPetJournal(null);toast(petError(e));}
    finally{audioLifecycle.set('rewarded',false);if(locked)MB.net.cloud.unlockBoss();petBusy=false;if(save.playerId===pid&&!BV)petRender();}
  }
  // Recover a completed uncertain transaction before issuing another. An uncertain ad_start
  // is only recovered as a ticket; the user must press watch again, no fake reward is granted.
  function petConfirm(action,key,pack){
    const p=MB.petState(save);let message='';
    if(action==='buy')message=T('Купить питомца ','Buy companion ')+petTitle(key)+' · '+MB.PETS[key].price+' 💎';
    else if(action==='pack')message=T('Купить элементальную энергию: ','Buy elemental energy: ')+MB.PET_PACKS[pack].energy+' · '+MB.PET_PACKS[pack].gems+' 💎';
    else return;
    openModal('<div class="panel win" style="width:480px"><h2 class="out">'+T('Подтвердите покупку','Confirm purchase')+'</h2><div class="paper">'+message+'</div><div class="foot"><button class="btn green" data-act="petconfirm" data-o="'+action+'" data-k="'+(key||'')+'" data-i="'+(pack??'')+'">'+T('Купить','Buy')+'</button><button class="btn" data-act="close">'+T('Отмена','Cancel')+'</button></div></div>');
  }

  /* ---------- Главное меню ---------- */
  /* Expeditions — server-owned timers and rewards */
  const EX=window.MBExp;
  let expRoute='forest', expSelected=[], expViewSlot=-1, expeditionPending=false, expTimeOffset=0;
  const expNow=()=>Date.now()+expTimeOffset;
  const expEnabled=()=>forgeEnabled()&&netOn();
  const expJournalKey=()=> 'mb_exp_operation_v1_'+save.playerId;
  function expJournal(){try{return JSON.parse(localStorage.getItem(expJournalKey()))||null;}catch(e){return null;}}
  function expSetJournal(body){if(sessionBlocked())return;if(body)localStorage.setItem(expJournalKey(),JSON.stringify(body));else localStorage.removeItem(expJournalKey());}
  const expName=r=>T(r.name,r.en), expReward=r=>T(r.reward,r.rewardEn);
  function expTime(ms){const n=Math.max(0,Math.ceil(ms/1000));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':');}
  const expIcon=(r,n=r.amount)=>'<span class="exp-reward"><img src="assets/'+r.icon+'" alt=""><b>'+((r.kind==='gear'||r.kind==='chest')?'×':'+')+n+'</b></span>';
  const expBusy=k=>EX.busy(save,k);
  const expErrors={locked:'Завершите первую главу',slots:'Все открытые экспедиции заняты',route_busy:'Этот маршрут уже выполняется',heroes:'Выберите нужное число героев',unavailable:'Выбранный герой занят или не подходит по уровню',last_hero:'Оставьте хотя бы одного героя для сражений',not_ready:'Экспедиция ещё не закончена',slot:'Эта экспедиция уже завершена или недоступна',currency_limit:'Достигнут лимит валюты',inventory_limit:'Освободите место в инвентаре'};
  async function expCommit(payload,retry=false){
    if(expeditionPending||!expEnabled()||BV||petBusy||forgeBusy||normalAdBusy)return;
    const pid=save.playerId,body=retry?expJournal():{...payload,id:bossUuid()};
    if(!body||(!retry&&expJournal()))return;
    expeditionPending=true;let locked=false;
    try{
      locked=await MB.net.cloud.lockBoss(!retry);
      if(!locked||save.playerId!==pid)throw Error('cloud_sync_required');
      expSetJournal(body);
      const r=await MB.net.api('POST','/expeditions/action',{...body,playerId:pid},{timeoutMs:40000,retries:0});
      if(save.playerId!==pid||r?.receipt?.id!==body.id)throw Error('expedition_storage');
      acceptBossResponse(r);expTimeOffset=r.serverTime-Date.now();expSetJournal(null);expSelected=[];
      if(body.action==='dispatch'){expViewSlot=r.receipt.result.slot;toast('Отряд отправлен в экспедицию');}
      else if(body.action==='cancel'){expViewSlot=-1;toast(T('Экспедиция отменена. Герои вернулись!','Expedition cancelled. Heroes returned!'));}
      else {expViewSlot=-1;const a=EX.get(r.receipt.result.route);toast('Получено: '+expReward(a)+' ×'+r.receipt.result.amount+(r.receipt.result.extra?' · дополнительная награда!':''));}
    }catch(e){if(save.playerId===pid){if([400,403,422].includes(e.status))expSetJournal(null);toast(expErrors[e.code||e.message]||'Не удалось выполнить действие. Проверьте соединение и повторите.');}}
    finally{if(locked)MB.net.cloud.unlockBoss();expeditionPending=false;if(save.playerId===pid){if(ui.querySelector('.exp-page'))showExpedition();else if(scene.mode==='hub')showHub();}}
  }
  function expMenuButton(){const ready=EX.slots(save).filter(x=>x&&x.end<=expNow()).length;return '<button class="btn copper hb exp-menu-btn" data-act="expedition" aria-label="Экспедиции" title="Экспедиции"><img class="mb-ic" src="assets/expedition/compass.webp" alt="">'+(ready?'<span class="dot">'+ready+'</span>':'')+(!EX.count(save)?'<span class="lk">'+ic('lock')+'</span>':'')+'</button>';}
  function expSlotHTML(x,i,count,now){
    if(i>=count)return '<div class="exp-slot locked"><span class="exp-slot-symbol">'+ic('lock')+'</span><div><b>Экспедиция '+(i+1)+'</b><small>После главы '+(i===0?1:i===1?3:5)+'</small></div></div>';
    if(!x)return '<div class="exp-slot empty"><span class="exp-slot-symbol">+</span><div><b>Свободное место</b><small>Выберите маршрут</small></div></div>';
    const r=EX.get(x.route),ready=x.end<=now,progress=Math.max(0,Math.min(1,(now-x.start)/Math.max(1,x.end-x.start)));
    return '<button class="exp-slot active '+(ready?'ready':'')+(expViewSlot===i?' current':'')+'" data-act="expslot" data-i="'+i+'"><span class="exp-slot-photo" style="background-image:url(assets/bg/'+r.art+')"></span><span class="exp-slot-info"><b>'+expName(r)+'</b><small class="exp-slot-time" data-exptime="'+i+'">'+(ready?'Награда готова':expTime(x.end-now))+'</small><span class="exp-slot-progress"><i style="width:'+Math.round(progress*100)+'%"></i></span></span></button>';
  }
  function showExpedition(){
    if(!expEnabled())return;
    if(!EX.count(save)){toast('Экспедиции откроются после первой главы');return;}
    closeModal();scene={mode:'menu',bg:'fon_menu'};BV=null;MUSIC.sync('menu');clock.speed=1;
    const slots=EX.slots(save), count=EX.count(save), now=expNow();
    const r=EX.get(expRoute)||EX.ROUTES[0];expRoute=r.id;
    const active=expViewSlot>=0?slots[expViewSlot]:null;if(!active)expViewSlot=-1;
    expSelected=expSelected.filter(k=>EX.available(save,k)&&save.heroes[k].lvl>=r.level).slice(0,3);
    const routes=EX.ROUTES.map(a=>{
      const x=slots.find(y=>y?.route===a.id),state=x?(x.end<=now?' ready':' travelling'):'';
      const label=expName(a)+' · '+a.hours+' ч. · ур. '+a.level+'+ · '+expReward(a)+' ×'+a.amount+(x?(x.end<=now?' · Награда готова':' · В пути'):'');
      return '<button class="exp-route map-route route-'+a.id+(r.id===a.id?' current':'')+state+'" data-act="exproute" data-r="'+a.id+'" title="'+esc(label)+'" aria-label="'+esc(label)+'" aria-pressed="'+(r.id===a.id)+'"><span class="exp-route-thumb" style="background-image:url(assets/bg/'+a.art+')"></span>'+(x?'<span class="exp-route-badge">'+(x.end<=now?'✓':'◷')+'</span>':'')+'</button>';
    }).join('');
    const selector=active?active.heroes:expSelected;
    const chosen=Array.from({length:3},(_,i)=>selector[i]?'<button class="exp-position chosen" data-act="exphero" data-k="'+selector[i]+'" '+(active?'disabled':'')+' title="'+esc(heroLoc(selector[i],'name'))+'">'+pt(selector[i],'','<b>'+save.heroes[selector[i]].lvl+'</b>',34)+'</button>':'<div class="exp-position" title="'+(i<r.min?'Нужен герой':'Дополнительно')+'"><b>+</b></div>').join('');
    const heroCards=save.unlocked.map(k=>{const h=save.heroes[k],selected=selector.includes(k),reason=expBusy(k)?'В пути':save.team.includes(k)?'В отряде':h.lvl<r.level?'Ур. '+r.level+'+':'';return '<button class="exp-hero'+(selected?' selected':'')+(reason&&!selected?' unavailable':'')+'" data-act="exphero" data-k="'+k+'" '+(active||reason?'disabled':'')+' title="'+esc(heroLoc(k,'full')+(reason?' · '+reason:''))+'">'+pt(k,'','<b>'+h.lvl+'</b>',39)+'<b>'+heroLoc(k,'name')+'</b><small>'+(selected?(active?'В пути':'Выбран'):(reason||'Свободен'))+'</small>'+(selected?'<i>✓</i>':'')+'</button>';}).join('');
    const slotHtml=slots.map((x,i)=>expSlotHTML(x,i,count,now)).join('');
    const err=EX.validate(save,r.id,expSelected),chance=active?active.bonus:EX.chance(save,r,expSelected),ready=active&&active.end<=now;
    const info=active? (ready?'Отряд вернулся. Заберите награду.':'Отряд в пути. Вернётся через '+expTime(active.end-now)) : (err==='heroes'?'Выберите '+r.min+'–3 свободных героев':err?expErrors[err]:'Отряд готов к отправлению');
    const action=expJournal()?'<button class="btn gold exp-go" data-act="expretry">Проверить операцию</button>':active?'<button class="btn red exp-cancel" data-act="expcancel" data-i="'+expViewSlot+'" title="'+T('Отменить экспедицию и вернуть героев без награды','Cancel expedition and return heroes without rewards')+'">'+T('Отменить','Cancel')+'</button><button class="btn green exp-go" data-act="expclaim" data-i="'+expViewSlot+'" '+(ready?'':'disabled')+'>Забрать награду</button>':'<button class="btn green exp-go" data-act="expstart" '+(err?'disabled':'')+'>Отправить отряд</button>';
    ui.innerHTML='<div class="exp-backdrop"></div>'+topbar(T('Экспедиции','Expeditions'),'hub')+'<div class="exp-page exp-map-layout"><div class="exp-map" aria-label="Карта экспедиций">'+routes+'</div><main class="exp-panel exp-detail"><header class="exp-land" title="'+esc(r.desc)+'"><span class="exp-land-photo" style="background-image:url(assets/bg/'+r.art+')"></span><div class="exp-land-title"><h2 class="out">'+expName(r)+'</h2><p>'+r.hours+' ч. · ур. '+r.level+'+ · '+r.min+'–3 героя</p></div><div class="exp-land-reward">'+expIcon(r)+'<b>'+expReward(r)+'</b></div></header><div class="exp-slots" aria-label="Места экспедиций">'+slotHtml+'</div><div class="exp-pick-row"><div class="exp-party"><h3>Отряд '+selector.length+'/3</h3><div class="exp-positions">'+chosen+'</div></div><div class="exp-chance" title="Уровень и число героев повышают шанс"><b>Доп. награда</b><strong>'+chance+'%</strong></div><span class="exp-no-energy">Без расхода<br>энергии</span></div><div class="exp-footer"><span id="exp-info">'+info+'</span><div>'+action+'</div></div><div class="exp-roster" aria-label="Герои" title="Основной отряд и занятые герои недоступны">'+heroCards+'</div></main></div>';
    syncGuideStage();
  }
  function expSelectRoute(id){if(!EX.get(id))return;expRoute=id;expSelected=[];expViewSlot=EX.slots(save).findIndex(x=>x?.route===id);showExpedition();}
  function expPickHero(k){if(expViewSlot>=0||!EX.available(save,k)||save.heroes[k].lvl<EX.get(expRoute).level)return;const i=expSelected.indexOf(k);if(i>=0)expSelected.splice(i,1);else if(expSelected.length<3)expSelected.push(k);else{toast('Можно выбрать не более 3 героев');return;}showExpedition();}
  function expStart(){return expCommit({action:'dispatch',route:expRoute,heroes:expSelected.slice()});}
  function expClaim(i){const x=EX.slots(save)[i];if(x)return expCommit({action:'claim',slot:i,expeditionId:x.id});}
  function expCancelAsk(i){
    const x=EX.slots(save)[i];if(!x||expeditionPending||expJournal())return;
    const r=EX.get(x.route);
    openModal('<div class="panel win" style="width:440px"><h2 class="out">'+T('Отменить экспедицию?','Cancel expedition?')+'</h2><div class="paper" style="text-align:center"><p><b>'+esc(expName(r))+'</b></p><p>'+T('Герои сразу вернутся и смогут участвовать в боях. Награда за эту экспедицию не будет получена.','Heroes return immediately and can fight again. You will forfeit this expedition’s reward.')+'</p></div><div class="foot"><button class="btn red" data-act="expcancelconfirm" data-i="'+i+'" data-id="'+esc(x.id)+'">'+T('Вернуть героев','Return heroes')+'</button><button class="btn" data-act="close">'+T('Оставить экспедицию','Keep expedition')+'</button></div></div>');
  }
  function expCancelConfirm(i,id){
    const x=EX.slots(save)[i];if(!modal.classList.contains('on')||!x||x.id!==id||expeditionPending||expJournal())return;
    closeModal();return expCommit({action:'cancel',slot:i,expeditionId:id});
  }
  setInterval(()=>{if(!save||!ui)return;if(!ui.querySelector('.exp-page')){const b=ui.querySelector('.exp-menu-btn');if(b){const ready=EX.slots(save).filter(x=>x&&x.end<=expNow()).length,d=b.querySelector('.dot');if(ready){if(d)d.textContent=String(ready);else b.insertAdjacentHTML('beforeend','<span class="dot">'+ready+'</span>');}else if(d)d.remove();}return;}const a=EX.slots(save),now=expNow();let refresh=false;ui.querySelectorAll('[data-exptime]').forEach(el=>{const x=a[Number(el.dataset.exptime)];if(!x)return;const ready=x.end<=now;if(ready&&!el.closest('.exp-slot').classList.contains('ready'))refresh=true;el.textContent=ready?'Награда готова':expTime(x.end-now);const bar=el.closest('.exp-slot').querySelector('.exp-slot-progress i');if(bar)bar.style.width=Math.round(Math.max(0,Math.min(1,(now-x.start)/Math.max(1,x.end-x.start)))*100)+'%';});if(refresh&&!modal.classList.contains('on'))showExpedition();else if(expViewSlot>=0&&a[expViewSlot]&&now<a[expViewSlot].end){const el=$('#exp-info');if(el)el.textContent='Отряд в пути. Вернётся через '+expTime(a[expViewSlot].end-now);}},1000);

  function skipVkPlayTutorial() {
    if (window.__IS_VK || window.__pkbExpected) return false;
    if (window.VKP && window.VKP.active) return true;
    return [location.hostname, document.referrer, ...Array.from(location.ancestorOrigins || [])].some(v => {
      try { const h = new URL(v.includes('://') ? v : 'https://' + v).hostname; return h === 'vkplay.ru' || h.endsWith('.vkplay.ru') || h === 'vkplay.com' || h.endsWith('.vkplay.com'); } catch(e) { return false; }
    });
  }
  window.__skipVkPlayTutorial = skipVkPlayTutorial;
  let bestiaryTab='all';
  function bestiaryMenuButton(){
    const enabled=pcVisible(),name=enabled?T('Энциклопедия','Encyclopedia'):T('Бестиарий','Bestiary');
    const n=enabled?PC.state(save).unread.length:0,label=name+(n?' · '+T('Новые карточки: ','New cards: ')+n:'');
    return '<button class="btn copper hb bestiary-menu-btn" data-act="bestiary" aria-label="'+esc(label)+'" title="'+esc(label)+'"><img class="mb-ic" src="assets/ui/bestiary_book.webp" alt="">'+(n?'<span class="dot pc-book-dot" aria-hidden="true">'+n+'</span>':'')+'</button>';
  }
  function bestiaryTrack(bv){
    const BB=window.MBBestiary;
    if(!BB||!bv||bv.ctx.type==='abyss'||!BB.recordDefeated(save,bv.b,bv.ctx))return;
    // A defeat entry grants no items or currency, and repeated scans are idempotent.
    try{persistTraining();}catch(e){persist();}
  }
  // The encyclopedia reads the existing card save; it never grants or equips cards.
  function pcBookContent(){
    const q=PC.state(save),owned=new Set(q.owned),entries=PC.CATALOG.filter(c=>owned.has(c.id));
    const cards=entries.map(c=>'<button type="button" class="pc-book-card" data-act="pcbookcard" data-id="'+esc(c.id)+'" aria-label="'+esc(heroLoc(c.hero,'name')+' · '+pcTitle(c))+'"><img loading="lazy" decoding="async" src="'+esc(c.art)+'" alt=""><b>'+esc(heroLoc(c.hero,'name'))+'</b><small>'+esc(pcTitle(c))+'</small></button>').join('');
    const header='<header class="bestiary-header"><div><h2>'+T('Карточки силы','Power cards')+'</h2><p>'+T('Ваша коллекция полученных карточек','Your collected power cards')+'</p></div></header>';
    const empty='<div class="bestiary-empty"><b>'+T('Карточек пока нет','No cards yet')+'</b></div>';
    return header+'<div class="bestiary-scroll pc-book-scroll" tabindex="0" aria-label="'+T('Полученные карточки силы','Collected power cards')+'">'+(cards?'<div class="pc-book-grid">'+cards+'</div>':empty)+'</div>';
  }
  function showPCBookCard(id){
    if(!pcVisible()||bestiaryTab!=='cards'||!PC.state(save).owned.includes(id))return;
    const c=PC.BY_ID[id];if(!c)return;
    openModal('<div class="panel win pc-book-detail"><button class="x" data-act="close" aria-label="'+T('Закрыть','Close')+'">✕</button><h2 class="out">'+esc(heroLoc(c.hero,'name'))+'</h2><img class="pc-book-detail-art" src="'+esc(c.art)+'" alt="'+esc(pcTitle(c))+'"><b>'+esc(pcTitle(c))+'</b><p>'+esc(pcDescription(c))+'</p><div class="foot"><button class="btn green" data-act="close">'+T('Готово','Done')+'</button></div></div>');
  }
  async function showBestiary(tab='all'){
    if(!save.bosses?.[1]){toast('Бестиарий откроется после прохождения первой главы');return;}
    if(guideStage()<1||!window.MBBestiary)return;
    const BB=window.MBBestiary,withPC=pcVisible();
    bestiaryTab=withPC&&tab==='cards'?'cards':'all';
    closeModal();scene={mode:'menu',bg:'fon_menu'};BV=null;MUSIC.sync('menu');clock.speed=1;
    // Mark new cards as viewed only on the power-card page, never when
    // opening the creature list or revealing the boss reward. Save atomically.
    if(bestiaryTab==='cards'&&PC.state(save).unread.length)await pcStore({kind:'seen'});
    const unread=withPC?PC.state(save).unread.length:0;
    const tabs=withPC?'<nav class="bestiary-tabs" aria-label="'+T('Разделы энциклопедии','Encyclopedia sections')+'"><button class="btn small '+(bestiaryTab==='all'?'gold':'')+'" data-act="bestiarytab" data-k="all" aria-pressed="'+(bestiaryTab==='all')+'">'+T('Бестиарий','Bestiary')+'</button><button class="btn small '+(bestiaryTab==='cards'?'gold':'')+'" data-act="bestiarytab" data-k="cards" aria-pressed="'+(bestiaryTab==='cards')+'">'+T('Карточки силы','Power cards')+(unread?'<span class="pc-tab-dot" aria-label="'+T('Новые карточки: ','New cards: ')+unread+'">'+unread+'</span>':'')+'</button></nav>':'';
    let content;
    if(bestiaryTab==='cards')content=pcBookContent();
    else{
      if(BB.migrate(save)){try{persistTraining();}catch(e){persist();}}
      const entries=BB.filter(save,'all');
      const cards=entries.map(e=>'<article class="bestiary-card '+(e.abyss?'from-abyss':'')+(e.boss?' is-boss':'')+'"><div class="bestiary-creature"><img loading="lazy" src="assets/sprites/'+esc(e.art)+'_idle.webp" alt="'+esc(e.name)+'"></div><div class="bestiary-card-copy"><div class="bestiary-region">'+esc(e.region)+(e.boss?' · Босс':'')+'</div><h3>'+esc(e.name)+'</h3><p>'+esc(e.lore)+'</p></div></article>').join('');
      content='<header class="bestiary-header"><div><h2>Летопись Астории</h2><p>'+esc(BB.WORLD)+'</p></div></header><div class="bestiary-scroll" tabindex="0" aria-label="Побеждённые существа">'+(cards?'<div class="bestiary-grid">'+cards+'</div>':'<div class="bestiary-empty"><b>Пока нет записей</b><p>Победите существо в бою, чтобы его карточка появилась в летописи.</p></div>')+'</div>';
    }
    ui.innerHTML=topbar(pcVisible()?T('Энциклопедия','Encyclopedia'):T('Бестиарий','Bestiary'),'hub')+'<section class="bestiary-page">'+tabs+content+'</section>';
    applyUILang();
    const list=ui.querySelector('.bestiary-scroll');if(!list)return;
    let y=null;
    list.addEventListener('touchstart',e=>{if(e.touches.length===1){y=e.touches[0].clientY;e.stopPropagation();}},{passive:true});
    list.addEventListener('touchmove',e=>{if(e.touches.length!==1||y===null){y=null;return;}const ny=e.touches[0].clientY,scale=list.getBoundingClientRect().height/list.clientHeight||1;list.scrollTop+=(y-ny)/scale;y=ny;e.preventDefault();e.stopPropagation();},{passive:false});
    for(const type of ['touchend','touchcancel'])list.addEventListener(type,()=>{y=null;});
    if(bestiaryTab==='cards'){
      // The stage dispatches touch/pen actions on pointerup. A swipe must not
      // accidentally open a card underneath the touch point.
      let down=null,suppress=false;
      list.addEventListener('pointerdown',e=>{down={id:e.pointerId,x:e.clientX,y:e.clientY};suppress=false;});
      list.addEventListener('pointermove',e=>{if(down?.id===e.pointerId&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)suppress=true;});
      list.addEventListener('pointerup',e=>{if(down?.id===e.pointerId&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)suppress=true;down=null;if(suppress){e.preventDefault();e.stopImmediatePropagation();}});
      list.addEventListener('pointercancel',()=>{down=null;suppress=true;});
      list.addEventListener('click',e=>{if(suppress){suppress=false;e.preventDefault();e.stopImmediatePropagation();}},true);
    }
  }
  const AB=window.MBAbyss;
  let abyssBusy=false,abyssStarting=false,abyssRefresh=null,abyssAlarm;
  const gate=window.MBAbyssLaunch.createGate({apiUrl:MB.net.config.apiUrl,fetchImpl:async(url,opts)=>{
    const status=await MB.net.api('GET','/abyss/availability',undefined,{timeoutMs:10000,retries:0});
    if(status?.opensAt===AB.LAUNCH_AT)AB.sync(status.serverTime);
    return {ok:true,json:async()=>status};
  }});
  function refreshPortal(){
    if(abyssRefresh)return abyssRefresh;
    abyssRefresh=gate.refresh().then(ok=>{
      const portal=ui?.querySelector('.abyss-portal');
      if(portal)portal.outerHTML=abyssPortal();
      clearTimeout(abyssAlarm);
      const left=AB.LAUNCH_AT-AB.nowUtc();
      if(portal)abyssAlarm=setTimeout(refreshPortal,left>0?Math.min(60000,left+50):ok?60000:15000);
      return ok;
    }).finally(()=>{abyssRefresh=null;});
    return abyssRefresh;
  }
  async function abyssRequest(type,args={}){
    if(abyssBusy)return null;
    const pid=save.playerId;
    let locked=false;
    abyssBusy=true;
    try{
      const payload=['state','rank'].includes(type)?{query:type}:{command:{type,op:bossUuid(),revision:save._abyssRev||0,...args}};
      locked=await MB.net.cloud.lockBoss(!BV&&type!=='rank');
      if(!locked||save.playerId!==pid)throw Error('sync');
      let r;
      try{r=await bossRequest('/abyss/action',payload);}
      catch(e){
        if(e.status&&e.status<500||save.playerId!==pid)throw e;
        r=await bossRequest('/abyss/action',payload);
      }
      AB.sync(r.serverTime);
      if(type!=='rank'){const had=save._abyssTitle;acceptBossResponse(r);if(!had&&save._abyssTitle)syncFrames();}
      if(r.duplicate&&BV){
        // A lost response cannot be animated twice. Resume at the confirmed turn.
        if(AB.recoverable(save)&&['action','step'].includes(type))return {...r,events:[],reloaded:true};
        if(!AB.recoverable(save)&&type!=='finish')throw Error('restored');
      }
      return r;
    }catch(e){
      if(locked&&save.playerId===pid&&type!=='rank'){
        try{const r=await bossRequest('/abyss/action',{query:'state'});AB.sync(r.serverTime);acceptBossResponse(r);}catch{}
      }
      toast(({launch_locked:abyssLaunchMessage(),chapter_locked:'Сначала завершите первую главу',not_enough_gems:'Недостаточно изумрудов',paid_limit:'Повторные попытки закончились',season_locked:'До следующего сезона новые забеги закрыты',stale:'Прогресс изменился. Проверьте сохранение.',restored:'Состояние забега восстановлено.'})[e.message]||'Проверьте связь с сервером и повторите попытку.');
      return null;
    }finally{if(locked)MB.net.cloud.unlockBoss();abyssBusy=false;}
  }
  async function abyssLoop(bv){
    await sleep(500);
    while(BV===bv&&!bv.skipping){
      const r=AB.restore(save),runId=r.ctx.runId;
      bv.b=r.b;bv.ctx=r.ctx;
      for(const u of r.b.units)if(bv.units[u.id])bv.units[u.id].u=u;
      if(r.phase==='between'){
        if(!await abyssAdvance(bv,r)&&BV===bv&&!bv.skipping)abyssPause(bv);
        continue;
      }
      let reply;
      if(!r.turn)reply=await abyssRequest('step',{runId});
      else{
        const u=MB.unit(r.b,r.turn);bv.current=u.id;renderQueue(u);
        const choice=bv.auto?MB.autoChoose(r.b,u):await playerChoice(bv,u);
        if(!choice||BV!==bv||bv.skipping)return;
        reply=await abyssRequest('action',{runId,actor:u.id,skill:choice.si,target:choice.target??null});
      }
      if(BV!==bv||bv.skipping)return;
      if(!reply)return abyssPause(bv);
      if(reply.reloaded){bv.skipping=true;return startBattle(AB.restore(save).ctx);}
      if(reply.summary){bv.abyssLoot=reply.summary;bv.abyssCleared=reply.summary.cleared;}
      if(reply.result)bv.b.result=reply.result;
      for(const e of reply.events){
        if(BV!==bv||bv.skipping)return;
        bv.current=e.actor||e.cast?.id||null;
        if(e.cast)await playCast(bv,e.cast);
        else if(e.pet)await playPetEvent(bv,e.events[0]);
        else if(e.infection)await playAbyssInfection(bv,e.events);
        else await playTurnEvents(bv,e.events||[]);
      }
      if(reply.result&&BV===bv&&!bv.skipping)return abyssFinish(bv);
    }
  }
  const abyssReward=(r)=>'<span class="abyss-loot"><img src="assets/'+r.icon+'" alt=""><b>'+esc(r.name)+'</b></span>';
  const abyssIcon=(v)=>v.icon==='pet'?'<img src="assets/pets/energy.webp" alt="">':ic(v.icon);
  let frameState=null,frameBusy=false,frameRead=0;
  const frameLabel=k=>k==='lich'?T('Гроза Лича','Lich Slayer'):k==='abyss'?AB.TITLE:T('Обычная','Default');
  const currentFrames=()=>frameState&&frameState.id===save.playerId?frameState:{active:save._abyssTitle?'abyss':'normal',abyss:!!save._abyssTitle};
  const frameOf=p=>p?.activeFrame==='lich'?'lich':p?.activeFrame==='normal'?false:p?.activeFrame==='abyss'||p?.abyssTitle===true?'abyss':false;
  const abyssOwnTitle=()=>frameOf({activeFrame:currentFrames().active});
  const abyssTitleIcon=k=>'<img class="abyss-title-icon" src="assets/ui/'+(k==='lich'?'lich':'abyss')+'_title_icon.webp" alt="'+frameLabel(k)+'" title="'+frameLabel(k)+'">';
  const abyssTitleName=(name,k)=>k?'<span class="abyss-title-name"><span>'+esc(name)+'</span>'+abyssTitleIcon(k)+'</span>':esc(name);
  function framePicker(av){
    const f=currentFrames();
    if(!f.lich&&!f.abyss)return '';
    return '<h3 class="out">'+T('Оформление профиля','Profile frames')+'</h3><div class="paper frame-picker">'+['normal','lich','abyss'].map(k=>{
      const active=f.active===k,locked=k!=='normal'&&!f[k];
      return '<button type="button" class="frame-option '+(locked?'locked':active?'chosen':'')+'" data-act="chooseframe" data-k="'+k+'" '+(active?'disabled':'')+'>'+
        abyssPortrait(av,k==='normal'?false:k,'',78,undefined,'sel')+'<strong>'+frameLabel(k)+'</strong><span class="frame-choice">'+
        (active?T('✓ Активна','✓ Active'):locked?T('🔒 Как получить','🔒 Unlock'):T('Выбрать','Select'))+'</span></button>';
    }).join('')+'</div>';
  }
  async function syncFrames(params={}){
    if(!netOn()||!save.playerId||frameBusy)return;
    const write=!!(params.select||params.seen),seq=++frameRead,id=save.playerId;
    if(write)frameBusy=true;
    try{
      const data=await bossRequest('/players/frames',params);
      if(seq!==frameRead||save.playerId!==id||!data?.ok)return;
      const changed=JSON.stringify(frameState)!==JSON.stringify({...data,id});
      frameState={...data,id};
      if(changed){
        refreshHubAvatar();
        if(modal.querySelector('.pinfo'))showProfile();
      }
      showFrameAward();
    }catch{if(params.select)toast(T('Не удалось сохранить рамку','Could not save frame'));}
    finally{if(write)frameBusy=false;}
  }
  function showFrameAward(){
    if(!currentFrames().notify||scene.mode!=='hub'||modal.classList.contains('on')||document.querySelector('.ny-announcement')||!save.name||!save.seenIntro)return;
    openModal('<div class="panel win frame-award" style="width:430px;text-align:center"><h2 class="out">'+T('Новое достижение!','Achievement unlocked!')+'</h2><div class="paper">'+
      abyssPortrait(MB.avatarHero(save),'lich','',136)+'<h2>'+frameLabel('lich')+'</h2><p>'+T('Ваш клан победил Лича, а вы нанесли больше всех урона за неделю! Рамка и значок теперь ваши навсегда.','Your clan defeated the Lich and you dealt the most damage this week! The frame and badge are yours to keep.')+'</p></div><button class="btn gold" data-act="frameok">'+T('Великолепно!','Great!')+'</button></div>');
  }
  function chooseFrame(d){
    if(d.k!=='normal'&&!currentFrames()[d.k]){
      toast(d.k==='lich'?T('Победите Лича с кланом и займите первое место по урону за неделю.','Defeat the Lich as the weekly damage leader.'):T('Пройдите все 100 глубин Бездны за один забег.','Clear all 100 depths in one run.'));
      return;
    }
    syncFrames({select:d.k});
  }
  function abyssPortrait(k,hasTitle,extra='',size=64,skin,normalCls=''){
    if(!hasTitle)return pt(k,normalCls,extra,size,skin);
    return '<span class="abyss-title-portrait '+(hasTitle==='lich'?'lich-portrait':'')+'" style="width:'+size+'px;height:'+size+'px" title="'+frameLabel(hasTitle)+'">'+pt(k,'abyss-title-inner','',Math.round(size*.74),skin)+'<img class="abyss-title-frame" src="assets/ui/'+(hasTitle==='lich'?'lich':'abyss')+'_title_frame.webp" alt="">'+(extra?'<span class="abyss-title-level">'+extra+'</span>':'')+'</span>';
  }
  // The hub always uses the same portrait box, crop and level badge, regardless of title.
  function hubAvatarPortrait(k,hasTitle,extra='',size=62,skin){
    if(!hasTitle)return pt(k,'',extra,size,skin);
    return pt(k,'hub-abyss-avatar','<img class="hub-abyss-frame" src="assets/ui/'+(hasTitle==='lich'?'lich':'abyss')+'_title_frame.webp" alt="" title="'+frameLabel(hasTitle)+'">'+extra,size,skin);
  }
  const abyssLaunchMessage=()=>T('Бездна откроется 1 января 2027 года в 00:00 МСК','The Abyss opens January 1, 2027 at 00:00 Moscow time');
  function abyssLaunchGuard(){
    if(!AB.launchLocked())return true;
    toast(abyssLaunchMessage());return false;
  }
  function abyssPortal(){
    if(!save.bosses?.[1])return '';
    const locked=!gate.available(),label=locked?(AB.launchLocked()?abyssLaunchMessage():'Бездна временно недоступна'):T('Войти в Бездну','Enter the Abyss');
    return '<button class="abyss-portal'+(locked?' launch-locked':'')+'" data-act="abyss" aria-label="'+esc(label)+'" title="'+esc(label)+'"><img class="abyss-portal-art" src="assets/ui/abyss_menu_portal.webp" alt=""><span class="abyss-portal-light"></span>'+(locked?'<span class="abyss-launch-lock" aria-hidden="true">'+ic('lock')+'</span>':'')+'</button>';
  }
  function abyssTime(ms){
    const t=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(t/86400),h=Math.floor(t/3600)%24,m=Math.floor(t/60)%60;
    return d+'д '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  }
  function celestiaPanel(){
    const owned=save.unlocked.includes('celestia');
    return '<div class="celestia-altar '+(owned?'rescued':'fallen')+'"><button class="celestia-portrait" data-act="celestiabio" aria-label="История Селестии"><img src="assets/sprites/celestia_'+(owned?'idle':'defeat')+'.webp" alt="Селестия"></button><b class="celestia-name">Селестия</b>'+(owned?'<span class="celestia-owned">Спасена · герой доступен</span>':'<button class="btn green celestia-rescue" data-act="celestiarescue">Спасти '+MB.CELESTIA_PRICE+' '+ic('gem')+'</button>')+'</div>';
  }
  function celestiaConfirm(){
    if(!abyssLaunchGuard())return;
    if(save.unlocked.includes('celestia'))return showBio('celestia');
    const price=String(MB.CELESTIA_PRICE).replace(/\B(?=(\d{3})+(?!\d))/g,' '),canRescue=Number.isSafeInteger(save.gems)&&save.gems>=MB.CELESTIA_PRICE;
    openModal('<div class="panel win abyss-modal celestia-confirm" role="dialog" aria-modal="true" aria-label="Спасти Селестию?"><button class="x" data-act="close" aria-label="Закрыть">✕</button><h2>Спасти Селестию?</h2><div class="celestia-confirm-art"><img src="assets/sprites/celestia_defeat.webp" alt="Селестия"></div><div class="paper celestia-confirm-paper"><p class="celestia-confirm-copy">Крылатая незнакомка присоединится к вашим героям навсегда.</p><div class="celestia-confirm-footer"><div class="celestia-confirm-price"><span>Стоимость</span><strong><span class="celestia-confirm-gem" aria-hidden="true">'+ic('gem')+'</span>'+price+'</strong></div><button class="btn green celestia-confirm-action" data-act="celestiarescueok" '+(canRescue?'':'disabled')+'>Спасти</button></div>'+(canRescue?'':'<p class="celestia-confirm-error">Недостаточно изумрудов</p>')+'</div></div>');
  }
  async function celestiaRescue(){
    if(!abyssLaunchGuard())return;
    if(save.unlocked.includes('celestia')){closeModal();return showAbyss();}
    if(save.gems<MB.CELESTIA_PRICE){toast('Недостаточно изумрудов');return;}
    if(await abyssRequest('rescue')){closeModal();showAbyss();toast('Селестия спасена! Новый герой доступен.');}
  }
  // First entry is separate from internal Abyss refreshes and run returns.
  let abyssComicSession=null;
  async function enterAbyss(){
    if(abyssBusy)return;
    if(!await refreshPortal()){toast(AB.launchLocked()?abyssLaunchMessage():'Бездна временно недоступна');return;}
    if(!ui.querySelector('.abyss-portal')||!await abyssRequest('state'))return;
    if(!abyssLaunchGuard())return;
    if(!save.bosses?.[1]){toast(T('Бездна откроется после прохождения первой главы','The Abyss unlocks after clearing chapter 1'));return;}
    if(window.MBAbyssComic.shouldShow(save))return abyssComicOpen(true);
    showAbyss(true);
  }
  function abyssComicOpen(first=false){
    if(!abyssLaunchGuard())return;
    if(!save.bosses?.[1])return;
    if(abyssComicSession&&modal.querySelector('.abyss-comic'))return;
    abyssComicSession={first:!!first,index:0};
    // Preload the remaining frames locally so "Next" never needs the network.
    for(const page of window.MBAbyssComic.pages){const art=new Image();art.src=page.image;}
    abyssComicRender();
  }
  function abyssComicRender(){
    if(!abyssComicSession)return;
    const comic=window.MBAbyssComic,i=abyssComicSession.index,p=comic.pages[i],last=i===comic.pages.length-1;
    const name=T(...p.name),caption=T(...p.text),quote=T(...p.quote);
    const html='<article class="abyss-comic" role="dialog" aria-modal="true" aria-label="'+esc(T('История Бездны','The story of the Abyss'))+'">'+
      '<header class="abyss-comic-header"><h2>'+esc(T('Бездна: Падшая звезда','The Abyss: Fallen Star'))+'</h2><button class="abyss-comic-skip" data-act="abysscomicfinish">'+esc(abyssComicSession.first?T('Пропустить','Skip'):T('Закрыть','Close'))+'</button></header>'+
       '<div class="abyss-comic-body"><figure class="abyss-comic-art'+(p.impact?' impact':'')+'"><canvas width="1000" height="663" role="img" aria-label="'+esc(name+' — '+caption+' '+quote)+'"></canvas></figure></div>'+
      '<footer class="abyss-comic-footer"><button class="btn small" data-act="abysscomicprev" '+(i===0?'disabled':'')+'>'+esc(T('← Назад','← Back'))+'</button><div class="abyss-comic-progress" aria-label="'+esc(T('Кадр','Panel'))+' '+(i+1)+'">'+comic.pages.map((_,j)=>'<span class="'+(j===i?'current':j<i?'read':'')+'"></span>').join('')+'</div><button class="btn small green" data-act="'+(last?'abysscomicfinish':'abysscomicnext')+'">'+esc(last?T('В Бездну','Enter the Abyss'):T('Далее →','Next →'))+'</button></footer></article>';
    if(modal.classList.contains('on'))modal.innerHTML=html;else openModal(html);
    const cv=modal.querySelector('.abyss-comic-art canvas');
    if(cv&&cv.getContext){
      const art=new Image();art.src=p.image;
      const draw=()=>{if(abyssComicSession&&abyssComicSession.index===i&&cv.isConnected)window.AstoriaComicLayout.draw(cv.getContext('2d'),art,{text:[caption],quote:[quote]},i);};
      Promise.all([art.decode(),document.fonts.load('700 24px "Astoria Comic"')]).then(draw).catch(()=>{if(art.complete&&art.naturalWidth)draw();});
    }
    if(p.impact)SFX.play('abyss_impact',.85);
  }
  function abyssComicMove(delta){
    if(sessionBlocked()||!abyssComicSession)return;
    const comic=window.MBAbyssComic,i=comic.move(abyssComicSession.index,delta);
    if(i===abyssComicSession.index)return;
    abyssComicSession.index=i;abyssComicRender();
  }
  function abyssComicFinish(){
    if(sessionBlocked()||!abyssComicSession)return;
    const first=abyssComicSession.first;abyssComicSession=null;
    if(first&&window.MBAbyssComic.shouldShow(save)){
      window.MBAbyssComic.markSeen(save);save._ts=Date.now();
      try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){/* persistence also retries below */}
      persist();
    }
    closeModal();showAbyss(true);
  }
  if(typeof window!=='undefined')window.addEventListener?.('keydown',e=>{
    if(!abyssComicSession||!modal.querySelector('.abyss-comic'))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();abyssComicMove(e.key==='ArrowRight'?1:-1);}
    if(e.key==='Escape'){e.preventDefault();abyssComicFinish();}
  });

  function showAbyss(reset=false){
    if(!abyssLaunchGuard())return;
    if(!save.bosses?.[1]){toast('Бездна откроется после прохождения первой главы');return;}
    const remembered=ui.querySelector('.abyss-rail-scroll')?.scrollTop;
    closeModal();scene={mode:'menu',bg:'fon_abyss'};BV=null;clock.speed=1;MUSIC.sync('menu');
    const st=AB.state(save),progress=AB.runDepth(st),d=Math.min(100,progress+1);
    persist();
    const resume=AB.recoverable(save),locked=AB.startLocked(),ks=resume?st.run.fighters:AB.team(save),es=AB.enemies(d),canFight=resume||!locked&&AB.attempts(save)>0&&ks.length>0;
    const nodes=Array.from({length:100},(_,i)=>{
      const f=i+1,done=f<=progress,next=f===d,boss=f%10===0,bl=f%5===0&&!boss;
      const cls=done?'passed':next?'next':'locked',label='Глубина '+f+(boss?' · Босс':bl?' · Благословение':'')+(done?' · Пройдено':next?' · Следующая':' · Закрыто');
      return '<div class="abyss-depth-node '+cls+(boss?' boss':'')+(bl?' blessing':'')+'" data-depth="'+f+'" title="'+esc(label)+'" aria-label="'+esc(label)+'" '+(next?'aria-current="step"':'')+'><div class="abyss-node-orb">'+(boss?'<img src="assets/sprites/'+AB.enemies(f)[0].type+'_idle.webp" alt="">':bl?'<span class="abyss-rune">✦</span>':done?'<span class="abyss-rune">✓</span>':ic('s_atk'))+'</div><b>'+f+'</b>'+(next?'<small>Следующая</small>':boss?'<small>Босс</small>':bl?'<small>Дар</small>':'')+'</div>';
    }).join('');
    const heroes=save.unlocked.map(k=>{
      const i=ks.indexOf(k),busy=!AB.available(save,k);
      return '<button class="abyss-hero '+(i>=0?'selected ':'')+(busy?'unavailable':'')+'" data-act="abysspick" data-k="'+k+'" '+(busy||resume?'disabled':'')+' title="'+esc(heroLoc(k,'name')+(busy?' · В экспедиции':''))+'">'+pt(k,'','<b>'+save.heroes[k].lvl+'</b>',48)+(i>=0?'<i>'+(i+1)+'</i>':'')+'<span class="abyss-hero-name">'+esc(heroLoc(k,'name'))+'</span></button>';
    }).join('');
    const party=Array.from({length:3},(_,i)=>ks[i]?'<div class="abyss-party-slot filled">'+pt(ks[i],'','<b>'+save.heroes[ks[i]].lvl+'</b>',58)+'<span>'+esc(heroLoc(ks[i],'name'))+'</span></div>':'<div class="abyss-party-slot"><span class="abyss-party-empty">+</span><span>Свободно</span></div>').join('');
    const enemyHtml=es.map((e,i)=>{const def=MB.BOSSES[e.type]||MB.ENEMIES[e.type];return '<button class="abyss-foe '+(e.boss?'boss':'')+'" data-act="abyssenemy" data-i="'+i+'" title="'+esc(def.mechText)+'"><img src="assets/sprites/'+def.art+'_idle.webp" alt=""><span><b>'+esc(def.name)+'</b><small>Ур. '+e.lvl+(e.boss?' · Босс':e.elite?' · Элита':'')+'</small><small class="abyss-foe-skill">'+esc(def.mechText.split(':')[0])+'</small></span><i>›</i></button>';}).join('');
    const nextBoss=d,reward=AB.REWARDS[d],attempt=AB.attempts(save),paidLeft=AB.paidLeft(save);
    const paidButton=!resume&&!locked&&!attempt?'<div class="abyss-paid-info">Повторных забегов: '+paidLeft+'/'+AB.PAID_LIMIT+' · с глубины 1</div><button class="btn gold abyss-paid-go" data-act="abyssbuy" '+(paidLeft&&ks.length&&save.gems>=AB.PAID_PRICE?'':'disabled')+'>Повторить за '+AB.PAID_PRICE+' '+ic('gem')+'</button>':'';
    ui.innerHTML=topbar('Бездна','hub')+'<section class="abyss-page" data-season="'+st.season+'" data-locked="'+Number(locked)+'" data-day="'+AB.dayKey()+'"><div class="abyss-top"><button type="button" class="abyss-season-open" data-act="abyssrewards" aria-label="Сезонный спуск: открыть список наград"><span class="abyss-season-label"><strong>Сезонный спуск</strong><small>Награды сезона <span aria-hidden="true">›</span> · 100 глубин'+'</small></span><span class="abyss-meter"><span class="abyss-meter-head"><b>Покорено '+st.depth+' / 100</b><span id="abyss-time">До сброса Бездны '+abyssTime(AB.end()-AB.nowUtc())+'</span></span><span class="abyss-meter-track"><i style="width:'+st.depth+'%"></i></span></span></button><button class="btn small abyss-comic-replay" data-act="abysscomic">'+T('История Бездны','Abyss story')+'</button><button class="btn small" data-act="abyssrank">Рейтинг</button>'+'</div><div class="abyss-descent"><article class="abyss-prep abyss-ally-panel"><div class="abyss-prep-head"><div><h3>Ваш отряд '+ks.length+'/3</h3><span>Сила: <b>'+fmtN(MB.teamPower(save,ks))+'</b></span></div></div><div class="abyss-party">'+party+'</div><div class="abyss-sub"><b>Герои</b><span>'+(resume?'Состав зафиксирован':'Выберите до 3')+'</span></div><div class="abyss-heroes">'+heroes+'</div>'+petPrep()+'</article><div class="abyss-world"><div class="abyss-zone-name">'+esc(AB.ZONES[AB.zone(d)])+'</div>'+celestiaPanel()+'</div><article class="abyss-prep abyss-foe-panel'+(paidButton?' has-paid-repeat':'')+'">'+'<div class="abyss-prep-head"><div><span>'+(resume?'Текущий забег':'Начало нового забега')+'</span><h3>Глубина '+d+'</h3></div><span class="abyss-free" id="abyss-attempt">Попыток: '+attempt+'/1</span></div><div class="abyss-power">Рекомендуемая сила: <b>'+fmtN(MB.recPower(es))+'</b></div>'+'<div class="abyss-foes">'+enemyHtml+'</div><div class="abyss-map-reward"><span>Награда за глубину '+nextBoss+'</span>'+(d<=st.depth?'<span>Уже получена в этом месяце</span>':abyssReward(reward))+'</div><div class="abyss-attempt-info" id="abyss-attempt-time">'+(resume?'Забег сохранён. Продолжите без расхода попытки.':locked?'Новые забеги закрыты до начала нового сезона.':attempt?('Бесплатно · с глубины 1'):'Следующая попытка через '+abyssTime(AB.nextAttempt()-AB.nowUtc()))+'</div><button class="btn green abyss-go" data-act="abyssfight" '+(canFight?'':'disabled')+'>'+(resume?'Продолжить забег':locked?'Сезон завершается':attempt?'Начать забег':'Попытка использована')+'</button>'+paidButton+'</article><aside class="abyss-rail"><h3>Врата Бездны</h3><div class="abyss-rail-scroll" tabindex="0" aria-label="Глубины Бездны от 1 до 100"><div class="abyss-rail-list">'+nodes+'</div></div><button class="btn small abyss-rail-home" data-act="abysscurrent">Моя глубина</button></aside></div></section>';
    applyUILang();
    const rail=ui.querySelector('.abyss-rail-scroll');
    if(rail){
      if(!reset&&remembered!=null)rail.scrollTop=remembered;
      else {const here=rail.querySelector('[data-depth="'+d+'"]');if(here)rail.scrollTop=Math.max(0,here.offsetTop-rail.clientHeight*.28);}
      // The stage intentionally disables page touch scrolling. Handle local swipes without zoom/pan.
      let y=null;
      rail.addEventListener('touchstart',e=>{if(e.touches.length===1){y=e.touches[0].clientY;e.stopPropagation();}},{passive:true});
      rail.addEventListener('touchmove',e=>{if(e.touches.length!==1||y===null){y=null;return;}const ny=e.touches[0].clientY,scale=rail.getBoundingClientRect().height/rail.clientHeight||1;rail.scrollTop+=(y-ny)/scale;y=ny;e.preventDefault();e.stopPropagation();},{passive:false});
      for(const type of ['touchend','touchcancel'])rail.addEventListener(type,()=>{y=null;});
    }
    abyssShowPendingChests();
  }
  function abyssEnemy(i){
    const st=AB.state(save),d=AB.runDepth(st);if(d>=100)return;
    const e=AB.enemies(d+1)[i];if(!e)return;
    const def=MB.BOSSES[e.type]||MB.ENEMIES[e.type];
    const b=MB.createBattle(save,AB.team(save),[e]),u=b.units.find(x=>x.side==='enemy');
    openModal('<div class="panel win abyss-modal" style="width:630px"><h2 class="out">'+esc(def.name)+'</h2><div class="paper abyss-enemy-info"><img src="assets/sprites/'+def.art+'_idle.webp" alt=""><div><h3>Уровень '+e.lvl+(e.boss?' · Босс':'')+'</h3><p>Здоровье: '+fmtN(u.maxHp)+' · Атака: '+fmtN(u.atk)+' · Защита: '+fmtN(u.def)+'</p><p>'+esc(def.mechText)+'</p></div></div><div class="foot"><button class="btn" data-act="close">Закрыть</button></div></div>');
  }
  function abyssOffer(){
    const st=AB.state(save);
    const pending=AB.pendingBlessing(st);if(!pending||BV?.ctx.type!=='abyss')return;
    openModal('<div class="panel win abyss-modal"><h2 class="out">Дар Бездны</h2><div class="abyss-modal-copy">Глубина '+pending+' пройдена. Выберите усиление до завершения текущего забега.</div><div class="abyss-offers">'+AB.offers(save).map(v=>'<button class="abyss-offer" data-act="abysschoose" data-k="'+v.id+'"><span>'+abyssIcon(v)+'</span><b>'+esc(v.name)+'</b><small>'+esc(v.desc)+'</small></button>').join('')+'</div><div class="foot"><button class="btn red" data-act="flee">Завершить забег</button></div></div>');
  }
  async function abyssInterlude(bv){
    if(AB.pendingBlessing(AB.state(save))){
      abyssOffer();
      while(BV===bv&&!bv.skipping&&AB.season()===bv.ctx.season&&AB.pendingBlessing(AB.state(save))){
        await sleep(100);
      }
    }
    return BV===bv&&!bv.skipping&&AB.season()===bv.ctx.season;
  }
  function abyssSyncHeroVisuals(bv){
    for(const u of bv.b.units.filter(u=>u.side==='hero')){
      const d=bv.units[u.id];if(!d)continue;
      const gain=u.hp-d.hp;d.hp=u.hp;d.maxHp=u.maxHp;d.shield=u.shield;d.st=[];d.burn=null;
      if(u.alive&&gain>0)floatText(d,'+'+gain,'#8dff8a',24);
    }
  }
  async function abyssAdvance(bv,r){
    const c=bv.ctx;
    if(r.b.result!=='win'||AB.season()!==c.season)return false;
    bv.abyssLoot=r.summary;bv.abyssCleared=r.summary.cleared;
    bv.current=null;bv.pick=null;renderActions(null);const q=$('#queue');if(q)q.innerHTML='';
    SFX.play('victory',.5);
    bv.banner={text:'Глубина '+c.depth+' пройдена',sub:r.reward?.reward?.name||'',t0:clock.t,ms:1500};
    await sleep(1500);
    if(BV!==bv||bv.skipping||AB.season()!==c.season)return false;
    if(!await abyssInterlude(bv))return false;
    if(!await abyssRequest('advance',{runId:c.runId}))return false;
    const {ctx:next,b}=AB.restore(save);bv.ctx=next;bv.b=b;
    for(const u of b.units)if(u.side==='hero')bv.units[u.id].u=u;
    Object.keys(bv.units).forEach(id=>{if(bv.units[id].u.side==='enemy')delete bv.units[id];});
    const ens=b.units.filter(x=>x.side==='enemy'),bossFight=ens.some(x=>x.boss);let mi=0;
    bv.layKey='fon_abyss'+(bossFight?'#boss':'');
    // Keep the heroes' visual objects, HP, cooldowns and position. Only replace enemies.
    for(const u of b.units.filter(u=>u.side==='hero')){
      const d=bv.units[u.id],own=(LAYOUT[bv.layKey]||{})['h'+u.slot];
      if(d){d.x=(own?own[0]:HX[u.slot])*W;d.y=(own?own[1]:HY[u.slot])*H;}
    }
    await preloadSkillIcons(ens);if(BV!==bv||bv.skipping||AB.season()!==c.season)return false;
    ens.forEach(x=>{addVisual(bv,x,bossFight,()=>mi++);bv.units[x.id].summonAt=clock.t;bv.units[x.id].alpha=0;});
    abyssSyncHeroVisuals(bv);
    SFX.play(bossFight?'boss_intro':'battle_start',bossFight?.82:.6);
    renderHud();
    bv.banner={text:(bossFight?'Босс! Глубина ':'Глубина ')+next.depth,color:bossFight?'#ff9d7a':'#dcb5ff',t0:clock.t,ms:1600};
    await sleep(1500);return BV===bv&&!bv.skipping&&AB.season()===c.season;
  }
  function abyssResultLoot(loot){
    const chips=[],n=loot.items?.length||0;
    if(loot.gems>0)chips.push('<span><img src="assets/ui/gem.webp" alt=""> '+loot.gems+' изумрудов</span>');
    if(loot.energy>0)chips.push('<span><img src="assets/pets/energy.webp" alt=""> '+loot.energy+' эл. энергии</span>');
    if(n>0){const last=n%10,word=n%100>=11&&n%100<=14?'сундуков':last===1?'сундук':last>=2&&last<=4?'сундука':'сундуков';chips.push('<span><img src="assets/ui/chest_gold.webp" alt=""> '+n+' '+word+'</span>');}
    return chips.length?'<div class="abyss-run-loot">'+chips.join('')+'</div>':'';
  }
  function abyssChestArt(record){
    return 'assets/'+(AB.REWARDS[record.depth]?.icon||(record.item.r>=4?'ui/chest_gold.webp':record.item.r>=3?'ui/chest_legend.webp':'ui/chest_silver.webp'));
  }
  function abyssShowPendingChests(){
    if(BV||!save.bosses?.[1])return false;
    const ready=AB.pendingChests(save),record=ready[0];if(!record)return false;
    if($('.abyss-chest-opening')||$('.abyss-chest-reveal'))return true;
    const src=abyssChestArt(record),tier=src.includes('chest_gold')?'gold':src.includes('chest_legend')?'legend':src.includes('chest_silver')?'silver':record.item.r>=4?'gold':record.item.r>=3?'legend':'silver';
    const frames='assets/chest-animation/'+tier+'_';
    const particles=Array.from({length:12},(_,i)=>'<i style="--dx:'+Math.round(Math.cos(i*Math.PI/6)*104)+'px;--dy:'+Math.round(Math.sin(i*Math.PI/6)*82-72)+'px;--delay:'+(i%4)*35+'ms;--rot:'+(i*30)+'deg"></i>').join('');
    openModal('<div class="panel win abyss-modal abyss-chest-opening" style="width:550px"><h2 class="out">Сундук Бездны</h2><div class="paper abyss-chest-paper"><p>Награда за глубину '+record.depth+'</p><div class="abyss-chest-stage tier-'+tier+'" data-original="'+src+'"><div class="abyss-chest-rays"></div><div class="abyss-chest-model">'+['closed','half','open'].map(p=>'<img class="abyss-chest-frame frame-'+p+'" src="'+frames+p+'.webp" alt="">').join('')+'</div><div class="abyss-chest-sparks">'+particles+'</div><div class="abyss-chest-flash"></div></div><p>Открытие сундука…</p></div></div>');
    const opening=$('.abyss-chest-opening');
    SFX.play(record.item.r>=3?'chest_open_gold':'chest_open_wood',.82);
    setTimeout(()=>{
      if(!opening||$('.abyss-chest-opening')!==opening||BV||AB.pendingChests(save)[0]?.id!==record.id)return;
      const more=AB.pendingChests(save).length>1;
      openModal('<div class="panel win abyss-modal abyss-chest-reveal" style="width:610px" data-chest-id="'+esc(record.id)+'"><h2 class="out">Сундук открыт!</h2><div class="paper abyss-chest-paper"><p>Награда за глубину '+record.depth+'</p><img class="abyss-chest-open-mini" src="'+frames+'open.webp" alt=""><div class="abyss-chest-item">'+itemCardHtml(record.item,save.team[0],false)+'</div><p class="note">Снаряжение уже начислено в сумку.</p>'+(more?'<p class="note">Осталось сундуков: '+(AB.pendingChests(save).length-1)+'</p>':'')+'</div><div class="foot"><button class="btn green" data-act="abysschestnext" data-id="'+esc(record.id)+'">'+(more?'Следующий сундук':'Готово')+'</button></div></div>');
    },1850);
    return true;
  }
  async function abyssChestNext(id){
    if($('.abyss-chest-reveal')?.dataset.chestId!==id||AB.pendingChests(save)[0]?.id!==id)return;
    if(!await abyssRequest('chest',{id}))return;
    closeModal();abyssShowPendingChests();
  }
  function abyssFinish(bv){
    if(bv.abyssFinished)return;
    bv.abyssFinished=true;
    const c=bv.ctx,expired=AB.season()!==c.season,a=AB.state(save),complete=!expired&&c.startDepth===1&&bv.ctx.depth===AB.MAX&&bv.b.result==='win'&&!a.debug;
    clock.speed=1;SFX.play(complete?'victory':'defeat',.8);
    const loot=bv.abyssLoot||{gems:0,energy:0,items:[]};
    const rewardSummary=abyssResultLoot(loot);

    openModal('<div class="panel win abyss-modal" style="width:650px"><h2 class="out">'+(complete?'Бездна покорена!':expired?'Сезон завершён':bv.abyssSaveError?'Ошибка сохранения':'Забег завершён')+'</h2><div class="paper abyss-result"><h3>Пройдено за забег: '+(bv.abyssCleared||0)+'</h3><p>Покорено в текущем месяце: '+a.depth+'/100</p><p>'+(expired?'Начался новый месяц. Уже полученные награды остаются.':bv.abyssSaveError?'Последняя награда не сохранена. Предыдущий прогресс сохранён.':'Награды за пройденные глубины сохранены.')+'</p>'+rewardSummary+(complete?'<p>Сезонные награды получены. Повторные забеги доступны по лимиту.</p>':AB.attempts(save)?'<p>Новая бесплатная попытка доступна.</p>':'<p>Следующая бесплатная попытка в 00:00 UTC. Повторных забегов: '+AB.paidLeft(save)+'/10.</p>')+(complete&&abyssOwnTitle()?'<p><b>'+AB.TITLE+'</b></p>':'')+'</div><div class="foot"><button class="btn green" data-act="abyssreturn">В Бездну</button><button class="btn" data-act="abysshub">В лагерь</button></div></div>');
  }
  function abyssReturn(){
    // A completed run is already settled. Return to its menu, not the hub portal.
    if(BV?.ctx.type==='abyss'&&BV.abyssFinished)showAbyss(true);
  }
  function abyssPause(bv){
    bv.skipping=true;if(bv.waiting)bv.waiting.cancel();
    toast('Не удалось сохранить ход. Продолжите забег с последнего сохранения.');
    showAbyss(true);
  }
  function abyssBuy(){
    if(!abyssLaunchGuard())return;
    if(!save.bosses?.[1]||abyssStarting||BV||AB.recoverable(save)||AB.startLocked()||AB.attempts(save)||!AB.paidLeft(save))return;
    if(save.gems<AB.PAID_PRICE){toast('Недостаточно изумрудов');return;}
    openModal('<div class="panel win abyss-modal" style="width:550px"><h2 class="out">Повторный забег</h2><div class="paper"><p>Начать с глубины 1 за '+AB.PAID_PRICE+' <span class="abyss-repeat-gem">'+ic('gem')+'</span>?</p><p>Осталось покупок сегодня: '+AB.paidLeft(save)+'/10.</p></div><div class="foot"><button class="btn green" data-act="abyssbuyok">Начать</button><button class="btn" data-act="close">Отмена</button></div></div>');
  }
  async function abyssFight(paid=false){
    if(!abyssLaunchGuard())return;
    if(!save.bosses?.[1]||abyssStarting||BV)return;
    if(!AB.recoverable(save)&&!await abyssRequest(paid?'repeat':'start',{fighters:AB.team(save)}))return showAbyss();
    if(!AB.recoverable(save))return showAbyss();
    abyssStarting=true;
    Promise.resolve().then(()=>startBattle(AB.restore(save).ctx)).catch(e=>{console.error(e);toast('Не удалось загрузить бой. Забег сохранён, попробуйте продолжить.');showAbyss();}).finally(()=>abyssStarting=false);
  }
  async function abyssRanking(){
    if(!abyssLaunchGuard())return;
    const data=await abyssRequest('rank');if(!data)return;
    const rows=data.rows,s=AB.state(save);
    const entries=rows.map((r,i)=>'<div class="abyss-rank-row"><span class="abyss-rank-place">'+(i+1)+'</span>'+abyssPortrait(MB.publicAvatarHero(r),r.id===save.playerId?abyssOwnTitle():frameOf(r),'',45,r.id===save.playerId?undefined:MB.publicAvatarSkin(r))+'<b>'+abyssTitleName(r.name+(r.id===save.playerId?' (вы)':''),r.id===save.playerId?abyssOwnTitle():frameOf(r))+'</b><strong>'+r.depth+'/100</strong></div>').join('');
    openModal('<div class="panel win abyss-modal" style="width:640px"><h2 class="out">Рейтинг Бездны</h2><div class="paper"><div class="abyss-ranking-list">'+(entries||'<p>Пока нет сохранённых результатов.</p>')+'</div><p>Ваш результат: '+s.depth+'/100'+(s.debug?' (отладочный)':'')+'</p></div><div class="foot"><button class="btn" data-act="close">Закрыть</button></div></div>');
  }
  function abyssBlessings(){
    const a=AB.state(save),bless=AB.activeBlessings(a);openModal('<div class="panel win abyss-modal" style="width:640px"><h2 class="out">Благословения</h2><div class="paper abyss-bonus-list">'+(bless.length?AB.BLESS.map(v=>{const n=bless.filter(x=>x===v.id).length;return n?'<div>'+abyssIcon(v)+'<b>'+esc(v.name)+'</b><span>'+esc(v.desc)+' ×'+n+'</span></div>':'';}).join(''):'Пока нет. Первый выбор — после глубины 5.')+'</div><div class="foot"><button class="btn" data-act="close">Закрыть</button></div></div>');
  }
  let abyssRewardScroll=null;
  function abyssRewardParts(r){
    if(!r)return '<span class="abyss-reward-none">—</span>';
    const part=(icon,label,cls='')=>'<span class="abyss-reward-part '+cls+'"><img src="assets/'+icon+'" alt=""><b>'+esc(label)+'</b></span>';
    const rarity=['Обычное','Необычное','Редкое','Эпическое','Легендарное'];
    const pieces=[];
    if(r.energy)pieces.push(part('pets/energy.webp',r.energy+' эл. энергии'));
    if(r.gems)pieces.push(part('ui/gem.webp',r.gems+' изумрудов'));
    if(r.r!=null)pieces.push(part(r.icon,rarity[r.r]+' снаряжение','rarity-'+r.r));
    if(r.title)pieces.push(part('ui/abyss_title_icon.webp',AB.TITLE,'title-prize'));
    return pieces.join('')||abyssReward(r);
  }
  function abyssScrollToCurrent(list,st){
    if(!list)return;
    const here=list.querySelector('[data-reward-depth="'+Math.min(AB.MAX,st.depth+1)+'"]');
    if(here)list.scrollTop=Math.max(0,here.offsetTop-list.clientHeight*.22);
  }
  function abyssRewardCurrent(){abyssScrollToCurrent($('.abyss-reward-scroll'),AB.state(save));}
  function abyssSeasonRewards(restore=false){
    if(!abyssLaunchGuard())return;
    if(guideStage()<7||BV)return;
    const st=AB.state(save),next=Math.min(AB.MAX,st.depth+1);
    const rows=Array.from({length:AB.MAX},(_,i)=>{
      const d=i+1,done=d<=st.depth,current=!done&&d===next,boss=d%10===0,bless=d%5===0&&d<AB.MAX;
      const status=done?(st.debug?'Пройдено (тест)':'✓ Получено'):current?'Следующая':'Не пройдено';
      return '<div class="abyss-reward-row '+(done?'reward-done':current?'reward-current':'reward-future')+(boss?' reward-boss':'')+(d===AB.MAX?' reward-final':'')+'" data-reward-depth="'+d+'"'+(current?' aria-current="step"':'')+'><span class="abyss-reward-depth"><b>'+d+'</b><small>'+(boss?'Босс':bless?'Благословение':'Глубина')+'</small></span><div class="abyss-reward-parts">'+abyssRewardParts(AB.REWARDS[d])+'</div><span class="abyss-reward-status">'+status+'</span></div>';
    }).join('');
    openModal('<div class="panel win abyss-modal abyss-season-window" role="dialog" aria-label="Награды сезонного спуска"><div class="abyss-season-window-head"><div><h2 class="out">Награды сезонного спуска</h2><p>За первое прохождение каждой глубины в текущем месяце</p></div><b class="abyss-season-count">Покорено '+st.depth+' / '+AB.MAX+'</b></div><div class="abyss-season-list-head"><span>Глубина</span><span>Награды</span><span>Статус</span></div><div class="abyss-reward-scroll" tabindex="0" aria-label="Награды за 100 глубин">'+rows+'</div><div class="foot"><button class="btn small" data-act="abyssrewardcurrent">Моя глубина</button><button class="btn small" data-act="abyssrules">Правила</button><button class="btn green small" data-act="close">Закрыть</button></div></div>');
    const list=$('.abyss-reward-scroll');if(!list)return;
    if(restore&&abyssRewardScroll?.season===st.season)list.scrollTop=abyssRewardScroll.top;
    else abyssScrollToCurrent(list,st);
    // Global stage disables native touch scrolling. Scale swipes to game coordinates.
    let y=null;
    list.addEventListener('touchstart',e=>{if(e.touches.length===1){y=e.touches[0].clientY;e.stopPropagation();}},{passive:true});
    list.addEventListener('touchmove',e=>{if(e.touches.length!==1||y===null){y=null;return;}const ny=e.touches[0].clientY,scale=list.getBoundingClientRect().height/list.clientHeight||1;list.scrollTop+=(y-ny)/scale;y=ny;e.preventDefault();e.stopPropagation();},{passive:false});
    for(const type of ['touchend','touchcancel'])list.addEventListener(type,()=>{y=null;});
  }
  function abyssRules(){
    if(guideStage()<7||BV)return;
    const list=$('.abyss-reward-scroll');if(list)abyssRewardScroll={season:AB.season(),top:list.scrollTop};
    openModal('<div class="panel win abyss-modal" style="width:670px"><h2 class="out">Правила Бездны</h2><div class="paper abyss-rules"><p>100 глубин в одном непрерывном забеге. За первую победу на каждой глубине в текущем месяце выдаётся награда. Каждая десятая глубина — босс.</p><p>Между волнами живые герои восстанавливают 20% максимального здоровья, перезарядка сохраняется, павшие не возвращаются. Каждая пятая глубина, кроме 100-й, позволяет выбрать одно из трёх благословений прямо в бою.</p><p>Заражение Бездны: в конце каждого полного раунда, пока бой продолжается, живые герои теряют напрямую 5% максимального здоровья на глубинах 1–50 и 10% на глубинах 51–100. Щиты не защищают от заражения, оно может убить героя.</p><p>Одна бесплатная попытка в сутки. После неё до 10 повторных забегов за 20 изумрудов каждый. Лимиты обновляются в 00:00 UTC. При закрытии или вылете можно продолжить сохранённый забег без расхода попытки. При поражении или добровольном завершении забег заканчивается. Каждый новый забег, бесплатный или платный, начинается с глубины 1 с полным здоровьем и без благословений. Титул «Покоритель Бездны» — только за прохождение всех 100 глубин за один забег. Награды за ранее пройденные глубины не повторяются.</p><p>За час до завершения месяца (23:00 UTC последнего дня) новые забеги блокируются; активный забег можно продолжать до полуночи. Первого числа каждого месяца в 00:00 UTC прогресс и благословения обнуляются. Награды за первое прохождение снова доступны; уже полученные ресурсы, предметы и титул сохраняются. Рейтинг информационный.</p></div><div class="foot"><button class="btn" data-act="abyssrewardsback">К наградам</button><button class="btn green" data-act="close">Закрыть</button></div></div>');
  }
  setInterval(()=>{
    if(typeof BV!=='undefined'&&BV?.ctx.type==='abyss'&&!BV.abyssFinished&&AB.season()!==BV.ctx.season){const bv=BV;bv.skipping=true;if(bv.waiting)bv.waiting.cancel();abyssFinish(bv);return;}
    const portal=ui?.querySelector('.abyss-portal');if(portal&&portal.classList.contains('launch-locked')!==!gate.available())portal.outerHTML=abyssPortal();
    const el=$('#abyss-time');if(!el)return;
    const page=ui.querySelector('.abyss-page');if(!page)return;
    if($('.abyss-comic')||$('.abyss-chest-opening')||$('.abyss-chest-reveal'))return;
    if(Number(page.dataset.season)!==AB.season()||Number(page.dataset.locked)!==Number(AB.startLocked())||page.dataset.day!==AB.dayKey()){showAbyss(true);return;}
    el.textContent='До сброса Бездны '+abyssTime(AB.end()-AB.nowUtc());
    const at=$('#abyss-attempt'),time=$('#abyss-attempt-time');if(at){const n=AB.attempts(save);if(at.textContent!=='Попыток: '+n+'/1'){showAbyss(true);return;}if(time&&!n&&!AB.recoverable(save)&&!AB.startLocked())time.textContent='Следующая попытка через '+abyssTime(AB.nextAttempt()-AB.nowUtc());}
  },1000);

  /* ---------- New Year 2027: server-side packs ---------- */
  let newYearBusy=false, newYearConfirmStage=null;
  const NY=window.MBNewYear;
  const nyJournalKey=()=> 'mb_new_year_2027_pending_'+save.playerId;
  function nyJournal(){
    try{const x=JSON.parse(localStorage.getItem(nyJournalKey()));return Number.isInteger(x?.stage)&&x.stage>=0&&x.stage<NY.MAX?x:null;}catch(e){return null;}
  }
  function nySetJournal(x){if(sessionBlocked())return;
    if(x)localStorage.setItem(nyJournalKey(),JSON.stringify(x));else localStorage.removeItem(nyJournalKey());
  }
  function nyVisible(){return NY.active();}
  const nyCountdown=()=>NY.countdown(NY.now(),T('д','d'));
  let nyClockPending=false,nyClockRequestedAt=-Infinity;
  function nyRefreshClock(force=false){
    if(window.MB_LOCAL_PROMO_TEST||!netOn()||scene.mode!=='hub'||nyClockPending)return;
    const stamp=performance.now();
    if(!force&&stamp-nyClockRequestedAt<(NY.now()?60000:15000))return;
    nyClockPending=true;nyClockRequestedAt=stamp;
    MB.net.api('GET','/promos/new-year-2027/status',undefined,{timeoutMs:15000,retries:0,key:''}).then(r=>{
      if(r?.opensAt===NY.START&&r?.closesAt===NY.END&&NY.sync(r.serverTime))nyTick();
    }).catch(()=>{}).finally(()=>{nyClockPending=false;});
  }
  function nyMenuButton(){
    if(!nyVisible())return '';
    const n=NY.count(save),free=n===0&&MB.accountLevel(save)>=NY.MIN_LEVEL&&NY.active();
    return '<button type="button" class="newyear-menu-btn'+(free?' newyear-free':'')+'" data-act="newyear" title="'+T('Новогодняя акция','New Year offer')+'" aria-label="'+T('Новогодняя акция','New Year offer')+'"><img src="assets/promos/new-year-2027-icon.webp" alt="">'+(free?'<span class="dot">1</span>':'')+'<span class="newyear-timer" aria-label="'+T('До конца акции','Offer ends in')+'">'+nyCountdown()+'</span></button>';
  }
  const nyLevelMessage=()=>T('Достигните 100 уровня аккаунта, чтобы разблокировать подарок.','Reach account level 100 to unlock your gift.');
  const nyGem=()=>'<img class="newyear-gem" src="assets/ui/gem.webp" alt="">';
  function nyError(e){
    return ({
      newyear_price:T('Цена изменилась. Обновите игру.','Price changed. Please update the game.'),newyear_level:nyLevelMessage(),newyear_gems:T('Недостаточно изумрудов.','Not enough gems.'),
      newyear_limit:T('Все наборы уже получены.','All packs claimed.'),
      newyear_closed:T('Новогодняя акция завершилась.','The New Year offer has ended.'),
      newyear_stale:T('Данные изменились на другом устройстве. Проверьте результат ещё раз.','Your account changed on another device. Check the result again.'),
      newyear_inventory:T('Не удалось разместить предметы в сумке.','Could not add items to your inventory.'),
      cloud_sync_required:T('Не удалось синхронизировать прогресс. Повторите попытку.','Could not sync progress. Please retry.')
    })[e.code||e.message]||T('Не удалось подтвердить выдачу. Повторите проверку результата.','Could not confirm the reward. Please check the result again.');
  }
  function showNewYear(){
    if(scene.mode!=='hub'||BV)return;
    if(!nyVisible()){if(modal?.querySelector('.newyear-result'))closeModal();return;}
    const level=MB.accountLevel(save),s=NY.state(save,level),pending=nyJournal();
    newYearConfirmStage=null;
    let label,reason='',action='newyearclaim',locked=false;
    if(newYearBusy){label=T('Проверяем…','Checking…');locked=true;action='';}
    else if(pending){label=T('Проверить результат','Check result');action='newyearretry';}
    else if(s.reason==='closed'){label=T('Акция завершена','Offer ended');locked=true;action='';}
    else if(s.reason==='limit'){label=T('Все наборы получены','All packs claimed');locked=true;action='';}
    else{
      label=s.free?T('Забрать бесплатно','Claim free gift'):T('Купить за ','Buy for ')+nyGem()+s.cost;
      if(s.reason==='level'){locked=true;action='newyearlocked';reason=T('Ваш уровень: ','Your level: ')+level+' / 100';}
      else if(s.reason==='gems'){locked=true;action='newyearnogems';reason=T('Недостаточно изумрудов','Not enough gems');}
    }
    const chests=Array.from({length:3},()=>'<img src="assets/ui/chest_gold.webp" alt="">').join('');
    openModal('<section class="panel win newyear-window" role="dialog" aria-label="'+T('Новогодняя акция','New Year offer')+'"><button class="x" data-act="close" aria-label="'+T('Закрыть','Close')+'"'+(newYearBusy?' disabled':'')+'>✕</button>'+
      '<h2 class="out">'+T('Новогодняя акция','New Year offer')+'</h2><div class="newyear-date">'+T('1–14 января 2027 · МСК','January 1–14, 2027 · MSK')+'</div>'+
      '<img class="newyear-banner" src="assets/promos/new-year-2027-banner.webp" alt="'+T('Торвальд и Ярра с новогодним мешком','Thorvald and Yarra with a holiday sack')+'">'+
      '<div class="newyear-offer"><div class="newyear-chests">'+chests+'</div><div><h3>'+T('3 легендарных сундука','3 legendary chests')+'</h3><span>'+T('3 случайных легендарных предмета','3 random legendary items')+'</span></div></div>'+
      '<div class="newyear-details"><span>'+T('Бесплатный подарок: ','Free gift: ')+'<b>'+(!s.free?T('получен','claimed'):T('с 100 уровня','from level 100'))+'</b></span><span>'+T('Платных наборов: ','Paid packs left: ')+'<b>'+s.paidLeft+' / 3</b></span></div>'+
      (s.paidLeft?'<div class="newyear-price">'+T('Цена дополнительного набора','Extra pack price')+' <del>'+2400+'</del> '+nyGem()+'<b>'+(s.free?NY.PRICES[1]:s.cost)+'</b></div>':'')+
      (reason?'<p class="newyear-reason">'+reason+'</p>':'')+
      '<div class="foot"><button class="btn '+(s.free?'green':'gold')+(locked?' ny-locked':'')+'" '+(action?'data-act="'+action+'"':'disabled')+(locked?' aria-disabled="true"':'')+'>'+label+'</button></div></section>');
  }
  function nyAsk(){
    if(newYearBusy||!nyVisible()||nyJournal())return;
    const s=NY.state(save,MB.accountLevel(save));
    if(!s.eligible){toast(nyError(Error('newyear_'+s.reason)));showNewYear();return;}
    if(s.free){nyClaim(false,s.count);return;}
    newYearConfirmStage=s.count;
    openModal('<div class="panel win newyear-confirm" role="dialog" aria-label="'+T('Подтвердите покупку','Confirm purchase')+'"><h2 class="out">'+T('Купить ещё набор?','Buy another pack?')+'</h2><div class="paper"><p>'+T('3 случайных легендарных предмета за '+s.cost+' изумрудов.','3 random legendary items for '+s.cost+' gems.')+'</p><p>'+T('Ваши изумруды: ','Your gems: ')+fmtN(save.gems)+' → '+fmtN(save.gems-s.cost)+'</p></div><div class="foot"><button class="btn" data-act="newyear">'+T('Отмена','Cancel')+'</button><button class="btn gold" data-act="newyearbuy">'+T('Купить ','Buy ')+nyGem()+s.cost+'</button></div></div>');
  }
  function nyResult(receipt){
    const hero=save.team[0]||'viking';
    const items=receipt.items.map((it,i)=>'<div class="newyear-item" style="--ny-i:'+i+'"><div class="slot big" style="'+slotBg(it)+';cursor:default">'+ART.itemIcon(it,hero)+'</div><b>'+esc(slotName(it.slot))+'</b><small>'+T('Легендарное','Legendary')+'</small></div>').join('');
    openModal('<section class="panel win newyear-result" role="dialog" aria-label="'+T('Подарки получены','Rewards claimed')+'"><h2 class="out">'+T('С Новым годом!','Happy New Year!')+'</h2><p>'+T('Вам выпали 3 легендарных предмета','You received 3 legendary items')+'</p><div class="newyear-items">'+items+'</div><p class="note">'+T('Все предметы добавлены в сумку.','All items were added to your inventory.')+'</p><div class="foot"><button class="btn green" data-act="'+(nyVisible()?'newyear':'close')+'">'+T('Отлично','Great!')+'</button></div></section>');
    SFX.play('gem_gain',0.7);
  }
  async function nyClaim(retry,stage){
    if(!nyVisible()||newYearBusy||scene.mode!=='hub'||BV||trainingStarting||petBusy||forgeBusy||expeditionPending||normalAdBusy)return;
    const pending=nyJournal(),s=NY.state(save,MB.accountLevel(save));
    if(retry){if(!pending)return;stage=pending.stage;}
    else if(pending||!s.eligible||stage!==s.count){showNewYear();return;}
    if(!netOn()){toast(nyError(Error('cloud_sync_required')));return;}
    const pid=save.playerId;newYearBusy=true;showNewYear();
    let locked=false,receipt=null;
    try{
      locked=await MB.net.cloud.lockBoss(!retry);
      if(!locked||save.playerId!==pid)throw Error('cloud_sync_required');
      nySetJournal({stage});
      const r=await MB.net.api('POST','/promos/new-year-2027/claim',{playerId:pid,stage,expectedCost:NY.PRICES[stage]},{timeoutMs:40000,retries:0});
      if(save.playerId!==pid||r?.receipt?.playerId!==pid||r.receipt.stage!==stage||r.receipt.items?.length!==3||!r.receipt.items.every(i=>i.r===4)||NY.count(r.save?.data)<stage+1)throw Error('newyear_storage');
      acceptBossResponse(r);
      nySetJournal(null);receipt=r.receipt;
    }catch(e){
      if(save.playerId===pid){
        if([400,403,422].includes(e.status)||e.code==='newyear_closed')nySetJournal(null);
        toast(nyError(e));
      }
    }finally{
      if(locked)MB.net.cloud.unlockBoss();
      newYearBusy=false;
      if(save.playerId===pid&&scene.mode==='hub'){
        refreshTop();
        if(receipt)nyResult(receipt);else if(nyVisible())showNewYear();else closeModal();
      }
    }
  }
  // Automatically show at the start; hide and close at the end even in a long-lived session.
  function nyTick(){
    if(scene.mode!=='hub'||!ui||!modal)return;
    const visible=nyVisible(),el=ui.querySelector('.newyear-menu-btn');
    if(!!el!==visible)refreshTop();
    if(visible){const timer=ui.querySelector('.newyear-timer');if(timer)timer.textContent=nyCountdown();}
    if(!visible&&!newYearBusy&&modal.querySelector('.newyear-window,.newyear-confirm')){
      newYearConfirmStage=null;closeModal();
      if(NY.now()>=NY.END)toast(nyError(Error('newyear_closed')));
    }
    if(!visible){
      const done=modal.querySelector('.newyear-result [data-act="newyear"]');
      if(done)done.dataset.act='close';
    }
  }
  setInterval(()=>{nyTick();nyRefreshClock();},1000);


  function showHub() {
    if (skipVkPlayTutorial() && !save.seenIntro) save.seenIntro = true;
    scene = { mode: 'hub', bg: 'fon_menu' };
    MUSIC.sync('menu'); BV = null; clock.speed = 1;
    evSettle();
    const d = MB.dailyState(save, now()); persist();
    const clanNotices = clanNotificationCounts(save.bosses[4] ? save.clan : null);
    const av = save.avatar && save.unlocked.indexOf(save.avatar) >= 0 ? save.avatar : save.unlocked[0];
    ui.innerHTML = topbar('', null) +
      '<div class="hubtitle imgtitle"><span class="title-shimmer-wrap" style="--logo-url:url(\x27assets/ui/title_logo.png\x27)">' +'<img src="assets/ui/title_logo.png" alt="Heroes of Astoria: Magic Battle">' +'<span class="title-shimmer-beam" aria-hidden="true"></span>' +'</span></div>' +
      '<button class="pava" data-act="profile" title="' + t('profile') + '">' + hubAvatarPortrait(av,abyssOwnTitle(),'<b>' + MB.accountLevel(save) + '</b>', 62) + '<span class="pnick">' + abyssTitleName(save.name||'',abyssOwnTitle()) + '</span></button>' +
      (Date.now() >= MB.EVENT.start ? evHubBtn() : '') + abyssPortal() +
      '<div class="hubmenu'+(forgeEnabled()?' with-forge':'')+'">' +
      '<button class="btn green hb" data-act="campaign" title="' + t('campaign') + '">' + mImg('mnu_swords.png') + '</button>' +
      (expEnabled()&&guideStage()>=7?expMenuButton():'') + (save.bosses?.[1]?bestiaryMenuButton():'') +
      '<button class="btn hb pet-menu-btn" data-act="pets" aria-label="'+T('Питомцы','Companions')+'" title="'+T('Питомцы','Companions')+'"><img src="assets/pets/menu.webp" alt="">'+countDot(petAdsLeft())+'</button>' +
      '<button class="btn blue hb" data-act="heroes" title="' + t('heroes') + '">' + mImg('mnu_helm.png') + (freeTotal() ? '<span class="dot">' + freeTotal() + '</span>' : '') + '</button>' +
      '<button class="btn red hb" data-act="lair" title="' + t('lair') + '">' + mImg('mnu_skull.png') + (save.bosses[1] ? '' : '<span class="lk">' + ic('lock') + '</span>') + '</button>' +
      '<button class="btn purple hb" data-act="coliseum" title="' + t('coliseum') + '">' + mImg('mnu_shield_round.png') + (MB.coliseumOpen(save) ? '' : '<span class="lk">' + ic('lock') + '</span>') + '</button>' +
      (forgeEnabled()?'<button class="btn copper hb forge-menu-btn" data-act="forge" aria-label="'+T('Кузня','Forge')+'" title="'+T('Кузня','Forge')+'"><img class="mb-ic" src="assets/forge/anvil.webp" alt=""></button>':'') +
      '<button class="btn gold pale hb" data-act="shop" title="' + t('shop') + '">' + mImg('mnu_bag.png') + (shopFreeLeft() ? '<span class="dot">' + shopFreeLeft() + '</span>' : '') + '</button>' +
      '<button class="btn copper hb" data-act="rating" title="' + t('rating') + '">' + mImg('mnu_trophy.png') + '</button>' +
      '<button class="btn blue hb" data-act="clans" title="' + esc(clanNotificationTitle(clanNotices)) + '">' + mImg('mnu_shield_herald.png') + (save.bosses[4] ? countDot(clanNotices.total) : '<span class="lk">' + ic('lock') + '</span>') + '</button>' +
      '</div>'+guideHint("hub");
    applyUILang();
    nyRefreshClock();
    syncFrames();
    if(save.bosses?.[1])refreshPortal();
    if (!save.name) showNamePrompt(); else if (!save.seenIntro && !window.MBTutorial?.isDone()) { if (window.__startTutorialIfNeeded) window.__startTutorialIfNeeded(); } else if (guideStage()>=3 && d.canClaim && !showHub.shown) { showHub.shown = true; showDaily(); }
  }
  function refreshHubAvatar() {
    const btn = ui && ui.querySelector('.pava');
    if (!btn) return;
    const av = save.avatar && save.unlocked.indexOf(save.avatar) >= 0 ? save.avatar : save.unlocked[0];
    const nickHtml = '<span class="pnick">' + abyssTitleName(save.name||'',abyssOwnTitle()) + '</span>';
    btn.innerHTML = hubAvatarPortrait(av,abyssOwnTitle(),'<b>' + MB.accountLevel(save) + '</b>',62) + nickHtml;
  }
  // Никнейм при первом входе: выбирается один раз и не меняется
  function showNamePrompt() {
    openModal('<div class="panel win" style="width:520px;text-align:center"><h2 class="out">Как вас зовут?</h2>' +
      '<div class="paper"><p style="font-weight:700;margin:2px 0">Введите никнейм — он будет виден в рейтинге.<br><span class="note">Имя выбирается один раз и не меняется.</span></p>' +
      '<input id="nick" class="claninput" maxlength="16" placeholder="Ваш никнейм" autocomplete="off"></div>' +
      '<div class="foot"><button class="btn green" data-act="setname" style="min-width:220px">Сохранить</button></div></div>');
    const inp = $('#nick');
    if (inp) { inp.focus(); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = document.querySelector('[data-act="setname"]'); if (b) b.click(); } }); }
  }
  // Профиль игрока: никнейм, уровень, сила, герои и выбор аватара из открытых героев
  function showProfile() {
    const pw = MB.accountPower(save), lvl = MB.accountLevel(save);
    const av = save.avatar && save.unlocked.indexOf(save.avatar) >= 0 ? save.avatar : save.unlocked[0];
    const heroes = save.unlocked.map(k =>
      '<div class="h" data-act="setavatar" data-k="' + k + '" title="' + t('make_avatar') + '">' + pt(k, k === av ? 'sel' : '', '<b>' + save.heroes[k].lvl + '</b>') + '<br>' + heroLoc(k, 'name') + '</div>').join('');
    const verified = MB.net && MB.net.isVerified ? MB.net.isVerified(save) : !!save.authVerified;
    const authLabel = verified
      ? '<span style="color:#3f9a24">✓ Аккаунт площадки</span>'
      : '<span class="note">Локальный профиль (гостевой)</span>';
    openModal('<div class="panel win player-profile"><button class="x" data-act="close">✕</button><h2 class="out">' + t('profile') + '</h2>' +
      '<div class="paper pinfo" style="display:flex;gap:16px;align-items:center">' + abyssPortrait(av,abyssOwnTitle(),'<b>'+lvl+'</b>',92,undefined,'sel') +
      '<div style="text-align:left;font-weight:700"><div style="font-size:24px">' + abyssTitleName(save.name || t('no_name'),abyssOwnTitle()) + '</div>' +
      '<div style="font-size:13px;margin:2px 0 6px">' + authLabel + '</div>' + (abyssOwnTitle()?'<div style="color:#8551a1;font-size:15px;font-weight:800">' +frameLabel(abyssOwnTitle())+'</div>':'') +
      '<div>' + t('player_level') + ': ' + lvl + '</div><div>' + ic('power') + ' ' + t('power') + ': ' + pw + '</div>' +
      '<div>' + t('heroes_unlocked') + ': ' + save.unlocked.length + ' / ' + MB.HERO_ORDER.length + '</div>' +
      (save.clan ? '<div style="display:flex;align-items:center;gap:6px;margin-top:4px">' + ART.clanEmblem(save.clan.emblem, 26) + '<span>' + t('clan') + ': <b>' + save.clan.name + '</b> (' + t('lvl_short') + ' ' + save.clan.lvl + ')</span></div>' : '<div class="note">' + t('no_clan') + '</div>') +
      '</div></div>' +
      framePicker(av) + '<div class="paper" style="margin-top:10px"><b>' + t('my_heroes') + '</b> <span class="note">' + t('my_heroes_hint') + '</span><div class="teampick" style="flex-wrap:wrap">' + heroes + '</div></div></div>');
  }

  /** Строка «Облачное сохранение» в настройках: статус + код восстановления (перенос прогресса, защита от потери). */
  function cloudSettingsRow() {
    if (!netOn() || !MB.net.cloud) return '';
    const st = MB.net.cloud.status();
    const label = { ok: T('сохранено', 'saved'), syncing: T('синхронизация…', 'syncing…'), error: T('нет связи, повторим', 'offline, will retry'),
      conflict: T('на сервере прогресс выше', 'server has more progress'), off: T('выключено', 'off') }[st.state] || T('ожидание', 'waiting');
    return '<div class="settings-row" style="flex-direction:column;align-items:stretch;gap:8px">' +
      '<div class="settings-label">☁ ' + T('Облачное сохранение', 'Cloud save') + ': <b>' + label + '</b></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
        '<button type="button" class="btn small gold" data-act="cloudsync">' + T('Сохранить сейчас', 'Save now') + '</button>' +
        (vkgOn() ? '' : '<button type=\"button\" class=\"btn small\" data-act=\"cloudcode\">' + T('Код восстановления', 'Recovery code') + '</button>' +
        '<button type=\"button\" class=\"btn small\" data-act=\"cloudrestore\">' + T('Восстановить по коду', 'Restore by code') + '</button>') +
      '</div></div>';
  }
  function showSettings() {
    const mVol = Math.round((save.musicVol != null ? save.musicVol : 0.3) * 100);
    const sVol = Math.round((save.sfxVol != null ? save.sfxVol : 0.2) * 100);
    const musicOn = !save.musicMuted && mVol > 0;
    const sfxOn = !save.sfxMuted && sVol > 0;
    const lang = (save.lang === 'en') ? 'en' : 'ru';
    openModal(
      '<div class="panel win settings-panel" style="position:relative;width:460px">' +
        '<button class="x" data-act="close">✕</button>' +
        '<h2 class="out">' + t('settings_title') + '</h2>' +
        '<div class="paper settings-body">' +
          '<div class="settings-row">' +
            '<div class="settings-label"><img class="set-ic" src="assets/ui/set_music.png" alt=""> ' + t('music') + '</div>' +
            '<button type="button" class="btn small settings-toggle ' + (musicOn ? 'gold' : '') + '" data-act="togglemusic">' + (musicOn ? t('on') : t('off')) + '</button>' +
            '<input type="range" class="settings-slider" id="vol-music" min="0" max="100" value="' + mVol + '">' +
            '<span class="settings-val" id="vol-music-val">' + mVol + '%</span>' +
          '</div>' +
          '<div class="settings-row">' +
            '<div class="settings-label"><img class="set-ic" src="assets/ui/set_sfx.png" alt=""> ' + t('sfx') + '</div>' +
            '<button type="button" class="btn small settings-toggle ' + (sfxOn ? 'gold' : '') + '" data-act="togglesfx">' + (sfxOn ? t('on') : t('off')) + '</button>' +
            '<input type="range" class="settings-slider" id="vol-sfx" min="0" max="100" value="' + sVol + '">' +
            '<span class="settings-val" id="vol-sfx-val">' + sVol + '%</span>' +
          '</div>' +
          '<div class="settings-row settings-lang-row">' +
            '<div class="settings-label"><img class="set-ic" src="assets/ui/set_lang.png" alt=""> ' + t('language') + '</div>' +
            '<div class="settings-lang">' +
              '<button type="button" class="btn small ' + (lang === 'ru' ? 'gold' : '') + '" data-act="setlang" data-l="ru">' + t('lang_ru') + '</button>' +
              '<button type="button" class="btn small ' + (lang === 'en' ? 'gold' : '') + '" data-act="setlang" data-l="en">' + t('lang_en') + '</button>' +
            '</div>' +
          '</div>' +
          (window.MBVkCanvasUi && MBVkCanvasUi.canConfigure() ? '<div class="settings-row"><div class="settings-label">' + T('Графика', 'Graphics') + '</div><button type="button" class="btn small" id="vkp-render-mode"></button></div>' : '') +
          cloudSettingsRow() +
          (BV || skipVkPlayTutorial() ? '' : '<div class="settings-row"><div class="settings-label">' + T('Обучение', 'Tutorial') + '</div><button type="button" class="btn small" data-act="tutorialagain">' + T('Повторить обучение', 'Replay tutorial') + '</button></div>') +
        '</div>' +
        '<div class="foot"><button class="btn green" data-act="close">' + t('done') + '</button></div>' +
      '</div>'
    );
    const graphics = document.getElementById('vkp-render-mode');
    if(graphics){
      const modes=['auto','canvas','dom'];
      const refreshMode=()=>{const mode=MBVkCanvasUi.getMode();graphics.textContent=mode==='canvas'?T('Совместимая','Compatible'):mode==='dom'?T('Обычная','Standard'):T('Авто','Auto');};
      refreshMode();
      graphics.addEventListener('click',()=>{MBVkCanvasUi.setMode(modes[(modes.indexOf(MBVkCanvasUi.getMode())+1)%modes.length]);refreshMode();});
      // Five rapid clicks on the settings title reveal developer tools; no
      // persistent setting or save data is written.
      const heading=document.querySelector('.settings-panel h2');
      let taps=0,lastTap=0;
      if(heading)heading.addEventListener('click',()=>{const now=Date.now();if(now-lastTap>900)taps=0;lastTap=now;if(++taps===5){taps=0;MBVkCanvasUi.toggleTools();closeModal();}});
    }
    const bindSlider = (id, onInput) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => onInput(+el.value));
    };
    bindSlider('vol-music', v => {
      save.musicVol = v / 100;
      if (v > 0) save.musicMuted = false;
      MUSIC.setVolume(save.musicVol);
      MUSIC.setMuted(!!save.musicMuted);
      persist();
      const lab = document.getElementById('vol-music-val');
      if (lab) lab.textContent = v + '%';
      const tog = document.querySelector('[data-act="togglemusic"]');
      if (tog) {
        const on = !save.musicMuted && v > 0;
        tog.textContent = on ? t('on') : t('off');
        tog.classList.toggle('gold', on);
      }
    });
    bindSlider('vol-sfx', v => {
      save.sfxVol = v / 100;
      if (v > 0) save.sfxMuted = false;
      SFX.setVolume(save.sfxVol);
      SFX.setMuted(!!save.sfxMuted);
      persist();
      const lab = document.getElementById('vol-sfx-val');
      if (lab) lab.textContent = v + '%';
      const tog = document.querySelector('[data-act="togglesfx"]');
      if (tog) {
        const on = !save.sfxMuted && v > 0;
        tog.textContent = on ? t('on') : t('off');
        tog.classList.toggle('gold', on);
      }
      if (v > 0 && !save.sfxMuted) SFX.play('ui_click', 0.55);
    });
  }

  function refreshAfterLang() {
    closeModal();
    if (scene.mode === 'hub') showHub();
    else if (scene.mode === 'battle' && BV) { renderHud(); const cur = BV.waiting && MB.unit(BV.b, BV.current); renderActions(cur || null); }
    else if (scene.mode === 'lair') showLair();
    else if (scene.mode === 'menu') {
      // перерисуем текущий меню-экран по возможности
      if (typeof showCampaign === 'function' && campCh) showCampaign(campCh);
      else showHub();
    } else showHub();
    showSettings();
  }

  function showFgEditor(bg) {
    scene = { mode: 'fg', bg: bg || 'fon_polyana' }; BV = null; clock.speed = 1;
    const parts = fgParts(scene.bg); if (parts.indexOf(FG.sel) < 0) FG.sel = parts[0];
    const locs = Object.keys(FG_DEF).map(b => '<button class="btn small ' + (b === scene.bg ? 'gold' : '') + '" data-act="fgloc" data-b="' + b + '">' + (FG_LABEL[b] || b) + '</button>').join('');
    const ptabs = parts.map(k => '<button class="btn small ' + (FG.sel === k ? 'gold' : '') + '" data-act="fgsel" data-k="' + k + '">' + (FG_PART_LABEL[k] || k) + '</button>').join('');
    ui.innerHTML = '<div class="fghud"><b>Передний план</b>' + locs + '<span>·</span>' + ptabs +
      '<span>Тащите мышью, колесо — масштаб</span>' +
      '<button class="btn small" data-act="fgscale" data-k="minus">−</button>' +
      '<button class="btn small" data-act="fgscale" data-k="plus">+</button>' +
      '<button class="btn small" data-act="fgreset">Сброс</button>' +
      '<button class="btn small green" data-act="fgdone">Готово</button></div>';
    applyUILang();
  }

  function showPtEditor() {
    const keys = MB.HERO_ORDER.concat(Object.keys(MB.ENEMIES), Object.keys(MB.BOSSES));
    if (keys.indexOf(ptSel) < 0) ptSel = keys[0];
    const grid = keys.map(k => '<span class="pt' + (k === ptSel ? ' sel' : '') + '" data-act="ptpick" data-k="' + k + '" style="width:56px;height:56px;' + ART.ptStyle(k, 50) + '"></span>').join('');
    openModal('<div class="panel win" style="position:relative;width:840px"><button class="x" data-act="close">✕</button><h2 class="out">Портреты</h2>' +
      '<div class="ptedit"><div class="ptprev"><div class="ptbig" id="ptbig" style="' + ART.ptStyle(ptSel, 240) + '"></div><p class="note" style="text-align:center;margin-top:8px">Тащите мышью · колесо — масштаб</p></div>' +
      '<div class="ptgrid">' + grid + '</div></div>' +
      '<div class="foot"><button class="btn small" data-act="ptreset">Сброс</button><button class="btn small green" data-act="ptdone">Готово</button></div></div>');
    const big = $('#ptbig');
    let drag = null;
    big.addEventListener('pointerdown', e => {
      const st = ART.ptState(ptSel, 240);
      drag = { x: e.clientX, y: e.clientY, sx: st.sx, sy: st.sy, k: st.k };
      try { big.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      e.preventDefault();
    });
    big.addEventListener('pointermove', e => {
      if (!drag) return;
      const st = ART.ptState(ptSel, 240);
      const nx = Math.max(0, Math.min(st.w - st.sz, drag.sx - (e.clientX - drag.x) / drag.k));
      const ny = Math.max(0, Math.min(st.h - st.sz, drag.sy - (e.clientY - drag.y) / drag.k));
      ART.PT[ART.heroArt[ptSel] || ptSel] = [nx, ny, st.zoom];
      big.setAttribute('style', ART.ptStyle(ptSel, 240));
    });
    const end = () => { if (drag) { drag = null; ART.savePT(); } };
    big.addEventListener('pointerup', end);
    big.addEventListener('pointercancel', end);
    big.addEventListener('wheel', e => {
      e.preventDefault();
      const st = ART.ptState(ptSel, 240);
      const z = Math.min(4, Math.max(0.4, st.zoom * (e.deltaY > 0 ? 0.94 : 1.06)));
      ART.PT[ART.heroArt[ptSel] || ptSel] = [st.sx, st.sy, z];
      ART.savePT();
      big.setAttribute('style', ART.ptStyle(ptSel, 240));
    }, { passive: false });
  }
  // Реклама запрещена на VK Play — там вместо неё ежедневный подарок. На остальных площадках (Пикабу) реклама работает как раньше.
  function adsOff() {
    if(window.VKP?.active)return true;
    if(window.__IS_VK||window.AndroidSDK)return false;
    const origins=[location.hostname,document.referrer,...Array.from(location.ancestorOrigins||[])];
    return origins.some(value=>{try{const host=new URL(value.includes('://')?value:'https://'+value).hostname;return host==='vkplay.ru'||host.endsWith('.vkplay.ru')||host==='vkplay.com'||host.endsWith('.vkplay.com');}catch{return false;}});
  }
  function shopFreeLeft() { return adsOff() ? giftLeft() : totalAdsLeft(); }
  function ensureAdsDay() {
    // Сутки рекламы: с 03:00 UTC до 03:00 UTC следующего дня
    const t = MB.adsDayKey ? MB.adsDayKey(now()) : MB.utc3DayKey(now());
    if (!save.ads || save.ads.date !== t) {
      save.ads = { date: t, n: 0, potN: 0 };
    } else if (save.ads.potN == null) {
      save.ads.potN = 0;
    }
    return save.ads;
  }
  function adsLeft() { const a = ensureAdsDay(); return Math.max(0, MB.SHOP.ads.perDay - a.n); }
  function potAdsLeft() { const a = ensureAdsDay(); return Math.max(0, (MB.SHOP.ads.potPerDay || 5) - (a.potN || 0)); }
  function totalAdsLeft() { return adsLeft() + potAdsLeft(); }
  // Ежедневный подарок (заменил рекламу): сутки считаются от 03:00 UTC до 03:00 UTC следующего дня
  function ensureGiftDay() {
    const t = MB.adsDayKey ? MB.adsDayKey(now()) : MB.utc3DayKey(now());
    if (!save.gift || typeof save.gift !== 'object') save.gift = { date: '' };
    if (save.gift.date === t) return save.gift;
    return { date: t, fresh: true };
  }
  function giftLeft() { return ensureGiftDay().fresh ? 1 : 0; }
  function freeTotal() { return save.unlocked.reduce((a, k) => a + MB.freePts(save.heroes[k]), 0); }
  function showHelp() {
    openModal('<div class="panel win" style="position:relative"><h2 class="out">' + T('Как играть', 'How to play') + '</h2><div class="paper" style="font-size:17px;line-height:1.5;font-weight:600">' +
      T(
        '• Проходите <b>Кампанию</b>: 5 глав по 10 уровней, в конце главы — босс.<br>• В бою выберите действие внизу и нажмите на врага. Кнопка <b>АВТО</b> включает автобой, <b>×2</b> переключает скорость боя: ×1 → ×2 → ×3 → ×1.<br>• За победы дают <b>Искры</b> — за них повышается уровень героев — и сундук со снаряжением.<br>• С боссов падает <b>Руда</b> для улучшения снаряжения. Боссов можно перепроходить в Логове.<br>• Первый учебный бой бесплатный до первой победы. Остальные бои кампании стоят ' + MB.ENERGY.cost + ' энергии из ' + MB.energyMax(save) + '. Энергия восстанавливается сама, а ещё есть банки энергии.',
        '• Play the <b>Campaign</b>: 5 chapters × 10 stages, with a boss at the end.<br>• In battle pick an action below and tap an enemy. <b>AUTO</b> enables auto-battle, <b>×2</b> cycles battle speed: ×1 → ×2 → ×3 → ×1.<br>• Wins grant <b>Sparks</b> to level heroes and a chest with gear.<br>• Bosses drop <b>Ore</b> for upgrades. Refight bosses in the Lair.<br>• The tutorial battle is free until the first victory. Other campaign battles cost ' + MB.ENERGY.cost + ' energy of ' + MB.energyMax(save) + '. Energy regenerates, and flasks help too.'
      ) +
      '</div><div class="foot"><button class="btn green" data-act="close">' + T('Понятно', 'Got it') + '</button></div></div>');
  }

  /* ---------- Кампания ---------- */
  function chOpen(n) { return n === 1 || !!save.bosses[n - 1]; }
  function showCampaign(ch, continuingBattle = false) {
    if (ch) campCh = ch; if (!chOpen(campCh)) campCh = 1;
    const C = MB.CHAPTERS[campCh - 1], prog = save.progress[campCh] || 0;
    scene = { mode: 'menu', bg: C.bg, nextBattlePrep: continuingBattle === true };
    if (!scene.nextBattlePrep) MUSIC.sync('menu'); BV = null; clock.speed = 1;
    let chs = '';
    MB.CHAPTERS.forEach(c => {
      const p = save.progress[c.n] || 0, open = chOpen(c.n);
      const cls = c.n === campCh ? 'on' : open ? 'open' : c.n % 2 ? 'lock2' : 'lock1';
      chs += '<button class="chbtn ' + cls + '" data-act="chapter" data-ch="' + c.n + '"><b class="out">' + T('Глава ', 'Chapter ') + c.n + '. ' + chapterLoc(c.n) + '</b>' +
        '<small class="out">' + (open ? T('Пройдено ', 'Cleared ') + p + '/10' + (save.bosses[c.n] ? T(' · босс побеждён', ' · boss defeated') : '') : T('Откроется после главы ', 'Unlocks after chapter ') + (c.n - 1)) + '</small></button>';
    });
    let nodes = '';
    for (let s = 1; s <= 10; s++) {
      const st = s <= prog ? 'done' : s === prog + 1 ? 'open' : 'locked';
      const cx = 433 + (s - 1) % 5 * 185, cy = s > 5 ? 352 : 227;
      nodes += '<button class="lvln ' + st + '" data-act="stage" data-st="' + s + '" style="left:' + (cx - 62) + 'px;top:' + (cy - 62) + 'px">' +
        (st === 'done' ? '<img class="done-chk" src="assets/ui/check_green.webp" alt="">' : '') +
        '<span class="n">' + s + '</span><span class="l out">ур. ' + MB.stageLevel(campCh, s) + '</span></button>';
    }
    const B = MB.BOSSES[C.boss], bst = save.bosses[campCh] ? 'done' : prog >= 10 ? '' : 'locked';
    ui.innerHTML = topbar('', 'hub') + '<div class="camptitle"><b class="out">' + t('campaign') + '</b></div><div class="chlist">' + chs + '</div>' +
      '<div class="campteam"><button class="campheroes" data-act="campheroes" title="Герои и снаряжение"><img src="assets/ui/mnu_helm.png" alt="Герои">' + (freeTotal() ? '<span class="dot">' + freeTotal() + '</span>' : '') + '</button>' + save.team.slice(0, 3).map(tk => '<span data-act="campteam" title="Отряд">' + pt(tk, '', '<b>' + save.heroes[tk].lvl + '</b>', 54) + '</span>').join('') + '</div>' +
      '<div class="camphead"><h2 class="out">Глава ' + campCh + '. ' + C.name + '</h2><p class="out">Пройдите 10 уровней, чтобы открыть бой с боссом.</p></div>' + nodes +
      '<button class="bossb ' + bst + '" data-act="boss"><span class="bport">' + pt(C.boss, '', '', 90) + '</span><span class="bframe"></span>' +
      '<span class="btxt"><b class="out">Босс: ' + B.name + ' · ур. ' + MB.bossLevel(campCh) + '</b><i>' + (bst === 'locked' ? 'Откроется после 10-го уровня' : B.mechText) + '</i></span></button>'+guideHint("campaign");
    applyUILang();
  }

  /* ---------- Подготовка к бою ---------- */
  let prep = null;
  function resumeTrainingPrep() {
    if (skipVkPlayTutorial() || !save.name || !trainingPending() || BV || trainingStarting) return;
    closeModal(); showCampaign(1);
    if (!skipVkPlayTutorial() && window.MBTutorial) window.MBTutorial.retryBattle();
    openPrep({type:'stage',ch:1,st:1});
    toast(T('Незавершённая попытка сохранена. Повторный бой бесплатен.', 'Unfinished attempt saved. Retry at no extra cost.'));
  }
  function openPrep(ctx) {
    prep = ctx;
    const tutorialPrep = !skipVkPlayTutorial() && isTrainingStage(ctx);
    const C = MB.CHAPTERS[ctx.ch - 1];
    if (ctx.type === 'clan') { const info = MB.clanBossInfo(save.clan); ctx.bossName = info.name; ctx.enemies = [{ type: info.art, lvl: info.lvl, displayLvl: info.displayLvl, boss: true, clanBoss: true, hpMax: info.maxHp, hpCur: save.clan.bossHp }]; }
    else ctx.enemies = ctx.type === 'stage' ? MB.stageEnemies(ctx.ch, ctx.st) : ctx.type === 'col' ? MB.coliseumFloor(ctx.f) : MB.bossEnemies(ctx.ch, ctx.type === 'lair' ? MB.LAIR[ctx.diff].lvl : 0);
    save.team = save.team.filter(k => save.unlocked.indexOf(k) >= 0 && !expBusy(k)); if (!save.team.length) save.team = save.unlocked.filter(k=>!expBusy(k)).slice(0,1);
    if (ctx.type === 'col' && (!ctx.hero || save.unlocked.indexOf(ctx.hero) < 0 || expBusy(ctx.hero))) ctx.hero = save.team[0] || save.unlocked.find(k=>!expBusy(k));
    const title = ctx.type === 'clan' ? 'Клановый босс: ' + ctx.bossName : ctx.type === 'col' ? 'Колизей, арена ' + ctx.f : ctx.type === 'stage' ? 'Глава ' + ctx.ch + ', уровень ' + ctx.st : ctx.type === 'boss' ? 'Босс: ' + MB.BOSSES[C.boss].name : 'Логово: ' + MB.BOSSES[C.boss].name + ' (' + MB.LAIR[ctx.diff].name + ')';
    let en = '';
    ctx.enemies.forEach(e => { const d = MB.ENEMIES[e.type] || MB.BOSSES[e.type]; en += '<div class="e">' + pt(e.type, '', '', 56) + '<span>' + d.name + (e.elite ? ' ★' : '') + '<small>ур. ' + (e.displayLvl || e.lvl) + (e.elite ? ' · элитный' : '') + (e.hpMax ? ' · ❤ ' + e.hpCur + '/' + e.hpMax : '') + '</small></span></div>'; });
    const boss = ctx.enemies[0].boss ? '<p class="note" style="margin-top:6px"><b>Особенность босса.</b> ' + (ctx.type === 'clan' ? MB.clanLichDescription(I18N.lang) : MB.BOSSES[ctx.enemies[0].type].mechText) + '</p>' : '';
    // Награды за бой: игрок заранее видит, что получит за первое и повторное прохождение
    let rewHtml = '';
    if (ctx.type === 'clan') {
      const bl = save.clan ? save.clan.bossLvl : 1;
      rewHtml = '<div class="paper" style="margin-top:10px"><b>Награды</b><div class="prew">' +
        '<span class="r">✦ +' + MB.XP.clanFight + ' XP за бой</span>' +
        '<span class="r"><img class="mb-ic" src="assets/ui/clan_coin.webp" alt="">+' + MB.CCOIN.clanFight + ' за бой</span>' +
        '<span class="r">' + ic('spark') + '+1 за каждые 300 урона</span></div>' +
        '<p class="note" style="margin-top:6px">За победу над боссом: ✦ +' + MB.XP.clanKill + ' XP и +' + MB.CCOIN.clanKill + ' монет всем соклановцам, ' + ic('gem') + '+200, ' + ic('ore') + '+200' + ', ' + MB.CHESTS.purple.name + '. Ключ тратится даже при поражении.</p></div>';
    } else {
      const sparkBon = (ctx.type === 'col' ? [ctx.hero] : save.team.slice(0, 3)).reduce((a, kk) => a + (kk ? MB.heroStats(save, kk).sparksBonus : 0), 0) + MB.clanSparksBonus(save);
      const sparkN = (L2, f) => Math.round(MB.sparksFor(L2) * (f ? 2 : 1) * (1 + sparkBon / 100));
      let L, first, minR; const extraFirst = [], rw = []; let note2 = '';
      if (ctx.type === 'stage') { L = MB.stageLevel(ctx.ch, ctx.st); first = (save.progress[ctx.ch] || 0) < ctx.st; minR = 'wood'; }
      else if (ctx.type === 'boss') {
        L = MB.bossLevel(ctx.ch); first = !save.bosses[ctx.ch]; minR = 'blue';
        if (first) { extraFirst.push(ic('ore') + '+' + C.ore, ic('gem') + '+50');
          if (C.unlock) extraFirst.push('<span class="rew-hero" title="Новый герой: ' + heroLoc(C.unlock, 'full') + '">' + pt(C.unlock, '', '', 36) + '</span>');
          if (C.amulet) extraFirst.push('особый амулет'); }
      } else if (ctx.type === 'col') {
        L = MB.coliseumFloor(ctx.f)[0].lvl; first = save.col.best < ctx.f; minR = ctx.f % 5 === 0 ? 'purple' : 'blue';
        if (first) { extraFirst.push(ic('gem') + '+30', ic('ore') + '+' + (20 + ctx.f * 4));
          if (ctx.f === MB.COLISEUM.floors && save.unlocked.indexOf(MB.COLISEUM.reward) < 0) extraFirst.push('<span class="rew-hero" title="Новый герой: ' + heroLoc(MB.COLISEUM.reward, 'full') + '">' + pt(MB.COLISEUM.reward, '', '', 36) + '</span>'); }
      } else {
        const D = MB.LAIR[ctx.diff], lair = MB.lairState(save, now()), oreAmt = MB.lairOreFor(C.boss, ctx.diff);
        L = MB.bossLevel(ctx.ch) + D.lvl; first = false; minR = null;
        rw.push(ic('ore') + '+' + oreAmt);
        if ((lair.diff[C.boss] || 0) <= ctx.diff && ctx.diff < 2) note2 = 'Первая победа откроет сложность «' + MB.LAIR[ctx.diff + 1].name + '». ';
      }
      const xpWin = MB.XP.win + (first && ctx.type === 'stage' ? MB.XP.firstStage : 0) + (first && ctx.type === 'boss' ? MB.XP.firstBoss : 0);
      const rows = ['<span class="r">✦ +' + xpWin + ' XP</span>']
        .concat(ctx.type === 'lair' ? [] : ['<span class="r">' + ic('spark') + '+' + sparkN(L, first) + (first ? ' <small>(первое ×2)</small>' : '') + '</span>'])
        .concat(rw.map(x => '<span class="r">' + x + '</span>'))
        .concat(extraFirst.map(x => '<span class="r first">' + x + '</span>'))
        .concat(minR ? ['<span class="r">' + ART.icon('chest', MB.CHESTS[minR].col) + ' ' + (I18N.lang==='en' && CHEST_EN[minR] ? CHEST_EN[minR] : MB.CHESTS[minR].name) + '</span>'] : []);
      rewHtml = '<div class="paper" style="margin-top:10px"><b>Награды за победу</b>' + (first ? ' <span class="note">— первое прохождение, награды повышены</span>' : '') +
        '<div class="prew">' + rows.join('') + '</div>' +
        '<p class="note" style="margin-top:6px">' + note2 + (ctx.type === 'lair' ? 'Попытка (1 из 5 в неделю) тратится даже при поражении. Награда в Логове — только XP и Руда.' : ctx.type === 'col' ? 'Каждую арену можно пройти только один раз. ' : (first ? 'Повторное прохождение: ✦ +' + MB.XP.win + ' XP, Искры без ×2, сундук тот же. ' : 'Первое прохождение уже получено — награды обычные. ')) + (isTrainingStage(ctx) && (!trainingPending() || save._tutorialAttempt.cost === 0) ? T('Учебный бой бесплатный; опыт начисляется за победу.', 'Tutorial battle is free; XP is awarded for victory.') : 'За поражение: ✦ +' + MB.XP.loss + ' XP.') + '</p></div>';
    }
    let team = '';
    const colDuel = ctx.type === 'col';
    save.unlocked.forEach(k => {
      if (colDuel) {
        const sel = ctx.hero === k;
        team += '<div class="h" data-act="colpick" data-k="' + k + '">' + pt(k, sel ? 'sel' : 'dim', '<b>' + save.heroes[k].lvl + '</b>') + '<br>' + heroLoc(k, 'name') + '</div>';
      } else {
        const i = save.team.indexOf(k);
        team += '<div class="h" data-act="pick" data-k="' + k + '">' + pt(k, i >= 0 ? 'sel' : 'dim', (i >= 0 ? '<i>' + (i + 1) + '</i>' : '') + '<b>' + save.heroes[k].lvl + '</b>') + '<br>' + heroLoc(k, 'name') + '</div>';
      }
    });
    const fightKeys = colDuel ? [ctx.hero] : save.team.slice(0, 3);
    openModal('<div class="panel win' + (tutorialPrep ? ' training-prep' : '') + '" style="position:relative"><button class="x" data-act="close">✕</button><div class="winscroll"' + (tutorialPrep ? ' style="max-height:510px"' : '') + '><h2 class="out">' + title + '</h2>' +
      '<div class="paper"><b>' + (colDuel ? 'Противник' : 'Противники') + '</b><div class="enemyrow" style="margin-top:6px">' + en + '</div>' + boss + '</div>' + rewHtml +
      '<div class="paper" style="margin-top:10px"><b>' + (colDuel ? 'Ваш боец' : 'Ваш отряд') + '</b> <span class="note">' + (colDuel ? '— один герой на дуэль' : '— до 3 героев, номер = место в строю (1 — впереди)') + '</span><div class="teampick">' + team + '</div></div>' +
      (!tutorialPrep ? petPrep() : '') +
      '<p style="text-align:center;font-weight:800;font-size:18px;margin-top:10px">' + (function () { const tp = MB.teamPower(save, fightKeys), rp = MB.recPower(ctx.enemies); if(ctx.type==='clan')return T('Сила отряда: ','Squad power: ')+tp; return (colDuel ? 'Сила бойца: ' : 'Сила отряда: ') + '<span style="color:' + (tp >= rp ? '#8dff8a' : tp >= rp * 0.85 ? '#ffd45e' : '#ff8a7a') + '">' + tp + '</span>' })() + '</p>' +
      (tutorialPrep ? '</div><p class="note" style="margin-top:8px;text-align:center">' + T('Нажмите «В бой!». Затем нажмите на врага для обычной атаки. Первый бой бесплатный.','Tap Fight! Then tap an enemy for a basic attack. The first fight is free.') + '</p>' : '') +
      '<div class="foot" style="margin-top:8px"><button class="btn green" data-act="fight" style="min-width:260px;font-size:24px">В бой! <span class="cost">' + (ctx.type === 'clan' ? '<img src="assets/ui/key_clan.webp" alt="" style="width:26px;height:26px;vertical-align:-6px"> 1 ключ · осталось ' + MB.clanKeys(save) : isTrainingStage(ctx) ? (trainingPending() ? T('Бесплатный повтор','Free retry') : T('Бесплатно','Free')) : ic('energy') + MB.ENERGY.cost) + '</span></button></div>' + (tutorialPrep ? '' : '</div>') + '</div>');
  }

  /* ---------- Бой: подготовка сцены ---------- */
  // строй: передний боец выше и ближе к центру, задний — ниже и у края экрана
  const HX = [0.365, 0.255, 0.14], HY = [0.695, 0.785, 0.875], DS = [0.9, 0.95, 1];
  // свои позиции бойцов (редактор в бою), хранятся отдельно от сохранения: { 'fon_polyana': { h0: [x, y], e1: [x, y] }, 'fon_polyana#boss': {...} }
  const LAYOUT_KEY = 'magicbattle_layout_v1';
  let LAYOUT = {}; try { LAYOUT = JSON.parse(localStorage.getItem(LAYOUT_KEY)) || {}; } catch (e) { LAYOUT = {}; }
  const saveLayout = () => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(LAYOUT)); } catch (e) { /* хранилище недоступно */ } };
  const BOSSPOS = { boss: [0.79, 0.765, 1], m: [[0.60, 0.65, 0.9], [0.915, 0.885, 1]] };   // расстановка в бою с боссом
  function isBattleCleared(ctx) {
    if (!ctx) return false;
    if (ctx.type === 'abyss' || ctx.type === 'clan' || ctx.type === 'ev') return true;
    if (ctx.type === 'stage') return (save.progress[ctx.ch] || 0) >= ctx.st;
    if (ctx.type === 'boss') return !!save.bosses[ctx.ch];
    if (ctx.type === 'col') return !!(save.col && save.col.best >= ctx.f);
    if (ctx.type === 'lair') {
      const C = MB.CHAPTERS[ctx.ch - 1];
      const lair = MB.lairState(save, now());
      return !!C && (lair.diff[C.boss] || 0) > ctx.diff;
    }
    return false;
  }
  // The asset registry declares available files; ART.fx only reports decoded cache entries.
  function dedicatedSkillIcon(u, i) {
    if (i == null) return '';
    const name = 'sk_' + u.key + '_' + (i + 1);
    return ART.FX_NAMES.indexOf(name) >= 0 ? ART.fxUrl(name) : '';
  }
  function preloadSkillIcons(units, onProgress) {
    const urls = new Set();
    units.forEach(u => {
      if (!u.skills) return;
      u.skills.forEach((s, i) => {
        const dedicated = dedicatedSkillIcon(u, i);
        if (dedicated) urls.add(dedicated);
        const FX_ALIAS = { firehammer: 'hammer', buff: 'warcry' };
        let n = s.proj || s.fx;
        if (n && FX_ALIAS[n]) n = FX_ALIAS[n];
        if (n && ART.fx(n)) urls.add('assets/fx/' + n + '.webp');
        if (s.melee) urls.add('assets/ui/w_' + u.key + '.webp');
      });
    });
    let settled=0;
    if(!urls.size&&onProgress)onProgress(1);
    return Promise.all(Array.from(urls).map(src => new Promise(resolve => {
      const img = new Image();
      let finished=false;
      const done = () => {
        if(finished)return;finished=true;clearTimeout(timer);img.onload=img.onerror=null;
        settled++;if(onProgress)onProgress(settled/urls.size);resolve();
      };
      const timer = setTimeout(done, 4000);
      img.onload = img.onerror = done;
      img.src = src;
      if (img.complete) done();
    })));
  }
  const bossJournalKey = () => 'mb_boss_v2_'+save.playerId;
  function bossJournal(){try{return JSON.parse(localStorage.getItem(bossJournalKey()))||null;}catch(e){return null;}}
  function setBossJournal(v){if(sessionBlocked())return;if(v)localStorage.setItem(bossJournalKey(),JSON.stringify(v));else localStorage.removeItem(bossJournalKey());}
  const bossUuid=()=>window.crypto.randomUUID ? window.crypto.randomUUID() : Array.from(window.crypto.getRandomValues(new Uint8Array(16)),(v,i)=>(i===4||i===6||i===8||i===10?'-':'')+v.toString(16).padStart(2,'0')).join('');
  let bossBusy=false;
  async function bossRequest(path,payload){const pid=save.playerId;const r=await MB.net.api('POST',path,{...payload,protocol:MB.CLAN_PROTOCOL,playerId:pid},{timeoutMs:40000,retries:0});if(save.playerId!==pid)throw Error('account_changed');return r;}
  function acceptBossResponse(r){const prefs=Object.fromEntries(['auto','speed','musicMuted','musicVol','sfxVol','sfxMuted','lang'].map(k=>[k,save[k]]));if(!r?.save?.data||(r.save.data.playerId&&r.save.data.playerId!==save.playerId)||!applyRemoteSave(r.save.data,'boss'))throw Error('boss_save_missing');Object.assign(save,prefs);MB.net.cloud.acceptBoss(r.save);if(r.clan)MB.net.applySnapshot(save,r.clan);persist();}
  async function recoverBossPending(){
    const j=bossJournal();if(!j||!['finish','buy'].includes(j.phase))return true;
    const r=await bossRequest(j.phase==='buy'?'/boss/key':'/clans/'+enc(j.clanId)+'/battle',j.payload);
    acceptBossResponse(r);setBossJournal(null);return true;
  }
  async function secureBossStart(ctx){
    if(bossBusy)return;bossBusy=true;const pid=save.playerId;
    try{
      const pending=bossJournal();
      if(!await MB.net.cloud.lockBoss(!pending?.phase||pending.phase==='active'))throw Error('cloud_sync_required');
      await recoverBossPending();
      if(save.playerId!==pid)throw Error('account_changed');
      const j=bossJournal(), id=j?.payload?.sessionId||bossUuid(),clanId=save.clan.id;
      setBossJournal({phase:'start',clanId,payload:{sessionId:id}});
      const r=await bossRequest('/clans/'+enc(clanId)+'/battle-start',{sessionId:id});
      acceptBossResponse(r);setBossJournal({phase:'active',clanId,payload:{sessionId:r.session.id}});
      ctx.session=r.session;ctx.bossHp0=r.session.units.find(u=>u.id==='e0').hp;
      startBattle(ctx);
      if(r.session.protocol===2)toast(T('Продолжение прежнего боя: старый баланс.','Resuming previous battle: previous balance.'));
    }catch(e){if(e.status===400||['boss_defeated','clan_cooldown','session_finished','not_member'].includes(e.code))setBossJournal(null);MB.net.cloud.unlockBoss();toast(errText(e));}
    finally{bossBusy=false;}
  }
  async function secureBossRecover(){
    if(bossBusy)return;bossBusy=true;
    try{if(!await MB.net.cloud.lockBoss(false))throw Error('cloud_sync_required');await recoverBossPending();showClanHall();toast(T('Результат восстановлен','Result recovered'));}
    catch(e){if(e.code==='session_missing'||e.code==='invalid_battle_result'){const j=bossJournal();if(j?.phase==='finish')setBossJournal(e.code==='session_missing'?null:{phase:'active',clanId:j.clanId,payload:{sessionId:j.payload.sessionId}});}toast(errText(e));}
    finally{MB.net.cloud.unlockBoss();bossBusy=false;}
  }
  async function secureBossBuy(){
    if(bossBusy)return;bossBusy=true;
    try{
      const j=bossJournal();if(!await MB.net.cloud.lockBoss(!j))throw Error('cloud_sync_required');
      if(j?.phase==='buy'){await recoverBossPending();showShop();return;}
      if(j?.phase==='finish')await recoverBossPending();
      if(bossJournal())throw Error('boss_active');
      const payload={sessionId:bossUuid()};setBossJournal({phase:'buy',payload});
      const r=await bossRequest('/boss/key',payload);acceptBossResponse(r);setBossJournal(null);showShop();toast('Ключ кланового босса куплен!');
    }catch(e){if(e.status===400)setBossJournal(null);toast(errText(e));}
    finally{MB.net.cloud.unlockBoss();bossBusy=false;}
  }
  function startBattle(ctx) {
    closeModal(true);
    if (ctx && ctx.type === 'lair') {
      const lair = MB.lairState(save, now());
      lair.used = (lair.used || 0) + 1;
    }
    persist();
    const fighters = ctx.type === 'abyss' ? ctx.fighters : ctx.type === 'col' ? [ctx.hero || save.unlocked[0]] : save.team.slice(0, 3);
    const recovered=ctx.type==='abyss'?AB.restore(save):null;
    const C = MB.CHAPTERS[ctx.ch - 1], b = recovered?recovered.b:ctx.type === 'ev' ? MB.createEventBattle(save, ctx.run) : ctx.session ? MB.clanSessionBattle(ctx.session) : MB.createBattle(save, fighters, ctx.enemies);
    if(ctx.type==='abyss')ctx=recovered.ctx;
    if(ctx.training)b.pet=null; // keep first tutorial flow unchanged
    const loadingScreen=window.MBLoadingArt.show(ui,'battle',T('Подготовка боя…','Preparing battle…'));
    let iconProgress=0,artProgress=0;
    // Show completion only when both actual preparation and the viewing interval have finished.
    const battleLoadProgress=()=>window.MBLoadingArt.update(loadingScreen,Math.min(iconProgress,artProgress)===1?1:Math.min(.99,iconProgress,artProgress));
    return Promise.all([
      preloadSkillIcons(b.units,p=>{iconProgress=p;battleLoadProgress();}),
      window.MBLoadingArt.waitForBattleArt(loadingScreen,p=>{artProgress=p;battleLoadProgress();})
    ]).then(async () => {
      // The session overlay remains authoritative during the new viewing interval.
      while (sessionBlocked() && activeSession?.state?.status==='uncertain') await new Promise(resolve=>setTimeout(resolve,200));
      if (sessionBlocked()) return;
      if (ctx.training && (!trainingStarting || trainingOwner !== ctx || save._tutorialAttempt?.id !== ctx.trainingId)) { if (trainingOwner === ctx) { trainingStarting = false; trainingOwner = null; } return; }
      const BGS = MB.CHAPTERS.map(c => c.bg);
      const cleared = isBattleCleared(ctx);
      const bv = { actions: [], b: b, ctx: ctx, units: {}, fx: [], sfx: [], floats: [], projs: [], current: null, pick: null, sel: 0, shake: 0, dim: 0, waiting: null, cleared: cleared, auto: ctx.type==='abyss'?true:cleared ? !!save.auto : false, startMs: Date.now(), resultReady: false, skipping: false };
      if(recovered){bv.abyssTurn=recovered.turn;bv.abyssCleared=recovered.summary?.cleared||0;bv.abyssLoot=recovered.summary;}
      const bossFight = b.units.some(u => u.boss); let mi = 0;
      SFX.play('battle_start', 0.78);
      if (bossFight) setTimeout(() => SFX.play('boss_intro', 0.82), 260);
      const layKey = (ctx.type === 'col' ? 'fon_coliseum' : ctx.type === 'clan' ? 'fon_lich' : ctx.type === 'abyss' ? 'fon_abyss' : C.bg) + (bossFight ? '#boss' : '');
      b.units.forEach(u => {
        const idle = ART.sprite(u.key, 'idle'), hero = u.side === 'hero';
        let px = (hero ? HX[u.slot] : 1 - HX[u.slot]), py = HY[u.slot], ds = DS[u.slot];
        let slotKey = (hero ? 'h' : 'e') + u.slot;
        if (!hero && bossFight) { slotKey = u.boss ? 'b' : 'm' + mi; const p = u.boss ? BOSSPOS.boss : BOSSPOS.m[mi++]; px = p[0]; py = p[1]; ds = p[2]; }
        const own = (LAYOUT[layKey] || {})[slotKey]; if (own) { px = own[0]; py = own[1]; }
        u.slotKey = slotKey;
        const th = (hero ? 185 * ART.skinScale(u.key) : u.boss ? 280 * (u.def0.size || 1) : (u.elite ? 190 : 170) * (u.def0.size || 1)) * ds;
        bv.units[u.id] = { u: u, x: px * W, y: py * H, ...ART.idleLayout(u.key, idle, th), pose: 'idle', ox: 0, oy: 0, alpha: 1, shakeT: -999, ph: Math.random() * 6,
          hp: u.hp, maxHp: u.maxHp, shield: recovered?Math.max(u.shield||0,u.petShield||0):0, st: recovered?Object.keys(u.st||{}):[], alive: recovered?u.alive:true, reviveUsed:!!u.reviveUsed, turnN: 0 };
        if(recovered){const d=bv.units[u.id];if(!u.alive){d.pose='defeat';if(u.side==='enemy')d.alpha=0;}if(u.st?.burn)d.burn={stacks:u.st.burn.stacks,dur:u.st.burn.dur};}
      });
      bv.layKey = layKey; BV = bv; scene = { mode: 'battle', bg: ctx.type === 'col' ? 'fon_coliseum' : ctx.type === 'clan' ? 'fon_lich' : ctx.type === 'abyss' ? 'fon_abyss' : C.bg }; clock.speed = normalizeBattleSpeed(save.speed);
      MUSIC.sync('battle');
      if (ctx.training) {
        bv.training = true; trainingStarting = false; bv.trainingIdle = 0;
        // Не считаем паузу игрока, скрытую вкладку и открытые настройки зависанием.
        bv.trainingWatch = setInterval(() => {
          if (BV !== bv || bv.trainingCommitted) { clearInterval(bv.trainingWatch); return; }
          if (document.hidden || modal.classList.contains('on') || bv.waiting) { bv.trainingIdle = 0; return; }
          if (++bv.trainingIdle >= 30) recoverTraining(ctx, new Error('training turn watchdog'), bv);
        }, 1000);
      }
      renderHud();
      if(ctx.type==='abyss')return abyssLoop(bv).catch(e=>{console.error(e);if(BV===bv)abyssPause(bv);});
      return battleLoop(bv);
    });
  }
  function renderHud() {
    const c = BV.ctx;
    let title;
    if (c.type === 'ev') { const run = BV.b.ev; title = (run.test ? T('ТЕСТ Бурум · волна ', 'TEST Burum · wave ') : T('Ледяной штурм · волна ', 'Ice Assault · wave ')) + run.wave + '/' + MB.EVENT.waves + ' · ' + T('очки ', 'pts ') + MB.eventPoints(run.cleared) + (MB.eventReserve(run) ? ' · ' + T('запас: ', 'reserve: ') + MB.eventReserve(run) : ''); }
    else if (c.type === 'abyss') title = 'Бездна · глубина '+c.depth+'/100'+(c.depth%10===0?' · Босс':'');
    else if (c.type === 'clan') title = T('Клановый босс: ', 'Clan boss: ') + c.bossName;
    else if (c.type === 'col') title = T('Колизей · арена ', 'Coliseum · arena ') + c.f;
    else if (c.type === 'stage') title = T('Глава ', 'Chapter ') + c.ch + T(' · уровень ', ' · stage ') + c.st;
    else if (c.type === 'boss') title = T('Босс главы ', 'Chapter boss ') + c.ch;
    else title = T('Логово · ', 'Lair · ') + (I18N.lang === 'en' ? (LAIR_EN[c.diff] || MB.LAIR[c.diff].name) : MB.LAIR[c.diff].name);
    const autoDis = BV.cleared ? '' : ' disabled title="' + t('after_clear') + '"';
    const resDis = c.type === 'abyss' ? ' disabled title="Завершите бой"' : c.type === 'clan' ? ' disabled title="' + T('Недоступно в бою с Личем', 'Unavailable in Lich battle') + '"' : c.type === 'ev' ? ' disabled title="' + T('Недоступно в событии', 'Unavailable in event') + '"' : (BV.cleared && BV.resultReady) ? '' : ' disabled title="' + (BV.cleared ? T('Станет доступно через 5 сек. боя', 'Available after 5 sec of battle') : t('after_clear')) + '"';
    ui.innerHTML = '<div class="bhud' + (BV.training ? ' training-battle' : '') + '"><div class="bleft"><button class="btn small red" data-act="flee">' + t('flee') + '</button><b class="out">' + title + '</b></div>' +
      '<div class="queue" id="queue"></div><div class="bright"><button class="settings-gear" data-act="settings" title="' + t('settings') + '"><img src="assets/ui/set_gear.png" alt=""></button><button class="btn small tog ' + (BV.auto ? 'on' : '') + '" data-act="auto"' + autoDis + '>' + T('АВТО', 'AUTO') + '</button><button class="btn small tog ' + (clock.speed > 1 ? 'on' : '') + '" data-act="speed" title="' + battleSpeedTitle(clock.speed) + '" aria-label="' + battleSpeedTitle(clock.speed) + '">' + battleSpeedLabel(clock.speed) + '</button><button class="btn small gold" id="btn-result" data-act="skipresult"' + resDis + '>' + T('Результат', 'Result') + '</button></div>' +
      '<div class="hint" id="hint" style="display:none"></div><div class="actions" id="actions"></div></div>';
    applyUILang();
  }
  function renderQueue(cur) {
    const q = $('#queue'); if (!q || !BV) return;
    const ids = [cur.id].concat(MB.peekQueue(BV.b)).slice(0, 8);
    q.innerHTML = (BV.b.clanBoss ? '<span>' + T('Раунд ', 'Round ') + BV.b.round + '/100 · ' + T('Ярость ', 'Rage ') + '+' + Math.round((MB.clanRageMultiplier(BV.b.round)-1)*100) + '%</span>' : '') + '<span>' + T('Ход:', 'Turn:') + '</span>' + ids.map(id => { const u = MB.unit(BV.b, id); return pt(u.key, u.side, '', id === ids[0] && ids.indexOf(id) === 0 && u.id === cur.id ? 56 : 42); }).join('');
  }
  // Иконка навыка: картинка снаряда/эффекта из assets/fx, для рукопашных — оружие героя
  function skillIcon(s, u, i) {
    const dedicated = dedicatedSkillIcon(u, i);
    if (dedicated) return '<img class="act-ic" src="' + dedicated + '" alt="">';
    const FX_ALIAS = { firehammer: 'hammer', buff: 'warcry' };
    let n = s.proj || s.fx;
    if (n && FX_ALIAS[n]) n = FX_ALIAS[n];
    if (n && ART.fx(n)) return '<img class="act-ic" src="assets/fx/' + n + '.webp" alt="">';
    if (s.melee) return '<img class="act-ic" src="assets/ui/w_' + u.key + '.webp" alt="">';
    return ic('power');
  }
  function renderActions(u) {
    const a = $('#actions'), h = $('#hint'); if (!a || !h) return;
    if (!u || !BV || !u.skills.length) {
      a.textContent = ''; a.dataset.expected = '0'; a._skillMarkup = null;
      h.style.display = 'none'; h.textContent = ''; return;
    }
    const items = u.skills.map((s, i) => {
      const sn = (u.side === 'hero') ? skillLoc(u.key, i, 'name') : s.name;
      const sd = (u.side === 'hero') ? skillLoc(u.key, i, 'desc') : s.desc;
      return '<button type="button" class="act' + (i ? ' sp' + i : '') + (u.cds[i] > 0 ? ' cd' : '') + '" data-act="skill" data-i="' + i + '" title="' + esc(sn + ' — ' + sd) + '">' + skillIcon(s, u, i) + '<b>' + esc(sn) + '</b>' +
        (u.cds[i] > 0 ? '<span class="cdn out">' + u.cds[i] + '</span>' : '') + '</button>';
    }).join('');
    // On selection changes, keep the same DOM nodes and update only selection.
    // Recreate buttons if the unit/skills/cooldowns change or nodes were lost.
    a.dataset.expected = String(u.skills.length);
    if (a._skillMarkup !== items || a.children.length !== u.skills.length) {
      a.innerHTML = items; a._skillMarkup = items;
    }
    Array.from(a.children).forEach((el, i) => el.classList.toggle('sel', BV.sel === i));
    const s = u.skills[BV.sel] || u.skills[0];
    h.style.display = BV.training && !skipVkPlayTutorial() ? 'flex' : 'block';
    const uname = unitName(u);
    const instruction = uname + ': ' + (s.target === 'enemy' ? T('нажмите на врага', 'tap an enemy') : s.target === 'ally' ? T('нажмите на союзника', 'tap an ally') : s.target==='fallen'?T('выберите павшего союзника','select a fallen ally'):T('нажмите кнопку ещё раз', 'tap the button again'));
    h.textContent = instruction;
    if(s.target==='fallen')MB.fallenAllies(BV.b,u).forEach(t=>{const btn=document.createElement('button');btn.className='btn small revive-target';btn.dataset.act='revivetarget';btn.dataset.id=t.id;btn.textContent=unitName(t);h.appendChild(btn);});
    if (BV.training) {
      const help = document.createElement('button'); help.className = 'btn small green training-move'; help.dataset.act = 'trainingmove'; help.type = 'button';
      help.textContent = T('Помочь с ходом','Help with turn');
      h.appendChild(help);
      const note = document.createElement('span'); note.className = 'training-note';
      note.textContent = T('Обычная атака автоматически через 0:20','Basic attack in 0:20');
      h.appendChild(note);
    }
  }

  /* ---------- Бой: цикл ---------- */
  function applySnap(d, s) { const reborn=!!s.reviveUsed&&!d.reviveUsed&&s.alive;d.reviveUsed=!!s.reviveUsed; d.hp = s.hp; d.shield = s.shield; d.st = s.st; d.burn = s.burn || null; if(s.alive&&!d.alive){d.alive=true;d.pose='idle';d.alpha=1;d.ox=0;d.oy=0;} if (!s.alive && d.alive) { d.alive = false; d.pose = 'defeat'; if (d.u.boss) SFX.play('boss_defeat', 0.86); else if (d.u.side === 'enemy') SFX.play('enemy_defeat', 0.74); else SFX.play('unit_defeat', 0.76); if (d.u.side === 'enemy') { sleep(700).then(() => {if(!d.alive)tween(d, 'alpha', 0, 600);}); } } if(reborn){
    d.alive=true;d.alpha=1;d.pose='defeat';
    floatText(d,'Возрождение Бездны','#f3b4ff',30,-25);
    SFX.play('cast_magic',.8);burst(d.x,d.y-d.h*.45,'#c664ff',30,true);
    sfx('warcry',d.x,d.y+10,d.w*1.25,850,{bottom:true,glow:'#d88aff',sy:.65});
    sleep(420).then(()=>{if(d.alive&&d.pose==='defeat'){d.pose='idle';floatText(d,'+'+s.hp+' HP','#e2a2ff',28);}});
  }return reborn; }
  function abyssDamagePose(d) { if (!d.alive||d.pose==='defeat' || !(d.u?.def0?.abyssSkill || d.u?.def0?.abyssOnly)) return; d.pose = 'hit'; sleep(380).then(() => { if (d.alive && d.pose === 'hit') d.pose = 'idle'; }); }
  function floatText(d, text, color, size, dy) { if (!BV) return; BV.floats.push({ x: d.x + (Math.random() * 30 - 15), y: d.y - d.h - 10 + (dy || 0), text: text, color: color, size: size || 30, t0: clock.t }); }
  // картинка-эффект: o.bottom — привязка к ногам, o.glow — цвет ореола, o.rise — всплывает вверх
  function sfx(name, x, y, w, ms, o) { if (!BV || !ART.fx(name)) return false; BV.sfx.push(Object.assign({ name: name, x: x, y: y, w: w, ms: ms, t0: clock.t }, o || {})); return true; }
  function statusFx(d, st) {
    if (st === 'poison') sfx('poison', d.x, d.y - d.h * 0.55, Math.min(200, Math.max(140, d.w * 0.8)), 900, { glow: '#7dff5a', rise: 24 });
    else if (st === 'burn') { burst(d.x, d.y-d.h*.48, '#ff7628', 12, true); burst(d.x, d.y-d.h*.6, '#ffd36e', 7); }
    else if (st === 'freeze') sfx('freeze', d.x, d.y + 10, d.w * 1.15, 750, { bottom: true, glow: '#9fe4ff' });
    else if (st === 'curse') sfx('curse', d.x, d.y - d.h * 0.55, 120, 1000, { glow: '#7dff7a', rise: 30 });
  }
  function burst(x, y, color, n, big) {
    if (!BV) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (big ? 0.34 : 0.2) * (0.4 + Math.random()); BV.fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.12, r: 4 + Math.random() * (big ? 9 : 5), color: color, t0: clock.t, ms: 420 + Math.random() * 300 }); }
    BV.fx.push({ ring: true, x: x, y: y, color: color, t0: clock.t, ms: 380, R: big ? 120 : 70 });
  }
  async function playPetEvent(bv,e){
    const def=MB.PETS[e.key];if(!def)return;
    const q=$('#queue');if(q)q.innerHTML='<span class="pet-queue"><img src="assets/pets/'+e.key+'-'+(e.mass?2:1)+'.webp" alt="">'+petTitle(e.key)+' · '+(I18N.lang==='en'?def.skillsEn:def.skills)[+e.mass]+'</span>';
    bv.petCast=clock.t;burst(97,270,def.color,e.mass?16:9,e.mass);SFX.play(def.role==='heal'?'heal':def.role==='shield'?'block':'hit_crit',0.55);
    await sleep(220);if(BV!==bv||bv.skipping)return;
    for(const r of e.results){
      const d=bv.units[r.id];if(!d)continue;applySnap(d,r.snap);
      if(r.kind==='expire')continue;
      const col=def.color,text=r.kind==='hit'?'-'+r.amt+(r.absorbed?' · '+T('щит ','shield ')+r.absorbed:''):(r.kind==='shield'?'🛡 +':'+')+r.amt;
      floatText(d,text,col,e.mass?26:30);
      if(r.kind==='hit'){d.shakeT=clock.t;abyssDamagePose(d);}
      sfx(r.kind==='heal'?'heal':r.kind==='shield'?'shield':'firehammer',d.x,d.y-d.h*.5,120,600,{glow:col});burst(d.x,d.y-d.h*.55,col,e.mass?12:7,e.mass);
    }
    await sleep(e.mass?620:400);
  }
  async function playAbyssInfection(bv,events){
    bv.banner={text:'',sub:'−'+Math.round(bv.b.abyssInfection*100)+'% максимального здоровья',color:'#e4a8ff',t0:clock.t,ms:720};
    for(const e of events){
      const d=bv.units[e.id];if(!d)continue;
      applySnap(d,e.snap);floatText(d,'−'+e.dmg,'#e6a1ff',30);
      if(d.alive){d.shakeT=clock.t;d.pose='hit';sleep(350).then(()=>{if(d.alive&&d.pose==='hit')d.pose='idle';});}
      burst(d.x,d.y-d.h*.48,'#bb5cff',12,true);
    }
    await sleep(740);
  }
  async function playTurnEvents(bv, evs) {
    for (const e of evs) {
      const d = bv.units[e.id];
      if (e.t === 'tick') {
        applySnap(d, e.snap); abyssDamagePose(d);
        if(e.effect==='burn'){
          floatText(d,'-'+e.dmg,'#ff9b43',30);
          if(e.absorbed)floatText(d,T('щит ','shield ')+e.absorbed,'#7fd6ff',18,26);
          statusFx(d,'burn');
        }else{
          floatText(d, '-' + e.dmg, '#7dff7a', 28);
          if (!sfx('poison', d.x, d.y - d.h * 0.45, 140, 650, { glow: '#7dff5a' })) burst(d.x, d.y - d.h / 2, '#5fd35f', 8);
        }
        await sleep(420);
      }
      else if (e.t === 'heal') { applySnap(d, e.snap); floatText(d, '+' + e.amt, '#8dff8a', 24); SFX.play('heal', 0.72); await sleep(200); }
      else if (e.t === 'skip') { applySnap(d, e.snap); const fz = e.why !== 'stun'; floatText(d, fz ? T('Заморожен!', 'Frozen!') : T('Оглушён!', 'Stunned!'), fz ? '#9fe4ff' : '#ffe066', 24); if (fz || !sfx('stun', d.x, d.y - d.h * 0.92, Math.max(90, d.w * 0.55), 900, { glow: '#ffe066' })) burst(d.x, d.y - d.h / 2, fz ? '#9fe4ff' : '#ffe066', 10); await sleep(520); }
    }
  }
  const PROJ_COLOR = {celestia_light:'#ffe4a0', abyss_rock:'#dd70ff', orb: '#b06cff', wave: '#ffd45e', arrow: '#ff7a2a', ice: '#9fe4ff', snowball: '#9fe4ff', flask: '#6fe36a', spore: '#9be86a', orbg: '#7dff7a', web: '#e8e8e8', firehammer: '#ff8a2a', axe_gold: '#ffd23a', lich_orb: '#7dff5a', lich_vortex: '#7dff5a' };
  const FX_COLOR = { abyss_meteor: '#bd6afa', abyss_ray: '#d086ff', slam: '#ffd45e', buff: '#ff9d3c', shield: '#7fd6ff', heal: '#8dff8a', poison: '#5fd35f', curse: '#b06cff' };
  // Unique Abyss attacks share the live renderer and the offline effect preview.
  const AVFX = window.MBAbyssVfx;
  // Луч небес — точка на наконечнике посоха в геометрии текущей позы, а не в центре героя.
  function celestiaBeamOrigin(a) {
    const s = ART.sprite(a.u.key, a.pose, a.turnN), r = ART.spriteRect(s, a.k, 1);
    return {x: a.x + (a.ox || 0) + r.x + r.w * s.muzzleX,
      y: a.y + (a.oy || 0) + r.y + r.h * s.muzzleY};
  }
  async function playCast(bv, ev) {
    const a = bv.units[ev.id], sk = ev.skill, hero = a.u.side === 'hero', dir = hero ? 1 : -1;
    a.turnN++; a.pose = hero ? (sk.pose || 'throw') : (sk.pose || 'attack');
    if (sk.rage) { burst(a.x, a.y - a.h / 2, '#ff2d2d', 20, true); bv.shake = clock.t; SFX.play('hit_crit', 0.8); }
    if (sk.special || ev.friendly || sk.big) {
      let sn = sk.name;
      if (a.u.side === 'hero' && a.u.skills) {
        const si = a.u.skills.findIndex(x => x === sk || (x && x.name === sk.name));
        if (si >= 0) sn = skillLoc(a.u.key, si, 'name') || sk.name;
      }
      floatText(a, sn, '#ffe9a8', 24, -26);
    }
    await sleep(260); if (BV !== bv) return;
    const targets = ev.targets.map(id => bv.units[id]).filter(Boolean);
    const abyssSpecial = AVFX.isSpecial(sk.fx);
    if (sk.fx === 'abyss_meteor' && targets.length) {
      // Jump, then the rocks enter from above; impact and actual damage coincide.
      await tween(a, 'oy', -AVFX.timing.jumpHeight, AVFX.timing.jumpUp);
      if(BV!==bv||bv.skipping)return;
      bv.sfx.push(...AVFX.launch(sk.fx,a,targets,clock.t));
      await Promise.all([tween(a, 'oy', 0, AVFX.timing.jumpDown),sleep(AVFX.timing.meteorFlight)]);
      if(BV!==bv||bv.skipping)return;
      bv.shake=clock.t;
    }
    else if (sk.fx === 'abyss_ray' && targets.length) {
      bv.sfx.push(...AVFX.launch(sk.fx,a,targets,clock.t));
      SFX.play('cast_magic',.68);
      await sleep(AVFX.timing.rayHit);
      if(BV!==bv||bv.skipping)return;
    }
    else if (sk.breath && targets[0]) {
      const t = targets[0], lunge = Math.max(60, (Math.abs(t.x - a.x) - a.w * 0.4 - t.w * 0.5) * 0.35);
      await tween(a, 'ox', a.ox + dir * lunge, 240); if (BV !== bv) return;
      sfx('dragon_breath', a.x + a.ox + dir * a.w * 0.42, a.y - a.h * 0.62, Math.min(a.h * 0.85, 250), 640, { beam: true, x1: t.x - dir * t.w * 0.05, y1: t.y - t.h * 0.5, glow: '#9fe4ff', a: 0.97 });
      await sleep(430);
    }
    else if (sk.melee && targets[0]) { const t = targets[0]; await tween(a, 'ox', t.x - a.x - dir * (t.w * 0.35 + a.w * 0.3), 230); if (a.u && a.u.key === 'minotaur' && a.alive) a.pose = 'idle'; }
    else if (hero && a.u.key === 'celestia' && sk.proj === 'celestia_light' && a.pose === 'throw' && targets.length) {
      // Та же задержка урона, что у обычного снаряда; хвост луча затухает после попадания.
      if (bv.skipping) return;
      const o = celestiaBeamOrigin(a);
      targets.forEach(t => bv.projs.push({type:'celestia_beam',x0:o.x,y0:o.y,
        x1:t.x+(t.ox||0),y1:t.y+(t.oy||0)-t.h*.5,t0:clock.t,ms:520,hitAt:360}));
      await sleep(360);
      if (BV !== bv || bv.skipping) return;
    }
    else if (sk.proj) {
      const pr = sk.proj === 'axe' && a.u.key === 'viking' && ART.heroArt && ART.heroArt.viking ? 'axe_gold' : sk.proj;   // золотая секира при золотом облике Торвальда
      targets.forEach(t => bv.projs.push({ type: pr, big: sk.big, x0: a.x + dir * a.w * 0.3, y0: a.y - a.h * 0.6, x1: t.x, y1: t.y - t.h * 0.5, t0: clock.t, ms: 360, dir: dir }));
      await sleep(360);
    } else if (sk.fx === 'slam') { await tween(a, 'oy', -70, 160); await tween(a, 'oy', 0, 110); bv.shake = clock.t; sfx('slam', a.x + 40, a.y + 8, a.w * 1.6, 650, { bottom: true }); }
    if (BV !== bv) return;
    // применить результаты
    ev.results.forEach(r => {
      const d = bv.units[r.id]; if (!d) return;
      if (r.kind === 'hit') {
        if(abyssSpecial)bv.sfx.push(AVFX.impact(d,sk.fx,clock.t,r.dodge));
        if (r.dodge) { floatText(d, 'Уворот!', '#bfe6ff', 24); SFX.play('hit_miss', 0.72); }
        else {
          floatText(d, (r.crit ? r.dmg + '!' : '' + r.dmg), r.crit ? '#ffcf3a' : '#ffffff', r.crit ? 44 : 30);
          if (r.absorbed) floatText(d, 'щит', '#7fd6ff', 18, 26);
          if (r.block) { floatText(d, 'Блок', '#d0d6dd', 20, 26); SFX.play('block', 0.76); }
          if (r.crit) SFX.play('hit_crit', 0.82);
          else SFX.heroAttack(a, sk, r);
          if (r.extra) floatText(a, 'Доп. атака!', '#ffb86b', 22, -26);
          const big = r.crit || sk.big || sk.fx === 'slam';
          if (sk.fx === 'slam') sfx('slam', d.x, d.y + 8, Math.min(d.w * 1.1, 260), 650, { bottom: true });
          if (abyssSpecial) burst(d.x, d.y-d.h*.48, '#c46bff', r.crit?11:7, false);
          else if (!sfx(r.crit ? 'crit' : 'hit', d.x + (Math.random() * 20 - 10), d.y - d.h * 0.5, r.crit ? 175 : big ? 135 : 105, r.crit ? 520 : 380, r.crit ? { glow: '#ffd23a' } : {}))
            burst(d.x, d.y - d.h / 2, r.crit ? '#ffcf3a' : (PROJ_COLOR[sk.proj] || FX_COLOR[sk.fx] || '#ffffff'), r.crit ? 16 : 9, big);
          else burst(d.x, d.y - d.h / 2, r.crit ? '#ffcf3a' : (PROJ_COLOR[sk.proj] || FX_COLOR[sk.fx] || '#ffffff'), r.crit ? 8 : 4, false);
          d.shakeT = clock.t; if (r.crit || sk.big) bv.shake = clock.t;
          if (r.status) { floatText(d, statusName(r.status)+(r.status==='burn'&&r.snap.burn?' ×'+r.snap.burn.stacks:''), MB.STATUS[r.status].color, 20, 30); statusFx(d, r.status); }
          if (r.steal) { const s = bv.units[r.steal.id]; applySnap(s, r.steal.snap); floatText(s, '+' + r.steal.amt, '#8dff8a', 22); }
        }
        const wasAlive = d.alive; const reborn=applySnap(d, r.snap);
        if (d.alive && !r.dodge && !reborn) { d.pose = 'hit'; sleep(380).then(() => { if (d.alive && d.pose === 'hit') d.pose = 'idle'; }); }
        if (wasAlive && !d.alive) burst(d.x, d.y - d.h / 2, '#ffffff', 14, true);
      } else if (r.kind === 'heal' && r.blocked) {
        applySnap(d, r.snap); floatText(d, T('Лечение запрещено', 'Healing blocked'), '#c9a0ff', 22); burst(d.x, d.y - d.h / 2, '#c9a0ff', 6);
      } else {
        applySnap(d, r.snap);
        const col = r.kind === 'heal' ? FX_COLOR.heal : r.kind === 'shield' ? FX_COLOR.shield : FX_COLOR[sk.fx] || '#ffd45e';
        let shown = false;
        if(r.kind==='revive'){shown=sfx('heal',d.x,d.y+6,150,950,{bottom:true,glow:'#ffe8a3',rise:55});SFX.play('heal',0.8);burst(d.x,d.y-d.h*.45,'#ffe8a3',22,true);}
        else if (r.kind === 'heal') { shown = sfx('heal', d.x, d.y + 6, Math.min(d.w * 0.5, 110), 900, { bottom: true, glow: '#8dff8a', rise: 30, a: 0.7 }); SFX.play('heal', 0.74); }
        else if (r.kind === 'shield') shown = sfx('shield', d.x, d.y - d.h * 0.48, d.h * 1.05, 800, { glow: '#ffd45e' });
        else if (r.status === 'poison' || r.status === 'burn' || r.status === 'curse' || r.status === 'freeze') { statusFx(d, r.status); shown = true; }
        else if (r.status === 'warcry') shown = sfx('warcry', d.x, d.y + 14, Math.max(160, d.w * 1.2), 900, { bottom: true, sy: 0.45, glow: '#ff9d3c' });
        burst(d.x, d.y - d.h / 2, col, shown ? 4 : 10);
        if(r.kind==='revive')floatText(d,'Воскрешение +'+r.amt,'#ffe8a3',28);
        else if (r.kind === 'heal') floatText(d, '+' + r.amt, '#8dff8a', 28);
        else if (r.kind === 'shield') floatText(d, 'Щит +' + r.amt, '#7fd6ff', 22);
        else if (r.status) floatText(d, statusName(r.status), MB.STATUS[r.status].color, 22);
        else floatText(d, 'Не подействовало', '#cccccc', 18);
      }
    });
    await sleep(sk.breath ? 240 : sk.melee ? 180 : 420);
    if (sk.melee || sk.breath) await tween(a, 'ox', 0, sk.breath ? 300 : 220);
    applySnap(a, ev.self); if (a.alive) a.pose = 'idle';
    await sleep(120);
  }
  function playerChoice(bv, u) {
    return new Promise(res => {
      bv.sel = 0; bv.current = u.id;
      let doneOnce = false, timer = 0, seconds = 20;
      const setPick = () => { const s = u.skills[bv.sel]; bv.pick = s.target === 'enemy' ? 'enemy' : s.target === 'ally' ? 'hero' : s.target==='fallen'?'fallen':null; renderActions(u); };
      function basic() {
        const enemy = MB.alive(bv.b, 'enemy')[0];
        if (enemy && u.skills[0].target === 'enemy' && !u.cds[0]) return done({si:0,target:enemy.id});
        return done(MB.autoChoose(bv.b,u));
      }
      bv.waiting = {
        skill: i => { if ((bv.training&&!skipVkPlayTutorial()&&save._guideV2===true&&!(save.progress[1]>0)&&i!==0)||!u.skills[i] || u.cds[i] > 0) return; seconds = 20; const s = u.skills[i]; if(s.revive&&!MB.fallenAllies(bv.b,u).length)return; if (bv.sel === i && s.target !== 'enemy' && s.target !== 'ally' && s.target!=='fallen') return done({ si: i }); bv.sel = i;
          if (s.target === 'enemy' && MB.alive(bv.b, 'enemy').length === 1 && i > 0) return done({ si: i, target: MB.alive(bv.b, 'enemy')[0].id }); setPick(); },
        unit: id => { const t = MB.unit(bv.b, id); if(bv.pick==='fallen'){if(MB.fallenAllies(bv.b,u).includes(t))done({si:bv.sel,target:id});return;} if (!t || !t.alive) return; if (bv.pick === 'enemy' && t.side === 'enemy' || bv.pick === 'hero' && t.side === 'hero') done({ si: bv.sel, target: id }); },
        auto: () => done(MB.autoChoose(bv.b, u)),
        help: basic,
        cancel: () => done(null)
      };
      function done(c) {
        if (doneOnce) return; doneOnce = true; clearInterval(timer);
        bv.waiting = null; bv.pick = null; if (BV === bv) renderActions(null); res(c);
      }
      setPick();
      if (bv.training && !skipVkPlayTutorial()) timer = setInterval(() => {
        if (BV !== bv) { done(null); return; }
        if (document.hidden || modal.classList.contains('on')) return;
        const note = $('.training-note');
        if (--seconds <= 0) { basic(); return; }
        if(note) note.textContent = T('Обычная атака через 0:', 'Basic attack in 0:') + String(seconds).padStart(2,'0');
      },1000);
    });
  }
  async function battleLoop(bv) {
    const b = bv.b; await sleep(500);
    for (;;) {
    while (!b.result && BV === bv && !bv.skipping) {
      const t = MB.nextTurn(b); if (!t) break;
      bv.trainingIdle = 0;
      if(t.pet){bv.current=null;renderActions(null);await playPetEvent(bv,t.events[0]);if(BV!==bv||bv.skipping)return;continue;}
      bv.current = t.unit.id; renderQueue(t.unit);
      await playTurnEvents(bv, t.events); if (BV !== bv || bv.skipping) return;
      if (t.skip) continue;
      let ev;
      if (t.unit.side === 'hero') { const c = bv.auto ? MB.autoChoose(b, t.unit) : await playerChoice(bv, t.unit); if (BV !== bv || bv.skipping) return; if (bv.ctx.session) bv.actions.push([t.unit.id,c.si,c.target??null]); ev = MB.act(b, t.unit, c.si, c.target); }
      else { await sleep(250); if (BV !== bv || bv.skipping) return; ev = MB.enemyAct(b, t.unit); }
      if (ev.skill && ev.skill.rage) {                    // Ярость: три удара подряд, каждый показываем отдельно
        for (let i = 0; i < ev.results.length; i++) {
          const sub = Object.assign({}, ev, { targets: [ev.targets[i]], results: [ev.results[i]], skill: i ? Object.assign({}, ev.skill, { big: false, rage: false }) : ev.skill });
          await playCast(bv, sub); if (BV !== bv || bv.skipping) return;
        }
      } else { await playCast(bv, ev); if (BV !== bv || bv.skipping) return; }
    }
    if (BV !== bv || bv.skipping) return;
    bestiaryTrack(bv);
    if (bv.ctx.type === 'ev' && await evAdvance(bv)) continue;     // следующая волна или запасная тройка
    break;
    }
    if (BV !== bv || bv.skipping) return;
    if (bv.training && b.result !== 'win' && b.result !== 'lose') throw Error('training result missing');
    bv.current = null; renderActions(null); const q = $('#queue'); if (q) q.innerHTML = '';
    if (b.result === 'win') { Object.values(bv.units).forEach(d => { if (d.alive && d.u.side === 'hero') d.pose = 'victory'; }); sfx('coins', W * 0.72, H * 0.52, 460, 1300, { glow: '#ffd23a', rise: 40 }); }
    await sleep(900); if (BV !== bv || bv.skipping) return;
    await finishBattle(bv);
  }

  /* ---------- Итоги боя ---------- */
  function grantChest(ch, minR, fixed) { const it = MB.rollItem(save, ch, minR, null, fixed); save.bag.push(it); return it; }
  // Итог боя с клановым боссом: урон сохраняется между днями, ключ тратится в любом случае.
  // Каждый бой: 20 XP и 20 клановых монет; победа над боссом: всем 500 XP и 400 монет
  async function clanBattleDone(bv, win, fled) {
    const c = bv.ctx, clan = save.clan, out = { sparks: 0, ore: 0, gems: 0, xp: 0, cc: 0, items: [], notes: [], dealt: 0 };
    if (!clan) return out;
    const unit = MB.unit(bv.b, 'e0');
    const dealt = Math.max(0, Math.round((c.bossHp0 || 0) - (unit && unit.hp > 0 ? unit.hp : 0)));
    const partKeys = bv.b.units.filter(u => u.side === 'hero').map(u => u.key);
    const defeated = Boolean(!fled && unit && !unit.alive);

    if (netOn() || c.session) {
      if (!c.session||bv.clanSubmitting) return out;
      bv.clanSubmitting=true;
      const payload={sessionId:c.session.id,actions:bv.actions,fled:!!fled,dealt:fled?0:dealt};
      try {
        setBossJournal({phase:'finish',clanId:c.session.clanId,payload});
        const resp=await bossRequest('/clans/'+enc(c.session.clanId)+'/battle',payload);
        acceptBossResponse(resp);setBossJournal(null);
        Object.assign(out,resp.reward);
        if(resp.result==='limit')out.notes.push(T('Лимит 100 раундов исчерпан.','100-round limit reached.'));
      } catch(e) {
        out.pending=true;out.notes.push(T('Результат сохранён для повторной отправки. Откройте бой с Личем при восстановлении связи.','Result queued. Open Lich battle to retry when connected.'));
      } finally {MB.net.cloud.unlockBoss();}
      return out;
    }

    out.dealt = fled ? 0 : dealt;
    out.xp = MB.XP.clanFight; out.cc = MB.CCOIN.clanFight;
    save.ccoin = (save.ccoin || 0) + out.cc;
    MB.grantXp(save, partKeys, out.xp).forEach(u => out.notes.push(heroLoc(u.key, 'name') + T(' достиг ', ' reached level ') + u.to + T(' уровня!', '!')));
    if (!fled && dealt > 0) {
      clan.myBossDmg = (clan.myBossDmg || 0) + dealt;
      out.sparks = Math.round(dealt / 300);
      save.sparks += out.sparks;
      const cPts = 5;
      MB.clanAddActivity(save, cPts, cPts);
      MB.clanTaskProgress(save, 'dmg', dealt);
    }
    const ups = MB.clanAddExp(save, MB.CLAN.clanFightExp || 5);
    if (ups) out.notes.push('Клан вырос до ' + clan.lvl + ' уровня! Получено очко прокачки клана.');
    if (defeated) {
      out.gems = 200; save.gems += out.gems;
      out.ore = 200; save.ore += out.ore;
      out.items.push(grantChest(MB.topChapter(save), 'purple')); out.chest = 'purple';
      MB.clanAddExp(save, MB.CLAN.killExp);
      registerClanBossReward(clan);
      clan.bossDefeatedThisWeek = true;
      out.notes.push('Клановый босс повержен! Награда ' + MB.XP.clanKill + ' XP и ' + MB.CCOIN.clanKill + ' монет доступна всем соклановцам — заберите её в зале клана.');
      clan.bossLvl = MB.CLAN.bossLvl(1);
      clan.bossHp = MB.CLAN.bossHp(1);
    } else {
      clan.bossHp = Math.max(1, clan.bossHp - out.dealt);
    }
    if (bv.b.result === 'limit') out.notes.push(T('Лимит 100 раундов исчерпан.', '100-round limit reached.'));
    persist();
    return out;
  }
  async function finishBattle(bv) {
    if(bv.pcSettled)return;
    if (bv.ctx.type === 'ev') { await eventDone(bv); return; }
    const c = bv.ctx, win = bv.b.result === 'win', C = MB.CHAPTERS[c.ch - 1], out = { sparks: 0, ore: 0, items: [], notes: [] };
    clock.speed = 1;
    if (c.type === 'clan') { const result = await clanBattleDone(bv, win, false); if (BV === bv) showResult(bv, result, !!result.chest); return; }
    if (bv.training && bv.trainingCommitted) return;
    const trainingSnapshot = bv.training ? JSON.stringify(save) : null;
    try {
    // опыт героям отряда: победа 5, поражение 2 (+бонусы за первое прохождение кампании)
    const partKeys = bv.b.units.filter(u => u.side === 'hero').map(u => u.key);
    let xp = win ? MB.XP.win : (bv.training && save._tutorialAttempt?.cost === 0 ? 0 : MB.XP.loss);
    if (win) {
      const bonus = (c.type === 'col' ? [c.hero] : save.team.slice(0, 3)).reduce((a, k) => a + (k ? MB.heroStats(save, k).sparksBonus : 0), 0) + MB.clanSparksBonus(save);
      let L, first = false, minR = 'wood';
      if (c.type === 'col') {
        L = MB.coliseumFloor(c.f)[0].lvl; first = save.col.best < c.f; minR = c.f % 5 === 0 ? 'purple' : 'blue';
        if (first) { save.col.best = c.f; save.gems += 30; out.gems = 30; out.ore += 20 + c.f * 4;
          if (c.f === MB.COLISEUM.floors && save.unlocked.indexOf(MB.COLISEUM.reward) < 0) { save.unlocked.push(MB.COLISEUM.reward); out.notes.push(T('Колизей покорён! К отряду присоединяется ', 'Coliseum conquered! Joining the team: ') + heroLoc(MB.COLISEUM.reward, 'full') + '!'); }
          else if (c.f < MB.COLISEUM.floors) out.notes.push('Открыта арена ' + (c.f + 1) + '.'); }
      } else if (c.type === 'stage') { L = MB.stageLevel(c.ch, c.st); first = (save.progress[c.ch] || 0) < c.st; if (first) save.progress[c.ch] = c.st; }
      else if (c.type === 'boss') {
        L = MB.bossLevel(c.ch); first = !save.bosses[c.ch]; minR = 'blue';
        if (first) {
          save.bosses[c.ch] = true; out.ore += C.ore; save.gems += 50; out.gems = 50;
          if (C.unlock && save.unlocked.indexOf(C.unlock) < 0) { save.unlocked.push(C.unlock); out.notes.push(T('Новый герой: ', 'New hero: ') + heroLoc(C.unlock, 'full') + '!'); }
          if (C.amulet) out.items.push(grantChest(c.ch, 0, { slot: 'amulet', amu: C.amulet.type, r: C.amulet.r }));
          if (c.ch === 1) out.notes.push(T('Открыто «Логово боссов»! Теперь можно сражаться с боссами повторно.', 'Boss Lair unlocked! You can now refight bosses.'));
          if (c.ch === 4) out.notes.push(T('Открыты «Кланы»! Вступайте в клан и сражайтесь с клановым боссом.', 'Clans unlocked! Join a clan and fight the clan boss.'));
          if (c.ch === MB.COLISEUM.needBoss) out.notes.push(T('Колизей откроется, когда любой герой достигнет ', 'Coliseum opens when any hero reaches level ') + MB.COLISEUM.needLvl + T('-го уровня.', '.'));
          if (c.ch < 5) out.notes.push(T('Открыта глава ', 'Chapter unlocked: ') + (c.ch + 1) + '.');
          else out.notes.push(T('Кампания пройдена! Спасибо за игру.', 'Campaign complete! Thanks for playing.'));
        }
      } else {
        const D = MB.LAIR[c.diff], key = C.boss, lair = MB.lairState(save, now()), oreAmt = MB.lairOreFor(key, c.diff);
        L = MB.bossLevel(c.ch) + D.lvl; minR = null; out.ore += oreAmt;
        if ((lair.diff[key] || 0) <= c.diff && c.diff < 2) { lair.diff[key] = c.diff + 1; out.notes.push('Открыта сложность «' + MB.LAIR[c.diff + 1].name + '».'); }
      }
      if (c.type !== 'lair') {
        out.sparks = Math.round(MB.sparksFor(L) * (first ? 2 : 1) * (1 + bonus / 100)); out.first = first;
      }
      if (first && c.type === 'stage') xp += MB.XP.firstStage;
      if (first && c.type === 'boss') xp += MB.XP.firstBoss;
      if (minR) { out.items.unshift(grantChest(c.type === 'col' ? 5 : c.ch, minR)); out.chest = minR; }
      save.sparks += out.sparks; save.ore += out.ore;
    }
    if (win && save.clan) MB.clanTaskProgress(save, 'battles', 1);
    if (win && c.type !== 'clan') {
      const dq = MB.dailyQuestState(save, now());
      dq.wins = (dq.wins || 0) + 1;
    }
    out.xp = xp;
    MB.grantXp(save, partKeys, xp).forEach(u => out.notes.push(heroLoc(u.key, 'name') + T(' достиг ', ' reached level ') + u.to + T(' уровня!', '!')));
    if (bv.training) { settleTraining(c); bv.trainingCommitted = true; clearInterval(bv.trainingWatch); }
    if (win) bv.cleared = true;
    if(win&&c.type==='boss'&&pcEnabled()&&PC.remaining(save).length&&!bv.pcSettled){
      bv.pcSettled=true;
      const before=PC.state(save).pendingReveal;
      const ok=await pcStore({kind:'victory',chapter:c.ch,chestId:out.items[0]?.id});
      if(sessionBlocked())return;
      const id=ok&&PC.state(save).pendingReveal;
      if(id&&id!==before&&PC.BY_ID[id]){showPCDrop(PC.BY_ID[id],()=>showResult(bv,out,win));}
      else {persist();showResult(bv,out,win);}
    }else{persist();showResult(bv,out,win);}

    } catch(e) {
      if (trainingSnapshot && !bv.trainingCommitted) { save = JSON.parse(trainingSnapshot); if(MB.net?.attachContext) MB.net.attachContext(save,persist); }
      throw e;
    }
    if (win) {
      SFX.play('victory', 0.82);
      if (out.sparks) setTimeout(() => SFX.play('spark_gain', 0.68), 180);
      if (out.ore) setTimeout(() => SFX.play('ore_gain', 0.68), 280);
      if (out.gems) setTimeout(() => SFX.play('gem_gain', 0.72), 360);
      if (out.cc) setTimeout(() => SFX.play('coin_gain', 0.7), 220);
    } else {
      SFX.play('defeat', 0.78);
    }
    if (out.notes && out.notes.some(n => n.indexOf('достиг') >= 0)) setTimeout(() => SFX.play('level_up', 0.8), 450);
    if (out.notes && out.notes.some(n => n.indexOf('Новый герой') >= 0 || n.indexOf('присоединяется') >= 0)) setTimeout(() => SFX.play('hero_unlock', 0.84), 600);
  }
  function showResult(bv, out, win) {
    const c = bv.ctx; let body = '';
    if (c.type === 'clan') {
      const clan = save.clan, info = clan ? MB.clanBossInfo(clan) : null;
      const rew = (out.xp ? '<div class="r">✦ +' + out.xp + ' XP</div>' : '') + (out.cc ? '<div class="r"><img class="mb-ic" src="assets/ui/clan_coin.webp" alt="">+' + out.cc + '</div>' : '') + (out.sparks ? '<div class="r">' + ic('spark') + '+' + out.sparks + '</div>' : '') + (out.ore ? '<div class="r">' + ic('ore') + '+' + out.ore + '</div>' : '') + (out.gems ? '<div class="r">' + ic('gem') + '+' + out.gems + '</div>' : '');
      body = '<p style="text-align:center;font-size:20px;font-weight:800;margin:10px 0">Урон боссу: ' + out.dealt + '</p>' +
        (rew ? '<div class="rew">' + rew + '</div>' : '') +
        out.notes.map(n => '<p style="text-align:center;font-weight:800;font-size:18px;margin:4px 0">' + n + '</p>').join('') +
        (win ? '<div id="chestbox" style="text-align:center;min-height:150px"><button class="chestbtn" data-act="openchest">' + ART.icon('chest', MB.CHESTS[out.chest].col) + '<small>' + (I18N.lang==='en' && CHEST_EN[out.chest] ? CHEST_EN[out.chest] : (I18N.lang==='en' && CHEST_EN[out.chest] ? CHEST_EN[out.chest] : MB.CHESTS[out.chest].name)) + '</small></button></div>'
          : out.pending ? '' : '<p style="text-align:center;font-weight:700">У босса осталось ' + clan.bossHp + ' здоровья из ' + info.maxHp + '. Завтра вы продолжите с этого места!</p>');
    } else if (win) {
      const sparkRew = out.sparks ? '<div class="r">' + ic('spark') + '+' + out.sparks + (out.first ? ' <small>(первое прохождение ×2)</small>' : '') + '</div>' : '';
      const chestBox = out.chest ? '<div id="chestbox" style="text-align:center;min-height:150px"><button class="chestbtn" data-act="openchest">' + ART.icon('chest', MB.CHESTS[out.chest].col) + '<small>' + (I18N.lang==='en' && CHEST_EN[out.chest] ? CHEST_EN[out.chest] : (I18N.lang==='en' && CHEST_EN[out.chest] ? CHEST_EN[out.chest] : MB.CHESTS[out.chest].name)) + '</small></button></div>' : '';
      body = '<div class="rew"><div class="r">✦ +' + out.xp + ' XP</div>' + sparkRew + (out.ore ? '<div class="r">' + ic('ore') + '+' + out.ore + '</div>' : '') + (out.gems ? '<div class="r">' + ic('gem') + '+' + out.gems + '</div>' : '') + '</div>' +
        out.notes.map(n => '<p style="text-align:center;font-weight:800;font-size:18px;margin:4px 0">' + n + '</p>').join('') +
        chestBox;
    } else body = '<div class="rew"><div class="r">✦ +' + out.xp + ' XP</div></div>' +
      out.notes.map(n => '<p style="text-align:center;font-weight:800;font-size:18px;margin:4px 0">' + n + '</p>').join('') +
      '<p style="text-align:center;font-size:18px;font-weight:700;margin:14px 0">Отряд пал. Герои получают опыт даже в поражении — наденьте снаряжение получше или смените состав.</p>';
    const next = win && (c.type === 'stage' && c.st < 10 || c.type === 'col' && c.f < MB.COLISEUM.floors);
    showResult.items = out.items;
    syncGuideStage();
    if(win&&c.type==='stage'&&c.ch===1&&c.st===guideStage()&&guideStage()>1&&guideStage()<7)body+=guideHint();
    openModal('<div class="panel win result ' + (win ? '' : 'lose') + '"><h2 class="out">' + (c.type === 'clan' ? (win ? T('Босс повержен!', 'Boss defeated!') : T('Босс уцелел', 'Boss survived')) : win ? t('victory') + '!' : t('defeat')) + '</h2><div class="paper">' + body + '</div><div class="foot">' +
      (next ? '<button class="btn green" data-act="nextstage">' + (c.type === 'col' ? 'Следующая арена' : 'Следующий уровень') + '</button>' : '') +
      (c.type !== 'clan' ? '<button class="btn" data-act="retry">' + (win ? 'Повторить' : 'Ещё раз') + '</button>' : '') + '<button class="btn blue" data-act="heroesfrom">Герои</button><button class="btn" data-act="leave">' + (c.type === 'clan' ? 'В клан' : c.type === 'lair' ? 'В логово' : c.type === 'col' ? 'В Колизей' : 'К карте') + '</button></div></div>');
  }
  function itemCardHtml(it, heroKey, compare) {
    const R = MB.RARITY[it.r]; let lines = MB.itemLines(it).map(l => '<li>' + l + '</li>').join('');
    if (it.heroOnly) lines += '<li style="color:#f5b301">Может носить только герой ' + heroLoc(it.heroOnly, 'name') + '</li>';
    if (compare && !(it.heroOnly && it.heroOnly !== heroKey)) {
      const cur = save.heroes[heroKey].equip[it.slot], ci = cur && cur !== it.id && MB.findItem(save, cur);
      if (cur !== it.id) { const h = save.heroes[heroKey], p0 = MB.power(save, heroKey); h.equip[it.slot] = it.id; const d = MB.power(save, heroKey) - p0; if (cur) h.equip[it.slot] = cur; else delete h.equip[it.slot];
        lines += '<li class="' + (d >= 0 ? 'up' : 'down') + '">' + (d >= 0 ? '▲ +' + d : '▼ −' + (-d)) + ' к силе героя ' + heroLoc(heroKey, 'name') + '</li>'; }
      void ci;
    }
    return '<div class="card"><div class="slot big' + (MB.isExclusiveItem(it) ? ' exclusive-slot' : '') + '" style="' + slotBg(it) + ';cursor:default">' + ART.itemIcon(it, heroKey) + '</div><div><b style="font-size:22px">' + MB.itemName(it, heroKey) + (it.up ? ' +' + it.up : '') + '</b>' +
      '<div style="color:' + R.color + ';font-weight:800;-webkit-text-stroke:.4px #3a2414">' + R.name + ' · глава ' + it.ch + '</div><ul>' + lines + '</ul></div></div>';
  }

  /* ---------- Герои и инвентарь ---------- */
  function countDot(points, portrait = false) {
    return points > 0 ? '<span class="dot' + (portrait ? ' hero-talent-dot' : '') + '">' + points + '</span>' : '';
  }
  function syncCountDot(parent, points, portrait = false) {
    if (!parent) return;
    const dot = parent.querySelector('.dot');
    if (points > 0) {
      if (dot) { if (dot.textContent !== String(points)) dot.textContent = String(points); }
      else parent.insertAdjacentHTML('beforeend', countDot(points, portrait));
    } else if (dot) dot.remove();
  }
  const PC=MB.PowerCards, PC_BACK='assets/power-cards/back.webp';
  const pcEnabled=()=>!!PC&&MB.net?.cloud?.powerCardsEnabled(save)===true;
  const pcVisible=()=>pcEnabled()&&PC.state(save).owned.length>0;
  let pcViewHero='viking',pcViewSlot=0,pcDropRun=null,pcBusy=false;
  const pcTitle=c=>c.label+' +'+c.bonus+'%';
  function pcDescription(c){
    const labels={hp:'Максимальное здоровье',atk:'Итоговая атака',def:'Итоговая защита',spd:'Скорость хода',dodge:'Шанс уклонения (п.п., максимум 60%)',crit:'Шанс критического удара (п.п., максимум 75%)',critDmg:'Множитель критического урона (п.п.)',block:'Шанс блока (п.п., максимум 60%)',pierce:'Пробивание защиты (п.п., максимум 80%)',ctrl:'Стойкость к контролю (п.п., максимум 80%)',stun:'Шанс дополнительного оглушения при атаке (п.п., максимум 50%)',heal:'Лечение и здоровье при воскрешении от умений',shield:'Объём щитов от умений',spec:'Урон специальных атак',lifesteal:'Дополнительный вампиризм от нанесённого здоровью урона (п.п.)',support:'Сила алхимических эффектов и яда (с учётом лимитов)'};
    return labels[c.stat]||c.label;
  }
  async function pcStore(action){
    if(!pcEnabled()||pcBusy)return false;
    pcBusy=true;
    try{
      const current=save;
      const ok=await MB.net.cloud.commitPowerCards(current,{...action,id:bossUuid()});
      if(!ok||save!==current||sessionBlocked()){if(!sessionBlocked())toast('Не удалось подтвердить карточку. Проверьте подключение.');return false;}
      persist();return true;
    }finally{pcBusy=false;}
  }
  function pcSlots(k){
    if(!pcVisible())return '';
    const q=PC.state(save);
    return '<div class="pc-slots" role="group" aria-label="Карточки героя">'+q.equipped[k].map((id,i)=>{
      const locked=i>=q.slots[k], c=PC.BY_ID[id];
      return '<button class="pc-slot '+(locked?'locked':c?'occupied':'empty')+'" data-act="pcslot" data-i="'+i+'" title="'+esc(locked?'Разблокировать за 100 изумрудов':c?pcTitle(c):'Выбрать карточку')+'" aria-label="Слот '+(i+1)+': '+esc(locked?'заблокирован':c?pcTitle(c):'свободен')+'">'+
      (locked?'<span class="pc-slot-silhouette" aria-hidden="true"></span><span class="pc-lock">'+ic('lock')+'<small>100 '+ic('gem')+'</small></span>':c?'<img class="pc-slot-art" src="'+c.art+'" alt="">':'<span class="pc-slot-silhouette" aria-hidden="true"></span><span class="pc-plus" aria-hidden="true">+</span>')+'</button>';
    }).join('')+'</div>';
  }
  function pcProgress(q){
    const paused=!PC.remaining(save,q).length;
    if(paused)return '<div class="pc-progress"><b>'+T('Все карты открытых героев получены','All unlocked hero cards collected')+'</b><div><span>'+T('Новые карты появятся после открытия новых героев.','More cards become available when you unlock new heroes.')+'</span></div></div>';
    // Show the allowed window, not the hidden random target.
    return '<div class="pc-progress"><div><b>'+T('Побед над боссами после последней карты','Boss victories since the last card')+'</b><span>'+q.winsSinceDrop+'</span></div><div><span>'+T('Интервал между карточками: 150–200 побед','Interval between cards: 150–200 victories')+'</span></div></div>';
  }
  function pcGearCards(k){
    if(!pcVisible())return '';
    return '<section class="pc-equip-cards" data-card-layout="aligned-v2.12">'+pcSlots(k)+'<div class="pc-equip-title"><b class="out">Карточки</b></div></section>';
  }
  function showPCCollection(){
    if(!pcVisible())return;
    const q=PC.state(save);
    openModal('<div class="panel win pc-collection"><button class="x" data-act="close">✕</button><h2 class="out">Карточки силы · '+q.owned.length+'/'+PC.CATALOG.length+'</h2>'+pcProgress(q)+
      '<div class="paper pc-roster">'+MB.HERO_ORDER.map(k=>{const n=PC.CATALOG.filter(c=>c.hero===k&&q.owned.includes(c.id)).length;return '<button class="pc-roster-hero" data-act="pcherocol" data-k="'+k+'">'+pt(k,save.unlocked.includes(k)?'':'dim','',56)+'<b>'+heroLoc(k,'name')+'</b><small>'+n+'/3</small></button>';}).join('')+'</div>'+
      '<div class="foot"><button class="btn green" data-act="close">Готово</button></div></div>');
  }
  function showPCHero(k=heroTab,index=0){
    if(!pcVisible()||!MB.HEROES[k])return;
    const q=PC.state(save), unlocked=save.unlocked.includes(k), available=q.slots[k];
    pcViewHero=k;pcViewSlot=Math.min(available-1,Math.max(0,Number.isInteger(index)?index:0));
    const entries=PC.CATALOG.filter(c=>c.hero===k);
    const buttons=q.equipped[k].map((id,i)=>'<button class="btn small '+(i===pcViewSlot?'gold':'')+'" data-act="pcchoose" data-i="'+i+'" '+(!unlocked?'disabled':'')+'>'+(i>=available?'🔒 ':'')+'Слот '+(i+1)+(id?' ✓':'')+'</button>').join('');
    const cards=entries.map(c=>{
      const owned=q.owned.includes(c.id), eq=q.equipped[k].indexOf(c.id);
      const action=eq===pcViewSlot?'<button class="btn small" data-act="pcunequip" data-i="'+eq+'">Снять</button>':eq>=0?'<button class="btn small" disabled>Слот '+(eq+1)+'</button>':owned&&unlocked?'<button class="btn small green" data-act="pcequip" data-id="'+c.id+'">'+(q.equipped[k][pcViewSlot]?'Заменить':'Установить')+'</button>':'<button class="btn small" disabled>'+(owned?'Герой закрыт':'Не получена')+'</button>';
      const art=owned?'<img class="pc-card-art" src="'+c.art+'" alt="'+esc(pcTitle(c))+'"><b>'+esc(pcTitle(c))+'</b><small>'+esc(pcDescription(c))+'</small>':
        '<img class="pc-card-art pc-card-back" src="'+PC_BACK+'" alt="'+esc(T('Рубашка неполученной карточки','Uncollected card back'))+'"><b>'+T('Бонус скрыт','Bonus hidden')+'</b><small aria-hidden="true"></small>';
      return '<div class="pc-card-choice '+(owned?'':'unowned')+(eq>=0?' equipped':'')+'">'+art+action+'</div>';
    }).join('');
    openModal('<div class="panel win pc-hero-modal"><button class="x" data-act="close">✕</button><h2 class="out">Карточки силы: '+heroLoc(k,'name')+'</h2>'+
      '<div class="pc-select-slots">'+buttons+'</div><div class="paper pc-choices">'+cards+'</div>'+
      '<div class="foot"><button class="btn" data-act="pcall">Коллекция</button><button class="btn green" data-act="close">Готово</button>'+'</div></div>');
  }
  function showPCUnlock(k,index){
    if(!pcVisible()||!save.unlocked.includes(k))return;
    const q=PC.state(save);if(index<q.slots[k])return showPCHero(k,index);
    const next=q.slots[k];if(next>=PC.MAX_SLOTS)return;
    pcViewHero=k;
    openModal('<div class="panel win pc-unlock"><button class="x" data-act="close">✕</button><h2 class="out">Открыть слот '+(next+1)+'</h2><div class="paper"><img src="'+PC_BACK+'" alt=""><div><b>'+heroLoc(k,'name')+'</b><p>Дополнительный слот останется открыт навсегда.</p>'+(index!==next?'<p>Сначала откройте предыдущий слот.</p>':'')+'<p>Стоимость: '+ic('gem')+' 100</p><p>Ваш баланс: '+ic('gem')+' '+save.gems+'</p></div></div><div class="foot"><button class="btn" data-act="pcbackhero">Отмена</button><button class="btn green" data-act="pcbuy" data-i="'+next+'" '+(save.gems<PC.SLOT_COST?'disabled':'')+'>Открыть за 100</button></div></div>');
  }
  function showPCDrop(card,after){
    if(!pcEnabled()||!card)return after?.();
    // The award was already saved in finishBattle. This interaction only reveals it;
    // no click, animation event or reload can grant the card a second time.
    const run={id:card.id,after,phase:'waiting',root:null};
    pcDropRun=run;
    openModal('<div class="panel win pc-drop-modal pc-awaiting"><h2 class="out">'+T('Новая карточка силы!','New power card!')+'</h2><div class="pc-drop-glow" aria-hidden="true"></div>'+
      '<button type="button" class="pc-flip-wrap" data-act="pcreveal" aria-label="'+esc(T('Нажмите на карточку, чтобы открыть','Tap the card to reveal it'))+'"><span class="pc-flip"><span class="pc-flip-face pc-back"><img src="'+PC_BACK+'" alt="'+esc(T('Рубашка карточки','Card back'))+'"></span><span class="pc-flip-face pc-front" aria-hidden="true"></span></span></button>'+
      '<div class="pc-drop-info" aria-live="polite"><b>'+T('Нажмите на карточку','Tap the card')+'</b><small>'+T('Чтобы узнать её бонус','To reveal its bonus')+'</small></div><div class="foot"><button class="btn green" data-act="pccontinue" disabled>'+T('Продолжить','Continue')+'</button></div></div>');
    run.root=modal.querySelector('.pc-drop-modal');
  }
  function pcRevealDrop(){
    const run=pcDropRun,root=run?.root;
    if(!pcEnabled()||!run||run.phase!=='waiting'||!root?.isConnected||PC.state(save).pendingReveal!==run.id)return;
    const card=PC.BY_ID[run.id],wrap=root.querySelector('[data-act="pcreveal"]'),flip=root.querySelector('.pc-flip'),front=root.querySelector('.pc-front'),info=root.querySelector('.pc-drop-info'),next=root.querySelector('[data-act="pccontinue"]');
    if(!card||!wrap||!flip||!front||!info||!next)return;
    run.phase='flipping';
    wrap.disabled=true;
    wrap.setAttribute('aria-label',T('Карточка открывается','Revealing card'));
    // Insert the actual front only after the player taps; before then there is no
    // bonus, name or face image to accidentally display, even without 3D CSS.
    front.innerHTML='<img src="'+card.art+'" alt="'+esc(pcTitle(card))+'">';
    info.innerHTML='<b>'+T('Карточка открывается…','Revealing card…')+'</b><small aria-hidden="true"></small>';
    const complete=()=>{
      if(pcDropRun!==run||run.phase!=='flipping'||!root.isConnected)return;
      run.phase='revealed';
      root.classList.remove('pc-flipping');
      root.classList.add('pc-revealed');
      front.removeAttribute('aria-hidden');
      root.querySelector('.pc-back')?.setAttribute('aria-hidden','true');
      wrap.setAttribute('aria-label',heroLoc(card.hero,'name')+' · '+pcTitle(card));
      const slot=PC.state(save).equipped[card.hero].indexOf(card.id);
      const note=slot>=0?T('Автоматически установлена в слот ','Automatically equipped in slot ')+(slot+1):T('Карточка добавлена в коллекцию','The card has been added to your collection');
      info.innerHTML='<b>'+esc(heroLoc(card.hero,'name'))+' · '+esc(pcTitle(card))+'</b><small>'+esc(note)+'</small>';
      next.disabled=false;
      SFX.play('level_up',.7);
    };
    flip.addEventListener('animationend',e=>{if(e.target===flip&&e.animationName==='pc-flip')complete();},{once:true});
    root.classList.remove('pc-awaiting');
    root.classList.add('pc-flipping');
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)complete();
    else setTimeout(complete,1450); // safe fallback if animationend is not delivered
  }
  async function pcContinueDrop(){
    const run=pcDropRun;
    if(!pcEnabled()||!run||run.phase!=='revealed'||!run.root?.isConnected||PC.state(save).pendingReveal!==run.id)return;
    if(!await pcStore({kind:'ack',card:run.id}))return;
    pcDropRun=null;
    run.after?.();
  }
  function pcResumeReveal(){if(!pcEnabled())return;const id=PC.state(save).pendingReveal;if(id&&PC.BY_ID[id])showPCDrop(PC.BY_ID[id],()=>closeModal());}


  function showHeroes(key, resetBag = false) {
    const bagTop = resetBag ? 0 : ui.querySelector('.invR .bag')?.scrollTop || 0;
    if (key) heroTab = key; if (save.unlocked.indexOf(heroTab) < 0) heroTab = save.unlocked[0];
    scene = { mode: 'menu', bg: scene.bg };
    MUSIC.sync('menu'); BV = null;
    const k = heroTab, h = save.heroes[k], D = MB.HEROES[k], s = MB.heroStats(save, k), free = MB.freePts(h),withCards=pcVisible();
    const tabs = MB.HERO_ORDER.map(x => { const un = save.unlocked.indexOf(x) >= 0; return '<span data-act="' + (un ? 'herotab' : 'lockedhero') + '" data-k="' + x + '" style="cursor:pointer">' + pt(x, (x === k ? 'sel ' : '') + (un ? '' : 'dim'), un ? '<b>' + save.heroes[x].lvl + '</b>' + countDot(MB.freePts(save.heroes[x]), true) : '', (x === 'ninja' || x === 'burum') ? 54 : undefined) + '</span>'; }).join('');
    const slot = sl => { const it = h.equip[sl] && MB.findItem(save, h.equip[sl]); return it ? itemCell(it, { hero: k, noOwner: true }) : '<div class="slot empty" data-act="slotfilter" data-sl="' + sl + '">' + ART.icon(sl === 'weapon' ? 'w_' + k : sl === 'chest' ? 'chestarmor' : sl, '#c9b08a') + '<em>' + (I18N.lang === 'en' ? (SLOT_EN[sl] || MB.SLOT_NAME[sl]) : MB.SLOT_NAME[sl]) + '</em></div>'; };
    const items = save.bag.filter(i => bagFilter === 'all' || i.slot === bagFilter).sort((a, b) => b.r - a.r || MB.itemScore(b) - MB.itemScore(a));
    const filt = [['all', T('Все', 'All')]].concat(MB.SLOTS.map(x => [x, I18N.lang === 'en' ? (SLOT_EN[x] || MB.SLOT_NAME[x]) : MB.SLOT_NAME[x]])).map(f => '<button class="btn small ' + (bagFilter === f[0] ? 'on' : '') + '" data-act="filter" data-f="' + f[0] + '">' + f[1] + '</button>').join('');
    ui.innerHTML = topbar(t('heroes'), showHeroes.back || 'hub') + '<div class="inv"><div class="panel invL"><div class="tabs">' + tabs + '</div>' +
      (withCards?'<div class="pc-hero-details">':'') + '<div class="doll'+(withCards?' pc-doll':'')+'"><div class="col">' + slot('weapon') + slot('helmet') + slot('chest') + '</div><div class="fig"><img src="' + ART.url(k, 'idle') + '" alt=""' + (ART.inventorySkinStyle(k) ? ' style="' + ART.inventorySkinStyle(k) + '"' : '') + '></div><div class="col">' + slot('gloves') + slot('boots') + slot('amulet') + '</div>' + pcGearCards(k) + '</div>' +
      '<div class="hname"><b class="out">' + heroLoc(k, 'full') + '</b><span class="pw out">' + ic('power') + T('Сила ', 'Power ') + s.power + '</span>' +
      (save.skins && save.skins[k] ? '<button class="btn small gold skinbtn" data-act="skin" title="Переключить облик героя">ОБЛИК</button>' : '') +
      '<span>' + heroLoc(k, 'role') + (ART.isPlaceholder(k) ? T(' · временная картинка', ' · placeholder art') : '') + '</span></div>' +
      '<div class="lvlrow"><span class="lv out">' + T('Уровень ', 'Level ') + h.lvl + '</span>' +
      (h.lvl >= MB.MAX_LEVEL ? '<span class="note">' + T('максимальный уровень', 'max level') + '</span>' : '<span class="expbar xp" title="Опыт героя: даётся за битвы (победа +' + MB.XP.win + ', поражение +' + MB.XP.loss + ')"><i style="width:' + Math.round(100 * (h.xp || 0) / MB.xpNeed(h.lvl)) + '%"></i><span>' + (h.xp || 0) + ' / ' + MB.xpNeed(h.lvl) + ' XP</span></span>') +
      '<button class="btn small" data-act="bio">' + T('История', 'Story') + '</button><button class="btn small blue" data-act="stats" style="position:relative">' + T('Прокачка', 'Talent tree') + countDot(free) + '</button></div>' +
      '<div class="paper stats">' + [[T('Здоровье','HP'), s.hp], [T('Атака','Attack'), Math.round(s.atk * 0.9) + '–' + Math.round(s.atk * 1.1)], [T('Защита','Defense'), s.def], [T('Скорость хода','Speed'), s.spd], [T('Крит','Crit'), s.crit + '%'], [T('Крит. урон','Crit damage'), s.critDmg + '%'],
        ['Уворот', s.dodge + '%'], ['Блок', s.block + '%'], ['Доп. атака', s.extra + '%'], ['Оглушение', s.stun + '%'], ['Пробивание', s.pierce + '%'], ['Урон по боссам', '+' + s.boss + '%'],
        ['Стойкость', s.ctrl + '%'], ['Спецатаки', '+' + s.specBonus + '%'], ['Лечение за ход', s.regenPct + '%']].map(r => '<div>' + r[0] + ' <span>' + r[1] + '</span></div>').join('') + '</div>' +
      '<div class="teamrow"><button class="btn small gold" data-act="team">Отряд</button><div class="teamicons">' +
      save.team.slice(0, 3).map(tk => '<span data-act="herotab" data-k="' + tk + '" style="cursor:pointer">' + pt(tk, '', '<b>' + save.heroes[tk].lvl + '</b>', 54) + '</span>').join('') + '</div></div>' + (withCards?'</div>':'') + '</div>' +
      '<div class="panel invR'+(withCards?' pc-invR':'')+'"><div class="filters">' + filt + '</div><div class="bag">' + (items.length ? items.map(i => itemCell(i)).join('') : '<div class="bagempty">Здесь появятся вещи из сундуков.<br>Сундук выпадает после каждой победы.</div>') + '</div>' +
      '<div class="row" style="display:flex;justify-content:space-between;align-items:center"><span class="note">Вещей: ' + save.bag.length + '. Сумка общая на всех героев.</span><button class="btn small" data-act="openscrap" ' + (save.bag.length ? '' : 'disabled') + '>Разобрать</button></div></div></div>';
    applyUILang();
    const bag = ui.querySelector('.invR .bag');
    if (bag) bag.scrollTop = bagTop;
  }
  function spentOre(it) { let s = 0; for (let i = 1; i <= (it.rank || 0); i++) s += MB.rankCost(i, it); return s; }
  // Окно выбора активного отряда (из меню героев)
  function showTeam() {
    save.team = save.team.filter(x => save.unlocked.indexOf(x) >= 0 && !expBusy(x)); if (!save.team.length) save.team = save.unlocked.filter(k=>!expBusy(k)).slice(0,1);
    let team = '';
    save.unlocked.forEach(x => {
      const i = save.team.indexOf(x);
      team += '<div class="h" data-act="teampick" data-k="' + x + '">' + pt(x, i >= 0 ? 'sel' : 'dim', (i >= 0 ? '<i>' + (i + 1) + '</i>' : '') + '<b>' + save.heroes[x].lvl + '</b>') + '<br>' + heroLoc(x, 'name') + '</div>';
    });
    openModal('<div class="panel win" style="position:relative"><button class="x" data-act="closeteam">✕</button><h2 class="out">Отряд</h2>' +
      '<div class="paper"><b>Ваш отряд</b> <span class="note">— до 3 героев, номер = место в строю (1 — впереди)</span><div class="teampick">' + team + '</div></div>' +
      '<p style="text-align:center;font-weight:800;font-size:18px;margin-top:10px">Сила отряда: ' + MB.teamPower(save, save.team.slice(0, 3)) + '</p>' +
      '<div class="foot" style="margin-top:8px"><button class="btn green" data-act="closeteam" style="min-width:220px">Готово</button></div></div>');
  }
  function scrapValue(it) { return MB.RARITY[it.r].ore + Math.floor(spentOre(it) / 2); }
  function showItem(id) {
    const it = MB.findItem(save, id); if (!it) return;
    const k = heroTab, own = MB.ownerOf(save, id), R = MB.RARITY[it.r];
    const canUp = MB.canUpgrade(it), needRank = MB.needRank(it), uc = MB.upgradeCost(it.up + 1, it);
    const rk = it.rank || 0, cap = MB.rankCap(it), canRank = MB.canRankUp(it), rc = MB.rankCost(rk + 1, it);
    const amu = it.slot === 'amulet';
    openModal('<div class="panel win item-detail" style="position:relative;width:800px"><button class="x" data-act="close">✕</button><div class="paper">' + itemCardHtml(it, k, own !== k) +
      (own && own !== k ? '<p class="note" style="margin-top:6px">Сейчас надето на героя ' + heroLoc(own, 'name') + '.</p>' : '') +
      '<p class="note" style="margin-top:6px">' + (amu ? 'Ранг: ' : 'Уровень вещи: +' + it.up + ' из +' + R.maxUp + ' (каждый даёт +6%, платится Искрами). Каждые 10 уровней для дальнейшей прокачки нужен новый ранг. Ранг: ') + (rk ? '★'.repeat(rk) : 'нет') + (cap ? ' из ' + '★'.repeat(cap) : '') + ' (каждый даёт +15%, платится Рудой).</p>' +
      (needRank ? '<p class="note" style="margin-top:6px;color:#ffb347"><b>Улучшение остановлено: чтобы качать дальше, повысьте ранг до ' + '★'.repeat(it.up / 10) + '.</b></p>' : '') + '</div><div class="foot">' +
      (own === k ? '<button class="btn" data-act="unequip" data-id="' + id + '">Снять</button>'
        : it.heroOnly && it.heroOnly !== k ? '<button class="btn green" disabled title="Эту вещь может носить только ' + heroLoc(it.heroOnly, 'name') + '">Носит только ' + heroLoc(it.heroOnly, 'name') + '</button>'
        : '<button class="btn green" data-act="equip" data-id="' + id + '">Надеть на ' + heroLoc(k, 'name') + '</button>') +
      (canUp ? '<button class="btn blue" data-act="upgrade" data-id="' + id + '" ' + (save.sparks < uc ? 'disabled' : '') + '>Уровень +1 ' + ic('spark') + uc + '</button>' : '') +
      (canRank ? '<button class="btn purple" data-act="rankup" data-id="' + id + '" ' + (save.ore < rc ? 'disabled' : '') + '>Ранг ' + '★'.repeat(rk + 1) + ' ' + ic('ore') + rc + '</button>' : (needRank ? '<button class="btn purple" disabled>Ранг ' + '★'.repeat(rk + 1) + ' ' + ic('ore') + rc + '</button>' : '')) +
      '<button class="btn ' + (it.locked ? 'gold' : '') + '" data-act="togglelock" data-id="' + id + '">' + (it.locked ? '🔓 Разблокировать' : '🔒 Заблокировать') + '</button>' +
      (own ? '<button class="btn red" disabled title="Сначала снимите вещь с героя">Надето на герое</button>'
        : it.locked ? '<button class="btn red" disabled title="Вещь заблокирована замочком">Заблокировано</button>'
        : '<button class="btn red" data-act="scrap" data-id="' + id + '">Разобрать ' + ic('ore') + '+' + scrapValue(it) + '</button>') + '</div></div>');
  }

  function scrapActions() {
    const availableInFilter = save.bag.filter(i => (scrapRar === 'all' || i.r === +scrapRar) && !i.locked && !MB.ownerOf(save, i.id));
    const allFilteredSelected = availableInFilter.length > 0 && availableInFilter.every(i => !!scrapSel[i.id]);
    let selCount = 0, totalOre = 0;
    for (const idStr in scrapSel) {
      const it = MB.findItem(save, +idStr);
      if (it && !it.locked && !MB.ownerOf(save, it.id)) { selCount++; totalOre += scrapValue(it); }
    }

    return '<button class="btn blue" data-act="scrapselectall" ' + (availableInFilter.length ? '' : 'disabled') + '>' + (allFilteredSelected ? 'Снять выделение (' + availableInFilter.length + ')' : 'Выделить (' + availableInFilter.length + ')') + '</button>' +
        '<button class="btn red" data-act="scrapselected" ' + (selCount ? '' : 'disabled') + '>Разобрать отмеченные (' + selCount + ') ' + ic('ore') + '+' + totalOre + '</button>' +
        '<button class="btn" data-act="close">Отмена</button>';
  }

  // Keep the scroll container mounted when changing selection.
  function refreshScrapSelection() {
    const grid = modal.querySelector('.scrap-grid');
    if (!grid) return;
    for (const cell of grid.querySelectorAll('[data-act="scraptoggle"]')) {
      cell.classList.toggle('sel-scrap', !!scrapSel[cell.dataset.id]);
    }
    modal.querySelector('.scrap-actions').innerHTML = HT(scrapActions());
  }

  function showScrapModal() {
    // Очистить несуществующие, надетые или заблокированные вещи из выделения
    for (const k in scrapSel) {
      const it = MB.findItem(save, +k);
      if (!it || it.locked || MB.ownerOf(save, it.id)) delete scrapSel[k];
    }
    const rarBtns = [['all', 'Все', null]].concat(MB.RARITY.map((R, i) => [String(i), R.name, R.color])).map(x => {
      const on = String(scrapRar) === x[0];
      const dot = x[2] ? '<i class="rar-dot" style="background:' + x[2] + '"></i>' : '';
      return '<button class="btn small ' + (on ? 'gold' : '') + '" data-act="scraprar" data-r="' + x[0] + '">' + dot + x[1] + '</button>';
    }).join('');
    const list = save.bag
      .filter(i => scrapRar === 'all' || i.r === +scrapRar)
      .sort((a, b) => b.r - a.r || MB.itemScore(b) - MB.itemScore(a));
    const cells = list.length ? list.map(i => {
      const own = MB.ownerOf(save, i.id);
      const blocked = !!own || !!i.locked;
      const sel = !!scrapSel[i.id];
      return itemCell(i, {
        act: blocked ? 'scrapblocked' : 'scraptoggle',
        cls: blocked ? 'dis-scrap' : (sel ? 'sel-scrap' : '')
      });
    }).join('') : '<div class="bagempty" style="grid-column:1/-1">Нет предметов выбранной редкости.</div>';

    openModal('<div class="panel win" style="position:relative;width:820px"><button class="x" data-act="close">✕</button><h2 class="out">Разборка снаряжения</h2>' +
      '<div class="paper">' +
        '<div class="rar-filters">' + rarBtns + '</div>' +
        '<p class="note" style="text-align:center">Нажмите на предметы, чтобы отметить их для разборки. Надетое на героев и заблокированное (🔒) не разбирается.</p>' +
        '<div class="scrap-grid">' + cells + '</div>' +
      '</div>' +
      '<div class="foot scrap-actions" style="gap:10px">' + scrapActions() +
      '</div></div>');
  }

  let treeTab = 'atk';
  function showStats() {
    const k = heroTab, h = save.heroes[k], free = MB.freePts(h), rc = MB.resetCost(h), T = MB.TREES.find(t => t.key === treeTab), used = MB.usedPts(h);
    syncCountDot(ui.querySelector('.invL .tabs [data-k="' + k + '"] .pt'), free, true);
    syncCountDot(ui.querySelector('.invL [data-act="stats"]'), free);
    const tabs = MB.TREES.map(t => '<button class="btn small ' + (t.key === treeTab ? 'gold' : '') + '" data-act="treetab" data-t="' + t.key + '">' + t.name + ' ' + (h.tr[t.key][0] + h.tr[t.key][1] + h.tr[t.key][2]) + '/30</button>').join('');
    const cols = T.cols.map((col, ci) => '<div class="tcol">' + col.map((nd, ri) => {
      const n = h.tr[T.key][ci], st = ri < n ? 'taken' : ri === n ? (free > 0 ? 'open' : 'next') : 'lock', B = MB.BON[nd[0]];
      return '<div class="tn ' + st + '"><button data-act="node" data-c="' + ci + '" data-r="' + ri + '">' + ART.icon(B.ic) + '</button><span>' + B.f(nd[1]) + '</span></div>';
    }).join('') + '</div>').join('');
    const sc = $('.treebox'), top = sc ? sc.scrollTop : 0;
    openModal('<div class="panel win" style="position:relative;width:820px"><button class="x" data-act="closestats">✕</button><h2 class="out">Прокачка: ' + heroLoc(k, 'name') + '</h2>' +
      '<div class="row" style="justify-content:space-between;margin-bottom:8px"><div style="display:flex;gap:8px">' + tabs + '</div><b class="out" style="font-size:18px">Свободных очков: ' + free + '</b></div>' +
      '<div class="paper treebox"><div class="tree">' + cols + '</div></div>' +
      '<p class="note" style="margin-top:6px;text-align:center">Одно очко за каждый уровень героя. Узел открывается, когда взят узел над ним. Очков хватит примерно на полтора дерева.</p>' +
      '<div class="foot" style="margin-top:8px"><button class="btn" data-act="resetpts" ' + (used && save.gems >= rc ? '' : 'disabled') + '>Сбросить очки прокачки ' + ic('gem') + rc + '</button><button class="btn green" data-act="closestats">Готово</button></div></div>');
    const ns = $('.treebox'); if (ns) ns.scrollTop = top;
  }

  function showBio(k) {
    const D = MB.HEROES[k], base = Object.keys(D.base)[0];
    const talentNames = {
      stun: T('оглушение', 'stun'),
      extra: T('доп. атака', 'extra attack'),
      block: T('блок', 'block'),
      ctrl: T('стойкость к контролю', 'crowd-control resist'),
      pierce: T('пробивание', 'pierce'),
      sup: T('сила лечения и щитов', 'healing and shield power')
    };
    const full = heroLoc(k, 'full');
    const title = heroLoc(k, 'bioTitle');
    const role = heroLoc(k, 'role');
    const paragraphs = heroBio(k);
    const skills = D.skills.map((s,i) => {
      // The biography uses the same canonical descriptions, icons and cooldowns as combat.
      const desc = skillLoc(k,i,'desc').replace(/\s*(?:Без перезарядки\.|Перезарядка:\s*\d+\s*ход(?:а|ов)?\.|No cooldown\.|Cooldown:\s*\d+\s*turns?\.)$/iu,'');
      const cd = s.cd ? T('Перезарядка: ', 'Cooldown: ') + s.cd + T(s.cd===1?' ход':s.cd>=2&&s.cd<=4?' хода':' ходов',s.cd===1?' turn':' turns') : T('Без перезарядки','No cooldown');
      return '<div class="hero-bioskill"><img src="'+ART.fxUrl('sk_'+k+'_'+(i+1))+'" alt=""><span><b>'+skillLoc(k,i,'name')+'</b><small>'+desc+'</small><em>'+cd+'</em></span></div>';
    }).join('');
    openModal('<div class="panel win hero-bio-modal"><button class="x" data-act="close">✕</button><div class="paper biobox"><img class="bio-' + k + '" src="' + ART.url(k, 'idle') + '" alt="">' +
      '<div class="hero-bio-content"><h2 style="text-align:left;margin:0">' + full + '</h2><div class="biosub">' + title + ' · ' + role + '</div>' +
      paragraphs.map(p => '<p>' + p + '</p>').join('') +
      '<div class="biotag">' + T('Врождённый талант:', 'Innate talent:') + ' ' + (talentNames[base] || base) + ' ' + D.base[base] + '%'+(k==='celestia'?T(' · +30% базового здоровья и атаки',' · +30% base HP and attack'):'')+'</div></div><div class="hero-bioskills">'+skills+'</div></div></div>');
  }

  /* ---------- Логово ---------- */
  function fmtLongT(ms) {
    if (!ms || ms <= 0) return '00:00:00';
    const totalSec = Math.ceil(ms / 1000);
    const days = Math.floor(totalSec / 86400);
    const rem = totalSec % 86400;
    const h = Math.floor(rem / 3600);
    const m = Math.floor((rem % 3600) / 60);
    const s = rem % 60;
    const hh = String(h).padStart(2, '0'), mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
    const dayLbl = I18N.lang === 'en' ? ' d. ' : ' д. ';
    return (days > 0 ? days + dayLbl : '') + hh + ':' + mm + ':' + ss;
  }
  function updateLairTimer() {
    const el = $('#lair-timer');
    if (!el || scene.mode !== 'lair') return;
    const remMs = Math.max(0, MB.lairNextResetMs(Date.now()) - Date.now());
    el.textContent = fmtLongT(remMs);
  }
  setInterval(updateLairTimer, 1000);

  function showLair() {
    scene = { mode: 'lair', bg: 'fon_cavetroll' };
    MUSIC.sync('menu'); BV = null; clock.speed = 1;
    const nDate = now();
    const lair = MB.lairState(save, nDate); persist();
    const maxAtt = MB.LAIR_WEEKLY.maxAttempts;
    const left = Math.max(0, maxAtt - (lair.used || 0));
    const remMs = Math.max(0, MB.lairNextResetMs(nDate.getTime()) - nDate.getTime());
    let cards = '';
    MB.CHAPTERS.forEach(C => {
      const open = !!save.bosses[C.n], maxD = lair.diff[C.boss] || 0;
      const bName = bossLoc(C.boss, 'name');
      cards += '<div class="panel lcard ' + (open ? '' : 'locked') + '"><img src="' + ART.url(C.boss) + '" alt=""><b class="out">' + bName + '</b>' +
        (open
          ? '<span class="note">' + T('Попыток на неделю:', 'Attempts this week:') + ' ' + left + ' ' + T('из', 'of') + ' ' + maxAtt + '</span>' + MB.LAIR.map((D, i) => {
              const oreAmt = MB.lairOreFor(C.boss, i);
              const dName = (I18N.lang === 'en' && LAIR_EN[i]) ? LAIR_EN[i] : D.name;
              return '<button class="btn ' + (i === 0 ? 'green' : i === 1 ? 'blue' : 'red') + '" data-act="lairfight" data-ch="' + C.n + '" data-d="' + i + '" ' + (left > 0 && i <= maxD ? '' : 'disabled') + '><span>' + dName + '</span>' + ic('ore') + '<span>' + oreAmt + '</span></button>';
            }).join('')
          : '<span class="note">' + T('Победите босса главы', 'Defeat chapter') + ' ' + C.n + ' ' + T('в кампании', 'boss in the campaign') + '</span>') + '</div>';
    });
    ui.innerHTML = topbar(t('lair'), 'hub') +
      '<div class="lair-top out"><span>' + T('Общих попыток на неделю:', 'Weekly attempts:') + ' <b>' + left + ' / ' + maxAtt + '</b></span><span>·</span><span>' + T('Обновление в Пн 00:00 (+3 UTC) через:', 'Resets Mon 00:00 (+3 UTC) in:') + ' <b id="lair-timer">' + fmtLongT(remMs) + '</b></span></div>' +
      '<div class="lair">' + cards + '</div>' +
      '<p class="out" style="position:absolute;left:0;right:0;bottom:18px;text-align:center;font-weight:700">' + T('Здесь добывается Руда для улучшения снаряжения. Попытка тратится даже при поражении.', 'Ore for gear upgrades is earned here. An attempt is spent even on defeat.') + '</p>';
    // Не гоняем HT() по экрану — строки уже через T()/bossLoc, иначе «опыт» ломает «попыток»
  }

  /* ---------- Ежедневный вход ---------- */
  function showDaily() {
    const d = MB.dailyState(save, now()); let days = '';
    MB.DAILY.forEach((R, i) => {
      const st = d.days[i];
      days += '<div class="day ' + st + '"><b>' + MB.DAY_NAMES[i] + '</b>' + (R.chest ? ART.icon('chest', MB.CHESTS[R.chest].col) : R.pot ? ART.icon('potion', '#5db3f0') : ic(R.sparks ? 'spark' : R.gems ? 'gem' : 'ore')) + R.text +
        (st === 'claimed' ? '<span class="mark">✔</span>' : st === 'missed' ? '<span class="mark">✕</span>' : st === 'locked' ? '<em>Серия прервана</em>' : '') + '</div>';
    });
    const dq = MB.dailyQuestState(save, now());
    const maxW = MB.DAILY_QUESTS[MB.DAILY_QUESTS.length - 1].wins;
    const pct = Math.min(100, Math.round((dq.wins / maxW) * 100));
    const mid = new Date(); mid.setHours(24, 0, 0, 0);
    const rem = mid - now();
    const hh = Math.floor(rem / 3600000), mm = Math.floor((rem % 3600000) / 60000);
    let marks = '';
    MB.DAILY_QUESTS.forEach((q, i) => {
      const left = Math.round(8 + (q.wins / maxW) * 84);
      const ready = dq.wins >= q.wins && !dq.claimed[i];
      const done = !!dq.claimed[i];
      const icon = q.chest ? ART.icon('chest', MB.CHESTS[q.chest].col) : q.pot ? ART.icon('potion', '#a855f7') : ic('spark');
      marks += '<div class="dqmark" style="left:' + left + '%">' +
        '<button class="dqgift' + (ready ? ' ready' : '') + (done ? ' done' : '') + '" data-act="dqclaim" data-i="' + i + '" ' + (ready ? '' : 'disabled') + '>' +
          icon + '<i class="dqnum">' + q.wins + '</i></button>' +
        '<span class="dqlabel">' + q.label + (done ? ' ✔' : '') + '</span></div>';
    });
    const questBlock = '<div class="dqbox"><div class="dqhead">Выигрывайте бои каждый день и забирайте награды!<br>Обновление через: <b>' + hh + 'ч ' + mm + 'м</b></div>' +
      
      '<div class="dqrow"><div class="dqcheck">' + ic('spark') + '</div><b class="dqcount">' + dq.wins + '/' + maxW + '</b>' +
      '<div class="dqtrack"><i style="width:' + Math.max(pct, 6) + '%"></i>' + marks + '</div></div></div>';
    openModal('<div class="panel win" style="position:relative;width:920px"><button class="x" data-act="close">✕</button><h2 class="out">Награда за вход</h2><div class="paper"><p style="font-weight:700">Заходите каждый день с понедельника по субботу — и в воскресенье заберёте 20 изумрудов. Пропущенный день сгорает, в понедельник серия начинается заново.</p>' +
      '<div class="daily">' + days + '</div>' + (d.broken ? '<p style="font-weight:800;color:#a02a1e">Серия прервана — новая начнётся в понедельник. Награды оставшихся дней недели всё равно можно забирать.</p>' : '') +
      questBlock + '</div>' +
      '<div class="foot"><button class="btn green" data-act="claim" ' + (d.canClaim ? '' : 'disabled') + '>' + (d.canClaim ? T('Забрать награду','Claim reward') : d.days[d.idx] === 'claimed' ? 'Сегодня уже получено' : 'Сегодня награды нет') + '</button></div></div>');
  }

  /* ---------- Энергия ---------- */
  function showEnergy(need) {
    showEnergy.need = need; const e = MB.energy(save, Date.now());
    const pots = Object.keys(MB.POTIONS).map(k => { const P = MB.POTIONS[k]; return '<div class="shopcard">' + ART.icon('potion', k === 's' ? '#5db3f0' : k === 'm' ? '#a855f7' : '#f5b301') + '<b>' + P.name + '</b><span>+' + P.amt + ' энергии</span><span>Есть: ' + save.potions[k] + '</span>' +
      '<button class="btn small green" data-act="drink" data-p="' + k + '" ' + (save.potions[k] ? '' : 'disabled') + '>Выпить</button></div>'; }).join('') + elixirCard('modal');
    openModal('<div class="panel win" style="position:relative;width:820px"><button class="x" data-act="close">✕</button><h2 class="out">' + (need ? 'Не хватает энергии' : 'Энергия') + '</h2>' +
      '<div class="paper"><p style="font-weight:800;font-size:19px;text-align:center">' + ic('energy').replace('<svg', '<svg style="width:26px;height:26px;vertical-align:-6px"') + ' ' + e.val + ' / ' + (e.max || MB.ENERGY.max) +
      ' · бой стоит ' + MB.ENERGY.cost + ' · +1 каждые ' + MB.ENERGY.regenMin + ' мин' + (e.next ? ' (следующая через ' + fmtT(e.next) + ')' : '') + '</p>' +
      '<p class="note" style="text-align:center">Банки можно пить сверх максимума. Купить их можно в магазине.</p><div class="shopgrid" style="margin-top:8px">' + pots + '</div></div>' +
      '<div class="foot"><button class="btn gold" data-act="shoptab" data-t="energy">' + ic('cart') + 'В магазин</button></div></div>');
  }

  // Эликсир расширения энергии: from — 'modal' (меню энергии, кнопка без обёртки) или 'shop' (вкладка магазина)
  function elixirCard(from) {
    const X = MB.ENERGY_ELIXIR, own = !!save.energyElixir;
    const btn = own ? '<button class="btn small green" disabled>Применён</button>'
      : '<button class="btn small blue" data-act="elixir" data-from="' + from + '" ' + (save.gems < X.gems ? 'disabled' : '') + '>' + ic('gem') + X.gems + '</button>';
    return '<div class="shopcard">' + ART.icon('potion', X.col) + '<b>' + X.name + '</b><span>+' + X.add + ' к максимуму энергии</span><div class="shopcard-btns">' + btn + '</div></div>';
  }
  function elixirConfirm(from) {
    const X = MB.ENERGY_ELIXIR; elixirConfirm.from = from;
    if (save.energyElixir || save.gems < X.gems) return;
    openModal('<div class="panel win" style="width:600px"><h2 class="out">' + X.name + '</h2><div class="paper" style="text-align:center;font-weight:700">' +
      'Максимум энергии вырастет на ' + X.add + ': с ' + MB.energyMax(save) + ' до ' + (MB.energyMax(save) + X.add) + '.' +
      '<p class="note" style="margin-top:8px">Покупка разовая и действует навсегда, повторно купить эликсир нельзя. Саму энергию он не добавляет: шкала просто становится больше.</p></div>' +
      '<div class="foot"><button class="btn green" data-act="elixirbuy">Купить ' + ic('gem') + X.gems + '</button><button class="btn" data-act="elixircancel">Отмена</button></div></div>');
  }

  /* ---------- Магазин ---------- */
  let shopTab = 'chests';
  function showShop(tab, backTo) {
    if (backTo) showShop.back = backTo;
    else if (!showShop.back) showShop.back = 'hub';
    if (tab) shopTab = tab; closeModal();
    scene = { mode: 'menu', bg: scene.bg };
    MUSIC.sync('menu'); BV = null;
    const tabs = [['chests', T('Сундуки','Chests')], ['energy', T('Энергия','Energy')], ['elemental', T('Эл. энергия','Elemental')], ['ore', T('Руда','Ore')], ['free', adsOff() ? T('Подарки','Gifts') : T('Реклама','Ads')], ['heroes', T('Герои','Heroes')], ['gems', T('Изумруды','Emeralds')], ['clan', T('Лавка Клана','Clan Shop')]].map(x => '<button class="btn small ' + (shopTab === x[0] ? 'gold' : '') + '" data-act="shoptab" data-t="' + x[0] + '">' + x[1] + (x[0] === 'free' && shopFreeLeft() ? ' (' + shopFreeLeft() + ')' : '') + '</button>').join('');
    let banner = '', cards = '', gridCls = 'shopgrid', foot = '';
    const price = (gems, i) => '<button class="btn small blue" data-act="buygems" data-i="' + i + '" ' + (save.gems < gems ? 'disabled' : '') + '>' + ic('gem') + gems + '</button>';
    showShop.items = [];
    const add = (o) => { showShop.items.push(o); return showShop.items.length - 1; };
    if (shopTab === 'chests') {
      MB.SHOP.chests.forEach(x => {
        const C = MB.CHESTS[x.chest], i = add({ gems: x.gems, chest: x.chest });
        cards += '<div class="shopcard">' + ART.icon('chest', C.col) + '<b>' + chestName(x.chest) + '</b><span>' + T('1 вещь (', '1 item (') + rarityLoc(C.chance.indexOf(100)).toLowerCase() + ')</span><div class="shopcard-btns">' + price(x.gems, i) + '</div></div>';
      });
    }
    if(shopTab==='elemental'){
      petPage='shop';const p=MB.petState(save), pending=petJournal();
      banner='<div class="paper shopbanner pet-shop-banner">'+petEnergyIcon()+'<div><b>'+T('Элементальная энергия: ','Elemental energy: ')+fmtN(p.energy)+'</b><span class="note">'+T('Для улучшения питомцев до 60 уровня','Upgrade companions up to level 60')+'</span></div><button class="btn small blue" data-act="pets">'+T('Питомцы','Companions')+'</button>'+(pending?'<button class="btn small green" data-act="petretry">'+T('Восстановить','Recover')+'</button>':'')+'</div>';
      MB.PET_PACKS.forEach((pack,i)=>{cards+='<div class="shopcard pet-pack">'+petEnergyIcon()+'<b>'+fmtN(pack.energy)+' '+T('энергии','energy')+'</b><div class="shopcard-btns"><button class="btn small gold" data-act="petpack" data-i="'+i+'"'+(petBusy||pending||save.gems<pack.gems?' disabled':'')+'>'+ic('gem')+pack.gems+'</button></div></div>';});
      foot='<p class="note out shopfoot">'+T('Бесплатную энергию можно получить в разделе «Питомцы» за просмотр рекламы (до 5 в сутки).','Free energy is available in Companions for watching ads (up to 5 daily).')+'</p>';
    }
    if (shopTab === 'energy') {
      Object.keys(MB.POTIONS).forEach(k => {
        const P = MB.POTIONS[k], i = add({ gems: P.gems, pot: k });
        cards += '<div class="shopcard">' + ART.icon('potion', k === 's' ? '#5db3f0' : k === 'm' ? '#a855f7' : '#f5b301') + '<b>' + potionName(k) + '</b><span>+' + P.amt + ' ' + T('энергии', 'energy') + ' · ' + T('есть', 'owned') + ' ' + save.potions[k] + '</span><div class="shopcard-btns">' + price(P.gems, i) + '</div></div>';
      });
      cards += elixirCard('shop');
    }
    if (shopTab === 'ore') {
      MB.SHOP.ore.forEach(x => {
        const i = add({ gems: x.gems, ore: x.ore });
        cards += '<div class="shopcard">' + ic('ore') + '<b>' + x.ore + ' ' + T('Руды', 'Ore') + '</b><span>' + T('для рангов снаряжения', 'for gear ranks') + '</span><div class="shopcard-btns">' + price(x.gems, i) + '</div></div>';
      });
    }
    if (shopTab === 'clan') {
      gridCls = 'shopgrid clan-grid';
      const ccImg = '<img class="mb-ic" src="assets/ui/clan_coin.webp" alt="" style="width:20px;height:20px;vertical-align:-4px">';
      banner = '<div class="paper shopbanner"><img src="assets/ui/clan_coin.webp" alt=""><div><b>Клановые монеты: ' + (save.ccoin || 0) + '</b><span class="note">За бой с клановым боссом: +20 монет, за победу: +400 всем соклановцам. Ключи: 2 бесплатно раз в неделю.</span></div></div>';
      MB.CLAN_SHOP.forEach(x => {
        const i = add(x);
        if (x.kind === 'sparks') cards += '<div class="shopcard">' + ic('spark') + '<b>' + x.n + ' Искр</b><span>пак за монеты</span><div class="shopcard-btns"><button class="btn small gold" data-act="buygems" data-i="' + i + '" ' + ((save.ccoin || 0) < x.cc ? 'disabled' : '') + '>' + ccImg + x.cc + '</button></div></div>';
        if (x.kind === 'ore') cards += '<div class="shopcard">' + ic('ore') + '<b>' + x.n + ' Руды</b><span>пак за монеты</span><div class="shopcard-btns"><button class="btn small gold" data-act="buygems" data-i="' + i + '" ' + ((save.ccoin || 0) < x.cc ? 'disabled' : '') + '>' + ccImg + x.cc + '</button></div></div>';
        if (x.kind === 'chest') { const C = MB.CHESTS[x.chest]; cards += '<div class="shopcard">' + ART.icon('chest', C.col) + '<b>' + chestName(x.chest) + '</b><span>' + T('1 вещь (', '1 item (') + rarityLoc(C.chance.indexOf(100)).toLowerCase() + ')</span><div class="shopcard-btns"><button class="btn small gold" data-act="buygems" data-i="' + i + '" ' + ((save.ccoin || 0) < x.cc ? 'disabled' : '') + '>' + ccImg + x.cc + '</button></div></div>'; }
        if (x.kind === 'key') cards += '<div class="shopcard boss-key-product"><img class="mb-ic" src="assets/ui/key_clan.webp" alt=""><b>Ключ босса</b><span>+1 бой · есть: ' + MB.clanKeys(save) + '</span><div class="shopcard-btns"><button class="btn small blue" data-act="buygems" data-i="' + i + '" ' + (save.gems < x.gems ? 'disabled' : '') + '>' + ic('gem') + x.gems + '</button></div></div>';
      });
    }
    if (shopTab === 'free' && !adsOff()) {
      const L = adsLeft(), amt = adReward();
      const PL = potAdsLeft(), pMax = MB.SHOP.ads.potPerDay || 5, pKey = MB.SHOP.ads.potType || 's', P = MB.POTIONS[pKey];
      const adResetTarget = MB.nextAdsResetMs(now());
      const adResetLeft = Math.max(0, adResetTarget - Date.now());
      const adResetStr = MB.formatDuration(adResetLeft, true, I18N.lang);
      const adH = MB.ADS_RESET_UTC_HOUR != null ? MB.ADS_RESET_UTC_HOUR : 3;
      const adM = MB.ADS_RESET_UTC_MINUTE != null ? MB.ADS_RESET_UTC_MINUTE : 0;
      const adTimeLbl = String(adH).padStart(2, '0') + ':' + String(adM).padStart(2, '0') + ' UTC';
      // Плашка сброса — отдельной строкой между вкладками и карточками
      banner = '<div class="paper shopbanner ad-reset-banner">' +
        '<div style="flex:1;text-align:center">' +
          '<b>' + T('Сброс лимитов рекламы', 'Ad limits reset') + '</b>' +
          '<span class="note">' + T('Обновление каждый день в', 'Refreshes every day at') + ' <b>' + adTimeLbl + '</b> · ' + T('До сброса:', 'Until reset:') + ' <b id="shop-ads-reset-timer" style="color:#c4841a" data-target="' + adResetTarget + '">' + adResetStr + '</b></span>' +
        '</div></div>';
      const pNm = potionName(pKey);
      cards += '<div class="shopcard wide">' + ic('spark') + '<b>' + T('Реклама за Искры', 'Ad for Sparks') + '</b><span>' + T('Посмотрите короткий ролик и получите', 'Watch a short video and get') + ' ' + amt + ' ' + T('Искр', 'Sparks') + '. ' + T('Осталось сегодня:', 'Left today:') + ' <b id="shop-ads-left">' + L + '</b> ' + T('из', 'of') + ' ' + MB.SHOP.ads.perDay + '.</span>' +
        '<div class="shopcard-btns"><button class="btn small green" data-act="ad" ' + (L ? '' : 'disabled') + '>▶ ' + T('Смотреть', 'Watch') + '</button></div></div>';
      cards += '<div class="shopcard wide">' + ART.icon('potion', '#5db3f0') + '<b>' + T('Реклама за', 'Ad for') + ' ' + pNm + '</b><span>' + T('Посмотрите короткий ролик и получите', 'Watch a short video and get') + ' ' + pNm + ' (+' + P.amt + ' ' + T('энергии', 'energy') + '). ' + T('Осталось сегодня:', 'Left today:') + ' <b id="shop-pot-ads-left">' + PL + '</b> ' + T('из', 'of') + ' ' + pMax + '.</span>' +
        '<div class="shopcard-btns"><button class="btn small green" data-act="adpot" ' + (PL ? '' : 'disabled') + '>▶ ' + T('Смотреть', 'Watch') + '</button></div></div>';
    }
    if (shopTab === 'free' && adsOff()) {
      const G = MB.SHOP.gift, left = giftLeft(), pKey = G.potType || 's', P = MB.POTIONS[pKey], pNm = potionName(pKey);
      const resetTarget = MB.nextAdsResetMs(now());
      const resetStr = MB.formatDuration(Math.max(0, resetTarget - Date.now()), true, I18N.lang);
      const rH = MB.ADS_RESET_UTC_HOUR != null ? MB.ADS_RESET_UTC_HOUR : 3;
      const rM = MB.ADS_RESET_UTC_MINUTE != null ? MB.ADS_RESET_UTC_MINUTE : 0;
      const rLbl = String(rH).padStart(2, '0') + ':' + String(rM).padStart(2, '0') + ' UTC';
      banner = '<div class="paper shopbanner ad-reset-banner">' +
        '<div style="flex:1;text-align:center">' +
          '<b>' + T('Ежедневный подарок', 'Daily gift') + '</b>' +
          '<span class="note">' + T('Обновление каждый день в', 'Refreshes every day at') + ' <b>' + rLbl + '</b> · ' + T('До обновления:', 'Until refresh:') + ' <b id="shop-ads-reset-timer" style="color:#c4841a" data-target="' + resetTarget + '">' + resetStr + '</b></span>' +
        '</div></div>';
      cards += '<div class="shopcard wide">' + ic('spark') + '<b>' + T('Подарок дня', 'Gift of the day') + '</b><span>' + T('Заходите каждый день и забирайте', 'Come back daily and claim') + ' ' + G.sparks + ' ' + T('Искр', 'Sparks') + ' + ' + pNm + ' (+' + P.amt + ' ' + T('энергии', 'energy') + ').</span>' +
        '<div class="shopcard-btns"><button class="btn small green" data-act="gift" ' + (left ? '' : 'disabled') + '>' + (left ? T('Забрать', 'Claim') : T('Получено', 'Claimed')) + '</button></div></div>';
    }
    if (shopTab === 'heroes') {
      gridCls = 'shopgrid heroes-grid';
      MB.SKIN_PACKS.forEach(p => {
        const owned = save.skins && save.skins[p.hero] === p.id;
        cards += '<div class="shopcard pack '+(p.hero==='knight'?'solar-pack':'')+'">' + '<img class="packimg" src="assets/sprites/' + p.id + '_idle.webp" onerror="this.src=ART.url(\'' + p.id + '\',\'idle\')" alt="">' + '<b>' + p.name + '</b><span>' + (p.hero==='viking'?'5 эксклюзивных легендарных вещей и золотой облик. Только для Торвальда.':p.desc) + '</span><div class="shopcard-btns">' +
          (owned ? '<span class="owned pack-owned">✔ Куплено<br><small>Облик в меню героя</small></span>' : price(p.gems, add({ gems: p.gems, pack: p.id }))) + '</div></div>';
      });
      MB.HERO_ORDER.filter(k => MB.HEROES[k].shop).forEach(k => {
        const H = MB.HEROES[k], own = save.unlocked.indexOf(k) >= 0;
        cards += '<div class="shopcard hero"><img src="' + ART.url(k, 'idle') + '" alt=""><b>' + H.full + '</b><span>' + H.role + '</span><div class="shopcard-btns">' +
          (own ? '<span class="owned">✔ В отряде</span>' : '<button class="btn small gold" data-act="buyreal" data-hero="' + k + '"' + payDis() + '>' + payLabel(H.shop.price, H.shop.votes) + '</button>') +
          '<button class="btn small" data-act="bioshop" data-k="' + k + '">История</button></div></div>';
      });
      foot = vkgFoot() || ((window.VKP && VKP.active) || window.PikabuSDK ? '' : '<p class="note out shopfoot">' + T('Это прототип: покупки за рубли тестовые, деньги не списываются. В игре здесь откроется оплата площадки.', 'Prototype: ruble purchases are simulated and not charged. Platform billing will appear in the live build.') + '</p>');
    }
    if (shopTab === 'gems') {
      MB.SHOP.gems.forEach((x, i) => {
        cards += '<div class="shopcard">' + ic('gem') + '<b>' + x.gems + ' ' + T('Изумрудов', 'Emeralds') + '</b><span>' + (i === 3 ? T('Лучшая цена','Best value') : i === 2 ? T('Популярно','Popular') : T('Набор изумрудов','Emerald pack')) + '</span><div class="shopcard-btns"><button class="btn small gold" data-act="buyreal" data-g="' + i + '"' + payDis() + '>' + payLabel(x.rub, x.votes) + '</button></div></div>';
      });
      foot = vkgFoot() || ((window.VKP && VKP.active) || window.PikabuSDK ? '' : '<p class="note out shopfoot">' + T('Это прототип: покупки за рубли тестовые, деньги не списываются. В игре здесь откроется оплата площадки.', 'Prototype: ruble purchases are simulated and not charged. Platform billing will appear in the live build.') + '</p>');
    }
    ui.innerHTML = topbar(t('shop'), showShop.back || 'hub') + '<div class="shop shop-fit"><div class="tabs" style="justify-content:flex-start;margin-bottom:10px;flex:none">' + tabs + '</div>' + banner + '<div class="' + gridCls + '">' + cards + '</div>' + foot + '</div>';
    applyUILang();
    if (shopTab === 'free') { startShopAdsResetTimer(); if (window.VKG && VKG.active) VKG.preloadAds(); }
    else stopShopAdsResetTimer();
  }

  /* ---------- Живой таймер сброса рекламы (00:00 UTC+3) ---------- */
  let shopAdsResetTimerId = 0;
  function stopShopAdsResetTimer() {
    if (shopAdsResetTimerId) {
      clearInterval(shopAdsResetTimerId);
      shopAdsResetTimerId = 0;
    }
  }
  function startShopAdsResetTimer() {
    stopShopAdsResetTimer();
    if (!document.getElementById('shop-ads-reset-timer')) return;
    const tick = () => {
      const node = document.getElementById('shop-ads-reset-timer');
      if (!node || !document.querySelector('.shop')) {
        stopShopAdsResetTimer();
        return;
      }
      let target = +node.getAttribute('data-target');
      if (!target || !isFinite(target)) {
        target = MB.nextAdsResetMs(new Date());
        node.setAttribute('data-target', String(target));
      }
      const left = target - Date.now();
      if (left <= 0) {
        node.textContent = '0м 00с';
        stopShopAdsResetTimer();
        // Ровно 03:00 UTC — новый рекламный день
        if (!adsOff()) ensureAdsDay();
        persist();
        toast(adsOff() ? T('Новый ежедневный подарок!', 'New daily gift!') : 'Лимиты рекламы обновлены!');
        setTimeout(() => {
          if (document.querySelector('.shop') && shopTab === 'free') showShop('free');
        }, 80);
        return;
      }
      node.textContent = MB.formatDuration(left, true, I18N.lang);
    };
    tick();
    shopAdsResetTimerId = setInterval(tick, 1000);
  }

  function buy(i) {
    const o = showShop.items[i]; if (!o) return;
    if (o.pack) {
      const items=MB.buySkinPack(save,o.pack),p=MB.SKIN_PACKS.find(x=>x.id===o.pack);
      if(!items){showShop();return;}
      persist(); syncSkins(); pushRating(true);
      openModal('<div class="panel win" style="width:720px"><h2 class="out">' + p.name + '</h2><div class="paper" style="text-align:center">' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' + items.map(it => '<div class="slot big' + (MB.isExclusiveItem(it) ? ' exclusive-slot' : '') + '" style="' + slotBg(it) + '" title="' + MB.itemName(it, p.hero) + '">' + ART.itemIcon(it, p.hero) + '</div>').join('') + '</div>' +
        '<p style="font-weight:700;margin-top:10px">Золотой облик ' + heroLoc(p.hero, 'name') + ' уже включён — переключить его можно кнопкой в меню героя.</p>' +
        '<p class="note" style="margin-top:6px">Вещи лежат в сумке на экране «Герои» и подходят только ' + (p.heroDat || heroLoc(p.hero, 'name')) + '.</p></div>' +
        '<div class="foot"><button class="btn green" data-act="closeopen">Отлично</button></div></div>');
      return;
    }
    if(o.kind==='key'&&netOn()){secureBossBuy();return;}
    if (o.cc) { if ((save.ccoin || 0) < o.cc) return; save.ccoin -= o.cc; }
    else if (o.gems) { if (save.gems < o.gems) return; save.gems -= o.gems; }
    if (o.kind === 'key') { save.ckeys.paid++; persist(); showShop(); toast('Ключ кланового босса куплен! Ключей: ' + MB.clanKeys(save)); return; }
    if (o.kind === 'sparks') { save.sparks += o.n; toast('+' + o.n + ' Искр'); }
    if (o.kind === 'ore') { save.ore += o.n; toast('+' + o.n + ' Руды'); }
    if (o.ore) { save.ore += o.ore; toast('+' + o.ore + ' Руды'); }
    if (o.pot) { save.potions[o.pot]++; toast(T('Куплено: ', 'Purchased: ') + potionName(o.pot)); }
    persist();
    if (o.chest) { const it = grantChest(MB.topChapter(save), o.chest); persist(); openModal('<div class="panel win" style="width:640px"><h2 class="out">' + (I18N.lang==='en' && CHEST_EN[o.chest] ? CHEST_EN[o.chest] : MB.CHESTS[o.chest].name) + '</h2><div class="paper">' + itemCardHtml(it, save.team[0], false) + '<p class="note" style="margin-top:6px">Вещь лежит в сумке на экране «Герои».</p></div><div class="foot"><button class="btn green" data-act="closeopen">Отлично</button></div></div>'); }
    else showShop();
  }
  /* ---------- VK Games: цены в голосах ---------- */
  const vkgOn = () => !!(window.VKG && VKG.active);
  function votesWord(n) { const a = n % 100, b = n % 10; return a > 10 && a < 15 ? 'голосов' : b === 1 ? 'голос' : b > 1 && b < 5 ? 'голоса' : 'голосов'; }
  /** Подпись на кнопке покупки: в VK Games только голоса (рубли там принимать нельзя), на остальных площадках — рубли. */
  function payLabel(rub, votes) { return vkgOn() ? votes + ' ' + T(votesWord(votes), votes === 1 ? 'vote' : 'votes') : rub + ' ₽'; }
  const payDis = () => (vkgOn() && !VKG.platformPay()) ? ' disabled' : '';
  function vkgFoot() {
    if (!vkgOn()) return '';
    return VKG.platformPay() ? '' : '<p class="note out shopfoot">' + T('Покупки за голоса недоступны на этой платформе. Откройте игру на сайте ВКонтакте или в приложении для Android.', 'Purchases with votes are not available on this platform.') + '</p>';
  }
  /** Провайдер оплаты, подтверждающий заказы через наш сервер: VK Games или VK Play */
  const payProv = () => vkgOn() ? VKG : ((window.VKP && VKP.canPay()) ? VKP : null);
  /* ---------- Платежи VK Play / VK Games ---------- */
  function vkpProductId(d) { return d.hero ? 'hero_' + d.hero : 'gems_' + MB.SHOP.gems[+d.g].gems; }
  function vkpGrant(productId) {
    let m = /^gems_(\d+)$/.exec(productId);
    if (m) { const n = +m[1]; save.gems += n; setTimeout(() => SFX.play('gem_gain', 0.74), 180); toast('+' + n + ' ' + T('Изумрудов', 'Emeralds')); return true; }
    m = /^hero_(\w+)$/.exec(productId);
    if (m && MB.HEROES[m[1]]) {
      if (save.unlocked.indexOf(m[1]) < 0) { save.unlocked.push(m[1]); setTimeout(() => SFX.play('hero_unlock', 0.84), 220); }
      toast(heroLoc(m[1], 'full') + T(' в вашем отряде!', ' joined your squad!')); return true;
    }
    return false;
  }
  let vkpClaiming = false;
  /** Забирает оплаченные заказы: начисляет у себя (один раз на заказ — ведём список в сохранении) и подтверждает серверу. */
  function vkpClaimPending() {
    if(sessionBlocked()||sessionPilot())return;
    const P = payProv();
    if (vkpClaiming || !P || !P.canPay()) return;
    vkpClaiming = true;
    P.pending().then(list => {
      let granted = false;
      list.forEach(o => {
        if (!save.paidOrders) save.paidOrders = [];
        if (save.paidOrders.indexOf(o.orderId) < 0) {
          if (!vkpGrant(o.productId)) return;
          save.paidOrders.push(o.orderId); if (save.paidOrders.length > 300) save.paidOrders.shift();
          granted = true;
        }
      });
      if (granted) { persist(); if (MB.net && MB.net.cloud) MB.net.cloud.pushNow(false); }
      // подтверждаем после того, как начисление записано в сохранение
      setTimeout(() => list.forEach(o => { if (save.paidOrders && save.paidOrders.indexOf(o.orderId) >= 0) P.ack(o.orderId).catch(() => {}); }), 600);
      if (granted && document.querySelector('.shop')) showShop();
    }).catch(() => {}).then(() => { vkpClaiming = false; });
  }
  const onPaidHandler = () => { setTimeout(vkpClaimPending, 800); setTimeout(vkpClaimPending, 4000); setTimeout(vkpClaimPending, 12000); };   // уведомление ВК может прийти на сервер с задержкой
  if (window.VKP) VKP.onPaid = onPaidHandler;
  if (window.VKG) VKG.onPaid = onPaidHandler;
  if (window.VKP || window.VKG) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') vkpClaimPending(); });
  function vkgBuy(d) {
    if (!VKG.canPay()) { toast(VKG.platformPay() ? T('Не удалось подключиться к аккаунту ВКонтакте. Перезапустите игру.', 'Could not connect to your VK account. Restart the game.') : T('Покупки за голоса недоступны на этой платформе', 'Purchases are not available on this platform')); return; }
    VKG.pay(vkpProductId(d)).catch(e => {
      if (e && e.code === 'cancelled') return;
      console.warn('[vkg] pay', e && (e.code || e.message));
      toast(T('Не удалось открыть окно оплаты, попробуйте позже', 'Could not open the payment window, try again later'));
    });
  }
  function vkpBuy(d) {
    if (!VKP.canPay()) {
      const need = VKP.active && VKP.loginStatus === 0;
      openModal('<div class="panel win" style="width:600px"><h2 class="out">' + T('Покупка', 'Purchase') + '</h2><div class="paper" style="text-align:center;font-weight:700">' +
        (need ? T('Чтобы покупать, войдите в аккаунт VK Play. Так покупки и прогресс сохранятся на любом устройстве.', 'Sign in to VK Play to buy. Purchases and progress will follow you across devices.') :
                T('Не удалось подключиться к аккаунту VK Play. Обновите страницу и попробуйте ещё раз.', 'Could not connect to your VK Play account. Reload the page and try again.')) + '</div>' +
        '<div class="foot">' + (need ? '<button class="btn green" data-act="vkplogin">' + T('Войти', 'Sign in') + '</button>' : '') + '<button class="btn" data-act="close">' + T('Закрыть', 'Close') + '</button></div></div>');
      return;
    }
    VKP.pay(vkpProductId(d)).catch(e => {
      const map = { already_owned: T('Этот герой уже куплен', 'You already own this hero'), billing_not_configured: T('Оплата временно недоступна', 'Payments are temporarily unavailable') };
      console.warn('[vkp] pay', e && (e.code || e.message), e && e.data);
      toast(map[e.code] || (T('Не удалось открыть оплату, попробуйте позже', 'Could not open the payment window, try again later') + ' (' + ((e && (e.code || e.message)) || '?') + ')'));
    });
  }
  let pkbBillingBusy=false, pkbRecoverPolling=false, pkbBilling=null, pkbBillingSdk=null;
  function pkbSession(){
    const a=window.PKBAUTH;
    return a?.expected&&a.key&&save?.playerId===a.id?{id:a.id,key:a.key}:null;
  }
  // Protected accounts alone use this bridge. Legacy users retain the old checkout.
  const pikabuSessionPaymentAllowed=()=>sessionPilot()&&!!pkbSession();
  async function pikabuCheckoutReady(){
    try{const r=await MB.net.api('GET','/pikabu/checkout-status',undefined,{retries:0});return r?.ok===true&&r.available===true;}catch{return false;}
  }
  function pkbProvider(){
    if(!pikabuSessionPaymentAllowed())return null;
    const sdk=window.PikabuSDK;
    if(!pkbSession()||!sdk?.store||!window.MBPikabuPurchases)return null;
    if(pkbBilling&&pkbBillingSdk===sdk)return pkbBilling;
    pkbBillingSdk=sdk;
    pkbBilling=MBPikabuPurchases.create({
      sdk,getPlayer:pkbSession,
      request:(path,body,key)=>MB.net.api('POST',path,body,{key,timeoutMs:40000,retries:0}),
      apply:async remote=>{
        return applyPikabuCredit(remote);
      }
    });
    return pkbBilling;
  }
  function pkbSafe(){
    return !sessionBlocked()&&pikabuSessionPaymentAllowed()&&gameAssetsReady&&!BV&&!trainingStarting&&!petBusy&&!forgeBusy&&!expeditionPending&&!newYearBusy&&!abyssBusy&&!evSyncBusy&&!normalAdBusy&&!pkbBillingBusy;
  }
  async function pikabuBuy(productId){
    if(!pkbSafe())return;
    const provider=pkbProvider();
    if(!provider){toast('Войдите в аккаунт Пикабу и перезапустите игру перед покупкой.');return;}
    pkbBillingBusy=true;let locked=false;
    try{
      locked=await MB.net.cloud.lockBoss(true);
      if(!locked){toast('Не удалось синхронизировать прогресс. Оплата не открыта.');return;}
      if(!await pikabuCheckoutReady()||sessionBlocked()){toast('Защищённая оплата пока недоступна.');return;}
      const r=await provider.checkout(productId);
      if(!r.success){
        if(r.reason==='NON_CONSUMABLE_ALREADY_OWNED'){toast('Восстанавливаем приобретённого героя.');setTimeout(pikabuRecover,500);}
        else if(r.reason!=='USER_CANCELLED')toast('Покупка не завершена: '+(r.reason||'ошибка'));
        return;
      }
      if(sessionBlocked())return;
      toast('Покупка начислена и сохранена.');SFX.play('gem_gain',0.74);showShop();
    }catch(e){
      if(e&&e.code==='already_owned')toast('Этот герой уже в вашем отряде.');
      else toast('Не удалось подтвердить покупку. Если оплата прошла, товар будет восстановлен автоматически.');
      setTimeout(pikabuRecover,1500);
    }finally{if(locked)MB.net.cloud.unlockBoss();pkbBillingBusy=false;}
  }
  async function pikabuRecover(){
    const canRecover=()=>pkbSafe()&&!document.hidden&&!modal?.classList.contains('on')&&(scene.mode==='hub'||!!document.querySelector('.shop'));
    if(pkbRecoverPolling||!canRecover())return;
    const provider=pkbProvider();if(!provider||!MB.net.cloud.status().rev)return;
    pkbRecoverPolling=true;let locked=false,handling=false;
    try{
      // Reading the SDK list must not block playing if nothing is pending.
      const list=await provider.list();
      if(!list.length||!canRecover())return;
      handling=true;pkbBillingBusy=true;
      locked=await MB.net.cloud.lockBoss(true);
      if(!locked)return;
      // One receipt per pass keeps the UI responsive even on a slow network.
      try{
        const r=await provider.claim(list[0]);
        if(r.changed)toast('Покупка восстановлена.');
        if(document.querySelector('.shop'))showShop();else refreshTop();
        if(list.length>1)setTimeout(pikabuRecover,500);
      }catch(e){ /* Keep the SDK receipt pending. Next visible session will retry. */ }
    }catch(e){ /* Network unavailable; no entitlement lost. */ }
    finally{if(locked)MB.net.cloud.unlockBoss();if(handling)pkbBillingBusy=false;pkbRecoverPolling=false;}
  }
  if(window.PKBAUTH?.expected){
    window.addEventListener('online',()=>void pikabuRecover());
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void pikabuRecover();});
    setInterval(()=>{void recoverPikabuAds().then(pikabuRecover);},30000);
  }

  const pkbAdPrefix=id=>'mb_pikabu_ad_outcome_v1_'+id+'_';
  async function applyPikabuCredit(remote){
    if(!pkbSession()||sessionBlocked()||!await activeSession.check())return false;
    const prefs=Object.fromEntries(['auto','speed','musicMuted','musicVol','sfxVol','sfxMuted','lang'].map(k=>[k,save[k]]));
    if(sessionBlocked()||remote.rev<MB.net.cloud.status().rev||!applyRemoteSave(remote.data,'pikabu-credit'))return false;
    Object.assign(save,prefs);MB.net.cloud.acceptBoss(remote);persist();return true;
  }
  async function finishPikabuAd(p,ticket,kind,rewarded){
    const journal=pkbAdPrefix(p.id)+ticket;
    // Confirmation from SDK is persisted before request; no guessed rewards.
    try{localStorage.setItem(journal,JSON.stringify({id:ticket,kind,rewarded}));}catch{/* Still submit confirmed SDK result if storage becomes unavailable. */}
    const r=await MB.net.api('POST','/pikabu/ad-finish',{playerId:p.id,id:ticket,kind,rewarded},{key:p.key,timeoutMs:40000,retries:0});
    if(!r?.ok||r.id!==ticket||r.kind!==kind||r.state!==(rewarded?'credited':'cancelled'))throw Error('ad_storage_unavailable');
    try{localStorage.removeItem(journal);}catch{}
    if(rewarded&&!sessionBlocked()){
      if(!await applyPikabuCredit(r)){activeSession.requireResync();return false;}
    }
    return true;
  }
  async function pikabuAd(kind){
    if(!pkbSafe()||!['sparks','pot','pet'].includes(kind))return;
    if(kind==='sparks'&&!adsLeft()||kind==='pot'&&!potAdsLeft()||kind==='pet'&&petAdCount(MB.petState(save))>=5)return;
    const p=pkbSession(),provider=rewardProvider();if(!provider){toast('Реклама сейчас недоступна');return;}
    const ticket=bossUuid(),journal=pkbAdPrefix(p.id)+ticket;
    pkbBillingBusy=true;let locked=false;
    try{
      // Check persistence before showing an ad, then keep local game writes paused.
      localStorage.setItem(journal,JSON.stringify({id:ticket,kind,watching:true}));
      locked=await MB.net.cloud.lockBoss(true);
      if(!locked||sessionBlocked())throw Error('cloud_sync_required');
      const started=await MB.net.api('POST','/pikabu/ad-start',{playerId:p.id,id:ticket,kind},{key:p.key,timeoutMs:40000,retries:0});
      if(!started?.ok||started.id!==ticket||started.state!=='pending')throw Error('ad_storage_unavailable');
      if(sessionBlocked()){await finishPikabuAd(p,ticket,kind,false);return;}
      audioLifecycle.set('rewarded',true);
      let awarded=false;
      try{awarded=await provider();}catch(e){if(e.message!=='no_ads')throw e;}
      const done=await finishPikabuAd(p,ticket,kind,awarded===true);
      if(!sessionBlocked()&&done){
        toast(awarded?(kind==='pet'?'+10 элементальной энергии':kind==='pot'?'+1 зелье энергии':'+100 Искр'):'Реклама не просмотрена или недоступна');
        if(kind==='pet')petRender();else showShop('free');
      }
    }catch(e){if(!sessionBlocked())toast('Не удалось завершить рекламу. Подтверждённая награда будет восстановлена при подключении.');}
    finally{audioLifecycle.set('rewarded',false);if(locked)MB.net.cloud.unlockBoss();pkbBillingBusy=false;}
  }
  async function recoverPikabuAds(){
    if(!pkbSafe()||document.hidden||modal?.classList.contains('on'))return;
    const p=pkbSession(),prefix=pkbAdPrefix(p.id);
    let records=[];
    try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix)){const r=JSON.parse(localStorage.getItem(k));if(typeof r?.rewarded==='boolean')records.push(r);}}}catch{return;}
    if(!records.length)return;
    pkbBillingBusy=true;let locked=false;
    try{
      locked=await MB.net.cloud.lockBoss(true);if(!locked)return;
      const r=records[0];await finishPikabuAd(p,r.id,r.kind,r.rewarded);
      if(!sessionBlocked()){if(document.querySelector('.shop'))showShop(shopTab);else if(ui.querySelector('.pet-page'))petRender();else refreshTop();}
    }catch{}finally{if(locked)MB.net.cloud.unlockBoss();pkbBillingBusy=false;}
  }
  function buyReal(d) {
    if(sessionBlocked())return;
    if(sessionPilot()){
      if(!pkbSession()){toast('Защищённая покупка недоступна');return;}
      const productId=d.hero?(d.hero==='archer'?'hero_yarra':d.hero==='boar'?'hero_pig':'hero_'+d.hero):('gems_'+MB.SHOP.gems[+d.g].gems);
      void pikabuBuy(productId);return;
    }
    if (vkgOn()) { vkgBuy(d); return; }
    if (window.VKP && VKP.active) { vkpBuy(d); return; }
    const sdk = window.PikabuSDK;
    if (sdk && sdk.store && typeof sdk.store.purchase === 'function') {
      const productId = d.hero
        ? (d.hero === 'archer' ? 'hero_yarra' : d.hero === 'boar' ? 'hero_pig' : 'hero_' + d.hero)
        : ('gems_' + MB.SHOP.gems[+d.g].gems);
      sdk.store.purchase({ productId: productId, developerPayload: 'astoria-notify-v1' }).then(result => {
        if (!result.success) {
          console.log('Purchase failed:', result.reason, 'productId:', productId);
          if (result.reason === 'NON_CONSUMABLE_ALREADY_OWNED' && d.hero) {
            if (save.unlocked.indexOf(d.hero) < 0) {
              save.unlocked.push(d.hero);
              persist();
              toast(heroLoc(d.hero, 'full') + ' уже куплен — добавлен в отряд');
              showShop();
            }
            return;
          }
          if (result.reason !== 'USER_CANCELLED') toast('Покупка не завершена: ' + (result.reason || 'ошибка'));
          return;
        }
        if (d.hero) {
          if (save.unlocked.indexOf(d.hero) < 0) {
            save.unlocked.push(d.hero);
            setTimeout(() => SFX.play('hero_unlock', 0.84), 220);
          }
          toast(heroLoc(d.hero, 'full') + ' в вашем отряде!');
        } else {
          const amt = MB.SHOP.gems[+d.g].gems;
          save.gems += amt;
          setTimeout(() => SFX.play('gem_gain', 0.74), 180);
          toast('+' + amt + ' Изумрудов');
        }
        persist();
        // Capture the signed receipt before consuming it; sending to Telegram is asynchronous.
        const capture = window.PKBAUTH && typeof PKBAUTH.recordPurchase === 'function'
          ? PKBAUTH.recordPurchase(result.purchase) : Promise.resolve();
        Promise.resolve(capture).catch(() => {}).then(() => {
          if (result.purchase && result.purchase.isConsumable && typeof sdk.store.consumePurchase === 'function') {
            sdk.store.consumePurchase(result.purchase.purchaseId).catch(() => {});
          }
        });
        showShop();
      }).catch(() => toast('Ошибка покупки'));
      return;
    }
    const what = d.hero ? heroLoc(d.hero, 'full') + ' — ' + MB.HEROES[d.hero].shop.price + ' ₽' : MB.SHOP.gems[+d.g].gems + ' Изумрудов — ' + MB.SHOP.gems[+d.g].rub + ' ₽';
    buyReal.d = d;
    openModal('<div class="panel win" style="width:600px"><h2 class="out">Покупка</h2><div class="paper" style="text-align:center;font-weight:700">' + what + '<p class="note" style="margin-top:8px">Тестовая покупка: деньги не списываются. В опубликованной игре здесь откроется оплата площадки.</p></div>' +
      '<div class="foot"><button class="btn green" data-act="confirmbuy">Купить (тест)</button><button class="btn" data-act="close">Отмена</button></div></div>');
  }
  function showChances(c) {
    const C = MB.CHESTS[c];
    openModal('<div class="panel win" style="position:relative;width:560px"><button class="x" data-act="close">✕</button><h2 class="out">' + C.name + '</h2><div class="paper"><p style="font-weight:700;margin-bottom:6px">Шанс редкости выпавшей вещи:</p>' +
      MB.RARITY.map((R, i) => '<div class="chrow"><span style="color:' + R.color + '">■</span> ' + R.name + '<b>' + C.chance[i] + '%</b></div>').join('') +
      '<p class="note" style="margin-top:8px">Слот вещи (оружие, шлем, нагрудник, перчатки, сапоги, амулет) выпадает с равным шансом.</p></div></div>');
  }
  function adReward() { return MB.SHOP.ads.reward || 100; }
  let normalAdBusy=false;
  async function watchAd(kind) {
    if(sessionBlocked())return;
    if(sessionPilot()){void pikabuAd(kind);return;}
    if(normalAdBusy||petBusy||adsOff())return;
    const isPot=kind==='pot';
    if(isPot ? !potAdsLeft() : !adsLeft())return;
    const provider=rewardProvider();
    if(!provider){toast(T('Реклама сейчас недоступна','Ads unavailable right now'));return;}
    const pid=save.playerId;
    const grantReward = () => {
      const adState = ensureAdsDay();
      if (isPot) {
        const pKey = MB.SHOP.ads.potType || 's';
        const P = MB.POTIONS[pKey];
        adState.potN = (adState.potN || 0) + 1;
        save.potions[pKey] = (save.potions[pKey] || 0) + 1;
        persist();
        showShop('free');
        toast('Получено: ' + P.name + ' (+' + P.amt + ' энергии)');
      } else {
        const a = adReward();
        adState.n++;
        save.sparks += a;
        persist();
        showShop('free');
        toast('+' + a + ' Искр');
      }
    };
    normalAdBusy=true;audioLifecycle.set('rewarded',true);
    try{
      const rewarded=await provider();
      if(save.playerId!==pid)return;
      if(rewarded&&(isPot?potAdsLeft():adsLeft()))grantReward();
      else toast(T('Реклама не просмотрена или недоступна','Ad unavailable or not completed'));
    }catch(e){toast(T('Реклама сейчас недоступна','Ads unavailable right now'));}
    finally{normalAdBusy=false;audioLifecycle.set('rewarded',false);}
  }

  function claimGift() {
    if (!giftLeft()) return;
    const G = MB.SHOP.gift, pKey = G.potType || 's', P = MB.POTIONS[pKey];
    save.gift = { date: ensureGiftDay().date };
    save.sparks += G.sparks;
    save.potions[pKey] = (save.potions[pKey] || 0) + (G.potN || 1);
    SFX.play('daily_reward', 0.8);
    persist();
    showShop('free');
    toast('+' + G.sparks + ' ' + T('Искр', 'Sparks') + ' · ' + P.name);
  }

  /* ---------- Колизей ---------- */
  function showColiseum(continuingBattle = false) {
    scene = { mode: 'menu', bg: 'fon_coliseum', nextBattlePrep: continuingBattle === true };
    if (!scene.nextBattlePrep) MUSIC.sync('menu'); BV = null; clock.speed = 1;
    const best = save.col.best; let fl = '';
    for (let f = 1; f < MB.COLISEUM.floors; f++) {
      const en = MB.coliseumFloor(f), st = f <= best ? 'done' : f === best + 1 ? 'open' : 'locked';
      fl += '<button class="colmedal ' + st + '" data-act="colfight" data-f="' + f + '" title="' + en.map(e => (MB.ENEMIES[e.type] || MB.BOSSES[e.type]).name + ' · ур. ' + e.lvl).join(', ') + '">' +
        (st === 'done' ? '<img class="done-chk col-chk" src="assets/ui/check_green.webp" alt="">' : '') +
        '<img src="assets/ui/arena_' + (st === 'done' ? 'gold' : 'silver') + '.webp" alt=""><span class="ml out">Арена ' + f + ' · ур. ' + en[0].lvl + '</span></button>';
    }
    // 10-я арена — плашка финального босса, как в кампании
    const bf = MB.COLISEUM.floors, ben = MB.coliseumFloor(bf), BB = MB.BOSSES[ben[0].type];
    const bst = best >= bf ? 'done' : best + 1 === bf ? 'open' : 'locked';
    fl += '<button class="colboss ' + bst + '" data-act="colfight" data-f="' + bf + '"><span class="bport">' + pt(ben[0].type, '', '', 82) + '</span><span class="bframe"></span>' +
      '<span class="btxt"><b class="out">Босс: ' + BB.name + ' · ур. ' + ben[0].lvl + '</b><i>' + (bst === 'locked' ? 'Откроется после 9-й арены' : BB.mechText) + '</i></span></button>';
    const H = MB.HEROES[MB.COLISEUM.reward], got = save.unlocked.indexOf(MB.COLISEUM.reward) >= 0;
    ui.innerHTML = topbar(t('coliseum'), 'hub') + '<div class="colz"><div class="panel colinfo"><img src="' + ART.url(MB.COLISEUM.reward) + '" alt=""><b class="out">' + (heroLoc(MB.COLISEUM.reward, 'full') || H.full) + '</b><span>' + (got ? (I18N.lang === 'en' ? 'Already in your team!' : 'Уже в вашем отряде!') : (I18N.lang === 'en' ? 'Clear all 10 arenas and she will join you.' : 'Пройдите все 10 арен, и она присоединится к вам.')) + '</span>' +
      '<p>Дуэли 1 на 1: выберите одного героя. Каждую арену можно пройти только один раз. На 5-й — босс, на 10-й — Минотавр Арены. За победу: 30 Изумрудов, Руда и синий сундук, на 5-й и 10-й — фиолетовый.</p></div><div class="colarena">' + fl + '</div></div>';
    applyUILang();
  }

  /* ---------- Кланы ---------- */
  let clanTab = 'boss', memberSort = 'power', embDraft = null, embMode = 'create';
  function showEmblemEditor(mode) {
    embMode = mode || 'create';
    embDraft = Object.assign({}, (embMode === 'edit' && save.clan && save.clan.emblem) ? save.clan.emblem : MB.defaultEmblem());
    renderEmblemModal();
  }
  function renderEmblemModal() {
    if (!embDraft.icon) embDraft.icon = 'axes_red';
    const prev = ART.clanEmblem(embDraft, 128);
    const iconGrid = (MB.CLAN_ICONS || []).map(icItem => {
      const sel = embDraft.icon === icItem.id;
      return '<button type="button" class="clan-ic-pick' + (sel ? ' sel' : '') + '" data-act="embopt" data-k="icon" data-v="' + icItem.id + '" title="' + icItem.name + '">' +
        '<img src="assets/clans/' + icItem.file + '" alt="' + icItem.name + '"></button>';
    }).join('');
    const curName = ($('#clanname') && $('#clanname').value) || '';
    const curDesc = ($('#clandesc') && $('#clandesc').value) || '';
    const isCreate = embMode === 'create';
    openModal('<div class="panel win" style="position:relative;width:820px"><button class="x" data-act="close">✕</button>' +
      '<h2 class="out">' + (isCreate ? 'Создать клан' : 'Иконка клана') + '</h2>' +
      '<div class="paper" style="display:flex;gap:18px;align-items:flex-start">' +
        '<div style="width:176px;text-align:center;flex:none">' +
          '<div class="emb-preview">' + prev + '</div>' +
          '<p class="note" style="margin-top:6px">Выбранная иконка</p>' +
        '</div>' +
        '<div style="flex:1;display:flex;flex-direction:column;gap:8px">' +
          (isCreate
            ? '<div><b>Название клана</b> <span class="note">(до 20 символов: буквы, пробел, «-» и «+»)</span>' +
              '<input id="clanname" class="claninput" maxlength="20" placeholder="Например: Когти Дракона +" value="' + curName.replace(/"/g, '&quot;') + '"></div>' +
              '<div><b>Описание клана</b> <span class="note" id="clandesc-cnt">(' + curDesc.length + '/200, любые символы)</span>' +
              '<textarea id="clandesc" class="claninput clan-desc-inp" maxlength="200" rows="3" placeholder="Расскажите о вашем клане...">' + curDesc.replace(/</g, '&lt;') + '</textarea></div>'
            : '') +
          '<div><b>Иконка клана:</b><div class="clan-ic-grid">' + iconGrid + '</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="foot">' +
        (isCreate
          ? '<button class="btn green" data-act="clancreateok" ' + (save.gems < MB.CLAN.createCost ? 'disabled' : '') + '>Создать ' + ic('gem') + MB.CLAN.createCost + '</button>'
          : '<button class="btn green" data-act="embsave">Сохранить иконку</button>') +
        '<button class="btn" data-act="close">Отмена</button>' +
      '</div></div>');
    const nameInp = $('#clanname');
    if (nameInp) {
      nameInp.addEventListener('input', () => {
        const cleaned = nameInp.value.replace(/[^A-Za-zА-Яа-яЁё +\-]/g, '').replace(/\s{2,}/g, ' ').slice(0, 20);
        if (nameInp.value !== cleaned) nameInp.value = cleaned;
      });
    }
    const descInp = $('#clandesc');
    if (descInp) {
      descInp.addEventListener('input', () => {
        const sliced = descInp.value.slice(0, 200);
        if (descInp.value !== sliced) descInp.value = sliced;
        const cnt = $('#clandesc-cnt');
        if (cnt) cnt.textContent = '(' + descInp.value.length + '/200, любые символы)';
      });
    }
  }
  function showClans() {
    scene = { mode: 'menu', bg: 'fon_coliseum' };
    MUSIC.sync('menu'); BV = null; clock.speed = 1;
    const npcIcons = (MB.CLAN_ICONS && MB.CLAN_ICONS.length) ? MB.CLAN_ICONS : [{ id: 'axes_red' }];
    save.clanApps = save.clanApps || {};
    const cfg = window.MB_NET_CONFIG || {};
    const api = (cfg.apiUrl || '').replace(/\/$/, '');
    const renderCards = (serverClans) => {
      const npcCards = MB.CLAN_NPC.map((c, i) => {
        const em = Object.assign({}, c.emblem || {}, { icon: c.icon || npcIcons[i % npcIcons.length].id });
        const recMode = c.recruit || 'free';
        const recLbl = (MB.CLAN_RECRUIT[recMode] && MB.CLAN_RECRUIT[recMode].name) || 'Свободный вход';
        const cap = MB.clanMaxMembers(c.lvl);
        const curCnt = Math.min(cap, 5 + (c.lvl % 5));
        const sent = !!save.clanApps[i];
        const btnHtml = recMode === 'closed'
          ? '<button class="btn small red" data-act="clanjoin" data-i="' + i + '">Заявки отклоняются</button>'
          : recMode === 'apply'
            ? '<button class="btn small ' + (sent ? 'gold' : 'blue') + '" data-act="clanjoin" data-i="' + i + '">' + (sent ? 'Заявка подана' : 'Подать заявку') + '</button>'
            : '<button class="btn small green" data-act="clanjoin" data-i="' + i + '">Вступить</button>';
        return '<div class="shopcard">' + ART.clanEmblem(em, 68) + '<b>' + esc(c.name) + '</b><span>Уровень ' + c.lvl + ' · мест: ' + curCnt + '/' + cap + '</span><span>Приём: ' + recLbl + ' · Искры +' + c.lvl + '%</span>' +
          btnHtml + '</div>';
      }).join('');
      const realCards = (serverClans || []).map(c => {
        const emblem = c.emblem ? ART.clanEmblem(c.emblem, 68) : ART.clanEmblem(MB.defaultEmblem(), 68);
        const rec = c.recruit || 'free';
        const sent = save.clanApps && save.clanApps[c.id];
        let btnLbl, btnCls, btnDis;
        if (rec === 'closed') {
          btnLbl = 'Закрыт'; btnCls = 'red'; btnDis = 'disabled';
        } else if (rec === 'apply') {
          if (sent) {
            btnLbl = 'Заявка отправлена'; btnCls = 'gold'; btnDis = 'disabled';
          } else {
            btnLbl = 'Подать заявку'; btnCls = 'blue'; btnDis = '';
          }
        } else {
          btnLbl = 'Вступить'; btnCls = 'green'; btnDis = '';
        }
        return '<div class="shopcard clan-card" data-name="' + esc(c.name || '') + '">' + emblem + '<b>' + esc(c.name || 'Клан') + '</b><span>Уровень ' + (c.lvl || 1) + ' · ' + (c.members || 0) + '/' + (c.maxMembers || 10) + ' уч.</span><span>Сила: ' + (c.power || 0) + '</span>' +
          '<button class="btn small ' + btnCls + '" data-act="clanjoinreal" data-id="' + c.id + '" data-name="' + esc(c.name || '') + '" ' + btnDis + '>' + btnLbl + '</button></div>';
      }).join('');
      const allCards = realCards + npcCards;
      const emptyNote = allCards
        ? ''
        : '<div class="paper" style="margin-bottom:12px;font-weight:600;font-size:15px;line-height:1.45">Пока нет открытых кланов для вступления. Создайте свой или дождитесь, когда появятся кланы других игроков.</div>';
      ui.innerHTML = topbar(t('clans'), 'hub') + '<div class="shop"><div class="paper" style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;font-weight:700;font-size:16px;line-height:1.45">' +
        '<div>В клане вас ждёт общий <b>клановый босс</b>, <b>прокачка построек клана</b>, <b>роли (Лидер, Офицер, Участник)</b> и <b>награды за активность</b>. При создании клан вмещает <b>10 игроков</b>, а с ростом уровня расширяется (на 10 уровне — до <b>20 игроков</b>).</div>' +
        '<button type="button" class="btn small gold" data-act="clantop20" style="flex:none">Топ-20 кланов</button></div>' +
        '<div style="margin-bottom:12px"><input id="clansearch" type="text" placeholder="Поиск клана..." style="width:100%;padding:10px 14px;font-size:16px;border:3px solid #3a2414;border-radius:10px;background:#fff8e8" oninput="document.querySelectorAll(\'.clan-card\').forEach(c=>c.style.display=c.dataset.name.toLowerCase().includes(this.value.toLowerCase())?\'\':\'none\')"></div>' +
        emptyNote +
        '<div class="shopgrid">' +
        '<div class="shopcard">' + ART.clanEmblem(MB.defaultEmblem(), 68) + '<b>Свой клан</b><span>Вы станете лидером</span><span>Вместимость: 10 игроков</span>' +
        '<button class="btn small gold" data-act="clancreate" ' + (save.gems < MB.CLAN.createCost ? 'disabled' : '') + '>Создать ' + ic('gem') + MB.CLAN.createCost + '</button></div>' + allCards + '</div></div>';
      applyUILang();
    };
    if (api) {
      const myId = save.playerId || (MB.net && MB.net.getPlayerProfile && MB.net.getPlayerProfile(save).id);
      MB.net.api('GET', '/clans/top').then(data => {
        const list = data && data.list ? data.list : [];
        // ваша логика «Заявка отправлена»: статус заявок сверяется с сервером; при сбое сети заявка не сбрасывается
        const finish = () => {
          if (myId && save.clanApps && Object.keys(save.clanApps).length) {
            Promise.all(Object.keys(save.clanApps).map(clanId =>
              MB.net.api('GET', '/clans/' + enc(clanId) + '/appstatus?id=' + enc(myId)).then(d => ({ clanId: clanId, pending: !!(d && d.pending) })).catch(() => ({ clanId: clanId, pending: true }))
            )).then(results => { results.forEach(r => { if (!r.pending) delete save.clanApps[r.clanId]; }); persist(); renderCards(list); });
          } else renderCards(list);
        };
        if (!myId) { finish(); return; }
        MB.net.api('GET', '/clans/mymembership?id=' + enc(myId)).then(mem => {
          if (mem && mem.clanId && (!save.clan || save.clan.id !== mem.clanId)) {
            // я в клане на сервере, а локально клана нет (другое устройство / восстановление прогресса) — подтягиваем
            const found = list.find(c => c.id === mem.clanId);
            if (found) {
              save.clan = MB.mkClan(save, found.name, mem.role === 'leader', found.lvl || 1, found.emblem || null, found.desc || '', found.icon || 'axes_red', found.recruit || 'free');
              save.clan.id = found.id; save.clan.myRole = mem.role || 'member'; save.clan.own = mem.role === 'leader'; save.clan.synced = true; save.clanApps = {};
              persist(); showClanHall(); toast('Вы в клане «' + found.name + '»');
              return;
            }
          } else if ((!mem || !mem.clanId) && save.clan && save.clan.id) {
            // сервер не знает про мой клан. НЕ стираем его (раньше стирали: любая потеря данных на сервере стоила игроку клана) —
            // пробуем восстановить регистрацию; убираем клан только если сервер явно отказал во вступлении
            healClan().then(r => {
              if (r === 'ok' || r === 'rejoined' || r === 'recreated') { showClanHall(); return; }
              if (r === 'removed') toast('Вы больше не в клане');
              finish();
            });
            return;
          }
          finish();
        }).catch(() => renderCards(list));
      }).catch(() => renderCards([]));
    } else {
      renderCards([]);
    }
  }
  function registerClanBossReward(clan) {
    if (!clan) return;
    clan.bossKillSeq = (clan.bossKillSeq || 0) + 1;
    const id = 'kill_' + clan.bossKillSeq + '_' + Date.now().toString(36);
    if (!Array.isArray(clan.bossRewards)) clan.bossRewards = [];
    clan.bossRewards.push({ id: id, xp: MB.XP.clanKill, cc: MB.CCOIN.clanKill, at: Date.now() });
    if (clan.bossRewards.length > 8) clan.bossRewards = clan.bossRewards.slice(-8);
  }
  function skipExistingClanRewards(clan) {
    if (!clan || !Array.isArray(clan.bossRewards)) return;
    if (!save.clanBossDone || typeof save.clanBossDone !== 'object') save.clanBossDone = {};
    clan.bossRewards.forEach(r => { if (r && r.id) save.clanBossDone[r.id] = true; });
    save.clanBossPending = null;
  }
  // Read-only notification counts; never claim rewards or spend resources here.
  function clanNotificationCounts(clan) {
    const counts = { keys: 0, chests: 0, bossRewards: 0, mvp: 0, builds: 0, total: 0 };
    if (!clan) return counts;
    const onCooldown = save.clanLeaveCooldown && Date.now() < save.clanLeaveCooldown;
    // clanKeys resets its input at the weekly boundary. Preview on a copy: rendering a badge must not change the save.
    const keyPreview = { ...save, ckeys: { ...save.ckeys } };
    const keys = Math.max(0, Number(MB.clanKeys(keyPreview)) || 0);
    const defeated = clan.bossDefeatedThisWeek && (!clan.bossWeek || clan.bossWeek >= keyPreview.ckeys.date);
    if (!defeated && !onCooldown) counts.keys = keys;
    counts.chests = MB.CLAN_CHESTS.filter((ch, i) => !clan.actClaimed?.[i] && (clan.actPts || 0) >= ch.pts).length;
    if (Array.isArray(clan.bossRewards)) {
      const done = save.clanBossDone || {};
      const ids = new Set([save.clanBossPending, ...clan.bossRewards].filter(r => r?.id && !done[r.id]).map(r => r.id));
      counts.bossRewards = ids.size;
    }
    const mvp = save.clanMvpPending;
    counts.mvp = mvp?.week && !save.clanMvpClaimed?.[mvp.week] ? 1 : 0;
    const role = clan.myRole || (clan.own ? 'leader' : 'member');
    if (role === 'leader') {
      const max = MB.CLAN.maxBuildLvl || 20;
      const room = MB.CLAN_BUILDINGS.reduce((n, b) => n + Math.max(0, max - (clan.builds?.[b.key] || 0)), 0);
      counts.builds = Math.min(room, Math.max(0, Number(clan.pts) || 0));
    }
    counts.total = counts.keys + counts.chests + counts.bossRewards + counts.mvp + counts.builds;
    return counts;
  }
  function clanNotificationTitle(counts) {
    const parts = [t('clans')], rewards = counts.chests + counts.bossRewards + counts.mvp;
    if (counts.keys) parts.push(T('Ключи: ', 'Keys: ') + counts.keys);
    if (rewards) parts.push(T('Награды: ', 'Rewards: ') + rewards);
    if (counts.builds) parts.push(T('Прокачка: ', 'Upgrades: ') + counts.builds);
    return parts.join(' · ');
  }
  function refreshClanBadge() {
    if (!save || !ui) return;
    const btn = ui.querySelector('.hubmenu [data-act="clans"]');
    if (!btn) return;
    const counts = clanNotificationCounts(save.bosses?.[4] ? save.clan : null);
    syncCountDot(btn, counts.total);
    const title = clanNotificationTitle(counts);
    if (btn.title !== title) btn.title = title;
  }
  setInterval(refreshClanBadge, 1000);

  function clanRewardState(clan) {
    if (!clan || !Array.isArray(clan.bossRewards)) return null;
    if (!save.clanBossDone || typeof save.clanBossDone !== 'object') save.clanBossDone = {};
    const pending = save.clanBossPending;
    if (pending && pending.id && !save.clanBossDone[pending.id]) return { reward: pending, pending: true };
    const open = clan.bossRewards.find(r => r && r.id && !save.clanBossDone[r.id]);
    return open ? { reward: open, pending: false } : null;
  }
  function showClanXpPicker(reward) {
    showClanXpPicker.secureReward=reward.serverManaged?reward:null;
    const heroes = (save.unlocked || []).filter(k => save.heroes[k]);
    const cards = heroes.map(k =>
      '<button class="btn" data-act="applyclanxp" data-k="' + k + '" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 10px;min-width:90px">' +
        pt(k, '', '', 72) + '<b>' + heroLoc(k, 'name') + '</b><span class="note">Ур. ' + save.heroes[k].lvl + '</span></button>'
    ).join('');
    openModal('<div class="panel win" style="position:relative;width:640px"><button class="x" data-act="close">✕</button><h2 class="out">Награда за босса</h2>' +
      '<div class="paper"><p style="font-weight:700">Выберите героя, который получит <b>' + reward.xp + ' XP</b>.</p>' +
      (reward.serverManaged?'<p class="note">Монеты и опыт будут начислены сервером одновременно после выбора героя.</p>':'<p class="note">Монеты уже начислены. Если закрыть окно, опыт можно будет забрать позже — награда не пропадёт.</p>') +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:10px">' + cards + '</div></div></div>');
  }
  function showClanHall(tab) {
    const previousPanel = ui.querySelector('.clanR');
    const sameTab = previousPanel && (!tab || tab === clanTab);
    const scrollTop = sameTab ? previousPanel.scrollTop : 0;
    const previousMembers = ui.querySelector('.clanmembers');
    const membersScroll = previousMembers ? previousMembers.scrollTop : 0;
    const previousDamage = sameTab && previousPanel.querySelector('.clanboss-dmglist');
    const damageScroll = previousDamage ? previousDamage.scrollTop : 0;
    if (tab) clanTab = tab;
    const clan = MB.ensureClan(save); if (!clan) return showClans();
    const cfg = window.MB_NET_CONFIG || {};
    const api = (cfg.apiUrl || '').replace(/\/$/, '');
    const myId = save.playerId || (MB.net && MB.net.getPlayerProfile && MB.net.getPlayerProfile(save).id);
    if (api && myId && clan.id) {
      MB.net.api('GET', '/clans/' + enc(clan.id) + '?playerId=' + enc(myId)).then(data => {
        if (!data || !data.clan || !ui.querySelector('.clanwrap') || !save.clan || save.clan.id !== clan.id) return;
        const sc = data.clan;
        const members = sc.members || [];
        const me = members.find(m => m.id === myId);
        if (!me) {
          // сервер не числит меня участником: пробуем вступить заново; клан стираем, только если сервер ЯВНО отказал
          healClan().then(r => {
            if (r === 'removed') { showClans(); toast('Вы больше не в этом клане'); }
            else if (r === 'rejoined' || r === 'recreated') showClanHall(clanTab);
          });
          return;
        }
        clan.synced = true;
        // актуальный состав/заявки сразу, не дожидаясь опроса (перерисовываем, только если что-то изменилось — иначе цикл)
        const sig = o => JSON.stringify([(o.members || []).map(m => [m.id, m.role, m.name]), (o.applicants || []).length]);
        const before = sig(clan);
        MB.net.applySnapshot(save, sc, persist);
        if (sig(save.clan) !== before) { showClanHall(clanTab); return; }
        if (me.role && me.role !== clan.myRole) {
          clan.myRole = me.role;
          clan.own = me.role === 'leader';
          persist();
          showClanHall(clanTab);
        }
        if (sc.lvl && sc.lvl !== clan.lvl) {
          clan.lvl = sc.lvl;
          clan.exp = sc.exp || 0;
          persist();
          showClanHall(clanTab);
        }
        if (sc.bossDefeatedThisWeek !== undefined && sc.bossDefeatedThisWeek !== clan.bossDefeatedThisWeek) {
          clan.bossDefeatedThisWeek = sc.bossDefeatedThisWeek;
          persist();
          showClanHall(clanTab);
        }
      }).catch(e => { if (e && e.status === 404) healClan().then(r => { if (r === 'recreated') showClanHall(clanTab); }); });
    }
    if (MB.net && typeof MB.net.attachContext === 'function') {
      MB.net.attachContext(save, persist);
      if (!showClanHall._unsub && typeof MB.net.subscribe === 'function') {
        showClanHall._unsub = MB.net.subscribe(() => {
          if (scene && scene.mode === 'menu' && save && save.clan && !modal.classList.contains('on') && document.querySelector('.clanwrap')) {
            showClanHall(clanTab);
          }
        });
      }
    }
    scene = { mode: 'menu', bg: 'fon_coliseum' }; BV = null; clock.speed = 1;
    const t = MB.clanTick(save, now()); persist();
    if (t && t.gain) toast('Соклановцы принесли +' + t.gain + ' опыта и +' + t.actGain + ' активности' + (t.ups ? ' — клан вырос до ' + clan.lvl + ' уровня!' : ''));
    const weekTick = MB.clanBossWeekTick(save, now());
    if (weekTick && weekTick.reset) {
      toast('Новая неделя: клановый босс обновлён' + (weekTick.mvp && weekTick.mvp.me && weekTick.bossDefeated ? '. Вы лучший по урону — заберите золотой сундук!' : ''));
    }
    persist();
    const info = MB.clanBossInfo(clan), keys = MB.clanKeys(save); persist();
    const expNeed = MB.CLAN.expFor(clan.lvl), hpPct = Math.max(0, Math.round(100 * clan.bossHp / info.maxHp));
    const totalSparksBon = MB.clanSparksBonus(save);
    const resetTargetMs = (weekTick && weekTick.nextMs) || MB.nextMondayMs(now());
    const resetLeftMs = Math.max(0, resetTargetMs - Date.now());
    const resetLeftStr = MB.formatDuration(resetLeftMs, true, I18N.lang);

    // Список участников (сортировка по силе или по вкладу), роли и вместимость клана
    const myRole = clan.myRole || (clan.own ? 'leader' : 'member');
    const isLeader = myRole === 'leader';
    const isOfficer = myRole === 'officer';
    const canManageApps = isLeader || isOfficer;
    const maxMembers = MB.clanMaxMembers(clan);
    const selfId = save.playerId || '';
    const selfName = (save.name || '').trim().toLowerCase();
    const isSelfMember = m => m && (m.me || m.id === 'me' || (selfId && m.id === selfId) || (selfName && String(m.name || '').trim().toLowerCase() === selfName));
    const otherMembers = (clan.members || []).filter(m => !isSelfMember(m));
    const rawMembers = [{ id: 'me', name: 'Вы', role: myRole, power: MB.accountPower(save), contrib: clan.myContrib || 0, me: true }].concat(otherMembers);
    const members = rawMembers.slice().sort((a, b) => memberSort === 'contrib' ? (b.contrib || 0) - (a.contrib || 0) : b.power - a.power);

    // Вкладки правой панели
    const clanNotices = clanNotificationCounts(clan);
    const rewDot = countDot(clanNotices.chests);
    const buildDot = countDot(clanNotices.builds);
    const bossDot = clanTab==='boss'?'':countDot(clanNotices.keys);

    const bossReward = clanRewardState(clan);
    const mvpPending = !!(save.clanMvpPending && save.clanMvpPending.week && !(save.clanMvpClaimed && save.clanMvpClaimed[save.clanMvpPending.week]));
    const claimBtn = (bossReward || mvpPending)
      ? '<button class="btn small green" data-act="claimbossreward" style="margin-left:auto;position:relative">Забрать награду' + (mvpPending ? ' ★' : '') + countDot(clanNotices.bossRewards + clanNotices.mvp) + '</button>'
      : '';
    const tabsHtml = '<div class="tabs" style="justify-content:flex-start;margin-bottom:4px">' +
      '<button class="btn small ' + (clanTab === 'boss' ? 'gold' : '') + '" data-act="clantab" data-t="boss" style="position:relative">Клановый босс' + bossDot + '</button>' +
      '<button class="btn small ' + (clanTab === 'builds' ? 'gold' : '') + '" data-act="clantab" data-t="builds" style="position:relative">Прокачка клана' + buildDot + '</button>' +
      '<button class="btn small ' + (clanTab === 'rewards' ? 'gold' : '') + '" data-act="clantab" data-t="rewards" style="position:relative">Награды и вклад' + rewDot + '</button>' +
      claimBtn +
      '<button class="btn small blue" data-act="shoptab" data-t="clan" data-from="clankeys"' + (claimBtn ? '' : ' style="margin-left:auto"') + '>Лавка клана</button>' +
      '</div>';

    let rightBody = '';
    if (clanTab === 'boss') {
      const dmgRows = MB.clanBossDmgLeaders(save);
      const top = dmgRows[0];
      const iAmTop = !!(top && top.me && (top.dmg || 0) > 0);
      const bossDefeated = !!clan.bossDefeatedThisWeek;
      const onCooldown = save.clanLeaveCooldown && Date.now() < save.clanLeaveCooldown;
      const cooldownLeft = onCooldown ? Math.ceil((save.clanLeaveCooldown - Date.now()) / 86400000) : 0;
      const fightBtn = bossJournal()?.phase==='finish' ? '<button class="btn gold clanfight" data-act="bossrecover">Получить результат боя</button>' : bossJournal() && ['active','start'].includes(bossJournal().phase) ? '<button class="btn red clanfight" data-act="clanboss">Продолжить бой с Личем</button>' : onCooldown
        ? '<div class="paper" style="text-align:center;padding:12px"><b style="color:#e74c3c">Кулдаун на босса</b><div style="margin-top:6px">Осталось: ' + cooldownLeft + ' дн.</div></div>'
        : bossDefeated
        ? '<div class="paper" style="text-align:center;padding:12px"><b style="color:#3f9a24">Босс повержен!</b><div style="margin-top:6px">Следующий босс появится в понедельник</div><div style="margin-top:4px;color:#e74c3c;font-size:18px" id="clan-boss-reset-timer" data-target="' + resetTargetMs + '">' + resetLeftStr + '</div></div>'
        : '<button class="btn ' + (keys ? 'red' : 'gold') + ' clanfight" data-act="' + (keys ? 'clanboss' : 'clanbuykeys') + '">' +
          (keys ? T('В бой с боссом! (1 ключ)', 'Fight the boss! (1 key)') : T('Нет ключей — докупить в лавке', 'No keys — buy in the shop')) +
          '</button>';
      const dmgBoard =
        '<div class="paper clanboss-dmgboard">' +
          '<div class="clanboss-dmghead"><b>' + T('Урон за неделю', 'Weekly damage') + '</b>' +
            '<span class="note">' + T('Сброс в понедельник 00:00 · 1-е место — золотой сундук (если босс повержен)', 'Resets Monday 00:00 · 1st place — golden chest (if boss defeated)') + '</span></div>' +
          '<div class="clanboss-dmglist">' +
            dmgRows.map((r, i) =>
              '<div class="clanboss-dmgrow' + (r.me ? ' me' : '') + '">' +
                '<span class="rank">' + (i === 0 && (r.dmg || 0) > 0 ? '<span class="leader-star">★</span> ' : '') + (i + 1) + '.</span>' +
                '<span class="name" title="' + esc(r.name) + '">' + abyssTitleName(r.name,r.me?abyssOwnTitle():frameOf(save.clan?.members?.find(m=>m.id===r.id))) + '</span>' +
                '<span class="dmg">⚔ ' + Number(r.dmg || 0).toLocaleString('ru-RU') + '</span>' +
              '</div>'
            ).join('') +
          '</div>' +
        '</div>';
      rightBody =
        '<div class="clanboss-stage">' +
          '<div class="clanboss-left">' +
            dmgBoard +
            '<div class="paper clanboss-reset">' +
              '<b>' + T('Сброс босса:', 'Boss reset:') + '</b> ' + T('каждый', 'every') + ' <b>' + T('понедельник в 00:00', 'Monday at 00:00') + '</b>' +
              '<div style="margin-top:4px">' + T('До обновления:', 'Until reset:') + ' <b id="clan-boss-reset-timer" style="color:#e74c3c" data-target="' + resetTargetMs + '">' + resetLeftStr + '</b></div>' +
              (mvpPending ? '<div class="note" style="margin-top:6px;color:#3f9a24">★ ' + T('Вам доступен золотой сундук за лучший урон прошлой недели — нажмите «Забрать награду».', 'Golden chest for last week’s top damage is ready — tap “Claim reward”.') + '</div>' : '') +
              (iAmTop && !mvpPending ? '<div class="note" style="margin-top:6px">' + T('Вы лидируете по урону на этой неделе.', 'You lead in damage this week.') + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="clanboss-right">' +
            '<button type="button" class="boss-key-link" data-act="shoptab" data-t="clan" data-from="clankeys" data-focus="key" aria-label="'+T('Купить ключи. В наличии: ','Buy keys. Available: ')+keys+'" title="'+T('Купить ключи в лавке клана','Buy keys in the clan shop')+'"><img src="assets/ui/key_clan.webp" alt=""><span>'+keys+'</span></button>' +
            '<div class="clanboss-head">' +
              '<b class="out">' + info.name + '</b>' +
              '<span class="note">' + T('Ур. ', 'Lv. ') + (info.displayLvl || info.lvl) + '</span>' +
            '</div>' +
            '<div class="clanboss-artbox">' +
              '<img src="assets/sprites/lich_idle.webp" alt="' + info.name + '">' +
              '<div class="hpbar clanboss-hp"><i style="width:' + hpPct + '%"></i><span>' + clan.bossHp + ' / ' + info.maxHp + '</span></div>' +
              fightBtn +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="paper clanboss-info">' +
          '<p>' + MB.clanLichDescription(I18N.lang) + '</p>' +
          '<p>' + T('Урон сохраняется в течение недели. За урон дают', 'Damage carries through the week. Damage grants') + ' <b>' + T('Искры', 'Sparks') + '</b>, <b>' + T('опыт', 'XP') + '</b> ' + T('и', 'and') + ' <b>' + T('очки активности', 'activity points') + '</b>.</p>' +
          '<p>' + T('Каждый бой:', 'Each battle:') + ' <b>+20 XP ' + T('и', 'and') + ' +20 ' + T('клановых монет', 'clan coins') + '</b>.</p>' +
          '<p>' + T('Победа над боссом:', 'Boss victory:') + ' <b>+500 XP ' + T('и', 'and') + ' +400 ' + T('монет', 'coins') + '</b> ' + T('всем соклановцам', 'to all clan members') + '.</p>' +
          '<p>' + T('Игрок с', 'The player with') + ' <b>' + T('наибольшим уроном за неделю', 'the highest weekly damage') + '</b> ' + T('получает', 'gets') + ' <b>' + T('золотой сундук', 'a golden chest') + '</b> ' + T('(1 раз в неделю, только если босс повержен) — забрать вместе с наградой за победу.', '(once per week, only if the boss is defeated) — claim with the victory reward.') + '</p>' +
        '</div>';
    } else if (clanTab === 'builds') {
      const bCards = MB.CLAN_BUILDINGS.map(b => {
        const cur = clan.builds[b.key] || 0, max = MB.CLAN.maxBuildLvl || 20;
        const canUp = isLeader && (clan.pts || 0) > 0 && cur < max;
        const btnLbl = cur >= max
          ? 'Максимум (20 ур.)'
          : !isLeader
            ? 'Только для Лидера'
            : ((clan.pts || 0) <= 0 ? 'Нет очков' : 'Улучшить (1 очко)');
        return '<div class="cbuild">' +
          '<div class="cbuild-head">' +
            '<div style="display:flex;align-items:center;gap:8px"><img class="cbuild-img" src="' + b.img + '" alt="' + b.name + '"><b>' + b.name + '</b></div>' +
            '<span>Ур. ' + cur + ' / ' + max + '</span>' +
          '</div>' +
          '<div class="cbuild-desc">Сейчас: <b>' + b.desc(cur) + '</b>' + (cur < max ? '<br><small>Следующий уровень: ' + b.desc(cur + 1) + '</small>' : '<br><small>Максимальный уровень</small>') + '</div>' +
          '<button type="button" class="btn small ' + (canUp ? 'green' : '') + '" data-act="clanbuildup" data-k="' + b.key + '" ' + (canUp ? '' : 'disabled') + '>' + btnLbl + '</button>' +
        '</div>';
      }).join('');
      rightBody =
        '<div class="paper" style="display:flex;align-items:center;justify-content:space-between">' +
          '<div><b>Очки прокачки клана: <span style="color:#a0660a;font-size:20px">' + (clan.pts || 0) + '</span></b><div class="note">За каждый новый уровень клан получает 1 очко. Лидер может вложить его в постройку (макс. 20 ур.).</div></div>' +
          '<div style="text-align:right"><span class="note">Уровень клана: <b>' + clan.lvl + '</b></span><br><span class="note">Общий бонус Искр: <b>+' + totalSparksBon + '%</b></span></div>' +
        '</div>' +
        '<div class="cbuild-grid">' + bCards + '</div>';
    } else if (clanTab === 'rewards') {
      const maxPts = MB.CLAN_CHESTS[MB.CLAN_CHESTS.length - 1].pts;
      const actPct = Math.min(100, Math.round(100 * (clan.actPts || 0) / maxPts));
      const chestsHtml = MB.CLAN_CHESTS.map((ch, idx) => {
        const done = !!clan.actClaimed[idx];
        const ready = !done && (clan.actPts || 0) >= ch.pts;
        const rewStr = [ch.sparks + ' Искр', ch.ore + ' Руды', ch.cc + ' монет', ch.chest ? (I18N.lang==='en' && CHEST_EN[ch.chest] ? CHEST_EN[ch.chest] : MB.CHESTS[ch.chest].name) : ''].filter(Boolean).join(', ');
        return '<div class="cchest ' + (done ? 'done' : ready ? 'ready' : '') + '">' +
          '<div><b>' + ch.name + '</b> <span class="note">(' + ch.pts + ' очков активности)</span><div class="note">' + rewStr + '</div></div>' +
          '<button class="btn small ' + (ready ? 'green' : '') + '" data-act="clanactclaim" data-i="' + idx + '" ' + (ready ? '' : 'disabled') + '>' + (done ? 'Получено ✔' : ready ? 'Забрать' : (clan.actPts || 0) + '/' + ch.pts) + '</button>' +
        '</div>';
      }).join('');

      const resetMs = MB.lairNextResetMs ? MB.lairNextResetMs(Date.now()) : (Date.now() + 7 * 86400000);
      const rem = Math.max(0, resetMs - Date.now());
      const rd = Math.floor(rem / 86400000) || 0, rh = Math.floor((rem % 86400000) / 3600000) || 0, rm = Math.floor((rem % 3600000) / 60000) || 0;
      const resetTxt = rd + 'д ' + rh + 'ч ' + rm + 'м';
      rightBody =
        '<div class="paper">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px"><b>Сундуки активности клана за неделю</b><span>Сброс через: <b style="color:#a02a1e">' + resetTxt + '</b></span><span>Очков: <b>' + (clan.actPts || 0) + ' / ' + maxPts + '</b></span></div>' +
          '<div class="expbar"><i style="width:' + actPct + '%"></i><span>' + (clan.actPts || 0) + ' / ' + maxPts + ' очков активности</span></div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">' + chestsHtml + '</div>' +
        '</div>' +
        '<div class="paper"><b>Пожертвование в казну</b> <span class="note">— приносит опыт клану и очки активности</span>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">' +
            '<button class="btn small blue" data-act="clandonate" data-n="1" ' + (save.ore < MB.CLAN.donateOre ? 'disabled' : '') + '>' + ic('ore') + MB.CLAN.donateOre + ' → +' + MB.CLAN.donateExp + ' опыта · +10 активности</button>' +
            '<button class="btn small blue" data-act="clandonate" data-n="5" ' + (save.ore < MB.CLAN.donateOre * 5 ? 'disabled' : '') + '>' + ic('ore') + (MB.CLAN.donateOre * 5) + ' → +' + (MB.CLAN.donateExp * 5) + ' опыта · +50 активности</button>' +
          '</div></div>' +
        '<div class="paper clan-act-rules">' +
          '<b>Как начисляются очки активности</b>' +
          '<p>Шкала активности и сундуки клана обновляются раз в неделю. Очки активности (и личный вклад) зарабатываются общими усилиями участников:</p>' +
          '<ul>' +
            '<li><b>Атаки на кланового босса:</b> за успешный бой с нанесением урона боссу начисляется +5 очков активности (и +5 к личному вкладу).</li>' +
            '<li><b>Пожертвования руды в казну:</b> взнос ' + MB.CLAN.donateOre + ' руды даёт +10 очков активности (взнос ' + (MB.CLAN.donateOre * 5) + ' руды — +50 очков активности) и продвигает клан к новому уровню.</li>' +
          '</ul>' +
        '</div>';
    }

    ui.innerHTML = topbar('<span class="clan-top-title"><small class="clan-top-lbl">Клан</small><span class="clan-top-name">«' + clan.name + '»</span></span>', 'hub') +
      '<div class="clanwrap">' +
      '<div class="panel clanL">' +
        '<div class="clan-head">' +
          '<div class="clan-emb-box">' + ART.clanEmblem(clan.emblem, 78) + '</div>' +
          '<div style="flex:1">' +
            '<h2 class="out" style="text-align:left;margin:0;font-size:24px">Уровень ' + clan.lvl + ' · <span style="font-size:16px;color:#ffd45e">Ваша роль: ' + (MB.CLAN_ROLE_NAME[myRole] || 'Участник') + '</span></h2>' +
            '<div class="expbar" style="margin:6px 0"><i style="width:' + Math.min(100, Math.round(100 * clan.exp / expNeed)) + '%"></i><span>Опыт: ' + clan.exp + ' / ' + expNeed + '</span></div>' +
            '<div class="note">Бонус к Искрам: <b style="color:#ffd45e">+' + totalSparksBon + '%</b> · Ваш вклад: <b>' + (clan.myContrib || 0) + '</b></div>' +
            (clan.desc ? '<div class="clan-desc-box" title="' + clan.desc.replace(/"/g, '&quot;') + '">' + clan.desc.replace(/</g, '&lt;') + '</div>' : '') + (isLeader ? '<div style="margin-top:5px;display:flex;gap:6px"><button type="button" class="btn small" data-act="claneditdesc" style="min-height:28px;padding:1px 9px;font-size:12px">✎ ' + (clan.desc ? 'Изменить описание' : 'Добавить описание') + '</button><button type="button" class="btn small gold" data-act="clantop" style="min-height:28px;padding:1px 9px;font-size:12px">🏆 Топ кланов</button></div>' : '<div style="margin-top:5px"><button type="button" class="btn small gold" data-act="clantop" style="min-height:28px;padding:1px 9px;font-size:12px">🏆 Топ кланов</button></div>') +
          '</div>' +
        '</div>' +
        '<div class="clan-recruit-bar">' +
          '<span class="note">Приём: <b>' + ((MB.CLAN_RECRUIT[clan.recruit] && MB.CLAN_RECRUIT[clan.recruit].name) || 'Свободный вход') + '</b></span>' +
          (isLeader
            ? '<div class="clan-recruit-btns">' +
                Object.keys(MB.CLAN_RECRUIT).map(rk => {
                  const R = MB.CLAN_RECRUIT[rk];
                  return '<button type="button" class="btn small ' + (clan.recruit === rk ? 'gold' : '') + '" data-act="clanrecruit" data-m="' + rk + '" title="' + R.desc + '">' + R.name + '</button>';
                }).join('') +
              '</div>'
            : '') +
        '</div>' +
        (canManageApps && (clan.applicants || []).length
          ? '<div class="paper clan-apps">' +
              '<b style="display:block;margin-bottom:4px">Заявки в клан (' + clan.applicants.length + ')</b>' +
              clan.applicants.map(ap =>
                '<div class="clan-app-row">' +
                  '<span class="clan-app-meta"><b>' + esc(ap.name) + '</b> <small>(ур. ' + (ap.level || 1) + ', <span class="app-pwr">' + ic('power') + '</span>' + ap.power + ')</small></span>' +
                  '<div style="display:flex;gap:4px">' +
                    '<button type="button" class="btn small green" data-act="clanappok" data-id="' + ap.id + '">Принять</button>' +
                    '<button type="button" class="btn small red" data-act="clanappno" data-id="' + ap.id + '">Отклонить</button>' +
                  '</div>' +
                '</div>'
              ).join('') +
            '</div>'
          : '') +
        '<div style="display:flex;gap:6px;margin:6px 0">' +
          '<button class="btn small ' + (memberSort === 'power' ? 'gold' : '') + '" data-act="clansort" data-s="power" style="flex:1">По силе</button>' +
          '<button class="btn small ' + (memberSort === 'contrib' ? 'gold' : '') + '" data-act="clansort" data-s="contrib" style="flex:1">По вкладу</button>' +
        '</div>' +
        '<div class="paper clanmembers">' + members.map((m, idx) => {
          const rName = MB.CLAN_ROLE_NAME[m.role] || 'Участник';
          const canKick = !m.me && m.role !== 'leader' && (isLeader || (isOfficer && m.role === 'member'));
          const canRole = isLeader && !m.me && m.role !== 'leader';
          return '<div class="mrow' + (m.me ? ' me' : '') + '" data-act="viewprofile" data-id="' + m.id + '" style="cursor:pointer">' +
            pt(m.avatar || 'viking', '', '', 32) +
            '<div class="m-info"><b>' + (idx + 1) + '. ' + abyssTitleName(m.name,m.id===save.playerId?abyssOwnTitle():frameOf(m)) + '</b><span class="m-role role-' + (m.role || 'member') + '">' + rName + '</span></div>' +
            '<div class="m-right">' +
              '<span>' + (memberSort === 'contrib' ? '★ ' + (m.contrib || 0) : ic('power') + m.power) + '</span>' +
              (canRole
                ? '<button type="button" class="btn small ' + (m.role === 'officer' ? 'gold' : 'blue') + ' m-act" data-act="clantoggleoff" data-id="' + m.id + '" title="' + (m.role === 'officer' ? 'Снять роль Офицера' : 'Назначить Офицером') + '">' + (m.role === 'officer' ? 'Снять офицера' : 'Офицер') + '</button>'
                : '') +
              (canKick
                ? '<button type="button" class="btn small red m-act" data-act="clankick" data-id="' + m.id + '" title="Исключить из клана">✕</button>'
                : '') +
            '</div>' +
          '</div>';
        }).join('') + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:8px">' +
          '<span class="note">Участников: ' + members.length + ' / ' + maxMembers + '</span>' +
          '<button class="btn small red" data-act="clanleave">Покинуть клан</button>' +
        '</div>' +
      '</div>' +
      '<div class="panel clanR' + (clanTab === 'rewards' ? ' clanR-rewards' : '') + '">' + tabsHtml + rightBody + '</div></div>';
    applyUILang();
    const nextPanel = ui.querySelector('.clanR');
    if (nextPanel) nextPanel.scrollTop = scrollTop;
    const nextMembers = ui.querySelector('.clanmembers');
    if (nextMembers) nextMembers.scrollTop = membersScroll;
    const nextDamage = ui.querySelector('.clanboss-dmglist');
    if (nextDamage) nextDamage.scrollTop = damageScroll;
    startClanBossResetTimer();
  }

  /* ---------- Живой таймер сброса кланового босса (пн 00:00) ---------- */
  let clanBossResetTimerId = 0;
  function stopClanBossResetTimer() {
    if (clanBossResetTimerId) {
      clearInterval(clanBossResetTimerId);
      clanBossResetTimerId = 0;
    }
  }
  function startClanBossResetTimer() {
    stopClanBossResetTimer();
    const el = document.getElementById('clan-boss-reset-timer');
    if (!el) return;
    const tick = () => {
      const node = document.getElementById('clan-boss-reset-timer');
      if (!node || !document.querySelector('.clanwrap')) {
        stopClanBossResetTimer();
        return;
      }
      let target = +node.getAttribute('data-target');
      if (!target || !isFinite(target)) {
        target = MB.nextMondayMs(new Date());
        node.setAttribute('data-target', String(target));
      }
      const left = target - Date.now();
      if (left <= 0) {
        node.textContent = '0м 00с';
        stopClanBossResetTimer();
        // Неделя сменилась — применяем сброс и перерисовываем зал
        if (save && save.clan) {
          const wt = MB.clanBossWeekTick(save, new Date());
          persist();
          if (wt && wt.reset) {
            toast('Новая неделя: клановый босс обновлён' + (wt.mvp && wt.mvp.me ? '. Вы лучший по урону — заберите золотой сундук!' : ''));
          }
          // Небольшая задержка, чтобы toast успел показаться
          setTimeout(() => {
            if (save && save.clan && document.querySelector('.clanwrap')) showClanHall(clanTab);
          }, 80);
        }
        return;
      }
      node.textContent = MB.formatDuration(left, true, I18N.lang);
    };
    tick();
    clanBossResetTimerId = setInterval(tick, 1000);
  }

  /* ---------- Рейтинг ---------- */
  let rateTab = 'power';
  let rateRefreshTimer = 0;
  const ratingClanCache = new Map();
  let ratingClanBusy = false;
  function ratingClanLabel(c) {
    return c && c.name ? '<small class="rating-clan">' + ART.clanEmblem(c.emblem || c.icon, 20) + '<span>' + esc(c.name) + '</span></small>' : '';
  }
  async function loadRatingClans(players, redraw) {
    if (ratingClanBusy) return;
    const pending = players.filter(p => p && p.id && p.id !== save.playerId && (!ratingClanCache.has(p.id) || Date.now() - ratingClanCache.get(p.id).at > 60000));
    if (!pending.length) return;
    ratingClanBusy = true;
    try {
      const data = await MB.net.api('GET', '/clans/top');
      const clans = (data && data.list) || [];
      const byId = new Map(clans.map(c => [c.id, c]));
      let i = 0;
      await Promise.all(Array.from({length: Math.min(5, pending.length)}, async () => {
        while (i < pending.length) {
          const p = pending[i++];
          try {
            const m = await MB.net.api('GET', '/clans/mymembership?id=' + encodeURIComponent(p.id));
            let c = m && m.clanId ? byId.get(m.clanId) : null;
            if (!c && m && m.clanId) {
              const d = await MB.net.api('GET', '/clans/' + encodeURIComponent(m.clanId) + '?playerId=' + encodeURIComponent(save.playerId));
              c = d && d.clan;
            }
            ratingClanCache.set(p.id, {at: Date.now(), clan: c || null});
          } catch (_) { /* no invented membership on network failure */ }
        }
      }));
      redraw();
    } catch (_) {} finally { ratingClanBusy = false; }
  }
  function pushRating(force) {
    const cfg = window.MB_NET_CONFIG || {};
    const api = (cfg.apiUrl || '').replace(/\/$/, '');
    if (!api || !save || !save.playerId) return;
    const profile = MB.net && MB.net.getPlayerProfile ? MB.net.getPlayerProfile(save) : { id: save.playerId, name: save.name || 'Вы' };
    const isPlatform = !!(profile.verified || save.authVerified || (save.playerId && !/^plr_/i.test(save.playerId)));
    const heroLevels = Object.fromEntries(MB.HERO_ORDER.filter(k => (save.unlocked || []).includes(k)).map(k => {
      const lvl = (save.heroes[k] && save.heroes[k].lvl) || 1;
      return [k, Math.max(1, Math.min(999, Math.floor(lvl)))];
    }));
    const power = MB.accountPower(save), level = MB.accountLevel(save);
    const sig = JSON.stringify([save.name, save.avatar, power, level, heroLevels, (save.unlocked || []).length]);
    const t = Date.now();
    // отправляем при изменениях (имя, аватар, сила, уровни) и «пульсом» раз в 5 минут; запись отмечается отправленной ТОЛЬКО после успеха
    // (раньше отметка ставилась до запроса: один сбой — и игрок навсегда пропадал из рейтинга)
    if (!force && pushRating._sig === sig && t - (pushRating._okAt || 0) < 300000) return;
    if (pushRating._busy) return;
    if (!force && pushRating._failAt && t - pushRating._failAt < 15000) return;
    pushRating._busy = true;
    MB.net.api('POST', '/players/upsert', {
      id: save.playerId, name: save.name || profile.name || 'Игрок', power: power, level: level,
      avatar: save.avatar || 'viking', unlocked: save.unlocked || ['viking'], heroLevels: heroLevels, verified: isPlatform
    }).then(() => { pushRating._sig = sig; pushRating._okAt = Date.now(); pushRating._failAt = 0; })
      .catch(() => { pushRating._failAt = Date.now(); })
      .then(() => { pushRating._busy = false; });
  }
  function showRating(tab) {
    if (tab) rateTab = tab; scene = { mode: 'menu', bg: scene.bg };
    MUSIC.sync('menu'); BV = null;
    if (rateRefreshTimer) { clearInterval(rateRefreshTimer); rateRefreshTimer = 0; }
    const profile = MB.net && MB.net.getPlayerProfile ? MB.net.getPlayerProfile(save) : { id: save.playerId || 'me', name: save.name || 'Вы' };
    const me = { id: profile.id, name: save.name || profile.name || 'Вы', power: MB.accountPower(save), level: MB.accountLevel(save), me: true, verified: !!(profile.verified || save.authVerified), avatar: save.avatar || 'viking', unlocked: save.unlocked || ['viking'] };
    const key = rateTab === 'power' ? 'power' : 'level';
    const cfg = window.MB_NET_CONFIG || {};
    const api = (cfg.apiUrl || '').replace(/\/$/, '');
    let lastServerList = [], rateRoot = null, lastRowsHTML = null, lastInfoHTML = null;
    let lastScrollAt = -Infinity, deferredDraw = 0;
    let firstDone = false, slowTimer = 0, ownTimer = 0, inFlight = false;
    const isCurrent = () => !!rateRoot && ui.contains(rateRoot);
    const stopRefresh = () => {
      clearTimeout(slowTimer); clearTimeout(deferredDraw); clearInterval(ownTimer);
      if (rateRefreshTimer === ownTimer) rateRefreshTimer = 0;
    };
    const drawList = (serverList, state) => {
      // Ignore late network responses after leaving the rating or changing its tab.
      if (rateRoot && !isCurrent()) return stopRefresh();
      clearTimeout(deferredDraw); deferredDraw = 0;
      const others = (serverList || []).filter(p => p && p.id && p.id !== me.id).map(p => ({
        id: p.id, name: p.name || 'Игрок', power: p.power || 0, level: p.level || 0, me: false, verified: true,
        activeFrame:p.activeFrame,abyssTitle:p.abyssTitle===true,avatarSkin:p.avatarSkin,avatar: p.avatar || 'viking', unlocked: p.unlocked || ['viking']
      }));
      const bots = (MB.ratingBots() || []).filter(p => p && p.id && !others.some(o => o.id === p.id));
      const list = others.concat(bots).concat([me]).sort((a, b) => b[key] - a[key] || (a.me ? -1 : 1));
      const pos = list.findIndex(p => p.me) + 1;
      const statusNote = state === 'loading' ? '<p class="note out" style="margin-top:6px">' + T('Загружаем других игроков…', 'Loading other players…') + '</p>'
        : state === 'slow' ? '<p class="note out" style="margin-top:6px">' + T('Сервер просыпается — это может занять до минуты. Список обновится сам.', 'The server is waking up — this can take up to a minute. The list will refresh automatically.') + '</p>'
        : state === 'error' ? '<p class="note out" style="margin-top:6px">' + T('Не удалось загрузить других игроков. Повторяем попытку…', 'Could not load other players. Retrying…') + '</p>' : '';
      const posText = pos > 0 && pos <= 100 ? ('Вы на ' + pos + '-м месте из ' + list.length) : 'Вы вне топ-100';
      const row = (p, i) => '<div class="rrow ' + (p.me ? 'me' : '') + '" data-act="viewprofile" data-id="' + p.id + '" style="cursor:pointer">' +
        '<span class="rn">' + (i < 3 ? '<img src="assets/ui/medal_' + ['gold','silver','bronze'][i] + '.png" style="width:44px;height:44px;vertical-align:middle">' : i + 1) + '</span>' +
        abyssPortrait(MB.publicAvatarHero(p),p.me?abyssOwnTitle():frameOf(p),'',36,p.me?undefined:MB.publicAvatarSkin(p)) +
        '<div class="rating-name"><b>' + abyssTitleName(p.name,p.me?abyssOwnTitle():frameOf(p)) + '</b>' + ratingClanLabel(p.me ? save.clan : (ratingClanCache.get(p.id) || {}).clan) + '</div><span>' + ic('power') + p.power + '</span><span>Ур. ' + p.level + '</span></div>';
      const rowsHTML = HT(list.slice(0, 100).map((p, i) => row(p, i)).join(''));
      const infoHTML = HT('<p class="note out" style="margin-top:8px">Сила аккаунта — сумма силы всех ваших героев, уровень — сумма их уровней. ' + posText + '.</p>' + statusNote);
      // Build the scrollable container only on entry or an intentional tab change.
      if (!rateRoot) {
        ui.innerHTML = topbar(t('rating'), null) + '<div class="rate"><div class="panel" style="position:relative"><button class="x" data-act="hub" title="' + t('close') + '">✕</button><div class="tabs" style="margin-bottom:10px"><button class="btn small ' + (rateTab === 'power' ? 'gold' : '') + '" data-act="ratetab" data-t="power">' + t('by_power') + '</button><button class="btn small ' + (rateTab === 'level' ? 'gold' : '') + '" data-act="ratetab" data-t="level">' + t('by_level') + '</button></div><div class="paper ratelist"></div><div class="rate-info"></div></div></div>';
        applyUILang();
        rateRoot = ui.querySelector('.rate');
        rateRoot.querySelector('.ratelist').addEventListener('scroll', () => { lastScrollAt = Date.now(); }, { passive: true });
      }
      const sc = rateRoot.querySelector('.ratelist');
      if (rowsHTML !== lastRowsHTML) {
        // Avoid interrupting wheel / swipe momentum; keep only the latest pending update.
        if (Date.now() - lastScrollAt < 250) {
          deferredDraw = setTimeout(() => drawList(serverList, state), 260);
          return;
        }
        const top = sc.scrollTop;
        sc.innerHTML = rowsHTML;
        sc.scrollTop = top;
        lastRowsHTML = rowsHTML;
      }
      if (infoHTML !== lastInfoHTML) {
        rateRoot.querySelector('.rate-info').innerHTML = infoHTML;
        lastInfoHTML = infoHTML;
      }
    };
    const fetchRating = () => {
      if (!isCurrent()) return stopRefresh();
      if (!api) { drawList([], 'local'); return; }
      if (inFlight) return;
      inFlight = true;
      if (!firstDone && !slowTimer) slowTimer = setTimeout(() => { if (!firstDone && isCurrent()) drawList(lastServerList, 'slow'); }, 3500);
      MB.net.api('GET', '/rating?by=' + key + '&limit=100').then(data => {
        if (!isCurrent()) return stopRefresh();
        firstDone = true; clearTimeout(slowTimer); slowTimer = 0;
        lastServerList = (data && data.list) || [];
        drawList(lastServerList, 'ok');
        loadRatingClans(lastServerList, () => { if (isCurrent()) drawList(lastServerList, 'ok'); });
      }).catch(() => {
        clearTimeout(slowTimer); slowTimer = 0;
        if (isCurrent()) drawList(lastServerList, 'error');
        else stopRefresh();
      }).finally(() => { inFlight = false; });
    };
    drawList([], api ? 'loading' : 'local');
    pushRating(true);
    fetchRating();
    ownTimer = rateRefreshTimer = setInterval(fetchRating, 10000);
  }
  setInterval(pushRating, 45000);
  setInterval(()=>{if(!document.hidden&&scene?.mode==='hub')syncFrames();},60000);
  setInterval(()=>{if(frameState?.notify&&!frameBusy)showFrameAward();},1500);

  /* ---------- Действия ---------- */

  /* ---------- Событие «Ледяной штурм» ---------- */
  const evOn = () => MB.eventActive();
  function evSettle() {
    if (!save || Date.now() < MB.EVENT.end || !save.ev || save.ev.id !== MB.EVENT.id) return;
    const out = MB.eventGrantEarned(save);
    if (out.levels.length) { persist(); toast(T('Награды события начислены автоматически!', 'Event rewards granted automatically!')); if (out.hero) ART.ensureSprites(heroSprites(out.hero)); }
  }
  function evNotice() {
    if (!save || !save.name || !evOn() || scene.mode !== 'hub' || !modal || modal.classList.contains('on') || document.querySelector('.ny-announcement')) return;
    if (!save.seenIntro && !localStorage.getItem('magicbattle_tutorial_done_v1')) return;
    const e = MB.eventState(save);
    if (e.announcementSeen) return;
    e.announcementSeen = true; persist();
    openModal('<div class="panel win" style="width:540px;position:relative"><button class="x" data-act="close">✕</button><h2 class="out">' + T('Ледяной штурм начался!', 'Ice Assault has begun!') + '</h2><div class="paper" style="text-align:center"><img src="assets/ui/ev_icon.webp" style="width:100px" alt=""><p>' + T('Участвуйте в событии, проходите волны и получайте награды. За 50-й уровень шкалы вы получите нового героя — Бурума!', 'Clear waves and earn rewards. Reach track level 50 to unlock Burum!') + '</p></div><div class="foot"><button class="btn green" data-act="event">' + T('К событию', 'Go to event') + '</button></div></div>');
  }

  const fmtN = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  function evHubBtn() {
    const at = MB.eventAttempts(save, Date.now());
    return '<button class="evbtn" data-act="event" title="' + T('Временное событие', 'Limited-time event') + '"><span class="evhubtimer" id="evhubtimer">' + evHubTime() + '</span><span class="evic"><img class="evimg" src="assets/ui/ev_icon.webp" alt="" onload="this.parentNode.classList.add(\'hasimg\')" onerror="this.remove()"><svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#f2fbff" stroke-width="5" stroke-linecap="round" fill="none"><path d="M32 6v52M9.5 19l45 26M9.5 45l45-26"/><path stroke-width="3.5" d="M25 11l7 7 7-7M25 53l7-7 7 7M8 27l10 2-3 10M56 37l-10-2 3-10M8 37l10-2-3-10M56 27l-10 2 3 10"/></g></svg>' +
      (at.total ? '<span class="dot">' + at.total + '</span>' : '') + '</span><b class="out">' + T('Ледяной штурм', 'Ice Assault') + '</b></button>';
  }
  const evBest = () => save.unlocked.filter(k=>!expBusy(k)).sort((a, b) => MB.power(save, b) - MB.power(save, a)).slice(0, MB.EVENT.maxHeroes);
  function evSquad() {
    const e = MB.eventState(save, Date.now());
    const sq = (e.squad || []).filter((k, i, a) => MB.eventRoster(save).includes(k) && !expBusy(k) && a.indexOf(k) === i).slice(0, MB.EVENT.maxHeroes);
    return sq.length ? sq : evBest();
  }
  function evRewardHtml(r, last) {
    let h = '';
    if (r[1]) h += '<span>' + ic('spark') + fmtN(r[1]) + '</span>';
    if (r[2]) h += '<span>' + ic('ore') + r[2] + '</span>';
    if (r[3]) h += '<span>' + ic('gem') + r[3] + '</span>';
    if (r[4] && MB.POTIONS[r[4]]) { const pot = MB.POTIONS[r[4]], label = T(pot.name, ({ s: 'Small energy potion', m: 'Medium energy potion', l: 'Large energy potion' })[r[4]]) + ' (+' + pot.amt + ')'; h += '<span class="evpot" title="' + esc(label) + '"><img src="assets/ui/potion_' + r[4] + '.webp" alt="' + esc(label) + '"></span>'; }
    if (r[5]) h += '<span class="evch" title="' + MB.CHESTS[r[5]].name + '">' + ART.icon('chest', MB.CHESTS[r[5]].col) + '</span>';
    if (last) h += (MB.EVENT.rewardHero && ART.sprite(MB.EVENT.rewardHero, 'idle')) ? '<span class="evhero">' + pt(MB.EVENT.rewardHero, '', '', 69) + '</span>' : '<span class="evhero q">?</span>';
    return h;
  }
  const heroSprites = k => ['idle', 'throw', 'special', 'hit', 'victory', 'defeat'].map(p => k + '_' + p);
  /* Картинки окна события необязательны: положите файл в assets/ui/ — он подхватится сам (класс a-<имя> на .evz); без файла работает оформление из CSS */
  const EV_ASSETS = ['ev_title', 'ev_pedestal', 'ev_rail', 'ev_rail_fill', 'ev_node_locked', 'ev_node_next', 'ev_node_done', 'ev_card', 'ev_card_big', 'ev_check', 'ev_btn_go', 'ev_btn_buy', 'ev_btn_rules', 'ev_btn_arrow'];
  const evHave = {};
  function evAssets() {
    EV_ASSETS.forEach(n => {
      if (n in evHave) return; evHave[n] = false;
      const i = new Image(); i.onload = () => { evHave[n] = true; const z = ui.querySelector('.evz'); if (z) z.classList.add('a-' + n); }; i.onerror = () => {}; i.src = 'assets/ui/' + n + '.webp';
    });
  }
  const EV_UNIT = 150;
  function evCenter(smooth) {
    const sc = document.getElementById('evscroll'); if (!sc) return;
    const e = MB.eventState(save, Date.now()), k = Math.min(MB.EVENT.track.length, e.lvl + 1);
    const x = (k - 0.5) * EV_UNIT - sc.clientWidth / 2;
    try { sc.scrollTo({ left: Math.max(0, x), behavior: smooth ? 'smooth' : 'auto' }); } catch (er) { sc.scrollLeft = Math.max(0, x); }
  }
  function evScroll(dir) { const sc = document.getElementById('evscroll'); if (!sc) return; const d = Math.max(300, sc.clientWidth * 0.7) * dir; try { sc.scrollBy({ left: d, behavior: 'smooth' }); } catch (er) { sc.scrollLeft += d; } }
  function evBindScroll() {
    const sc = document.getElementById('evscroll'); if (!sc) return;
    sc.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { sc.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    let drag = null;                                                   // перетаскивание мышью (на сенсорных экранах работает обычная прокрутка)
    sc.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX, l: sc.scrollLeft, moved: false }; });
    window.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; if (drag.moved) sc.scrollLeft = drag.l - dx; });
    window.addEventListener('pointerup', () => { drag = null; });
  }
  function evCountdown() {
    const sec = Math.max(0, Math.ceil((MB.EVENT.end - Date.now()) / 1000));
    const days = Math.floor(sec / 86400), rest = sec % 86400;
    return { days: days, time: [Math.floor(rest / 3600), Math.floor(rest / 60) % 60, rest % 60].map(n => String(n).padStart(2, '0')).join(':') };
  }
  function evHubTime() { const c = evCountdown(); return Date.now() >= MB.EVENT.end ? T('Завершено', 'Ended') : c.days + T('д ' , 'd ') + c.time; }
  function evTopTitle() {
    const c = evCountdown();
    return '<span class="evcount"><span>' + T('Осталось дней: ', 'Days left: ') + '<b id="evdays">' + c.days + '</b></span><b id="evtime">' + c.time + '</b></span>';
  }
  setInterval(() => {
    if (!save || !ui || scene.mode === 'load') return;
    evSettle(); evNotice();
    const d = document.getElementById('evdays'), t = document.getElementById('evtime'), h = document.getElementById('evhubtimer');
    const c = evCountdown(); if (d && t) { d.textContent = c.days; t.textContent = c.time; }
    if (h) h.textContent = evHubTime();
    if (!evOn()) {
      document.querySelectorAll('[data-act="evsquad"],[data-act="evstart"],[data-act="evbuy"]').forEach(btn => { btn.disabled = true; if (Date.now() >= MB.EVENT.end && btn.dataset.act !== 'evbuy') btn.textContent = T('Событие завершено', 'Event ended'); });
      const dot = ui.querySelector('.evbtn .dot'); if (dot) dot.remove();
    }
  }, 1000);
  function showEvent() {
    evSettle();
    if (MB.EVENT.rewardHero && !ART.sprite(MB.EVENT.rewardHero, 'idle')) ART.ensureSprites(heroSprites(MB.EVENT.rewardHero)).then(() => { if (BV === null && ui.querySelector('.evz')) showEvent(); });
    scene = { mode: 'menu', bg: MB.EVENT.bg };
    MUSIC.sync('menu'); BV = null; clock.speed = 1;
    const E = MB.EVENT, e = MB.eventState(save, Date.now()), at = MB.eventAttempts(save, Date.now()), TR = E.track, N = TR.length;
    const total = TR[N - 1][0], lvl = e.lvl;
    const prevPts = lvl > 0 ? TR[lvl - 1][0] : 0, nextPts = lvl < N ? TR[lvl][0] : total;
    const frac = lvl >= N ? 1 : Math.max(0, Math.min(1, (e.pts - prevPts) / (nextPts - prevPts)));
    const fillX = lvl >= N ? (N - 0.5) * EV_UNIT : (lvl === 0 ? 0.5 * EV_UNIT * frac : (lvl - 0.5 + frac) * EV_UNIT);
    let nodes = '';
    TR.forEach((r, i) => {
      const k = i + 1, st = k <= lvl ? 'done' : (k === lvl + 1 ? 'next' : 'lock'), big = k % 5 === 0, last = k === N;
      nodes += '<div class="evn ' + st + (big ? ' big' : '') + (last ? ' last' : '') + '" style="left:' + (i * EV_UNIT) + 'px;width:' + EV_UNIT + 'px">' +
        '<div class="evcard"><div class="rw">' + evRewardHtml(r, last) + '</div>' + (st === 'done' ? '<i class="chk"></i>' : '') + '</div>' +
        '<div class="evnode"><b>' + k + '</b></div><div class="evpts">' + fmtN(r[0]) + '</div></div>';
    });
    const hk = E.rewardHero, heroOk = hk && ART.sprite(hk, 'idle');
    const prize = '<div class="evprize"' + (hk ? ' data-act="bioshop" data-k="' + hk + '" title="' + T('История героя', 'Hero story') + '"' : '') + '><div class="evpedestal"></div>' + (heroOk ? '<img class="evhimg" src="assets/sprites/' + (MB.HEROES[hk].art || hk) + '_idle.webp" alt="">' : '<div class="evhq">?</div>') + '<div class="evplabel"><small>' + T('Главный приз · уровень ', 'Grand prize · level ') + N + '</small><b>' + (hk ? heroLoc(hk, 'name') : T('Новый герой', 'New hero')) + '</b></div></div>';
    ui.innerHTML = topbar(evTopTitle(), 'hub') + '<div class="evz ' + EV_ASSETS.filter(n => evHave[n]).map(n => 'a-' + n).join(' ') + '"><div class="evside">' +
      '<div class="evtitleban"><b class="out">' + T(E.name, 'Ice Assault') + '</b></div>' + prize +
      '<div class="evstats"><div><small>' + T('Попытки сегодня', 'Attempts today') + '</small><b class="big">' + at.total + '</b></div><div><small>' + T('Лучший забег', 'Best run') + '</small><b>' + e.best + '/' + E.waves + '</b></div><div><small>' + T('Забегов', 'Runs') + '</small><b>' + e.runs + '</b></div></div>' +
      '<button class="evb evb-go" data-act="evsquad"' + (evOn() ? '' : ' disabled') + "><span>" + (evOn() ? T('В бой', 'Fight') : T('Событие завершено', 'Event ended')) + '</span></button>' +
      '<div class="evrow2"><button class="evb evb-buy" data-act="evbuy"' + (at.canBuy ? '' : ' disabled') + '><span>' + T('Попытка · ', 'Attempt · ') + E.extraCost + ' ' + ic('gem') + ' <small>(' + at.boughtToday + '/' + E.extraPerDay + ')</small></span></button>' +
      '<button class="evb evb-rules" data-act="evrules" title="' + T('Правила', 'Rules') + '"><span>?</span></button></div></div>' +
      '<div class="evmain"><div class="evbar"><b>' + T('Очки: ', 'Points: ') + fmtN(e.pts) + ' / ' + fmtN(total) + '</b><span class="evnext">' + (lvl < N ? T('до уровня ', 'to level ') + (lvl + 1) + ': <b>' + fmtN(nextPts - e.pts) + '</b>' : T('шкала пройдена!', 'track complete!')) + '</span><button class="evb evb-now" data-act="evnow"><span>' + T('К текущему', 'To current') + '</span></button></div>' +
      '<div class="evwrap"><button class="evb evb-arrow l" data-act="evscrollL"><span>‹</span></button><div class="evscroll" id="evscroll"><div class="evtrack" style="width:' + (N * EV_UNIT + 40) + 'px"><div class="evrail"><i class="evfill" style="width:' + fillX.toFixed(1) + 'px"></i></div>' + nodes + '</div></div><button class="evb evb-arrow r" data-act="evscrollR"><span>›</span></button></div></div></div>';
    applyUILang(); evAssets(); evBindScroll(); requestAnimationFrame(() => evCenter(false));
  }
  function setModal(html) { if (modal.classList.contains('on')) modal.innerHTML = HT(html); else openModal(html); }
  function renderEvSquad() {
    const e = MB.eventState(save, Date.now()), sq = evSquad(), at = MB.eventAttempts(save, Date.now());
    const trialSave = MB.eventTrialSave(save);
    const cells = MB.HERO_ORDER.filter(k => MB.eventRoster(save).includes(k)).map(k => {
      const i = sq.indexOf(k);
      return '<button class="evh' + (i >= 0 ? ' sel ' + (i < 3 ? 'main' : 'evreserve') : '') + '" data-act="evpick" data-k="' + k + '">' + pt(k, '', '<b>' + trialSave.heroes[k].lvl + '</b>', 64) + '<span>' + heroLoc(k, 'name') + '</span>' + (!save.unlocked.includes(k) ? '<small class="evtrial">' + T('Пробный герой', 'Trial hero') + '</small>' : '') + '<small>' + T('Сила ', 'Power ') + MB.power(trialSave, k) + '</small>' + (i >= 0 ? '<em>' + (i + 1) + '</em>' : '') + '</button>';
    }).join('');
    const row = (a, b) => sq.slice(a, b).map(k => pt(k, '', '<b>' + trialSave.heroes[k].lvl + '</b>', 52)).join('') || '<small>—</small>';
    setModal('<div class="panel win" style="width:760px;position:relative"><button class="x" data-act="close">✕</button><h2 class="out">' + T('Отряд для штурма', 'Assault squad') + '</h2><div class="paper">' +
      '<p class="note" style="margin-bottom:8px">' + T('Выберите до 6 героев. Первые три выходят на поле, следующие три ждут в запасе и вступают в бой, когда павшая тройка полностью погибнет. Порядок — по очереди нажатия.', 'Pick up to 6 heroes. The first three fight; the next three wait in reserve and step in when the first trio falls. Order = order of selection.') + '</p>' +
      '<div class="evheroes">' + cells + '</div>' +
      '<div class="evsq"><div><b>' + T('На поле', 'On the field') + '</b>' + row(0, 3) + '</div><div><b>' + T('В запасе', 'Reserve') + '</b>' + row(3, 6) + '</div></div></div>' +
      '<div class="foot"><button class="btn small" data-act="evbest">' + T('Лучшие по силе', 'Strongest') + '</button><button class="btn small" data-act="evclear">' + T('Сбросить', 'Clear') + '</button>' +
      '<button class="btn green" data-act="evstart"' + (at.total && sq.length ? '' : ' disabled') + '>' + (at.total ? T('Начать забег', 'Start run') + ' · ' + T('попыток: ', 'attempts: ') + at.total : T('Попыток нет', 'No attempts')) + '</button></div></div>');
  }
  function showEvRules() {
    const E = MB.EVENT;
    openModal('<div class="panel win" style="width:700px;position:relative"><button class="x" data-act="close">✕</button><h2 class="out">' + T('Правила события', 'Event rules') + '</h2><div class="paper evrules"><ul>' +
      '<li>' + T('Каждый день 1 бесплатная попытка (обновление в 03:00 UTC). Ещё можно докупить до ' + E.extraPerDay + ' попыток в сутки по ' + E.extraCost + ' изумрудов.', 'One free attempt per day (reset at 03:00 UTC). You can buy up to ' + E.extraPerDay + ' more per day for ' + E.extraCost + ' gems.') + '</li>' +
      '<li>' + T('Одна непрерывная схватка: за каждую пройденную волну — очки, чем дальше, тем больше. На 10, 20 и 30-й волнах — босс и бонус очков (+50, +150, +400).', 'One continuous fight: every cleared wave gives points, more the further you go. Waves 10, 20 and 30 have a boss and bonus points (+50, +150, +400).') + '</li>' +
      '<li>' + T('Между волнами живые герои восстанавливают ' + Math.round(E.healBetween * 100) + '% здоровья. Перезарядка навыков сохраняется между волнами. Павшие не возвращаются. Когда погибает вся тройка, её сменяет запасная.', 'Between waves living heroes recover ' + Math.round(E.healBetween * 100) + '% HP. Skill cooldowns carry over between waves. Fallen heroes stay down. When the whole trio falls, the reserve steps in.') + '</li>' +
      '<li><b>' + T('Заглушители', 'Silencers') + '</b>: ' + T('удары врагов с этой способностью запрещают лечение цели на ' + E.noHealTurns + ' хода.', 'their hits block healing on the target for ' + E.noHealTurns + ' turns.') + '</li>' +
      '<li><b>' + T('Ярость', 'Rage') + '</b>: ' + T('у сильного врага осталось мало здоровья (до ' + Math.round(E.rageHp * 100) + '%) — он загорается красной аурой и с шансом ' + Math.round(E.rageChance * 100) + '% за ход бьёт три раза подряд. Добивайте таких врагов первыми.', 'a strong enemy at low HP (≤' + Math.round(E.rageHp * 100) + '%) glows red and may strike three times in a row (' + Math.round(E.rageChance * 100) + '% per turn). Finish them first.') + '</li>' +
      '<li>' + T('Награды шкалы выдаются сразу после забега. За 50-й уровень — новый герой.', 'Track rewards are given right after each run. Level 50 grants a new hero.') + '</li></ul></div></div>');
  }
  // следующая волна или запасная тройка внутри одной схватки; false — бой окончен
  function addVisual(bv, u, bossFight, nextMi) {
    const idle = ART.sprite(u.key, 'idle'), hero = u.side === 'hero';
    let px = (hero ? HX[u.slot] : 1 - HX[u.slot]), py = HY[u.slot], ds = DS[u.slot], slotKey = (hero ? 'h' : 'e') + u.slot;
    if (!hero && bossFight) { slotKey = u.boss ? 'b' : 'm' + nextMi(); const p = u.boss ? BOSSPOS.boss : BOSSPOS.m[+slotKey.slice(1)]; px = p[0]; py = p[1]; ds = p[2]; }
    const own = (LAYOUT[bv.layKey] || {})[slotKey]; if (own) { px = own[0]; py = own[1]; }
    u.slotKey = slotKey;
    const th = (hero ? 185 * ART.skinScale(u.key) : u.boss ? 280 * (u.def0.size || 1) : (u.elite ? 190 : 170) * (u.def0.size || 1)) * ds;
    bv.units[u.id] = { u: u, x: px * W, y: py * H, ...ART.idleLayout(u.key, idle, th), pose: 'idle', ox: 0, oy: 0, alpha: 1, shakeT: -999, ph: Math.random() * 6, hp: u.hp, maxHp: u.maxHp, shield: 0, st: [], alive: true, reviveUsed:!!u.reviveUsed, turnN: 0 };
  }
  async function evAdvance(bv) {
    const b = bv.b, run = b.ev, C = MB.CHAPTERS[bv.ctx.ch - 1];
    bv.current = null; bv.pick = null; renderActions(null); const q = $('#queue'); if (q) q.innerHTML = '';
    if (b.result === 'win') {
      if(sessionPilot()&&run.iceId){
        evSyncBusy=true;
        bv.banner={text:T('Сохраняем волну '+run.wave+'…','Saving wave '+run.wave+'…'),t0:clock.t,ms:45000};
        const saved=await iceCommit(s=>MB.iceRun.checkpoint(s,run.iceId,run.wave));
        evSyncBusy=false;
        if(!saved.ok||BV!==bv){bv.skipping=true;return false;}
      }
      run.cleared = run.wave;
      if (run.wave >= MB.EVENT.waves) return false;
      SFX.play('victory', 0.5);
      bv.banner = { text: T('Волна ' + run.wave + ' пройдена', 'Wave ' + run.wave + ' cleared'), sub: '+' + (MB.eventWavePts(run.wave) + (MB.EVENT.bonus[run.wave] || 0)) + ' ' + T('очков', 'pts'), t0: clock.t, ms: 1500 };
      await sleep(1500); if (BV !== bv || bv.skipping) return false;
      MB.eventNextWave(b, run);
      Object.keys(bv.units).forEach(id => { if (bv.units[id].u.side === 'enemy') delete bv.units[id]; });
      const ens = b.units.filter(x => x.side === 'enemy'), bossFight = ens.some(x => x.boss); let mi = 0;
      bv.layKey = C.bg + (bossFight ? '#boss' : '');
      await preloadSkillIcons(ens); if (BV !== bv || bv.skipping) return false;
      ens.forEach(x => { addVisual(bv, x, bossFight, () => mi++); bv.units[x.id].summonAt = clock.t; bv.units[x.id].alpha = 0; });
      b.units.filter(x => x.side === 'hero').forEach(x => { const d = bv.units[x.id]; if (!d) return; const gain = x.hp - d.hp; d.hp = x.hp; d.st = []; d.shield = 0; if (d.alive && gain > 0) floatText(d, '+' + gain, '#8dff8a', 24); });
      if (bossFight) SFX.play('boss_intro', 0.82); else SFX.play('battle_start', 0.6);
      renderHud();
      bv.banner = { text: (bossFight ? T('Босс! Волна ', 'Boss! Wave ') : T('Волна ', 'Wave ')) + run.wave, color: bossFight ? '#ff9d7a' : '#ffe9a8', t0: clock.t, ms: 1600 };
      await sleep(1500); return BV === bv && !bv.skipping;
    }
    if (b.result === 'lose') {
      if (!MB.eventSwapTrio(save, b, run)) return false;
      Object.keys(bv.units).forEach(id => { if (bv.units[id].u.side === 'hero') delete bv.units[id]; });
      const hs = b.units.filter(x => x.side === 'hero');
      await preloadSkillIcons(hs); if (BV !== bv || bv.skipping) return false;
      hs.forEach(x => { addVisual(bv, x, false, () => 0); bv.units[x.id].summonAt = clock.t; bv.units[x.id].alpha = 0; });
      SFX.play('battle_start', 0.7); renderHud();
      bv.banner = { text: T('В бой вступает запас!', 'The reserve steps in!'), sub: T('Осталось в запасе: ', 'Left in reserve: ') + MB.eventReserve(run), color: '#9fe4ff', t0: clock.t, ms: 1700 };
      await sleep(1500); return BV === bv && !bv.skipping;
    }
    return false;
  }
  async function eventDone(bv) {
    clock.speed = 1;
    const run = bv.b.ev, cleared = run.cleared, full = cleared >= MB.EVENT.waves, lvl0 = MB.eventState(save, Date.now()).lvl;
    if (run.telemetryDone || sessionBlocked()) return;
    run.telemetryDone = true;
    let out,xp,ups;
    const notes=[];
    if(sessionPilot()&&run.iceId){
      evSyncBusy=true;
      const settled=await iceCommit(s=>MB.iceRun.settle(s,run.iceId,false));
      evSyncBusy=false;
      if(!settled.ok||BV!==bv)return;
      ({out,xp,ups}=settled.value);
    }else{
      const ownedBefore = new Set(save.unlocked);
      out=MB.eventFinish(save,cleared);
      xp=2+Math.floor(cleared/5);
      ups=MB.grantXp(save,run.squad.slice(0,MB.EVENT.maxHeroes).filter(k=>ownedBefore.has(k)),xp);
    }
    if (run.telemetry) MB.net.eventTelemetry(save,Object.assign({},run.telemetry,{phase:'finish',waves:cleared}));
    ups.forEach(x => notes.push(heroLoc(x.key, 'name') + T(' достиг ', ' reached level ') + x.to + T(' уровня!', '!')));
    persist();
    if(!sessionPilot()||!run.iceId)MB.net.cloud.pushNow(false);
    const e = MB.eventState(save, Date.now());
    const rw = [];
    if (out.sparks) rw.push('<div class="r">' + ic('spark') + '+' + fmtN(out.sparks) + '</div>');
    if (out.ore) rw.push('<div class="r">' + ic('ore') + '+' + out.ore + '</div>');
    if (out.gems) rw.push('<div class="r">' + ic('gem') + '+' + out.gems + '</div>');
    ['s', 'm', 'l'].forEach(k => { if (out.pots[k]) rw.push('<div class="r">⚡ ' + T({ s: 'Малая', m: 'Средняя', l: 'Большая' }[k] + ' банка энергии', k + ' potion') + ' ×' + out.pots[k] + '</div>'); });
    out.items.forEach(it => rw.push('<div class="r" style="color:' + MB.RARITY[it.r].color + '">' + MB.itemName(it, save.team[0]) + ' · ' + MB.RARITY[it.r].name + '</div>'));
    if (out.hero) { notes.push(T('Новый герой: ', 'New hero: ') + heroLoc(out.hero, 'full') + '!'); ART.ensureSprites(heroSprites(out.hero)); }
    else if (out.heroPending) notes.push(T('Шкала пройдена! Новый герой будет выдан позже.', 'Track complete! The new hero will be granted later.'));
    openModal('<div class="panel win result ' + (cleared ? '' : 'lose') + '"><h2 class="out">' + (full ? T('Все волны пройдены!', 'All waves cleared!') : T('Забег окончен', 'Run over')) + '</h2><div class="paper">' +
      '<p style="text-align:center;font-size:22px;font-weight:800;margin:6px 0">' + T('Пройдено волн: ', 'Waves cleared: ') + cleared + ' / ' + MB.EVENT.waves + '</p>' +
      '<div class="rew"><div class="r">★ +' + fmtN(out.pts) + ' ' + T('очков', 'pts') + '</div><div class="r">✦ +' + xp + ' XP</div></div>' +
      '<p style="text-align:center;font-weight:700;margin:6px 0">' + T('Шкала: уровень ', 'Track: level ') + e.lvl + ' / ' + MB.EVENT.track.length + ' · ' + fmtN(e.pts) + ' ' + T('очков', 'pts') + (out.levels.length ? ' <b style="color:#2f9e44">(+' + out.levels.length + ' ' + T('ур.', 'lvl') + ')</b>' : '') + '</p>' +
      (rw.length ? '<p style="text-align:center;font-weight:800;margin:6px 0">' + T('Награды за новые уровни шкалы:', 'Rewards for new track levels:') + '</p><div class="rew" style="flex-wrap:wrap">' + rw.join('') + '</div>' : '') +
      notes.map(n => '<p style="text-align:center;font-weight:800;font-size:18px;margin:4px 0">' + n + '</p>').join('') + '</div>' +
      '<div class="foot"><button class="btn green" data-act="event">' + T('К событию', 'Back to event') + '</button><button class="btn blue" data-act="evheroes">' + T('Герои', 'Heroes') + '</button></div></div>');
    SFX.play(cleared ? 'victory' : 'defeat', 0.8);
    if (out.gems) setTimeout(() => SFX.play('gem_gain', 0.72), 300);
    if (out.hero) setTimeout(() => SFX.play('hero_unlock', 0.84), 600);
    void lvl0;
  }

  let evSyncBusy = false, iceRecoveryMessage='';
  async function iceCommit(change){
    if(sessionBlocked())return {ok:false};
    const r=await MB.net.cloud.commitIceRun(save,change);
    if(!r.ok||sessionBlocked()){
      // Never restore a speculative local mutation: its server write may have succeeded.
      if(!sessionBlocked())activeSession.requireResync();
      return {ok:false};
    }
    try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}
    return r;
  }
  async function recoverIceRun(){
    let j;
    try{j=MB.iceRun.pending(save);}catch(e){activeSession.requireResync();return false;}
    if(!j)return true;
    sessionNotice('Восстановление забега','Зачисляем результат подтверждённых волн или возвращаем неиспользованную попытку…');
    const r=await iceCommit(s=>MB.iceRun.settle(s,j.id,true));
    if(!r.ok)return false;
    const {out,refund}=r.value;
    if(out){
      MB.net.eventTelemetry(save,{attemptId:j.id,startedAt:j.startedAt,kind:j.kind,phase:'finish',waves:j.waves});
      iceRecoveryMessage=T('Забег восстановлен: '+j.waves+' волн, +'+out.pts+' очков.','Run recovered: '+j.waves+' waves, +'+out.pts+' points.');
    }else if(refund==='expired')iceRecoveryMessage=T('Предыдущая бесплатная попытка истекла.','The previous free attempt expired.');
    else iceRecoveryMessage=T('Забег прерван до первой подтверждённой волны. Попытка возвращена.','Run interrupted before the first confirmed wave. Attempt restored.');
    sessionNoticeClear();return true;
  }
  async function evCommit() {
    if (!netOn()) return false;
    return MB.net.cloud.pushNow(false);
  }
  function nextBattlePrep() {
    if (!BV || !BV.ctx) return;
    const c = BV.ctx;
    closeModal();
    // Render the map below the modal without interrupting the current battle track.
    if (c.type === 'col') {
      showColiseum(true);
      openPrep({ type: 'col', ch: 5, f: c.f + 1 });
      return;
    }
    showCampaign(c.ch, true);
    openPrep({ type: 'stage', ch: c.ch, st: c.st + 1 });
  }
  const ACT = {
    newyear:showNewYear,
    newyearclaim:nyAsk,
    newyearlocked:()=>toast(nyLevelMessage()),
    newyearnogems:()=>toast(nyError(Error('newyear_gems'))),
    newyearbuy:()=>{const stage=newYearConfirmStage;newYearConfirmStage=null;if(stage!==null)nyClaim(false,stage);},
    newyearretry:()=>nyClaim(true),

    abyss:enterAbyss,abyssreturn:abyssReturn,abysscomic:()=>abyssComicOpen(false),abysscomicprev:()=>abyssComicMove(-1),abysscomicnext:()=>abyssComicMove(1),abysscomicfinish:abyssComicFinish,abysshub:()=>{closeModal();showHub();},abysschestnext:d=>abyssChestNext(d.id),
    abyssenemy:d=>abyssEnemy(+d.i),
    abysscurrent:()=>showAbyss(true),
    abysspick:d=>{if(AB.recoverable(save)){toast('Состав сохранённого забега изменить нельзя');return;}const k=d.k;if(!AB.available(save,k))return;const ks=AB.team(save);if(ks.includes(k)){if(ks.length===1){toast('Оставьте хотя бы одного героя');return;}ks.splice(ks.indexOf(k),1);}else if(ks.length<3)ks.push(k);else{toast('Сначала уберите одного героя');return;}AB.chooseTeam(save,ks);showAbyss();},
    abyssfight:()=>abyssFight(false),abyssbuy:abyssBuy,abyssbuyok:()=>abyssFight(true),abyssoffer:abyssOffer,
    abyssafterbless:abyssOffer,
    abysschoose:async d=>{if(BV?.ctx.type==='abyss'&&AB.season()===BV.ctx.season&&await abyssRequest('blessing',{choice:d.k,runId:BV.ctx.runId}))closeModal(true);},
    celestiarescue:celestiaConfirm,celestiarescueok:celestiaRescue,celestiabio:()=>showBio('celestia'),
    abyssrank:abyssRanking,abyssrewards:()=>abyssSeasonRewards(),abyssrewardsback:()=>abyssSeasonRewards(true),abyssrewardcurrent:abyssRewardCurrent,abyssrules:abyssRules,abyssblessings:abyssBlessings,
    bestiary:()=>showBestiary(),bestiarytab:d=>showBestiary(d.k),
    pcbookcard:d=>showPCBookCard(d.id),
    pcslot:d=>showPCUnlock(heroTab,+d.i),
    pcall:()=>showPCCollection(),
    pcherocol:d=>showPCHero(d.k,0),
    pcchoose:d=>showPCUnlock(pcViewHero,+d.i),
    pcbackhero:()=>showPCHero(pcViewHero,pcViewSlot),
    pcbuy:async d=>{if(pcVisible()&&await pcStore({kind:'buy',hero:pcViewHero,slot:+d.i})){showHeroes(heroTab);showPCHero(pcViewHero,+d.i);}},
    pcequip:async d=>{if(pcVisible()&&await pcStore({kind:'equip',hero:pcViewHero,slot:pcViewSlot,card:d.id})){SFX.play('equip_item',.76);showHeroes(heroTab);showPCHero(pcViewHero,pcViewSlot);}},
    pcunequip:async d=>{if(pcVisible()&&await pcStore({kind:'unequip',hero:pcViewHero,slot:+d.i})){showHeroes(heroTab);showPCHero(pcViewHero,pcViewSlot);}},
    pcreveal:()=>pcRevealDrop(),pccontinue:()=>pcContinueDrop(),


    expedition:()=>{if(!expEnabled())return;expSelected=[];expViewSlot=EX.slots(save).findIndex(x=>x?.route===expRoute);showExpedition();},
    exproute:d=>expSelectRoute(d.r), exphero:d=>expPickHero(d.k), expstart:()=>expStart(), expclaim:d=>expClaim(Number(d.i)), expcancel:d=>expCancelAsk(Number(d.i)), expcancelconfirm:d=>expCancelConfirm(Number(d.i),d.id), expretry:()=>expCommit(null,true),
    expslot:d=>{const i=Number(d.i),x=EX.slots(save)[i];if(x){expRoute=x.route;expViewSlot=i;expSelected=[];showExpedition();}},

    pets:()=>showPets(),
    petshop:()=>{petPage='shop';showShop('elemental','pets');},
    petbuy:d=>{if(Object.prototype.hasOwnProperty.call(MB.PETS,d.k))petConfirm('buy',d.k);},
    petpack:d=>{if(MB.PET_PACKS[+d.i])petConfirm('pack',null,+d.i);},
    forge:()=>{if(!forgeBusy&&forgeEnabled()){forgeSel=[];forgeLast=null;forgeFilter='all';forgeFilterOpen=false;showForge();}},
    forgefiltertoggle:()=>{if(!forgeBusy){forgeFilterOpen=!forgeFilterOpen;showForge(true);}},
    forgefilter:d=>{if(forgeBusy)return;const r=d.r==='all'?'all':Number(d.r);if(r==='all'||(Number.isInteger(r)&&r>=0&&r<=4)){forgeFilter=r;forgeFilterOpen=false;showForge();}},
    forgepick:d=>forgePick(Number(d.id)),
    forgeconfirm:()=>forgeConfirm(),
    forgecommit:()=>forgeCommit(),
    forgeretry:()=>forgeCommit(true),
    petconfirm:d=>{closeModal();if(d.o==='buy'&&Object.prototype.hasOwnProperty.call(MB.PETS,d.k))petAction({action:'buy',pet:d.k});else if(d.o==='pack'&&MB.PET_PACKS[+d.i])petAction({action:'pack',pack:+d.i});},
    petupgrade:d=>{const p=MB.petState(save);if(p.levels[d.k])petAction({action:'upgrade',pet:d.k,level:p.levels[d.k]});},
    petselect:d=>{const p=MB.petState(save);if(p.levels[d.k])petAction({action:'select',pet:p.active===d.k?null:d.k});},
    petad:()=>watchPetAd(), petretry:()=>petAction(null,true),
    event: async () => { if (netOn()) await MB.net.cloud.refresh(); closeModal(); showEvent(); },
    tutorialagain: () => { if (skipVkPlayTutorial()) return; closeModal(); showHub(); if (window.MBTutorial) MBTutorial.restart(); },
    evscrollL: () => evScroll(-1), evscrollR: () => evScroll(1), evnow: () => evCenter(true),
    evrules: () => showEvRules(),
    evsquad: () => { if (!evOn()) return; MB.eventState(save, Date.now()).squad = evSquad(); renderEvSquad(); },
    evpick: d => { if(expBusy(d.k)){toast('Герой в экспедиции');return;}
      const e = MB.eventState(save, Date.now()), sq = evSquad(), i = sq.indexOf(d.k);
      if (i >= 0) sq.splice(i, 1); else if (sq.length < MB.EVENT.maxHeroes) sq.push(d.k); else { toast(T('В отряде уже 6 героев', 'The squad already has 6 heroes')); return; }
      e.squad = sq; persist(); renderEvSquad();
    },
    evbest: () => { MB.eventState(save, Date.now()).squad = evBest(); persist(); renderEvSquad(); },
    evclear: () => { MB.eventState(save, Date.now()).squad = []; persist(); renderEvSquad(); },
    evbuy: async () => {
      if (!evOn()||evSyncBusy) return;
      const at = MB.eventAttempts(save, Date.now());
      if (!at.canBuy) { toast(T('На сегодня докупки закончились', 'No more purchases today')); return; }
      if(sessionPilot()){
        if(save.gems<MB.EVENT.extraCost){toast(T('Не хватает изумрудов','Not enough gems'));return;}
        evSyncBusy=true;
        const r=await iceCommit(s=>MB.eventBuyAttempt(s,Date.now()));evSyncBusy=false;
        if(!r.ok||!r.value)return;
      }else{
        if (!MB.eventBuyAttempt(save, Date.now())) { toast(T('Не хватает изумрудов', 'Not enough gems')); return; }
        persist(); await evCommit();
      }
      SFX.play('gem_gain', 0.6); showEvent();
    },
    evstart: async () => {
      if (evSyncBusy) return;
      if(sessionPilot()){
        evSyncBusy=true;
        try{
          if(!netOn()||!await MB.net.cloud.refresh()){if(!sessionBlocked())toast(T('Нет связи с сервером','Server unavailable'));return;}
          const sq=evSquad(),startedAt=Date.now();
          if(!evOn()||!sq.length)return;
          if(!MB.eventAttempts(save,startedAt).total){toast(T('Попыток нет — приходите завтра или докупите','No attempts left'));return;}
          const id=crypto.randomUUID();
          const saved=await iceCommit(s=>MB.iceRun.begin(s,id,sq,startedAt));
          if(!saved.ok||!saved.value)return;
          const j=saved.value,run=MB.eventNewRun(sq,{iceId:j.id});
          run.telemetry={attemptId:j.id,startedAt:j.startedAt,kind:j.kind};
          MB.net.eventTelemetry(save,{...run.telemetry,phase:'start',waves:0});
          closeModal();
          if(sq.includes(MB.EVENT.rewardHero))await ART.ensureSprites(heroSprites(MB.EVENT.rewardHero));
          if(sessionBlocked())return;
          void Promise.resolve(startBattle({type:'ev',ch:5,run})).catch(()=>{if(!sessionBlocked())activeSession.requireResync();});
        }catch(e){if(!sessionBlocked())activeSession.requireResync();}
        finally{evSyncBusy=false;}
        return;
      }
      if (!netOn() || !await MB.net.cloud.refresh()) { toast(T('Нет связи с сервером', 'Server unavailable')); return; }
      const sq = evSquad();
      if (!evOn() || !sq.length) return;
      const startedAt = Date.now(), kind = MB.eventAttempts(save, startedAt).free ? "free" : "paid";
      if (!MB.eventSpendAttempt(save, startedAt)) { toast(T('Попыток нет — приходите завтра или докупите', 'No attempts left — come back tomorrow or buy one')); return; }
      MB.eventState(save, Date.now()).squad = sq;
      evSyncBusy = true;
      const ok = await evCommit(); evSyncBusy = false;
      persist();
      if (!ok) { toast(T('Попытка не подтверждена сервером', 'Attempt not confirmed')); return; }
      closeModal();
      const run = MB.eventNewRun(sq);
      if (startedAt >= MB.EVENT.start && startedAt < MB.EVENT.end && globalThis.crypto && crypto.randomUUID) {
        run.telemetry = {attemptId:crypto.randomUUID(), startedAt, kind};
        MB.net.eventTelemetry(save, Object.assign({},run.telemetry,{phase:'start',waves:0}));
      }
      if (sq.includes(MB.EVENT.rewardHero)) ART.ensureSprites(heroSprites(MB.EVENT.rewardHero)).then(() => startBattle({ type: 'ev', ch: 5, run }));
      else startBattle({ type: 'ev', ch: 5, run });
    },
    evheroes: () => { closeModal(); showHeroes.back = 'event'; showHeroes(); },
    togglemusic: () => {
      save.musicMuted = !save.musicMuted;
      if (!save.musicMuted && !(save.musicVol > 0)) save.musicVol = 0.3;
      MUSIC.setVolume(save.musicVol != null ? save.musicVol : 0.3);
      MUSIC.setMuted(!!save.musicMuted);
      persist();
      if (modal && modal.classList.contains('on')) showSettings();
      else refreshTop();
      toast(save.musicMuted ? t('toast_music_off') : t('toast_music_on'));
    },
    togglesfx: () => {
      save.sfxMuted = !save.sfxMuted;
      if (!save.sfxMuted && !(save.sfxVol > 0)) save.sfxVol = 0.2;
      SFX.setVolume(save.sfxVol != null ? save.sfxVol : 0.2);
      SFX.setMuted(!!save.sfxMuted);
      persist();
      if (modal && modal.classList.contains('on')) showSettings();
      toast(save.sfxMuted ? t('toast_sfx_off') : t('toast_sfx_on'));
      if (!save.sfxMuted) SFX.play('ui_click', 0.55);
    },
    setlang: (d) => {
      const next = (d && d.l === 'en') ? 'en' : 'ru';
      save.lang = next;
      I18N.setLang(next);
      persist();
      toast(next === 'en' ? t('toast_lang_en') : t('toast_lang_ru'));
      refreshAfterLang();
    },
    settings: () => showSettings(),
    cloudsync: () => {
      toast(T('Сохраняем…', 'Saving…'));
      MB.net.cloud.pushNow(false).then(ok => { toast(ok ? T('Прогресс сохранён в облаке', 'Progress saved to the cloud') : T('Не удалось сохранить в облаке', 'Could not save to the cloud')); if (document.querySelector('.settings-panel')) showSettings(); });
    },
    cloudcode: () => {
      const code = MB.net.cloud.recoveryCode(save);
      if (!code) { toast(T('Облако ещё не готово, попробуйте через минуту', 'Cloud is not ready yet, try again in a minute')); return; }
      MB.net.cloud.pushNow(false);                         // код должен указывать на свежую копию
      openModal('<div class="panel win" style="position:relative;width:520px"><button class="x" data-act="close">✕</button><h2 class="out">' + T('Код восстановления', 'Recovery code') + '</h2>' +
        '<div class="paper" style="font-weight:700"><p style="margin-bottom:8px">' + T('Сохраните этот код. С ним прогресс, рейтинг и клан можно вернуть на любом устройстве, даже если данные браузера очищены.', 'Keep this code. With it you can bring back your progress, rating and clan on any device, even if browser data is cleared.') + '</p>' +
        '<textarea id="cloudcodetxt" readonly rows="3" style="width:100%;font-size:14px;word-break:break-all">' + esc(code) + '</textarea>' +
        '<p style="margin-top:8px;color:#a33">' + T('Никому не показывайте код: он даёт доступ к вашему прогрессу.', 'Do not share this code: it gives access to your progress.') + '</p></div>' +
        '<div class="foot"><button class="btn gold" data-act="cloudcopy">' + T('Скопировать', 'Copy') + '</button><button class="btn" data-act="close">' + T('Закрыть', 'Close') + '</button></div></div>');
    },
    cloudcopy: () => {
      const el = document.getElementById('cloudcodetxt'); if (!el) return;
      const done = () => toast(T('Код скопирован', 'Code copied'));
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(el.value).then(done, () => { el.select(); document.execCommand('copy'); done(); }); return; } } catch (e) { /* */ }
      el.select(); try { document.execCommand('copy'); done(); } catch (e) { toast(T('Выделите код и скопируйте вручную', 'Select the code and copy it manually')); }
    },
    cloudrestore: () => {
      if(sessionPilot()){toast("Для смены аккаунта используйте вход на площадке.");return;}
      openModal('<div class="panel win" style="position:relative;width:520px"><button class="x" data-act="close">✕</button><h2 class="out">' + T('Восстановить по коду', 'Restore by code') + '</h2>' +
        '<div class="paper" style="font-weight:700"><p style="margin-bottom:8px">' + T('Вставьте код восстановления с другого устройства.', 'Paste the recovery code from another device.') + '</p>' +
        '<textarea id="cloudcodein" rows="3" placeholder="HOA1-…" style="width:100%;font-size:14px;word-break:break-all"></textarea></div>' +
        '<div class="foot"><button class="btn gold" data-act="cloudrestorego">' + T('Найти сохранение', 'Find save') + '</button><button class="btn" data-act="close">' + T('Отмена', 'Cancel') + '</button></div></div>');
    },
    cloudrestorego: () => {
      const el = document.getElementById('cloudcodein'); if (!el) return;
      toast(T('Ищем сохранение…', 'Looking for the save…'));
      MB.net.cloud.fetchByCode(el.value).then(r => {
        if (!r.remote.found) { toast(T('Сохранение не найдено', 'Save not found')); return; }
        ACT._pendingRestore = r;
        const mine = MB.net.cloud.progressScore(save), theirs = r.remote.score;
        openModal('<div class="panel win" style="position:relative;width:520px"><button class="x" data-act="close">✕</button><h2 class="out">' + T('Заменить прогресс?', 'Replace progress?') + '</h2>' +
          '<div class="paper" style="font-weight:700;text-align:center"><p>' + T('Найдено сохранение: счёт прогресса ', 'Save found: progress score ') + '<b>' + theirs + '</b>' + (r.remote.updatedAt ? ' (' + new Date(r.remote.updatedAt).toLocaleString() + ')' : '') + '.</p>' +
          '<p>' + T('Текущий прогресс на этом устройстве: ', 'Current progress on this device: ') + '<b>' + mine + '</b>.</p>' +
          '<p style="margin-top:8px">' + T('Текущее сохранение будет заменено (копия останется на устройстве).', 'The current save will be replaced (a backup copy stays on the device).') + '</p></div>' +
          '<div class="foot"><button class="btn red" data-act="cloudrestoreapply">' + T('Восстановить', 'Restore') + '</button><button class="btn" data-act="close">' + T('Отмена', 'Cancel') + '</button></div></div>');
      }).catch(e => toast(e && e.code === 'bad_code' ? T('Неверный код', 'Invalid code') : (e && e.status === 403 ? T('Код не подходит', 'Code does not match') : errText(e))));
    },
    cloudrestoreapply: () => {
      const r = ACT._pendingRestore; if (!r || !r.remote || !r.remote.found) return;
      if (applyRemoteSave(r.remote.data, 'code', { identity: { id: r.id, key: r.key } })) {
        ACT._pendingRestore = null; persist(); closeModal(); showHub(); pushRating(true); healClan();
        toast(T('Прогресс восстановлен', 'Progress restored'));
      } else toast(T('Сохранение повреждено', 'The save is corrupted'));
    },
    hub: () => { if (rateRefreshTimer) { clearInterval(rateRefreshTimer); rateRefreshTimer = 0; } showHub(); }, campaign: () => showCampaign(), heroes: () => { showHeroes.back = 'hub'; showHeroes(); },
    lair: () => {
      if (!save.bosses[1]) {
        toast(T('Логово боссов откроется после прохождения 1-й главы (победа над боссом).', 'Boss Lair unlocks after clearing chapter 1 (defeat the boss).'));
        return;
      }
      showLair();
    },
    daily: showDaily, close: ()=>{if(BV?.ctx.type==="abyss"&&!BV.abyssFinished&&AB.pendingBlessing(AB.state(save))&&AB.season()===BV.ctx.season)abyssOffer();else closeModal();},
    profile: () => {showProfile();syncFrames();},
    chooseframe: chooseFrame,
    frameok: () => {closeModal();syncFrames({seen:true});},
    setavatar: d => { if (save.unlocked.indexOf(d.k) < 0) return; save.avatar = d.k; persist(); refreshHubAvatar(); showProfile(); },
    setname: () => {
      const inp = $('#nick');
      const raw = inp ? inp.value : '';
      const clean = (MB.net && MB.net.sanitizeName) ? MB.net.sanitizeName(raw) : String(raw || '').trim().slice(0, 16);
      if (clean.length < 2 || clean.length > 16) { toast('Имя должно быть от 2 до 16 символов'); return; }
      if (/^(bot|npc|test|admin|null|undefined|guest|гость)$/i.test(clean)) { toast('Это имя недоступно'); return; }
      save.name = clean; setTimeout(() => pushRating(true), 300);
      if (MB.net && MB.net.getPlayerProfile) MB.net.getPlayerProfile(save);
      persist(); closeModal(); showHub(); toast('Добро пожаловать, ' + clean + '!');
    },
    chapter: d => { if (!chOpen(+d.ch)) return; showCampaign(+d.ch); },
    stage: d => {
      const p = save.progress[campCh] || 0;
      if (+d.st > p + 1) { toast('Сначала пройдите предыдущий уровень'); return; }
      try { openPrep({ type: 'stage', ch: campCh, st: +d.st }); }
      catch (e) { console.error('[stage] preparation failed', e); toast(T('Не удалось открыть бой. Попробуйте ещё раз или обновите игру.', 'Could not open battle. Try again or refresh the game.')); }
    },
    boss: () => { const p = save.progress[campCh] || 0; if (!save.bosses[campCh] && p < 10) { toast('Босс откроется после 10-го уровня'); return; } openPrep({ type: 'boss', ch: campCh }); },
    campteam: () => { showTeam.back = 'campaign'; showTeam(); },
    campheroes: () => { showHeroes.back = 'campaign'; showHeroes(); },
    lairfight: d => openPrep({ type: 'lair', ch: +d.ch, diff: +d.d }),
    pick: d => { if(expBusy(d.k)){toast('Герой в экспедиции');return;} const i = save.team.indexOf(d.k); if (i >= 0) { if (save.team.length > 1) save.team.splice(i, 1); } else if (save.team.length < 3) save.team.push(d.k); else toast('В отряде уже 3 героя — сначала уберите одного'); openPrep(prep); },
    colpick: d => { if(expBusy(d.k)){toast('Герой в экспедиции');return;} if (!prep || prep.type !== 'col' || save.unlocked.indexOf(d.k) < 0) return; prep.hero = d.k; openPrep(prep); },
    fight: () => { if (!prep || trainingStarting) return; if(pcEnabled()&&PC.state(save).pendingReveal){pcResumeReveal();return;} if (isTrainingStage(prep)) { launchTraining(prep); return; } if (prep.type === 'clan') { if (netOn()) {secureBossStart(prep);return;} if (!MB.spendClanKey(save)) { toast('Нет ключей кланового босса — 2 новых дадут завтра, ещё можно купить в клановом магазине'); return; } prep.bossHp0 = save.clan.bossHp; persist(); startBattle(prep); return; } if (!MB.spendEnergy(save, Date.now())) { showEnergy(true); return; } persist(); startBattle(prep); },
    energy: () => showEnergy(false), drink: d => { if (save.potions[d.p] > 0) { save.potions[d.p]--; save.energy.val += MB.POTIONS[d.p].amt; SFX.play('potion_drink', 0.76); persist(); toast('+' + MB.POTIONS[d.p].amt + T(' энергии', ' energy')); refreshTop(); showEnergy(showEnergy.need); } },
    shop: () => { showShop.back = 'hub'; showShop(); },
    shoptab: d => { if (d.from === 'clankeys') showShop.back = 'clans'; showShop(d.t); if(d.focus==='key')ui.querySelector('.clan-grid .boss-key-product')?.scrollIntoView({block:'nearest'}); }, coliseum: () => { if (!MB.coliseumOpen(save)) { toast('Колизей откроется после победы над боссом главы ' + MB.COLISEUM.needBoss + ' и ' + MB.COLISEUM.needLvl + '-го уровня любого героя'); return; } showColiseum(); },
    colfight: d => {
      const f = +d.f;
      if (f <= (save.col && save.col.best || 0)) { toast(T('Эта арена уже пройдена', 'This arena is already cleared')); return; }
      if (f > (save.col && save.col.best || 0) + 1) { toast(T('Сначала пройдите предыдущую арену', 'Clear the previous arena first')); return; }
      openPrep({ type: 'col', ch: 5, f: f });
    }, rating: () => showRating(), ratetab: d => showRating(d.t),
    viewprofile: d => {
      const id = d.id;
      if (!id) return;
      const cfg = window.MB_NET_CONFIG || {};
      const api = (cfg.apiUrl || '').replace(/\/$/, '');
      const showProf = (p) => {
        if (!p) { toast('Профиль не найден'); return; }
        const heroes = (p.unlocked || []).map(k => {
          const heroLvl = (p.heroLevels && p.heroLevels[k]) || 1;
          return '<div style="display:inline-block;margin:6px;text-align:center;vertical-align:top">' + pt(k, '', '<b>' + heroLvl + '</b>', 56, id === save.playerId ? MB.ownedActiveSkin(save,k) : MB.publicHeroSkin(p,k)) + '<br><span style="font-size:12px">' + heroLoc(k, 'name') + '</span></div>';
        }).join('');
        openModal('<div class="panel win" style="width:420px;position:relative"><button class="x" data-act="close">✕</button><h2 class="out">' + esc(p.name || 'Игрок') + '</h2><div class="paper" style="text-align:center">' +
          '<div style="margin-bottom:8px">' + abyssPortrait(MB.publicAvatarHero(p),frameOf(p),'<b>'+(p.level||1)+'</b>',frameOf(p)?92:64,MB.publicAvatarSkin(p)) + '</div>'+(frameOf(p)?'<p class="abyss-profile-title">'+abyssTitleIcon(frameOf(p))+frameLabel(frameOf(p))+'</p>':'') +
          '<p style="margin:6px 0;font-size:15px"><b>Уровень:</b> ' + (p.level || 1) + '</p>' +
          '<p style="margin:6px 0;font-size:15px">⭐ ' + (p.power || 0) + '</p>' +
          '<p style="font-weight:700;margin:10px 0 6px">Герои (' + (p.unlocked || []).length + ')</p>' +
          '<div style="line-height:1.2">' + (heroes || '<span class="note">Нет данных</span>') + '</div></div></div>');
      };
      if (id === save.playerId) {
        showProf({ name: save.name, activeFrame:currentFrames().active, level: MB.accountLevel(save), power: MB.accountPower(save), ...MB.avatarAppearance(save), unlocked: save.unlocked, heroLevels: Object.fromEntries(MB.HERO_ORDER.filter(k => (save.unlocked || []).includes(k)).map(k => {
        const lvl = (save.heroes[k] && save.heroes[k].lvl) || 1;
        return [k, Math.max(1, Math.min(999, Math.floor(lvl)))];
      })) });
        return;
      }
      if (api) {
        MB.net.fetch('/players/profile?id=' + encodeURIComponent(id)).then(r => r.json()).then(data => {
          showProf(data && data.profile);
        }).catch(() => toast('Ошибка загрузки профиля'));
      }
    },
    elixir: d => elixirConfirm(d.from),
    elixirbuy: () => { if (!MB.buyEnergyElixir(save, Date.now())) { closeModal(); return; } SFX.play('energy_elixir', 0.8); persist(); refreshTop(); toast('Максимум энергии: ' + MB.energyMax(save)); if (elixirConfirm.from === 'modal') showEnergy(showEnergy.need); else showShop(); },
    elixircancel: () => { if (elixirConfirm.from === 'modal') showEnergy(showEnergy.need); else closeModal(); },
    confirmbuy: () => { const d = buyReal.d; SFX.play('purchase', 0.76); if (d.hero) { if (save.unlocked.indexOf(d.hero) < 0) { save.unlocked.push(d.hero); setTimeout(() => SFX.play('hero_unlock', 0.84), 220); } toast(heroLoc(d.hero, 'full') + ' в вашем отряде!'); } else { save.gems += MB.SHOP.gems[+d.g].gems; setTimeout(() => SFX.play('gem_gain', 0.74), 180); toast('+' + MB.SHOP.gems[+d.g].gems + ' Изумрудов'); } persist(); closeModal(); showShop(); },
    bioshop: d => showBio(d.k),
    clans: () => {
      if (!save.bosses[4]) {
        toast(T('Кланы откроются после прохождения 4-й главы (победа над боссом).', 'Clans unlock after clearing chapter 4 (defeat the boss).'));
        return;
      }
      if (save.clan) showClanHall(); else showClans();
    },
    clantab: d => showClanHall(d.t),
    clansort: d => { memberSort = d.s; showClanHall(); },
    clanjoinreal: d => {
      if (save.clan) { toast('Вы уже в клане'); return; }
      const clanId = d.id, clanName = d.name || 'Клан';
      if (!netOn()) { toast('Сервер недоступен'); return; }
      if (ACT._joining) return; ACT._joining = true;
      const prof = MB.net.getPlayerProfile(save);
      const player = { id: prof.id, name: prof.name || save.name || 'Игрок', power: MB.accountPower(save) };
      // Раньше клан создавался только локально, а сервер о вступлении не знал: игрок не попадал в состав клана,
      // а при открытии зала клана «терял» его. Теперь первым идёт запрос на сервер, и клан берётся из его ответа.
      MB.net.api('POST', '/clans/' + enc(clanId) + '/join', { player: player }).then(r => {
        const sc = r.clan;
        save.clan = MB.mkClan(save, sc.name || clanName, false, sc.lvl || 1, sc.emblem || null, sc.desc || '', sc.icon || 'axes_red', sc.recruit || 'free');
        save.clan.id = clanId;
        MB.net.applySnapshot(save, sc, persist);
        save.clan.synced = true; save.clan.own = false; save.clan.myRole = save.clan.myRole || 'member'; save.clanApps = {};
        skipExistingClanRewards(save.clan);
        persist(); showClanHall(); toast('Вы вступили в клан «' + (sc.name || clanName) + '»');
      }).catch(e => {
        if (e && e.code === 'apply_required') {
          MB.net.api('POST', '/clans/' + enc(clanId) + '/apply', { player: player }).then(() => {
            save.clanApps = save.clanApps || {}; save.clanApps[clanId] = true; persist();
            toast('Заявка в клан «' + clanName + '» отправлена'); showClans();
          }).catch(e2 => toast(errText(e2)));
        } else toast(errText(e));
      }).then(() => { ACT._joining = false; });
    },
    clanjoin: d => {
      if (MB.net && MB.net.isRemote && MB.net.isRemote() && MB.net.canJoinCompetitive && !MB.net.canJoinCompetitive(save)) {
        toast('Для вступления в клан на площадке нужен вход через аккаунт');
        return;
      }
      const idx = +d.i, c = MB.CLAN_NPC[idx]; if (!c || save.clan) return;
      const rec = c.recruit || 'free';
      if (rec === 'closed') { toast('Клан «' + c.name + '» отклоняет заявки на вступление'); return; }
      if (rec === 'apply') {
        save.clanApps = save.clanApps || {};
        save.clanApps[idx] = true;
        persist(); showClans();
        toast('Заявка в клан «' + c.name + '» отправлена');
        return;
      }
      const npcIcons2 = (MB.CLAN_ICONS && MB.CLAN_ICONS.length) ? MB.CLAN_ICONS : [{ id: 'axes_red' }];
      save.clan = MB.mkClan(save, c.name, false, c.lvl, c.emblem, '', c.icon || npcIcons2[idx % npcIcons2.length].id, rec);
      skipExistingClanRewards(save.clan);
      persist(); showClanHall(); toast('Вы вступили в клан «' + c.name + '»');
    },
    clancreate: () => showEmblemEditor('create'),
    clantop: () => {
      const cfg = window.MB_NET_CONFIG || {};
      const api = (cfg.apiUrl || '').replace(/\/$/, '');
      if (!api) { toast('Сервер недоступен'); return; }
      MB.net.fetch('/clans/top').then(r => r.json()).then(data => {
        const list = (data && data.list) || [];
        if (!list.length) { toast('Пока нет кланов'); return; }
        const rows = list.map((c, i) => {
          const emblem = c.emblem ? ART.clanEmblem(c.emblem, 28) : '<span style="width:28px;height:28px;display:inline-block"></span>';
          return '<div class="rrow"><span class="rn">' + (i + 1) + '</span>' + emblem + '<b style="min-width:100px">' + esc(c.name || 'Клан') + '</b><span>Ур. ' + (c.lvl || 1) + '</span><span>Сила: ' + (c.power || 0) + '</span><span>' + (c.members || 0) + ' уч.</span></div>';
        }).join('');
        openModal('<div class="panel win clan-top-dialog"><button class="x" data-act="close">✕</button><h2 class="out">Топ кланов</h2><div class="paper ratelist">' + rows + '</div></div>');
      }).catch(() => toast('Ошибка загрузки'));
    },
    claneditdesc: () => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') { toast('Менять описание клана может только Лидер'); return; }
      const curDesc = String(c.desc || '').slice(0, 200);
      openModal('<div class="panel win" style="position:relative;width:620px"><button class="x" data-act="close">✕</button>' +
        '<h2 class="out">Описание клана</h2>' +
        '<div class="paper">' +
          '<div><b>Описание клана</b> <span class="note" id="clandesc-cnt">(' + curDesc.length + '/200, любые символы)</span>' +
          '<textarea id="clandesc" class="claninput clan-desc-inp" maxlength="200" rows="3" placeholder="Расскажите о вашем клане...">' + curDesc.replace(/</g, '&lt;') + '</textarea></div>' +
        '</div>' +
        '<div class="foot">' +
          '<button type="button" class="btn green" data-act="clansavedesc">Сохранить</button>' +
          '<button type="button" class="btn" data-act="close">Отмена</button>' +
        '</div></div>');
      const descInp = $('#clandesc');
      if (descInp) {
        descInp.focus();
        descInp.addEventListener('input', () => {
          const sliced = descInp.value.slice(0, 200);
          if (descInp.value !== sliced) descInp.value = sliced;
          const cnt = $('#clandesc-cnt');
          if (cnt) cnt.textContent = '(' + descInp.value.length + '/200, любые символы)';
        });
      }
    },
    clansavedesc: () => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') { toast('Менять описание клана может только Лидер'); return; }
      const descEl = $('#clandesc');
      c.desc = MB.sanitizeClanDesc(descEl ? descEl.value : '');
      persist(); closeModal(); showClanHall();
      toast('Описание клана обновлено');
    },
    emblemEdit: () => { toast('Герб выбирается только при создании клана и больше не меняется'); },
    embopt: d => {
      if (!embDraft) return;
      const savedName = ($('#clanname') && $('#clanname').value) || '';
      const savedDesc = ($('#clandesc') && $('#clandesc').value) || '';
      embDraft[d.k] = d.v;
      renderEmblemModal();
      const nEl = $('#clanname'); if (nEl && savedName) nEl.value = savedName.replace(/[^A-Za-zА-Яа-яЁё +\-]/g, '').replace(/\s{2,}/g, ' ').slice(0, 20);
      const dEl = $('#clandesc'); if (dEl && savedDesc) { dEl.value = savedDesc.slice(0, 200); const cEl = $('#clandesc-cnt'); if (cEl) cEl.textContent = '(' + dEl.value.length + '/200, любые символы)'; }
    },
    embsave: () => { toast('Герб клана нельзя изменить после создания'); },
    clancreateok: () => {
      console.log('clancreateok called, gems:', save.gems, 'clan:', !!save.clan, 'cost:', MB.CLAN.createCost);
      if (MB.net && MB.net.isRemote && MB.net.isRemote() && MB.net.canJoinCompetitive && !MB.net.canJoinCompetitive(save)) {
        toast('Для создания клана на площадке нужен вход через аккаунт');
        return;
      }
      const el = $('#clanname'), descEl = $('#clandesc');
      console.log('name input:', el ? el.value : 'no element');
      const chk = MB.validateClanName(el ? el.value : '');
      if (!chk.ok) { toast(chk.reason); return; }
      const desc = MB.sanitizeClanDesc(descEl ? descEl.value : '');
      if (save.gems < MB.CLAN.createCost) { toast('Недостаточно изумрудов'); return; }
      if (save.clan) { toast('Вы уже состоите в клане'); return; }
      const iconId = (embDraft && embDraft.icon) || 'axes_red';
      const prof0 = MB.net.getPlayerProfile ? MB.net.getPlayerProfile(save) : { id: save.playerId, name: save.name };
      const player = { id: prof0.id, name: prof0.name || save.name || 'Игрок', power: MB.accountPower(save) };
      const cost = MB.CLAN.createCost, clanName = chk.value;
      const newId = 'clan_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
      const mkLocal = synced => {
        save.clan = MB.mkClan(save, clanName, true, 1, embDraft, desc, iconId);
        save.clan.id = newId; save.clan.synced = !!synced;
        save.clan.members = [{ id: player.id, name: player.name, power: player.power, role: 'leader', contrib: 0, bossDmg: 0 }];
        skipExistingClanRewards(save.clan);
      };
      if (!netOn()) { save.gems -= cost; mkLocal(false); persist(); closeModal(); showClanHall(); toast('Клан «' + clanName + '» создан!'); return; }
      if (ACT._creating) return; ACT._creating = true;
      // Раньше клан создавался локально, а на сервер уходили rename + join «вслепую» (без проверки ответа): при любом сбое клан
      // видел только создатель. Теперь клан создаётся на сервере первым, и изумруды списываются только при успехе.
      MB.net.api('POST', '/clans/' + enc(newId) + '/create', { name: clanName, emblem: embDraft, desc: desc, icon: iconId, recruit: 'free', player: player }).then(r => {
        save.gems -= cost; mkLocal(true); MB.net.applySnapshot(save, r.clan, persist); save.clan.synced = true; save.clanApps = {};
        persist(); closeModal(); showClanHall(); toast('Клан «' + clanName + '» создан!');
      }).catch(e => {
        if(sessionPilot()){toast(errText(e));return;}
        if (e && (e.code === 'name_taken' || e.code === 'bad_name' || e.code === 'bad_key' || e.code === 'auth_required')) { toast(errText(e)); return; }
        // сервер недоступен: создаём локально, а healClan() каждую минуту досинхронизирует клан с сервером
        save.gems -= cost; mkLocal(false); persist(); closeModal(); showClanHall();
        toast(T('Клан создан. Сервер недоступен — другие игроки увидят его после синхронизации', 'Clan created. Server unavailable — others will see it after sync'));
      }).then(() => { ACT._creating = false; });
    },
    bossrecover: () => secureBossRecover(),
    clanboss: () => { 
      if (!save.clan) return; 
      if (save.clanLeaveCooldown && Date.now() < save.clanLeaveCooldown) {
        const left = Math.ceil((save.clanLeaveCooldown - Date.now()) / 86400000);
        toast('Кулдаун на босса: ' + left + ' дн.');
        return;
      }
      if (save.clan.bossDefeatedThisWeek && !bossJournal()) { toast('Босс уже повержен на этой неделе'); return; }
      if (!MB.clanKeys(save) && !bossJournal()) { ACT.clanbuykeys(); return; } 
      openPrep({ type: 'clan', ch: MB.topChapter(save) }); 
    },
    clanbuykeys: () => {
      const keyItem = (MB.CLAN_SHOP || []).find(x => x.kind === 'key');
      const price = keyItem ? keyItem.gems : 50;
      const curKeys = MB.clanKeys(save);
      openModal('<div class="panel win" style="position:relative;width:580px"><button class="x" data-act="close">✕</button><h2 class="out">Нет ключей босса</h2>' +
        '<div class="paper" style="text-align:center;font-weight:700;font-size:18px;line-height:1.45">' +
          '<p>У вас закончились ключи для боя с клановым боссом (осталось: <b>' + curKeys + '</b>).</p>' +
          '<p style="margin-top:8px">Вы можете перейти в <b>Лавку клана</b> и докупить ключ за ' + ic('gem').replace('<svg ', '<svg style="width:20px;height:20px;vertical-align:-4px;display:inline-block" ').replace('width="64" height="64"', 'width="20" height="20"') + '<b>' + price + '</b> или дождаться бесплатного пополнения завтра (+2 ключа).</p>' +
        '</div>' +
        '<div class="foot">' +
          '<button class="btn gold" data-act="shoptab" data-t="clan" data-from="clankeys">Перейти в Лавку клана</button>' +
          '<button class="btn" data-act="close">Закрыть</button>' +
        '</div></div>');
    },
    clandonate: d => {
      const n = +d.n, cost = MB.CLAN.donateOre * n; if (!save.clan || save.ore < cost) return;
      if(sessionPilot()){
        if(ACT._sessionDonate)return;ACT._sessionDonate=true;
        MB.net.submitClanDonate(save,n,persist).then(r=>{if(r&&!sessionBlocked()){MB.clanTaskProgress(save,'donate',cost);persist();showClanHall();toast('Пожертвование подтверждено сервером');}else if(!sessionBlocked())toast('Не удалось подтвердить пожертвование');}).finally(()=>{ACT._sessionDonate=false;});return;
      }
      save.ore -= cost;
      const ups = MB.clanAddExp(save, MB.CLAN.donateExp * n);
      MB.clanAddActivity(save, 10 * n, 10 * n);
      MB.clanTaskProgress(save, 'donate', cost);
      persist(); showClanHall();
      toast('Клан получил +' + (MB.CLAN.donateExp * n) + ' опыта и +' + (10 * n) + ' активности' + (ups ? ' — уровень ' + save.clan.lvl + '!' : ''));
      if (netOn() && save.clan.id) MB.net.api('POST', '/clans/' + enc(save.clan.id) + '/donate', { player: { id: save.playerId, name: save.name }, count: n, txId: 'don_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }).catch(() => {});
    },
    clanbuildup: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') { toast('Улучшать постройки клана может только Лидер'); return; }
      if (MB.net && MB.net.submitClanBuildUpgrade) {
        MB.net.submitClanBuildUpgrade(save, d.k, persist).then(ok => {
          if (ok) { showClanHall('builds'); toast('Постройка клана улучшена!'); }
          else toast('Недостаточно очков или ошибка сервера');
        });
        return;
      }
      if (!MB.clanUpgradeBuild(save, d.k)) { toast('Недостаточно очков прокачки или достигнут максимум (20 ур.)'); return; }
      persist(); showClanHall('builds'); toast('Постройка клана улучшена!');
    },
    claimbossreward: () => {
      const clan = save.clan; if (!clan) return;
      MB.clanBossWeekTick(save, now());
      const st = clanRewardState(clan);
      const mvp = save.clanMvpPending;
      const mvpOk = !!(mvp && mvp.week && !(save.clanMvpClaimed && save.clanMvpClaimed[mvp.week]));
      if (!st && !mvpOk) { toast('Награда уже получена'); return; }

      // Золотой сундук лучшему по урону за неделю (раз в неделю)
      let mvpNote = '';
      if (mvpOk) {
        if (!save.clanMvpClaimed || typeof save.clanMvpClaimed !== 'object') save.clanMvpClaimed = {};
        save.clanMvpClaimed[mvp.week] = true;
        const it = grantChest(MB.topChapter(save), 'gold');
        mvpNote = ' Золотой сундук за лучший урон недели: ' + MB.itemName(it, 'viking') + '!';
        save.clanMvpPending = null;
        SFX.play('chest_open_gold', 0.78);
      }

      if (st) {
        const r = st.reward;
        if(netOn()&&/^kill_[a-f0-9-]{36}$/.test(r.id)){if(mvpNote)persist();showClanXpPicker({...r,serverManaged:true});return;}
        if (!save.clanBossPending || save.clanBossPending.id !== r.id) {
          if (save.clanBossDone && save.clanBossDone[r.id]) {
            if (mvpNote) { persist(); toast(mvpNote.trim()); showClanHall(); }
            return;
          }
          save.ccoin = (save.ccoin || 0) + (r.cc || MB.CCOIN.clanKill);
          save.clanBossPending = { id: r.id, xp: r.xp || MB.XP.clanKill, coinsGiven: true, mvpNote: mvpNote };
          persist();
          toast('+' + (r.cc || MB.CCOIN.clanKill) + ' клановых монет.' + mvpNote + ' Выберите героя для опыта.');
        } else if (mvpNote) {
          save.clanBossPending.mvpNote = (save.clanBossPending.mvpNote || '') + mvpNote;
          persist();
        }
        showClanXpPicker(save.clanBossPending);
      } else {
        persist();
        toast(mvpNote.trim() || 'Награда получена');
        showClanHall();
      }
    },
    applyclanxp: async d => {
      if(showClanXpPicker.secureReward){if(bossBusy)return;bossBusy=true;try{if(!await MB.net.cloud.lockBoss(true))throw Error('cloud_sync_required');const r=await bossRequest('/clans/'+enc(save.clan.id)+'/boss-claim',{rewardId:showClanXpPicker.secureReward.id,hero:d.k});acceptBossResponse(r);showClanXpPicker.secureReward=null;closeModal();showClanHall();toast('Награда получена: +500 XP и 400 монет');}catch(e){toast(errText(e));}finally{MB.net.cloud.unlockBoss();bossBusy=false;}return;}
      const p = save.clanBossPending;
      if (!p || !p.id || (save.clanBossDone && save.clanBossDone[p.id])) { closeModal(); return; }
      const k = d.k;
      if (!k || !save.heroes[k] || (save.unlocked || []).indexOf(k) < 0) return;
      if (!save.clanBossDone || typeof save.clanBossDone !== 'object') save.clanBossDone = {};
      save.clanBossDone[p.id] = true;
      const ups = MB.grantXp(save, [k], p.xp || MB.XP.clanKill);
      const mvpExtra = p.mvpNote || '';
      save.clanBossPending = null;
      persist();
      closeModal();
      const upTxt = ups.length ? (' ' + heroLoc(k, 'name') + ' достиг ' + ups[0].to + ' уровня!') : '';
      toast(heroLoc(k, 'name') + ' получил ' + (p.xp || MB.XP.clanKill) + ' XP.' + upTxt + mvpExtra);
      showClanHall();
    },
    clanactclaim: d => {
      const idx = +d.i, c = MB.ensureClan(save), ch = MB.CLAN_CHESTS[idx];
      if (!c || !ch || c.actClaimed[idx] || (c.actPts || 0) < ch.pts) return;
      if(sessionPilot()){
        if(ACT._sessionChest)return;ACT._sessionChest=true;
        MB.net.submitClanChestClaim(save,idx,persist).then(r=>{if(r&&!sessionBlocked()){if(ch.chest)grantChest(MB.topChapter(save),ch.chest);persist();showClanHall('rewards');toast('Награда подтверждена сервером');}else if(!sessionBlocked())toast('Не удалось подтвердить награду');}).finally(()=>{ACT._sessionChest=false;});return;
      }
      c.actClaimed[idx] = true;
      save.sparks += ch.sparks; save.ore += ch.ore; save.ccoin = (save.ccoin || 0) + ch.cc;
      let extra = '';
      if (ch.chest) { const it = grantChest(MB.topChapter(save), ch.chest); extra = ', ' + MB.itemName(it, 'viking'); }
      if (netOn() && c.id) MB.net.api('POST', '/clans/' + enc(c.id) + '/chest', { player: { id: save.playerId, name: save.name }, chestIdx: idx }).catch(() => {});   // фиксируем получение на сервере (защита от повторного клейма с другого устройства)
      persist(); showClanHall('rewards');
      toast('Награда: +' + ch.sparks + ' Искр, +' + ch.ore + ' Руды, +' + ch.cc + ' монет' + extra);
    },
    clanrecruit: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') { toast('Менять режим приёма может только лидер клана'); return; }
      if (!MB.CLAN_RECRUIT[d.m]) return;
      c.recruit = d.m;
      if (d.m === 'closed' && Array.isArray(c.applicants) && c.applicants.length) {
        c.applicants = [];
      }
      persist(); showClanHall();
      toast('Режим приёма: «' + MB.CLAN_RECRUIT[d.m].name + '»');
      if (netOn() && c.id) MB.net.api('POST', '/clans/' + enc(c.id) + '/recruit', { recruit: d.m, playerId: save.playerId }).catch(e => toast(errText(e)));
    },
    clanappok: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader' && myRole !== 'officer') { toast('Недостаточно прав'); return; }
      const maxM = MB.clanMaxMembers(c);
      const curM = (c.members && c.members.some(m => m.id === save.playerId)) ? c.members.length : 1 + (c.members ? c.members.length : 0);   // в серверном составе я уже есть
      if (curM >= maxM) { toast('Достигнут лимит участников клана (' + maxM + ')'); return; }
      const idx = (c.applicants || []).findIndex(a => a.id === d.id);
      if (idx < 0) return;
      const ap = c.applicants.splice(idx, 1)[0];
      c.members.push({ id: ap.id, name: ap.name, power: ap.power, role: 'member', contrib: 0 });
      persist(); showClanHall();
      toast('Игрок ' + ap.name + ' принят в клан');
      if (netOn() && c.id) MB.net.api('POST', '/clans/' + enc(c.id) + '/approve', { appId: ap.id, playerId: save.playerId }).catch(e => toast(errText(e)));
    },
    clanappno: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader' && myRole !== 'officer') { toast('Недостаточно прав'); return; }
      const idx = (c.applicants || []).findIndex(a => a.id === d.id);
      if (idx < 0) return;
      const ap = c.applicants.splice(idx, 1)[0];
      persist(); showClanHall();
      toast('Заявка игрока ' + ap.name + ' отклонена');
      if (netOn() && c.id) MB.net.api('POST', '/clans/' + enc(c.id) + '/reject', { appId: ap.id, playerId: save.playerId }).catch(e => toast(errText(e)));
    },
    clantoggleoff: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') { toast('Назначать и снимать офицеров может только лидер клана'); return; }
      const m = (c.members || []).find(x => x.id === d.id);
      if (!m || m.role === 'leader') return;
      const next = m.role === 'officer' ? 'member' : 'officer';
      const msg = next === 'officer' ? (m.name + ' назначен офицером') : ('С игрока ' + m.name + ' снята роль офицера');
      if (netOn() && c.id) { clanServerAction('/role', { targetId: d.id, role: next }, msg); return; }
      m.role = next; persist(); showClanHall(); toast(msg);
    },
    clanmakeleader: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') { toast('Передавать статус лидера может только лидер клана'); return; }
      const target = (c.members || []).find(m => m.id === d.id);
      if (!target || target.role === 'leader') return;
      if (netOn() && c.id) { clanServerAction('/leader', { targetId: d.id }, 'Статус лидера передан игроку ' + target.name + '. Ваша роль: Офицер'); return; }
      c.members.push({ id: 'me_prev_' + Date.now(), name: 'Вы', power: MB.accountPower(save), role: 'officer', contrib: c.myContrib || 0 });
      target.role = 'leader';
      c.myRole = 'officer';
      c.own = false;
      persist(); showClanHall();
      toast('Статус лидера передан игроку ' + target.name + '. Ваша роль: Офицер');
    },
    clantop20: () => {
      const cfg = window.MB_NET_CONFIG || {};
      const api = (cfg.apiUrl || '').replace(/\/$/, '');
      if (!api) { toast('Сервер недоступен'); return; }
      MB.net.fetch('/clans/top').then(r => r.json()).then(data => {
        const list = (data && data.list) || [];
        if (!list.length) { toast('Пока нет кланов'); return; }
        const rows = list.map((c, i) => {
          const emblem = c.emblem ? ART.clanEmblem(c.emblem, 32) : '<span style="width:32px;height:32px;display:inline-block"></span>';
          return '<div class="rrow" style="gap:10px"><span class="rn">' + (i < 3 ? '<img src="assets/ui/medal_' + ['gold','silver','bronze'][i] + '.png" style="width:44px;height:44px;vertical-align:middle">' : (i + 1)) + '</span>' + emblem + '<b style="min-width:100px">' + esc(c.name || 'Клан') + '</b><span>Ур. ' + (c.lvl || 1) + '</span><span>Сила: ' + (c.power || 0) + '</span><span>' + (c.members || 0) + ' уч.</span></div>';
        }).join('');
        openModal('<div class="panel win" style="position:relative;width:600px"><button class="x" data-act="close">✕</button><h2 class="out">Топ-20 кланов по силе</h2><div class="paper ratelist">' + rows + '</div><div class="foot"><button class="btn green" data-act="close">Закрыть</button></div></div>');
      }).catch(() => toast('Ошибка загрузки'));
    },
    clankick: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      const idx = (c.members || []).findIndex(x => x.id === d.id);
      if (idx < 0) return;
      const target = c.members[idx];
      if (target.role === 'leader') { toast('Нельзя исключить лидера клана'); return; }
      const doKick = () => {
        if (netOn() && c.id) { clanServerAction('/leave', { playerId: target.id }, target.name + ' исключён из клана'); return; }
        c.members.splice(idx, 1);
        persist(); showClanHall();
        toast(target.name + ' исключён из клана');
      };
      if (myRole === 'leader') {
        doKick();
      } else if (myRole === 'officer') {
        if (target.role !== 'member') { toast('Офицер может исключать только обычных участников'); return; }
        doKick();
      } else {
        toast('Недостаточно прав для исключения игроков');
      }
    },
    clanleave: () => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole === 'leader') {
        const candidates = (c.members || []).filter(m => m.id !== 'me' && m.id !== save.playerId);
        if (!candidates.length) {
          openModal('<div class="panel win" style="position:relative;width:560px"><button class="x" data-act="close">✕</button><h2 class="out">Распустить клан?</h2>' +
            '<div class="paper" style="text-align:center;font-weight:700">Вы единственный участник клана «' + esc(c.name) + '».<br>Распустить клан и выйти?</div>' +
            '<div class="foot"><button class="btn red" data-act="clandisband" style="min-width:140px">Распустить</button><button class="btn" data-act="close" style="min-width:140px">Отмена</button></div></div>');
          return;
        }
        const candHtml = candidates.map(m =>
          '<div class="clan-app-row">' +
            '<span><b>' + esc(m.name) + '</b> <small>(' + (MB.CLAN_ROLE_NAME[m.role] || 'Участник') + ', ' + ic('power') + m.power + ')</small></span>' +
            '<button type="button" class="btn small gold" data-act="clanpassleaveask" data-id="' + m.id + '">Передать и выйти</button>' +
          '</div>'
        ).join('');
        openModal('<div class="panel win" style="position:relative;width:600px"><button class="x" data-act="close">✕</button><h2 class="out">Передайте статус лидера</h2>' +
          '<div class="paper" style="font-weight:700"><p style="margin-bottom:8px">Лидер не может покинуть клан, пока не передаст статус лидера другому участнику:</p>' +
          '<div style="display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto">' + candHtml + '</div></div>' +
          '<div class="foot"><button class="btn" data-act="close">Отмена</button></div></div>');
        return;
      }
      openModal('<div class="panel win" style="position:relative;width:560px"><button class="x" data-act="close">✕</button><h2 class="out">Вы точно уверены?</h2><div class="paper" style="text-align:center;font-weight:700">Вы действительно хотите покинуть клан «' + save.clan.name + '»?</div><div class="foot"><button class="btn green" data-act="clanleaveok" style="min-width:140px">Да</button><button class="btn red" data-act="close" style="min-width:140px">Нет</button></div></div>');
    },
    clandisband: () => {
      const clanId = save.clan && save.clan.id;
      const finish = () => { save.clanLeaveCooldown = Date.now() + 7 * 86400000; save.clan = null; persist(); closeModal(); showClans(); toast('Клан распущен. Кулдаун на босса: 7 дней'); };
      if (netOn() && clanId) {
        MB.net.api('POST', '/clans/' + enc(clanId) + '/disband', { playerId: save.playerId }).then(finish).catch(e => { if (e && e.status === 404) finish(); else toast(errText(e)); });
        return;
      }
      finish();
    },
    clanpassleaveask: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') return;
      const target = (c.members || []).find(m => m.id === d.id);
      if (!target) return;
      openModal('<div class="panel win" style="position:relative;width:540px"><button class="x" data-act="close">✕</button><h2 class="out">Вы точно уверены?</h2>' +
        '<div class="paper" style="text-align:center;font-weight:700">Передать права лидера игроку <b>' + esc(target.name) + '</b> и покинуть клан «' + esc(c.name) + '»?</div>' +
        '<div class="foot"><button class="btn green" data-act="clanpassleave" data-id="' + target.id + '" style="min-width:140px">Да</button><button class="btn red" data-act="clanleave" style="min-width:140px">Нет</button></div></div>');
    },
    clanpassleave: d => {
      const c = MB.ensureClan(save); if (!c) return;
      const myRole = c.myRole || (c.own ? 'leader' : 'member');
      if (myRole !== 'leader') return;
      const target = (c.members || []).find(m => m.id === d.id);
      if (!target) return;
      const finish = () => { save.clan = null; persist(); closeModal(); showClans(); toast('Статус лидера передан игроку ' + target.name + '. Вы покинули клан'); };
      if (netOn() && c.id) {
        MB.net.api('POST', '/clans/' + enc(c.id) + '/leader', { actorId: save.playerId, targetId: target.id })
          .then(() => MB.net.api('POST', '/clans/' + enc(c.id) + '/leave', { playerId: save.playerId, actorId: save.playerId }))
          .then(finish).catch(e => toast(errText(e)));
        return;
      }
      target.role = 'leader';
      finish();
    },
    clanleaveok: () => {
      const clanId = save.clan && save.clan.id;
      const myId = save.playerId || (MB.net && MB.net.getPlayerProfile && MB.net.getPlayerProfile(save).id);
      const finish = () => { save.clanLeaveCooldown = Date.now() + 7 * 86400000; save.clan = null; persist(); closeModal(); showClans(); toast('Вы покинули клан. Кулдаун на босса: 7 дней'); };
      if (netOn() && clanId && myId) {
        MB.net.api('POST', '/clans/' + enc(clanId) + '/leave', { playerId: myId, actorId: myId }).then(finish).catch(e => { if (e && e.status === 404) finish(); else toast(errText(e)); });
        return;
      }
      finish();
    },
    buygems: d => buy(+d.i), buyreal: d => buyReal(d), chance: d => showChances(d.c),
    ad: () => { if (!adsOff()) watchAd('sparks'); }, adpot: () => { if (!adsOff()) watchAd('pot'); }, gift: () => claimGift(), vkplogin: () => { closeModal(); if (window.VKP) VKP.login(); }, closeopen: () => { closeModal(); showShop(shopTab); },
    flee: () => {
      if (!BV) return;
      openModal('<div class="panel win" style="width:480px"><h2 class="out">' + t('flee') + '</h2><div class="paper" style="text-align:center;font-weight:700">' +
        T('Вы точно уверены?', 'Are you sure?') + (BV.ctx.type === 'abyss' ? '<p class="note">Забег завершится. Пройденные глубины сохраняются, попытка не возвращается.</p>' : BV.ctx.type === 'ev' ? '<p class="note" style="margin-top:8px">' + T('Забег закончится, очки за пройденные волны сохранятся. Попытка не возвращается.', 'The run ends; points for cleared waves are kept. The attempt is not refunded.') + '</p>' : '') + '</div>' +
        '<div class="foot"><button class="btn red" data-act="fleeok">' + T('Да', 'Yes') + '</button><button class="btn" data-act="close">' + T('Нет', 'No') + '</button></div></div>');
    },
    fleeok: async () => {
      if (!BV) { closeModal(); return; }
      const c = BV.ctx;
      if(c.type==='abyss'){
        const bv=BV;bv.skipping=true;if(bv.waiting)bv.waiting.cancel();
        if(!bv.b.result||AB.recoverable(save)){
          const r=await abyssRequest('finish',{runId:c.runId});
          if(!r)return abyssPause(bv);
          bv.abyssLoot=r.summary||bv.abyssLoot;bv.abyssCleared=bv.abyssLoot?.cleared||0;bv.b.result='lose';
        }
        closeModal(true);abyssFinish(bv);return;
      }
      if (BV.training && !BV.trainingCommitted) {
        const bv = BV, snapshot = JSON.stringify(save);
        try { settleTraining(c); bv.trainingCommitted = true; clearInterval(bv.trainingWatch); }
        catch(e) { save=JSON.parse(snapshot); if(MB.net?.attachContext) MB.net.attachContext(save,persist); toast(T('Сохранение недоступно. Попробуйте ещё раз.','Save unavailable. Try again.')); return; }
        BV = null; if (bv.waiting) bv.waiting.cancel(); clock.speed = 1; closeModal(); leave(c); if (!skipVkPlayTutorial() && window.MBTutorial) window.MBTutorial.retryBattle(); return;
      }
      if (c.type === 'ev') { const bv = BV; bv.skipping = true; closeModal(); await eventDone(bv); return; }       // очки за пройденные волны сохраняются
      if (c.type === 'clan') { const bv = BV; if (bv.clanSubmitting) return; bv.skipping = true; const result = await clanBattleDone(bv, false, true); if (BV !== bv) return; toast(result.notes[0] || T('Бой завершён', 'Battle ended')); }
      BV = null; clock.speed = 1; closeModal(); leave(c);
    },
    auto: () => { if (!BV) return; if (!BV.cleared && isBattleCleared(BV.ctx)) BV.cleared = true; if (!BV.cleared) { toast('Доступно после прохождения уровня'); return; } BV.auto = !BV.auto; save.auto = BV.auto; persist(); renderHudToggles(); if (BV.auto && BV.waiting) BV.waiting.auto(); },
    skipresult: () => {
      if (!BV || BV.ctx.type === 'abyss' || BV.ctx.type === 'ev' || BV.ctx.type === 'clan' || !BV.cleared || !BV.resultReady || BV.skipping) return;
      const bv = BV, b = bv.b;
      bv.skipping = true;
      bv.waiting = null; bv.pick = null; bv.current = null;
      renderActions(null);
      const q = $('#queue'); if (q) q.innerHTML = '';
      let guard = 0;
      while (!b.result && guard++ < 2000) {
        const t = MB.nextTurn(b); if (!t || t.skip) continue;
        if (t.unit.side === 'hero') { const c = MB.autoChoose(b, t.unit); MB.act(b, t.unit, c.si, c.target); }
        else MB.enemyAct(b, t.unit);
      }
      if (!b.result) b.result = 'lose';
      b.units.forEach(u => {
        const d = bv.units[u.id];
        if (d) { d.hp = u.hp; d.shield = Math.max(u.shield||0,u.petShield||0); d.alive = u.alive; d.st = []; if (!u.alive) d.pose = 'defeat'; }
      });
      finishBattle(bv);
    },
    layout: () => { if (!BV) return; BV.edit = !BV.edit; if (BV.edit && BV.auto) { BV.auto = false; save.auto = false; persist(); renderHudToggles(); } renderLayoutBar(); },
    layoutreset: () => { if (!BV) return; delete LAYOUT[BV.layKey]; saveLayout(); placeDefault(); renderLayoutBar(); },
    layoutcopy: () => { const txt = JSON.stringify(LAYOUT, (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
      try { navigator.clipboard.writeText(txt); } catch (e) { /* нет буфера */ }
      openModal('<div class="panel win" style="position:relative;width:640px"><button class="x" data-act="close">✕</button><h2 class="out">Позиции бойцов</h2><p>Текст уже скопирован. Если нет — выделите его и скопируйте вручную, потом пришлите мне, и я сделаю эти позиции стандартными для всех.</p><textarea style="width:100%;height:140px;font:13px monospace" readonly onclick="this.select()">' + txt + '</textarea></div>'); },
    speed: () => { if (!BV) return; clock.speed = nextBattleSpeed(clock.speed); save.speed = clock.speed; persist(); renderHudToggles(); },
    revivetarget:d=>{if(BV&&BV.waiting&&BV.pick==='fallen')BV.waiting.unit(d.id);},
    skill: d => { if (BV && BV.waiting) BV.waiting.skill(+d.i); },
    trainingmove: () => { if (!skipVkPlayTutorial() && BV && BV.training && BV.waiting) BV.waiting.help(); },
    openchest: () => {
      const its = showResult.items || [], box = $('#chestbox'); if (!box) return;
      const isGold = its.some(it => (it.r || 0) >= 3) || (BV && BV.ctx && (BV.ctx.type === 'boss' || BV.ctx.type === 'col'));
      SFX.play(isGold ? 'chest_open_gold' : 'chest_open_wood', 0.82);
      box.innerHTML = its.map(it => '<div style="display:inline-block;text-align:left;margin:4px 8px">' + itemCardHtml(it, save.team[0], false) + '</div>').join('') + '<p class="note" style="margin-top:6px">Вещи лежат в сумке — наденьте их на экране «Герои».</p>';
    },
    nextstage: nextBattlePrep,
    retry: () => { const c = BV.ctx; closeModal(); if (c.type === 'clan') { if (!MB.clanKeys(save)) { toast('Нет ключей — 2 новых дадут завтра'); return showClanHall(); } return openPrep({ type: 'clan', ch: c.ch }); } if (c.type === 'lair') { const l = MB.lairState(save, now()); if ((l.used || 0) >= MB.LAIR_WEEKLY.maxAttempts) { toast('Попытки на этой неделе закончились'); return showLair(); } } leave(c); openPrep({ type: c.type, ch: c.ch, st: c.st, diff: c.diff, f: c.f }); },
    leave: () => { const c = BV ? BV.ctx : prep; closeModal(); leave(c); },
    heroesfrom: () => { const c = BV ? BV.ctx : prep; closeModal(); showHeroes.back = c.type === 'lair' ? 'lair' : c.type === 'col' ? 'coliseum' : c.type === 'clan' ? 'clans' : 'campaign'; campCh = c.ch; showHeroes(); },
    herotab: d => showHeroes(d.k), bio: () => showBio(heroTab),
    team: () => { showTeam.back = 'heroes'; showTeam(); },
    teampick: d => { if(expBusy(d.k)){toast('Герой в экспедиции');return;} const i = save.team.indexOf(d.k); if (i >= 0) { if (save.team.length > 1) save.team.splice(i, 1); } else if (save.team.length < 3) save.team.push(d.k); else toast('В отряде уже 3 героя — сначала уберите одного'); persist(); showTeam(); },
    closeteam: () => { closeModal(); if (showTeam.back === 'campaign') showCampaign(); else showHeroes(); },
    lockedhero: d => { const C = MB.CHAPTERS.find(c => c.unlock === d.k), H = MB.HEROES[d.k]; showBio(d.k); toast(C ? heroLoc(d.k, 'name') + T(' присоединится после победы над боссом главы ', ' joins after beating chapter boss ') + C.n : d.k==='celestia'?'Спасите Селестию у Врат Бездны':d.k === 'burum' ? T('Бурум — награда за прохождение события «Ледяной штурм»', 'Burum — Ice Assault event reward') : H.shop ? heroLoc(d.k, 'name') + T(' продаётся в магазине', ' is sold in the shop') : heroLoc(d.k, 'name') + T(' — награда за прохождение Колизея', ' — Coliseum clear reward')); },
    filter: d => { bagFilter = d.f; showHeroes(null, true); }, slotfilter: d => { bagFilter = d.sl; showHeroes(null, true); },
    item: d => showItem(+d.id),
    equip: d => { const id = +d.id, it = MB.findItem(save, id), own = MB.ownerOf(save, id);
      if (!MB.canEquipItem(save,heroTab,it)) { if(it?.heroOnly)toast('Эту вещь может носить только ' + heroLoc(it.heroOnly, 'name')); return; }
      if (own) delete save.heroes[own].equip[it.slot]; save.heroes[heroTab].equip[it.slot] = id; SFX.play('equip_item', 0.76); persist(); closeModal(); showHeroes(); },
    skin: () => { const k = heroTab; if (!save.skins || !save.skins[k]) return; save.skinUse = save.skinUse || {};
      if (save.skinUse[k]) delete save.skinUse[k]; else save.skinUse[k] = save.skins[k];
      persist(); syncSkins(); showHeroes(); toast(save.skinUse[k] ? 'Золотой облик включён' : 'Вернулся обычный облик'); },
    unequip: d => { const it = MB.findItem(save, +d.id); delete save.heroes[heroTab].equip[it.slot]; persist(); closeModal(); showHeroes(); },
    upgrade: d => { const it = MB.findItem(save, +d.id), c = MB.upgradeCost(it.up + 1, it); if (!MB.canUpgrade(it) || save.sparks < c) return; save.sparks -= c; it.up++; SFX.play('item_upgrade', 0.78); persist(); showHeroes(); showItem(it.id); },
    rankup: d => { const it = MB.findItem(save, +d.id), r = it.rank || 0, c = MB.rankCost(r + 1, it); if (!MB.canRankUp(it) || save.ore < c) return; save.ore -= c; it.rank = r + 1; SFX.play('rank_up', 0.8); persist(); showHeroes(); showItem(it.id); toast('Ранг повышен: ' + '★'.repeat(it.rank)); },
    togglelock: d => { const it = MB.findItem(save, +d.id); if (!it) return; it.locked = !it.locked; if (it.locked) delete scrapSel[it.id]; persist(); showHeroes(); showItem(it.id); toast(it.locked ? 'Доспех заблокирован 🔒' : 'Блокировка снята 🔓'); },
    scrap: d => { const id = +d.id, it = MB.findItem(save, id), own = MB.ownerOf(save, id); if (!it || own || it.locked) return; save.ore += scrapValue(it); save.bag = save.bag.filter(i => i.id !== id); delete scrapSel[id]; persist(); closeModal(); showHeroes(); toast('Получено Руды: ' + scrapValue(it)); },
    openscrap: () => { scrapRar = 'all'; scrapSel = {}; showScrapModal(); },
    scraprar: d => { scrapRar = d.r; showScrapModal(); },
    scraptoggle: d => { const id = +d.id, it = MB.findItem(save, id); if (!it || it.locked || MB.ownerOf(save, id)) return; if (scrapSel[id]) delete scrapSel[id]; else scrapSel[id] = true; refreshScrapSelection(); },
    scrapblocked: d => { const id = +d.id, it = MB.findItem(save, id); if (!it) return; const own = MB.ownerOf(save, id); toast(own ? 'Надето на героя ' + heroLoc(own, 'name') + ' — нельзя разобрать' : 'Предмет заблокирован замочком 🔒'); },
    scrapselectall: () => {
      const list = save.bag.filter(i => (scrapRar === 'all' || i.r === +scrapRar) && !i.locked && !MB.ownerOf(save, i.id));
      if (!list.length) return;
      const allSel = list.every(i => !!scrapSel[i.id]);
      if (allSel) list.forEach(i => { delete scrapSel[i.id]; });
      else list.forEach(i => { scrapSel[i.id] = true; });
      refreshScrapSelection();
    },
    scrapselected: () => {
      let n = 0, cnt = 0;
      save.bag = save.bag.filter(i => {
        if (scrapSel[i.id] && !i.locked && !MB.ownerOf(save, i.id)) {
          n += scrapValue(i);
          cnt++;
          return false;
        }
        return true;
      });
      scrapSel = {};
      if (!cnt) return;
      save.ore += n;
      persist();
      closeModal();
      showHeroes();
      toast('Разобрано: ' + cnt + ' шт. · получено Руды: +' + n);
    },
    levelup: () => { toast('Уровень героя растёт сам за опыт (XP) из битв'); },
    stats: showStats, closestats: () => { closeModal(); showHeroes(); },
    treetab: d => { treeTab = d.t; const b = $('.treebox'); if (b) b.scrollTop = 0; showStats(); },
    node: d => { const h = save.heroes[heroTab], c = +d.c; if (MB.freePts(h) > 0 && h.tr[treeTab][c] === +d.r) { h.tr[treeTab][c]++; persist(); showStats(); } else if (h.tr[treeTab][c] < +d.r) toast('Сначала возьмите узел выше'); else if (h.tr[treeTab][c] === +d.r) toast('Нет свободных очков — повысьте уровень героя'); },
    resetpts: () => { const h = save.heroes[heroTab], c = MB.resetCost(h); if (save.gems < c) return; save.gems -= c; h.resets++; h.tr = MB.newTree(); persist(); showStats(); refreshTop(); },
    dqclaim: d => {
      const dq = MB.dailyQuestState(save, now());
      const i = +d.i, q = MB.DAILY_QUESTS[i];
      if (!q || dq.claimed[i] || dq.wins < q.wins) return;
      dq.claimed[i] = true;
      let msg = q.label;
      if (q.sparks) { save.sparks += q.sparks; }
      if (q.chest) { grantChest(1, q.chest); }
      if (q.pot) { save.potions[q.pot] = (save.potions[q.pot] || 0) + 1; }
      persist(); showDaily(); refreshTop(); toast('Награда: ' + msg);
    },
    claim: () => {
      const d = MB.dailyState(save, now()); if (!d.canClaim) return; const R = MB.DAILY[d.idx]; save.daily.claimed[d.idx] = true;
      SFX.play('daily_reward', 0.82);
      let msg = [];
      if (R.sparks) { save.sparks += R.sparks; msg.push('+' + R.sparks + ' Искр'); }
      if (R.ore) { save.ore += R.ore; msg.push('+' + R.ore + ' Руды'); }
      if (R.gems) { save.gems += R.gems; msg.push('+' + R.gems + ' Изумрудов'); }
      if (R.pot) { save.potions[R.pot]++; msg.push(MB.POTIONS[R.pot].name); }
      if (R.chest != null) { const it = grantChest(MB.topChapter(save), R.chest); msg.push('вещь: ' + MB.itemName(it, 'viking') + ' (' + rarityLoc(it.r).toLowerCase() + ')'); }
      persist(); closeModal(); if (scene.mode === 'hub') showHub(); toast('Награда: ' + msg.join(', '));
    },
    askreset: () => openModal('<div class="panel win" style="width:560px"><h2 class="out">Сбросить прогресс?</h2><div class="paper" style="text-align:center;font-weight:700">Все герои, вещи и пройденные уровни будут удалены.</div><div class="foot"><button class="btn red" data-act="doreset">Сбросить</button><button class="btn" data-act="close">Отмена</button></div></div>'),
    doreset: () => { save = MBExperience.newGuidedSave(MB); save.seenIntro = true; persist(); closeModal(); showHub(); },
    fgeditor: () => showFgEditor(),
    fgloc: d => { FG.sel = fgParts(d.b)[0]; showFgEditor(d.b); },
    fgsel: d => { FG.sel = d.k; showFgEditor(scene.bg); },
    fgscale: d => { const p = fgPos(scene.bg)[FG.sel]; p[2] = Math.min(4, Math.max(0.3, (p[2] || 1) * (d.k === 'minus' ? 0.95 : 1.05))); fgSave(); },
    fgreset: () => { delete FG_POS[scene.bg]; fgSave(); showFgEditor(scene.bg); },
    fgdone: () => { showHub(); },
    ptedit: () => showPtEditor(),
    ptpick: d => { ptSel = d.k; showPtEditor(); },
    ptreset: () => { delete ART.PT[ART.heroArt[ptSel] || ptSel]; ART.savePT(); showPtEditor(); },
    ptdone: () => { ART.savePT(); closeModal(); }
  };
  function leave(c) { if(c.type==='abyss')showAbyss(true); else if (c.type === 'ev') showEvent(); else if (c.type === 'clan') showClanHall(); else if (c.type === 'lair') showLair(); else if (c.type === 'col') showColiseum(); else showCampaign(c.ch); }
  function refreshTop() { const t = $('.top'); if (t && scene.mode !== 'battle') { const back = t.querySelector('[data-act]'); const h = t.querySelector('h1'); t.outerHTML = topbar(t.querySelector('.evcount') ? evTopTitle() : (h ? h.textContent : ''), back && back.textContent.indexOf('Назад') >= 0 ? back.dataset.act : null); } }
  function renderHudToggles() {
    const auto = document.querySelector('.bright [data-act="auto"]'), speed = document.querySelector('.bright [data-act="speed"]');
    if (auto) auto.classList.toggle('on', !!(BV && BV.auto));
    if (speed) { speed.classList.toggle('on', clock.speed > 1); speed.textContent = battleSpeedLabel(clock.speed); speed.title = battleSpeedTitle(clock.speed); speed.setAttribute('aria-label', speed.title); }
  }
  function onClick(e) {
    if(sessionBlocked())return;
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled || pcBusy || pkbBillingBusy || (sessionPilot()&&evSyncBusy) || abyssBusy || petBusy || forgeBusy || expeditionPending || newYearBusy || !ACT[el.dataset.act]) return;
    const a = el.dataset.act;
    if(!MBExperience.allowed(save,a,el.dataset)){toast(T('Откроется после следующих побед в кампании','Unlocks after more campaign victories'));return;}
    const isTab = /^(herotab|filter|clantab|ratetab|treetab|shoptab|fgloc|fgsel|ptpick)$/.test(a);
    const isBack = /^(close|closestats|elixircancel|clanleaveno)$/.test(a);
    if (isTab) SFX.play('ui_tab', 0.62);
    else if (isBack) SFX.play('ui_back', 0.64);
    else if (!/^(equip|upgrade|rankup|drink|elixirbuy|confirmbuy|claim|openchest)$/.test(a)) SFX.play('ui_click', 0.62);
    e.stopPropagation();
    ACT[a](el.dataset);
  }
  function renderLayoutBar() {
    let bar = $('#laybar'); if (bar) bar.remove(); if (!BV || !BV.edit) return;
    bar = document.createElement('div'); bar.id = 'laybar'; bar.className = 'laybar';
    bar.innerHTML = '<b>Редактор позиций</b><span>Тащите бойцов мышкой. Позиции запоминаются для этой локации' + (BV.layKey.indexOf('#boss') > 0 ? ' (бой с боссом)' : '') + '.</span>' +
      '<button class="btn small green" data-act="layout">Готово</button><button class="btn small" data-act="layoutreset">Сбросить</button><button class="btn small blue" data-act="layoutcopy">Скопировать для разработчика</button>';
    ui.appendChild(bar);
  }
  function placeDefault() {
    const bossFight = BV.b.units.some(u => u.boss); let mi = 0;
    BV.b.units.forEach(u => { const d = BV.units[u.id], hero = u.side === 'hero'; let px = hero ? HX[u.slot] : 1 - HX[u.slot], py = HY[u.slot];
      if (!hero && bossFight) { const p = u.boss ? BOSSPOS.boss : BOSSPOS.m[mi++]; px = p[0]; py = p[1]; } d.x = px * W; d.y = py * H; });
  }
  let drag = null;
  const cvPt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
  function onDown(e) {
    if(sessionBlocked())return;
    if (scene.mode === 'fg') {
      const p = cvPt(e), def = FG_DEF[scene.bg]; if (!def) return;
      const d = fgPos(scene.bg); let hit = null;
      Object.keys(def.parts).forEach(k => { const r = fgRect(def, def.parts[k]), pos = d[k] || [0, 0, 1], s = pos[2] || 1;
        const x = r.cx + (pos[0] || 0) - r.w * s / 2, y = r.cy + (pos[1] || 0) - r.h * s / 2;
        if (p.x >= x && p.x <= x + r.w * s && p.y >= y && p.y <= y + r.h * s) hit = k; });
      if (!hit) return;
      FG.sel = hit; const pos = d[hit]; FG.drag = { k: hit, sx: p.x, sy: p.y, ox: pos[0] || 0, oy: pos[1] || 0 };
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } e.preventDefault(); return;
    }
    if (!BV || !BV.edit) return; const p = cvPt(e); let best = null;
    Object.values(BV.units).forEach(d => { if (ART.hitSprite(d,p.x,p.y,0,0,16)) { if (!best || d.y > best.y) best = d; } });
    if (best) { drag = { d: best, dx: best.x - p.x, dy: best.y - p.y }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } e.preventDefault(); }
  }
  function onMove(e) {
    if(sessionBlocked())return;
    if (FG.drag && scene.mode === 'fg') { const p = cvPt(e), pos = fgPos(scene.bg)[FG.drag.k]; pos[0] = FG.drag.ox + (p.x - FG.drag.sx); pos[1] = FG.drag.oy + (p.y - FG.drag.sy); return; }
    if (!drag) return; const p = cvPt(e); drag.d.x = Math.max(30, Math.min(W - 30, p.x + drag.dx)); drag.d.y = Math.max(200, Math.min(H - 4, p.y + drag.dy));
  }
  function onUp() {
    if(sessionBlocked())return;
    if (FG.drag && scene.mode === 'fg') { FG.drag = null; fgSave(); return; }
    if (!drag) return; const d = drag.d; drag = null;
    (LAYOUT[BV.layKey] = LAYOUT[BV.layKey] || {})[d.u.slotKey] = [d.x / W, d.y / H]; saveLayout();
  }
  function onWheel(e) {
    if(sessionBlocked())return;
    if (scene.mode !== 'fg') return;
    e.preventDefault();
    const p = fgPos(scene.bg)[FG.sel]; if (!p) return;
    p[2] = Math.min(4, Math.max(0.3, (p[2] || 1) * (e.deltaY > 0 ? 0.96 : 1.04)));
    fgSave();
  }
  function onCanvas(e) {
    if(sessionBlocked()||pkbBillingBusy||(sessionPilot()&&evSyncBusy))return;
    if (scene.mode === 'fg' || (BV && BV.edit)) return;
    if (!BV || !BV.waiting || !BV.pick) return;
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    let best = null;
    Object.values(BV.units).forEach(d => { if(BV.pick==='fallen'?d.alive||d.u.side!=='hero':!d.alive||d.u.side!==BV.pick)return; if (ART.hitSprite(d,x,y,10,30,14)) { if (!best || d.y > best.y) best = d; } });
    if (best) BV.waiting.unit(best.u.id);
  }

  /* ---------- Отрисовка ---------- */
  function drawSprite(key, pose, x, y, k, flip, alpha, turnN, breathe, elite) {
    const s = ART.sprite(key, pose, turnN); if (!s || !s.img) return;
    const r = ART.spriteRect(s, k, breathe);
    g.save(); g.globalAlpha = alpha; g.translate(x, y); if (flip) g.scale(-1, 1);
    if (elite) { g.shadowColor = 'rgba(255,205,70,.95)'; g.shadowBlur = (26 + 10 * Math.sin(clock.t / 280)) * renderQuality.ratio; }
    try { g.drawImage(s.img, r.x, r.y, r.w, r.h); } catch (e) { /* картинка не загрузилась */ }
    g.restore();
  }
  // Procedural effect in logical battle coordinates, so it remains sharp on HD displays.
  function drawCelestiaBeam(p, k) {
    const dx=p.x1-p.x0, dy=p.y1-p.y0, len=Math.hypot(dx,dy);
    if(k<0||k>=1||!Number.isFinite(len))return;
    const hit=p.hitAt/p.ms, grow=Math.max(0,Math.min(1,(k-.09)/(hit-.09))),
      fade=k>hit?1-(k-hit)/(1-hit):1, power=Math.min(1,k/.09)*Math.max(0,fade);
    const reach=len*(grow*grow*(3-2*grow)), pulse=.9+.1*Math.sin(k*27);
    const glow=(x,y,r,a)=>{if(r<=0||a<=0)return;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,243,'+a+')');gr.addColorStop(.24,'rgba(255,226,137,'+(a*.85)+')');gr.addColorStop(.6,'rgba(255,170,45,'+(a*.31)+')');gr.addColorStop(1,'rgba(255,174,55,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
    g.save();g.translate(p.x0,p.y0);g.rotate(Math.atan2(dy,dx));g.globalCompositeOperation='lighter';
    if(reach>0.5){
      const width=21*pulse*(.65+.35*power);
      const gr=g.createLinearGradient(0,-width,0,width);
      gr.addColorStop(0,'rgba(255,174,55,0)');gr.addColorStop(.22,'rgba(255,184,56,.20)');gr.addColorStop(.42,'rgba(255,220,117,.72)');gr.addColorStop(.5,'rgba(255,253,215,.94)');gr.addColorStop(.58,'rgba(255,220,117,.72)');gr.addColorStop(.78,'rgba(255,184,56,.20)');gr.addColorStop(1,'rgba(255,174,55,0)');
      g.globalAlpha=power;g.fillStyle=gr;g.beginPath();g.moveTo(0,-width*.78);g.lineTo(reach,-width);g.lineTo(reach,width);g.lineTo(0,width*.78);g.closePath();g.fill();
      g.lineWidth=5*pulse;g.strokeStyle='rgba(255,255,235,.98)';g.beginPath();g.moveTo(0,0);g.lineTo(reach,0);g.stroke();
      // Движущиеся золотые искры не выходят за дальность луча.
      for(let i=0;i<9;i++){
        const f=(i/9+k*2.7)%1,x=reach*f,y=Math.sin(i*2.399+k*20)*width*.72,r=1.2+(i%3)*.65;
        g.globalAlpha=power*(.35+.65*Math.sin(Math.PI*f));g.fillStyle=i%3?'#ffe9a7':'#ffffff';
        g.beginPath();g.moveTo(x-r*2.7,y);g.lineTo(x,y-r*.6);g.lineTo(x+r*2.7,y);g.lineTo(x,y+r*.6);g.closePath();g.fill();
      }
      g.globalAlpha=1;glow(reach,0,(k>=hit?34:16)*pulse,power*(k>=hit?.92:.65));
    }
    g.globalAlpha=1;glow(0,0,19+7*pulse,power*.85);
    g.restore();
  }
  function drawProj(p, k) {
    if(p.type === 'celestia_beam'){drawCelestiaBeam(p,k);return;}
    const x = p.x0 + (p.x1 - p.x0) * k, arc = /axe|hammer|flask|rock|cone|bomb|pick/.test(p.type) ? 70 : 0, y = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * arc, sc = p.big ? 1.6 : 1;
    const PI = { axe: ['axe', 84, 14], axe_gold: ['axe_gold', 95, 14], pick: ['pick', 70, 14], hammer: ['hammer', 84, 12], firehammer: ['hammer', 84, 12], flask: ['flask', 52, 9], rock: ['rock', 66, 8], abyss_rock: ['abyss_meteor', 42, 8], orb: ['orb', 96, 0], arrow: ['arrow', 112, 0], shuriken: ['shuriken', 54, 22], web: ['web', 70, 0], cone: ['cone', 44, 10], bomb: ['bomb', 54, 8], ice: ['ice', 104, 0, 1], snowball: ['snowball', 110, 0], wave: ['wave', 100, 0, 1], spore: ['spore', 64, 3], orbg: ['orbg', 64, 6], quill: ['quill', 110, 0, 1], wisp_orb: ['wisp_orb', 120, 0], lich_orb: ['lich_orb', 120, 0, 1], lich_vortex: ['lich_vortex', 170, 2, 1] }[p.type];
    const im = PI && ART.fx(PI[0]);
    if (im) {
      g.save(); g.translate(x, y); g.scale(sc * p.dir * (PI[3] ? -1 : 1), sc); g.rotate(k * PI[2]);
      if (p.type === 'firehammer') { g.shadowColor = '#ff7a1a'; g.shadowBlur = (30) * renderQuality.ratio; } else if (PROJ_COLOR[p.type] && p.type !== 'web' && p.type !== 'flask') { g.shadowColor = p.type === 'orb' ? '#c27bff' : PROJ_COLOR[p.type]; g.shadowBlur = (24) * renderQuality.ratio; }
      const w = PI[1], h = w * im.naturalHeight / im.naturalWidth; g.drawImage(im, -w / 2 - (p.type === 'orb' ? w * 0.18 : 0), -h / 2, w, h);
      if (p.type === 'firehammer') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45; g.drawImage(im, -w / 2, -h / 2, w, h); }
      g.restore(); return;
    }
    g.save(); g.translate(x, y); g.scale(sc * p.dir, sc); g.lineJoin = 'round'; g.strokeStyle = '#3a2414'; g.lineWidth = 3;
    const spin = () => g.rotate(k * 14);
    switch (p.type) {
      case 'axe': case 'axe_gold': case 'pick': spin(); g.fillStyle = '#8a5a2b'; g.fillRect(-4, -24, 8, 48); g.strokeRect(-4, -24, 8, 48); g.fillStyle = '#cfd6dd'; g.beginPath();
        if (p.type !== 'pick') { g.moveTo(4, -24); g.quadraticCurveTo(28, -22, 26, -2); g.lineTo(4, -8); } else { g.moveTo(-26, -14); g.quadraticCurveTo(0, -34, 26, -14); g.lineTo(0, -20); }
        g.closePath(); g.fill(); g.stroke(); break;
      case 'hammer': case 'firehammer': spin(); if (p.type === 'firehammer') { g.shadowColor = '#ff7a1a'; g.shadowBlur = (24) * renderQuality.ratio; } g.fillStyle = '#8a5a2b'; g.fillRect(-4, -8, 8, 34); g.strokeRect(-4, -8, 8, 34);
        g.fillStyle = p.type === 'firehammer' ? '#ff9a3a' : '#6b7480'; g.fillRect(-18, -24, 36, 18); g.strokeRect(-18, -24, 36, 18); break;
      case 'flask': spin(); g.fillStyle = '#6fe36a'; g.beginPath(); g.arc(0, 4, 14, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#c9a45c'; g.fillRect(-5, -20, 10, 12); g.strokeRect(-5, -20, 10, 12); break;
      case 'rock': case 'cone': case 'bomb': spin(); g.fillStyle = p.type === 'rock' ? '#8a8f98' : p.type === 'cone' ? '#8a5a2b' : '#2b2b33'; g.beginPath(); g.ellipse(0, 0, 13, p.type === 'cone' ? 17 : 13, 0, 0, 7); g.fill(); g.stroke(); break;
      case 'arrow': g.shadowColor = '#ff7a2a'; g.shadowBlur = (18) * renderQuality.ratio; g.fillStyle = '#8a5a2b'; g.fillRect(-34, -3, 56, 6); g.strokeRect(-34, -3, 56, 6); g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(34, 0); g.lineTo(18, -10); g.lineTo(18, 10); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#e8edf2'; g.beginPath(); g.moveTo(-34, 0); g.lineTo(-44, -10); g.lineTo(-26, -3); g.lineTo(-26, 3); g.lineTo(-44, 10); g.closePath(); g.fill(); g.stroke(); break;
      case 'shuriken': g.rotate(k * 20); g.fillStyle = '#cfd6dd'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 6 : 20; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#2b2b38'; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); break;
      case 'wave': g.shadowColor = '#7fe3ff'; g.shadowBlur = (20) * renderQuality.ratio; g.strokeStyle = '#bff3ff'; g.lineWidth = 9; g.beginPath(); g.arc(-26, 0, 40, -0.9, 0.9); g.stroke(); break;
      default: { const c = PROJ_COLOR[p.type] || '#ffffff'; g.shadowColor = c; g.shadowBlur = (22) * renderQuality.ratio; g.fillStyle = c; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill();
        g.globalAlpha = 0.5; g.fillStyle = c; g.beginPath(); g.moveTo(-10, -9); g.lineTo(-52, 0); g.lineTo(-10, 9); g.fill(); }
    }
    g.restore();
  }
  // Kira's smoke screen is a visual specialization of the existing stance.
  function kiraSmoke(d) { return d.alive && d.u.key === 'ninja' && d.st && d.st.includes('stance'); }
  function drawKiraSmoke(d, front) {
    const age = Math.max(0, clock.t - d.smokeAt), intro = Math.max(0, 1 - age / 650);
    g.save();
    for (let i = front ? 5 : 0; i < (front ? 9 : 5); i++) {
      const t = clock.t / 720 + i * 2.399, x = d.x + d.ox + Math.cos(t) * d.w * .32;
      const y = d.y + d.oy - d.h * (.22 + .13 * Math.sin(t * .7 + i) + (front ? 0 : .28));
      const r = Math.max(16, d.w * (.24 + .12 * intro + .035 * Math.sin(t)));
      const gr = g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0, front ? 'rgba(126,91,157,.36)' : 'rgba(70,49,94,.66)');
      gr.addColorStop(.55,'rgba(108,83,132,.28)');
      gr.addColorStop(1,'rgba(95,72,125,0)');
      g.fillStyle=gr; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
    }
    g.restore();
  }
  // Canvas compatibility for older browsers and embedded webviews.
  function roundedBarPath(g, x, y, w, h, radius) {
    if (typeof g.roundRect === 'function') { g.roundRect(x, y, w, h, radius); return; }
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function drawBars(d) {
    const u = d.u, bw = u.boss ? 190 : 112, x = d.x - bw / 2, y = d.y - d.h - 30;
    g.fillStyle = 'rgba(20,12,6,.75)'; g.beginPath(); roundedBarPath(g, x - 3, y - 3, bw + 6, 18, 8); g.fill();
    const k = Math.max(0, d.hp / d.maxHp);
    g.fillStyle = u.side === 'hero' ? '#63d13e' : '#e2483a'; g.beginPath(); roundedBarPath(g, x, y, Math.max(2, bw * k), 12, 6); g.fill();
    if (d.shield > 0) { g.fillStyle = 'rgba(127,214,255,.9)'; g.beginPath(); roundedBarPath(g, x, y - 1, Math.min(bw, bw * d.shield / d.maxHp), 5, 3); g.fill(); }
    g.font = '800 13px ' + UIFONT; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#1b120b'; g.fillStyle = '#fff';
    const label = (u.boss ? u.name + ' · ' : '') + 'ур.' + (u.displayLvl || u.lvl) + '  ' + Math.ceil(d.hp) + '/' + d.maxHp + (u.elite ? ' ★' : '');
    g.strokeText(label, d.x, y - 7); g.fillText(label, d.x, y - 7);
    if(u.def0.reviveOnce){
      g.fillStyle=d.reviveUsed?'#51455c':'#7938a5';g.beginPath();g.roundRect(x+bw-32,y-1,31,14,5);g.fill();
      g.font='900 11px '+UIFONT;g.fillStyle=d.reviveUsed?'#bfb2c9':'#fff0ff';g.fillText(d.reviveUsed?'↻ 0':'↻ 1',x+bw-16,y+10);
    }
    d.st.forEach((s, i) => { const S = MB.STATUS[s]; if (!S) return; const sx = x + 9 + i * 22, sy = y + 26; g.fillStyle = S.color; g.beginPath(); g.arc(sx, sy, 9, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#1b120b'; g.stroke(); g.fillStyle = '#1b120b'; g.font = '800 12px ' + UIFONT; if(s==='burn'){
      const stacks=d.burn?.stacks||1, dur=d.burn?.dur||0;
      g.font='800 10px '+UIFONT;g.fillText('О'+stacks,sx,sy+3);
      // Три маленьких уголька показывают оставшиеся тики горения.
      for(let j=0;j<3;j++){g.fillStyle=j<dur?'#ffbf57':'#513323';g.beginPath();g.arc(sx-5+j*5,sy+12,1.8,0,Math.PI*2);g.fill();}
    }else g.fillText(S.ch, sx, sy + 4); });
  }
  const tintCache = {};
  const petImgs={};for(const key of Object.keys(MB.PETS)){const im=new Image();im.src='assets/pets/'+key+'.webp';petImgs[key]=im;}
  function drawPet(p,x,y,size,cast,bob=5){
    if(!MB.validPetSnapshot(p))return;const im=petImgs[p.key];if(!im?.complete||!im.naturalWidth)return;
    const color=MB.PETS[p.key].color,t=clock.t,level=p.level,phase=t/400,cy=y+Math.sin(phase)*bob;
    const flash=Number.isFinite(cast)?Math.max(0,1-(t-cast)/850):0;
    g.save();
    if(level>=10||flash>0){const r=size*(.35+level/150+flash*.2),gr=g.createRadialGradient(x,cy,0,x,cy,r);gr.addColorStop(0,color+'70');gr.addColorStop(1,color+'00');g.fillStyle=gr;g.fillRect(x-r,cy-r,r*2,r*2);}
    if(level>=20){const n=Math.min(10,Math.floor(level/6));g.fillStyle=color;for(let i=0;i<n;i++){const a=i*6.283/n+t/1300;g.globalAlpha=.35+.35*Math.sin(a*2)**2;g.beginPath();g.arc(x+Math.cos(a)*size*.48,cy+Math.sin(a)*size*.4,level>=50?3:2,0,6.283);g.fill();}g.globalAlpha=1;}
    const scale=1+flash*.12,w=size*scale;g.drawImage(im,x-w/2,cy-w/2,w,w);
    if(level===60){g.shadowColor=color;g.shadowBlur = (15) * renderQuality.ratio;g.fillStyle='#ffdf8a';g.font='800 16px '+UIFONT;g.textAlign='center';g.fillText('✦ 60 ✦',x,cy+size*.55);}
    g.restore();
  }
  // The parchment and compass are rendered once, then reused by every camp hero.
  let expPlaqueArt=null;
  function campExpPlaqueArt(){
    if(expPlaqueArt)return expPlaqueArt;
    const c=document.createElement('canvas');c.width=360;c.height=116;
    const p=c.getContext('2d');p.scale(2,2);
    // Folded parchment, warm paper shading, curled corners and engraved rim.
    p.lineJoin='round';p.lineCap='round';
    const curve=()=>{p.beginPath();p.moveTo(20,9);p.bezierCurveTo(58,14,126,5,170,7);p.quadraticCurveTo(164,19,166,28);p.quadraticCurveTo(169,39,174,46);p.bezierCurveTo(127,41,62,54,18,49);p.quadraticCurveTo(23,40,18,30);p.quadraticCurveTo(12,17,20,9);p.closePath();};
    p.fillStyle='#77502f';p.strokeStyle='#4b2b1c';p.lineWidth=2;
    p.beginPath();p.moveTo(18,9);p.quadraticCurveTo(5,7,9,23);p.lineTo(13,42);p.quadraticCurveTo(8,51,22,52);p.lineTo(37,44);p.closePath();p.fill();p.stroke();
    p.beginPath();p.moveTo(165,7);p.quadraticCurveTo(180,7,176,16);p.lineTo(171,30);p.quadraticCurveTo(163,24,164,18);p.closePath();p.fill();p.stroke();
    const paper=p.createLinearGradient(0,5,0,53);paper.addColorStop(0,'#e1b779');paper.addColorStop(.21,'#ffe9b7');paper.addColorStop(.60,'#f3d9a0');paper.addColorStop(1,'#c89452');
    p.save();p.shadowColor='rgba(38,20,10,.56)';p.shadowBlur=3;p.shadowOffsetY=3;curve();p.fillStyle=paper;p.fill();p.restore();curve();p.strokeStyle='#79502d';p.lineWidth=1.6;p.stroke();
    p.beginPath();p.moveTo(42,14);p.bezierCurveTo(83,17,131,8,159,12);p.strokeStyle='#fff0c8';p.lineWidth=1.5;p.stroke();
    p.beginPath();p.moveTo(48,30);p.lineTo(153,27);p.strokeStyle='#a57542';p.lineWidth=.85;p.stroke();
    // Gold compass medallion. The dark centre keeps the star readable at small sizes.
    const cx=25,cy=30;
    function ring(r,fill,stroke,lw){p.beginPath();p.arc(cx,cy,r,0,Math.PI*2);p.fillStyle=fill;p.fill();if(stroke){p.strokeStyle=stroke;p.lineWidth=lw;p.stroke();}}
    const metal=p.createLinearGradient(0,11,45,51);metal.addColorStop(0,'#fff0ad');metal.addColorStop(.36,'#d7a050');metal.addColorStop(.72,'#865027');metal.addColorStop(1,'#f7cf79');
    ring(22,metal,'#4e2d18',2);ring(17.5,'#613a23','#ffe6a0',1.8);ring(14,'#754a2b','#a97036',1);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;p.beginPath();p.moveTo(cx+Math.cos(a)*11.5,cy+Math.sin(a)*11.5);p.lineTo(cx+Math.cos(a)*14.4,cy+Math.sin(a)*14.4);p.strokeStyle='#e2b875';p.lineWidth=1;p.stroke();}
    p.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,r=i%2?3.7:i%4===0?13:8;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?p.lineTo(x,y):p.moveTo(x,y);}p.closePath();p.fillStyle='#ffdc83';p.strokeStyle='#412815';p.lineWidth=.9;p.fill();p.stroke();ring(2.6,'#ffeab1','#80502b',.8);
    expPlaqueArt=c;return c;
  }
  function drawCampExpedition(o,now){
    const status=EX.hubStatus(o.expedition,now);if(!status)return;
    const w=o.plaque,scale=w/180;
    g.save();g.translate(o.x,o.y-o.height*.46);g.rotate(-.07);g.scale(scale,scale);
    g.drawImage(campExpPlaqueArt(),-90,-29,180,58);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#3d2414';
    g.font='800 16px '+UIFONT;g.fillText(status.ready?T('Экспедиция','Expedition'):T('В экспедиции','On expedition'),14,-10,116);
    g.font='800 15px '+UIFONT;g.fillText(status.ready?T('Награда готова','Reward ready'):status.time,14,11,116);
    g.restore();
  }
  let ambientBg='';
  function draw() {
    if(scene.bg!==ambientBg&&/^fon_[a-zA-Z0-9_]+$/.test(scene.bg||'')){
      ambientBg=scene.bg;document.body.style.setProperty('--mb-ambient-bg','url("'+ART.bgUrl(ambientBg)+'")');
    }
    renderQuality.beginFrame();
    const bg = ART.bg(scene.bg);
    let shx = 0, shy = 0;
    if (BV && clock.t - BV.shake < 260) { const a = 8 * (1 - (clock.t - BV.shake) / 260); shx = (Math.random() - 0.5) * a * 2; shy = (Math.random() - 0.5) * a * 2; }
    g.translate(shx, shy);
    if (bg && bg.complete && bg.naturalWidth) g.drawImage(bg, -10, -10, W + 20, H + 20); else { g.fillStyle = '#2c4a24'; g.fillRect(0, 0, W, H); }
    if (scene.mode === 'menu') { g.fillStyle = scene.bg==='fon_abyss'?'rgba(15,9,24,.10)':'rgba(15,9,5,.55)'; g.fillRect(-10, -10, W + 20, H + 20); }
    if (scene.mode === 'fg') { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(-10, -10, W + 20, H + 20); drawFgParts(g, true); }
    if (scene.mode === 'hub') {
      g.fillStyle = 'rgba(15,9,5,.2)'; g.fillRect(-10, -10, W + 20, H + 20);
      drawPet(MB.petSnapshot(save),120,370,104,undefined,2.5);
      // Do not insert expedition heroes into save.team; they are visual-only here.
      const list=EX.hubRoster(save,forgeEnabled()).sort((a,b)=>a.y-b.y);
      list.forEach((o,i)=>{
        const s=ART.sprite(o.k,'idle');if(!s||!s.h)return;
        const k=o.height/s.h*ART.skinScale(o.k),sh=o.height/230;
        g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(o.x,o.y,80*sh,18*sh,0,0,7);g.fill();
        drawSprite(o.k,'idle',o.x,o.y,k,false,1,0,1+0.0012*Math.sin(clock.t/420+i*1.7));
      });
      // Overlay after all sprites so another character cannot cover the timer.
      const hubNow=expNow();list.forEach(o=>{if(o.expedition)drawCampExpedition(o,hubNow);});
    }
    if (scene.mode === 'battle' && BV) {
      drawPet(BV.b.pet,97,270,118,BV.petCast);
      const list = Object.values(BV.units).sort((a, b) => a.y - b.y), pulse = 0.5 + 0.5 * Math.sin(clock.t / 160);
      list.forEach(d => {
        if (d.summonAt != null) {
          const age = Math.max(0, clock.t - d.summonAt), k = Math.min(1, age / 1500);
          const fade = Math.max(0, Math.min(1, (age - 350) / 850));
          d.alpha = fade * fade * (3 - 2 * fade);
          const glow = Math.min(1, age / 220) * (1 - k);
          g.save(); g.globalAlpha = glow; g.shadowColor = d.u.side === 'enemy' ? '#ff4949' : '#66dfff'; g.shadowBlur = (24) * renderQuality.ratio;
          g.strokeStyle = d.u.side === 'enemy' ? '#ffb0a0' : '#b6f5ff'; g.lineWidth = 5; g.beginPath(); g.ellipse(d.x, d.y + 2, Math.max(12, d.w * .48), 20, 0, 0, 7); g.stroke();
          const cy = d.y - d.h * .4, r = Math.max(d.h, d.w) * .65;
          const gr = g.createRadialGradient(d.x, cy, 0, d.x, cy, r); gr.addColorStop(0, d.u.side === 'enemy' ? 'rgba(255,85,65,.65)' : 'rgba(125,230,255,.65)'); gr.addColorStop(1, d.u.side === 'enemy' ? 'rgba(255,40,40,0)' : 'rgba(70,170,255,0)'); g.fillStyle = gr; g.fillRect(d.x-r, cy-r, r*2, r*2); g.restore();
          if (k >= 1) { d.alpha = 1; delete d.summonAt; }
        }
        if (d.alpha <= 0.01) return;
        const hero = d.u.side === 'hero';
        g.globalAlpha = d.alpha; g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(d.x + d.ox, d.y + 2, d.w * 0.42, 15, 0, 0, 7); g.fill(); g.globalAlpha = 1;
        if (BV.current === d.u.id && d.alive) { g.strokeStyle = '#ffd45e'; g.lineWidth = 5; g.beginPath(); g.ellipse(d.x, d.y + 2, d.w * 0.5, 19, 0, 0, 7); g.stroke(); }
        if ((BV.pick === d.u.side && d.alive)||(BV.pick==='fallen'&&hero&&!d.alive)) { g.strokeStyle = hero ? 'rgba(125,255,122,' + (0.5 + pulse * 0.5) + ')' : 'rgba(255,90,70,' + (0.5 + pulse * 0.5) + ')'; g.lineWidth = 5; g.beginPath(); g.ellipse(d.x, d.y + 2, d.w * 0.5 + pulse * 6, 19 + pulse * 3, 0, 0, 7); g.stroke(); }
        let sx = 0; if (clock.t - d.shakeT < 220) sx = Math.sin((clock.t - d.shakeT) / 18) * 7;
        const br = d.pose === 'idle' && d.alive ? 1 + 0.007 * Math.sin(clock.t / 420 + d.ph) : 1;
        const hasPoison = d.alive && d.st && d.st.indexOf('poison') >= 0;
        const hasFreeze = d.alive && d.st && d.st.indexOf('freeze') >= 0;
        const hasBurn = d.alive && d.st && d.st.indexOf('burn') >= 0;
        if (d.u.elite) { const cy = d.y - d.h * 0.5, r = Math.max(d.w, d.h) * 0.7; const gr = g.createRadialGradient(d.x, cy, r * 0.2, d.x, cy, r); gr.addColorStop(0, 'rgba(255,210,80,.38)'); gr.addColorStop(0.55, 'rgba(255,180,40,.14)'); gr.addColorStop(1, 'rgba(255,160,20,0)'); g.save(); g.fillStyle = gr; g.beginPath(); g.arc(d.x, cy, r, 0, 7); g.fill(); g.restore(); }
        if (hasPoison) {
          const cy = d.y - d.h * 0.5, r = Math.max(d.w, d.h) * 0.68;
          const gr = g.createRadialGradient(d.x, cy, r * 0.15, d.x, cy, r);
          gr.addColorStop(0, 'rgba(110, 255, 95, .42)');
          gr.addColorStop(0.58, 'rgba(65, 220, 75, .18)');
          gr.addColorStop(1, 'rgba(40, 180, 50, 0)');
          g.save(); g.fillStyle = gr; g.beginPath(); g.arc(d.x, cy, r, 0, 7); g.fill(); g.restore();
        }
        if(hasBurn){
          const cy=d.y-d.h*.47,r=Math.max(d.w,d.h)*.68,strength=d.burn?.stacks||1;
          const gr=g.createRadialGradient(d.x,cy,r*.12,d.x,cy,r);
          gr.addColorStop(0,'rgba(255,135,32,'+(.34+strength*.06)+')');
          gr.addColorStop(.58,'rgba(255,85,18,.20)');gr.addColorStop(1,'rgba(255,55,0,0)');
          g.save();g.fillStyle=gr;g.beginPath();g.arc(d.x,cy,r,0,7);g.fill();g.restore();
        }
        if (hasFreeze) {
          const cy = d.y - d.h * 0.5, r = Math.max(d.w, d.h) * 0.68;
          const gr = g.createRadialGradient(d.x, cy, r * 0.15, d.x, cy, r);
          gr.addColorStop(0, 'rgba(115, 210, 255, .44)');
          gr.addColorStop(0.58, 'rgba(60, 165, 255, .18)');
          gr.addColorStop(1, 'rgba(40, 130, 240, 0)');
          g.save(); g.fillStyle = gr; g.beginPath(); g.arc(d.x, cy, r, 0, 7); g.fill(); g.restore();
        }
        const smoke = kiraSmoke(d);
        if (smoke && d.smokeAt == null) { d.smokeAt = clock.t; floatText(d,T('Уворот +50%','Dodge +50%'),'#d7a8ff',22,-24); }
        if (!smoke) delete d.smokeAt;
        if (smoke) drawKiraSmoke(d,false);
        drawSprite(d.u.key, d.pose, d.x + d.ox + sx, d.y + d.oy, d.k, false, d.alpha * (smoke ? .6 : 1), d.turnN, br, d.u.elite);
        if (smoke) drawKiraSmoke(d,true);
        if (hasPoison || hasFreeze || hasBurn) {
          const s = ART.sprite(d.u.key, d.pose, d.turnN);
          if (s && s.img) {
            const r = ART.spriteRect(s, d.k, br), dw = r.w, dh = r.h;
            const ux = d.x + d.ox + sx, uy = d.y + d.oy;
            const tintColor = hasBurn ? 'rgba(255,104,28,0.32)' : (hasPoison && hasFreeze) ? 'rgba(90, 235, 190, 0.34)' : hasPoison ? 'rgba(80, 235, 75, 0.32)' : 'rgba(75, 180, 255, 0.34)';
            const glowColor = hasBurn ? '#ff8b38' : (hasPoison && hasFreeze) ? '#70ffd6' : hasPoison ? '#6dff5a' : '#7fd6ff';
            const tintScale=Math.min(renderQuality.ratio,2,Math.sqrt(393216/Math.max(1,dw*dh)));
            const tw = Math.max(1, Math.ceil(dw*tintScale)), th = Math.max(1, Math.ceil(dh*tintScale));
            const tkey = (s.img.src || d.u.key) + '|' + tw + 'x' + th + '|' + tintColor;
            let oc = tintCache[tkey];
            if (!oc) {
              oc = document.createElement('canvas');
              oc.width = tw; oc.height = th;
              const octx = oc.getContext('2d');
              if (octx) {
                octx.imageSmoothingEnabled=true; if('imageSmoothingQuality' in octx)octx.imageSmoothingQuality='high';
                octx.drawImage(s.img, 0, 0, tw, th);
                octx.globalCompositeOperation = 'source-atop';
                octx.fillStyle = tintColor;
                octx.fillRect(0, 0, tw, th);
              }
              tintCache[tkey] = oc;
              const keys = Object.keys(tintCache);
              if (keys.length > 24) delete tintCache[keys[0]];
            }
            if (oc) {
              try {
                g.save();
                g.globalAlpha = d.alpha;
                g.translate(ux, uy);
                g.shadowColor = glowColor;
                g.shadowBlur = (22 + 6 * Math.sin(clock.t / 240)) * renderQuality.ratio;
                g.drawImage(oc, r.x, r.y, dw, dh);
                g.restore();
              } catch (e) { /* */ }
            }
          }
        }
        if(hasBurn){
          // Живые искры вокруг силуэта: оранжево-жёлтые, интенсивность зависит от слоёв.
          g.save();const n=4+3*(d.burn?.stacks||1),cx=d.x+d.ox+sx,cy=d.y+d.oy;
          for(let i=0;i<n;i++){
            const phase=(clock.t/1300+i/n)%1;
            const ex=cx+Math.sin(i*2.399+phase*2)*d.w*.38,ey=cy-d.h*(.05+phase*.85);
            const r=2+2*(1-phase);
            g.globalAlpha=Math.sin(phase*Math.PI)*.9;g.fillStyle=i%3===0?'#ffe38b':'#ff7935';
            g.shadowColor='#ff6a1a';g.shadowBlur = (7) * renderQuality.ratio;g.beginPath();g.ellipse(ex,ey,r*.65,r*1.35,0,0,Math.PI*2);g.fill();
          }
          g.restore();
        }
        if (d.alive && d.st.indexOf('rage') >= 0) { const pul = 0.55 + 0.3 * Math.sin(clock.t / 150), cx = d.x, cy = d.y - d.h * 0.5, r0 = d.h * 0.8; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(cx, cy, r0 * 0.12, cx, cy, r0); gr.addColorStop(0, 'rgba(255,50,30,' + (0.5 * pul) + ')'); gr.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r0, 0, 7); g.fill(); g.restore(); }
        if (d.alive && d.st.indexOf('freeze') >= 0 && ART.fx('freeze')) { const im = ART.fx('freeze'), r0 = im.naturalHeight / im.naturalWidth, w = Math.min(d.w * 1.05, d.h * 0.42 / r0), h = w * r0; g.globalAlpha = 0.9; g.drawImage(im, d.x - w / 2, d.y + 10 - h, w, h); g.globalAlpha = 1; }
        if (d.alive && d.shield > 0 && ART.fx('shield')) { const im = ART.fx('shield'), s2 = d.h * (1 + 0.02 * Math.sin(clock.t / 300)); g.globalAlpha = 0.28; g.drawImage(im, d.x - s2 / 2, d.y - d.h * 0.48 - s2 / 2, s2, s2); g.globalAlpha = 1; }
      });
      BV.sfx = BV.sfx.filter(f => {
        if (f.abyss) return AVFX.draw(g,f,ART.fx(f.name),clock.t);
        const k = (clock.t - f.t0) / f.ms; if (k >= 1) return false;
        const im = ART.fx(f.name); if (!im) return false;
        if (f.beam) { /* луч-дыхание: из точки (x,y) в точку (x1,y1), узкий конец у источника */
          const dx = f.x1 - f.x, dy = f.y1 - f.y, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
          const grow = k < 0.22 ? k / 0.22 : 1, w = Math.max(1, len * grow), h = f.w * (1 + 0.07 * Math.sin(clock.t / 65));
          g.save(); g.translate(f.x, f.y); g.rotate(ang); g.scale(-1, 1);
          g.globalAlpha = (f.a || 1) * (k > 0.72 ? 1 - (k - 0.72) / 0.28 : Math.min(1, k / 0.08));
          if (f.glow) { g.shadowColor = f.glow; g.shadowBlur = (30) * renderQuality.ratio; }
          try { g.drawImage(im, -w, -h / 2, w, h); } catch (e) { /* */ }
          g.restore(); return true;
        }
        const sc = k < 0.18 ? 0.55 + k / 0.18 * 0.53 : k < 0.3 ? 1.08 - (k - 0.18) / 0.12 * 0.08 : 1;
        const w = f.w * sc, h = w * im.naturalHeight / im.naturalWidth * (f.sy || 1), y = f.y - (f.rise || 0) * k;
        g.save(); g.globalAlpha = (f.a || 1) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
        if (f.glow) { g.shadowColor = f.glow; g.shadowBlur = (26) * renderQuality.ratio; }
        g.drawImage(im, f.x - w / 2, f.bottom ? y - h : y - h / 2, w, h); g.restore(); return true;
      });
      BV.projs = BV.projs.filter(p => { const k = (clock.t - p.t0) / p.ms; if (k >= 1) return false; drawProj(p, k); return true; });
      BV.fx = BV.fx.filter(f => {
        const k = (clock.t - f.t0) / f.ms; if (k >= 1) return false;
        g.globalAlpha = 1 - k;
        if (f.ring) { g.strokeStyle = f.color; g.lineWidth = 6 * (1 - k) + 1; g.beginPath(); g.arc(f.x, f.y, f.R * k, 0, 7); g.stroke(); }
        else { const dt = clock.t - f.t0; g.fillStyle = f.color; g.beginPath(); g.arc(f.x + f.vx * dt, f.y + f.vy * dt + 0.0004 * dt * dt, f.r * (1 - k * 0.6), 0, 7); g.fill(); }
        g.globalAlpha = 1; return true;
      });
      list.forEach(d => { if (d.alive && d.alpha >= .99) drawBars(d); });
      BV.floats = BV.floats.filter(f => {
        const k = (clock.t - f.t0) / 950; if (k >= 1) return false;
        const pop = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(0.1, (k - 0.15));
        g.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; g.font = '900 ' + Math.round(f.size * pop) + 'px ' + UIFONT; g.textAlign = 'center';
        g.lineWidth = 6; g.strokeStyle = '#3a2414'; g.strokeText(f.text, f.x, f.y - k * 60); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y - k * 60); g.globalAlpha = 1; return true;
      });
      if (BV.banner) {                                      // крупная надпись события («Волна 7», «В бой вступает запас»)
        const k = (clock.t - BV.banner.t0) / BV.banner.ms;
        if (k >= 1) BV.banner = null; else {
          g.save(); g.globalAlpha = k < 0.15 ? k / 0.15 : k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1; g.textAlign = 'center'; g.lineJoin = 'round';
          g.font = '900 68px ' + UIFONT; g.lineWidth = 12; g.strokeStyle = '#3a2414'; g.strokeText(BV.banner.text, W * 0.5, H * 0.3); g.fillStyle = BV.banner.color || '#ffe9a8'; g.fillText(BV.banner.text, W * 0.5, H * 0.3);
          if (BV.banner.sub) { g.font = '800 30px ' + UIFONT; g.lineWidth = 8; g.strokeText(BV.banner.sub, W * 0.5, H * 0.3 + 46); g.fillStyle = '#fff'; g.fillText(BV.banner.sub, W * 0.5, H * 0.3 + 46); }
          g.restore();
        }
      }
      // передний план локации — поверх бойцов и эффектов
      drawFgParts(g, false);
    }
  }

  /* ---------- Запуск ---------- */
  let zoom = 1, panX = 0, panY = 0;
  let renderQuality = null;
  function viewBox() {
    const vv = window.visualViewport;
    return {
      w: vv ? vv.width : window.innerWidth,
      h: vv ? vv.height : window.innerHeight,
      ox: vv ? vv.offsetLeft : 0,
      oy: vv ? vv.offsetTop : 0
    };
  }
  function fit() {
    const st = $('#stage'); if (!st) return;
    const v = viewBox();
    // Не поворачиваем автоматически — это вызывает дёрганье на мобильных
    const viewW = v.w, viewH = v.h;
    const baseK = Math.min(viewW / W, viewH / H);
    const k = baseK * zoom;
    st.classList.toggle('compact-bio', k < 0.36);
    if(renderQuality&&Number.isFinite(k)&&k>0){
      const nav=window.navigator;
      renderQuality.request({
        screenScale:k,dpr:window.devicePixelRatio,viewportScale:window.visualViewport?.scale,
        mobile:!!(window.Capacitor?.isNativePlatform?.()||window.matchMedia?.('(pointer: coarse)')?.matches),
        memory:nav?.deviceMemory,cores:nav?.hardwareConcurrency
      });
    }

    if (!window.MBVkUi || !MBVkUi.fitStage(st, v, W, H, k, panX, panY)) {
      st.style.zoom = '';
      st.style.transformOrigin = 'center center';
      st.style.left = (v.ox + v.w / 2) + 'px';
      st.style.top = (v.oy + v.h / 2) + 'px';
      st.style.transform = 'translate(calc(-50% + ' + panX + 'px), calc(-50% + ' + panY + 'px)) scale(' + k + ')';
    }
    // Подсказка о повороте только если сильно портрет и игра не влезает
    let hint = document.getElementById('rot-hint');
    const isPortrait = v.h > v.w * 1.3;
    if (isPortrait && k < 0.5) {
      if (!hint) {
        hint = document.createElement('div');
        hint.id = 'rot-hint';
        hint.innerHTML = '↻ Поверните телефон горизонтально';
        hint.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.7);color:#fff;padding:8px 16px;border-radius:8px;z-index:999;font-size:14px;';
        document.body.appendChild(hint);
      }
      hint.style.display = 'block';
    } else if (hint) hint.style.display = 'none';
  }
  function clampPan() {
    // Ограничиваем pan так, чтобы форма не улетала полностью с экрана
    const maxPan = (zoom - 1) * 280; // чем больше zoom, тем больше можно сдвинуть
    panX = Math.max(-maxPan, Math.min(maxPan, panX));
    panY = Math.max(-maxPan, Math.min(maxPan, panY));
    if (zoom <= 1.01) { panX = 0; panY = 0; }
  }
  function clampZoom() {
    zoom = Math.max(1, Math.min(3, zoom));
    clampPan();
  }
  function setupPinch() {
    let startDist = 0, startZoom = 1;
    let panStartX = 0, panStartY = 0, lastX = 0, lastY = 0, panning = false;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    document.addEventListener('touchstart', e => {
      if (e.touches.length === 2) {
        startDist = dist(e.touches);
        startZoom = zoom;
        panning = false;
        e.preventDefault();
      } else if (e.touches.length === 1 && zoom > 1.05) {
        // Однопальцевый pan только когда уже увеличено
        panning = true;
        lastX = e.touches[0].clientX;
        lastY = e.touches[0].clientY;
        panStartX = panX;
        panStartY = panY;
      }
    }, { passive: false });
    document.addEventListener('touchmove', e => {
      if (e.touches.length === 2 && startDist) {
        const d = dist(e.touches);
        zoom = startZoom * (d / startDist);
        clampZoom();
        fit();
        e.preventDefault();
      } else if (e.touches.length === 1 && panning && zoom > 1.05) {
        const t = e.touches[0];
        panX = panStartX + (t.clientX - lastX);
        panY = panStartY + (t.clientY - lastY);
        clampPan();
        fit();
        e.preventDefault();
      }
    }, { passive: false });
    document.addEventListener('touchend', e => {
      if (e.touches.length < 2) startDist = 0;
      if (e.touches.length === 0) panning = false;
    });
    document.addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoom *= e.deltaY < 0 ? 1.08 : 0.92;
      clampZoom();
      fit();
    }, { passive: false });
  }
  // VK Games: при сворачивании/закрытии игры звук должен замолкать (правило площадки)
  const audioLifecycle=MBExperience.lifecycle(hidden=>{MUSIC.setSuspended(hidden);SFX.setSuspended(hidden);},{document:document.hidden,vk:!!window.VKG?.viewHidden});
  const syncAudioVisibility=()=>audioLifecycle.set('document',!!document.hidden||document.visibilityState==='hidden');
  if(audioLifecycle.isHidden()){MUSIC.setSuspended(true);SFX.setSuspended(true);}
  document.addEventListener('visibilitychange',syncAudioVisibility);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){nyTick();nyRefreshClock(true);}});
  window.addEventListener('pagehide',()=>audioLifecycle.set('page',true));
  window.addEventListener('pageshow',()=>{syncAudioVisibility();audioLifecycle.set('page',false);});
  document.addEventListener('freeze',()=>audioLifecycle.set('freeze',true));
  document.addEventListener('resume',()=>{syncAudioVisibility();audioLifecycle.set('freeze',false);});
  if(window.VKG?.active){
    VKG.onHide=()=>audioLifecycle.set('vk',true);
    VKG.onShow=()=>{syncAudioVisibility();audioLifecycle.set('vk',false);};
  }
  window.addEventListener('load', async function () {
    cv = $('#cv'); g = cv.getContext('2d'); ui = $('#ui'); modal = $('#modal');
    renderQuality = window.MBCanvasQuality.create(cv,g);
    setupPinch();
    fit();
    let fitTimer = 0;
    const fitSoon = () => { if (fitTimer) return; fitTimer = setTimeout(() => { fitTimer = 0; fit(); }, 200); };
    window.addEventListener('resize', fitSoon);
    window.addEventListener('mb-vkp-ui-change', fit);
    window.addEventListener('pageshow', fitSoon);
    window.addEventListener('orientationchange', () => { setTimeout(fit, 100); setTimeout(fit, 400); });
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', fitSoon);
    }
    let lastUiTap = 0;
    const onUiTap = e => {
      if (!e.target.closest('[data-act]')) return;
      const now = Date.now();
      if (now - lastUiTap < 250) return;
      lastUiTap = now;
      onClick(e);
    };
    $('#stage').addEventListener('click', onUiTap);
    $('#stage').addEventListener('pointerup', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') onUiTap(e); });
cv.addEventListener('click', onCanvas); cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('wheel', onWheel, { passive: false });
    const pkb = window.PKBAUTH;
    if (pkb && pkb.expected) {
      const authLoading=window.MBLoadingArt.show(ui,'startup','');
      authLoading.label.textContent='Подключение к аккаунту Пикабу…';
      await pkb.ready;
      if (!pkb.key && !pkb.guest) {
        ui.innerHTML = '<div class="loading"><div class="load-label">Не удалось подтвердить аккаунт Пикабу. Прогресс не изменён. <button id="pkbRetry">Повторить</button></div></div>';
        $('#pkbRetry').onclick = () => location.reload(); return;
      }
    }
    // Do not load/attach local progress under a different authenticated VK Play identity.
    if(!pkb?.expected && window.VKP){
      await window.VKP.ready;
      if(window.VKP.active && window.VKP.loginStatus>0 && !window.VKP.key){
        vkIdentityChanged=true;
        sessionNotice('Подключение к VK Play','Не удалось подтвердить аккаунт. Прогресс не изменён.',()=>location.reload(),'Повторить');
        return;
      }
    }
    save = loadSave();
    if(!pkb?.expected && window.VKP?.key){
      try{
        save=await MB.net.prepareVkPlayAccount(save,{
          backup:(id,snapshot)=>{
            const key=SAVE_KEY+'_vkplay_backup_'+id;
            const prior=localStorage.getItem(key), raw=JSON.stringify(snapshot);
            if(prior&&prior!==raw)localStorage.setItem(key+'_'+Date.now(),prior);
            localStorage.setItem(key,raw);
          },
          readBackup:id=>{try{return normalizeLoaded(JSON.parse(localStorage.getItem(SAVE_KEY+'_vkplay_backup_'+id)));}catch(e){return null;}},
          fresh:()=>MBExperience.newGuidedSave(MB),
          normalize:normalizeLoaded
        });
      }catch(e){
        vkIdentityChanged=true;
        sessionNotice('Облачное сохранение VK Play','Не удалось безопасно загрузить аккаунт. Старое сохранение не изменено.',()=>location.reload(),'Повторить');
        return;
      }
    }
    // A delayed SDK reply or account change must stop gameplay/network writes rather than relabel a save.
    const checkVkIdentity=()=>{
      if(pkb?.expected || !window.VKP?.key || !save?.playerId || save.playerId===window.VKP.playerId)return;
      vkIdentityChanged=true;clearTimeout(persistTimer);persistTimer=0;MB.net?.stopSessionNetwork?.();
      sessionNotice('Аккаунт VK Play изменился','Чтобы не смешивать прогресс разных аккаунтов, откройте игру заново.',()=>location.reload(),'Загрузить аккаунт');
    };
    window.addEventListener('mb-vkp-authenticated',checkVkIdentity);
    checkVkIdentity();
    if(vkIdentityChanged)return;
    if (pkb && pkb.key && save.playerId && save.playerId !== pkb.id) {
      try { localStorage.setItem(SAVE_KEY + '_backup_' + save.playerId, JSON.stringify(save)); } catch(e) { ui.textContent='Не удалось создать резервную копию. Перезагрузите игру.'; return; }
      save = MBExperience.newGuidedSave(MB);
    }
    if (pkb && pkb.key) {
      save.playerId=pkb.id; save.cloudKey=pkb.key; save.authSource='platform'; save.authVerified=true;
    }
    if(!await prepareActiveSession())return;
    if(sessionPilot()&&!await recoverIceRun())return;
    if (pkb && pkb.key && !sessionPilot()) {
      try {
        const remote = await MB.net.cloud.fetchByCode(MB.net.cloud.recoveryCode(save));
        if (remote.remote.found) {
          const r=remote.remote.data;
          const pts=x=>x.ev && x.ev.id===MB.EVENT.id ? (+x.ev.pts||0) : 0;
          if ((Number(r._pikabuCreditRev)||0)>(Number(save._pikabuCreditRev)||0) || (Number(r._yooCreditRev)||0)>(Number(save._yooCreditRev)||0) || (Number(r._newYear2027)||0)>(Number(save._newYear2027)||0) || pts(r)>pts(save) || (pts(r)===pts(save) && (MB.net.cloud.progressScore(r)>MB.net.cloud.progressScore(save) || (MB.net.cloud.progressScore(r)===MB.net.cloud.progressScore(save) && remote.remote.updatedAt >= (save._ts||0))))) {
            try {localStorage.setItem(SAVE_KEY+'_backup',JSON.stringify(save));} catch(e){}
            save=normalizeLoaded(r); save.playerId=pkb.id; save.cloudKey=pkb.key; save.authSource='platform'; save.authVerified=true;
          }
        }
      } catch(e) { save=undefined; ui.innerHTML='<div class="loading"><div class="load-label">Не удалось загрузить облачное сохранение. <button id="pkbRetry">Повторить</button></div></div>'; $('#pkbRetry').onclick=()=>location.reload(); return; }
    }
    syncSkins();
    // SDK-хранилище площадки: подхватываем более продвинутое сохранение (асинхронно, без блокировки запуска)
    if (!sessionPilot() && !(pkb && pkb.key)) cloudSaveGet().then(remote => {
      try {
        if (remote && remote.v === 1 && Number(remote._newYear2027||0)>=Number(save._newYear2027||0) && MB.net && MB.net.cloud && MB.net.cloud.progressScore(remote) > MB.net.cloud.progressScore(save)) handleCloudRestore({ data: remote });
      } catch (e) { /* */ }
    });
    save._ts = Date.now();
    const sessionStart = Date.now();
    const sendAnalytics = (event, extra) => {
      const cfg = window.MB_NET_CONFIG || {};
      const api = (cfg.apiUrl || '').replace(/\/$/, '');
      if (!api || !save || !save.playerId) return;
      const payload = {
        playerId: save.playerId,
        name: save.name || '',
        event: event,
        level: MB.accountLevel(save),
        power: MB.accountPower(save),
        sessionMs: Date.now() - sessionStart,
        extra: extra || null
      };
      fetch(api + '/analytics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => {});
    };
    setTimeout(() => sendAnalytics('login'), 2000);
    window.addEventListener('beforeunload', () => {
      const cfg = window.MB_NET_CONFIG || {};
      const api = (cfg.apiUrl || '').replace(/\/$/, '');
      if (!api || !save || !save.playerId) return;
      navigator.sendBeacon(api + '/analytics', JSON.stringify({
        playerId: save.playerId,
        name: save.name || '',
        event: 'logout',
        level: MB.accountLevel(save),
        power: MB.accountPower(save),
        sessionMs: Date.now() - sessionStart
      }));
    });
    if (save.musicVol == null) save.musicVol = save.musicMuted ? 0 : 0.3;
    if (save.sfxVol == null) save.sfxVol = 0.2;
    if (save.sfxMuted == null) save.sfxMuted = false;
    if (save.lang !== 'en' && save.lang !== 'ru') save.lang = 'ru';
    I18N.setLang(save.lang);
    MUSIC.setVolume(save.musicVol);
    MUSIC.setMuted(!!save.musicMuted || save.musicVol <= 0);
    SFX.setVolume(save.sfxVol);
    SFX.setMuted(!!save.sfxMuted);
    ['pointerdown', 'keydown'].forEach(evName => window.addEventListener(evName, () => MUSIC.resumeOnGesture(), { once: true })); if (MB.net && typeof MB.net.attachContext === 'function') MB.net.attachContext(save, persist);
    if (DEV_DEBUG && (['#nointro', '#battle', '#heroes', '#coliseum', '#clans', '#clanhall', '#lair'].indexOf(location.hash) >= 0 || location.hash.indexOf('#fgeditor') === 0)) { save.seenIntro = true; const w = MB.weekInfo(new Date()); save.daily = { week: w.week, claimed: [true, true, true, true, true, true, true] }; }
    // 1) Сначала показываем экран загрузки и ждём его картинку — только потом ART.load
    // No translation pass over the already-localized loader: it would replace its DOM nodes.
    const loadingScreen=window.MBLoadingArt.show(ui,'startup','');
    syncGuideStage();
    // Account-specific notice; its independent storage is never part of save/cloud writes.
    window.MBNewYearAnnouncement?.install({
      getApiUrl:()=>MB.net.config.apiUrl,
      getContext:()=>{
        if(!gameAssetsReady||!save?.playerId||!netOn()||sessionBlocked())return null;
        const id=save.playerId,pk=window.PKBAUTH;
        if(pk?.expected&&!pk.guest&&(!pk.key||pk.id!==id))return null;
        const key=(pk?.id===id&&pk.key)||(/^vkp_/.test(id)&&window.VKP?.key)||(/^vk_/.test(id)&&window.VKG?.key)||save.cloudKey;
        if(!key)return null;
        const canShow=scene.mode==='hub'&&!BV&&!document.hidden&&!!save.name&&
          (save.seenIntro||window.MBTutorial?.isDone())&&!document.querySelector('#tutorial-overlay.on')&&
          !modal.classList.contains('on')&&!trainingStarting&&!pkbBillingBusy;
        return {id,key,canShow};
      }
    });
    const startAssetLoad = () => {
      // аккаунт VK Play (если открыты на платформе) должен быть известен до привязки облака и рейтинга
      Promise.all([window.VKP ? window.VKP.ready : null, window.VKG ? window.VKG.ready : null, window.PKBAUTH ? window.PKBAUTH.ready : null]).then(() => {
        checkVkIdentity();if(vkIdentityChanged)return;
        if (MB.net && typeof MB.net.attachContext === 'function') MB.net.attachContext(save, persist);
        bootNetwork();
        vkpClaimPending();
      });
      const topCh = (typeof MB.topChapter === 'function') ? MB.topChapter(save) : 1;
      ART.load(p => window.MBLoadingArt.update(loadingScreen,p), { unlocked: save.unlocked || ['viking', 'knight'], topChapter: Math.max(1, topCh || 1) }).then(() => {
        gameAssetsReady = true; showHub(); resumeTrainingPrep(); pcResumeReveal(); requestAnimationFrame(frame);
        if(iceRecoveryMessage){toast(iceRecoveryMessage);iceRecoveryMessage='';}
        if (window.PikabuSDK && typeof window.PikabuSDK.gameStarted === 'function') {
          window.PikabuSDK.gameStarted();
        }
        if(!DEV_DEBUG)return;
        if (location.hash === '#battle') { save.seenIntro = true; openPrep({ type: 'stage', ch: 1, st: 1 }); ACT.fight(); }
        else if (location.hash === '#heroes') { save.seenIntro = true; showHeroes(save.unlocked[0] || MB.HERO_ORDER[0]); }
        else if (location.hash === '#coliseum') { save.seenIntro = true; save.name = save.name || 'Тестер'; save.bosses[MB.COLISEUM.needBoss] = true; const hk = save.unlocked[0] || MB.HERO_ORDER[0]; save.unlocked = MB.HERO_ORDER.slice(); save.heroes[hk].lvl = Math.max(save.heroes[hk].lvl, MB.COLISEUM.needLvl); closeModal(); showColiseum(); }
        else if (location.hash === '#clans') { save.seenIntro = true; showClans(); }
        else if (location.hash === '#clanhall') { save.seenIntro = true; save.name = save.name || 'Тестер'; save.clan = save.clan || MB.mkClan(save, 'Тестовый клан', true, 3); closeModal(); showClanHall(); }
        else if (location.hash === '#lair') { save.seenIntro = true; showLair(); }
        else if (location.hash.indexOf('#fgeditor') === 0) { save.seenIntro = true; showFgEditor(location.hash.split('-')[1] || 'fon_polyana'); }
      });
    };
    window.MBLoadingArt.waitForArt(loadingScreen,2000).then(startAssetLoad);
  });
  MB.lang = () => I18N.lang;                                   // язык интерфейса для обучения (tutorial.js)
  if(DEV_DEBUG) MB.debug = { get save() { return save; }, set save(s) { save = s; persist(); }, hub: showHub, get bv() { return BV; }, clock: clock };
})();