/* Browser fixture: npm install --no-save playwright && npx playwright install chromium
   Then: node tests/vkplay-ui-browser.cjs
   Tests the production CSS/scale and DOM controls without loading the game/server. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({viewport:{width:1024,height:768}});
    await p.setContent('<div id="stage" data-guide="7"><canvas id="cv" width="1280" height="720"></canvas><div id="ui"></div><div id="modal"></div></div>');
    await p.addStyleTag({content:read('style.css')});
    await p.addScriptTag({content:read('js/vkplay-ui.js')});
    await p.evaluate(() => {
      MBVkUi.enable();
      window.clicks = [];
      document.getElementById('stage').addEventListener('click', e => {
        const button = e.target.closest('button');
        clicks.push(button ? button.dataset.st || button.dataset.i : e.target.id);
      });
      window.fitTest = () => MBVkUi.fitStage(document.getElementById('stage'),{w:innerWidth,h:innerHeight,ox:0,oy:0},1280,720,Math.min(innerWidth/1280,innerHeight/720),0,0);
      window.showLevels = () => {
        document.getElementById('ui').innerHTML = Array.from({length:10},(_,i) =>
          '<button class="lvln '+(i===9?'locked':i===8?'open':'done')+'" data-act="stage" data-st="'+(i+1)+'" style="left:'+(371+i%5*185)+'px;top:'+(i>4?290:165)+'px"><span class="n">'+(i+1)+'</span></button>').join('');
      };
      window.showActions = () => {
        document.getElementById('ui').innerHTML='<div class="bhud"><div class="actions" id="actions" data-expected="3"><button class="act sel" data-act="skill" data-i="0">Attack</button><button class="act" data-act="skill" data-i="1">Shield</button><button class="act cd" data-act="skill" data-i="2">Heal</button></div><div id="hint" class="hint">Choose target</div></div>';
      };
      showLevels();
    });
    for (const [width,height] of [[1024,768],[1920,1080],[1366,768],[800,600]]) {
      await p.setViewportSize({width,height});
      assert.equal(await p.evaluate(()=>fitTest()),true,'CSS zoom must work at '+width+'x'+height);
      const rect=await p.locator('#stage').boundingBox();
      const k=Math.min(width/1280,height/720);
      assert(Math.abs(rect.width-1280*k)<=2 && Math.abs(rect.height-720*k)<=2);
      assert.equal(await p.locator('.lvln:visible').count(),10);
    }
    await p.locator('[data-st="9"]').click();
    assert.equal(await p.evaluate(()=>clicks.at(-1)),'9');
    assert.equal(await p.locator('[data-st="10"]').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
    await p.evaluate(()=>document.getElementById('stage').dataset.guide='0');
    assert.equal(await p.locator('.lvln:visible').count(),1);
    await p.evaluate(()=>{ document.getElementById('stage').dataset.guide='7'; showActions(); });
    assert.equal(await p.locator('.act:visible').count(),3);
    await p.locator('[data-i="1"]').click();
    assert.equal(await p.evaluate(()=>clicks.at(-1)),'1');
    assert.equal(await p.locator('[data-i="2"]').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
    // Empty row space must not steal clicks from canvas.
    const rect=await p.locator('#actions').boundingBox();
    await p.mouse.click(rect.x+5,rect.y+rect.height/2);
    assert.equal(await p.evaluate(()=>clicks.at(-1)),'cv');
    await p.evaluate(()=>document.getElementById('modal').classList.add('on'));
    assert.equal(await p.locator('[data-i="1"]').evaluate(e=>{
      const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).id;
    }),'modal');
    await p.evaluate(()=>{document.getElementById('modal').classList.remove('on'); document.getElementById('stage').dataset.guide='0';});
    assert.equal(await p.locator('.act:visible').count(),1);
    assert.match(await p.evaluate(()=>MBVkUi.report()),/skills DOM=3\/3/);
    console.log('Browser fixture passed: scale, levels, skills, clicks, modal, guide.');
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
