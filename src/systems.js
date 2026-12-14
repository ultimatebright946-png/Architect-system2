import { cardBonus } from './cards.js';
// Combination-driven abilities and combat modifiers for the Architect System.
const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const slug = v => norm(v).replace(/\s+/g,'-');
const RACE = {
  shadowkin:['Umbral Mantle','Shadow Step','Nightfall Rend'], Saiyan:['Limit Break','Ki Burst','Meteor Fist'],
  Human:['Adaptive Instinct','Limit Break','Battle Focus'], Vampire:['Sanguine Recovery','Blood Veil','Crimson Drain'],
  Dragonkin:['Draconic Scale','Dragon Breath','Aerial Ruin'], Angel:['Halo Guard','Radiant Lance','Seraphic Descent'],
  Demon:['Hellbrand','Infernal Chain','Abyssal Flame'], Elf:['Spirit Arrow','Verdant Grace','Moonlit Volley'],
  Kryptonian:['Solar Charge','Solar Vision','Worldbreaker Strike'], Namekian:['Regeneration','Special Beam Cannon','Giant Form']
};
const CLASS = {
  fighter:['Combo Breaker','Iron Rhythm'], Tank:['Aegis Stance','Last Bastion'], Mage:['Arcane Surge','Mana Nova'],
  Assassin:['Marked Prey','Execution Window'], Ranger:['Hunter Focus','Piercing Volley'], Healer:['Renewal Field','Cleanse'], Necromancer:['Grave Pact','Wraith Command']
};
const AFFINITY = {
  fire:['Cinder Bolt','Flame Mantle'], water:['Tidal Mend','Riptide'], wind:['Gale Dash','Cyclone Edge'], earth:['Stoneguard','Faultline'],
  lightning:['Volt Lance','Chain Arc'], ice:['Frost Bind','Glacier Spear'], shadow:['Umbral Snare','Eclipse Cut'], light:['Radiant Mend','Dawn Lance'],
  dark:['Dread Hex','Night Eater'], poison:['Venom Mark','Toxic Bloom'], metal:['Iron Rain','Adamant Wall'], nature:['Root Prison','Verdant Pulse'],
  gravity:['Gravity Well','Singularity Crush'], time:['Temporal Lag','Moment Reversal'], space:['Rift Step','Spatial Sever'], blood:['Blood Needle','Sanguine Wave'], soul:['Soul Thread','Spirit Rend'], void:['Null Field','Abyss Gate']
};
const TITLES = {
  monarch:['Sovereign Command','Shadow Legion','Dominion Collapse','Eternal Throne'],
  ruler:['Authority Field','Restoration Decree','Spatial Edict','World Reversal'],
  death:['Final Requiem','Soul Harvest','Grave Dominion'], light:['Radiant Decree','Sanctuary','Dawnfall'], peace:['Sanctuary Field','Ceasefire Edict','Restoration'],
  tranquility:['Stillwater Grace','Quietus Veil','Calm Horizon'], darkness:['Eclipse Veil','Abyssal Decree','Night Dominion'], chaos:['Entropy Burst','Wild Law','Primordial Rupture'],
  angel:['Wings of Judgement','Halo Ward','Heaven’s Call']
};
const PATH_PASSIVES = {
  assassin:{crit:0.08,damage:0.04}, knight:{defence:0.12}, healer:{healing:0.15}, guardian:{defence:0.15}, berserker:{damage:0.12,defence:-0.04},
  vampire:{lifesteal:0.06}, paladin:{defence:0.08,healing:0.06}, archer:{crit:0.06,damage:0.05}, fire:{damage:0.08}, water:{healing:0.1}
};
const unique = a => [...new Set(a.filter(Boolean))];
export function generateSkillTree(p) {
  const raceKey=norm(p.fam||p.race), classKey=norm(p.class), affinityKey=norm(p.affinity), pathKey=norm(p.pathway), role=norm(p.role);
  const raceNames=RACE[raceKey] || RACE[Object.keys(RACE).find(k=>raceKey.includes(norm(k)))] || [`${p.fam||p.race||'Hunter'} Awakening`,`Ancestral Guard`,`Lineage Break`];
  const classNames=CLASS[classKey] || CLASS[Object.keys(CLASS).find(k=>classKey===norm(k))] || (classKey?[`${p.class} Technique`,`Master ${p.class} Art`]:[]);
  const affinityNames=AFFINITY[affinityKey] || (affinityKey?[`${p.affinity} Manifestation`,`${p.affinity} Mastery`]:[]);
  const pathNames=PATH_PASSIVES[pathKey] ? [`${p.pathway} Art`,`Greater ${p.pathway} Art`] : (p.pathway?[`${p.pathway} Art`,`Greater ${p.pathway} Art`]:[]);
  let titleNames=[];
  if(role==='monarch')titleNames=TITLES.monarch;
  else if(role==='ruler')titleNames=TITLES.ruler;
  else if(role.startsWith('harbinger of '))titleNames=TITLES[role.slice(13)]||['Harbinger Aspect','Aspect Dominion','Aspect Cataclysm'];
  const names=unique([...raceNames,...classNames,...affinityNames,...pathNames,...titleNames]);
  const groups=[...raceNames.map((n,i)=>({name:n,source:'race',unlock:1+i*8,mana:12+i*8,cooldown:12-i*2,multiplier:1.25+i*.2})),
    ...classNames.map((n,i)=>({name:n,source:'class',unlock:5+i*12,mana:18+i*12,cooldown:16-i*3,multiplier:1.35+i*.25})),
    ...affinityNames.map((n,i)=>({name:n,source:'affinity',unlock:8+i*12,mana:20+i*12,cooldown:18-i*3,multiplier:1.4+i*.25})),
    ...pathNames.map((n,i)=>({name:n,source:'pathway',unlock:10+i*18,mana:22+i*12,cooldown:20-i*3,multiplier:1.45+i*.3})),
    ...titleNames.map((n,i)=>({name:n,source:role.startsWith('harbinger')?'harbinger':role,unlock:1+i*20,mana:35+i*12,cooldown:30-i*3,multiplier:2+i*.35}))];
  const combos=[];
  if(classKey==='assassin'&&affinityKey==='shadow')combos.push({name:'Ebon Execution',source:'hybrid',unlock:25,mana:48,cooldown:35,multiplier:3.1});
  if(classKey==='mage'&&affinityKey==='fire')combos.push({name:'Crown of Cinders',source:'hybrid',unlock:25,mana:50,cooldown:35,multiplier:3.2});
  if(classKey==='healer'&&affinityKey==='light')combos.push({name:'Aurora Resurrection',source:'hybrid',unlock:30,mana:55,cooldown:45,multiplier:2.4});
  if(pathKey==='assassin'&&affinityKey==='shadow')combos.push({name:'Blackout Protocol',source:'hybrid',unlock:40,mana:60,cooldown:50,multiplier:3.8});
  if(p.role==='monarch')combos.push({name:'Absolute Sovereignty',source:'monarch',unlock:100,mana:100,cooldown:90,multiplier:5});
  if(p.role==='ruler')combos.push({name:'Genesis Authority',source:'ruler',unlock:100,mana:100,cooldown:90,multiplier:4.5});
  return [...groups,...combos].map((s,i)=>({...s,description:`${s.name} draws on your ${s.source} identity.`,id:`${slug(s.source)}:${slug(s.name)}`,passive:false}));
}
export function combatProfile(p) {
  const path=PATH_PASSIVES[norm(p.pathway)]||{};
  const gear=p.equipment||{},cards=cardBonus(p),pathwayPct=(p.pathwayBonusPct||0)/100;
  return {damage:1+(path.damage||0)+(p.pathwayBonusType==='defence'?0:pathwayPct)+(Number(gear.damagePct)||0)/100+(cards.damagePct||0)/100+(p.affinity==='fire'?0.02:0),
    defence:1+(path.defence||0)+(p.pathwayBonusType==='defence'?pathwayPct:0)+(Number(gear.defencePct)||0)/100+(cards.defencePct||0)/100,
    crit:0.05+(path.crit||0)+(Number(gear.critPct)||0)/100,
    lifesteal:path.lifesteal||0,healing:1+(path.healing||0)+(Number(gear.healingPct)||0)/100};
}
export function applyStatus(target,status,duration=2,power=0){target.effects||={};target.effects[status]={turns:duration,power};}
export function tickStatuses(unit){const e=unit.effects||{};let damage=0;for(const k of ['burn','poison','bleed']){const v=e[k];if(!v)continue;damage+=Math.max(0,v.power||0);v.turns--;if(v.turns<=0)delete e[k];}unit.hp=Math.max(0,unit.hp-damage);return damage;}
