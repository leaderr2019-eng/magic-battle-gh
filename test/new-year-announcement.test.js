'use strict';
const assert=require('node:assert/strict'),N=require('../js/new-year-announcement');
const start=Date.parse('2026-12-31T14:00:00+03:00'),end=Date.parse('2027-01-07T17:00:00+03:00'),sale=Date.parse('2027-01-01T00:00:00+03:00');
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{
  let t=10,serverTime=start-1,visible=false,close,shown=0,hidden=0,broken=false,reqs=[],lastLive,saved=new Map(),remote=new Set();
  const storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  const request=async(method,path,body,key)=>{reqs.push({method,path,key});if(broken)throw Error('offline');const id=body?.playerId||new URL(path,'https://test.invalid').searchParams.get('playerId');if(method==='POST')remote.add(id);return {ok:true,active:serverTime>=start&&serverTime<end,serverTime,startsAt:start,endsAt:end,saleStart:sale,dismissed:remote.has(id)};};
  const make=(st=storage)=>N.create({request,storage:st,clock:()=>t,show:o=>{visible=true;close=o.onClose;lastLive=o.live;shown++;return true;},hide:()=>{visible=false;hidden++;}});
  const ctx=(id,canShow=true)=>({id,key:'key-'+id,canShow});
  let c=make();c.tick(ctx('a'));await flush();assert(!visible);assert.equal(shown,0);
  serverTime=start;t+=1000;c.tick(ctx('a'));await flush();assert(visible);assert(!lastLive);assert.equal(shown,1);c.tick(ctx('a'));assert.equal(shown,1);
  close();assert(!visible);await flush();assert.equal(saved.get(N.storageKey('a')),'done');assert(remote.has('a'));
  c=make();c.tick(ctx('a'));await flush();assert(!visible);assert.equal(shown,1);
  c=make({getItem:()=>null,setItem:()=>{}});c.tick(ctx('a'));await flush();assert(!visible);assert.equal(shown,1);
  c.tick(ctx('b',false));await flush();assert(!visible);serverTime=sale;c.tick(ctx('b'));await flush();assert(visible);assert(lastLive);
  broken=true;close();await flush();assert(!visible); // no local storage in this instance: memory suppresses reappearance
  t+=15000;broken=false;c.tick(ctx('b'));await flush();assert(remote.has('b'));assert(!visible);
  c=make();c.tick(ctx('c'));await flush();assert(visible);c.tick(ctx('d',false));assert(!visible);assert(!remote.has('c'));
  serverTime=end;c=make();c.tick(ctx('c'));await flush();assert(!visible);
  serverTime=end-100; c=make();c.tick(ctx('d'));await flush();assert(visible);t+=100;c.tick(ctx('d'));assert(!visible);assert(!remote.has('d'));
  assert(reqs.every(r=>r.path.startsWith(N.PATH)));
  console.log('PASS client controller: prestart/end cutoffs, one show, both devices, different profiles, modal deferral, lost network, automatic expiry');
})().catch(e=>{console.error(e);process.exitCode=1;});
