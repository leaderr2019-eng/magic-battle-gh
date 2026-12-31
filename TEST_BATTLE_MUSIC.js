'use strict';
// Run the actual music controller, map transitions, result handler and battle startup
// using a virtual Audio API; no browser audio output required.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), MB=require('./js/core.js');
const src=fs.readFileSync(__dirname+'/js/ui.js','utf8');
const parts=[
  ['const MUSIC = (function () {','const SFX = (function () {'],
  ['function closeModal(startingBattle','let toastT ='],
  ['function chOpen(n)','/* ---------- Подготовка к бою ---------- */'],
  ['function showColiseum(continuingBattle','/* ---------- Кланы ---------- */'],
  ['function nextBattlePrep()','const ACT = {'],
  ['function startBattle(ctx)','function renderHud()']
];
const audio=[], timers=new Map();let seq=0,modalOn=false;
class FakeAudio{
  constructor(url){this.src=url;this.paused=true;this.currentTime=0;this.volume=0;this.playCount=0;this.pauseCount=0;audio.push(this);}
  play(){this.paused=false;this.playCount++;return undefined;}
  pause(){this.paused=true;this.pauseCount++;}
}
const ctx={
  MB,Audio:FakeAudio,save:MB.newSave(),scene:{mode:'menu',bg:'fon_menu'},BV:null,campCh:1,
  clock:{speed:1},ui:{innerHTML:''},modal:{innerHTML:'',classList:{contains:()=>modalOn,remove:()=>{modalOn=false;}}},
  SFX:{play(){}},ART:{url:k=>k,sprite:()=>({w:100,h:100}),skinScale:()=>1,idleLayout:require('./js/sprite-geometry').idleLayout},
  T:a=>a,t:a=>a,chapterLoc:n=>MB.CHAPTERS[n-1].name,topbar:()=>'',pt:()=>'',freeTotal:()=>0,guideHint:()=>'',applyUILang(){},heroLoc:k=>k,I18N:{lang:'ru'},
  prep:null,openPrep(p){ctx.prep=p;p.enemies=p.type==='col'?MB.coliseumFloor(p.f):MB.stageEnemies(p.ch,p.st);modalOn=true;},
  persist(){},now:()=>new Date(),preloadSkillIcons:(_units,onProgress)=>{onProgress?.(1);return Promise.resolve();},isBattleCleared:()=>true,
  window:{MBLoadingArt:{show:()=>({}),update(){},waitForBattleArt:(_screen,onProgress)=>{onProgress?.(1);return Promise.resolve();}}},
  sessionBlocked:()=>false,normalizeBattleSpeed:value=>[2,3].includes(Number(value))?Number(value):1,
  W:1280,H:720,HX:[.365,.255,.14],HY:[.695,.785,.875],DS:[.9,.95,1],
  BOSSPOS:{boss:[.8,.7,1],m:[[.7,.6,1],[.8,.8,1]]},LAYOUT:{},renderHud(){},battleLoop(){},
  setInterval(fn){const id=++seq;timers.set(id,fn);return id;},clearInterval:id=>timers.delete(id),
  setTimeout(){return 0;},clearTimeout(){},Date,Math,Promise
};
vm.createContext(ctx);
for(const [start,end] of parts){
  const a=src.indexOf(start),b=src.indexOf(end,a+start.length);
  assert(a>=0&&b>a,start);vm.runInContext(src.slice(a,b),ctx);
}
const run=q=>vm.runInContext(q,ctx);
const flush=()=>{for(let i=0;i<30;i++)for(const fn of [...timers.values()])fn();};
const [menu,battle]=audio;
function won(c){ctx.BV={ctx:c};ctx.scene={mode:'battle',bg:'fon_polyana'};modalOn=true;}
(async()=>{
  // Normal map: menu music, then real battle startup switches to battle music.
  run('showCampaign(1);openPrep({type:"stage",ch:1,st:1})');flush();
  assert(!menu.paused&&battle.paused);
  assert.equal(ctx.scene.nextBattlePrep,false);
  await run('startBattle(prep)');flush();assert(menu.paused&&!battle.paused);
  battle.currentTime=79.25;const originalPlays=battle.playCount, originalPauses=battle.pauseCount, menuPlays=menu.playCount;
  // Actual next-level action opens a preparation on the campaign map without changing sound.
  won({type:'stage',ch:1,st:1});run('nextBattlePrep()');flush();
  assert.equal(ctx.prep.st,2);assert.equal(ctx.scene.nextBattlePrep,true);
  assert.equal(menu.playCount,menuPlays);assert(!battle.paused&&menu.paused);
  assert.equal(battle.playCount,originalPlays);assert.equal(battle.pauseCount,originalPauses);assert.equal(battle.currentTime,79.25);
  // Choosing heroes reopens the prep and does not change anything.
  run('openPrep(prep)');flush();assert.equal(battle.playCount,originalPlays);
  // Start the next battle through actual startBattle: same Audio instance and position.
  await run('startBattle(prep)');flush();
  assert.equal(ctx.scene.mode,'battle');assert.equal(battle.playCount,originalPlays);
  assert.equal(battle.pauseCount,originalPauses);assert.equal(battle.currentTime,79.25);assert.equal(menu.playCount,menuPlays);
  // Close the preparation using the real X handler signature (dataset argument).
  won({type:'stage',ch:1,st:2});run('nextBattlePrep();closeModal({act:"close"})');flush();
  assert(!menu.paused&&battle.paused);assert.equal(ctx.scene.nextBattlePrep,false);
  run('openPrep({type:"stage",ch:1,st:2})');flush();assert(!menu.paused&&battle.paused);
  // Coliseum next arena uses the same uninterrupted behavior.
  run('MUSIC.sync("battle")');flush();battle.currentTime=44;const plays=battle.playCount;
  won({type:'col',ch:5,f:1});run('nextBattlePrep()');flush();
  assert.equal(ctx.prep.f,2);assert.equal(ctx.scene.nextBattlePrep,true);assert.equal(battle.playCount,plays);
  // App hide/restore preserves desired track, and close still switches to menu.
  run('MUSIC.setSuspended(true)');assert(menu.paused&&battle.paused);
  run('MUSIC.setSuspended(false)');flush();assert(menu.paused&&!battle.paused);assert.equal(battle.currentTime,44);
  run('closeModal();showColiseum()');flush();assert(!menu.paused&&battle.paused);
  // Muted transition does not play a new track; unmute correctly resumes battle.
  run('MUSIC.sync("battle");MUSIC.setMuted(true)');flush();
  won({type:'stage',ch:1,st:2});run('nextBattlePrep()');flush();assert(menu.paused&&battle.paused);
  run('MUSIC.setMuted(false)');flush();assert(menu.paused&&!battle.paused);
  run('closeModal()');flush();assert(!menu.paused&&battle.paused);
  assert(src.includes('nextstage: nextBattlePrep,'));
  console.log('PASS: actual music controller/navigation/startBattle, uninterrupted campaign and arena continuation, cancel restores menu, normal menu opens retain menu track, hidden/restore and mute semantics unchanged.');
})().catch(e=>{console.error(e);process.exitCode=1;});
