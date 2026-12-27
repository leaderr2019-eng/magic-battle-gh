'use strict';
const assert=require('node:assert/strict');
const {OPENS_AT,createGate}=require('../js/abyss-launch');
(async()=>{
 let now=0,status={opensAt:OPENS_AT,serverTime:OPENS_AT-1,available:true,engineReady:true},fail=false;
 const gate=createGate({apiUrl:'https://example.invalid/',monotonicNow:()=>now,fetchImpl:async url=>{
  assert(url.endsWith('/abyss/availability'));if(fail)throw Error('offline');return {ok:true,json:async()=>status};
 }});
 assert(!gate.available());assert(!await gate.refresh());
 status.serverTime=OPENS_AT;status.engineReady=false;assert(!await gate.refresh());
 status.engineReady=true;assert(await gate.refresh());now=90000;assert(!gate.available());
 assert(await gate.refresh());fail=true;assert(!await gate.refresh());
 console.log('PASS readiness: early, unavailable engine, exact launch, stale response, offline');
})().catch(err=>{console.error(err);process.exitCode=1;});
