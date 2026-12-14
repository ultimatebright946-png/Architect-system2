// Progression, entitlement and ability logic for Monarchs, Harbingers, Rulers, Messengers and Honoured Ones.
// Deliberately free of game-state imports so it can be shared by game.js (combat), authority.js (permissions),
// commands, the website catalogue and the tests without creating import cycles.
import { SYSTEMS, ENTITIES, DOMAINS, MESSENGER_GRADES, HONOURED_PACKS } from './lore.js';

export { SYSTEMS, DOMAINS, MESSENGER_GRADES };
export const SYS_KEYS = ['monarch', 'harbinger', 'ruler', 'messenger', 'honoured'];
export const SOVEREIGN = ['monarch', 'ruler', 'harbinger']; // mutually exclusive, like the legacy single `role` slot
const RANK_MAX = 5, MAX_PASSIVE = { dmg: .45, def: .45, crit: .35, life: .2, regen: .05, mp: 60, mpRegen: 25 };

let configProvider = () => ({});
export const setConfigProvider = f => { configProvider = typeof f === 'function' ? f : () => ({}); };
export const honouredMode = () => { const m = configProvider()?.honouredMode; return HONOURED_PACKS[m] ? m : null; };

// ── Catalogue normalisation ────────────────────────────────────────────────
const num = v => Number(v);
function normSkill(sys, eid, t, i, total) {
  const [id, name, desc, mult, mana, cd, fx] = t;
  return { id, name, desc, mult: num(mult), mana: num(mana), cd: num(cd), fx: fx || '', sys, eid, tier: i,
    req: 1 + i * 3, cost: i < 2 ? 0 : 1 + (i >= 3) + (i >= 6), pre: i >= 2 ? null : null, ult: false, kind: 'skill' };
}
function normalise(e) {
  const sys = e.sys, id = e.id;
  const skills = e.skills.map((t, i) => normSkill(sys, id, t, i));
  skills.forEach((s, i) => { s.pre = i >= 2 ? skills[i - 2].id : null; });
  const u = e.ultimate;
  const ultimate = { id: u[0], name: u[1], desc: u[2], mult: u[3], mana: u[4], cd: u[5], fx: u[6] || '', sys, eid: id, req: 25, cost: 5, pre: skills[Math.min(3, skills.length - 1)].id, ult: true, kind: 'ultimate', tier: skills.length };
  const cfg = SYSTEMS[sys];
  const awakening = { id: `${sys}awaken`, name: e.awakening[0], desc: e.awakening[1], fx: e.awakening[2], mult: sys === 'messenger' ? 4.2 : 3.0, mana: sys === 'messenger' ? 65 : 60, cd: 240, sys, eid: id, kind: 'awaken' };
  let domain = null;
  if (sys === 'messenger') domain = { id: 'messengerdomain', name: `Messenger Domain: ${e.path}`, desc: `The ${e.name} territory.`, fx: `dom:${e.domainKind}:3`, mult: 5.5, mana: 90, cd: 150, kind: 'domain', sys, eid: id };
  if (e.domain) domain = { id: 'honoureddomain', name: e.domain[1], desc: e.domain[2], mult: e.domain[3], mana: e.domain[4], cd: e.domain[5], fx: e.domain[6], kind: 'domain', sys, eid: id };
  const passives = e.passives.map(([name, desc, mods, level], i) => ({ id: `${id}-p${i + 1}`, name, desc, mods, level }));
  const mm = e.missions;
  const missions = [
    { id: `${id}-m1`, name: mm[0][0], desc: `${mm[0][1]} (win 3 battles)`, metric: 'wins', goal: 3, xp: 400, btg: 2000, sp: 1 },
    { id: `${id}-m2`, name: mm[1][0], desc: `${mm[1][1]} (use abilities 25 times)`, metric: 'uses', goal: 25, xp: 800, btg: 5000, sp: 1 },
    { id: `${id}-m3`, name: mm[2][0], desc: `${mm[2][1]} (deal 25,000 damage)`, metric: 'damage', goal: 25000, xp: 1500, btg: 10000, sp: 2 },
    { id: `${id}-m4`, name: 'Trial of Ascension', desc: 'Unleash your ultimate 3 times. Required for Evolution.', metric: 'ults', goal: 3, xp: 2500, btg: 20000, sp: 2, trial: true }
  ];
  const out = { ...e, skills, ultimate, awakening, domain, passives, missions, cfg, label: cfg.label };
  if (sys === 'messenger') out.identities = e.identities.map(([iid, nm, ttl, grade]) => ({ id: iid, name: nm, title: ttl, grade, gradeLabel: MESSENGER_GRADES[grade].label, bonus: MESSENGER_GRADES[grade].bonus, path: e.path }));
  return out;
}
export const ENT = {};
for (const sys of SYS_KEYS) { ENT[sys] = {}; for (const e of ENTITIES[sys]) ENT[sys][e.id] = normalise(e); }
export const entityList = sys => Object.values(ENT[sys] || {});
export const getEntity = (sys, id) => ENT[sys]?.[id] || null;
export const MESSENGER_IDENTITIES = Object.fromEntries(entityList('messenger').flatMap(e => e.identities.map(i => [i.id, i])));

// Every direct command id that triggers an ability. Honoured abilities are invoked through .honouredskill (modular packs).
export const ABILITY_CMDS = {};
for (const sys of SYS_KEYS) if (sys !== 'honoured') for (const e of entityList(sys)) for (const s of [...e.skills, e.ultimate]) ABILITY_CMDS[s.id] = { sys, eid: e.id, skill: s };

// ── Player state ───────────────────────────────────────────────────────────
const LEGACY_FLAG = { awakened: 'messengerAwakened', domain: 'messengerDomain', evolved: 'messengerEvolved' };
export const needXp = level => 300 * level;
export function prog(p, sys, key, create = true) {
  if (!p.pw) { if (!create) return null; p.pw = {}; }
  p.pw[sys] ||= {};
  let r = p.pw[sys][key];
  if (!r && create) {
    const ent = getEntity(sys, key);
    r = p.pw[sys][key] = { level: 1, xp: 0, sp: 0, learned: {}, missions: {}, wins: 0, uses: 0, damage: 0, ults: 0, awakened: false, evolved: false, domain: false };
    if (ent) for (const s of ent.skills.slice(0, 2)) r.learned[s.id] = 1;
  }
  return r;
}
export function flag(p, sys, key, name, set) {
  const r = prog(p, sys, key);
  if (sys === 'messenger' && LEGACY_FLAG[name]) { if (set !== undefined) p[LEGACY_FLAG[name]] = !!set; return !!p[LEGACY_FLAG[name]] || !!r[name]; }
  if (set !== undefined) r[name] = !!set;
  return !!r[name];
}

// Who holds what. Canonical store is p.authority (written only by authority.js); legacy p.role/p.title are honoured.
export function entitlements(p) {
  if (!p) return [];
  const out = [], a = p.authority || {}, role = String(p.role || '').toLowerCase();
  const monarch = a.monarch || (role === 'monarch' ? 'generic' : null);
  if (monarch) out.push({ sys: 'monarch', key: ENT.monarch[monarch] ? monarch : 'generic', entity: ENT.monarch[monarch] || null });
  else {
    const ruler = a.ruler || (role === 'ruler' ? 'generic' : null);
    if (ruler) out.push({ sys: 'ruler', key: ENT.ruler[ruler] ? ruler : 'generic', entity: ENT.ruler[ruler] || null });
    else {
      const asp = a.harbinger || (role.startsWith('harbinger of ') ? role.slice(13) : null);
      if (asp) out.push({ sys: 'harbinger', key: ENT.harbinger[asp] ? asp : 'generic', entity: ENT.harbinger[asp] || null });
    }
  }
  if (a.messenger || p.title === 'messenger') {
    const path = ENT.messenger[p.messengerPath] ? p.messengerPath : null;
    out.push({ sys: 'messenger', key: path || 'generic', entity: path ? ENT.messenger[path] : null, identity: messengerIdentity(p) });
  }
  if (a.honoured || role === 'honored one') {
    const mode = honouredMode();
    out.push({ sys: 'honoured', key: mode || 'generic', entity: mode ? ENT.honoured[mode] : null });
  }
  return out;
}
export const entitlement = (p, sys) => entitlements(p).find(x => x.sys === sys) || null;
export const holds = (p, sys) => !!entitlement(p, sys);
export function messengerIdentity(p) {
  const id = p.authority?.messenger?.identity;
  const path = p.messengerPath;
  const chosen = id && MESSENGER_IDENTITIES[id];
  if (chosen && (!path || chosen.path === path)) return chosen;
  return path && ENT.messenger[path] ? ENT.messenger[path].identities[0] : null;
}

// ── Levels, skill points, learning ─────────────────────────────────────────
export function addEntityXp(p, sys, key, n) {
  if (!Number.isSafeInteger(n) || n < 0) throw Error('XP must be a non-negative integer');
  const r = prog(p, sys, key), cap = SYSTEMS[sys].cap;
  let up = 0;
  if (r.level >= cap) { r.xp = 0; return 0; }
  r.xp += n;
  while (r.level < cap && r.xp >= needXp(r.level)) { r.xp -= needXp(r.level); r.level++; r.sp++; up++; }
  if (r.level >= cap) r.xp = 0;
  return up;
}
export const rankOf = (r, id) => Math.max(0, Math.min(RANK_MAX, Number(r.learned?.[id]) || 0));
export function learn(p, sys, key, skillId) {
  const ent = getEntity(sys, key); if (!ent) throw Error('Your authority has no identity yet. Ask the Creator to assign one.');
  const s = [...ent.skills, ent.ultimate].find(x => x.id === skillId || x.name.toLowerCase() === String(skillId).toLowerCase());
  if (!s) throw Error(`Unknown ability. See .${sys}skills`);
  const r = prog(p, sys, key), cur = rankOf(r, s.id);
  if (r.level < s.req) throw Error(`${s.name} requires ${SYSTEMS[sys].label} level ${s.req} (you are level ${r.level}).`);
  if (s.pre && rankOf(r, s.pre) < 1) throw Error(`Learn ${ent.skills.find(x => x.id === s.pre)?.name} first.`);
  if (s.ult && cur >= 1) throw Error('Your ultimate is already learned.');
  if (cur >= RANK_MAX) throw Error(`${s.name} is already at maximum rank ${RANK_MAX}.`);
  const cost = s.ult ? s.cost : cur === 0 ? s.cost : (cur + 1);
  if (cost === 0 && cur === 0) { r.learned[s.id] = 1; return { skill: s, rank: 1, cost: 0 }; }
  if (r.sp < cost) throw Error(`${cost} skill point(s) needed; you have ${r.sp}.`);
  r.sp -= cost; r.learned[s.id] = cur + 1;
  return { skill: s, rank: cur + 1, cost };
}

// ── Power ──────────────────────────────────────────────────────────────────
export function entityPower(p, ent) {
  const cfg = SYSTEMS[ent.sys], key = ent.key, r = prog(p, ent.sys, key);
  const e = ent.entity;
  let t = (e?.tier ?? (ent.sys === 'messenger' ? 9000 : 0)) + (r.level - 1) * cfg.perLevel;
  if (ent.sys === 'messenger' && ent.identity) t += ent.identity.bonus;
  if (flag(p, ent.sys, key, 'awakened')) t += cfg.awakenBonus;
  if (ent.sys === 'messenger' || cfg.domainBonus) if (flag(p, ent.sys, key, 'domain')) t += cfg.domainBonus || 0;
  if (flag(p, ent.sys, key, 'evolved')) t += cfg.evolveBonus;
  t += Object.values(r.learned).reduce((s, v) => s + (Number(v) || 0), 0) * 40; // skill progression
  return Math.round(t);
}
export const authorityPower = p => entitlements(p).reduce((s, e) => s + entityPower(p, e), 0);

// Battle modifiers from passives, awakening and evolution.
export function battleMods(p) {
  const m = { dmg: 0, def: 0, crit: 0, life: 0, regen: 0, mp: 0, mpRegen: 0 };
  for (const ent of entitlements(p)) {
    const r = prog(p, ent.sys, ent.key);
    for (const ps of ent.entity?.passives || []) if (r.level >= ps.level) for (const [k, v] of Object.entries(ps.mods)) m[k] += v;
    if (flag(p, ent.sys, ent.key, 'awakened')) { m.dmg += .08; m.def += .03; }
    if (flag(p, ent.sys, ent.key, 'evolved')) { m.dmg += .08; m.def += .04; m.mp += 20; }
  }
  for (const k of Object.keys(m)) m[k] = Math.min(MAX_PASSIVE[k], m[k]);
  return m;
}

// ── Abilities handed to the battle engine ──────────────────────────────────
const rankBonus = rank => 1 + .08 * (Math.max(1, rank) - 1);
export function toSkill(s, rank, extra = {}) {
  return [s.name, 1, +(s.mult * rankBonus(rank)).toFixed(3), s.mana, 'power', s.cd, { pw: true, sys: s.sys, eid: s.eid, sid: s.id, kind: s.kind, ult: !!s.ult, fx: s.fx, rank, ...extra }];
}
export function abilities(p) {
  const out = [];
  for (const ent of entitlements(p)) {
    if (!ent.entity) continue;
    const r = prog(p, ent.sys, ent.key);
    for (const s of [...ent.entity.skills, ent.entity.ultimate]) { const rk = rankOf(r, s.id); if (rk >= 1) out.push(toSkill(s, rk)); }
  }
  return out;
}
export function skillFor(p, sys, id, { owner = false } = {}) {
  const ent = entitlement(p, sys);
  if (!ent && !owner) throw Error(`You do not hold the ${SYSTEMS[sys].label} title.`);
  const e = ent?.entity || (owner ? (sys === 'honoured' ? ENT.honoured[honouredMode()] : p.messengerPath && sys === 'messenger' ? ENT.messenger[p.messengerPath] : null) : null);
  if (!e) throw Error(sys === 'messenger' ? 'Choose a path first: .messengerpath divine' : sys === 'honoured' ? 'The Creator has not selected the Honoured One ability direction yet.' : `Your ${SYSTEMS[sys].label} identity has not been assigned yet.`);
  const s = [...e.skills, e.ultimate].find(x => x.id === id || x.name.toLowerCase() === String(id).toLowerCase() || String(x.tier + 1) === String(id));
  if (!s) throw Error('Unknown ability.');
  const r = prog(p, sys, e.id), rk = rankOf(r, s.id);
  if (rk < 1 && !owner) throw Error(`You have not learned ${s.name}. Use .${sys}learn ${s.id}`);
  return { skill: s, rank: Math.max(1, rk), entity: e };
}
// Re-validates authority at execution time. Used by the battle engine on every exclusive ability.
export function verify(p, meta, owner = false) {
  if (!meta?.pw) return true;
  if (owner) return true;
  const ent = entitlement(p, meta.sys);
  if (!ent || !ent.entity || ent.entity.id !== meta.eid) return false;
  if (meta.kind === 'skill' || meta.kind === 'ultimate') return rankOf(prog(p, meta.sys, ent.key), meta.sid) >= 1;
  const cfg = SYSTEMS[meta.sys], r = prog(p, meta.sys, ent.key);
  if (meta.kind === 'awaken') return flag(p, meta.sys, ent.key, 'awakened') || (!!meta.first && r.level >= cfg.awakenLevel);
  if (meta.kind === 'domain') return flag(p, meta.sys, ent.key, 'domain') || (!!meta.first && flag(p, meta.sys, ent.key, 'awakened') && r.level >= (cfg.domainLevel || 1));
  return true;
}
// First-time awakening / domain is committed only once the cast actually resolves in battle.
export function commitUnlock(p, meta) {
  if (!meta?.pw || !meta.first) return;
  const ent = entitlement(p, meta.sys); if (!ent) return;
  if (meta.kind === 'awaken') flag(p, meta.sys, ent.key, 'awakened', true);
  if (meta.kind === 'domain') flag(p, meta.sys, ent.key, 'domain', true);
}
export function titleLabels(p) {
  return entitlements(p).map(e => {
    if (e.sys === 'messenger') return e.identity ? `${e.identity.gradeLabel} ${e.entity.label} (${e.identity.name})` : 'Messenger';
    if (e.sys === 'honoured') return 'Honoured One';
    if (!e.entity) return SYSTEMS[e.sys].label;
    return e.sys === 'monarch' ? e.entity.title : e.entity.name;
  });
}

// ── Progress tracking ──────────────────────────────────────────────────────
export function record(p, meta, damage = 0) {
  if (!meta?.pw) return;
  const ent = entitlement(p, meta.sys); if (!ent) return;
  const r = prog(p, meta.sys, ent.key);
  r.uses++; r.damage += Math.max(0, damage | 0); if (meta.ult) r.ults++;
}
export function onVictory(p, { foeLevel = 1, pvp = false } = {}) {
  const gained = [];
  for (const ent of entitlements(p)) {
    const r = prog(p, ent.sys, ent.key); r.wins++;
    const xp = (120 + 8 * Math.min(500, foeLevel)) * (pvp ? 2 : 1);
    gained.push({ sys: ent.sys, xp, levels: addEntityXp(p, ent.sys, ent.key, xp) });
  }
  return gained;
}
export function missions(p, sys, key) {
  const ent = getEntity(sys, key), r = prog(p, sys, key);
  return (ent?.missions || []).map(m => { const st = r.missions[m.id] || {}; const progress = Math.min(m.goal, r[m.metric] || 0); return { ...m, progress, done: progress >= m.goal, claimed: !!st.claimed }; });
}
export function claim(p, sys, key, { credit } = {}) {
  const r = prog(p, sys, key), list = missions(p, sys, key).filter(m => m.done && !m.claimed);
  if (!list.length) throw Error('No completed missions to claim. See .' + sys + 'missions');
  let xp = 0, btg = 0, sp = 0;
  for (const m of list) { r.missions[m.id] = { claimed: true, at: Date.now() }; xp += m.xp; btg += m.btg; sp += m.sp; }
  r.sp += sp;
  const levels = addEntityXp(p, sys, key, xp);
  if (credit) credit(btg, `${SYSTEMS[sys].label} mission rewards`);
  return { claimed: list, xp, btg, sp, levels };
}
export const trialDone = (p, sys, key) => missions(p, sys, key).find(m => m.trial)?.done || false;

// ── State transitions ──────────────────────────────────────────────────────
export function checkAwaken(p, sys, key) {
  const cfg = SYSTEMS[sys], r = prog(p, sys, key);
  if (r.level < cfg.awakenLevel) throw Error(`Awakening requires ${cfg.label} level ${cfg.awakenLevel} (you are level ${r.level}).`);
}
export function checkDomain(p, sys, key) {
  const cfg = SYSTEMS[sys], r = prog(p, sys, key);
  if (!flag(p, sys, key, 'awakened')) throw Error(sys === 'messenger' ? 'Unlock Messenger Ascension first with .messengerawaken' : `Awaken first with .${sys}awaken`);
  if (r.level < cfg.domainLevel) throw Error(`The domain requires ${cfg.label} level ${cfg.domainLevel} (you are level ${r.level}).`);
}
export function evolve(p, sys, key) {
  const cfg = SYSTEMS[sys], r = prog(p, sys, key);
  if (flag(p, sys, key, 'evolved')) throw Error(`${cfg.label} Evolution is already unlocked`);
  if (!flag(p, sys, key, 'awakened')) throw Error(`Awaken first with .${sys}awaken`);
  if ((sys === 'messenger' || cfg.domainBonus) && !flag(p, sys, key, 'domain')) throw Error(sys === 'messenger' ? 'Unlock .messengerawaken and .messengerdomain first' : `Unlock .${sys}domain first`);
  if (r.level < cfg.evolveLevel) throw Error(`Evolution requires ${cfg.label} level ${cfg.evolveLevel} (you are level ${r.level}).`);
  if (!trialDone(p, sys, key)) throw Error('Complete the Trial of Ascension mission first (3 ultimates). See .' + sys + 'missions');
  flag(p, sys, key, 'evolved', true);
}

// Public, spoiler-free catalogue for the website.
export function publicCatalog() {
  const strip = s => ({ name: s.name, desc: s.desc });
  return SYS_KEYS.map(sys => ({
    key: sys, label: SYSTEMS[sys].label, plural: SYSTEMS[sys].plural, art: SYSTEMS[sys].art,
    entities: entityList(sys).map(e => ({
      id: e.id, name: e.name, title: e.title, epithet: e.epithet, lore: e.lore, personality: e.personality, color: e.color, art: e.art,
      stats: Object.fromEntries(['STR', 'AGI', 'INT', 'VIT', 'SEN'].map((k, i) => [k, e.stats[i]])), basePower: e.tier,
      skills: e.skills.map(strip), ultimate: strip(e.ultimate), awakening: { name: e.awakening[0], desc: e.awakening[1] },
      passives: e.passives.map(x => ({ name: x.name, desc: x.desc })), missions: e.missions.map(m => ({ name: m.name, desc: m.desc })),
      identities: e.identities?.map(i => ({ name: i.name, title: i.title, grade: i.gradeLabel })),
      selectable: sys === 'honoured' ? honouredMode() === e.id : undefined
    }))
  }));
}
