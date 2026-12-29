/* Node test of actual extracted UI functions with real game core and simulated
 * storage, clocks and DOM. Not a browser/WebView integration test. */
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const root=process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname,'..');
const MB=require(path.join(root,'js/core.js'));
const src=fs.readFileSync(path.join(root,'js/ui.js'),'utf8');
const clip=(a,b)=>{const i=src.indexOf(a), j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);};
const first={type:'stage',ch:1,st:1};
let blocked=false,raw,fail=false,starts=0,retries=0,energyDialogs=0,persisted=0,rejectStart=false,resolveStart;
let timers=new Map(),seq=0,modalOpen=false,notes=[];
const c=vm.createContext({
  sessionBlocked:()=>blocked,
  MB, console:{warn(){},log:console.log},save:MB.newSave(),BV:null,clock:{speed:1},
  SAVE_KEY:'save', localStorage:{setItem:(k,v)=>{if(fail)throw Error('quota');raw=v;}},
  Date,Math,JSON, window:{MBTutorial:{retryBattle(){retries++;}}}, now:()=>new Date(),
  persist(){persisted++;}, closeModal(){}, showCampaign(){}, openPrep(){retries++;}, toast:s=>notes.push(s),
  showEnergy(){energyDialogs++;}, T:(ru,en)=>ru, grantChest(ch,minR,fixed){const item=MB.rollItem(c.save,ch,minR,null,fixed);c.save.bag.push(item);return item;},
  heroLoc:k=>k, showResult(){c.results=(c.results||0)+1;}, SFX:{play(){}},
  startBattle(ctx){starts++;if(rejectStart)return Promise.reject(Error('load fail'));return new Promise(r=>resolveStart=r);},
  renderActions(){}, $:()=>null, document:{hidden:false},modal:{classList:{contains:()=>modalOpen}},
  setInterval(fn){const id=++seq;timers.set(id,fn);return id;},clearInterval(id){timers.delete(id);},
  setTimeout(fn){const id=++seq;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},
  skipVkPlayTutorial:()=>false, ART:{fx:()=>true,fxUrl:name=>'assets/fx/'+name+'.webp',FX_NAMES:['sk_viking_1']}, Image:class {constructor(){this.complete=false;}},
});
vm.runInContext(clip('  function persistTraining()','  // досохранение при закрытии вкладки')+
  clip('  function playerChoice(bv, u)','  async function battleLoop(bv)')+
  clip('  function dedicatedSkillIcon(','  const bossJournalKey')+
  clip('  async function finishBattle(bv)','  function showResult(bv'),c);
function run(code){return vm.runInContext(code,c);}
function reset(){c.save=MB.newSave();c.BV=null;raw=undefined;fail=false;rejectStart=false;timers.clear();run('trainingStarting=false');}
function launch(){c.ctx={...first};run('launchTraining(ctx)');}
function tick(n){for(let i=0;i<n;i++)for(const fn of [...timers.values()])fn();}
(async()=>{
reset();blocked=true;assert.throws(()=>run('persistTraining()'),/session_replaced/);assert.equal(raw,undefined);blocked=false;
reset();launch();assert.equal(c.save.energy.val,MB.ENERGY.max);assert.equal(JSON.parse(raw)._tutorialAttempt.id,c.ctx.trainingId);
const id=c.ctx.trainingId;launch();assert.equal(c.save.energy.val,MB.ENERGY.max);assert.equal(starts,1); // rapid double click
c.save=JSON.parse(raw);run('trainingStarting=false');launch();assert.equal(c.save.energy.val,MB.ENERGY.max);assert.equal(c.ctx.trainingId,id);assert.equal(starts,2);
run('settleTraining(ctx)');assert.equal(c.save._tutorialAttempt,undefined);assert.equal(JSON.parse(raw)._tutorialSettled,id);
assert.throws(()=>run('settleTraining(ctx)'));console.log('PASS reservation, duplicate click, reload, settlement/idempotency');
reset();c.save.energy.val=0;launch();assert.equal(energyDialogs,0);assert.equal(c.save.energy.val,MB.ENERGY.max);assert.equal(c.save._tutorialAttempt.cost,0);assert(c.save._starterEnergyRecovered);
reset();fail=true;const oldStarts=starts;launch();assert.equal(c.save.energy.val,200);assert.equal(starts,oldStarts);assert(!c.save._tutorialAttempt);assert(notes.at(-1).includes('не списана'));
reset();c.save._starterEnergyRecovered=true;launch();c.save.energy.val=0;run('trainingStarting=false');launch();assert.equal(c.save.energy.val,0);assert(c.save._tutorialAttempt);
console.log('PASS insufficient energy, storage failure rollback, reserved retry at zero energy');
reset();rejectStart=true;launch();await new Promise(setImmediate);assert.equal(c.save.energy.val,MB.ENERGY.max);assert(run('trainingPending()'));assert(retries>0);
console.log('PASS failed load keeps reserved attempt and opens retry');
// real battle: manual target, button, timer, pause, and ordinary battle unaffected
reset();c.b=MB.createBattle(c.save,c.save.team,MB.stageEnemies(1,1));c.u=MB.alive(c.b,'hero')[0];c.enemy=MB.alive(c.b,'enemy')[0];
c.BV={b:c.b,training:true};let promise=run('playerChoice(BV,u)');run('BV.waiting.unit(enemy.id)');assert.equal((await promise).target,c.enemy.id);assert.equal(timers.size,0);
promise=run('playerChoice(BV,u)');run('BV.waiting.help()');assert.equal((await promise).si,0);
promise=run('playerChoice(BV,u)');c.document.hidden=true;tick(25);assert(c.BV.waiting);c.document.hidden=false;modalOpen=true;tick(25);assert(c.BV.waiting);modalOpen=false;tick(19);assert(c.BV.waiting);tick(1);const auto=await promise;assert.equal(auto.si,0);assert.equal(auto.target,c.enemy.id);
c.BV.training=false;promise=run('playerChoice(BV,u)');tick(100);assert(c.BV.waiting);run('BV.waiting.cancel()');assert.equal(await promise,null);
console.log('PASS manual attack, help attack, twenty-second timeout, modal/background pause, normal battle unchanged');
reset();const pre=run('preloadSkillIcons([{key:"viking",skills:[{melee:true,target:"enemy"}]}])');assert(timers.size>0);tick(1);await pre;assert.equal(timers.size,0);console.log('PASS missing asset timeout');
// Complete a real first stage with the same legal basic action used by training help.
reset();launch();c.b=MB.createBattle(c.save,c.save.team,MB.stageEnemies(1,1));let turns=0;
while(!c.b.result&&turns++<400){const t=MB.nextTurn(c.b);if(!t||t.skip)continue;if(t.unit.side==='hero'){const foe=MB.alive(c.b,'enemy')[0];MB.act(c.b,t.unit,0,foe.id);}else MB.enemyAct(c.b,t.unit);}
assert(c.b.result);c.BV={ctx:c.ctx,b:c.b,training:true};const prev=JSON.stringify(c.save);
fail=true;await assert.rejects(run('finishBattle(BV)'));assert.deepEqual(JSON.parse(JSON.stringify(c.save)),JSON.parse(prev));assert(run('trainingPending()'));
fail=false;const oldResults=c.results||0;await run('finishBattle(BV)');assert.equal(c.results,oldResults+1);assert.equal(c.save.energy.val,MB.ENERGY.max);assert(!c.save._tutorialAttempt);const after=JSON.stringify(c.save);await run('finishBattle(BV)');assert.equal(JSON.stringify(c.save),after);assert.equal(c.results,oldResults+1);
console.log('PASS actual campaign battle result, failed result write rollback, successful atomic settlement, duplicate reward blocked');
// Static hooks important for integration.
assert(src.includes('resumeTrainingPrep(); requestAnimationFrame(frame)'));assert(/trainingStarting[^\n]*setTimeout\(go/.test(src));
assert(src.includes('training turn watchdog'));assert(src.includes('if (bv.training && b.result'));assert(src.includes('data-act="fight"'));
const tut=fs.readFileSync(path.join(root,'js/tutorial.js'),'utf8');assert(tut.includes("sc === 'battle' && $('.training-battle')"));assert(tut.includes('hideAll(); return;'));
console.log('PASS integration hooks present (static)');
})().catch(e=>{console.error(e);process.exitCode=1;});
