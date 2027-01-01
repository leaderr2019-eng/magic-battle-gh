const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../js/net.js','utf8');
function env(remote,status=200){
  const calls=[],backups=[];
  const w={VKP:{uid:'222',playerId:'vkp_222',key:'new-key',nick:'New',ready:Promise.resolve()}, MB_NET_CONFIG:{apiUrl:'https://test.invalid'},MB:{}};
  const ctx=vm.createContext({window:w,console,setInterval:()=>0,clearInterval:()=>{},setTimeout,clearTimeout,fetch:async(url,init)=>{calls.push({url,init});return {status,ok:status===200,json:async()=>status===200?{rev:2,score:10,data:remote}:{error:'not_found'}};}});
  vm.runInContext(source,ctx);
  const hooks={backup:(id,s)=>backups.push([id,JSON.parse(JSON.stringify(s))]),readBackup:()=>null,fresh:()=>({v:1,level:1,name:'Игрок'}),normalize:d=>JSON.parse(JSON.stringify(d))};
  return {w,calls,backups,hooks,net:w.MB.net};
}
(async()=>{
  const existing={v:1,playerId:'vkp_111',authSource:'platform',cloudKey:'old-key',level:77,name:'Old'};
  let t=env({v:1,playerId:'vkp_222',level:79,name:'New'});
  let s=await t.net.prepareVkPlayAccount(existing,t.hooks);
  assert.equal(s.playerId,'vkp_222'); assert.equal(s.level,79); assert.equal(s.cloudKey,'new-key');assert.equal(existing.playerId,'vkp_111');
  assert.equal(t.backups[0][0],'vkp_111');assert.equal(t.calls.length,1);assert.equal(t.calls[0].init.headers['x-player-key'],'new-key');
  t=env(null,404); s=await t.net.prepareVkPlayAccount(existing,t.hooks);assert.equal(s.level,1);assert.equal(s.playerId,'vkp_222');assert.equal(existing.level,77);
  t=env(null,404); t.hooks.readBackup=()=>({v:1,playerId:'vkp_222',level:15});s=await t.net.prepareVkPlayAccount(existing,t.hooks);assert.equal(s.level,15);
  t=env({v:1,playerId:'vkp_111',level:99}); await assert.rejects(t.net.prepareVkPlayAccount(existing,t.hooks),/identity_mismatch/);assert.equal(existing.playerId,'vkp_111');
  t=env(null,403); await assert.rejects(t.net.prepareVkPlayAccount(existing,t.hooks));assert.equal(existing.level,77);
  t=env(null,404); t.hooks.backup=()=>{throw Error('storage')};await assert.rejects(t.net.prepareVkPlayAccount(existing,t.hooks),/storage/);assert.equal(t.calls.length,0);
  t=env(null,404); s=await t.net.prepareVkPlayAccount({v:1,playerId:'plr_guest',level:9},t.hooks);assert.equal(s.playerId,'vkp_222');assert.equal(s.level,9);
  t=env(null,404);s=await t.net.prepareVkPlayAccount({v:1,playerId:'vkp_222',level:25},t.hooks);assert.equal(s.level,25);assert.equal(t.calls.length,0);
  t=env(null,404);assert.throws(()=>t.net.getPlayerProfile(existing),/vkplay_account_changed/);assert.equal(existing.playerId,'vkp_111');
  await assert.rejects(t.net.api('GET','/saves/vkp_111',undefined,{key:'old-key'}),/vkplay_account_changed/);assert.equal(t.calls.length,0);
  console.log('PASS: 10 account isolation, restore, fresh start, account backup, guest migration, and late switch cases');
})().catch(err=>{console.error(err);process.exit(1)});
