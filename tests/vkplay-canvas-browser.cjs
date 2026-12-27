const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
(async()=>{
 const b=await chromium.launch();
 try {
  const p=await b.newPage({viewport:{width:1280,height:720}});
  // Use the repository's original artwork with a same-origin fixture (no production or save access).
  await p.route('http://fixture.test/**', async route=>{
    const f=new URL(route.request().url()).pathname.slice(1);
    if(!f)return route.fulfill({contentType:'text/html',body:'<!doctype html><html></html>'});
    if(!f.startsWith('assets/')||f.includes('..'))return route.abort();
    const file=path.join(__dirname,'..',f);
    if(!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
  });
  await p.goto('http://fixture.test/');
  await p.setContent('<div id="stage" data-guide="7"><canvas id="cv" width="1280" height="720"></canvas><div id="ui"></div><div id="modal"></div></div>');
  await p.addStyleTag({content:read('style.css')});
  await p.addScriptTag({content:read('js/vkplay-ui.js')});
  await p.addScriptTag({content:read('js/vkplay-canvas-ui.js')});
  await p.evaluate(()=>{
   const c=document.getElementById('cv'),g=c.getContext('2d');window.clicks=[];
   window.paint=()=>{g.clearRect(0,0,1280,720);MBVkCanvasUi.paint(g);};
   document.getElementById('stage').addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(el)clicks.push(el.dataset.st||el.dataset.i||el.dataset.act);});
   c.addEventListener('click',()=>clicks.push('canvas'));
   document.getElementById('ui').innerHTML='<div class="camphead">Chapter</div>'+Array.from({length:10},(_,i)=>'<button data-act="stage" data-st="'+(i+1)+'" class="lvln '+(i===9?'locked':i===8?'open':'done')+'" style="left:'+(371+i%5*185)+'px;top:'+(i>4?290:165)+'px"><span class="n">'+(i+1)+'</span><span class="l">Level '+(i+1)+'</span></button>').join('');
   paint();
  });
  assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('mb-canvas-hud')),false);
  // Clean release: former diagnostic buttons are neither painted nor active.
  assert.equal(await p.evaluate(()=>document.getElementById('cv').getContext('2d').getImageData(1000,696,1,1).data[3]),0);
  await p.mouse.click(1000,696);assert.deepEqual(await p.evaluate(()=>clicks),['canvas']);
  await p.evaluate(()=>{clicks=[];MBVkCanvasUi.setMode('canvas');paint();});
  assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('mb-canvas-hud')),true);
  assert.equal(await p.evaluate(()=>MBVkCanvasUi.getMode()),'canvas');
  assert.equal(await p.evaluate(()=>document.getElementById('cv').getContext('2d').getImageData(1000,696,1,1).data[3]),0);
  assert.equal(await p.locator('.lvln').count(),10);
  assert.equal(await p.locator('[data-st="9"]').evaluate(e=>getComputedStyle(e).opacity),'0');
  // Pixel on the main canvas is non-transparent where hidden DOM button used to be.
  assert(await p.evaluate(()=>document.getElementById('cv').getContext('2d').getImageData(988,352,1,1).data[3]>0));
  const clickAt=async selector=>{let r=await p.locator(selector).boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2);};
  await clickAt('[data-st="9"]');assert.deepEqual(await p.evaluate(()=>clicks),['9']);
  await clickAt('[data-st="10"]');assert.deepEqual(await p.evaluate(()=>clicks),['9']);
  await p.evaluate(()=>{document.getElementById('stage').dataset.guide='0';paint();});
  assert.equal(await p.locator('.lvln:visible').count(),1);
  await p.evaluate(()=>{
   document.getElementById('stage').dataset.guide='7';
   document.getElementById('ui').innerHTML='<div class="bhud"><div id="actions" class="actions"><button class="act sel" data-act="skill" data-i="0"><b>Attack</b></button><button class="act" data-act="skill" data-i="1"><b>Shield</b></button><button class="act cd" data-act="skill" data-i="2"><b>Heal</b><span class="cdn">2</span></button></div><div class="bright"><button class="btn small" data-act="speed">×2</button><button disabled class="btn small" data-act="skipresult">Result</button></div></div>';paint();
  });
  // The skill tile is transparent: no large rectangular canvas background.
  const alpha=await p.locator('[data-i="1"]').evaluate(e=>{
    const r=e.getBoundingClientRect(),c=document.getElementById('cv'),cr=c.getBoundingClientRect(),g=c.getContext('2d');
    return [g.getImageData(Math.round(r.x-cr.x+3),Math.round(r.y-cr.y+3),1,1).data[3],
      g.getImageData(Math.round(r.x-cr.x+r.width/2),Math.round(r.y-cr.y+50),1,1).data[3]];
  });assert.equal(alpha[0],0);assert(alpha[1]>0);
  await clickAt('[data-i="1"]');assert.deepEqual(await p.evaluate(()=>clicks),['9','1']);
  await clickAt('[data-i="2"]');assert.deepEqual(await p.evaluate(()=>clicks),['9','1']);
  await clickAt('[data-act="speed"]');assert.deepEqual(await p.evaluate(()=>clicks),['9','1','speed']);
  await clickAt('[data-act="skipresult"]');assert.deepEqual(await p.evaluate(()=>clicks),['9','1','speed']);
  await p.mouse.click(200,460);assert.equal(await p.evaluate(()=>clicks.at(-1)),'canvas');
  await p.evaluate(()=>{document.getElementById('modal').classList.add('on');paint();});
  await clickAt('[data-i="1"]');assert.equal(await p.evaluate(()=>clicks.at(-1)),'canvas');
  await p.evaluate(()=>{document.getElementById('modal').classList.remove('on');paint();});
  await p.evaluate(()=>{MBVkCanvasUi.toggleTools();paint();});
  assert(await p.evaluate(()=>document.getElementById('cv').getContext('2d').getImageData(851,571,1,1).data[3]>0));
  await p.mouse.click(1000,696);await p.evaluate(()=>paint()); // OFF
  assert.equal(await p.locator('[data-i="1"]').evaluate(e=>getComputedStyle(e).opacity),'1');
  const css=await p.locator('[data-i="1"]').evaluate(e=>{let s=getComputedStyle(e);return {background:s.backgroundColor,filter:s.filter,transform:s.transform,border:s.borderTopWidth};});
  assert.deepEqual(css,{background:'rgba(0, 0, 0, 0)',filter:'none',transform:'none',border:'0px'});
  await p.evaluate(()=>{MBVkCanvasUi.toggleTools();MBVkCanvasUi.setMode('auto');paint();});
  assert.equal(await p.evaluate(()=>MBVkCanvasUi.getMode()),'auto');
  assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('mb-canvas-hud')),true);
  assert.equal(await p.evaluate(()=>document.getElementById('cv').getContext('2d').getImageData(1000,696,1,1).data[3]),0);
  // Original skill images (three different icons) rather than the two identical wave effects.
  await p.evaluate(()=>{
    document.querySelectorAll('#actions .act').forEach((el,i)=>{
      const im=new Image();im.className='act-ic';im.src='assets/fx/sk_knight_'+(i+1)+'.webp';el.prepend(im);
    });
  });
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('#actions img')).every(i=>i.complete&&i.naturalWidth));
  await p.evaluate(()=>{paint();});
  assert.equal(await p.locator('#actions img').count(),3);
  assert.equal(new Set(await p.locator('#actions img').evaluateAll(es=>es.map(e=>e.src))).size,3);
  await p.evaluate(()=>{
    document.getElementById('ui').innerHTML='<div class="camphead">Chapter</div><button class="bossb" data-act="boss"><span class="bport"><span class="pt" style="width:90px;height:90px;background-image:url(assets/fx/sk_knight_1.webp);background-size:120px 120px;background-position:-15px -15px"></span></span><span class="bframe"></span><span class="btxt"><b>Boss</b><i>Mechanic</i></span></button>';
    paint();
  });
  // Compare part of the actual original banner, away from text/portrait, against a reference draw.
  await p.waitForFunction(async()=>{
    const r=document.querySelector('.bossb').getBoundingClientRect(),c=document.getElementById('cv'),cr=c.getBoundingClientRect();
    const im=new Image();im.src='assets/ui/cmp_boss.webp';await im.decode();paint();
    const ref=document.createElement('canvas');ref.width=r.width;ref.height=r.height;
    const g=ref.getContext('2d');g.drawImage(im,0,0,r.width,r.height);
    const x=Math.floor(r.width*.85),y=Math.floor(r.height*.40),w=30,h=30;
    const a=g.getImageData(x,y,w,h).data,b=c.getContext('2d').getImageData(Math.round(r.x-cr.x)+x,Math.round(r.y-cr.y)+y,w,h).data;
    let opaque=0,delta=0;for(let i=0;i<a.length;i+=4){if(a[i+3]>200){opaque++;for(let j=0;j<4;j++)delta+=Math.abs(a[i+j]-b[i+j]);}}
    return opaque>50&&delta/(opaque*4)<8;
  },null,{timeout:10000});
  await clickAt('.bossb');assert.equal(await p.evaluate(()=>clicks.at(-1)),'boss');
  await p.evaluate(()=>{document.querySelector('.bossb').classList.add('locked');paint();});
  const count=await p.evaluate(()=>clicks.length);
  await clickAt('.bossb');assert.equal(await p.evaluate(()=>clicks.length),count);
  // Backing store doubles, the visual canvas and the hit targets must not.
  await p.evaluate(()=>{const c=document.getElementById('cv');c.width=2560;c.height=1440;document.querySelector('.bossb').classList.remove('locked');paint();});
  const high=await p.evaluate(()=>{const c=document.getElementById('cv'),r=c.getBoundingClientRect(),b=document.querySelector('.bossb').getBoundingClientRect();return {w:r.width,h:r.height,alpha:c.getContext('2d').getImageData(Math.round((b.left-r.left+b.width*.85)*2),Math.round((b.top-r.top+b.height*.4)*2),1,1).data[3]};});
  assert.equal(high.w,1280);assert.equal(high.h,720);assert(high.alpha>0,'High DPI boss canvas marker missing');
  await clickAt('.bossb');assert.equal(await p.evaluate(()=>clicks.length),count+1);
  console.log('Canvas UI: pixel output, toggle, levels, skills, cooldown, modal and click routing passed.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
