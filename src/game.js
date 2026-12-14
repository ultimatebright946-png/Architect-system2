import { generateSkillTree, combatProfile, tickStatuses, applyStatus } from './systems.js';
import * as PW from './powers.js';
import * as C from './combat.js';
import fs from 'fs';
export { PW };
PW.setConfigProvider(()=>db.config);
export const db = { players:{}, guilds:{}, users:{}, muted:{}, orders:{}, sessions:{}, otps:{}, config:{}, authority:{log:[]} };
// Creator list: OWNER_NUMBER (primary) then OWNERS, de-duplicated, at most two identities.
export const owners = () => [...new Set([process.env.OWNER_NUMBER,...(process.env.OWNERS||'').split(',')].map(x=>String(x||'').trim()).filter(Boolean))].slice(0,2);
// Creator identity is verified server-side against OWNERS/OWNER_NUMBER (digits or a full JID), OWNER_LIDS and the
// LIDs the bot has learned for the creator's number. Display names are never consulted.
const bareJid = id => String(id||'').trim().split(':')[0].split('@')[0];
const learnedLids = () => new Set(Object.keys(db.config?.ownerLids||{}));
export const isOwner = id => {
  const raw=String(id||'').trim(); if(!raw)return false;
  const user=bareJid(raw), server=raw.includes('@')?raw.split('@')[1]:'';
  const lids=[...(process.env.OWNER_LIDS||'').split(',').map(x=>x.trim()).filter(Boolean),...learnedLids()];
  if(server==='lid')return lids.includes(user);
  return owners().some(o=>o.includes('@')?bareJid(o)===user&&o.split('@')[1]===server:o===user);
};
// WhatsApp now delivers many senders as <digits>@lid. Remember lid -> phone so the same person keeps one account,
// and remember which LIDs belong to the creator.
export function rememberLid(lid,pn){
  const l=bareJid(lid),n=bareJid(pn); if(!l||!n||!String(lid).endsWith('@lid'))return;
  db.config ||= {}; const map=db.config.lidMap ||= {};
  if(map[l]!==n){map[l]=n; const keys=Object.keys(map); if(keys.length>5000)delete map[keys[0]];}
  if(isOwner(n+'@s.whatsapp.net')){(db.config.ownerLids ||= {})[l]=n;}
}
export const canon = jid => {
  const raw=String(jid||''); if(!raw.endsWith('@lid'))return raw;
  const pn=db.config?.lidMap?.[bareJid(raw)]; return pn?pn+'@s.whatsapp.net':raw;
};
let fam='';
export const RACES = fs.readFileSync(new URL('../data/races.md',import.meta.url),'utf8').split('\n').flatMap(l=>{
  const f=l.match(/^### (.+) lineage family/); if(f) fam=f[1];
  const r=l.match(/^\d{3}\. \*\*(.+?)\*\*/); return r?[{name:r[1],fam}]:[];
});
const SIG={Saiyan:'Kamehameha',Namekian:'Special Beam Cannon',Viltrumite:'Skybreaker Rush',Kryptonian:'Solar Vision',Asgardian:'Thunder Verdict',Martian:'Mind Spike',Dragonkin:'Dragon Breath',Celestial:'Starfall',Demon:'Hellfire',Angel:'Holy Lance',Titan:'World Stomp',Voidborn:'Void Collapse',Elf:'Spirit Arrow',Dwarf:'Rune Hammer',Orc:'Blood Rage',Beastkin:'Feral Fang',Fae:'Dream Dust',Vampire:'Blood Drain',Undead:'Grave Grasp',Elemental:'Primal Burst',Construct:'Core Cannon',Merfolk:'Tidal Crash',Avian:'Gale Talon',Serpentfolk:'Venom Coil',Plantborn:'Thorn Prison',Fairy:'Pixie Nova',Human:'Limit Break',Shapeshifter:'Mirror Strike',Psychic:'Psi Storm',Starfarer:'Comet Drive',Shadowkin:'Shadow Arise'};
export const raceSkill = p => isOwner(p.id)?'Kamehameha':(p.race&&p.fam&&p.race.toLowerCase().includes(p.fam.toLowerCase())?`${p.race} ${SIG[p.fam]||'Awakening'}`:SIG[p.fam]||'Awakening');
export const titleSkill = p => {
  const role=(p.role||'').toLowerCase();
  if(role==='monarch') return 'Sovereign Dominion';
  if(role==='ruler') return 'World Edict';
  if(role.startsWith('harbinger of ')){
    const aspect=role.slice(13);
    return ({death:'Final Requiem',light:'Radiant Decree',peace:'Sanctuary Field',tranquility:'Stillwater Grace',darkness:'Eclipse Veil',chaos:'Entropy Burst',angel:'Wings of Judgement'})[aspect]||'Harbinger Decree';
  }
  return null;
};
export const personalSkill = p => titleSkill(p)||raceSkill(p);
// name, level needed, damage multiplier, mana cost
export const SKILLS = p => { const base=[['Strike',1,1,0],['Heavy Slash',5,1.4,10],['Mana Bolt',10,1.7,20],['Shadow Step',20,2,30],['Gate Crusher',35,2.3,40],['Sovereign Roar',50,2.6,50],[raceSkill(p),1,2.2,35]]; const special=titleSkill(p); if(special)base.push([special,1,2.8,50]); if(p.pathway){const skills=p.pathwaySkillCache||[];for(const s of skills)if(!base.some(x=>x[0]===s.name))base.push([s.name,s.unlock,s.multiplier,s.mana,'pathway',s.cooldown]);} for(const s of generateSkillTree(p)){if(base.some(x=>x[0]===s.name))continue;base.push([s.name,s.unlock,s.multiplier,s.mana,s.source,s.cooldown,s]);} for(const s of PW.abilities(p))if(!base.some(x=>x[0]===s[0]))base.push(s); for(const name of p.grantedSkills||[])if(!base.some(x=>x[0]===name))base.push([name,1,2,25,'granted',10]); return base; };
export { generateSkillTree, combatProfile, applyStatus };
export const HARBINGERS=['death','light','peace','tranquility','darkness','chaos','angel'];
export const ROLES=['monarch','ruler',...HARBINGERS.map(h=>'harbinger of '+h),'marshal','queen','honored one','elite'];
export const TITLES=['grandmarshal','messenger'];
export const STATUS=['exiled','banned','dead'];
export const isRoyal = p => /^(monarch|ruler|harbinger)/.test(p.role||'');
export const autoRank = l => [[330,'Z'],[295,'SS'],[250,'S'],[200,'A'],[150,'B'],[100,'C'],[50,'D'],[1,'E']].find(x=>l>=x[0])[1]||'E';
const rankLabel = p => { const lab=PW.titleLabels(p),extra=[p.title&&p.title!=='messenger'?p.title:null,p.role&&!/^(monarch|ruler|harbinger|honored one)/.test(p.role)?p.role:null].filter(Boolean); if(lab.length)return [...extra,...lab].join(' + '); return [p.title,p.role].filter(Boolean).join(' + '); };
export const rank = p => isOwner(p.id)?'Creator':p.status?.toUpperCase()||rankLabel(p)||autoRank(p.level)+' rank';
export const power = p => { const base=100+p.level*20+(p.atk||0)+(isOwner(p.id)?20000:({grandmarshal:12000}[p.title]||0)+(isRoyal(p)?5000:({marshal:3000,queen:2500,'honored one':2000,elite:1500}[p.role]||0)))+PW.authorityPower(p); const bonus=p.pathwayBonusType==='defence'?0:(p.pathwayBonusPct||0); return Math.round(base*(1+bonus/100)); };
export function player(id,name){
  let p=db.players[id];
  if(!p){const r=RACES[Math.floor(Math.random()*RACES.length)];
    p=db.players[id]={id,name:name||'Hunter',createdAt:Date.now(),race:r.name,fam:r.fam,btg:500,xp:0,level:1,mana:100,maxMana:100,wins:0,works:0,cards:[],pokemon:[],cd:{},pathway:null,pathwayXP:0,pathwayLevel:1,pathwayProgress:{}};}
  if(name)p.name=name; return p;
}
export const MAX_LEVEL = 500;
export const need = l => 100*l*l; // XP for the next level
export function addXp(p,n){if(!Number.isSafeInteger(n)||n<0)throw Error('XP must be a non-negative integer');p.level=Math.min(MAX_LEVEL,Math.max(1,p.level||1));if(p.level===MAX_LEVEL){p.xp=0;return 0;}p.xp=(p.xp||0)+n;let up=0;while(p.level<MAX_LEVEL&&p.xp>=need(p.level)){p.xp-=need(p.level);p.level++;p.maxMana+=10;up++;}if(p.level===MAX_LEVEL)p.xp=0;return up;}
export const bar = p => {const n=Math.floor(p.xp/need(p.level)*10);return '▰'.repeat(n)+'▱'.repeat(10-n);};
export function cooldown(p,k,sec){const left=(p.cd[k]||0)-Date.now();if(left>0)throw Error(`Wait ${Math.ceil(left/1000)}s`);p.cd[k]=Date.now()+sec*1000;}
export const achievements = p => [[p.wins>=1,'First Victory'],[p.wins>=25,'Gladiator'],[p.works>=50,'Hard Worker'],[p.level>=10,'Awakened'],[p.level>=50,'Elite Hunter'],[p.btg>=1e6,'Millionaire'],[p.cards.length>=10,'Collector'],[p.guild,'Guild Member']].filter(x=>x[0]).map(x=>x[1]);
export function recordTransaction(p,entry){p.tx=[...(p.tx||[]),String(entry)].slice(-50);}
export function creditBTG(p,n,reason='credit'){if(!Number.isSafeInteger(n)||n<1)throw Error('BTG credit must be a positive integer');p.btg=(p.btg||0)+n;recordTransaction(p,`+${n} BTG ${reason}`);return p.btg;}
export function debitBTG(p,n,reason='debit'){if(!Number.isSafeInteger(n)||n<1)throw Error('BTG debit must be a positive integer');if((p.btg||0)<n)throw Error('Not enough BTG');p.btg-=n;recordTransaction(p,`-${n} BTG ${reason}`);return p.btg;}
export function appoint(p,what){
  if(TITLES.includes(what))p.title=what;
  else if(ROLES.includes(what)){p.role=what;
    if(isRoyal(p)&&!p.royalPaid){creditBTG(p,5e6,'royal appointment reward');p.royalPaid=true;}
    if(what==='elite'&&!p.elitePaid){creditBTG(p,2e6,'elite appointment reward');p.elitePaid=true;}}
  else throw Error('Choose: '+[...TITLES,...ROLES].join(', '));
}
export function give(from,to,n){
  if(!Number.isSafeInteger(n)||n<1||from===to)throw Error('Use .give @user amount');
  if(from.btg<n)throw Error('Not enough BTG');
  if(isRoyal(from)&&!isOwner(from.id)){const day=new Date().toDateString();if(from.giftDay!==day){from.giftDay=day;from.gifted=0;}
    if(from.gifted+n>10000)throw Error('Monarchs, rulers and harbingers can give 10,000 BTG per day');from.gifted+=n;}
  from.btg-=n;to.btg+=n;
  recordTransaction(from,`-${n} BTG transfer to ${to.name}`);recordTransaction(to,`+${n} BTG transfer from ${from.name}`);
}
export const PACKS={starter:[750,350000,600],standard:[1300,650000,900],saint:[3100,1000000,1900]};
export function createGuild(p,name){
  const k=name.toLowerCase().trim();
  if(p.guild)throw Error('Leave your guild first');if(!k||k.length>30||db.guilds[k])throw Error('Pick a new name (max 30 letters)');
  if(p.btg<200000)throw Error('A guild card costs 200,000 BTG');
  debitBTG(p,200000,'guild creation');p.guild=k;db.guilds[k]={name:name.trim(),owner:p.id,xp:0};
}
export function work(p){
  cooldown(p,'work',60);const pay=100+p.level*15,xp=40+p.level*5,g=db.guilds[p.guild];
  creditBTG(p,pay,'work reward');p.works++;const up=addXp(p,xp);
  if(g){g.xp+=xp;if(g.owner!==p.id)addXp(db.players[g.owner],Math.ceil(xp*.2));}
  return `⚒️ +${pay} BTG, +${xp} XP${up?`\n🎉 LEVEL ${p.level}!`:''}`;
}
// teams: [[player..],[player..]]; ids starting "npc" are monsters
export function newBattle(a,b){
  const f=(p,t)=>{const hp=power(p)*5;return C.initUnit({p,t,hp,max:hp,mana:p.mana,guard:false,effects:{}},PW.battleMods(p));};
  const A=a.map(p=>f(p,0)),B=b.map(p=>f(p,1));
  return {list:A.flatMap((x,i)=>[x,B[i]].filter(Boolean)),turn:0,at:Date.now(),domain:null,log:[]};
}
export const current = b => b.list[b.turn];
// n = skill number, 0 = block, or a skill array. Authority abilities carry {pw:true,...} metadata in slot 6.
export function act(b,n){
  const me=current(b),foe=b.list.filter(x=>x.t!==me.t&&x.hp>0).sort((x,y)=>x.hp-y.hp)[0];
  let s=null,meta=null,manaCost=0,cooldownKey='';
  // 1. Validate first: a rejected action must not tick statuses or burn resources.
  if(n!==0){
    s=Array.isArray(n)?n:SKILLS(me.p)[n-1];
    if(!s||(!me.p.allSkills&&(s[4]==='pathway'?(me.p.pathwayLevel||1)<s[1]:(me.p.level||1)<s[1])))throw Error('That skill is locked. See .skills or .pathskills');
    meta=s[6]&&s[6].pw?s[6]:null;
    cooldownKey=`skill:${s[0]}`;const cooldownLeft=(me.p.skillCooldowns?.[cooldownKey]||0)-Date.now();if(cooldownLeft>0)throw Error(`Skill cooling down: ${Math.ceil(cooldownLeft/1000)}s`);
    if(meta){
      if(me.effects?.silence)throw Error('You are silenced and cannot use authority abilities this turn.');
      if(!PW.verify(me.p,meta,isOwner(me.p.id||'')))throw Error('Your authority for that ability is not active (revoked, not learned or not unlocked).');
    }
    const locked=me.cool?.[s[0]];if(locked>0)throw Error(`${s[0]} is cooling down: ${locked} more turn${locked>1?'s':''}`);
    manaCost=Math.max(0,Math.ceil(s[3]*(1-(me.p.pathwayManaEfficiencyPct||0)/100)));if(me.mana<manaCost)throw Error('Not enough mana');
  }
  let text='',used=null; const st=C.startTurn(b,me,tickStatuses); text+=st.text;
  const finish=()=>{
    C.endTurn(me);for(const k in me.cool||{})if(me.cool[k]>0)me.cool[k]--;if(used?.turns)(me.cool||={})[used[0]]=used.turns;b.at=Date.now();b.log=[...(b.log||[]),text].slice(-30);
    const winner=[0,1].find(t=>b.list.every(x=>x.t===t||x.hp<=0));
    if(winner===undefined)do b.turn=(b.turn+1)%b.list.length;while(current(b).hp<=0);
    return {text,winner};
  };
  if(st.skip)return finish();
  if(n===0){me.guard=true;me.mana+=20;text+=`🛡️ ${me.p.name} blocks (+20 mana)`;return finish();}
  // 2. Pay costs and resolve.
  me.mana-=manaCost;used=s;if(s[5]){me.p.skillCooldowns||={};me.p.skillCooldowns[cooldownKey]=Date.now()+s[5]*1000;}
  const profile=combatProfile(me.p),defence=combatProfile(foe.p),fx=meta?C.parseFx(meta.fx):[],has=t=>fx.find(x=>x.t===t);
  const attackPower=has('mimic')?Math.max(power(me.p),Math.round(power(foe.p)*(has('mimic').a[0]||.6))):power(me.p);
  let d=0,critical=false,notes=[];
  if(s[2]>0){
    d=Math.round(attackPower*s[2]*profile.damage*(.8+Math.random()*.4)/Math.max(.5,defence.defence));
    critical=Math.random()<profile.crit+(me.mods?.crit||0)+(has('crit')?.a[0]||0);if(critical)d=Math.round(d*1.75);
    if(foe.guard){d=Math.round(d/2);foe.guard=false;}
    if(meta||foe.shield||foe.evade||Object.keys(foe.effects||{}).length||Object.keys(me.effects||{}).length||me.army||b.domain||me.mods?.dmg||foe.mods?.def){
      const r=C.resolveHit(b,me,foe,d,{fx,ult:meta?.ult,authority:!!meta});d=r.dmg;notes=r.notes;
    }else foe.hp=Math.max(0,foe.hp-d);
    const ls=(profile.lifesteal||0)+(me.mods?.life||0);if(ls)me.hp=Math.min(me.max||power(me.p)*5,me.hp+Math.round(d*ls));
    const sn=String(s[0]).toLowerCase();
    if(/flame|fire|cinder|inferno|burn/.test(sn)&&!meta)applyStatus(foe,'burn',2,Math.max(1,Math.round(d*.08)));
    if(/venom|poison|toxic|plague/.test(sn)&&!meta)applyStatus(foe,'poison',3,Math.max(1,Math.round(d*.06)));
    if(/mend|heal|renew|restor|sanctuary|grace/.test(sn)&&!meta){const restored=Math.round(power(me.p)*.7*profile.healing);me.hp=Math.min(me.max||power(me.p)*5,me.hp+restored);text+=`💚 ${me.p.name} restored ${restored} HP. `;}
  }
  if(meta)notes.push(...C.applyFx(b,me,foe,fx,d,{applyStatus,healing:profile.healing}));
  if(meta){
    PW.commitUnlock(me.p,meta);PW.record(me.p,meta,d);
    text+=`${meta.kind==='awaken'?'🌌':meta.kind==='domain'?'🌀':meta.ult?'☄️':'✨'} ${me.p.name} used *${s[0]}*${d?` on ${foe.p.name}: -${d}${critical?' CRITICAL':''}`:''}${notes.length?`  [${notes.join(', ')}]`:''}`;
  }else text+=`💥 ${me.p.name} used *${s[0]}* on ${foe.p.name}: -${d}${critical?' CRITICAL':''}${notes.length?`  [${notes.join(', ')}]`:''}`;
  return finish();
}
