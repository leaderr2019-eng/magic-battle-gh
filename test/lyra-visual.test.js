'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),MB=require('../js/core');
const storage=new Map([['magicbattle_pt_v1',JSON.stringify({knight:[15,20,1],viking:[22,30,1]})]]);
class ImageStub{constructor(){this.complete=true;this.naturalWidth=1;}set src(v){this._src=v;}get src(){return this._src;}}
const ctx={window:{MB},Image:ImageStub,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setTimeout(){}};
vm.createContext(ctx);
for(const f of ['sprites.js','sprite-geometry.js','abyss-sprite-settings.js','art.js'])vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../js',f),'utf8'),ctx);
(async()=>{
 const A=MB.ART;assert.deepEqual(JSON.parse(storage.get('magicbattle_pt_v1')),{knight:[15,20,1],viking:[22,30,1]});
 await A.ensureSprites(['knight_idle','viking_leg_idle',...['idle','throw','hit','special','victory','defeat'].map(p=>'knight_leg_'+p)]);
 assert.equal(A.skinScale('knight'),1);assert.equal(A.inventorySkinStyle('knight'),'');
 const base=A.ptState('knight',58,null);assert.equal(base.sx,15);
 A.heroArt.knight='knight_leg';assert.equal(A.skinScale('knight'),1.023);assert(A.inventorySkinStyle('knight').includes('scale(1.082,1.023)'));
 const gold=A.ptState('knight',58);assert.equal(gold.sx,135);assert.equal(gold.sy,66);
 const goldIdle=A.sprite('knight','idle');const k=185*A.skinScale('knight')/goldIdle.h;
 const baseW=185*460/433,goldW=1195*k*goldIdle.sx,goldH=1190*k;
 assert(Math.abs(goldW/baseW-1)<.01);assert(Math.abs(goldH/185-1)<.01);
 for(const pose of ['idle','throw','hit','special','victory','defeat'])assert.equal(A.sprite('knight',pose).sx,1.058);
 assert.equal(A.ptState('knight',58,null).sx,15);delete A.heroArt.knight;assert.equal(A.skinScale('knight'),1);assert.equal(A.inventorySkinStyle('knight'),'');
 A.heroArt.viking='viking_leg';assert.equal(A.skinScale('viking'),1.08);assert.equal(A.inventorySkinStyle('viking'),'transform:scale(1.08);transform-origin:50% 100%');
 console.log('PASS Lyra visible size matches base within 1% in both dimensions, all six poses, portrait migration and original skin isolation; Torvald unchanged.');
})().catch(e=>{console.error(e);process.exitCode=1;});
