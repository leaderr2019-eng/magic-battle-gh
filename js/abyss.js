(function(root){
  'use strict';
  const MB=typeof module==='object'&&module.exports?require('./core.js'):root.MB;
  const DAY=86400000,HOUR=3600000;
  const LAUNCH_AT=Date.UTC(2026,11,31,21);
  let anchor=0,stamp=0;
  function sync(t){if(Number.isFinite(t)){anchor=t;stamp=performance.now();}}
  const nowUtc=()=>anchor?anchor+Math.floor(performance.now()-stamp):0;
  const launchLocked=(now=nowUtc())=>!!LAUNCH_AT&&now<LAUNCH_AT;
  const assertLaunched=(now=nowUtc())=>{if(launchLocked(now))throw Error('launch_locked');};
  // First season starts on Moscow New Year (21:00 UTC Dec 31).
  // Treat its initial three hours as Jan 1; future UTC resets are unchanged.
  const calendarNow=now=>LAUNCH_AT&&now>=LAUNCH_AT&&now<Date.UTC(2027,0,1)?Date.UTC(2027,0,1):now;
  const MAX=100, PAID_PRICE=20, PAID_LIMIT=10, TITLE='Покоритель Бездны';
  const BLESS=[
    {id:'atk',name:'Пламя глубин',desc:'+10% к атаке',icon:'s_atk',n:.10},
    {id:'hp',name:'Сердце камня',desc:'+15% к здоровью',icon:'s_hp',n:.15},
    {id:'crit',name:'Клык тьмы',desc:'+20 п.п. к критическому урону',icon:'s_critdmg',n:.20},
    {id:'pet',name:'Эхо стихий',desc:'+15% к силе питомца',icon:'pet',n:.15},
    {id:'heal',name:'Живой кристалл',desc:'+15% к лечению и щитам',icon:'s_sup',n:.15},
    {id:'dot',name:'Проклятие Бездны',desc:'+15% к урону горения и яда',icon:'s_spec',n:.15}
  ];
  const REWARDS={
  "1": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "2": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "3": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "4": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "5": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "6": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "7": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "8": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "9": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "10": {
    "gems": 10,
    "energy": 10,
    "r": 2,
    "name": "10 изумрудов · 10 эл. энергии · Редкое снаряжение",
    "icon": "ui/chest_silver.webp"
  },
  "11": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "12": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "13": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "14": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "15": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "16": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "17": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "18": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "19": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "20": {
    "gems": 15,
    "energy": 10,
    "r": 2,
    "name": "15 изумрудов · 10 эл. энергии · Редкое снаряжение",
    "icon": "ui/chest_silver.webp"
  },
  "21": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "22": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "23": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "24": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "25": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "26": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "27": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "28": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "29": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "30": {
    "gems": 20,
    "energy": 20,
    "r": 2,
    "name": "20 изумрудов · 20 эл. энергии · Редкое снаряжение",
    "icon": "ui/chest_silver.webp"
  },
  "31": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "32": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "33": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "34": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "35": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "36": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "37": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "38": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "39": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "40": {
    "gems": 25,
    "energy": 20,
    "r": 2,
    "name": "25 изумрудов · 20 эл. энергии · Редкое снаряжение",
    "icon": "ui/chest_silver.webp"
  },
  "41": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "42": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "43": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "44": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "45": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "46": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "47": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "48": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "49": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "50": {
    "gems": 30,
    "energy": 30,
    "r": 3,
    "name": "30 изумрудов · 30 эл. энергии · Эпическое снаряжение",
    "icon": "ui/chest_legend.webp"
  },
  "51": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "52": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "53": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "54": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "55": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "56": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "57": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "58": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "59": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "60": {
    "gems": 35,
    "energy": 30,
    "r": 3,
    "name": "35 изумрудов · 30 эл. энергии · Эпическое снаряжение",
    "icon": "ui/chest_legend.webp"
  },
  "61": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "62": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "63": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "64": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "65": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "66": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "67": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "68": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "69": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "70": {
    "gems": 40,
    "energy": 40,
    "r": 3,
    "name": "40 изумрудов · 40 эл. энергии · Эпическое снаряжение",
    "icon": "ui/chest_legend.webp"
  },
  "71": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "72": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "73": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "74": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "75": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "76": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "77": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "78": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "79": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "80": {
    "gems": 45,
    "energy": 40,
    "r": 3,
    "name": "45 изумрудов · 40 эл. энергии · Эпическое снаряжение",
    "icon": "ui/chest_legend.webp"
  },
  "81": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "82": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "83": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "84": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "85": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "86": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "87": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "88": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "89": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "90": {
    "gems": 50,
    "energy": 50,
    "r": 4,
    "name": "50 изумрудов · 50 эл. энергии · Легендарное снаряжение",
    "icon": "ui/chest_gold.webp"
  },
  "91": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "92": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "93": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "94": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "95": {
    "gems": 5,
    "energy": 10,
    "name": "5 изумрудов · 10 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "96": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "97": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "98": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "99": {
    "energy": 5,
    "name": "5 эл. энергии",
    "icon": "pets/energy.webp"
  },
  "100": {
    "gems": 100,
    "energy": 100,
    "r": 4,
    "title": true,
    "name": "100 изумрудов · 100 эл. энергии · Легендарное снаряжение · Покоритель Бездны",
    "icon": "ui/chest_gold.webp"
  }
};
  const ZONES=['Врата Бездны','Забытые тоннели','Пещеры шёпота','Кристальный разлом','Логово теней','Затерянные катакомбы','Ледяное ущелье','Обитель драконов','Предел проклятых','Сердце Бездны'];
  const BOSS=['abyss_archon','abyss_archon','abyss_rift','abyss_archon','abyss_rift','abyss_archon','abyss_rift','abyss_archon','abyss_archon','abyss_rift'];
  const CAVES=[['abyss_hound','abyss_guardian'],['abyss_hound','abyss_eater','abyss_guardian'],['abyss_whisper','abyss_hound','abyss_eater'],['abyss_guardian','abyss_whisper','abyss_eater'],['abyss_hound','abyss_whisper','abyss_eater'],['abyss_eater','abyss_guardian','abyss_whisper'],['abyss_guardian','abyss_hound','abyss_whisper'],['abyss_whisper','abyss_eater','abyss_guardian'],['abyss_eater','abyss_whisper','abyss_hound'],['abyss_guardian','abyss_whisper','abyss_hound','abyss_eater']];
  const CORRUPTED=["abyss_goblin","abyss_imp","abyss_kobold","abyss_mosquito","abyss_rat","abyss_shard","abyss_spider","abyss_trollkid","abyss_yeti","abyss_bear","abyss_beetle","abyss_frog","abyss_hedgehog"];
  const zone=d=>Math.min(9,Math.max(0,Math.floor((d-1)/10)));
  // Calendar month and day boundaries are explicit UTC (ads in the older
  // game currently use 03:00 UTC; Abyss deliberately uses 00:00 UTC).
  const season=(now=nowUtc())=>{const n=new Date(calendarNow(now));return n.getUTCFullYear()*12+n.getUTCMonth();};
  const end=(now=nowUtc())=>{const n=new Date(calendarNow(now));return Date.UTC(n.getUTCFullYear(),n.getUTCMonth()+1,1);};
  const lockAt=(now=nowUtc())=>end(now)-HOUR;
  const startLocked=(now=nowUtc())=>launchLocked(now)||now>=lockAt(now);
  const dayKey=(now=nowUtc())=>new Date(calendarNow(now)).toISOString().slice(0,10);
  const nextAttempt=(now=nowUtc())=>{const n=new Date(calendarNow(now));return Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()+1);};
  function state(s,now=nowUtc()){
    const n=season(now);let st=s._abyss;
    if(st?.title)s._abyssTitle=true; // Permanent earned achievement, independent of monthly progress.
    if(st&&!st.calendar&&Number.isFinite(st.reachedAt)&&st.reachedAt>0&&season(st.reachedAt)===n){
      st.season=n;st.calendar=1;st.run=null;st.attemptDay=st.attemptDay||'';
    }
    if(!st||st.season!==n||st.calendar!==1){
      preserveRunChests(s,st);
      st=s._abyss={calendar:1,season:n,depth:0,bless:[],pending:0,team:st?.team||[],reachedAt:0,title:false,attemptDay:'',run:null};
    }
    return st;
  }
  function attempts(s,now=nowUtc()){
    if(launchLocked(now))return 0;
    const st=state(s,now);return st.attemptDay!==dayKey(now)?1:0;
  }
  const infectionRate=d=>d>=51?.10:.05;
  // Current run is independent of the seasonal record. Legacy active checkpoints
  // (without a separate cursor) can still be recovered without losing rewards.
  const debugStart=()=>1;
  const runDepth=st=>st.run?(st.run.depth??st.depth):debugStart(st)-1;
  const activeBlessings=st=>st.run?(st.run.bless??st.bless):debugStart(st)>1?st.bless:[];
  const pendingBlessing=st=>st.run?(st.run.pending??st.pending):0;
  function paidLeft(s,now=nowUtc()){
    const st=state(s,now);return PAID_LIMIT-(st.paidDay===dayKey(now)?Math.min(PAID_LIMIT,Math.max(0,Number(st.paidUsed)||0)):0);
  }
  const copy=x=>JSON.parse(JSON.stringify(x));
  // Presentation only: an unopened animation never owns or grants the reward.
  // Stored beside the inventory in the same atomic wave commit.
  function queueChest(s,st,r,depth,item){
    if(!item||!r?.id)return;
    const id=String(st.season)+':'+r.id+':'+depth;
    const queue=s._abyssChestQueue||(s._abyssChestQueue=[]);
    if(!queue.some(x=>x.id===id))queue.push({id,season:st.season,runId:r.id,depth,item:copy(item)});
  }
  function preserveRunChests(s,st,r=st?.run){
    // Compatibility with a run saved in the preceding local build.
    const items=r?.summary?.items;if(!items?.length)return;
    let i=0;
    for(let d=r.rewardStartDepth??r.startDepth;d<=(r.depth??st.depth)&&i<items.length;d++)
      if(REWARDS[d]?.r!=null)queueChest(s,st,r,d,items[i++]);
  }
  function pendingChests(s,now=nowUtc()){
    const st=state(s,now);
    return copy((s._abyssChestQueue||[]).filter(x=>x.season!==st.season||x.runId!==st.run?.id));
  }
  function runRng(seed){
    let a=seed>>>0;
    const fn=()=>{a=(a+0x6D2B79F5)>>>0;let x=Math.imul(a^(a>>>15),a|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};
    fn.state=()=>a;return fn;
  }
  function recoverable(s,now=nowUtc()){
    if(launchLocked(now))return false;
    const st=state(s,now),r=st.run,c=r?.checkpoint;
    return !!(c?.version===1&&c.ctx?.runId===r.id&&c.ctx.season===st.season&&
      (c.phase==='battle'&&c.ctx.depth===runDepth(st)+1||c.phase==='between'&&c.ctx.depth===runDepth(st)&&c.battle?.result==='win'));
  }
  function restore(s,now=nowUtc()){
    if(!recoverable(s,now))throw Error('no_checkpoint');
    const r=state(s,now).run,c=r.checkpoint,b=copy(c.battle);
    b.rng=runRng(c.rng);b.abyssInfection=infectionRate(c.ctx.depth);
    for(const u of b.units){
      const def=u.side==='hero'?MB.HEROES[u.key]:(MB.ENEMIES[u.key]||MB.BOSSES[u.key]);
      if(!def)throw Error('invalid_checkpoint');
      u.def0=def;if(u.side==='hero')u.skills=def.skills;
    }
    return {ctx:copy(c.ctx),b,turn:c.turn,phase:c.phase,summary:copy(r.summary),reward:c.reward||null};
  }
  const available=(s,k)=>s.unlocked.includes(k)&&!!s.heroes[k]&&!(s._expedition?.slots||[]).some(x=>x?.heroes?.includes(k));
  function team(s,now=nowUtc()){
    const st=state(s,now), list=(st.team.length?st.team:s.team).filter(k=>available(s,k));
    return [...new Set(list)].slice(0,3);
  }
  function chooseTeam(s,keys,now=nowUtc()){
    assertLaunched(now);
    if(!Array.isArray(keys)||keys.length<1||keys.length>3||new Set(keys).size!==keys.length||keys.some(k=>!available(s,k)))throw Error('team');
    state(s,now).team=keys.slice();
  }
  function defaultEnemies(d){
    if(!Number.isInteger(d)||d<1||d>MAX)throw Error('depth');
    const z=zone(d),c=CAVES[z],L=2+Math.ceil(d*.70),scale=1+(d-1)*.003;
    const mob=(i,l=L)=>({type:c[(d+i)%c.length],lvl:Math.max(1,l),statScale:scale});
    if(d%10===0)return [{type:BOSS[z],lvl:L+2,boss:true,statScale:scale*1.12},mob(0,L-2),mob(1,L-2)];
    const formation=Array.from({length:d===1?1:d<=4?2:3},(_,i)=>({...mob(i),elite:d>=15&&i===0&&d%5===4}));
    // One corrupted goblin in selected ordinary encounters. Keep enemy count, slots and boss waves.
    const variantSlot=[2,3,6,8].indexOf(d%10);
    if(variantSlot>=0)formation[formation.length-1].type=CORRUPTED[(z*4+variantSlot)%CORRUPTED.length];
    return formation;
  }
  const rosterKeys=Object.keys({...MB.ENEMIES,...MB.BOSSES}).filter(k=>k.startsWith('abyss_'));
  function cleanRoster(data){
    if(!data||data.version!==1||!data.levels||typeof data.levels!=='object'||Array.isArray(data.levels))throw Error('Неверный формат');
    const levels={};
    for(const [k,v] of Object.entries(data.levels)){
      if(!/^[1-9]\d*$/.test(k)||+k>MAX||!Array.isArray(v)||v.length<1||v.length>3||v.some(x=>!rosterKeys.includes(x)))throw Error('Некорректная глубина '+k);
      levels[k]=v.slice();
    }return {version:1,levels};
  }
  function rosterEnemies(d){
    const base=defaultEnemies(d);
    let config;try{config=cleanRoster(root.MB_ABYSS_LEVEL_SETTINGS||{version:1,levels:{}});}catch{return base;}
    const list=config.levels[d];if(!list)return base;
    const L=2+Math.ceil(d*.70),scale=1+(d-1)*.003;
    return list.map((type,i)=>{const boss=!!MB.BOSSES[type];const old=base[i];
      if(old&&old.type===type)return {...old};
      return {type,lvl:boss?L+2:(d%10===0?Math.max(1,L-2):L),statScale:scale*(boss?1.12:1),boss,elite:!boss&&d%10!==0&&d>=15&&i===0&&d%5===4};
    });
  }
  // Use the effective Frost Assault wave power (including the existing 0.65
  // stat multiplier), not the nominal level alone. Keep only rising anchors
  // so lighter formations in the event do not create difficulty drops.
  const wavePower=Array.from({length:30},(_,i)=>MB.enemyPower(MB.eventWave(i+1,0)));
  const powerAnchors=[{depth:1,power:wavePower[0]},{depth:3,power:wavePower[0]}];
  for(let w=2;w<=30;w++){
    const power=wavePower[w-1];
    if(power>powerAnchors[powerAnchors.length-1].power)powerAnchors.push({depth:w*3,power});
  }
  function targetPower(d){
    if(!Number.isInteger(d)||d<1||d>MAX)throw Error('depth');
    if(d>90)return wavePower[29]*(100+4*(d-90))/100;
    for(let i=1;i<powerAnchors.length;i++){
      const a=powerAnchors[i-1],b=powerAnchors[i];
      if(d<=b.depth)return a.power+(b.power-a.power)*(d-a.depth)/(b.depth-a.depth);
    }
    return wavePower[29];
  }
  function enemies(d){
    const formation=rosterEnemies(d);
    // Retain original roles, relative boss weighting, elite status and
    // individual skills; use the corresponding Frost Assault level.
    const oldL=2+Math.ceil(d*.70);
    const wave=Math.max(1,Math.min(30,d/3));
    const level=MB.eventEnemyLvl(wave,0);
    const list=formation.map(e=>({...e,lvl:Math.max(1,level+e.lvl-oldL)}));
    // enemyPower includes unscaled speed, so subtract that constant before
    // deriving the shared HP/ATK/DEF multiplier for the whole formation.
    const speed=list.reduce((sum,e)=>sum+2*(MB.ENEMIES[e.type]||MB.BOSSES[e.type]).spd,0);
    const k=(targetPower(d)-speed)/(MB.enemyPower(list)-speed);
    return list.map(e=>({...e,statScale:e.statScale*k}));
  }
  const offers=(s,now=nowUtc())=>{
    const st=state(s,now),pending=pendingBlessing(st);if(!pending)return [];
    const i=((pending/5-1)*2+((st.season%6)+6)%6)%6;
    return [BLESS[i],BLESS[(i+1)%6],BLESS[(i+3)%6]];
  };
  const api={sync,nowUtc,LAUNCH_AT,launchLocked,startLocked,attempts,paidLeft,PAID_PRICE,PAID_LIMIT,runDepth,activeBlessings,pendingBlessing,recoverable,restore,pendingChests,dayKey,nextAttempt,MAX,TITLE,BLESS,REWARDS,ZONES,zone,season,end,state,available,team,chooseTeam,enemies,offers};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.MBAbyss=api;
})(typeof window==='object'?window:globalThis);
