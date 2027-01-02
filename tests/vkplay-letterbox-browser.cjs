'use strict';
// Browser fixture: real production styles, platform mode and loading component;
// local static files only, no game accounts, APIs, SDKs or server writes.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const base=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(base,f),'utf8');
const css=read('index.html').match(/<style>\s*\/\* VK Play: pre-blurred[\s\S]*?<\/style>/)[0];
const fixture='<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/style.css">'+css+
  '<div id="stage"><canvas id="cv" width="1280" height="720"></canvas><div id="ui"></div><div id="modal"></div></div>'+
  '<script src="/js/loading-art.js"></script><script>window.MBLoadingArt.show(document.getElementById("ui"),"startup","");</script>'+
  '<script src="/js/vkplay-letterbox.js"></script><script src="/js/vkplay-ui.js"></script>';
const mime={'.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
(async()=>{
  const server=http.createServer((req,res)=>{
    const dest=new URL(req.url,'http://127.0.0.1').pathname;
    if(dest==='/'){res.setHeader('content-type','text/html');return res.end(fixture);}
    const f=path.resolve(base,'.'+dest);
    if(!f.startsWith(base+path.sep)||!fs.existsSync(f)){res.statusCode=404;return res.end();}
    res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
    const page=await browser.newPage({viewport:{width:2048,height:1180}});
    const url='http://127.0.0.1:'+server.address().port;
    await page.goto(url);
    const val=()=>page.evaluate(()=>document.documentElement.style.getPropertyValue('--mb-vkp-letterbox'));
    const fit=()=>page.evaluate(()=>{
      if(!MBVkUi.fitStage(document.getElementById('stage'),{w:innerWidth,h:innerHeight,ox:0,oy:0},1280,720,Math.min(innerWidth/1280,innerHeight/720),0,0)){
        const st=document.getElementById('stage'),k=Math.min(innerWidth/1280,innerHeight/720);
        st.style.left=st.style.top='50%';st.style.transform='translate(-50%, -50%) scale('+k+')';st.style.transformOrigin='center';
      }
    });
    await page.waitForFunction(()=>document.querySelector('.loading-bg').naturalWidth>0);
    assert.equal(await val(),'','normal platforms must not build the VK ambient image');
    assert.equal(await page.evaluate(()=>getComputedStyle(document.body,'::before').filter),'blur(16px)');
    // Late SDK activation.
    await page.evaluate(()=>MBVkUi.enable());
    await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--mb-vkp-letterbox').includes('data:image/png'));
    const loading=await val();
    await fit();
    const style=await page.evaluate(()=>{
      const body=getComputedStyle(document.body,'::before'),main=getComputedStyle(document.querySelector('.loading-bg'));
      return {bg:body.backgroundImage,filter:body.filter,transform:body.transform,pointerEvents:body.pointerEvents,main:main.filter};
    });
    assert(style.bg.includes('data:image/png'));assert.equal(style.filter,'none');assert.equal(style.transform,'none');assert.equal(style.pointerEvents,'none');assert.equal(style.main,'none');
    const size=await page.evaluate(async()=>{
      const img=new Image(),src=document.documentElement.style.getPropertyValue('--mb-vkp-letterbox').slice(5,-2);
      img.src=src;await img.decode();return [img.naturalWidth,img.naturalHeight];
    });
    assert.deepEqual(size,[64,36]);
    assert.equal(await page.locator('.loading-bg').evaluate(e=>e.naturalWidth),1920);
    for(const [width,height] of [[2048,1180],[1024,768],[1600,900],[1920,850]]){
      await page.setViewportSize({width,height});await fit();
      const bounds=await page.locator('#stage').boundingBox(),k=Math.min(width/1280,height/720);
      assert(Math.abs(bounds.width-1280*k)<=2&&Math.abs(bounds.height-720*k)<=2);
      assert(Math.abs(bounds.x-(width-bounds.width)/2)<=2&&Math.abs(bounds.y-(height-bounds.height)/2)<=2);
      assert.equal(await val(),loading);
      if(process.env.VK_EDGE_SCREENSHOTS)await page.screenshot({path:process.env.VK_EDGE_SCREENSHOTS+'/vk-edge-'+width+'x'+height+'.png'});
    }
    await page.evaluate(()=>document.body.style.setProperty('--mb-ambient-bg','url("assets/bg/fon_menu_hd.webp?v=18806")'));
    assert.equal(await val(),loading,'loading illustration must take priority over the scene under it');
    await page.evaluate(()=>document.getElementById('ui').innerHTML='');
    await page.waitForFunction(previous=>document.documentElement.style.getPropertyValue('--mb-vkp-letterbox')!==previous,loading);
    const menu=await val();assert(menu.includes('data:image/png'));
    await page.evaluate(()=>window.MBLoadingArt.show(document.getElementById('ui'),'startup',''));
    await page.waitForFunction(previous=>document.documentElement.style.getPropertyValue('--mb-vkp-letterbox')===previous,loading);
    // New document with early manual/launcher mode, without relying on SDK timing.
    await page.goto(url+'/?mb-ui-safe=1');
    await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--mb-vkp-letterbox').includes('data:image/png'));
    assert.equal(await val(),loading);
    console.log('PASS: VK-only rasterized letterbox, startup/menu/re-entry, 4 viewport sizes, sharp original art, no compositor filter, non-VK untouched.');
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(err=>{console.error(err);process.exitCode=1;});
