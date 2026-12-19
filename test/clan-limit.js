const assert = require('node:assert/strict');
const MB = require('../js/core');
const save = MB.newSave();
const enemy = {type:'andoor',lvl:10,boss:true,clanBoss:true,hpMax:5000000,hpCur:5000000};
const b = MB.createBattle(save,['knight','viking'],[enemy],()=>0.5);
for(let i=0;i<300;i++) { const t=MB.nextTurn(b); assert(t); }
assert.equal(b.round,100); assert.equal(MB.nextTurn(b),null); assert.equal(b.result,'limit');
assert.deepEqual([1,20,21,40,41,60,61,80,81,100].map(MB.clanRageMultiplier),[1,1,1.25,1.25,1.5,1.5,2,2,3,3]);
const normal=MB.createBattle(save,['knight'],[{...enemy,clanBoss:false}],()=>0.5); for(let i=0;i<202;i++) assert(MB.nextTurn(normal)); assert.equal(normal.round,101);
function damage(round,clanBoss=true){const x=MB.createBattle(save,['knight'],[{...enemy,clanBoss}],()=>0.5); x.round=round; const u=MB.unit(x,'e0');u.turns=1;return MB.enemyAct(x,u).results[0].dmg;}
assert(damage(81)>damage(1)*2); assert.equal(damage(81,false),damage(1,false));
console.log('PASS: 100 rounds, rage thresholds, damage multiplier, normal battle unaffected');
