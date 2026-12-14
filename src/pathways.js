import * as G from './game.js';

// Pathway progression is deliberately stored on each player independently of overall hunter XP.
const RAW = [
['Fool','luck, tricks and unpredictability','Jester','Fortune','Folly','Mirage','Wheel of Uncertainty','Trickster'],
['Sword','blade mastery','Edge','Draw','Sever','Thousand Cuts','World-Splitting Blade','Blade Saint'],
['Spear','reach and piercing attacks','Lance','Impale','Long Reach','Sky-Piercer','Heaven-Piercing Thrust','Lancer'],
['Berserker','rage and combat power','Fury','Blood Rush','Ravage','War Cry','Cataclysmic Rampage','War Brute'],
['Assassin','stealth and critical attacks','Fade','Backstab','Silent Step','Death Mark','Perfect Execution','Nightblade'],
['Archer','ranged precision','Quick Nock','Piercing Shot','Eagle Eye','Rain of Arrows','Horizon Breaker','Deadeye'],
['Martial Artist','fists and combos','Jab','Flowing Palm','Iron Fist','Dragon Combo','Limitless Technique','Grandmaster'],
['Knight','offence and defence','Shield Bash','Vanguard','Bulwark','Oath Strike','Unbroken Citadel','Sentinel'],
['Duelist','one-on-one combat','Riposte','Feint','Opening Gambit','Final Exchange','Peerless Challenge','Champion'],
['Gunslinger','ranged technology and precision','Quickdraw','Ricochet','Deadeye Round','Bullet Dance','Last Word','Sharpshooter'],
['Fire','flames and explosions','Spark','Flame Arc','Blazing Field','Inferno Lance','Worldfire','Pyre'],
['Water','healing and water attacks','Aqua Veil','Tidal Lash','Restoring Current','Maelstrom','Oceanic Renewal','Tidekeeper'],
['Lightning','electric attacks and stuns','Static Touch','Volt Spear','Chain Shock','Thunder Cage','Heavenfall Bolt','Stormcaller'],
['Earth','terrain and defence','Stone Skin','Fault Line','Earthen Wall','Quake','Continental Bastion','Worldshaper'],
['Wind','speed and air manipulation','Gale Step','Air Cutter','Cyclone','Sky Dance','Tempest Crown','Windrunner'],
['Ice','freezing and slowing','Frost Touch','Ice Shard','Glacial Bind','Whiteout','Absolute Winter','Frostborn'],
['Light','radiant magic and healing','Gleam','Radiant Bolt','Mending Ray','Prism Ward','Dawn Ascendant','Luminary'],
['Darkness','shadow curses','Umbral Touch','Night Veil','Dread Hex','Eclipse Chains','Abyssal Night','Night Sovereign'],
['Nature','plants and regeneration','Thorn Shot','Root Snare','Verdant Mend','Briar Prison','Worldtree Bloom','Greenwarden'],
['Ocean','tides and sea creatures','Current Call','Riptide','Deep Guardian','Leviathan Wake','Abyssal Tide','Sea Sovereign'],
['Mountain','strength and stone defence','Granite Fist','Ridge Guard','Peakbreaker','Avalanche','Mountain Heart','Stone Titan'],
['Sun','solar flames','Sunflare','Solar Spear','Daybreak','Corona Burst','Zenith Star','Solaris'],
['Moon','lunar magic and illusions','Moonbeam','Lunar Veil','Silver Mirage','Crescent Prison','Full Moon Dominion','Moon Oracle'],
['Thunder','storm attacks','Thunderclap','Storm Javelin','Static Surge','Thunderhead','Skyfall Tempest','Thunder King'],
['Metal','metal manipulation','Iron Thread','Steel Guard','Blade Forge','Magnetic Crush','Adamant Dominion','Ferrum'],
['Poison','toxins and weakening','Toxic Needle','Venom Mist','Wither Mark','Plague Bloom','Noxious Eclipse','Venom Lord'],
['Lava','molten rock','Cinder Fist','Magma Shot','Molten Rampart','Eruption','Core Meltdown','Magmaheart'],
['Sand','sandstorms and concealment','Dust Veil','Sand Lance','Dune Prison','Sirocco','Endless Wasteland','Dune Walker'],
['Crystal','crystal weapons and barriers','Shard Volley','Prism Guard','Crystal Spear','Refraction Trap','Prismatic Cataclysm','Gem Sovereign'],
['Storm','weather manipulation','Pressure Drop','Squall','Cyclone Wall','Tempest Eye','Worldstorm','Storm Herald'],
['Necromancer','spectral summons','Grave Whisper','Raise Wraith','Bone Servant','Soul Battalion','Army of the Forsaken','Grave Lord'],
['Reaper','soul harvesting','Soul Cut','Grim Step','Harvest Mark','Reaping Arc','Final Harvest','Soul Reaper'],
['Vampire','life-draining abilities','Crimson Bite','Blood Veil','Sanguine Drain','Night Feast','Eternal Thirst','Blood Noble'],
['Demon','pact-based abilities','Pact Brand','Hellchain','Infernal Bargain','Dreadfire','Abyssal Contract','Pact Lord'],
['Ghost','phasing and evasion','Phase','Wisp Step','Haunting Touch','Spectral Drift','Ethereal Domain','Phantom'],
['Curse','hexes and debuffs','Jinx','Withering Sign','Misfortune Knot','Hex Field','Doom Inscription','Hexweaver'],
['Plague','area debuffs','Sickening Touch','Spore Cloud','Contagion','Blight Zone','Pestilent World','Plaguebearer'],
['Bone','bone constructs','Bone Dart','Rib Guard','Skeletal Spear','Marrow Cage','Ossuary Colossus','Osteomancer'],
['Soul','spiritual energy','Spirit Pulse','Soul Thread','Essence Guard','Astral Wave','World Soul','Soulbound'],
['Void','nullification and portals','Null Touch','Void Step','Rift Snare','Abyss Gate','Absolute Erasure','Voidwalker'],
['Guardian','protection and barriers','Aegis','Interpose','Sanctuary Wall','Guardian Link','Unbreakable Domain','Warden'],
['Healer','restoration','First Aid','Renewal','Purifying Wave','Life Bloom','Resurrection Light','Restorer'],
['Paladin','holy defence','Holy Strike','Sanctified Guard','Judgement','Radiant Bastion','Divine Aegis','Justicar'],
['Summoner','creature summoning','Call Familiar','Twin Summon','Greater Invocation','Summon Legion','Worldcaller','Invoker'],
['Tamer','monster companionship','Bond','Pack Command','Beast Sync','Alpha Roar','Primal Covenant','Beastmaster'],
['Blacksmith','forging','Quick Temper','Reinforce','Runic Edge','Masterwork','Legendary Forge','Forgewright'],
['Alchemist','potions and crafting','Catalyst','Vital Draught','Volatile Mix','Transmute','Philosopher’s Elixir','Transmuter'],
['Bard','sound-based abilities','Resonant Note','Battle Hymn','Discordant Chord','Grand Crescendo','Symphony of Ages','Maestro'],
['Priest','blessings','Blessing','Sanctuary','Consecrate','Gracefall','Heaven’s Benediction','High Priest'],
['Builder','traps and structures','Quick Barricade','Snare Grid','Fortify','Siege Engine','Citadel Protocol','Architect'],
['Mind','mental abilities','Mind Probe','Focus','Psychic Lance','Thought Cage','Collective Overmind','Psion'],
['Time','temporal manipulation','Quickened Moment','Slow Field','Rewind','Time Lock','Paradox Collapse','Chronarch'],
['Space','portals and distance','Fold Step','Spatial Cut','Gate Anchor','Rift Bridge','Infinite Expanse','Wayfarer'],
['Illusion','deception','False Image','Mirror Double','Phantom Stage','Hall of Mirrors','Perfect Delusion','Illusionist'],
['Dreams','dream abilities','Drowse','Lucid Step','Nightmare Seed','Dreamscape','Eternal Reverie','Dreamweaver'],
['Fate','foresight','Lucky Thread','Read the Signs','Fortune Shift','Destiny Bind','Inevitable Outcome','Fatekeeper'],
['Blood','blood-based abilities','Blood Needle','Crimson Guard','Pulse Control','Bloodstorm','Heart Dominion','Hemomancer'],
['Chaos','unpredictable magic','Entropy Spark','Wild Surge','Unstable Rift','Chaos Field','Primordial Discord','Chaosborn'],
['Order','seals and restrictions','Binding Mark','Rule of Stillness','Seal Array','Absolute Edict','Law of the System','Arbiter'],
['Seer','foresight and hidden information','Keen Sight','Hidden Trace','Future Glimpse','Truth Unveiled','All-Seeing Moment','Oracle'],
['Dragon','draconic abilities','Drake Claw','Scale Guard','Dragonfire','Wingstorm','Elder Dragon Form','Dragonlord'],
['Phoenix','renewal and fire','Ember Wing','Ashen Guard','Rekindle','Phoenix Dive','Rebirth of the Sun','Ashborn'],
['Wolf','instincts and pack synergy','Predator Sense','Pack Rush','Lunar Howl','Alpha Formation','Great Hunt','Dire Alpha'],
['Angel','wings and radiant abilities','Wing Guard','Halo Spear','Seraphic Flight','Choir of Light','Heaven’s Descent','Seraph'],
['Devil','sin-themed powers','Temptation','Sin Brand','Avarice Chain','Sevenfold Ruin','Infernal Majesty','Archfiend'],
['Machine','technological augmentation','Overclock','Nanite Repair','Target Lock','Combat Frame','Singularity Engine','Machinist'],
['Hacker','digital manipulation','Packet Snare','Firewall','Exploit Pulse','System Override','Root Access','Root Admin'],
['Merchant','wealth and trade','Appraise','Bargain','Supply Network','Market Surge','Golden Exchange','Trade Prince'],
['Gambler','chance and risk','Loaded Coin','Double Down','Risk Engine','House Edge','Jackpot Reality','High Roller'],
['Traveler','abilities learned from different worlds','Waymark','Borrowed Technique','Worldstep','Crossworld Arsenal','Thousand Worlds','Worldstrider']
];

const reqProfiles = [
  (i)=>({level:5+i%9,wins:1+i%4,works:1+(i*3)%8,btg:1000+(i%7)*750}),
  (i)=>({level:8+(i*3)%12,wins:2+(i*5)%7,works:2+(i*2)%6,btg:1500+(i%8)*900}),
  (i)=>({level:10+(i*7)%20,wins:3+(i*3)%9,works:3+(i*4)%10,btg:2500+(i%9)*1000}),
  (i)=>({level:12+(i*5)%25,wins:4+(i*2)%12,works:4+(i*5)%12,btg:3500+(i%10)*1250})
];
const makeRequirements=i=>reqProfiles.map(fn=>fn(i));
export const PATHWAYS = Object.fromEntries(RAW.map((r,i)=>{
  const [name,description,...skills]=r;
  return [name.toLowerCase(),{name,description,sigil:`${name.slice(0,2).toUpperCase()}-${String(i+1).padStart(2,'0')}`,accent:['#d7b66b','#68d9e8','#9c8bff','#78d6a5','#ed8f9b'][i%5],visualClass:`pathway-${i+1}`,requirements:makeRequirements(i),skills:skills.map((skill,j)=>({name:skill,description:`${skill} — ${description}.`,unlock:1+j*5,mana:j===0?10:15+j*10,multiplier:1.15+j*.28,cooldown:Math.max(1,5-j)})),passive:`${name} affinity: +${2+i%5}% ${i%2?'damage':'defence'} and +${1+i%3}% mana efficiency.`,rewardLevel:5+(i%4)*5,rewardBTG:100+i*10,reward:`${name} insignia and ${100+i*10} BTG at pathway level ${5+(i%4)*5}.`}];
}));
export const pathLevelNeed = level => 120 * level * level;
export function ensurePath(p){p.level=Math.min(G.MAX_LEVEL,Math.max(1,Number(p.level)||1));p.xp=Number.isFinite(p.xp)?Math.max(0,p.xp):0;p.pathwayXP??=0;p.pathwayLevel=Math.min(500,Math.max(1,Number(p.pathwayLevel)||1));p.pathway??=null;p.pathwayProgress??={};if(p.pathway&&!p.pathwaySkillCache)p.pathwaySkillCache=PATHWAYS[p.pathway]?.skills.map(s=>({...s}))||[];if(p.pathway){const i=Object.keys(PATHWAYS).indexOf(p.pathway);if(!Number.isFinite(p.pathwayBonusPct))p.pathwayBonusPct=2+(i%5);p.pathwayBonusType??=i%2?'damage':'defence';p.pathwayManaEfficiencyPct??=1+(i%3);}return p;}
export function pathwayRank(level){return [[330,'Z'],[295,'SS'],[250,'S'],[200,'A'],[150,'B'],[100,'C'],[50,'D'],[1,'E']].find(([n])=>level>=n)?.[1]||'Unranked';}
export function addPathXP(p,n){ensurePath(p);if(!Number.isSafeInteger(n)||n<0)throw Error('Pathway XP must be a non-negative integer');p.pathwayXP+=n;let ups=0;while(p.pathwayLevel<500&&p.pathwayXP>=pathLevelNeed(p.pathwayLevel)){p.pathwayXP-=pathLevelNeed(p.pathwayLevel);p.pathwayLevel++;ups++;}if(p.pathwayLevel===500)p.pathwayXP=0;const def=PATHWAYS[p.pathway];if(def&&p.pathwayLevel>=def.rewardLevel){p.pathwayRewards||={};if(!p.pathwayRewards[p.pathway]){p.pathwayRewards[p.pathway]=true;p.btg=(p.btg||0)+def.rewardBTG;p.tx=[...(p.tx||[]),`+${def.rewardBTG} pathway reward (${def.name})`].slice(-50);p.pathwayItems||=[];p.pathwayItems.push(`${def.name} Insignia`);}}return ups;}
function requirementsMet(p,req){const progress=p.pathwayProgress||{};return p.level>=req.level&&(p.wins||0)>=(req.wins||0)&&(p.works||0)>=(req.works||0)&&(p.btg||0)>=(req.btg||0);}
export function checkRequirements(p,path){const def=PATHWAYS[String(path||'').toLowerCase()];if(!def)throw Error('Unknown pathway. Use .pathways');return def.requirements.map((r,i)=>({index:i+1,requirements:r,met:requirementsMet(p,r)}));}
export function choosePath(p,name){ensurePath(p);const key=String(name||'').toLowerCase(),def=PATHWAYS[key];if(!def)throw Error('Unknown pathway. Use .pathways');if(p.pathway)throw Error(`You already chose ${PATHWAYS[p.pathway]?.name||p.pathway}. Path changes require an authorised owner reset.`);const checks=checkRequirements(p,key);if(checks.some(x=>!x.met))throw Error('Pathway requirements not met:\n'+checks.map(x=>`${x.met?'✅':'🔒'} Requirement ${x.index}: ${JSON.stringify(x.requirements)}`).join('\n'));p.pathway=key;p.pathwayXP=0;p.pathwayLevel=1;p.pathwaySkillCache=def.skills.map(s=>({...s}));const i=Object.keys(PATHWAYS).indexOf(key);p.pathwayBonusPct=2+(i%5);p.pathwayBonusType=i%2?'damage':'defence';p.pathwayManaEfficiencyPct=1+(i%3);p.pathwayRewards||={};return def;}
export function resetPath(p){p.pathway=null;p.pathwayXP=0;p.pathwayLevel=1;p.pathwayProgress={};p.pathwaySkillCache=[];p.pathwayBonusPct=0;p.pathwayBonusType=null;p.pathwayManaEfficiencyPct=0;p.pathwayRewards={};}
export function pathwaySkills(p){ensurePath(p);const def=PATHWAYS[p.pathway];if(!def)return [];return def.skills.map((s,i)=>({...s,unlocked:p.pathwayLevel>=s.unlock,ultimate:i===4}));}
export function grantPathProgress(p,type,n=1){ensurePath(p);if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid progress amount');p.pathwayProgress[type]=(p.pathwayProgress[type]||0)+n;}
export function pathwayLeaderboard(players){return [...players].filter(p=>p.pathway).sort((a,b)=>b.pathwayLevel-a.pathwayLevel||b.pathwayXP-a.pathwayXP).slice(0,10);}

// Owner-only pathway assignment bypasses player unlock requirements but validates the pathway key.
export function assignPath(p,name){ensurePath(p);const key=String(name||'').toLowerCase(),def=PATHWAYS[key];if(!def)throw Error('Unknown pathway. Use .pathways');p.pathway=key;p.pathwayXP=0;p.pathwayLevel=1;p.pathwaySkillCache=def.skills.map(s=>({...s}));const i=Object.keys(PATHWAYS).indexOf(key);p.pathwayBonusPct=2+(i%5);p.pathwayBonusType=i%2?'damage':'defence';p.pathwayManaEfficiencyPct=1+(i%3);p.pathwayRewards||={};return def;}
