'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),MB=require('../js/core');
const make=()=>{const s=MB.newSave();s.gems=12000;return s;};
const lyra=MB.SKIN_PACKS.find(p=>p.id==='knight_leg'),torvald=MB.SKIN_PACKS.find(p=>p.id==='viking_leg');
assert.equal(lyra.gems,5000);assert.equal(torvald.gems,lyra.gems);
let s=make(),before=JSON.stringify(s);s.gems=4999;const poor=JSON.stringify(s);assert.equal(MB.buySkinPack(s,'knight_leg'),null);assert.equal(JSON.stringify(s),poor);
s=make();s.unlocked=['viking'];before=JSON.stringify(s);assert.equal(MB.buySkinPack(s,'knight_leg'),null);assert.equal(JSON.stringify(s),before);
s=make();const items=MB.buySkinPack(s,'knight_leg');assert.equal(s.gems,7000);assert.equal(items.length,5);assert.equal(new Set(items.map(x=>x.id)).size,5);assert.equal(s.skins.knight,'knight_leg');assert.equal(s.skinUse.knight,'knight_leg');
const purchased=JSON.stringify(s);assert.equal(MB.buySkinPack(s,'knight_leg'),null);assert.equal(MB.grantSkinPack(s,'knight_leg'),null);assert.equal(JSON.stringify(s),purchased);
for(const i of items){
 assert.equal(i.r,4);assert.equal(i.ch,5);assert.equal(i.heroOnly,'knight');assert.equal(i.skinIcon,'knight_leg');
 assert(MB.canEquipItem(s,'knight',i));for(const hero of MB.HERO_ORDER.filter(x=>x!=='knight'))assert(!MB.canEquipItem(s,hero,i));
 for(const [up,rank] of [[0,0],[20,2],[60,5]]){const enhanced={...i,up,rank};assert(MB.itemScore(enhanced)>MB.itemScore({...enhanced,skinIcon:null}));const base=MB.itemStats({...enhanced,skinIcon:'viking_leg',heroOnly:'viking'});assert.deepEqual(base,MB.itemStats({...enhanced,skinIcon:null}));}
 const file='assets/ui/'+(i.slot==='chest'?'armor':i.slot)+'_knight_leg.webp';assert(fs.existsSync(require('node:path').join(__dirname,'..',file)));
}
const v0=MB.heroStats(s,'viking');for(const i of items)s.heroes.viking.equip[i.slot]=i.id;assert.deepEqual(MB.heroStats(s,'viking'),v0);
const k0=MB.heroStats(s,'knight');for(const i of items)s.heroes.knight.equip[i.slot]=i.id;assert(MB.heroStats(s,'knight').power>k0.power);
s.avatar='knight';assert.deepEqual(MB.avatarAppearance(s),{avatar:'knight',avatarSkin:'knight_leg'});assert.equal(MB.publicAvatarSkin({avatar:'viking',avatarSkin:'knight_leg'}),null);delete s.skinUse.knight;assert.equal(MB.avatarAppearance(s).avatarSkin,null);assert.equal(MB.ownedActiveSkin(s,'knight'),null);s.skinUse.knight='knight_leg';assert.equal(MB.ownedActiveSkin(JSON.parse(JSON.stringify(s)),'knight'),'knight_leg');
const other=MB.buySkinPack(s,'viking_leg');assert.equal(s.gems,2000);assert.equal(other.length,5);assert.equal(s.skins.knight,'knight_leg');assert.equal(s.skins.viking,'viking_leg');
console.log('PASS Lyra pack purchase, cost, stats, ownership, portrait and Torvald compatibility');
