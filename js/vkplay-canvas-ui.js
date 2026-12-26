/* VK Play fallback v3.1. Paint controls on the same canvas as the battlefield.
   The original DOM elements retain all game actions and rules. */
(function (root) {
  'use strict';
  const doc = root.document, html = doc.documentElement;
  const params = new URLSearchParams(root.location.search);
  const SELECTOR = '#ui .lvln, #ui .bossb, #ui .bhud #actions .act, #ui .bhud .bright button';
  const BUILD = 'VK UI 3.1';
  const MARK = { x: 1100, y: 680, w: 172, h: 32 };
  const MODE = { x: 930, y: 680, w: 164, h: 32 };
  let override = params.has('mb-canvas-ui') ? params.get('mb-canvas-ui') === '1' : null;
  let tools = params.get('mb-ui-debug') === '1' || params.get('mb-canvas-debug') === '1';
  let diagnostic = tools, forwarding = false;
  let nodes = [], lastScan = -Infinity, lastRoot = null, lastModal = false, lastActive = false;
  const images = new Map();
  function eligible() { return !root.__IS_VK && !root.__pkbExpected; }
  function screen() { return doc.querySelector('#ui .camphead, #ui .bhud'); }
  function active() { return eligible() && (override === null ? html.classList.contains('vkplay-ui-safe') : override); }
  function markerVisible() { return eligible() && tools; }
  function canConfigure() { return eligible() && (root.innerWidth >= 768 || html.classList.contains('vkplay-ui-safe')); }
  function getMode() { return override === null ? 'auto' : override ? 'canvas' : 'dom'; }
  function setMode(mode) {
    if(!eligible() || !['auto','canvas','dom'].includes(mode))return;
    override = mode === 'auto' ? null : mode === 'canvas';
    if(override===true && root.MBVkUi)root.MBVkUi.enable();
    sync(true);
  }
  function toggleTools() { if(eligible()){tools=!tools;diagnostic=tools;} }
  function blocked() { return !!doc.querySelector('#modal.on, #tutorial-overlay.on, #vkp-pay'); }
  function inRect(x,y,r) { return x >= r.x && x <= r.x+r.w && y >= r.y && y <= r.y+r.h; }
  function canvasRect() { const c=doc.getElementById('cv'); return c && c.getBoundingClientRect(); }
  function collect() {
    const c=doc.getElementById('cv'), cr=canvasRect();
    if (!c || !cr || !cr.width || !cr.height) return [];
    const sx=c.width/cr.width, sy=c.height/cr.height;
    return Array.from(doc.querySelectorAll(SELECTOR)).flatMap(el => {
      const r=el.getBoundingClientRect(), style=root.getComputedStyle(el);
      if (!r.width || !r.height || style.display==='none' || style.visibility==='hidden') return [];
      const level=el.classList.contains('lvln'), skill=el.classList.contains('act'), boss=el.classList.contains('bossb');
      const kind=level?'level':skill?'skill':boss?'boss':'button';
      return [{el,kind,x:(r.left-cr.left)*sx,y:(r.top-cr.top)*sy,w:r.width*sx,h:r.height*sy,
        disabled:el.disabled || el.classList.contains('locked') || el.classList.contains('cd') || el.getAttribute('aria-disabled')==='true',
        selected:el.classList.contains('sel') || el.classList.contains('open') || el.classList.contains('on'),
        done:el.classList.contains('done'), n:el.dataset.st || '',
        label:(el.querySelector(level?'.l':boss?'.btxt b':skill?'b':'b')||el).textContent.trim(),
        note:boss?(el.querySelector('.btxt i')||{}).textContent||'':skill?(el.querySelector('.cdn')||{}).textContent||'':'',
        image:el.querySelector(skill?'img.act-ic':'img'), title:el.getAttribute('title')||''}];
    });
  }
  function sync(force) {
    const now=root.performance.now(), sc=screen(), on=!!sc && active(), modal=blocked();
    if (html.classList.contains('mb-canvas-hud')!==on) html.classList.toggle('mb-canvas-hud',on);
    if(force || sc!==lastRoot || on!==lastActive || modal!==lastModal || now-lastScan>100) {
      nodes=on?collect():[]; lastScan=now;lastRoot=sc;lastModal=modal;lastActive=on;
    }
    return {sc,on,modal};
  }
  function img(src) {
    if(!images.has(src)){const i=new Image(); i.src=src; images.set(src,i);} return images.get(src);
  }
  function drawImage(g,i,x,y,w,h) {
    if(!i || !i.complete || !i.naturalWidth || !i.naturalHeight) return false;
    const k=Math.min(w/i.naturalWidth,h/i.naturalHeight), iw=i.naturalWidth*k, ih=i.naturalHeight*k;
    g.drawImage(i,x+(w-iw)/2,y+(h-ih)/2,iw,ih);return true;
  }
  function box(g,r,fill,stroke) {
    g.fillStyle=fill;g.fillRect(r.x,r.y,r.w,r.h);g.strokeStyle=stroke;g.lineWidth=2;g.strokeRect(r.x+1,r.y+1,r.w-2,r.h-2);
  }
  function text(g,s,x,y,w,size,color) {
    g.fillStyle=color||'#fff3dc';g.font='bold '+size+'px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,Math.max(1,w));
  }
  function skillText(g,s,x,y,w,size,color) {
    g.font='bold '+size+'px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#241b13';g.strokeText(s,x,y,Math.max(1,w));
    g.fillStyle=color||'#fff3dc';g.fillText(s,x,y,Math.max(1,w));
  }
  function drawNode(g,r) {
    const cx=r.x+r.w/2, cy=r.y+r.h/2;
    if(r.kind==='level'){
      const loaded=drawImage(g,img(r.disabled?'assets/ui/coin_silver.webp':'assets/ui/coin_gold.webp'),r.x,r.y,r.w,r.h);
      if(!loaded){g.beginPath();g.arc(cx,cy,Math.min(r.w,r.h)*.46,0,Math.PI*2);g.fillStyle=r.disabled?'#8f8a7f':'#e9b33f';g.fill();}
      if(r.selected){g.beginPath();g.arc(cx,cy,Math.min(r.w,r.h)*.47,0,Math.PI*2);g.strokeStyle='#ffe77b';g.lineWidth=4;g.stroke();}
      text(g,r.n,cx,cy-7,r.w-15,44,r.disabled?'#3c3a34':'#5a3410');
      text(g,r.label,cx,r.y+r.h*.79,r.w-12,16);
      if(r.done&&!drawImage(g,r.image,r.x+r.w-42,r.y,42,42))text(g,'✓',r.x+r.w-20,r.y+20,35,28,'#6ada40');
      return;
    }
    if(r.kind==='skill'){
      // Original transparent icon treatment: no surrounding rectangular tile.
      const size=Math.min(r.w-12,r.h-30,118), iy=r.y+3, icY=iy+size/2;
      if(r.selected || r.disabled){
        g.beginPath();g.arc(cx,icY,size/2+2,0,Math.PI*2);
        g.strokeStyle=r.selected?'#ffe177':'#9a9488';g.lineWidth=r.selected?3:2;g.stroke();
      }
      g.globalAlpha=r.disabled ? .64 : 1;
      const ok=drawImage(g,r.image,cx-size/2,iy,size,size);
      if(!ok){
        g.beginPath();g.arc(cx,icY,size*.43,0,Math.PI*2);g.fillStyle='#59452a';g.fill();
        skillText(g,String(Number(r.el.dataset.i)+1),cx,icY,size,44,'#ffd77b');
      }
      g.globalAlpha=1;
      skillText(g,r.label,cx,r.y+r.h-14,r.w-8,15,r.disabled?'#cfcbc2':'#fff3dc');
      if(r.note)skillText(g,r.note,r.x+r.w-18,r.y+15,29,25,'#ffffff');
      return;
    }
    box(g,r,r.disabled?'#47443d':r.selected?'#745424':'#34271b',r.selected?'#ffe177':'#a1834a');
    if(r.kind==='boss'){
      text(g,r.label,cx,cy-15,r.w-18,23);
      text(g,r.note,cx,cy+18,r.w-18,16);
    }else{
      if(!drawImage(g,r.image,r.x+3,r.y+3,r.w-6,r.h-6))text(g,r.label||r.title||'⚙',cx,cy,r.w-5,16);
    }
  }
  function paint(g) {
    const state=sync(false);
    if(!state.sc || (!state.on && !markerVisible()))return;
    g.save();
    try {
      g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.shadowBlur=0;
      if(state.on)for(const r of nodes)drawNode(g,r);
      if(!state.modal && markerVisible()){
        box(g,MARK,'#20201c','#e4c66b');text(g,BUILD+' | '+(diagnostic?'−':'DIAG'),MARK.x+MARK.w/2,MARK.y+16,MARK.w-8,15);
        box(g,MODE,'#20201c','#e4c66b');text(g,state.on?'CANVAS ON':'CANVAS OFF',MODE.x+MODE.w/2,MODE.y+16,MODE.w-8,15);
        if(diagnostic){
          const stage=doc.getElementById('stage'), lv=doc.querySelectorAll('#ui .lvln').length, sk=doc.querySelectorAll('#actions .act').length;
          const panel={x:850,y:570,w:420,h:100};box(g,panel,'#141714','#e4c66b');
          const lines=[BUILD+' | CANVAS '+(state.on?'ON':'OFF')+' | VKP '+!!(root.VKP&&root.VKP.active),
            'DOM levels '+lv+' | skills '+sk+' | painted '+nodes.length,
            'guide '+(stage.dataset.guide||'?')+' | scale '+(stage.dataset.mbScale||'transform'),
            'CSS '+(root.getComputedStyle(stage).getPropertyValue('--mb-vkp-build').trim()||'old')];
          lines.forEach((s,i)=>text(g,s,panel.x+panel.w/2,panel.y+14+i*23,panel.w-12,15));
        }
      }
    } catch(e) {
      // Fail open: keep the original controls if the fallback cannot paint.
      override=false;html.classList.remove('mb-canvas-hud');nodes=[];
      console.warn('[VK UI 3.1]',e);
    } finally {g.restore();}
  }
  function click(e) {
    if(forwarding || !eligible())return;
    const state=sync(true), c=doc.getElementById('cv'),cr=canvasRect();
    if(!state.sc || state.modal || !c || !cr || !cr.width||!cr.height)return;
    const x=(e.clientX-cr.left)*c.width/cr.width, y=(e.clientY-cr.top)*c.height/cr.height;
    const stop=()=>{e.preventDefault();e.stopImmediatePropagation();};
    if(markerVisible() && inRect(x,y,MARK)){stop();diagnostic=!diagnostic;return;}
    if(markerVisible() && inRect(x,y,MODE)){stop();setMode(state.on?'dom':'canvas');return;}
    if(!state.on)return;
    const target=nodes.slice().reverse().find(r=>inRect(x,y,r));
    if(!target)return;
    stop();if(target.disabled || !target.el.isConnected)return;
    forwarding=true;try{target.el.click();}finally{forwarding=false;}
  }
  function bind(){const st=doc.getElementById('stage');if(st)st.addEventListener('click',click,true);}
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
  root.MBVkCanvasUi={paint,build:BUILD,canConfigure,getMode,setMode,toggleTools};
})(window);
