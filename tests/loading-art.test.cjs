'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),create=require('../js/loading-art');
process.chdir(path.join(__dirname,'..'));
const expected=['01-forest','02-mine','03-swamp','04-crystal','05-tower','06-foundry','07-lich'];
const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
const env={localStorage,random:()=>.9999,setTimeout,clearTimeout};
const art=create(env);assert.deepEqual(art.KEYS,expected);assert.equal(art.STARTUP_KEY,'07-lich');
function root(){
 const picture={complete:true,naturalWidth:1920,style:{},addEventListener(){}};
 const bar={setAttribute(k,v){this[k]=v}},label={},fill={style:{}};
 const box={querySelector:q=>({'.loading-bg':picture,'.loading-bar':bar,'.loading-bar i':fill,'.load-label':label}[q])};
 return {innerHTML:'',querySelector:()=>box};
}
for(const last of expected){
 localStorage.setItem(art.STORE_KEY,last);
 const a=create(env);const preload=a.preloadStartup(null);const r=root();const screen=a.show(r,'startup','');
 assert.equal(screen.key,'07-lich');assert(r.innerHTML.includes(preload));assert(preload.startsWith('assets/loading/07-lich.webp?'));
 assert(r.innerHTML.includes('title_logo.png')&&r.innerHTML.includes('alex-leader-games.webp'));
 assert.notEqual(a.show(root(),'battle','Test').key,'07-lich');
 assert.equal(a.show(root(),'battle','Test').key,'07-lich');
}
for(const last of expected){
 for(const [i,key] of expected.filter(k=>k!==last).entries()){
   localStorage.setItem(art.STORE_KEY,last);
   assert.equal(create({localStorage,random:()=> (i+.5)/6}).choose(),key);
 }
}
const noStorage=create({get localStorage(){throw Error('denied')},random:()=>.9999});assert.equal(noStorage.show(root(),'startup','').key,'07-lich');assert.notEqual(noStorage.choose(),'07-lich');
for(const key of expected){const b=fs.readFileSync(art.url(key).split('?')[0]);assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8 ');assert.equal(b.readUInt16LE(26)&0x3fff,1920);assert.equal(b.readUInt16LE(28)&0x3fff,1080);}
const html=fs.readFileSync('index.html','utf8'),ui=fs.readFileSync('js/ui.js','utf8');
assert(html.includes('href="'+art.url('07-lich')+'"'));assert(html.includes("window.MBLoadingArt.show(document.getElementById('ui'),'startup','')"));
assert(html.indexOf('js/loading-art.js')<html.indexOf('js/ui.js'));
assert(ui.includes("MBLoadingArt.show(ui,'startup','')"));assert(ui.includes('ART.load(p => window.MBLoadingArt.update(loadingScreen,p)'));
assert(ui.includes('MBLoadingArt.waitForArt(loadingScreen,2000).then(startAssetLoad)'));assert(ui.includes("MBLoadingArt.show(ui,'battle',T("));
assert(ui.includes('MBNewYearAnnouncement?.install'));assert(ui.includes('if(!await prepareActiveSession())return'));
console.log('PASS fixed Lich startup before SDK boot, all seven 1920×1080 artworks, repeat-free fair rotation after startup, isolated cosmetic storage, separate logo and unchanged platform/session/New Year entry points.');
