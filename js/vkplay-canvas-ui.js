/* VK Play fallback v3.2. Paint controls on the same canvas as the battlefield.
   The original DOM elements retain all game actions and rules. */
(function (root) {
  'use strict';
  const doc = root.document, html = doc.documentElement;
  const params = new URLSearchParams(root.location.search);
  const SELECTOR = '#ui .lvln, #ui .bossb, #ui .bhud #actions .act, #ui .bhud .bright button';
  const BUILD = 'VK UI 3.2';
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
  function backgroundSprite(el, cr, sx, sy) {
    if (!el) return null;
    const r=el.getBoundingClientRect(), st=root.getComputedStyle(el);
    const url=/^url\(["']?(.*?)["']?\)$/.exec(st.backgroundImage);
    const size=st.backgroundSize.split(/\s+/).map(parseFloat), pos=st.backgroundPosition.split(/\s+/).map(parseFloat);
    if(!url || size.length!==2 || pos.length!==2 || !size.concat(pos).every(Number.isFinite) || size.some(v=>v<=0))return null;
    return {src:url[1],x:(r.left-cr.left)*sx,y:(r.top-cr.top)*sy,w:r.width*sx,h:r.height*sy,
      // Computed background positions/sizes are CSS layout pixels, unlike the zoomed rect.
      bw:size[0]*r.width/el.offsetWidth*sx,bh:size[1]*r.height/el.offsetHeight*sy,
      bx:pos[0]*r.width/el.offsetWidth*sx,by:pos[1]*r.height/el.offsetHeight*sy};
  }
  function collect() {
    const c=doc.getElementById('cv'), cr=canvasRect();
    if (!c || !cr || !cr.width || !cr.height) return [];
    const sx=1280/cr.width, sy=720/cr.height;
    return Array.from(doc.querySelectorAll(SELECTOR)).flatMap(el => {
      const r=el.getBoundingClientRect(), style=root.getComputedStyle(el);
      if (!r.width || !r.height || style.display==='none' || style.visibility==='hidden') return [];
      const level=el.classList.contains('lvln'), skill=el.classList.contains('act'), boss=el.classList.contains('bossb');
      const kind=level?'level':skill?'skill':boss?'boss':'button';
      return [{el,kind,x:(r.left-cr.left)*sx,y:(r.top-cr.top)*sy,w:r.width*sx,h:r.height*sy,
        disabled:el.disabled || el.classList.contains('locked') || el.classList.contains('cd') || el.getAttribute('aria-disabled')==='true',
        selected:el.classList.contains('sel') || el.classList.contains('open') || el.classList.contains('on'),
        done:el.classList.contains('done'), gold:el.classList.contains('gold'), gear:el.classList.contains('settings-gear'), n:el.dataset.st || '',
        portrait:boss?backgroundSprite(el.querySelector('.bport .pt'),cr,sx,sy):null,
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
  function rounded(g,x,y,w,h,r) {
    r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);
    g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);
    g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);
    g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();
  }
  function drawButton(g,r) {
    const cx=r.x+r.w/2,cy=r.y+r.h/2;
    if(r.gear){if(!drawImage(g,r.image,r.x,r.y,r.w,r.h))text(g,'⚙',cx,cy,r.w,30);return;}
    const gold=!r.disabled&&(r.selected||r.gold);
    const palette=r.disabled?['#858585','#505050','#333333']:gold?['#ffd45e','#e09a1c','#573510']:['#a4a4a4','#646464','#343434'];
    rounded(g,r.x,r.y+4,r.w,r.h,11);g.fillStyle=palette[2];g.fill();
    rounded(g,r.x+1.5,r.y+1.5,r.w-3,r.h-3,10);
    const grad=g.createLinearGradient(0,r.y,0,r.y+r.h);grad.addColorStop(0,palette[0]);grad.addColorStop(1,palette[1]);
    g.fillStyle=grad;g.fill();g.lineWidth=3;g.strokeStyle=palette[2];g.stroke();
    rounded(g,r.x+4,r.y+4,r.w-8,r.h-8,7);g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=1.5;g.stroke();
    text(g,r.label||r.title,cx,cy,r.w-12,16,gold?'#3a2414':r.disabled?'#dedede':'#fff3dc');
  }
  function portrait(g,p) {
    if(!p||!p.w||!p.h||![p.bw,p.bh,p.bx,p.by].every(Number.isFinite))return;
    const i=img(p.src);if(!i.complete||!i.naturalWidth)return;
    g.save();g.beginPath();g.arc(p.x+p.w/2,p.y+p.h/2,Math.min(p.w,p.h)/2,0,Math.PI*2);g.clip();
    g.drawImage(i,p.x+p.bx,p.y+p.by,p.bw,p.bh);g.restore();
  }
  function drawBoss(g,r) {
    const frame=img('assets/ui/cmp_boss.webp');
    g.save();
    // Alpha, not CSS/WebView filters: preserve the stable single canvas composition.
    if(r.disabled)g.globalAlpha=.76;
    if(frame.complete&&frame.naturalWidth){
      portrait(g,r.portrait);g.drawImage(frame,r.x,r.y,r.w,r.h);
    }else{
      rounded(g,r.x+2,r.y+12,r.w-4,r.h-24,18);g.fillStyle='#542c29';g.fill();
      g.strokeStyle='#c39855';g.lineWidth=3;g.stroke();portrait(g,r.portrait);
    }
    g.restore();
    const x=r.x+r.w*130/570,w=r.w*340/570;
    g.save();g.textAlign='left';g.textBaseline='top';
    g.font='bold 20px Arial, sans-serif';g.fillStyle=r.disabled?'#e4d7c7':'#ffd9c0';
    g.fillText(r.label,x,r.y+20,w);
    g.font='bold 14px Arial, sans-serif';g.fillStyle=r.disabled?'#d8c8b7':'#e8c8b0';
    const words=r.note.split(/\s+/);let line='', y=r.y+48;
    for(const word of words){
      const next=line?line+' '+word:word;
      if(line&&g.measureText(next).width>w){if(y<r.y+r.h-17)g.fillText(line,x,y,w);y+=18;line=word;}else line=next;
    }
    if(line&&y<r.y+r.h-17)g.fillText(line,x,y,w);
    g.restore();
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
    if(r.kind==='boss')drawBoss(g,r);else drawButton(g,r);
  }
  function paint(g) {
    const state=sync(false);
    if(!state.sc || (!state.on && !markerVisible()))return;
    g.save();
    try {
      g.setTransform(g.canvas.width/1280,0,0,g.canvas.height/720,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.shadowBlur=0;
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
      console.warn('[VK UI 3.2]',e);
    } finally {g.restore();}
  }
  function click(e) {
    if(forwarding || !eligible())return;
    const state=sync(true), c=doc.getElementById('cv'),cr=canvasRect();
    if(!state.sc || state.modal || !c || !cr || !cr.width||!cr.height)return;
    const x=(e.clientX-cr.left)*1280/cr.width, y=(e.clientY-cr.top)*720/cr.height;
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
