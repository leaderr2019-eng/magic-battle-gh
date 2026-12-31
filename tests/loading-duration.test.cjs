const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),create=require('../js/loading-art');
process.chdir(path.join(__dirname,'..'));
function clock(){
  let t=0,id=0;const tasks=new Map();
  const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
  const env={random:()=>0,performance:{now:()=>t},setTimeout(fn,ms){tasks.set(++id,{fn,at:t+ms});return id;},clearTimeout(n){tasks.delete(n);},requestAnimationFrame(fn){return env.setTimeout(fn,16);}};
  return {env,now:()=>t,async advance(ms){const end=t+ms;await flush();while(true){const next=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;t=next[1].at;tasks.delete(next[0]);next[1].fn();await flush();}t=end;await flush();}};
}
function image(complete=true,naturalWidth=1920){
  const events=new Map();
  return {complete,naturalWidth,addEventListener(k,f){events.set(k,f);},removeEventListener(k){events.delete(k);},fire(k){events.get(k)?.();}};
}
(async()=>{
  // Actual battle transition snippet: use a virtual clock for cached/slow/error assets.
  const source=fs.readFileSync('js/ui.js','utf8');
  const begin=source.indexOf("    const loadingScreen=window.MBLoadingArt.show(ui,'battle',"),end=source.indexOf('      if (ctx.training &&',begin);
  assert(begin>=0&&end>begin);
  const patch={after:source.slice(begin,end)};assert.equal(create({}).BATTLE_ART_MS,3000);
  assert(source.includes("MBLoadingArt.waitForArt(loadingScreen,2000).then(startAssetLoad)"));
  const body=patch.after+' launched(); });'; // identical preparation, mock battle launch
  async function scenario({iconMs,artMs=0,broken=false,hidden=false,sessionEnd=0,revoked=false}){
    const c=clock();if(hidden)c.env.requestAnimationFrame=()=>{};
    const a=create(c.env),img=image(artMs===0,!broken&&artMs===0?1920:0);
    const loadingScreen={img,progress:0},progress=[];let launchAt=null;
    const activeSession={state:{status:'active'}};
    if(sessionEnd){c.env.setTimeout(()=>{activeSession.state.status=revoked?'replaced':'uncertain';},1000);if(!revoked)c.env.setTimeout(()=>{activeSession.state.status='active';},sessionEnd);}
    const wrapped={show:()=>loadingScreen,waitForBattleArt:a.waitForBattleArt,update(s,p){a.update(s,p);progress.push([c.now(),s.progress]);}};
    if(artMs>0)c.env.setTimeout(()=>{img.complete=true;img.naturalWidth=broken?0:1920;img.fire(broken?'error':'load');},artMs);
    const preloadSkillIcons=(_units,cb)=>new Promise(resolve=>{c.env.setTimeout(()=>{cb(1);resolve();},iconMs);});
    const ctx=vm.createContext({window:{MBLoadingArt:wrapped},ui:{},T:(x)=>x,loadingScreen,preloadSkillIcons,b:{units:[]},activeSession,sessionBlocked:()=>activeSession.state.status!=='active',setTimeout:c.env.setTimeout,launched:()=>{launchAt=c.now();}});
    const run=vm.runInContext('(function(){'+body+'})()',ctx);
    await c.advance(2999);assert.equal(launchAt,null);
    await c.advance(6000);await run;
    const paintAt=hidden?Math.min(artMs,4000)+90:Math.min(artMs,4000)+32;
    if(revoked){assert.equal(launchAt,null);return null;}
    if(sessionEnd)assert(launchAt>=sessionEnd&&launchAt<=sessionEnd+200);else assert.equal(launchAt,Math.max(iconMs,paintAt+3000));
    assert.equal(loadingScreen.progress,100);
    assert(progress.every((p,i)=>!i||p[1]>=progress[i-1][1]));
    if(iconMs<=100)assert(progress.some(([,p])=>p>20&&p<80),'progress visibly fills');
    return launchAt;
  }
  assert.equal(await scenario({iconMs:0}),3032);
  assert.equal(await scenario({iconMs:4000}),4000);
  assert.equal(await scenario({iconMs:100,artMs:400}),3432);
  assert.equal(await scenario({iconMs:100,artMs:400,broken:true}),3432);
  assert.equal(await scenario({iconMs:100,artMs:10000}),7032);
  assert.equal(await scenario({iconMs:100,hidden:true}),3090);
  assert.equal(await scenario({iconMs:100,sessionEnd:4000,revoked:true}),null);
  await scenario({iconMs:100,sessionEnd:4000});
  // Startup retains its original paint-only wait (no three-second floor).
  const c=clock();let ready=false;
  const startup=create(c.env).waitForArt({img:image()},2000).then(()=>{ready=true;});
  await c.advance(32);await startup;assert(ready);
  console.log('V17: 3 real seconds after paint, cached/slow/broken/timed-out images, hidden tab, parallel skill preparation, monotonic progress; startup unchanged.');
})().catch(err=>{console.error(err);process.exitCode=1;});
