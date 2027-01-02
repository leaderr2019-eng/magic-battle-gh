/* Approved production-pilot card catalog. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else if(root.MB)root.MB.PowerCards=factory();})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const FIRST_DROP=30, MIN_INTERVAL=150, MAX_INTERVAL=200, SLOT_COST=100, MAX_SLOTS=3;
const CATALOG=Object.freeze([["viking_1","viking","Здоровье","hp",25],["viking_2","viking","Атака","atk",30],["viking_3","viking","Уклонение","dodge",20],["knight_1","knight","Атака","atk",25],["knight_2","knight","Уклонение","dodge",20],["knight_3","knight","Крит. урон","critDmg",30],["gnome_1","gnome","Защита","def",30],["gnome_2","gnome","Здоровье","hp",25],["gnome_3","gnome","Блок","block",15],["witch_1","witch","Лечение","heal",25],["witch_2","witch","Здоровье","hp",20],["witch_3","witch","Стойкость","ctrl",20],["wizard_1","wizard","Спецатаки","spec",30],["wizard_2","wizard","Атака","atk",25],["wizard_3","wizard","Пробивание","pierce",20],["archer_1","archer","Атака","atk",30],["archer_2","archer","Пробивание","pierce",20],["archer_3","archer","Крит. урон","critDmg",25],["boar_1","boar","Здоровье","hp",30],["boar_2","boar","Щиты","shield",25],["boar_3","boar","Лечение","heal",20],["ninja_1","ninja","Уклонение","dodge",20],["ninja_2","ninja","Крит","crit",20],["ninja_3","ninja","Крит. урон","critDmg",35],["burum_1","burum","Лечение","heal",30],["burum_2","burum","Щиты","shield",25],["burum_3","burum","Здоровье","hp",25],["celestia_1","celestia","Лечение","heal",30],["celestia_2","celestia","Спецатаки","spec",25],["celestia_3","celestia","Стойкость","ctrl",20]].map(([id,hero,label,stat,bonus])=>Object.freeze({id,hero,label,stat,bonus,art:'assets/power-cards/'+id+'.webp'})));
const BY_ID=Object.freeze(Object.fromEntries(CATALOG.map(c=>[c.id,c])));
const HEROES=[...new Set(CATALOG.map(c=>c.hero))];
const valid=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(BY_ID,id);
const nonneg=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const cap=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function state(save){
  const q=save?._powerCards||{}, owned=[...new Set(Array.isArray(q.owned)?q.owned.filter(valid):[])], have=new Set(owned), slots={}, equipped={};
  for(const hero of HEROES){
    slots[hero]=cap(nonneg(q.slots?.[hero])||1,1,MAX_SLOTS);
    const old=Array.isArray(q.equipped?.[hero])?q.equipped[hero]:[], used=new Set();
    equipped[hero]=Array.from({length:MAX_SLOTS},(_,i)=>{
      const id=old[i];if(i>=slots[hero]||!have.has(id)||BY_ID[id].hero!==hero||used.has(id))return null;
      used.add(id);return id;
    });
  }
  // Old saves already contain the player's collection. Do not mark the entire
  // historical collection as new when upgrading to the notification feature.
  const unread=[...new Set(Array.isArray(q.unread)?q.unread.filter(id=>have.has(id)):[])];
  // V2 switches to the new drop cadence. Old cards, slots, unread markers
  // and pending reveals survive migration, but the old 50-win timer does not.
  // Never draw random values in state(): rendering/reloading cannot reroll a threshold.
  const current=q.v===2;
  const validTarget=Number.isInteger(q.nextDropAt)&&q.nextDropAt>=MIN_INTERVAL&&q.nextDropAt<=MAX_INTERVAL;
  const nextDropAt=owned.length?(current&&validTarget?q.nextDropAt:null):FIRST_DROP;
  const winsSinceDrop=current&&nextDropAt!==null?cap(nonneg(q.winsSinceDrop),0,nextDropAt-1):0;
  return {v:2,owned,unread,slots,equipped,totalBossWins:nonneg(q.totalBossWins),winsSinceDrop,nextDropAt,pendingReveal:have.has(q.pendingReveal)?q.pendingReveal:null};
}
function write(save,s){save._powerCards=s;return s;}
function unlocked(save,hero){return HEROES.includes(hero)&&Array.isArray(save?.unlocked)&&save.unlocked.includes(hero);}
function remaining(save,q=state(save)){
  const have=new Set(q.owned),roster=new Set(Array.isArray(save?.unlocked)?save.unlocked:[]);
  return CATALOG.filter(c=>roster.has(c.hero)&&!have.has(c.id));
}
function randomIndex(rng,count){const roll=Number(rng());return cap(Math.floor((Number.isFinite(roll)?roll:0)*count),0,count-1);}
function rollInterval(rng){return MIN_INTERVAL+randomIndex(rng,MAX_INTERVAL-MIN_INTERVAL+1);}
function buySlot(save,hero,index){
  if(!unlocked(save,hero))throw Error('hero_locked');const q=state(save);
  if(!q.owned.length)throw Error('cards_locked');
  if(!Number.isInteger(index)||index<1||index>=MAX_SLOTS||index!==q.slots[hero])throw Error('slot_order');
  if(!Number.isSafeInteger(save.gems)||save.gems<SLOT_COST)throw Error('not_enough_gems');
  q.slots[hero]++;save.gems-=SLOT_COST;return write(save,q);
}
function equip(save,hero,index,id){
  if(!unlocked(save,hero))throw Error('hero_locked');const q=state(save);
  if(!Number.isInteger(index)||index<0||index>=q.slots[hero])throw Error('slot_locked');
  if(!valid(id)||BY_ID[id].hero!==hero||!q.owned.includes(id))throw Error('not_owned');
  const current=q.equipped[hero].indexOf(id);if(current>=0&&current!==index)throw Error('already_equipped');
  q.equipped[hero][index]=id;return write(save,q);
}
function unequip(save,hero,index){
  if(!unlocked(save,hero))throw Error('hero_locked');const q=state(save);
  if(!Number.isInteger(index)||index<0||index>=q.slots[hero])throw Error('slot_locked');
  q.equipped[hero][index]=null;return write(save,q);
}
// Acquisition alone may auto-equip, and only into a free unlocked slot of
// the card's own unlocked hero. Existing cards/equipment and gems stay intact.
function acquire(save,q,card){
  if(!unlocked(save,card.hero)||q.owned.includes(card.id))return false;
  q.owned.push(card.id);q.unread.push(card.id);
  if(unlocked(save,card.hero)){
    const equipped=q.equipped[card.hero],index=equipped.findIndex((id,i)=>i<q.slots[card.hero]&&id===null);
    if(index>=0)equipped[index]=card.id;
  }
  return true;
}
function markSeen(save){const q=state(save);q.unread=[];return write(save,q);}
function campaignVictory(save,ctx,result,rng=Math.random){
  if(ctx?.type!=='boss'||result!=='win'||!Number.isInteger(ctx.ch)||ctx.ch<1||ctx.ch>5)return null;
  const q=state(save);q.totalBossWins=Math.min(Number.MAX_SAFE_INTEGER,q.totalBossWins+1);
  const candidates=remaining(save,q);
  // No eligible cards: stop advancing the drop timer. When a new hero is
  // unlocked, subsequent eligible wins resume it (no banked overflow).
  if(!candidates.length){write(save,q);return null;}
  if(q.nextDropAt===null)q.nextDropAt=rollInterval(rng);
  q.winsSinceDrop++;
  let card=null;
  if(q.winsSinceDrop>=q.nextDropAt){
    card=candidates[randomIndex(rng,candidates.length)];
    acquire(save,q,card);
    q.winsSinceDrop=0;q.nextDropAt=rollInterval(rng);q.pendingReveal=card.id;
  }
  write(save,q);return card;
}
function acknowledge(save,id){const q=state(save);if(q.pendingReveal===id){q.pendingReveal=null;write(save,q);}}
function bonuses(save,hero){
  const q=state(save), out={};if(!unlocked(save,hero))return out;
  for(const id of q.equipped[hero])if(id){const c=BY_ID[id];out[c.stat]=(out[c.stat]||0)+c.bonus;}
  return out;
}
function applyStats(save,hero,s){
  const b=bonuses(save,hero),v=k=>b[k]||0,m=k=>1+v(k)/100;
  for(const k of ['hp','atk','def','spd'])if(v(k))s[k]=Math.round(s[k]*m(k));
  for(const [k,max] of Object.entries({crit:75,dodge:60,block:60,stun:50,pierce:80,ctrl:80}))if(v(k))s[k]=Math.min(max,s[k]+v(k));
  s.critDmg+=v('critDmg');
  // Existing special attack modifier is kept; the card modifier also covers newer skills with cooldowns.
  s.cardSpec=m('spec');s.cardHeal=m('heal');s.cardShield=m('shield');s.cardSupport=m('support');s.cardLifesteal=v('lifesteal')/100;
  if(v('spec'))s.specBonus=Math.round((s.specPow*s.cardSpec-1)*100);
  if(v('support')){s.supPow*=s.cardSupport;s.supBonus=Math.round((s.supPow-1)*100);}
  s.cardBonusPower=Math.round((v('heal')+v('shield')+v('lifesteal'))*.8);
  return s;
}
return Object.freeze({CATALOG,BY_ID,FIRST_DROP,MIN_INTERVAL,MAX_INTERVAL,SLOT_COST,MAX_SLOTS,state,remaining,buySlot,equip,unequip,campaignVictory,acknowledge,markSeen,bonuses,applyStats});
});
