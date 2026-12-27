/* Canvas backing resolution only. Game coordinates stay 1280 × 720. */
(function(root){
  'use strict';
  const W=1280,H=720,STEP=.125;
  const finite=(v,fallback)=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:fallback;
  function limit({mobile=false,memory,cores}={}){
    // Device hints are optional; unknown mobile hardware receives the conservative cap.
    memory=finite(memory,Infinity);cores=finite(cores,Infinity);
    if(memory<=2||cores<=2)return 1.25;
    if(mobile)return memory<=4||cores<=4?1.5:2;
    if(memory<=4||cores<=4)return 2;
    return 3;
  }
  function plan({screenScale=1,dpr=1,viewportScale=1,mobile=false,memory,cores,runtimeCap=3}={}){
    const max=Math.min(limit({mobile,memory,cores}),finite(runtimeCap,3));
    const requested=finite(screenScale,1)*finite(dpr,1)*finite(viewportScale,1);
    // Eighth-step buckets prevent continuous reallocations while pinching.
    const ratio=Math.max(1,Math.min(max,Math.ceil(requested/STEP-1e-8)*STEP));
    return {ratio,width:Math.round(W*ratio),height:Math.round(H*ratio),max};
  }
  function create(canvas,context,now=()=>performance.now()){
    let current=null,pending=null,due=0,lastInput=null,runtimeCap=3,slow=0;
    function smoothing(){context.imageSmoothingEnabled=true;if('imageSmoothingQuality' in context)context.imageSmoothingQuality='high';}
    function apply(p){
      if(canvas.width!==p.width)canvas.width=p.width;
      if(canvas.height!==p.height)canvas.height=p.height;
      // Changing dimensions resets the graphics context (including smoothing).
      smoothing();current=p;pending=null;
    }
    const same=(a,b)=>a&&b&&a.width===b.width&&a.height===b.height;
    function request(input,immediate=false){
      lastInput={...input};
      const next=plan({...input,runtimeCap});
      if(!current||immediate){if(!same(current,next))apply(next);else pending=null;return next;}
      if(same(current,next)){pending=null;return next;}
      if(!same(pending,next)){pending=next;due=now()+160;}
      return next;
    }
    function beginFrame(){
      if(pending&&now()>=due)apply(pending);
      if(!current)apply(plan());
      context.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      context.clearRect(0,0,W,H);
    }
    function observe(ms,battle){
      if(!current||!lastInput||current.ratio<=1||pending)return;
      // Sustained expensive draw calls reduce the session limit. No frame-rate or
      // game-clock adjustments; no quality oscillation and no save data changes.
      slow=ms>(battle?22:34)?slow+1:Math.max(0,slow-2);
      if(slow>=24){
        slow=0;
        runtimeCap=Math.max(1,Math.floor((current.ratio*.8)/STEP)*STEP);
        request(lastInput);due=now(); // apply on the next frame, never mid-draw
      }
    }
    return {request,beginFrame,observe,get ratio(){return current?.ratio||1;},get dimensions(){return current?{width:current.width,height:current.height}:null;}};
  }
  const api={W,H,limit,plan,create};root.MBCanvasQuality=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
