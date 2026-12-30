'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','js','ui.js'),'utf8'),start=src.indexOf('  async function prepareActiveSession(){'),end=src.indexOf('  let persistTimer',start);
async function test(bootstrap,exists){
 const playerId='pkb_fixture',key='fixture-key',local={v:1,playerId,cloudKey:key,gems:50};let creates=0,ready=0,backup=0;
 const remote=exists?{found:true,data:{v:1,playerId,gems:200}}:{found:false};
 const ctx={activeSession:{enabled:true,claim:async()=>({required:true,bootstrap}),ready:async()=>{ready++;}},window:{PKBAUTH:{expected:true,key,id:playerId}},save:local,sessionNotice(){},sessionNoticeClear(){},normalizeLoaded:x=>x,syncSkins(){},sessionBlocked:()=>false,location:{reload(){}},SAVE_KEY:'fixture',localStorage:{getItem:k=>k==='fixture'?JSON.stringify(local):null,setItem:()=>backup++},MB:{net:{cloud:{prepareSession:async(s,allowed)=>{assert.equal(allowed,bootstrap);if(!exists&&!allowed)throw Error('session_cloud_save_required');return remote;},createSessionSave:async s=>{assert.equal(s.playerId,playerId);assert.equal(s.gems,50);assert.equal(ready,0);assert(backup);creates++;}}}},setTimeout,Promise,JSON,Error};
 vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);const result=await ctx.prepareActiveSession();
 assert.equal(result,bootstrap||exists);assert.equal(creates,Number(bootstrap&&!exists));assert.equal(ready,Number(result));if(exists)assert.equal(ctx.save.gems,200);
}
(async()=>{await test(true,false);await test(true,true);await test(false,true);await test(false,false);console.log('PASS actual UI bootstrap: server-authorized only; existing cloud always wins; local backup; create before ready; no unauthorized creation');})().catch(e=>{console.error(e);process.exitCode=1;});
