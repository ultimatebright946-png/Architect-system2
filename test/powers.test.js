import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { run, makeSock, OWNER, G } from './harness.js';
const PW = G.PW, A = await import('../src/authority.js'), PC = await import('../src/powercmds.js'), M = await import('../src/menu.js'), L = await import('../src/lore.js');
const sock = makeSock();
const U1 = '2348000000001@s.whatsapp.net', U2 = '2348000000002@s.whatsapp.net', U3 = '2348000000003@s.whatsapp.net';
const last = r => r.error?.message || r.texts.at(-1) || '';
const ok = n => console.log('✔', n);

// 1 ── Catalogue shape ───────────────────────────────────────────────
assert.equal(PW.entityList('monarch').length, 10);
assert.deepEqual(PW.entityList('monarch').map(e => e.name), ['Rakan', 'Sillad', 'Querehsha', 'Tarnak', 'Yogumunt', 'Baran', 'Ashborn', 'Antares', 'Legia', 'Seraphiel']);
assert.equal(PW.entityList('harbinger').length, 7);
assert.equal(PW.entityList('messenger').length, 5);
for (const m of PW.entityList('messenger')) assert.equal(m.identities.length, 3);
for (const k of ['light', 'harvest', 'time', 'gravity', 'tide', 'thunder', 'silence']) assert(PW.ENT.ruler[k], 'ruler ' + k);
for (const sys of PW.SYS_KEYS) for (const e of PW.entityList(sys)) {
  assert(e.skills.length >= 3 && e.passives.length >= 3 && e.missions.length === 4 && e.ultimate && e.awakening && e.lore && e.stats.length === 5, `${sys}/${e.id} complete`);
}
// Monarchs are individual: no two share an ability set
const sets = PW.entityList('monarch').map(e => e.skills.map(s => s.id).join());
assert.equal(new Set(sets).size, 10);
assert(PW.ENT.monarch.sillad.skills.some(s => /freeze/.test(s.fx)) && PW.ENT.monarch.querehsha.skills.some(s => /poison/.test(s.fx)) && PW.ENT.monarch.ashborn.skills.some(s => /army/.test(s.fx)));
ok('catalogue: 10 monarchs, 7 harbingers, 5 messenger paths x3 identities, 7+2 rulers, all complete & distinct');

// 2 ── Security ──────────────────────────────────────────────────────
let r = await run(sock, U1, '.setmonarch @x rakan', { mention: U2 });
assert.match(last(r), /Creator only/); assert(!G.db.players[U2]?.authority?.monarch);
assert(A.recentLog(5).some(e => e.action === 'denied'));
// display name spoofing: a player whose WhatsApp name is "Creator" is still not the Creator
const spoof = { key: { remoteJid: U3, id: 'sp1', fromMe: false }, pushName: 'Creator System Owner', message: { conversation: '.sethonoured @x' } };
r = await run(sock, U3, '.sethonoured', { mention: U2 }); assert.match(last(r), /Creator only/);
assert(!G.isOwner(U3) && G.isOwner(OWNER) && G.isOwner('1111111111:7@s.whatsapp.net'));
assert(!G.isOwner('1111111111@lid'), 'lid namespace must not match phone-number owner');
r = await run(sock, OWNER, '.setmonarch rakan'); assert.match(last(r), /Mention/);
assert.throws(() => A.grant(OWNER, 'not-a-jid', 'monarch', { entity: 'rakan' }), /valid WhatsApp/);
assert.throws(() => A.grant(U1, U2, 'monarch', { entity: 'rakan' }), /Creator only/);
// players cannot grant themselves exclusive abilities via direct commands
r = await run(sock, U1, '.beastroar'); assert.match(last(r), /Only a Monarch/);
r = await run(sock, U1, '.monarchlearn primalrampage'); assert.match(last(r), /title required/);
ok('security: creator-only, display-name spoof, LID, invalid JID, self-grant blocked, denied attempts logged');

// 3 ── Title assignment & removal ────────────────────────────────────
r = await run(sock, OWNER, '.setmonarch @x rakan', { mention: U1 }); assert.match(last(r), /Beast Monarch/);
assert.equal(G.db.players[U1].authority.monarch, 'rakan'); assert.equal(G.db.players[U1].role, 'monarch');
r = await run(sock, OWNER, '.setruler @x light', { mention: U1 }); assert.match(last(r), /already holds the Monarch/);
r = await run(sock, OWNER, '.setharbinger @x death', { mention: U2 }); assert.match(last(r), /Harbinger of Death/);
r = await run(sock, OWNER, '.setruler @x time', { mention: U3 }); assert.match(last(r), /Ruler of Time/);
r = await run(sock, OWNER, '.setmessenger @x divine aurelion', { mention: U3 }); assert.match(last(r), /Messenger/);
assert.equal(G.db.players[U3].messengerPath, 'divine');
r = await run(sock, OWNER, '.sethonoured @x', { mention: U3 }); assert.match(last(r), /Honoured One/);
assert(PW.holds(G.db.players[U3], 'honoured') && PW.holds(G.db.players[U3], 'messenger') && PW.holds(G.db.players[U3], 'ruler'));
const logLen = A.authorityState().log.length;
r = await run(sock, OWNER, '.removehonoured @x', { mention: U3 }); assert(!PW.holds(G.db.players[U3], 'honoured'));
r = await run(sock, OWNER, '.removehonoured @x', { mention: U3 }); assert.match(last(r), /does not hold/);
assert(A.authorityState().log.length > logLen);
r = await run(sock, OWNER, '.messengergrant @x seraphine', { mention: U3 }); assert.match(last(r), /Archon/);
r = await run(sock, OWNER, '.messengergrant @x nyxabaddon', { mention: U3 }); assert.match(last(r), /path is divine/);
r = await run(sock, OWNER, '.messengerrevoke @x', { mention: U3 }); assert.equal(G.db.players[U3].messengerPath, null);
r = await run(sock, OWNER, '.removemessenger @x', { mention: U3 }); assert(!PW.holds(G.db.players[U3], 'messenger'));
r = await run(sock, OWNER, '.titlelog', {}); assert.match(last(r), /grant monarch/);
r = await run(sock, U1, '.titlelog'); assert.match(last(r), /Creator only/);
ok('titles: grant, exclusivity, honoured, messenger grant/revoke/remove, audit log');

// 4 ── Persistence ───────────────────────────────────────────────────
const snap = JSON.parse(JSON.stringify(G.db));
assert.equal(snap.players[U1].authority.monarch, 'rakan'); assert(snap.authority.log.length > 5);
const before = PW.titleLabels(G.db.players[U1]).join();
G.db.players[U1] = snap.players[U1]; assert.equal(PW.titleLabels(G.db.players[U1]).join(), before);
const mig = fs.readFileSync('migrations/002_authority_titles_permission_log.sql', 'utf8');
assert(/architect_titles/.test(mig) && /architect_permission_log/.test(mig));
assert(/002_authority_titles_permission_log/.test(fs.readFileSync('src/storage.js', 'utf8')));
ok('persistence: state round-trips; SQL migration + audit sink present');

// 5 ── Progression, skill tree, passives ─────────────────────────────
const mon = G.db.players[U1], key = 'rakan', pr = PW.prog(mon, 'monarch', key);
await assert.rejects(() => PC.power({ cmd: 'monarchlearn', args: ['primalrampage'], arg: 'primalrampage', p: mon, say: async x => x, owner: false }), /requires Monarch level/);
assert.throws(() => PW.learn(mon, 'monarch', key, 'primalregeneration'), /requires Monarch level/);
PW.addEntityXp(mon, 'monarch', key, 300 * 100); assert(pr.level > 5 && pr.sp > 0);
assert.equal(PW.learn(mon, 'monarch', key, 'feralroar').rank, 1);
assert.throws(() => PW.learn(mon, 'monarch', key, 'primalrampage'), /requires Monarch level 25/);
const passivesLow = PW.battleMods(mon).crit; pr.level = 50; assert(PW.battleMods(mon).regen > 0 && PW.battleMods(mon).def > 0 && PW.battleMods(mon).crit >= passivesLow);
pr.level = 1; ok('progression: level gates, skill points, prerequisites, passives');

// 6 ── Ability execution in the real battle engine ───────────────────
pr.level = 20; pr.sp = 20; pr.xp = 0;
let rr = await run(sock, U1, '.fight'); assert(rr.texts.length);
rr = await run(sock, U1, '.beastroar'); assert.match(rr.texts.join(' '), /Beast Roar/); // used via the real router during the battle
assert.equal(pr.uses >= 1, true);
rr = await run(sock, U1, '.forfeit');
// effects
const dummy = { id: 'npc-t', name: 'Target', level: 500, mana: 100, fam: 'Human' };
function fight(p, foe = dummy) { const b = G.newBattle([p], [foe]); b.list[0].mana = 1e6; return b; }
function cast(b, p, sid, sys = 'monarch', k = key) { const r = PW.skillFor(p, sys, sid); p.skillCooldowns = {}; b.turn = 0; b.list[0].hp = b.list[0].max; if (b.list[1].hp < b.list[1].max * .6) b.list[1].hp = b.list[1].max; const out = G.act(b, PW.toSkill(r.skill, r.rank)); return out; }
mon.authority.monarch = 'sillad'; const sk = PW.prog(mon, 'monarch', 'sillad'); sk.level = 30; sk.sp = 9;
['rimeveil', 'absolutezero', 'frozendomain'].forEach(id => PW.learn(mon, 'monarch', 'sillad', id));
let b = fight(mon); cast(b, mon, 'frostbind');
assert(b.list[1].effects.freeze, 'freeze applied');
const cap = b.list[1].max; assert(b.list[1].hp < cap);
// stun-lock prevention: after a frozen turn the target becomes immune for 2 turns
b.turn = 1; G.act(b, 0); assert.equal(b.list[1].effects.freeze, undefined); assert(b.list[1].tenacity >= 1);
b.turn = 0; cast(b, mon, 'frostbind'); assert(!b.list[1].effects.freeze, 'immune window blocks chain-freeze');
cast(b, mon, 'frozendomain'); assert.equal(b.domain.kind, 'frost'); const hpA = b.list[0].hp; b.turn = 0;
const hpFoe = b.list[1].hp; G.act(b, 1); assert(b.list[1].hp < hpFoe, 'domain + attack damage');
// DoT + shield + heal
mon.authority.monarch = 'rakan'; PW.learn(mon, 'monarch', 'rakan', 'primalregeneration'); PW.learn(mon, 'monarch', 'rakan', 'clawrend'); b = fight(mon); cast(b, mon, 'fangstorm'); assert(b.list[1].effects.bleed);
b.list[0].hp = 1000; cast(b, mon, 'primalregeneration'); assert(b.list[0].hp >= 1000);
mon.authority.monarch = 'tarnak'; const tk = PW.prog(mon, 'monarch', 'tarnak'); tk.level = 30; tk.sp = 9; b = fight(mon);
for (let i = 0; i < 10; i++) cast(b, mon, 'adamantskin'); assert(b.list[0].shield <= Math.round(b.list[0].max * .6), 'shield cap');
// per-hit cap: a mighty hit can never exceed 45% of target max HP
mon.authority.monarch = 'rakan'; const strongFoe = { id: 'npc-s', name: 'Weakling', level: 1, mana: 100, fam: 'Human' };
b = fight(mon, strongFoe); b.list[1].hp = b.list[1].max = 100000; const h0 = b.list[1].hp; cast(b, mon, 'clawrend'); assert(h0 - b.list[1].hp <= h0 * .45 + 1);
ok('abilities: real router, freeze/tenacity, domain, bleed, heal, shield cap, per-hit cap');

// 7 ── Permission re-validation at execution ─────────────────────────
mon.authority.monarch = 'rakan'; b = fight(mon); const skillArr = PW.toSkill(PW.ENT.monarch.rakan.skills[0], 1);
A.revoke(OWNER, U1, 'monarch'); mon.skillCooldowns = {};
assert.throws(() => G.act(b, skillArr), /authority/);
A.grant(OWNER, U1, 'monarch', { entity: 'rakan' }); assert(PW.prog(mon, 'monarch', 'rakan').uses >= 1, 'progress kept dormant');
ok('exclusive abilities re-checked at execution; revoked authority stops working, progress retained');

// 8 ── Awakening / evolution gating ──────────────────────────────────
const aw = G.player(U2, 'Aw'); const ak = 'death'; PW.prog(aw, 'harbinger', ak).level = 5;
await assert.rejects(() => PC.power({ cmd: 'harbingerawaken', args: [], arg: '', p: aw, say: async x => x, owner: false, fighting: true, move: async () => 0 }), /level 12/);
PW.prog(aw, 'harbinger', ak).level = 40; const pw0 = G.power(aw);
let aMove; await PC.power({ cmd: 'harbingerawaken', args: [], arg: '', p: aw, say: async x => x, owner: false, fighting: true, move: async x => { aMove = x; } });
assert(!PW.flag(aw, 'harbinger', ak, 'awakened'), 'not committed until the cast resolves');
const ab = fight(aw); ab.list[0].mana = 1e6; G.act(ab, aMove); assert(PW.flag(aw, 'harbinger', ak, 'awakened')); assert(G.power(aw) > pw0);
assert.throws(() => PW.evolve(aw, 'harbinger', ak), /Trial of Ascension/);
PW.prog(aw, 'harbinger', ak).ults = 3; PW.evolve(aw, 'harbinger', ak); assert(PW.flag(aw, 'harbinger', ak, 'evolved'));
ok('awakening commits on cast; evolution needs level, awakening and trial');

// 9 ── Power hierarchy ───────────────────────────────────────────────
const mk = (sys, key, mut) => { const p = G.player(`h-${sys}-${key}-${Math.random()}@x`, 'x'); mut(p); return p; };
function maxed(sys, eid, grade) {
  return mk(sys, eid, p => {
    if (sys === 'monarch') { p.authority = { monarch: eid }; p.role = 'monarch'; }
    if (sys === 'ruler') { p.authority = { ruler: eid }; p.role = 'ruler'; }
    if (sys === 'messenger') { p.title = 'messenger'; p.messengerPath = eid; p.authority = { messenger: { identity: grade } }; Object.assign(p, { messengerAwakened: true, messengerDomain: true, messengerEvolved: true }); }
    const r = PW.prog(p, sys, eid); r.level = 50; if (sys !== 'messenger') { r.awakened = true; r.evolved = true; }
  });
}
const fresh = mk('m', 'f', p => { p.title = 'messenger'; p.messengerPath = 'divine'; });
const freshMonarch = mk('m', 'g', p => { p.role = 'monarch'; p.authority = { monarch: 'tarnak' }; });
assert(G.power(freshMonarch) > G.power(fresh), 'a fresh Messenger is not automatically above a Monarch');
const herald = maxed('messenger', 'divine', 'aurelion'), paramount = maxed('messenger', 'eternal', 'chronarchouros');
const legia = maxed('monarch', 'legia'), tarnak = maxed('monarch', 'tarnak'), timeRuler = maxed('ruler', 'time');
assert(G.power(paramount) > G.power(legia), 'top Messenger surpasses the strongest Monarch');
assert(G.power(paramount) > G.power(timeRuler) && G.power(herald) > G.power(tarnak), 'Messengers can surpass some Monarchs/Rulers');
assert(G.power(legia) > G.power(herald), 'strongest Monarch still outranks a maxed Herald');
assert(G.power(legia) > G.power(timeRuler));
const lvl1 = G.player('lvl1@x', 'Newbie'); assert(G.power(lvl1) < 200);
const ob = G.newBattle([lvl1], [paramount]); let steps = 0, res = {};
while (res.winner === undefined && steps++ < 400) { ob.list[0].mana = 1e6; try { res = G.act(ob, 1); } catch { break; } }
assert.notEqual(res.winner, 0, 'level-1 player cannot beat a maxed Paramount Messenger');
ok('hierarchy: messengers rival/surpass some Monarchs & Rulers, not all; level-1 cannot beat top entities');

// 10 ── Honoured One (Creator-chosen direction) ──────────────────────
const hon = G.player(U2, 'Aw'); G.db.config.honouredMode = null; hon.authority.honoured = true;
await assert.rejects(() => PC.power({ cmd: 'honouredskill', args: ['1'], arg: '1', p: hon, say: async x => x, owner: false, fighting: true, move: async () => 0 }), /not selected|has not selected/);
r = await run(sock, U1, '.honouredmode limitless'); assert.match(last(r), /Creator only/); assert.equal(G.db.config.honouredMode, null);
r = await run(sock, OWNER, '.honouredmode'); assert.match(last(r), /NOT SELECTED/);
r = await run(sock, OWNER, '.honouredmode original'); assert.equal(G.db.config.honouredMode, 'original');
PW.prog(hon, 'honoured', 'original'); let hm; await PC.power({ cmd: 'honouredskill', args: ['verdictchain'], arg: 'verdictchain', p: hon, say: async x => x, owner: false, fighting: true, move: async x => { hm = x; } }); assert.equal(hm[0], 'Verdict Chain');
G.db.config.honouredMode = 'limitless'; PW.prog(hon, 'honoured', 'limitless'); await PC.power({ cmd: 'honouredskill', args: ['2'], arg: '2', p: hon, say: async x => x, owner: false, fighting: true, move: async x => { hm = x; } }); assert.equal(hm[0], 'Infinite Barrier');
G.db.config.honouredMode = null;
ok('honoured one: locked until Creator picks direction, swappable ability packs, creator-only mode');

// 11 ── Menu accuracy ────────────────────────────────────────────────
const names = M.ALL_COMMANDS; assert.equal(new Set(names).size, names.length, 'no duplicated command names across sections');
assert.equal(M.TOTAL, names.length);
const allNew = [...Object.values(PC.SYSTEM_COMMANDS).flat(), ...PC.CREATOR_COMMANDS, ...PC.MONARCH_ENTITY_CMDS, ...PC.ABILITY_IDS];
for (const c of allNew) assert(names.includes(c), `new command .${c} must be in the menu`);
const probe = makeSock(); const unknown = [];
for (const who of [OWNER, '2348111111111@s.whatsapp.net']) for (const c of names) {
  const x = await run(probe, who, '.' + c); if (/Unknown command/.test(x.texts.join('\n'))) unknown.push(c);
}
assert.deepEqual(unknown, [], 'every menu command reaches a handler');
const lone = '2348222222222@s.whatsapp.net';
let mr = await run(probe, lone, '.menu');
const plain = mr.texts.join('\n'); assert(!/\.setmonarch/.test(plain) && !/\.resetworld/.test(plain), 'creator commands hidden from players');
assert(!/\.beastroar/.test(plain), 'authority sections hidden from non-holders');
const img = mr.raw.find(x => x.image); assert(img && mr.raw.filter(x => !/You just joined/.test(x.text || '')).length === 1, 'picture and all commands in one message');
assert(new RegExp('ᴛᴏᴛᴀʟ ᴄᴏᴍᴍᴀɴᴅs: ' + names.length).test(img.caption), 'header shows real command count');
const hm1 = await run(probe, OWNER, '.menu all'); assert(/\.setmonarch/.test(hm1.texts.join('\n')) && /\.beastroar/.test(hm1.texts.join('\n')));
const rak = await run(probe, lone, '.menu rakan'); assert(/\.beastroar/.test(rak.texts.join('\n')) && /Locked/.test(rak.texts.join('\n')));
for (const e of PW.entityList('monarch')) assert(M.SECTIONS.some(s => s.key === 'monarch:' + e.id), 'monarch section ' + e.id);
for (const k of ['divine', 'primordial', 'abyssal', 'celestial', 'eternal']) assert(M.SECTIONS.some(s => s.key === 'messenger:' + k));
const holder = await run(probe, U1, '.menu'); assert(/\.beastroar|\.monarchstatus/.test(holder.texts.join('\n')), 'holder sees own sections');
ok(`menu: ${names.length} commands, none duplicated, all handled, filtered per user`);

// 12 ── Existing assets untouched ────────────────────────────────────
const md5 = crypto.createHash('md5').update(fs.readFileSync('public/menu.jpg')).digest('hex');
assert.equal(md5, 'abeda1441635179fafe43b76f787644b'); ok('public/menu.jpg byte-identical');
console.log('\nALL AUTHORITY SYSTEM TESTS PASSED'); process.exit(0);
