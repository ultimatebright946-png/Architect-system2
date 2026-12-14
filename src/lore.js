// Pure data for the high-tier authority systems: Monarchs, Harbingers, Messengers, Rulers and Honoured Ones.
// Skill tuple: [commandId, name, description, damageMultiplier, mana, cooldownSeconds, effects]
// Effect grammar (parsed by combat.js): token:arg:arg;token...  e.g. "bleed:3:.07;pierce:.2"
// Passive tuple: [name, description, modifiers, unlockLevel]. Mission tuple: [name, description].
// Nothing here imports game state, so the data can be reused by the website catalogue and by tests.

export const SYSTEMS = {
  monarch:   { label: 'Monarch',     plural: 'Monarchs',     cap: 50, perLevel: 150, awakenBonus: 7000, evolveBonus: 10000, awakenLevel: 15, evolveLevel: 40, art: 'cards/card_001_shadow_monarch.jpg' },
  harbinger: { label: 'Harbinger',   plural: 'Harbingers',   cap: 50, perLevel: 100, awakenBonus: 4000, evolveBonus: 6000,  awakenLevel: 12, evolveLevel: 35, art: 'cards/card_029_grave_oracle.jpg' },
  ruler:     { label: 'Ruler',       plural: 'Rulers',       cap: 50, perLevel: 120, awakenBonus: 5000, evolveBonus: 7000,  awakenLevel: 15, evolveLevel: 40, art: 'cards/card_010_dawn_ruler.jpg' },
  messenger: { label: 'Messenger',   plural: 'Messengers',   cap: 50, perLevel: 150, awakenBonus: 5000, evolveBonus: 15000, awakenLevel: 10, evolveLevel: 35, domainBonus: 8000, domainLevel: 20, art: 'cards/card_113_eternal_monarch.jpg' },
  honoured:  { label: 'Honoured One', plural: 'Honoured Ones', cap: 50, perLevel: 140, awakenBonus: 6000, evolveBonus: 9000, awakenLevel: 15, evolveLevel: 40, domainBonus: 6000, domainLevel: 25, art: 'cards/card_002_the_architect.jpg' }
};

// Battlefield domain profiles. tick = % of each foe's max HP per owner turn (hard-capped in combat.js).
export const DOMAINS = {
  frost:     { name: 'Frozen Domain',            tick: .04, foeWeaken: .15, selfDef: .10 },
  gravity:   { name: 'Gravity Well',             tick: .03, foeWeaken: .20, foeVuln: .10 },
  storm:     { name: 'Static Field',             tick: .05, selfAtk: .10 },
  shadow:    { name: "Domain of the Monarch",    tick: .03, selfAtk: .20, selfRegen: .02 },
  genesis:   { name: 'Genesis Domain',           tick: .02, selfAtk: .15, selfDef: .15, selfRegen: .03 },
  sanctum:   { name: 'Sanctum of Judgement',     tick: .04, selfDef: .15, selfRegen: .03 },
  origin:    { name: 'Origin Territory',         selfAtk: .20, selfRegen: .03, foeWeaken: .10 },
  abyss:     { name: 'Abyssal Maw',              tick: .06, foeVuln: .15 },
  firmament: { name: 'Firmament Expanse',        selfMp: 10, foeWeaken: .15, selfDef: .15 },
  chronos:   { name: 'Chronos Sphere',           selfAtk: .15, foeWeaken: .25, selfMp: 10 },
  void:      { name: 'Boundless Void',           tick: .05, foeWeaken: .20, foeVuln: .20 },
  accord:    { name: 'Hallowed Accord',          tick: .03, selfAtk: .12, selfDef: .12, selfRegen: .02 },
  swarm:     { name: 'Hive Dominion',            tick: .04, foeWeaken: .10, foeVuln: .10 },
  inferno:   { name: 'White Flame Expanse',      tick: .05, selfAtk: .10 }
};

const mk = (sys, id, o) => ({ sys, id, ...o });
const mons = [], hars = [], rulers = [], messPaths = [], honoured = [];

// ───────────────────────────── MONARCHS ─────────────────────────────
mons.push(mk('monarch', 'rakan', {
  name: 'Rakan', title: 'Beast Monarch', epithet: 'King of the Hunt', color: '#c0562b', art: 'cards/card_004_beast_monarch.jpg', tier: 10500,
  stats: [96, 82, 38, 92, 70],
  personality: 'Proud, relentless and savage. Rakan respects only strength and treats every fight as a hunt.',
  lore: 'Sovereign of the beast legions, Rakan fights in a bestial war-form that tears through armour and morale alike. His roar breaks courage before his claws break bone.',
  skills: [
    ['beastroar', 'Beast Roar', 'A shattering roar that rattles the foe and weakens their blows.', 1.6, 18, 12, 'weaken:2:.2'],
    ['fangstorm', 'Fang Storm', 'A flurry of fangs and claws that leaves bleeding wounds.', 2.1, 26, 14, 'bleed:3:.07'],
    ['feralroar', 'Feral Roar', 'Work yourself into a frenzy: heavier blows, weaker enemy.', 1.4, 22, 20, 'atk:3:.2;weaken:2:.15'],
    ['primalregeneration', 'Primal Regeneration', 'Beast flesh knits itself together. Heals and purges ailments.', 0, 30, 30, 'heal:.25;cleanse'],
    ['clawrend', 'Rending Claws', 'Claws that ignore a portion of armour and open deep wounds.', 2.6, 36, 22, 'bleed:3:.09;pierce:.2'],
    ['savagepounce', 'Savage Pounce', 'A killing leap that hits wounded prey far harder.', 2.4, 34, 25, 'exec:.5']
  ],
  ultimate: ['primalrampage', 'Primal Rampage', 'Rakan loses himself to the hunt: devastating, draining, uncontrollable.', 4.2, 70, 120, 'bleed:4:.1;atk:3:.25;drain:.15'],
  awakening: ['Apex Beast Form', 'Rakan assumes his full beast shape.', 'atk:4:.35;def:4:.2;regen:4:.03'],
  passives: [["Predator's Instinct", '+8% critical chance.', { crit: .08 }, 1], ['Thick Pelt', 'Take 8% less damage.', { def: .08 }, 8], ['Feral Vitality', 'Recover 2% max HP each turn.', { regen: .02 }, 20]],
  missions: [['Hunt of the Pack', 'Prove your claws in battle.'], ['Call of the Wild', 'Unleash your beast skills.'], ['Apex Predator', 'Deal ruinous damage.']]
}));
mons.push(mk('monarch', 'sillad', {
  name: 'Sillad', title: 'Frost Monarch', epithet: 'Queen of the Eternal Winter', color: '#6fc3e8', art: 'cards/card_003_frost_monarch.jpg', tier: 11000,
  stats: [62, 70, 96, 74, 90],
  personality: 'Cold, patient and exacting. Sillad ends fights by removing the enemy\'s ability to move.',
  lore: 'Ruler of the endless winter. Where Sillad walks, breath turns to rime and the battlefield itself becomes her weapon.',
  skills: [
    ['frostbind', 'Frost Bind', 'Bind the foe in ice for a turn.', 1.5, 20, 16, 'freeze:1'],
    ['glacierspear', 'Glacier Spear', 'A spear of ancient ice that leaves the foe exposed.', 2.3, 26, 14, 'pierce:.15;vuln:2:.15'],
    ['rimeveil', 'Rime Veil', 'A mantle of frost that shields and hardens you.', 0, 28, 26, 'shield:.25;def:3:.15'],
    ['absolutezero', 'Absolute Zero', 'Plunge the foe below freezing, sapping their strength.', 2.8, 40, 28, 'freeze:1;weaken:3:.2'],
    ['frozendomain', 'Frozen Domain', 'Claim the field: a winter domain that bites foes every turn.', 1.8, 55, 90, 'dom:frost:3'],
    ['hoarfrostbarrage', 'Hoarfrost Barrage', 'A storm of icicles that shatters armour.', 2.5, 34, 20, 'pierce:.25']
  ],
  ultimate: ['frozenhearteternal', 'Frozen Heart: Eternal', 'Freeze the heart of the enemy itself. The world holds still.', 4.4, 75, 130, 'freeze:1;vuln:3:.25;pierce:.25'],
  awakening: ['Winter Sovereign Form', 'Sillad becomes the winter.', 'atk:4:.3;def:4:.25;shield:.2'],
  passives: [['Frostbitten Aura', 'Foes deal 6% less damage to you.', { def: .06 }, 1], ['Cold Focus', '+10 mana each turn.', { mpRegen: 10 }, 10], ['Winter Mind', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['First Frost', 'Win the winter war.'], ['Silent Snowfall', 'Use your frost arts.'], ['Glacial Verdict', 'Bury enemies in damage.']]
}));
mons.push(mk('monarch', 'querehsha', {
  name: 'Querehsha', title: 'Plague Monarch', epithet: 'Mother of the Swarm', color: '#7cae3a', art: 'cards/card_005_plague_monarch.jpg', tier: 11000,
  stats: [58, 78, 90, 72, 86],
  personality: 'Calm, clinical and patient. Querehsha does not duel; she infects, then waits.',
  lore: 'Plague Monarch and mother of countless insects. Her poisons ruin the body, her swarm ruins the mind, and her patience outlasts both.',
  skills: [
    ['plaguetouch', 'Plague Touch', 'A touch that seeds a lingering plague.', 1.7, 18, 10, 'poison:3:.07'],
    ['blightcloud', 'Blight Cloud', 'A choking cloud of blight that weakens the foe.', 1.9, 24, 14, 'poison:3:.06;weaken:2:.15'],
    ['rottouch', 'Rot Touch', 'Decay seeps into the foe, leaving them fragile.', 2.0, 26, 16, 'vuln:3:.15;poison:2:.06'],
    ['swarmcall', 'Swarm Call', 'Summon a biting swarm.', 2.0, 24, 14, 'bleed:3:.06'],
    ['venomswarm', 'Venom Swarm', 'A swarm laced with venom.', 2.4, 32, 18, 'poison:4:.07;bleed:2:.05'],
    ['carapace', 'Carapace', 'Insect armour hardens around you.', 0, 28, 26, 'shield:.25;def:3:.2'],
    ['pestilence', 'Pestilence', 'A virulent epidemic that cripples and drains.', 2.7, 38, 24, 'poison:4:.08;weaken:3:.2;drain:.1'],
    ['hivemind', 'Hivemind', 'The swarm thinks as one: sharper strikes, hardier hide.', 0, 30, 30, 'atk:4:.25;def:3:.15;mp:20'],
    ['swarmofathousandwings', 'Swarm of a Thousand Wings', 'A cloud of wings devours the foe.', 3.2, 46, 34, 'bleed:4:.08;vuln:2:.15']
  ],
  ultimate: ['blackplaguebloom', 'Black Plague Bloom', 'A black blossom of plague opens across the battlefield.', 4.3, 72, 125, 'poison:5:.09;weaken:4:.25;vuln:3:.2'],
  awakening: ['Queen of the Hive', 'Querehsha takes her true, insect-queen form.', 'atk:4:.3;def:4:.2;regen:4:.03'],
  passives: [['Venom Blood', 'Attackers take poison damage; +6% damage.', { dmg: .06 }, 1], ['Swarm Network', 'Recover 2% max HP each turn.', { regen: .02 }, 10], ['Immunity', 'Take 8% less damage.', { def: .08 }, 20]],
  missions: [['First Infection', 'Spread the plague through battle.'], ['Queen\'s Brood', 'Release your swarm.'], ['Black Bloom', 'Let the plague do its work.']]
}));
mons.push(mk('monarch', 'tarnak', {
  name: 'Tarnak', title: 'Iron Body Monarch', epithet: 'The Unbroken Wall', color: '#8b8f98', art: 'cards/card_007_iron_monarch.jpg', tier: 10000,
  stats: [90, 40, 30, 100, 64],
  personality: 'Stubborn, stoic and unbreakable. Tarnak outlasts opponents rather than outsmarting them.',
  lore: 'A walking fortress of living iron. Weapons dull against his skin; his fists and his patience break everything else.',
  skills: [
    ['ironwill', 'Iron Will', 'Harden your resolve against everything.', 0, 20, 22, 'def:3:.25;cleanse'],
    ['adamantskin', 'Adamant Skin', 'Skin of adamant absorbs punishment.', 0, 26, 24, 'shield:.3;def:2:.15'],
    ['titanfist', 'Titan Fist', 'A single punch that moves mountains.', 2.4, 28, 12, ''],
    ['ironcharge', 'Iron Charge', 'A bone-rattling charge that stuns.', 2.0, 30, 20, 'stun:1'],
    ['unbreakable', 'Unbreakable', 'Nothing breaks you. Cuts reflect back.', 0, 34, 28, 'def:3:.3;reflect:3:.25;regen:3:.02'],
    ['fortressslam', 'Fortress Slam', 'Slam the foe with your full weight.', 2.8, 38, 22, 'weaken:2:.2']
  ],
  ultimate: ['fortressofironwill', 'Fortress of Iron Will', 'You become the fortress: enormous defence, enormous punishment.', 3.4, 68, 120, 'shield:.45;def:4:.35;reflect:4:.3'],
  awakening: ['Adamant Colossus', 'Tarnak\'s body turns to living adamant.', 'atk:4:.25;def:4:.4;shield:.25'],
  passives: [['Iron Body', 'Take 10% less damage.', { def: .10 }, 1], ['Unyielding', 'Recover 2% max HP each turn.', { regen: .02 }, 10], ['Titan Might', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['Hold the Line', 'Win your first stand.'], ['Anvil and Hammer', 'Use your iron arts.'], ['Mountain\'s Weight', 'Break foes with raw power.']]
}));
mons.push(mk('monarch', 'yogumunt', {
  name: 'Yogumunt', title: 'Monarch of Transfiguration', epithet: 'Lord of a Thousand Faces', color: '#a26cd8', art: 'cards/card_009_void_sovereign.jpg', tier: 11500,
  stats: [60, 94, 92, 60, 88],
  personality: 'Playful, deceptive and impossible to pin down. Yogumunt treats combat as theatre.',
  lore: 'Monarch of Transfiguration, who reshapes himself, others and the space between. No two exchanges against him ever look the same.',
  skills: [
    ['transfigure', 'Transfigure', 'Warp the foe\'s form, weakening them and exposing them.', 1.8, 22, 14, 'weaken:2:.2;vuln:2:.1'],
    ['shapeshift', 'Shapeshift', 'Change shape to evade the next attacks.', 0, 24, 20, 'evade:2;def:2:.15'],
    ['mimicstrike', 'Mimic Strike', 'Copy the foe\'s strength and strike back with it.', 2.3, 32, 18, 'mimic:.6'],
    ['dimensionrift', 'Dimension Rift', 'Tear open space and drop the foe through it.', 2.5, 34, 22, 'stun:1'],
    ['falsefaces', 'False Faces', 'Leave illusions behind; foes hit only echoes.', 0, 30, 26, 'evade:2;mp:25'],
    ['spacefold', 'Space Fold', 'Fold space so your attack lands from every side.', 2.7, 38, 24, 'pierce:.3']
  ],
  ultimate: ['thousandfaces', 'Thousand Faces', 'A thousand versions of Yogumunt strike at once.', 4.2, 72, 125, 'pierce:.3;vuln:3:.2;evade:2'],
  awakening: ['True Form of Many', 'Yogumunt sheds every mask.', 'atk:4:.3;def:3:.2;evade:2'],
  passives: [['Fluid Body', '+8% critical chance.', { crit: .08 }, 1], ['Illusionist', 'Take 8% less damage.', { def: .08 }, 10], ['Dimensional Sense', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['First Mask', 'Win with trickery.'], ['Stage Fright', 'Perform your transfiguring arts.'], ['Curtain Call', 'Deal spectacular damage.']]
}));
mons.push(mk('monarch', 'baran', {
  name: 'Baran', title: 'White Flame Monarch', epithet: 'Lord of the Pale Inferno', color: '#f1ede4', art: 'cards/card_006_flame_monarch.jpg', tier: 12000,
  stats: [88, 72, 84, 66, 70],
  personality: 'Domineering, volatile and fond of spectacle. Baran burns away everything he cannot rule.',
  lore: 'Wielder of pale white flame and storm-lightning. His fire does not warm; it erases.',
  skills: [
    ['whiteflame', 'White Flame', 'Pale fire that clings and burns.', 1.9, 20, 10, 'burn:3:.08'],
    ['paleinferno', 'Pale Inferno', 'A roaring inferno of white fire.', 2.5, 30, 16, 'burn:3:.09'],
    ['flamelash', 'Flame Lash', 'A whip of flame that tears flesh.', 2.2, 26, 14, 'bleed:2:.06;burn:2:.06'],
    ['lightningbrand', 'Lightning Brand', 'Lightning brands the foe, stunning them.', 2.3, 30, 20, 'stun:1'],
    ['emberguard', 'Ember Guard', 'A shroud of embers shields and punishes.', 0, 26, 24, 'shield:.25;reflect:3:.2'],
    ['ashstorm', 'Ash Storm', 'A blinding storm of ash and cinder.', 2.7, 38, 22, 'weaken:3:.2;burn:3:.07']
  ],
  ultimate: ['whiteflamecataclysm', 'White Flame Cataclysm', 'A pillar of white fire that levels the arena.', 4.5, 75, 130, 'burn:5:.1;vuln:3:.2;pierce:.2'],
  awakening: ['Pale Flame Ascendant', 'Baran ignites his full power.', 'atk:4:.35;def:3:.15;drain:.1'],
  passives: [['Burning Presence', '+8% damage.', { dmg: .08 }, 1], ['Flame Heart', 'Recover 2% max HP each turn.', { regen: .02 }, 10], ['Stormskin', '+6% critical chance.', { crit: .06 }, 20]],
  missions: [['Spark of Dominion', 'Win your first conflagration.'], ['Pillar of Fire', 'Use your flame arts.'], ['Ashes Remain', 'Deal ashen devastation.']]
}));
mons.push(mk('monarch', 'ashborn', {
  name: 'Ashborn', title: 'Monarch of Death — Shadow Monarch', epithet: 'Sovereign of the Dead', color: '#5b4bd1', art: 'cards/card_001_shadow_monarch.jpg', tier: 15000,
  stats: [90, 92, 96, 88, 98],
  personality: 'Solemn, absolute and composed. Ashborn commands death itself and the legions that follow it.',
  lore: 'The Shadow Monarch rules the dead and the shadows. Each fallen enemy is a future soldier, each battle a muster.',
  skills: [
    ['arise', 'Arise', 'Call a shadow soldier to your side.', 1.2, 16, 8, 'army:1'],
    ['shadowextraction', 'Shadow Extraction', 'Extract two shadow soldiers from the fallen.', 1.8, 28, 16, 'army:2'],
    ['umbralbarrage', 'Umbral Barrage', 'A barrage of shadow-forged blades.', 2.2, 28, 14, 'bleed:3:.07'],
    ['daggerrush', 'Dagger Rush', 'A blur of daggers that ignores defence.', 2.6, 34, 18, 'pierce:.3'],
    ['domainofthemonarch', 'Domain of the Monarch', 'The battlefield becomes your dominion.', 2.0, 58, 95, 'dom:shadow:3'],
    ['sovereignsrule', "Sovereign's Rule", "The Monarch's word binds the enemy's power.", 3.0, 42, 28, 'silence:2;weaken:3:.25']
  ],
  ultimate: ['armyofthedead', 'Army of the Dead', 'Summon the entire shadow legion and let it feed on the enemy.', 4.8, 80, 140, 'army:4;vuln:3:.3;drain:.2'],
  awakening: ['Shadow Sovereign Ascension', 'Ashborn casts off every restraint.', 'atk:4:.35;def:4:.25;regen:4:.03'],
  passives: [['Dominion of Shadows', '+10% damage.', { dmg: .10 }, 1], ['Death\'s Embrace', 'Drain 8% of damage dealt as health.', { life: .08 }, 10], ['Sovereign Presence', 'Take 8% less damage.', { def: .08 }, 22]],
  missions: [['First Soldier', 'Win a battle at the head of your legion.'], ['Arise!', 'Raise your shadow army.'], ['Sovereign of the Dead', 'Deal sovereign damage.']]
}));
mons.push(mk('monarch', 'antares', {
  name: 'Antares', title: 'Monarch of Destruction — Dragon Monarch', epithet: 'The Dragon Emperor', color: '#d62828', art: 'cards/card_008_dragon_emperor.jpg', tier: 15500,
  stats: [100, 76, 80, 98, 82],
  personality: 'Arrogant, towering and absolute. Antares sees all other Monarchs as lesser.',
  lore: 'The Dragon Monarch, strongest of the old Monarchs of destruction. His breath levels kingdoms and his scales turn aside armies.',
  skills: [
    ['dragonfear', 'Dragon Fear', 'A dragon\'s presence cows the foe, weakening and silencing them.', 1.6, 22, 16, 'weaken:2:.2;silence:1'],
    ['dragonscales', 'Dragon Scales', 'Scales harder than steel.', 0, 28, 24, 'shield:.3;def:3:.25'],
    ['wingstorm', 'Wingstorm', 'Beat of titan wings that knocks the foe senseless.', 2.2, 30, 18, 'stun:1'],
    ['clawofruin', 'Claw of Ruin', 'A claw that tears through armour.', 2.6, 34, 18, 'pierce:.3;bleed:2:.06'],
    ['annihilationbreath', 'Annihilation Breath', 'A beam of destruction from the dragon\'s throat.', 3.2, 48, 26, 'burn:3:.09;pierce:.2'],
    ['extinctionflare', 'Extinction Flare', 'A bursting flare that leaves the foe vulnerable.', 3.0, 44, 28, 'vuln:3:.25;burn:2:.07']
  ],
  ultimate: ['dragonemperorswrath', "Dragon Emperor's Wrath", 'The full fury of the Dragon Emperor.', 4.9, 82, 140, 'burn:4:.1;pierce:.3;atk:3:.2'],
  awakening: ['Dragon Emperor Form', 'Antares assumes his colossal dragon form.', 'atk:4:.4;def:4:.3;regen:4:.03'],
  passives: [['Dragon Scales', 'Take 10% less damage.', { def: .10 }, 1], ['Overwhelming Might', '+10% damage.', { dmg: .10 }, 10], ['Draconic Vigour', 'Recover 2% max HP each turn.', { regen: .02 }, 22]],
  missions: [['Fledgling Wings', 'Win your first dragon-hunt.'], ['Fire and Fury', 'Unleash your draconic arts.'], ['Calamity', 'Deal calamitous damage.']]
}));
mons.push(mk('monarch', 'legia', {
  name: 'Legia', title: 'Monarch of the Beginning', epithet: 'The First Light', color: '#e8c15a', art: 'cards/card_115_origin_sovereign.jpg', tier: 16000,
  stats: [84, 80, 100, 90, 96],
  personality: 'Serene, ancient and unhurried. Legia speaks as though all of this has already happened.',
  lore: 'Monarch of the Beginning, tied to primordial forces and the first creation. Where Legia stands, things start again.',
  skills: [
    ['genesiscall', 'Genesis Call', 'Call the first energy: renewal and heightened power.', 0, 26, 24, 'heal:.2;atk:3:.2'],
    ['primordialforge', 'Primordial Forge', 'Forge raw creation into armour and weapon.', 1.8, 30, 20, 'shield:.25;atk:2:.15'],
    ['originrift', 'Origin Rift', 'Open a wound in reality that exposes the foe.', 2.4, 32, 16, 'vuln:3:.2'],
    ['firstcreation', 'First Creation', 'Create a burst of primal power that heals you.', 2.8, 40, 22, 'heal:.12;drain:.1'],
    ['genesisdomain', 'Genesis Domain', 'Reshape the field into a primordial domain.', 2.0, 60, 95, 'dom:genesis:3'],
    ['beginningsfall', "Beginning's Fall", 'The first catastrophe, remembered and reborn.', 3.2, 46, 28, 'pierce:.25;weaken:2:.2']
  ],
  ultimate: ['worldsbeginning', "The World's Beginning", 'Unmake and remake the battlefield in a single instant.', 5.0, 85, 145, 'pierce:.3;vuln:3:.25;heal:.15'],
  awakening: ['Primordial Ascent', 'Legia returns to the first form.', 'atk:4:.3;def:4:.3;regen:4:.04'],
  passives: [['Primordial Might', '+10% damage.', { dmg: .10 }, 1], ['Wellspring', '+10 mana each turn.', { mpRegen: 10 }, 10], ['Origin\'s Embrace', 'Take 8% less damage; recover 1.5% HP per turn.', { def: .08, regen: .015 }, 22]],
  missions: [['First Spark', 'Win your first beginning.'], ['Echo of Genesis', 'Wield primordial arts.'], ['Everything Begins', 'Deal creation-scale damage.']]
}));

mons.push(mk('monarch', 'angel', {
  name: 'Seraphiel', title: 'Angel Monarch', epithet: 'Sovereign of the Sixfold Wings', color: '#fff1c1', art: 'cards/card_038_seraph_captain.jpg', tier: 12500,
  stats: [74, 86, 90, 80, 94],
  personality: 'Composed, merciful until refused, then absolute.',
  lore: 'Monarch of the angelic host, who rules from above the battlefield and passes judgement on wings of white fire.',
  skills: [
    ['halolance', 'Halo Lance', 'A lance of holy light that ignores part of the armour.', 2.2, 26, 12, 'pierce:.2'],
    ['wingveil', 'Wing Veil', 'Six wings fold into a shield.', 0, 28, 24, 'shield:.3;def:3:.15'],
    ['seraphicflight', 'Seraphic Flight', 'Take to the sky: harder to hit, deadlier to face.', 0, 24, 22, 'evade:2;atk:3:.2'],
    ['choiroflight', 'Choir of Light', 'The host sings: wounds close and ailments fade.', 0, 32, 30, 'heal:.25;cleanse'],
    ['holybinding', 'Holy Binding', 'Chains of light hold the foe in place.', 1.6, 30, 20, 'stun:1'],
    ['featherstorm', 'Feather Storm', 'A storm of bladed feathers that burns where it cuts.', 2.6, 38, 22, 'burn:3:.08;bleed:2:.05']
  ],
  ultimate: ['heavensdescent', "Heaven's Descent", 'The whole host falls upon one foe.', 4.4, 76, 130, 'pierce:.3;vuln:3:.25;heal:.15'],
  awakening: ['Sixfold Seraph Form', 'Seraphiel unfurls all six wings.', 'atk:4:.3;def:4:.25;regen:4:.03'],
  passives: [['Sacred Presence', 'Take 8% less damage.', { def: .08 }, 1], ['Halo Grace', 'Recover 2% max HP each turn.', { regen: .02 }, 10], ['Judgement', '+9% damage.', { dmg: .09 }, 22]],
  missions: [['First Feather', 'Win your first battle from above.'], ['Hymn of the Host', 'Use your angelic arts.'], ['Final Judgement', 'Deal heavenly damage.']]
}));

// ───────────────────────────── HARBINGERS ─────────────────────────────
const H = (aspect, o) => hars.push(mk('harbinger', aspect, { aspect, ...o }));
H('death', {
  name: 'Harbinger of Death', title: 'Reaper of Final Hours', epithet: 'The Last Gentle Voice', color: '#6d5b8a', art: 'cards/card_029_grave_oracle.jpg', tier: 6500,
  stats: [70, 74, 80, 60, 90], personality: 'Quiet, sombre and unnervingly gentle. Death is the only certainty.',
  lore: 'Harbinger of Death walks beside every ending. Souls are collected, not destroyed.',
  skills: [['requiemofdeath', 'Requiem of Death', 'A funeral hymn that drains the living.', 1.8, 22, 12, 'drain:.12;weaken:2:.15'], ['soulrend', 'Soul Rend', 'Tear at the soul directly, ignoring defences.', 2.3, 28, 16, 'pierce:.3'], ['finaljudgment', 'Final Judgment', 'A verdict that hits the already-wounded far harder.', 2.6, 36, 22, 'exec:.6'], ['deathscythe', 'Death Scythe', 'A reaping sweep that bleeds the foe.', 2.4, 32, 18, 'bleed:3:.08'], ['gravechill', 'Grave Chill', 'A deathly chill saps vitality.', 2.0, 26, 18, 'vuln:3:.15;weaken:2:.15']],
  ultimate: ['reapersrequiem', "Reaper's Requiem", 'Every ending arrives at once.', 4.0, 66, 120, 'exec:.7;drain:.2;vuln:2:.2'],
  awakening: ['Aspect of Endings', 'The Harbinger becomes Death\'s herald.', 'atk:4:.3;def:3:.15;drain:.1'],
  passives: [['Grave Whisper', 'Drain 6% of damage dealt as health.', { life: .06 }, 1], ['Deathless Calm', 'Take 6% less damage.', { def: .06 }, 8], ['Soul Harvest', '+8% damage.', { dmg: .08 }, 18]],
  missions: [['First Passing', 'Win your first battle as Death\'s herald.'], ['Funeral Hymn', 'Use your death arts.'], ['Last Hour', 'Deal ending damage.']]
});
H('light', {
  name: 'Harbinger of Light', title: 'Herald of the Radiant Dawn', epithet: 'The First Ray', color: '#f4d35e', art: 'cards/card_030_lightbringer.jpg', tier: 6500,
  stats: [66, 70, 86, 70, 84], personality: 'Warm, resolute and righteous. Light does not flinch from what it reveals.',
  lore: 'Harbinger of Light carries the dawn into dark places, smiting falsehood and mending allies alike.',
  skills: [['radiantflare', 'Radiant Flare', 'A blinding flare that scorches the foe.', 1.8, 22, 12, 'burn:2:.06'], ['lightpiercer', 'Light Piercer', 'A lance of light that ignores armour.', 2.3, 28, 16, 'pierce:.3'], ['dawnshield', 'Dawn Shield', 'A shield of daybreak.', 0, 26, 22, 'shield:.3;def:2:.15'], ['judgmentoflight', 'Judgment of Light', 'Brilliant judgement that exposes the guilty.', 2.7, 38, 24, 'vuln:3:.2;burn:2:.06'], ['mendingdawn', 'Mending Dawn', 'Healing daybreak.', 0, 30, 26, 'heal:.28;cleanse']],
  ultimate: ['sunriseverdict', 'Sunrise Verdict', 'The dawn judges all.', 4.0, 66, 120, 'burn:4:.08;vuln:3:.2;heal:.1'],
  awakening: ['Aspect of Dawn', 'The Harbinger radiates.', 'atk:4:.3;def:3:.2;regen:4:.03'],
  passives: [['Radiant Presence', '+8% damage.', { dmg: .08 }, 1], ['Dawn\'s Blessing', 'Recover 2% max HP each turn.', { regen: .02 }, 8], ['Shining Aegis', 'Take 6% less damage.', { def: .06 }, 18]],
  missions: [['First Light', 'Win in the dawn.'], ['Radiant Oath', 'Use your light arts.'], ['Noon Verdict', 'Deal radiant damage.']]
});
H('angel', {
  name: 'Harbinger of Angels', title: 'Herald of the White Wings', epithet: 'The Watcher Above', color: '#f6e7b0', art: 'cards/card_030_lightbringer.jpg', tier: 6500,
  stats: [62, 82, 80, 72, 92], personality: 'Kind, watchful and unyielding when the innocent are harmed.',
  lore: 'The Angel Harbinger goes ahead of the host, guarding the fallen and striking down those who prey on them.',
  skills: [['wingguard', 'Wing Guard', 'Wings close around you.', 0, 24, 22, 'shield:.25;def:2:.15'], ['radiantfeather', 'Radiant Feather', 'Burning feathers that scorch the foe.', 1.8, 22, 12, 'burn:2:.06'], ['guardianshymn', "Guardian's Hymn", 'A hymn that heals and purges.', 0, 30, 28, 'heal:.25;cleanse'], ['skydive', 'Sky Dive', 'Drop from above, hitting the wounded hardest.', 2.4, 32, 18, 'exec:.5'], ['sacredsnare', 'Sacred Snare', 'A ring of light that stops the foe.', 1.7, 28, 20, 'stun:1']],
  ultimate: ['hostofheaven', 'Host of Heaven', 'The white wings answer the call.', 4.0, 68, 120, 'vuln:3:.2;heal:.15;shield:.2'],
  awakening: ['Aspect of Wings', 'The Harbinger sprouts wings of light.', 'atk:4:.3;def:3:.2;evade:2'],
  passives: [['Watchful Eye', '+8% critical chance.', { crit: .08 }, 1], ['Guardian Grace', 'Recover 2% max HP each turn.', { regen: .02 }, 8], ['White Wings', 'Take 6% less damage.', { def: .06 }, 18]],
  missions: [['First Watch', 'Win your first vigil.'], ['Sacred Duty', 'Use your angelic arts.'], ['Heaven\'s Answer', 'Deal radiant damage.']]
});

H('peace', {
  name: 'Harbinger of Peace', title: 'Keeper of the Truce', epithet: 'The Unmoving Calm', color: '#8ecae6', art: 'cards/card_038_seraph_captain.jpg', tier: 5800,
  stats: [50, 66, 82, 92, 90], personality: 'Gentle, unshakeable and quietly stubborn. Peace is not weakness; it is a wall.',
  lore: 'Harbinger of Peace ends conflict by making it impossible to continue. Weapons grow heavy and rage grows quiet.',
  skills: [['sanctuarycalm', 'Sanctuary Calm', 'A zone of calm that heals and shields.', 0, 26, 22, 'heal:.18;shield:.2'], ['pacify', 'Pacify', 'Soothe the foe: they strike weaker.', 1.5, 22, 14, 'weaken:3:.25'], ['aegisofpeace', 'Aegis of Peace', 'A resilient ward.', 0, 28, 24, 'def:3:.3;cleanse'], ['eternaltruce', 'Eternal Truce', 'Force a ceasefire: the foe cannot act this turn.', 1.2, 40, 40, 'stun:1;silence:2'], ['gentlereprimand', 'Gentle Reprimand', 'A firm, unarguable correction.', 2.1, 26, 14, 'weaken:2:.15']],
  ultimate: ['concordofthedawn', 'Concord of the Dawn', 'Every blade is lowered; every wound is soothed.', 3.4, 62, 120, 'weaken:4:.3;heal:.25;shield:.25'],
  awakening: ['Aspect of Concord', 'The truce becomes law.', 'def:4:.3;regen:4:.04;atk:3:.2'],
  passives: [['Calm Mind', 'Take 8% less damage.', { def: .08 }, 1], ['Healing Presence', 'Recover 2.5% max HP each turn.', { regen: .025 }, 8], ['Steadfast', '+6% damage.', { dmg: .06 }, 18]],
  missions: [['First Truce', 'Win without anger.'], ['Olive Branch', 'Use your peaceful arts.'], ['Quiet Victory', 'Deal measured damage.']]
});
H('tranquility', {
  name: 'Harbinger of Tranquility', title: 'Warden of the Still Water', epithet: 'The Silent Current', color: '#4aa3a2', art: 'cards/card_028_spirit_weaver.jpg', tier: 6000,
  stats: [54, 84, 88, 72, 94], personality: 'Serene, observant and soft-spoken. Tranquility waits for the perfect moment.',
  lore: 'Harbinger of Tranquility moves like still water: untouched until it floods. Stillness is its armour.',
  skills: [['stillwater', 'Stillwater', 'Water so still it reflects every blow.', 1.6, 20, 14, 'reflect:2:.25;def:2:.1'], ['veilofserenity', 'Veil of Serenity', 'A veil that blurs you from the foe.', 0, 24, 22, 'evade:2;def:2:.15'], ['gentlecurrent', 'Gentle Current', 'A current that sweeps and restores.', 1.9, 24, 16, 'heal:.1;weaken:2:.15'], ['silentrest', 'Silent Rest', 'A moment of deep rest: heal and recover mana.', 0, 20, 30, 'heal:.25;mp:30'], ['riptideserenity', 'Riptide of Serenity', 'A sudden current beneath calm water.', 2.4, 30, 18, 'stun:1']],
  ultimate: ['floodoftheunmoving', 'Flood of the Unmoving', 'Stillness breaks into a flood.', 3.8, 64, 120, 'stun:1;weaken:3:.25;heal:.15'],
  awakening: ['Aspect of Stillness', 'Perfect stillness.', 'evade:3;def:4:.25;regen:4:.03'],
  passives: [['Still Mind', '+6% critical chance.', { crit: .06 }, 1], ['Deep Water', 'Take 8% less damage.', { def: .08 }, 8], ['Flowing Reserves', '+10 mana each turn.', { mpRegen: 10 }, 18]],
  missions: [['First Ripple', 'Win quietly.'], ['Patient Current', 'Use your tranquil arts.'], ['Flood', 'Deal rising damage.']]
});
H('darkness', {
  name: 'Harbinger of Darkness', title: 'Veilbearer of the Eclipse', epithet: 'The Unlit Hour', color: '#2b2d42', art: 'cards/card_039_void_stalker.jpg', tier: 6800,
  stats: [72, 88, 84, 64, 86], personality: 'Secretive, patient and ominous. Darkness reveals nothing.',
  lore: 'Harbinger of Darkness binds enemies in shadow and walks between pools of night.',
  skills: [['nightveil', 'Night Veil', 'Wrap yourself in night: evasive and sharper.', 0, 24, 22, 'evade:2;atk:2:.15'], ['umbralbind', 'Umbral Bind', 'Shadows chain the foe.', 1.8, 24, 16, 'stun:1;vuln:2:.1'], ['abyssalstep', 'Abyssal Step', 'Step through darkness and strike from behind.', 2.5, 30, 16, 'pierce:.25;crit:.15'], ['eclipsefall', 'Eclipse Fall', 'An eclipse crashes over the foe.', 2.8, 38, 24, 'weaken:3:.2;vuln:2:.15'], ['duskrend', 'Dusk Rend', 'Teeth of dusk that bleed.', 2.2, 28, 14, 'bleed:3:.07']],
  ultimate: ['totaleclipse', 'Total Eclipse', 'All light vanishes. All power shrinks.', 4.1, 68, 125, 'silence:2;weaken:4:.3;vuln:3:.2'],
  awakening: ['Aspect of the Unlit', 'Becomes the dark itself.', 'atk:4:.3;evade:2;def:3:.15'],
  passives: [['Umbral Cloak', '+8% critical chance.', { crit: .08 }, 1], ['Night Feeder', 'Drain 6% of damage dealt as health.', { life: .06 }, 8], ['Deep Shadow', '+8% damage.', { dmg: .08 }, 18]],
  missions: [['First Eclipse', 'Win in shadow.'], ['Hidden Blade', 'Use your darkness arts.'], ['Unlit Hour', 'Deal eclipsing damage.']]
});
H('chaos', {
  name: 'Harbinger of Chaos', title: 'Herald of Unmaking', epithet: 'The Wild Law', color: '#ff4d6d', art: 'cards/card_114_abyss_gatekeeper.jpg', tier: 7000,
  stats: [82, 78, 78, 66, 60], personality: 'Unpredictable, gleeful and dangerous. Chaos is uninterested in rules, including its own.',
  lore: 'Harbinger of Chaos fights in explosive, ever-changing patterns. Even the Harbinger cannot predict the next strike.',
  skills: [['chaosrift', 'Chaos Rift', 'A tear in order that lashes out.', 2.0, 24, 12, 'vuln:2:.15'], ['entropywave', 'Entropy Wave', 'A wave of decay and disorder.', 2.2, 28, 14, 'weaken:2:.2;poison:2:.06'], ['fractalstorm', 'Fractal Storm', 'A storm that fractures into more storms.', 2.6, 34, 18, 'bleed:3:.08'], ['pandemonium', 'Pandemonium', 'Wild frenzy: powerful, but costly.', 3.0, 40, 24, 'atk:3:.25;weaken:2:.15'], ['wildlaw', 'Wild Law', 'Rewrite the rules mid-fight.', 2.4, 30, 20, 'exec:.4;pierce:.2']],
  ultimate: ['primordialrupture', 'Primordial Rupture', 'The foundation of order cracks.', 4.2, 70, 125, 'pierce:.3;vuln:3:.25;bleed:3:.08'],
  awakening: ['Aspect of Unmaking', 'Control dissolves entirely.', 'atk:4:.4;def:2:.1'],
  passives: [['Volatile Power', '+10% damage.', { dmg: .10 }, 1], ['Wild Luck', '+8% critical chance.', { crit: .08 }, 8], ['Entropic Skin', 'Take 6% less damage.', { def: .06 }, 18]],
  missions: [['First Rupture', 'Win messily.'], ['Roll the Dice', 'Use your chaos arts.'], ['Wild Law', 'Deal unpredictable damage.']]
});

// ───────────────────────────── RULERS ─────────────────────────────
const R = (id, o) => rulers.push(mk('ruler', id, o));
R('light', {
  name: 'Ruler of Light', title: 'Sovereign of the Radiance', epithet: 'Authority of the Shining', color: '#ffe066', art: 'cards/card_010_dawn_ruler.jpg', tier: 8500,
  stats: [60, 76, 94, 74, 90], personality: 'Resplendent and uncompromising. Light is law; shadow is only absence.',
  lore: 'The Ruler of Light commands brilliance, wielding it as healing, as weapon and as authority over what stands in the dark.',
  skills: [['radiance', 'Radiance', 'A burst of radiance.', 1.8, 20, 10, 'burn:2:.05'], ['holyradiance', 'Holy Radiance', 'Sacred light that heals and cleanses.', 0, 26, 22, 'heal:.22;cleanse'], ['sunlance', 'Sun Lance', 'A spear of sunlight.', 2.6, 32, 16, 'pierce:.2'], ['mendinglight', 'Mending Light', 'Restorative light over time.', 0, 24, 24, 'regen:4:.04;heal:.1'], ['rainofthephantomlight', 'Rain of the Phantom Light', 'A rain of spectral light.', 3.3, 44, 26, 'vuln:2:.2;burn:2:.06']],
  ultimate: ['dawnofjudgment', 'Dawn of Judgment', 'The sun itself passes verdict.', 4.4, 74, 130, 'burn:4:.09;vuln:3:.2;heal:.15'],
  awakening: ['Radiant Sovereign Form', 'The Ruler shines at full authority.', 'atk:4:.3;def:3:.2;regen:4:.03'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Radiant Authority', '+8% damage.', { dmg: .08 }, 10], ['Sun\'s Mercy', 'Recover 2% max HP each turn.', { regen: .02 }, 22]],
  missions: [['First Radiance', 'Win in the light.'], ['Rays of Authority', 'Use light authority.'], ['Zenith', 'Deal solar damage.']]
});
R('harvest', {
  name: 'Ruler of Harvest', title: 'Sovereign of the Bounty', epithet: 'Authority of Seed and Reap', color: '#8fbc3d', art: 'cards/card_046_world_tree_keeper.jpg', tier: 8000,
  stats: [70, 60, 76, 94, 82], personality: 'Patient, generous and merciless at the right time. Everything is harvested eventually.',
  lore: 'The Ruler of Harvest governs growth and the reaping that follows, feeding allies and starving enemies.',
  skills: [['bountyharvest', 'Bounty Harvest', 'Reap the foe and feed on their strength.', 2.0, 22, 12, 'drain:.2'], ['bountifulreap', 'Bountiful Reap', 'A reaping stroke that restores.', 2.4, 28, 16, 'heal:.1'], ['thornfield', 'Thorn Field', 'A field of thorns that punishes aggression.', 1.6, 26, 20, 'bleed:3:.06;reflect:2:.2'], ['richsoil', 'Rich Soil', 'Fertile ground heals over time.', 0, 24, 24, 'regen:4:.04;shield:.15'], ['harvestofruin', 'Harvest of Ruin', 'The final harvest: lethal against the weak.', 3.2, 42, 26, 'exec:.6;poison:3:.08']],
  ultimate: ['grandharvest', 'Grand Harvest', 'The entire field is reaped at once.', 4.2, 72, 125, 'drain:.25;poison:4:.09;exec:.4'],
  awakening: ['Verdant Sovereign Form', 'Fields bloom in the Ruler\'s wake.', 'atk:4:.25;def:3:.2;regen:4:.04'],
  passives: [['Fertile Ground', 'Recover 2% max HP each turn.', { regen: .02 }, 1], ['Reaper\'s Share', 'Drain 6% of damage dealt as health.', { life: .06 }, 10], ['Deep Roots', 'Take 8% less damage.', { def: .08 }, 22]],
  missions: [['First Seed', 'Win a harvest.'], ['Bountiful Season', 'Use your harvest authority.'], ['Great Reaping', 'Reap vast damage.']]
});
R('time', {
  name: 'Ruler of Time', title: 'Sovereign of the Hours', epithet: 'Authority over the Turning Hour', color: '#b8c0ff', art: 'cards/card_071_clockwork_guardian.jpg', tier: 9500,
  stats: [52, 90, 98, 62, 94], personality: 'Distant, precise and tired. Time has already seen the outcome.',
  lore: 'The Ruler of Time bends minutes to their will, halting enemies and undoing wounds.',
  skills: [['timestop', 'Time Stop', 'Freeze the foe in a single held instant.', 1.2, 36, 28, 'stun:1'], ['rewind', 'Rewind', 'Undo recent harm.', 0, 30, 26, 'heal:.28;cleanse;mp:20'], ['haste', 'Haste', 'Accelerate yourself beyond the foe.', 0, 22, 22, 'atk:3:.3;evade:1'], ['temporalshear', 'Temporal Shear', 'Cut across moments to strike many times.', 2.5, 32, 16, 'pierce:.25'], ['chronoscollapse', 'Chronos Collapse', 'Collapse the foe\'s timeline.', 3.4, 46, 28, 'vuln:3:.2;weaken:2:.2']],
  ultimate: ['timeunbound', 'Time Unbound', 'Every second is yours.', 4.5, 78, 135, 'stun:1;atk:3:.3;vuln:3:.25'],
  awakening: ['Hourglass Sovereign Form', 'Time bends around the Ruler.', 'atk:4:.3;evade:2;def:3:.2'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Borrowed Seconds', '+10 mana each turn.', { mpRegen: 10 }, 10], ['Precognition', '+8% critical chance.', { crit: .08 }, 22]],
  missions: [['First Second', 'Win once, again and again.'], ['Tick and Tock', 'Use your temporal authority.'], ['Final Hour', 'Deal chronal damage.']]
});
R('gravity', {
  name: 'Ruler of Gravity', title: 'Sovereign of the Weight', epithet: 'Authority of the Pull', color: '#7b5ea7', art: 'cards/card_020_starforged_titan.jpg', tier: 9000,
  stats: [88, 52, 84, 86, 76], personality: 'Heavy-spoken and unmoving. Gravity does not argue; it bears down.',
  lore: 'The Ruler of Gravity crushes, pulls and releases the weight of the world.',
  skills: [['gravitycrush', 'Gravity Crush', 'Crushing weight that cripples the foe.', 2.4, 28, 14, 'weaken:2:.2'], ['gravitywell', 'Gravity Well', 'Claim the field with a crushing well.', 1.8, 54, 90, 'dom:gravity:3'], ['crushingweight', 'Crushing Weight', 'Increase the weight until they buckle.', 2.0, 26, 16, 'vuln:3:.2'], ['weightless', 'Weightless', 'Release your own weight: nimble and swift.', 0, 22, 22, 'evade:2;def:2:.2'], ['singularitycrush', 'Singularity Crush', 'Compress the foe into a singularity.', 3.8, 46, 26, 'pierce:.35']],
  ultimate: ['eventhorizon', 'Event Horizon', 'Nothing escapes: not light, not hope.', 4.5, 76, 135, 'pierce:.3;stun:1;weaken:3:.25'],
  awakening: ['Singularity Sovereign Form', 'Weight itself belongs to the Ruler.', 'atk:4:.3;def:4:.25;shield:.2'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Heavy Hand', '+8% damage.', { dmg: .08 }, 10], ['Pull of the World', 'Drain 5% of damage dealt as health.', { life: .05 }, 22]],
  missions: [['First Weight', 'Win under pressure.'], ['Pull and Push', 'Use gravity authority.'], ['Crushing Total', 'Deal crushing damage.']]
});
R('tide', {
  name: 'Ruler of Tide', title: 'Sovereign of the Deep', epithet: 'Authority of Ebb and Flow', color: '#2a9df4', art: 'cards/card_049_tidecaller.jpg', tier: 8200,
  stats: [66, 70, 82, 88, 84], personality: 'Rhythmic, relentless and merciful when the tide turns.',
  lore: 'The Ruler of Tide commands the sea\'s ebb and flow, restoring friends and drowning foes.',
  skills: [['tidecall', 'Tidecall', 'Call the tide to shield you.', 1.6, 20, 12, 'shield:.15'], ['tidalwave', 'Tidal Wave', 'A towering wave.', 2.6, 32, 16, 'weaken:2:.15'], ['healingspring', 'Healing Spring', 'A spring of restoring water.', 0, 28, 24, 'heal:.3;regen:3:.03'], ['undertow', 'Undertow', 'Drag the foe beneath the surface.', 2.0, 28, 18, 'stun:1'], ['tsunamiofthedeep', 'Tsunami of the Deep', 'A tsunami from the ocean floor.', 3.6, 46, 26, 'vuln:2:.2']],
  ultimate: ['abyssaltide', 'Abyssal Tide', 'The ocean itself rises.', 4.3, 74, 130, 'weaken:3:.25;stun:1;shield:.25'],
  awakening: ['Ocean Sovereign Form', 'The sea answers.', 'atk:4:.25;def:4:.25;regen:4:.04'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Ebb and Flow', 'Recover 2.5% max HP each turn.', { regen: .025 }, 10], ['Deep Pressure', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['First Wave', 'Win on the tide.'], ['Rising Water', 'Use tide authority.'], ['Flood Total', 'Deal oceanic damage.']]
});
R('thunder', {
  name: 'Ruler of Thunder', title: 'Sovereign of the Storm', epithet: 'Authority of the Sky\'s Wrath', color: '#ffd23f', art: 'cards/card_025_thunder_warden.jpg', tier: 8800,
  stats: [84, 90, 72, 70, 74], personality: 'Bold, loud and decisive. Thunder announces itself.',
  lore: 'The Ruler of Thunder channels sky-splitting lightning that stuns and shatters.',
  skills: [['thunderfall', 'Thunderfall', 'A bolt from the clear sky that stuns.', 2.4, 28, 16, 'stun:1'], ['chainstorm', 'Chain Storm', 'Lightning that chains and weakens.', 2.8, 34, 18, 'vuln:2:.15'], ['staticfield', 'Static Field', 'A field charged with lightning.', 1.8, 52, 90, 'dom:storm:3'], ['stormsurge', 'Storm Surge', 'Charge yourself with the storm.', 0, 24, 24, 'atk:3:.3;mp:20'], ['heavensthunderfall', "Heaven's Thunderfall", 'A true thunderfall from the heavens.', 3.6, 46, 26, 'stun:1;burn:2:.07']],
  ultimate: ['skybreakingthunder', 'Skybreaking Thunder', 'The sky itself splits.', 4.5, 76, 135, 'stun:1;burn:3:.09;pierce:.25'],
  awakening: ['Storm Sovereign Form', 'Becomes the storm.', 'atk:4:.35;def:3:.15;evade:1'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Charged Strikes', '+8% critical chance.', { crit: .08 }, 10], ['Thunderhead', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['First Spark', 'Win with a storm.'], ['Rolling Thunder', 'Use thunder authority.'], ['Cataclysm of Sound', 'Deal thunderous damage.']]
});
R('silence', {
  name: 'Ruler of Silence', title: 'Sovereign of the Hush', epithet: 'Authority of the Unspoken', color: '#adb5bd', art: 'cards/card_042_mist_assassin.jpg', tier: 8600,
  stats: [58, 92, 90, 60, 96], personality: 'Absolutely still. Silence does not boast; it simply ends the conversation.',
  lore: 'The Ruler of Silence removes sound, skill and warning. Enemies cannot cast what they cannot voice.',
  skills: [['hush', 'Hush', 'Strike the foe mute: they cannot use authority skills.', 1.5, 20, 14, 'silence:2'], ['voidstep', 'Void Step', 'Slip out of the world for a heartbeat.', 0, 24, 22, 'evade:2;mp:25'], ['absolutesilence', 'Absolute Silence', 'Total silence: no sound, no skill, no mercy.', 3.0, 44, 28, 'silence:3;vuln:2:.2'], ['mutedpulse', 'Muted Pulse', 'A soundless shockwave.', 2.4, 28, 14, 'pierce:.25'], ['unspokenverdict', 'Unspoken Verdict', 'A verdict delivered without a word.', 2.8, 34, 20, 'exec:.4;weaken:2:.15']],
  ultimate: ['endofsound', 'End of Sound', 'The last word is spoken.', 4.2, 72, 130, 'silence:3;weaken:4:.3;vuln:3:.2'],
  awakening: ['Sovereign of the Unheard', 'The world goes quiet.', 'atk:4:.3;evade:2;def:3:.2'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Silent Focus', '+8% critical chance.', { crit: .08 }, 10], ['Dead Air', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['First Quiet', 'Win in silence.'], ['Muted Hours', 'Use silence authority.'], ['Final Hush', 'Deal soundless damage.']]
});
// Legacy rulers from earlier releases; every command they had remains available.
R('death', {
  name: 'Ruler of Death', title: 'Sovereign of Last Breath', epithet: 'Authority of the Final Hour', color: '#8d99ae', art: 'cards/card_011_phantom_knight.jpg', tier: 8300, legacy: true,
  stats: [68, 70, 84, 64, 88], personality: 'Grim and exacting.', lore: 'The legacy Ruler of Death governs final breaths and the passage beyond.',
  skills: [['deathgrip', 'Death Grip', 'A grip that withers.', 1.9, 22, 12, 'weaken:2:.15'], ['reapertouch', "Reaper's Touch", 'A touch that drains vitality.', 2.2, 26, 14, 'drain:.12'], ['gravecall', 'Grave Call', 'Call the grave to the foe.', 2.5, 30, 16, 'vuln:2:.15'], ['lastbreath', 'Last Breath', 'Steal the foe\'s breath.', 2.8, 36, 22, 'exec:.5']],
  ultimate: ['reapersfinalhour', "Reaper's Final Hour", 'The final hour tolls.', 4.0, 70, 125, 'exec:.6;drain:.15'],
  awakening: ['Deathless Sovereign Form', 'Death answers the call.', 'atk:4:.3;def:3:.2'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Grave Hunger', 'Drain 5% of damage dealt as health.', { life: .05 }, 10], ['Final Authority', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['First Breath', 'Win a battle.'], ['Grave Rites', 'Use your death authority.'], ['Final Toll', 'Deal fatal damage.']]
});
R('dream', {
  name: 'Ruler of Dreams', title: 'Sovereign of the Sleeping', epithet: 'Authority of Waking and Sleep', color: '#c8b6ff', art: 'cards/card_076_dreamwalker.jpg', tier: 8100, legacy: true,
  stats: [48, 72, 94, 70, 92], personality: 'Soft-voiced, distant and unsettling.', lore: 'The legacy Ruler of Dreams pulls enemies into slumber and nightmare.',
  skills: [['dreamveil', 'Dream Veil', 'A veil of dreams hides you.', 0, 22, 22, 'evade:2;def:2:.15'], ['nightmare', 'Nightmare', 'Show the foe their worst dream.', 2.3, 28, 16, 'weaken:3:.2'], ['lullaby', 'Lullaby', 'A lullaby that puts the foe to sleep.', 1.3, 32, 26, 'stun:1']],
  ultimate: ['eternalnightmare', 'Eternal Nightmare', 'A nightmare with no waking.', 4.0, 70, 125, 'stun:1;weaken:4:.3;vuln:2:.2'],
  awakening: ['Dreamlord Sovereign Form', 'Reality blurs.', 'atk:4:.25;evade:2;def:3:.2'],
  passives: [['Authority Field', 'Take 8% less damage.', { def: .08 }, 1], ['Lucid Mind', '+10 mana each turn.', { mpRegen: 10 }, 10], ['Dream Weave', '+8% damage.', { dmg: .08 }, 22]],
  missions: [['First Dream', 'Win a battle.'], ['Sleepwalker', 'Use dream authority.'], ['Waking Nightmare', 'Deal haunting damage.']]
});

// ───────────────────────────── MESSENGERS ─────────────────────────────
// Five paths; every path carries three named Messengers of ascending grade (Herald < Archon < Paramount).
export const MESSENGER_GRADES = { herald: { label: 'Herald', bonus: 0 }, archon: { label: 'Archon', bonus: 5000 }, paramount: { label: 'Paramount', bonus: 11000 } };
const MP = (path, o) => messPaths.push(mk('messenger', path, { path, tier: 9000, ...o }));
MP('divine', {
  name: 'Divine Messenger', title: 'Voice of the Higher Law', epithet: 'Authority of the Sacred', color: '#ffe8a3', art: 'cards/card_038_seraph_captain.jpg', domainKind: 'sanctum',
  personality: 'Righteous, absolute and merciful only to the repentant.',
  lore: 'Divine Messengers carry sacred authority: judgement, celestial fire and sanctified protection. They do not negotiate with sin.',
  stats: [80, 76, 92, 88, 94],
  identities: [['aurelion', 'Aurelion', 'Voice of the Verdict', 'herald'], ['seraphine', 'Seraphine', 'Archon of Radiant Law', 'archon'], ['elyon', 'Elyon', 'Paramount of the Throne Above', 'paramount']],
  skills: [['divineflare', 'Divine Flare', 'Sacred flame that scorches the unrighteous.', 2.7, 30, 12, 'burn:3:.08'], ['heavensedict', "Heaven's Edict", 'A decree that silences and exposes.', 3.25, 42, 18, 'silence:2;vuln:2:.2'], ['celestialjudgment', 'Celestial Judgment', 'Judgement that crushes the wounded.', 3.8, 54, 24, 'exec:.5'], ['seraphicshield', 'Seraphic Shield', 'A shield of wings.', 0, 40, 22, 'shield:.35;def:3:.25'], ['divinecataclysm', 'Divine Cataclysm', 'Sacred ruin that stuns and burns.', 4.5, 66, 30, 'burn:3:.1;stun:1']],
  ultimate: ['verdictofheavens', 'Verdict of the Heavens', 'The heavens deliver their verdict.', 5.2, 90, 150, 'burn:4:.1;vuln:3:.25;pierce:.3'],
  awakening: ['Ascension: Seraphic Form', 'The Messenger sheds the mortal frame.', 'atk:4:.35;def:4:.25;regen:4:.03'],
  passives: [['Sanctified Skin', 'Take 10% less damage.', { def: .10 }, 1], ['Holy Resolve', '+8% damage.', { dmg: .08 }, 10], ['Mercy of the Higher', 'Recover 2% max HP each turn.', { regen: .02 }, 20]],
  missions: [['Mandate of Heaven', 'Win by divine mandate.'], ['Voice of Law', 'Invoke your divine arts.'], ['Judgement Day', 'Deal divine damage.']]
});
MP('primordial', {
  name: 'Primordial Messenger', title: 'Heir of the Oldest Powers', epithet: 'Authority of the First', color: '#d9a05b', art: 'cards/card_112_first_architect.jpg', domainKind: 'origin',
  personality: 'Ancient, patient and unconcerned with modern thrones.',
  lore: 'Primordial Messengers carry powers older than kingdoms: raw creation, deep memory and the first dawn.',
  stats: [90, 70, 86, 94, 84],
  identities: [['khaldur', 'Khaldur', 'Heir of First Embers', 'herald'], ['naumeth', 'Naumeth', 'Archon of the Old Roots', 'archon'], ['orrinvael', 'Orrin Vael', 'Paramount of Genesis', 'paramount']],
  skills: [['originpulse', 'Origin Pulse', 'A pulse of raw creation.', 2.7, 30, 12, 'weaken:2:.15'], ['ancientawakening', 'Ancient Awakening', 'Ancient power stirs.', 0, 40, 26, 'atk:4:.3;regen:3:.03'], ['primordialanvil', 'Primordial Anvil', 'Forge a primordial wall and strike with it.', 3.25, 42, 20, 'shield:.3'], ['firstdawn', 'First Dawn', 'The very first sunrise.', 3.8, 54, 24, 'burn:3:.08;heal:.1'], ['eternalgenesis', 'Eternal Genesis', 'Genesis without end.', 4.5, 66, 30, 'heal:.2;vuln:3:.2']],
  ultimate: ['worldbeforeworlds', 'The World Before Worlds', 'Return to the state before creation.', 5.2, 90, 150, 'pierce:.3;vuln:3:.25;heal:.15'],
  awakening: ['Ascension: Elder Form', 'The Messenger remembers the first form.', 'atk:4:.3;def:4:.3;regen:4:.04'],
  passives: [['Ancient Hide', 'Take 8% less damage.', { def: .08 }, 1], ['Primal Strength', '+10% damage.', { dmg: .10 }, 10], ['Deep Memory', '+10 mana each turn.', { mpRegen: 10 }, 20]],
  missions: [['Old Fire', 'Win by ancient right.'], ['Heritage', 'Invoke your primordial arts.'], ['Genesis', 'Deal primordial damage.']]
});
MP('abyssal', {
  name: 'Abyssal Messenger', title: 'Herald of the Forbidden Deep', epithet: 'Authority of the Void Below', color: '#5a189a', art: 'cards/card_064_abyssal_leviathan.jpg', domainKind: 'abyss',
  personality: 'Hungry, forbidden and unrepentant.',
  lore: 'Abyssal Messengers wield destructive, forbidden power from beneath the world. They do not conquer; they consume.',
  stats: [88, 78, 84, 80, 80],
  identities: [['morvane', 'Morvane', 'Whisper from the Deep', 'herald'], ['xalzareth', "Xal'Zareth", 'Archon of the Black Star', 'archon'], ['nyxabaddon', 'Nyx Abaddon', 'Paramount of the Abyss', 'paramount']],
  skills: [['abyssgrasp', 'Abyss Grasp', 'Hands from the abyss drag the foe down.', 2.7, 30, 12, 'stun:1'], ['voidrend', 'Void Rend', 'Tear a wound through the void.', 3.25, 42, 18, 'pierce:.35'], ['blackstarfall', 'Black Starfall', 'A black star falls.', 3.8, 54, 24, 'vuln:3:.2'], ['abysswalk', 'Abyss Walk', 'Step through the abyss.', 0, 36, 22, 'evade:2;mp:20'], ['abyssalannihilation', 'Abyssal Annihilation', 'Destruction from below.', 4.5, 66, 30, 'bleed:3:.09;weaken:2:.2']],
  ultimate: ['abyssalsovereignty', 'Abyssal Sovereignty', 'The Abyss claims everything.', 5.3, 92, 150, 'silence:2;vuln:3:.3;drain:.2'],
  awakening: ['Ascension: Voidborn Form', 'The Messenger becomes the Abyss.', 'atk:4:.4;def:3:.2;drain:.1'],
  passives: [['Void Skin', 'Take 8% less damage.', { def: .08 }, 1], ['Hunger', 'Drain 8% of damage dealt as health.', { life: .08 }, 10], ['Forbidden Power', '+10% damage.', { dmg: .10 }, 20]],
  missions: [['First Descent', 'Win from the dark.'], ['Whispers Below', 'Invoke your abyssal arts.'], ['Bottomless', 'Deal abyssal damage.']]
});
MP('celestial', {
  name: 'Celestial Messenger', title: 'Wayfinder of the Heavens', epithet: 'Authority of Space and Light', color: '#4cc9f0', art: 'cards/card_060_celestial_dawn.jpg', domainKind: 'firmament',
  personality: 'Detached, brilliant and curious. The universe is wide, and so are they.',
  lore: 'Celestial Messengers manipulate space, light and dimension. Distance, to them, is a suggestion.',
  stats: [70, 90, 96, 76, 92],
  identities: [['iliora', 'Iliora', 'Wayfinder of Stars', 'herald'], ['astraeon', 'Astraeon', 'Archon of Folded Space', 'archon'], ['cosmara', 'Cosmara', 'Paramount of Infinite Heaven', 'paramount']],
  skills: [['starlance', 'Star Lance', 'A lance of starlight.', 2.7, 30, 12, 'pierce:.2'], ['astralshift', 'Astral Shift', 'Step through space.', 0, 36, 22, 'evade:2;mp:25;def:2:.2'], ['dimensionfold', 'Dimension Fold', 'Fold dimensions around the foe.', 3.25, 42, 20, 'stun:1'], ['nebularift', 'Nebular Rift', 'A rift in nebula and light.', 3.8, 54, 24, 'weaken:3:.25;vuln:2:.15'], ['cosmicconvergence', 'Cosmic Convergence', 'Everything converges on a single point.', 4.5, 66, 30, 'pierce:.3']],
  ultimate: ['skyfallofaeons', 'Skyfall of Aeons', 'The heavens fall upon the foe.', 5.2, 90, 150, 'pierce:.3;stun:1;vuln:3:.25'],
  awakening: ['Ascension: Starborn Form', 'Light and space become the Messenger.', 'atk:4:.35;def:3:.2;evade:2'],
  passives: [['Starlight Veil', 'Take 8% less damage.', { def: .08 }, 1], ['Cosmic Sight', '+8% critical chance.', { crit: .08 }, 10], ['Far Horizons', '+10 mana each turn.', { mpRegen: 10 }, 20]],
  missions: [['First Star', 'Win among the stars.'], ['Chart the Void', 'Invoke your celestial arts.'], ['Cosmic Total', 'Deal celestial damage.']]
});
MP('eternal', {
  name: 'Eternal Messenger', title: 'Keeper of Endless Hours', epithet: 'Authority of Time and Existence', color: '#c77dff', art: 'cards/card_113_eternal_monarch.jpg', domainKind: 'chronos',
  personality: 'Weary, unhurried and unmoved. They have seen your ending already.',
  lore: 'Eternal Messengers bend time, immortality and existence itself. Their strongest powers defy the idea of an ending.',
  stats: [74, 80, 98, 90, 96],
  identities: [['tempusvael', 'Tempus Vael', 'Keeper of Hours', 'herald'], ['aeonis', 'Aeonis', 'Archon of Endless Return', 'archon'], ['chronarchouros', 'Chronarch Ouros', 'Paramount of Eternity', 'paramount']],
  skills: [['chronobreak', 'Chrono Break', 'Break the foe\'s tempo.', 2.7, 30, 12, 'stun:1'], ['timelessguard', 'Timeless Guard', 'A guard outside time.', 0, 40, 22, 'def:3:.35;heal:.15'], ['agecollapse', 'Age Collapse', 'Collapse the foe\'s years in a moment.', 3.25, 42, 20, 'weaken:3:.25;poison:3:.07'], ['eternityveil', 'Eternity Veil', 'A veil that shields and cleanses.', 0, 36, 24, 'shield:.3;evade:1;cleanse'], ['eternalparadox', 'Eternal Paradox', 'A paradox that cannot be resolved.', 4.5, 66, 30, 'vuln:3:.3;stun:1']],
  ultimate: ['endlesscycle', 'Endless Cycle', 'The end becomes the beginning, again.', 5.3, 92, 150, 'stun:1;heal:.2;vuln:3:.3'],
  awakening: ['Ascension: Ageless Form', 'The Messenger steps outside the flow of time.', 'atk:4:.3;def:4:.3;evade:2'],
  passives: [['Ageless Body', 'Take 8% less damage.', { def: .08 }, 1], ['Time-Worn Wisdom', '+10 mana each turn.', { mpRegen: 10 }, 10], ['Endless Vigour', 'Recover 2.5% max HP each turn.', { regen: .025 }, 20]],
  missions: [['First Hour', 'Win across time.'], ['Turning Hours', 'Invoke your eternal arts.'], ['Beyond Ending', 'Deal eternal damage.']]
});

// ───────────────────────────── HONOURED ONE ─────────────────────────────
// The ability direction is chosen by the Creator (.honouredmode). Both packs share this schema so they swap without touching RPG code.
export const HONOURED_PACKS = {
  limitless: mk('honoured', 'limitless', {
    name: 'Honoured One — Six Eyes & Limitless', title: 'The Honoured One of Limitless', epithet: 'Strongest of the Age', color: '#74c0fc', art: 'cards/card_002_the_architect.jpg', tier: 12000,
    stats: [78, 88, 100, 76, 100], personality: 'Easygoing, overwhelmingly confident and rarely troubled.',
    lore: 'A Six Eyes and Limitless inspired Honoured One: perception that reads everything and a barrier that nothing crosses.',
    skills: [['sixeyes', 'Six Eyes Perception', 'See everything: sharper strikes and effortless evasion.', 0, 24, 22, 'atk:3:.2;evade:2'], ['infinitybarrier', 'Infinite Barrier', 'Space itself stops incoming attacks.', 0, 34, 24, 'shield:.4;def:3:.3'], ['convergence', 'Limitless: Convergence', 'Pull the foe in and crush them together.', 2.4, 30, 14, 'weaken:2:.15'], ['divergence', 'Limitless: Divergence', 'Repel with enormous force.', 2.4, 30, 14, 'stun:1'], ['fusionpoint', 'Limitless: Fusion', 'Fuse opposing forces into one devastating release.', 3.6, 55, 26, 'pierce:.35']],
    ultimate: ['convergentvoid', 'Convergent Void', 'Two infinities collide.', 5.0, 85, 140, 'pierce:.4;vuln:3:.25'],
    awakening: ['Six Eyes Unsealed', 'The eyes open fully.', 'atk:4:.35;def:4:.25;mp:30'],
    domain: ['void', 'Boundless Void', 'An infinite void that overwhelms every sense.', 2.2, 90, 140, 'dom:void:3;stun:1'],
    passives: [['Six Eyes', '+10% critical chance.', { crit: .10 }, 1], ['Limitless Efficiency', '+10 mana each turn.', { mpRegen: 10 }, 10], ['Untouchable', 'Take 10% less damage.', { def: .10 }, 22]],
    missions: [['Opening Eyes', 'Win a first battle.'], ['Infinite Reach', 'Use your Limitless skills.'], ['Strongest', 'Deal supreme damage.']]
  }),
  original: mk('honoured', 'original', {
    name: 'Honoured One — Hallowed Crown', title: 'The Honoured One of the Hallowed Crown', epithet: 'Keeper of the Accord', color: '#ffd166', art: 'cards/card_033_aether_knight.jpg', tier: 12000,
    stats: [84, 80, 92, 90, 90], personality: 'Dignified, composed and fiercely protective of the Accord.',
    lore: 'An original Honoured One bound to a crown of oaths: every promise made becomes power.',
    skills: [['hallowedoath', 'Hallowed Oath', 'Swear an oath: sharper blows and a protective ward.', 0, 26, 22, 'atk:3:.2;shield:.2'], ['verdictchain', 'Verdict Chain', 'Chains of judgement hold the foe.', 2.0, 28, 16, 'stun:1'], ['crownbreak', 'Crown Break', 'A blow that breaks guard and crown alike.', 2.7, 34, 18, 'pierce:.3'], ['sanctifiedground', 'Sanctified Ground', 'Holy ground restores you.', 0, 30, 24, 'heal:.2;regen:3:.03'], ['accordstrike', 'Accord Strike', 'Strike in perfect agreement with your oaths.', 3.3, 48, 24, 'vuln:2:.2;pierce:.2']],
    ultimate: ['sovereignaccord', 'Sovereign Accord', 'All oaths are called in at once.', 4.8, 82, 135, 'pierce:.3;vuln:3:.25;atk:3:.25'],
    awakening: ['Crowned Awakening', 'The Hallowed Crown ignites.', 'atk:4:.3;def:4:.25;regen:4:.03'],
    domain: ['accord', 'Hallowed Accord', 'A territory where every oath binds.', 2.0, 85, 140, 'dom:accord:3'],
    passives: [['Oathbound', 'Take 8% less damage.', { def: .08 }, 1], ['Crowned Might', '+10% damage.', { dmg: .10 }, 10], ['Accord\'s Grace', 'Recover 2% max HP each turn.', { regen: .02 }, 22]],
    missions: [['First Oath', 'Win your first accord.'], ['Oathkeeper', 'Use your oath skills.'], ['Crowned', 'Deal crowned damage.']]
  })
};
honoured.push(HONOURED_PACKS.limitless, HONOURED_PACKS.original);

export const ENTITIES = { monarch: mons, harbinger: hars, ruler: rulers, messenger: messPaths, honoured };
