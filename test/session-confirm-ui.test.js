'use strict';
// Run the actual startup control-flow function with a stub dialog and cloud.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','js','ui.js'),'utf8');
const start=src.indexOf('  async function prepareActiveSession(){'),end=src.indexOf('  let persistTimer',start);
const playerId='pkb_fixture',key='fixture-key';
async function scenario(answer){
 let calls=[],load=0,ready=0,declined=0,notices=[],gen='11111111-1111-4111-8111-111111111111';
 const a={enabled:true,claim:async(id,k,confirmation)=>{assert.equal(id,playerId);assert.equal(k,key);calls.push(confirmation);if(confirmation===null)throw Object.assign(Error('session_confirmation_required'),{code:'session_confirmation_required',data:{generation:gen}});assert.equal(confirmation,gen);return {required:true};},decline:()=>{declined++;},ready:async()=>{ready++;},revoke:()=>{throw Error('unexpected revoke');}};
 const ctx={activeSession:a,window:{PKBAUTH:{expected:true,key,id:playerId}},save:{v:1,playerId,cloudKey:key},sessionNotice:(title,desc,yes,label,no)=>{notices.push({title,desc,label,hasNo:!!no});if(no){assert.equal(label,'ДА');answer?yes():no();}},sessionNoticeClear(){},normalizeLoaded:x=>x,syncSkins(){},sessionBlocked:()=>false,location:{reload(){}},SAVE_KEY:'fixture',localStorage:{getItem:()=>null,setItem:()=>assert.fail('unexpected local write')},MB:{net:{cloud:{prepareSession:async()=>{load++;return {data:{v:1,playerId,gems:200}};}}}},setTimeout,Promise,JSON,Error};
 vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
 const r=await ctx.prepareActiveSession();
 assert.equal(r,answer);
 assert.equal(load,answer?1:0);assert.equal(ready,answer?1:0);assert.equal(declined,answer?0:1);
 assert.equal(calls.length,answer?2:1);assert(notices.some(n=>n.hasNo&&n.label==='ДА'));
 if(!answer)assert(notices.at(-1).title==='Вход отменён');
 console.log('PASS actual UI startup: '+(answer?'Yes → exactly one cloud load after admission':'No → no cloud load, no game startup'));
}
(async()=>{await scenario(false);await scenario(true);})().catch(e=>{console.error(e);process.exitCode=1;});
