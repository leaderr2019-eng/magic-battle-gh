/* Render actual showItem markup with isolated item/account mocks, no network/game writes. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ui=read('js/ui.js');
const source=ui.slice(ui.indexOf('  function showItem(id)'),ui.indexOf('  function showScrapModal()'));
function itemMarkup({owner=null,locked=false,up=true,rank=false,need=false,exclusive=false,hero='Торвальд',poor=false}={}){
 let result;
 const it={id:1,r:1,slot:'boots',up:need?10:0,rank:need?0:1,locked,heroOnly:exclusive?'archer':null};
 const MB={findItem:()=>it,ownerOf:()=>owner,RARITY:[{}, {maxUp:20}],canUpgrade:()=>up&&!need,needRank:()=>need,
 upgradeCost:()=>30,rankCap:()=>3,canRankUp:()=>rank,rankCost:()=>999};
 const ctx={MB,heroTab:'viking',save:{sparks:poor?0:10000,ore:poor?0:10000},heroLoc:k=>k==='archer'?'Ярра Огнецвет':hero,
 itemCardHtml:()=>'<div class="card"><div class="slot big"></div><div><b style="font-size:22px">Сапоги</b><ul><li>Защита +2</li><li>Скорость хода +2</li><li>Уворот +2%</li></ul></div></div>',
 ic:()=>'<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="10" fill="gold"/></svg>',scrapValue:()=>1,openModal:html=>result=html};
 vm.createContext(ctx);vm.runInContext(source+'\nshowItem(1);',ctx);
 return result;
}
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080}});
  await p.route('http://equipment-fixture.test/**',async route=>{
   const f=new URL(route.request().url()).pathname.slice(1);
   if(!f)return route.fulfill({contentType:'text/html',body:'<!doctype html><html></html>'});
   if(!f.startsWith('assets/fonts/')||f.includes('..'))return route.abort();
   const file=path.join(__dirname,'..',f);
   if(!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file});
  });
  await p.goto('http://equipment-fixture.test/');
  await p.setContent('<div id="stage"><canvas id="cv" width="1280" height="720"></canvas><div id="ui"></div><div id="modal" class="on"></div></div>');
  await p.addStyleTag({content:read('style.css')});
  await p.addScriptTag({content:read('js/vkplay-ui.js')});
  await p.evaluate(()=>{window.actions=[];document.addEventListener('click',e=>{const b=e.target.closest('button');if(b)actions.push(b.dataset.act);});});
  const variants=[
    {name:'four actions',args:{},count:4,oneRow:true},
    {name:'five actions',args:{rank:true,hero:'Торвальд Золотой'},count:5},
    {name:'locked item',args:{locked:true,rank:true},count:5},
    {name:'equipped item',args:{owner:'viking',rank:true},count:5},
    {name:'other owner',args:{owner:'archer',rank:true},count:5},
    {name:'rank required',args:{need:true,poor:true,rank:false},count:4},
    {name:'exclusive',args:{exclusive:true,rank:true},count:5},
    {name:'max level',args:{up:false,rank:false},count:3},
  ];
  for(const mode of ['zoom','transform']){
   for(const [w,h] of [[800,600],[1366,768],[1920,1080],[2048,1152]]){
    await p.setViewportSize({width:w,height:h});
    await p.evaluate(({mode,w,h})=>{
      const st=document.getElementById('stage'),k=Math.min(w/1280,h/720);
      if(mode==='zoom'){MBVkUi.enable();if(!MBVkUi.fitStage(st,{w,h,ox:0,oy:0},1280,720,k,0,0))throw Error('zoom failed');}
      else{document.documentElement.classList.remove('vkplay-ui-safe');st.style.zoom='';st.style.left=(w-1280*k)/2+'px';st.style.top=(h-720*k)/2+'px';st.style.transform='scale('+k+')';}
    },{mode,w,h});
    for(const v of variants){
     await p.evaluate(html=>{document.getElementById('modal').innerHTML=html;},itemMarkup(v.args));
     await p.evaluate(()=>document.fonts.ready);
     const bounds=await p.locator('.item-detail').evaluate(panel=>{
      const box=panel.getBoundingClientRect(), footer=panel.querySelector('.foot'),f=footer.getBoundingClientRect();
      return {box:{l:box.left,r:box.right,t:box.top,b:box.bottom},footer:{l:f.left,r:f.right,t:f.top,b:f.bottom},
       buttons:Array.from(footer.querySelectorAll('button'),el=>{const b=el.getBoundingClientRect();return {l:b.left,r:b.right,t:b.top,b:b.bottom,scroll:el.scrollWidth,client:el.clientWidth,disabled:el.disabled};})};
     });
     assert.equal(bounds.buttons.length,v.count,v.name);
     for(const b of bounds.buttons){
      assert(b.l>=bounds.footer.l-1&&b.r<=bounds.footer.r+1&&b.t>=bounds.footer.t-1&&b.b<=bounds.footer.b+1,JSON.stringify({mode,w,h,name:v.name,bounds}));
      assert(b.l>bounds.box.l+3&&b.r<bounds.box.r-3&&b.b<bounds.box.b-3,JSON.stringify({mode,w,h,name:v.name,bounds}));
      assert(b.scroll<=b.client+1,'text overflow '+v.name);
     }
     if(v.oneRow)assert(Math.max(...bounds.buttons.map(b=>b.t))-Math.min(...bounds.buttons.map(b=>b.t))<=2,'four ordinary actions must fit one row');
    }
   }
  }
  await p.evaluate(html=>{document.getElementById('modal').innerHTML=html;},itemMarkup());
  for(const action of ['equip','upgrade','togglelock','scrap'])await p.locator('.item-detail [data-act="'+action+'"]').click();
  assert.deepEqual(await p.evaluate(()=>actions),['equip','upgrade','togglelock','scrap']);
  console.log('Equipment: 64 layout cases, four actions in one row, all buttons within panel, text and click checks passed.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
