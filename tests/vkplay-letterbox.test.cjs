'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../js/vkplay-letterbox.js'),'utf8');
const property='--mb-vkp-letterbox';
function fixture({safe=false,loading=null}={}){
  const values=new Map(),events={},observers=[],requests=[],outputs=[];
  let ambient='',enabled=safe,canvasCount=0;
  const html={classList:{contains:c=>c==='vkplay-ui-safe'&&enabled},style:{setProperty:(k,v)=>values.set(k,v)}};
  const body={style:{getPropertyValue:()=>ambient}};
  const ui={querySelector:()=>loading};
  class ImageMock{
    constructor(){this.naturalWidth=1920;this.naturalHeight=1080;this.complete=false;this.events={};}
    addEventListener(name,fn){this.events[name]=fn;}
    set src(value){this.source=value;requests.push(this);}
    resolve(){this.complete=true;this.events.load?.();}
  }
  class MutationObserver{constructor(fn){observers.push(fn);}observe(){}}
  const doc={documentElement:html,body,getElementById:()=>ui,createElement(name){
    assert.equal(name,'canvas');canvasCount++;
    const canvas={width:0,height:0,source:'',getContext(){return {
      drawImage(im){canvas.source=im.source;},getImageData(){
        const data=new Uint8ClampedArray(canvas.width*canvas.height*4);
        for(let i=0;i<data.length;i+=4){const x=(i/4)%canvas.width;const v=x%2?255:0;data.set([v,v,v,255],i);}
        return {data};
      },putImageData(pixels){assert(pixels.data[4]>0&&pixels.data[4]<255,'alternating sharp stripes must be softened');}
    };},toDataURL(){outputs.push([canvas.source,canvas.width,canvas.height]);return 'data:image/png;base64,'+canvas.source;}};
    return canvas;
  }};
  const win={document:doc,Image:ImageMock,MutationObserver,addEventListener:(name,fn)=>{events[name]=fn;}};
  vm.runInNewContext(src,{window:win,Map,Uint8ClampedArray,Math});
  return {values,requests,outputs,get canvasCount(){return canvasCount;},enable(){enabled=true;events['mb-vkp-ui-change']();},
    changeAmbient(v){ambient='url("'+v+'")';observers.forEach(fn=>fn());},changeLoading(v){loading=v;observers.forEach(fn=>fn());}};
}
function loaded(src){return {source:src,naturalWidth:1920,naturalHeight:1080,complete:true,getAttribute:()=>src};}
test('non-VK Play does nothing; SDK activation uses loading art',()=>{
  const f=fixture({loading:loaded('loading-a')});assert.equal(f.canvasCount,0);assert.equal(f.values.size,0);
  f.enable();assert.deepEqual(f.outputs,[['loading-a',64,36]]);
  assert.equal(f.values.get(property),'url("data:image/png;base64,loading-a")');
  f.enable();assert.equal(f.canvasCount,1);
});
test('loading takes priority, and going back uses cached scene and loading rasters',()=>{
  const f=fixture({safe:true,loading:loaded('loading-a')});
  f.changeAmbient('assets/bg/fon_mine.jpg');assert.equal(f.requests.length,0);
  f.changeLoading(null);assert.equal(f.requests.length,1);f.requests[0].resolve();
  assert.match(f.values.get(property),/fon_mine/);
  f.changeLoading(loaded('loading-a'));assert.match(f.values.get(property),/loading-a/);assert.equal(f.canvasCount,2);
  f.changeLoading(null);assert.match(f.values.get(property),/fon_mine/);assert.equal(f.requests.length,1);
});
test('out-of-order scene completion never replaces the latest background',()=>{
  const f=fixture({safe:true});assert.equal(f.requests.length,1);
  f.changeAmbient('assets/bg/fon_mine.jpg');assert.equal(f.requests.length,2);
  f.requests[1].resolve();const latest=f.values.get(property);assert.match(latest,/fon_mine/);
  f.requests[0].resolve();assert.equal(f.values.get(property),latest);
});
test('entry point only overrides the backplate and leaves sync cache fix intact',()=>{
  const file=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.match(file,/html\.vkplay-ui-safe body::before\s*\{/);
  assert.match(file,/var\(--mb-vkp-letterbox, none\)/);
  assert(file.indexOf('vkplay-letterbox.js')<file.indexOf('vkplay-ui.js'));
  assert(file.includes('net.js?v=powercards-global2-vkplay-sync'));
  assert(file.includes('core.js?v=powercards-global2-vkplay-sync'));
});
