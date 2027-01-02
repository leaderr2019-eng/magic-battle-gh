const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../js/net.js','utf8');
function env(remote,status=200,handler=null){
  const calls=[],backups=[];
  const w={VKP:{uid:'222',playerId:'vkp_222',key:'new-key',nick:'New',ready:Promise.resolve()}, MB_NET_CONFIG:{apiUrl:'https://test.invalid'},MB:{}};
  const ctx=vm.createContext({window:w,console,URL,setInterval:()=>0,clearInterval:()=>{},setTimeout,clearTimeout,fetch:async(url,init)=>{calls.push({url,init});if(handler){const [code,result]=handler(new URL(url).pathname,init);return {status:code,ok:code===200,json:async()=>result};}return {status,ok:status===200,json:async()=>status===200?{rev:2,score:10,data:remote}:{error:'not_found'}};}});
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
  const guest={v:1,playerId:'plr_abc_xyz',cloudKey:'guest-key-0123456789',progress:{1:5},_ts:100};
  const mark={id:'vkp_222',token:'12345678-1234-1234-1234-123456789012'};
  let attempts=0,mode='ok';
  const handler=(path,init)=>{
    if(path==='/account/identity-capabilities')return [200,{ownerMode:'enforce-vkplay',guestMigration:true}];
    if(path==='/saves/vkp_222')return [404,{error:'no_save'}];
    if(path==='/saves/plr_abc_xyz'){
      assert.equal(init.headers['x-player-key'],guest.cloudKey);
      return [200,{rev:3,score:5,data:{...guest,_ts:mode==='stale'?99:100}}];
    }
    if(path==='/account/migrate-guest'){
      attempts++;assert.equal(init.headers['x-player-key'],'new-key');
      assert.deepEqual(JSON.parse(init.body),{playerId:'vkp_222',sourceId:guest.playerId,sourceKey:guest.cloudKey,sourceRev:3});
      return mode==='wrong-owner'?[200,{save:{data:{v:1,playerId:'vkp_222',_mbSaveOwner:{id:'vkp_111',token:mark.token}}}}]:[200,{save:{data:{v:1,playerId:'vkp_222',_mbSaveOwner:mark,progress:{1:5}}}}];
    }
    throw Error('unexpected path '+path);
  };
  t=env(null,404,handler);t.hooks.confirmGuest=async()=>true;
  s=await t.net.prepareVkPlayAccount(guest,t.hooks);assert.equal(s.playerId,'vkp_222');assert.equal(s._mbSaveOwner.id,'vkp_222');assert.equal(guest.playerId,'plr_abc_xyz');assert.equal(attempts,1);
  t=env(null,404,handler);t.hooks.confirmGuest=async()=>false;s=await t.net.prepareVkPlayAccount(guest,t.hooks);assert.equal(s.level,1);assert.equal(attempts,1);assert.equal(t.backups.length,1);
  mode='stale';t=env(null,404,handler);t.hooks.confirmGuest=async()=>true;await assert.rejects(t.net.prepareVkPlayAccount(guest,t.hooks),/review_required/);assert.equal(attempts,1);
  mode='wrong-owner';t=env(null,404,handler);t.hooks.confirmGuest=async()=>true;await assert.rejects(t.net.prepareVkPlayAccount(guest,t.hooks),/identity_mismatch/);assert.equal(guest.playerId,'plr_abc_xyz');
  t=env(null,404,handler);await assert.rejects(t.net.prepareVkPlayAccount(guest,t.hooks),/review_required/);
  t=env(null,404);const unassigned={v:1,progress:{1:10,2:10,3:10,4:10}};
  await assert.rejects(t.net.prepareVkPlayAccount(unassigned,t.hooks),/review_required/);assert.equal(t.backups[0][0],'unassigned');assert.equal(unassigned.playerId,undefined);
  console.log('PASS: existing 10 account isolation cases + 6 strict migration cases (confirm, decline, stale cloud, wrong owner, missing confirmation, ID-less advanced save preserved)');
})().catch(err=>{console.error(err);process.exit(1)});
