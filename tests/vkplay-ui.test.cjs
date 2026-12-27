const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const moduleSource = read('js/vkplay-ui.js');
const ui = read('js/ui.js');
const css = read('style.css');
const index = read('index.html');
const vkplay = read('js/vkplay.js');

function boot({ search = '', referrer = '', hostname = 'example.test', origins = [], vk = false, pkb = false, supports = true } = {}) {
  const values = new Set(), events = [];
  const document = { documentElement: { classList: { contains: c => values.has(c), add: c => values.add(c) } }, referrer };
  const window = { document, location: { search, hostname, ancestorOrigins: origins },
    __IS_VK: vk, __pkbExpected: pkb, CSS: { supports: () => supports },
    addEventListener() {}, dispatchEvent: e => events.push(e.type) };
  vm.runInNewContext(moduleSource, { window, URL, URLSearchParams, Event });
  return { api: window.MBVkUi, values, events };
}

test('VK Play host/referrer/ancestor or manual override activates only visual mode', () => {
  for (const options of [{hostname:'vkplay.ru'}, {referrer:'https://games.vkplay.com/a'}, {origins:['https://vkplay.ru']}, {search:'?mb-ui-safe=1'}]) {
    const { values, events } = boot(options);
    assert(values.has('vkplay-ui-safe')); assert.deepEqual(events, ['mb-vkp-ui-change']);
  }
  for (const options of [{}, {referrer:'https://notvkplay.ru'}, {referrer:'https://vkplay.ru.evil.test'}, {referrer:'https://vkplay.ru', vk:true}, {referrer:'https://vkplay.ru', pkb:true}]) {
    assert.equal(boot(options).values.size, 0);
  }
  const b = boot(); b.api.enable(); b.api.enable(); assert.deepEqual(b.events, ['mb-vkp-ui-change']);
});

test('layout scales canvas and HUD using centered, panned coordinates without transform', () => {
  const b = boot({search:'?mb-ui-safe=1'});
  for (const [w,h,k,panX,panY] of [[1280,720,1,0,0],[1920,1080,1.5,0,0],[1024,768,.8,0,0],[1000,700,.78125,0,0],[1000,700,1.5625,55,-25]]) {
    const st = { style:{}, dataset:{}, getBoundingClientRect() {
      const z = +this.style.zoom;
      return {width:1280*z, height:720*z, left:parseFloat(this.style.left)*z, top:parseFloat(this.style.top)*z};
    }};
    assert(b.api.fitStage(st,{w,h,ox:7,oy:3},1280,720,k,panX,panY));
    assert.equal(st.style.transform,'none'); assert.equal(st.dataset.mbScale,'zoom');
    assert(Math.abs(st.getBoundingClientRect().left - (7+(w-1280*k)/2+panX)) < .001);
    assert(Math.abs(st.getBoundingClientRect().top - (3+(h-720*k)/2+panY)) < .001);
  }
});

test('normal mode and incompatible zoom engine fall back to existing fit', () => {
  let st={style:{},dataset:{},getBoundingClientRect:()=>({width:0,height:0,left:0,top:0})};
  const v={w:800,h:600,ox:0,oy:0};
  assert.equal(boot().api.fitStage(st,v,1280,720,.625,0,0),false);
  assert.deepEqual(st.style,{});
  for (const supports of [true,false]) {
    assert.equal(boot({search:'?mb-ui-safe=1',supports}).api.fitStage(st,v,1280,720,.625,0,0),false);
    assert.equal(st.style.zoom,''); assert.equal(st.dataset.mbScale,'transform-fallback');
  }
});

test('renderActions preserves nodes across selection, updates cooldowns and recovers missing DOM', () => {
  // Execute the actual renderActions implementation with minimal DOM doubles.
  const source = ui.slice(ui.indexOf('  function renderActions(u)'), ui.indexOf('  /* ---------- Бой: цикл ---------- */'));
  const a = { dataset:{}, children:[], set innerHTML(markup) {
    this.markup=markup;
    this.children=Array.from(markup.matchAll(/<button[^>]*>/g), () => ({classList:{toggle(_,v){this.selected=v;}}}));
  }, set textContent(v){this.children=[];} };
  const h={style:{},textContent:''}, BV={sel:0,training:false};
  const skills=[{name:'"A"',desc:'<x>',target:'enemy'},{name:'B',desc:'D',target:'ally'},{name:'C',desc:'E',target:'all'}];
  const ctx={a,h,BV,$:s=>s==='#actions'?a:h,skillLoc:(_,i,k)=>skills[i][k],skillIcon:()=>'<img class="act-ic">',
    esc:s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),unitName:()=> 'Hero',T:(r,e)=>e,skipVkPlayTutorial:()=>true};
  vm.createContext(ctx); vm.runInContext(source,ctx);
  const u={key:'knight',side:'hero',skills,cds:[0,0,2]};
  ctx.renderActions(u); assert.equal(a.children.length,3); assert.equal(a.dataset.expected,'3'); assert(a.markup.includes('&quot;A&quot;')); assert(a.markup.includes('&lt;x&gt;')); assert(a.markup.includes('cdn out'));
  const nodes=a.children; BV.sel=1; ctx.renderActions(u); assert.equal(a.children,nodes); assert.equal(nodes[1].classList.selected,true); assert.equal(nodes[0].classList.selected,false);
  u.cds[2]=0; ctx.renderActions(u); assert.notEqual(a.children,nodes); assert(!a.markup.includes('cdn out'));
  a.children.pop(); ctx.renderActions(u); assert.equal(a.children.length,3);
  ctx.renderActions(null); assert.equal(a.children.length,0); assert.equal(a.dataset.expected,'0'); assert.equal(h.style.display,'none');
});

test('cache versions, handshake, original guide/lock guards and z order are present', () => {
  assert.match(index,/style\.css\?v=18702/); assert.match(index,/vkplay-ui\.js\?v=2/); assert.match(index,/vkplay-canvas-ui\.js\?v=18702/); assert.match(index,/vkplay\.js\?v=165/); assert.match(index,/ui\.js\?v=18701/);
  assert(index.indexOf('vkplay-ui.js') < index.indexOf('vkplay.js'));
  assert.match(vkplay,/if \(root\.MBVkUi\) root\.MBVkUi\.enable\(\)/);
  assert.match(ui,/for \(let s = 1; s <= 10; s\+\+\)/);
  assert.match(css,/#stage\[data-guide="0"\] \.lvln:not\(\[data-st="1"\]\)/);
  assert.match(css,/#stage\[data-guide="0"\] \.actions \[data-act="skill"\]:not\(\[data-i="0"\]\)/);
  assert.match(css,/\.lvln\.locked[^}]*pointer-events: none/);
  assert.match(css,/html\.vkplay-ui-safe #cv \{ z-index: 0/);
  assert.match(css,/html\.vkplay-ui-safe #ui \{ z-index: 1/);
  assert.match(css,/html\.vkplay-ui-safe #modal \{ z-index: 20/);
  assert.match(css,/html\.vkplay-ui-safe \.actions \.act\.cd \{ pointer-events: none/);
});

test('dedicated skill art is selected and preloaded even when the FX cache is cold', async () => {
  const helper=ui.slice(ui.indexOf('  function dedicatedSkillIcon'), ui.indexOf('  const bossJournalKey'));
  const icon=ui.slice(ui.indexOf('  function skillIcon'),ui.indexOf('  function renderActions'));
  const urls=[];
  const ctx={ART:{FX_NAMES:['sk_knight_1','sk_knight_2','sk_knight_3','wave'],fx:()=>null},ic:()=>'<svg/>',
    Image:class {set src(v){urls.push(v);this.complete=true;}},setTimeout,clearTimeout};
  vm.createContext(ctx);vm.runInContext(helper+icon,ctx);
  const u={key:'knight',skills:[{fx:'wave'},{fx:'wave'},{fx:'buff'}]};
  for(let i=0;i<3;i++)assert(ctx.skillIcon(u.skills[i],u,i).includes('sk_knight_'+(i+1)+'.webp'));
  assert.equal(ctx.dedicatedSkillIcon({key:'unknown'},0),'');
  await ctx.preloadSkillIcons([u]);
  assert.deepEqual(urls,['assets/fx/sk_knight_1.webp','assets/fx/sk_knight_2.webp','assets/fx/sk_knight_3.webp']);
});
