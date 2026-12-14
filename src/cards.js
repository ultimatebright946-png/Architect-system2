import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(new URL('../public/cards/CARD_ART_MANIFEST.json',import.meta.url),'utf8'));
const tiers=[{max:20,name:'Common',power:1},{max:42,name:'Uncommon',power:1.5},{max:66,name:'Rare',power:2},{max:88,name:'Epic',power:2.8},{max:108,name:'Legendary',power:3.8},{max:115,name:'Mythic',power:5}];
const suffix=['Sovereign Pulse','Aegis Protocol','Riftbreaker','Astral Surge','Eternal Guard','Dominion Strike','Origin Echo','Celestial Renewal','Abyssal Verdict','Worldforged Impact'];
const clean=s=>s.replace(/[^a-z0-9]+/gi,' ').trim();
export const CARD_DEFINITIONS=manifest.map((card,i)=>{
  const n=i+1,tier=tiers.find(x=>n<=x.max),ability=`${card.name}: ${suffix[i%suffix.length]}`;
  const description=`${card.name} is a ${tier.name.toLowerCase()}-grade artifact in the Architect collection. Its presence strengthens a hunter's combat profile.`;
  return {...card,rarity:tier.name,description,ability:{name:ability,description:`A signature passive tied to ${card.name}. Grants ${tier.power.toFixed(1)}% combat output while this card is in the hunter's collection.`,damagePct:tier.power,defencePct:tier.name==='Epic'||tier.name==='Legendary'||tier.name==='Mythic'?tier.power*.35:0},acquisition:'Daily card draw with .card; event or marketplace acquisition when enabled.',upgrade:'Upgrade with duplicate card shards using .upgradecard CARD_ID. Each level adds a small passive bonus; maximum level 5.'};
});
export const CARD_BY_ID=Object.fromEntries(CARD_DEFINITIONS.map(c=>[c.card_id,c]));
export function cardBonus(player){let damagePct=0,defencePct=0;for(const id of player.cards||[]){const c=CARD_BY_ID[id];if(!c)continue;const level=Math.max(1,Math.min(5,Number(player.cardLevels?.[id])||1));damagePct+=c.ability.damagePct*(1+(level-1)*.12);defencePct+=c.ability.defencePct*(1+(level-1)*.12);}return {damagePct:Math.min(35,damagePct),defencePct:Math.min(20,defencePct)};}
export function grantCard(player,card){player.cards||=[];player.cardLevels||={};player.cardShards||=0;if(player.cards.includes(card.card_id)){player.cardShards+=1;return {duplicate:true,shards:player.cardShards};}player.cards.push(card.card_id);player.cardLevels[card.card_id]=1;return {duplicate:false,shards:player.cardShards};}
export function upgradeCard(player,id){if(!CARD_BY_ID[id])throw Error('Unknown card ID. Use .collection or .cardinfo.');if(!(player.cards||[]).includes(id))throw Error('You do not own that card.');player.cardLevels||={};const level=player.cardLevels[id]||1;if(level>=5)throw Error('This card is already at maximum level 5.');if((player.cardShards||0)<2)throw Error('Each upgrade requires 2 duplicate card shards.');player.cardShards-=2;player.cardLevels[id]=level+1;return player.cardLevels[id];}
