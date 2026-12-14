// Command handlers for the Monarch, Harbinger, Ruler, Messenger and Honoured One systems.
// Every handler validates arguments, checks authority server-side (via powers/authority) and drives the real battle engine.
import * as G from './game.js';
import * as A from './authority.js';
import * as PW from './powers.js';
import { describeEffects } from './combat.js';
import { DOMAINS } from './lore.js';

const { SYSTEMS, ENT, ABILITY_CMDS } = PW;
const SUFFIX = ['', 's', 'info', 'skills', 'learn', 'passives', 'ultimate', 'status', 'power', 'missions', 'claim', 'rank', 'awaken', 'evolution'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const tier = lvl => ROMAN[Math.min(5, Math.floor(lvl / 10))];
const nameArgs = args => args.filter(a => !a.startsWith('@')).join(' ').trim().toLowerCase();

// Names handled here (used by the bot router, menu and tests).
export const SYSTEM_COMMANDS = {
  monarch: SUFFIX.map(s => 'monarch' + s), harbinger: SUFFIX.map(s => 'harbinger' + s), ruler: SUFFIX.map(s => 'ruler' + s),
  messenger: [...SUFFIX.map(s => 'messenger' + s), 'messengerpath', 'messengerdomain', 'messengerduel'],
  honoured: ['honouredone', 'honouredones', 'honouredskills', 'honouredskill', 'honouredlearn', 'honouredawaken', 'honoureddomain', 'honouredstatus', 'honouredpower', 'honouredmissions', 'honouredclaim', 'honouredevolution', 'honouredpassives', 'honouredrank', 'honouredinfo']
};
// 'messengers' is both the plural-list and spec command; 'messengerstatus' etc. come from SUFFIX; dedupe below.
for (const k of Object.keys(SYSTEM_COMMANDS)) SYSTEM_COMMANDS[k] = [...new Set(SYSTEM_COMMANDS[k])];
export const MONARCH_ENTITY_CMDS = Object.keys(ENT.monarch);
export const CREATOR_COMMANDS = ['setmonarch', 'setruler', 'setharbinger', 'setmessenger', 'sethonoured', 'removemonarch', 'removeruler', 'removeharbinger', 'removemessenger', 'removehonoured', 'messengergrant', 'messengerrevoke', 'honouredmode', 'titlelog'];
export const ABILITY_IDS = Object.keys(ABILITY_CMDS);
export const OWNS = new Set([...Object.values(SYSTEM_COMMANDS).flat(), ...MONARCH_ENTITY_CMDS, ...CREATOR_COMMANDS, ...ABILITY_IDS]);
OWNS.delete('messengerduel'); // routed through the PvP challenge flow in bot.js (see duelCheck)

const holdersOf = sys => Object.values(G.db.players).filter(x => PW.holds(x, sys));
const sysOfCmd = cmd => {
  for (const [sys, list] of Object.entries(SYSTEM_COMMANDS)) if (list.includes(cmd)) return sys;
  return null;
};
function actionOf(cmd, sys) {
  if (sys === 'honoured') return cmd === 'honouredone' ? '' : cmd === 'honouredones' ? 's' : cmd.slice('honoured'.length);
  return cmd.slice(sys.length);
}
const bar = (v, max = 100) => '▰'.repeat(Math.round(v / max * 10)) + '▱'.repeat(10 - Math.round(v / max * 10));
const fxText = f => { const d = describeEffects(f); return d.length ? ` · ${d.join(', ')}` : ''; };
const skillLine = (s, r, key) => {
  const rk = r ? PW.rankOf(r, s.id) : 0;
  const st = rk ? `✅ R${rk}` : (r && r.level >= s.req ? '🔓' : `🔒 Lv${s.req}`);
  return `${st} .${s.id} — *${s.name}* (${s.mult ? 'x' + s.mult : 'support'}, ${s.mana} mana, ${s.cd}s)${fxText(s.fx)}\n   ${s.desc}`;
};
const entityCard = (e, p) => {
  const st = e.stats; const [S, AG, I, V, SE] = st;
  return `*${e.name}* — ${e.title}\n_${e.epithet}_\n\n${e.lore}\nPersonality: ${e.personality}\n\n💪 STR ${S} · ⚡ AGI ${AG} · 🧠 INT ${I} · ❤️ VIT ${V} · 👁️ SEN ${SE}\nBase authority power: ${e.tier.toLocaleString()}\n\n*Passives*\n${e.passives.map(x => `• ${x.name} (Lv${x.level}): ${x.desc}`).join('\n')}\n\n*Ultimate:* ${e.ultimate.name} — ${e.ultimate.desc}\n*Awakening:* ${e.awakening[0]} — ${e.awakening[1]}${e.domain ? `\n*Domain:* ${e.domain.name} — ${e.domain.desc}` : ''}`;
};

export async function power(c) {
  const { cmd, args, arg, p, say, owner, move, fighting } = c;
  const boss = () => { if (!owner) throw Error('Creator only'); };
  const target = () => { if (!c.target) throw Error('Mention or reply to someone'); return c.target; };

  // ── Creator management ───────────────────────────────────────────────
  switch (cmd) {
    case 'setmonarch': case 'setruler': case 'setharbinger': {
      const sys = cmd.slice(3), t = target(), names = nameArgs(args);
      if (!names) { // legacy form without an identity: still logged, keeps legacy skills only
        if (sys === 'harbinger') throw Error(`Use .setharbinger @user <aspect>: ${Object.keys(ENT.harbinger).join(', ')}`);
        A.logChange({ actor: c.id, action: 'grant', target: t, system: sys, note: 'legacy generic title' });
        const q = G.player(t); if (!owner) throw Error('Creator only'); G.appoint(q, sys);
        return say(`👑 ${q.name} appointed as ${SYSTEMS[sys].label} (no identity yet). Assign one: .${cmd} @user <${Object.keys(ENT[sys]).join('|')}>`);
      }
      const q = A.grant(c.id, t, sys, { entity: names.replace(/^of /, '') });
      return say(`👑 ${q.name} is now *${PW.titleLabels(q).join(' + ')}*. Progression is saved.`, [q.id]);
    }
    case 'sethonoured': { const q = A.grant(c.id, target(), 'honoured'); return say(`✨ ${q.name} is now an *Honoured One*.${PW.honouredMode() ? '' : '\n⚠️ Abilities stay locked until you choose a direction with .honouredmode limitless|original'}`, [q.id]); }
    case 'setmessenger': {
      const [a, b] = nameArgs(args).split(/\s+/).filter(Boolean);
      const opt = {}; if (a && ENT.messenger[a]) { opt.path = a; if (b) opt.identity = b; } else if (a) opt.identity = a;
      const q = A.grant(c.id, target(), 'messenger', opt);
      return say(`📨 ${q.name} is now a *Messenger*${q.messengerPath ? ` of the ${q.messengerPath} path` : ' (path not chosen: .messengerpath)'}.`, [q.id]);
    }
    case 'removemonarch': case 'removeruler': case 'removeharbinger': case 'removemessenger': case 'removehonoured': {
      const sys = cmd.slice(6), q = A.revoke(c.id, target(), sys);
      return say(`🛑 ${q.name} no longer holds the ${SYSTEMS[sys].label} title. Progression is kept dormant.`);
    }
    case 'messengergrant': {
      const id = nameArgs(args).replace(/\s+/g, ''); if (!id) throw Error(`Use .messengergrant @user <identity>. Identities: ${Object.keys(PW.MESSENGER_IDENTITIES).join(', ')}`);
      const q = A.grant(c.id, target(), 'messenger', { identity: id }); const idn = PW.messengerIdentity(q);
      return say(`📨 ${q.name} is now ${idn.gradeLabel} *${idn.name}, ${idn.title}* (${idn.path} path).`, [q.id]);
    }
    case 'messengerrevoke': { const q = A.revoke(c.id, target(), 'messenger', { demote: true }); return say(`📨 ${q.name}'s Messenger identity and path were reset. They may choose a path again.`); }
    case 'honouredmode': {
      const m = nameArgs(args);
      if (!m) return say(`✨ Honoured One direction: *${PW.honouredMode() || 'NOT SELECTED'}*\nChoose (Creator): .honouredmode limitless — Six Eyes & Limitless inspired\n.honouredmode original — an original Hallowed Crown ability set`);
      A.setHonouredMode(c.id, m); return say(`✨ Honoured One direction set to *${m}*. See .honouredskills`);
    }
    case 'titlelog': {
      boss(); const t = c.target;
      return say('📜 *TITLE & PERMISSION LOG*\n' + (A.recentLog(15, t).map(e => `${new Date(e.at).toISOString().slice(0, 16)} ${e.action} ${e.system || ''} ${e.target ? '→ ' + e.target.split('@')[0] : ''} ${e.note || ''} (by ${String(e.actor).split('@')[0]})`).join('\n') || 'No entries'));
    }
  }

  // ── Direct ability commands ──────────────────────────────────────────
  if (ABILITY_CMDS[cmd]) {
    const { sys, eid, skill } = ABILITY_CMDS[cmd];
    if (!owner) {
      const ent = PW.entitlement(p, sys);
      if (!ent) throw Error(`Only a ${SYSTEMS[sys].label} can use this ability.`);
      if (sys === 'messenger' && p.messengerPath !== eid) throw Error(`This ability belongs to the ${eid} Messenger path. Use .messengerpath ${eid} if you have not chosen a path.`);
      if (!ent.entity || ent.entity.id !== eid) throw Error(`This ability belongs to ${ENT[sys][eid].name}, not to you.`);
    }
    const rk = owner ? Math.max(1, PW.rankOf(PW.prog(p, sys, eid), skill.id)) : PW.skillFor(p, sys, skill.id).rank;
    if (!fighting) throw Error('Use this during your turn in a battle');
    return move(PW.toSkill(skill, rk));
  }
  if (MONARCH_ENTITY_CMDS.includes(cmd)) return say(entityCard(ENT.monarch[cmd]) + `\n\nHold this title? See .monarchstatus. Abilities: ${ENT.monarch[cmd].skills.map(s => '.' + s.id).join(' ')} .${ENT.monarch[cmd].ultimate.id}`);

  const sys = sysOfCmd(cmd); if (!sys) return power.pass;
  const cfg = SYSTEMS[sys], action = actionOf(cmd, sys);
  const ent = PW.entitlement(p, sys);
  const pack = sys === 'honoured' ? PW.honouredMode() : null;
  const need = () => {
    if (!ent && !owner) throw Error(`${cfg.label} title required. Only the Creator can grant it.`);
    const e = ent || { sys, key: sys === 'messenger' ? (ENT.messenger[p.messengerPath] ? p.messengerPath : 'generic') : 'generic', entity: sys === 'messenger' ? ENT.messenger[p.messengerPath] : sys === 'honoured' ? ENT.honoured[pack] : null };
    return e;
  };
  const withEntity = () => {
    const e = need();
    if (!e.entity) throw Error(sys === 'messenger' ? 'Choose a path first: .messengerpath divine' : sys === 'honoured' ? 'The Creator has not selected the Honoured One ability direction (.honouredmode limitless|original). Abilities are locked until then.' : `Your ${cfg.label} identity has not been assigned yet. Ask the Creator: .set${sys} @you <name>`);
    return e;
  };
  const lookupEntity = () => { const n = nameArgs(args).replace(/^of /, ''); return n ? Object.values(ENT[sys]).find(x => x.id === n || x.name.toLowerCase() === n || x.name.toLowerCase().replace(/^(harbinger|ruler|monarch) of /, '') === n || x.title.toLowerCase().includes(n)) : null; };

  // Messenger path selection (permanent for the player; Creator resets with .messengerrevoke)
  if (cmd === 'messengerpath') {
    if (!owner && !PW.holds(p, 'messenger')) throw Error('Only an appointed Messenger can choose a Messenger path');
    const path = (args[0] || '').toLowerCase();
    if (!ENT.messenger[path]) return say('🪽 *CHOOSE A MESSENGER PATH*\n' + Object.values(ENT.messenger).map(e => `• ${e.id} — ${e.title}`).join('\n') + '\nUse .messengerpath PATH');
    if (p.messengerPath && p.messengerPath !== path) throw Error('Your Messenger path is permanent. Ask the Creator to reset it.');
    const idn = p.authority?.messenger?.identity && PW.MESSENGER_IDENTITIES[p.authority.messenger.identity];
    if (idn && idn.path !== path) throw Error(`Your appointed identity ${idn.name} belongs to the ${idn.path} path.`);
    p.messengerPath = path; PW.prog(p, 'messenger', path);
    const e = ENT.messenger[path];
    return say(`🪽 *${path.toUpperCase()} MESSENGER PATH AWAKENED*\n${e.title}\n\n${e.skills.map((s, i) => `${i + 1}. .${s.id}`).join('\n')}\nUltimate: .${e.ultimate.id}\n\nUse these abilities during your battle turn. Learn more with .messengerlearn`);
  }

  switch (action) {
    case 's': { // plural list
      const list = holdersOf(sys);
      return say(`${cfg.plural.toUpperCase()}\n` + (list.map(x => `• ${x.name}: ${PW.titleLabels(x).join(' + ') || cfg.label} — Lv ${PW.prog(x, sys, PW.entitlement(x, sys).key).level} · ${PW.entityPower(x, PW.entitlement(x, sys)).toLocaleString()} power`).join('\n') || 'Nobody yet') + `\n\nIdentities: ${PW.entityList(sys).map(e => e.name).join(', ')}`);
    }
    case 'info': {
      const e = lookupEntity() || (ent?.entity) || (sys === 'honoured' ? ENT.honoured[pack] : null);
      if (!e) return say(`${cfg.label} identities:\n` + PW.entityList(sys).map(x => `• ${x.name} — ${x.title}`).join('\n') + `\nUse .${cmd} <name>`);
      return say(entityCard(e));
    }
    case 'skills': {
      const named = lookupEntity();
      if (named || ent?.entity) {
        const e = named || ent.entity, r = ent?.entity?.id === e.id ? PW.prog(p, sys, e.id) : null;
        return say(`⚔️ *${e.name} — SKILL TREE*${r ? `\nLevel ${r.level} · ${r.sp} skill points` : ''}\n\n${[...e.skills, e.ultimate].map(s => skillLine(s, r)).join('\n')}\n\nLearn: .${sys}learn <ability>${e.domain ? `\nDomain: ${e.domain.name} (.${sys}domain)` : ''}\nAwakening: ${e.awakening[0]} (.${sys}awaken)`);
      }
      if (sys === 'honoured') return say(pack ? `Honoured abilities: ${ENT.honoured[pack].skills.map(s => s.name).join(', ')}` : '🔒 The Creator has not chosen the Honoured One ability direction yet (.honouredmode).');
      return say(PW.entityList(sys).map(e => `*${e.name}*\n${[...e.skills, e.ultimate].map(s => '.' + s.id).join(' ')}`).join('\n\n'));
    }
    case 'skill': { // honoured only: modular ability pack invoked by number or id
      const e = withEntity(), key = arg.trim().toLowerCase() || '1';
      const r = PW.skillFor(p, sys, key, { owner }); if (!fighting) throw Error('Use this during your turn in a battle');
      return move(PW.toSkill(r.skill, r.rank));
    }
    case 'learn': {
      const e = withEntity(); const key = arg.trim();
      const r = PW.prog(p, sys, e.entity.id);
      if (!key) return say(`📘 *LEARNABLE — ${e.entity.name}* (${r.sp} skill points)\n${[...e.entity.skills, e.entity.ultimate].map(s => skillLine(s, r)).join('\n')}\nUse .${cmd} <ability id>`);
      const out = PW.learn(p, sys, e.entity.id, key.toLowerCase());
      return say(`📘 ${out.skill.name} is now rank ${out.rank}${out.cost ? ` (-${out.cost} skill points)` : ''}. Remaining points: ${r.sp}`);
    }
    case 'passives': {
      const e = withEntity(), r = PW.prog(p, sys, e.entity.id);
      return say(`🧿 *PASSIVES — ${e.entity.name}*\n${e.entity.passives.map(x => `${r.level >= x.level ? '✅' : '🔒 Lv' + x.level} ${x.name}: ${x.desc}`).join('\n')}\n${PW.flag(p, sys, e.key, 'awakened') ? '✅ Awakening: +8% damage, +3% defence\n' : ''}${PW.flag(p, sys, e.key, 'evolved') ? '✅ Evolution: +8% damage, +4% defence, +20 mana' : ''}`);
    }
    case 'ultimate': {
      const e = withEntity(); const r = PW.skillFor(p, sys, e.entity.ultimate.id, { owner });
      if (!fighting) throw Error('Use this during your turn in a battle');
      return move(PW.toSkill(r.skill, r.rank));
    }
    case '': case 'status': {
      if (sys === 'honoured' && cmd === 'honouredone' && !ent && !owner) return say(`✨ *HONOURED ONE SYSTEM*\nA rare title granted only by the Creator.\nDirection: ${pack || 'not selected'}\nSee .honouredones`);
      const e = need(), r = PW.prog(p, sys, e.key), en = e.entity;
      const pw = e.entity ? PW.entityPower(p, e) : PW.authorityPower(p);
      return say(`${cfg.label.toUpperCase()} STATUS\n*${p.name}* — ${en ? en.title : cfg.label}${e.identity ? `\nIdentity: ${e.identity.gradeLabel} ${e.identity.name}, ${e.identity.title}` : ''}\nLevel ${r.level}/${cfg.cap} ${tier(r.level) ? '· Rank ' + tier(r.level) : ''} · XP ${r.xp}/${PW.needXp(r.level)} · Skill points ${r.sp}\nAuthority power: ${pw.toLocaleString()} · Total power: ${G.power(p).toLocaleString()}\nAwakened: ${PW.flag(p, sys, e.key, 'awakened') ? '✅' : '❌'}  Domain: ${en?.domain ? (PW.flag(p, sys, e.key, 'domain') ? '✅' : '❌') : '—'}  Evolved: ${PW.flag(p, sys, e.key, 'evolved') ? '✅' : '❌'}\nBattles won: ${r.wins} · Ability uses: ${r.uses} · Damage dealt: ${r.damage.toLocaleString()}${en ? `\n💪 STR ${en.stats[0]} ⚡ AGI ${en.stats[1]} 🧠 INT ${en.stats[2]} ❤️ VIT ${en.stats[3]} 👁️ SEN ${en.stats[4]}` : ''}`);
    }
    case 'power': {
      const e = need(), cfgP = PW.entityPower(p, e);
      return say(`⚡ *${cfg.label.toUpperCase()} POWER*\nAuthority power: ${cfgP.toLocaleString()}\nTotal combat power: ${G.power(p).toLocaleString()} (HP ${(G.power(p) * 5).toLocaleString()})\nGrows with level, learned ranks, awakening${cfg.domainBonus ? ', domain' : ''} and evolution.${sys === 'messenger' ? '\nAn appointed Messenger can challenge Monarchs and Rulers; the highest grades rival or surpass them.' : ''}`);
    }
    case 'missions': {
      const e = withEntity(); const list = PW.missions(p, sys, e.entity.id);
      return say(`📜 *${cfg.label.toUpperCase()} MISSIONS — ${e.entity.name}*\n${list.map(m => `${m.claimed ? '✅ Claimed' : m.done ? '🎁 Ready' : '⏳'} *${m.name}* ${m.progress.toLocaleString()}/${m.goal.toLocaleString()}\n   ${m.desc} · +${m.xp} XP, ${m.btg.toLocaleString()} BTG, ${m.sp} SP`).join('\n')}\nClaim with .${sys === 'honoured' ? 'honouredclaim' : sys + 'claim'}`);
    }
    case 'claim': {
      const e = withEntity(); G.cooldown(p, 'pwclaim', 10);
      const out = PW.claim(p, sys, e.entity.id, { credit: (n, why) => G.creditBTG(p, n, why) });
      return say(`🎁 Claimed ${out.claimed.length} mission(s): +${out.xp} ${cfg.label} XP, +${out.btg.toLocaleString()} BTG, +${out.sp} skill points${out.levels ? `\n🎉 ${cfg.label} level up ×${out.levels}` : ''}`);
    }
    case 'rank': {
      const e = need(), r = PW.prog(p, sys, e.key);
      const top = holdersOf(sys).map(x => ({ x, pw: PW.entityPower(x, PW.entitlement(x, sys)) })).sort((a, b) => b.pw - a.pw).slice(0, 5);
      return say(`🏅 *${cfg.label.toUpperCase()} RANK*\n${p.name}: ${e.identity ? e.identity.gradeLabel + ' ' : ''}Rank ${tier(r.level)} (Level ${r.level})\n\nTop ${cfg.plural}:\n${top.map((t, i) => `${i + 1}. ${t.x.name} — ${t.pw.toLocaleString()}`).join('\n') || 'None yet'}`);
    }
    case 'awaken': {
      const e = withEntity(), r = PW.prog(p, sys, e.entity.id), first = !PW.flag(p, sys, e.key, 'awakened');
      if (first) PW.checkAwaken(p, sys, e.key);
      if (!fighting) throw Error('Use this during your turn in a battle');
      const a = e.entity.awakening;
      return move(PW.toSkill({ id: `${sys}awaken`, name: first ? a[0] : a[0] + ' (Transformation)', mult: first ? (sys === 'messenger' ? 4.2 : 3.0) : 2.0, mana: sys === 'messenger' ? 65 : 60, cd: first ? 0 : 240, fx: a[2], sys, eid: e.entity.id, kind: 'awaken' }, 1, { first }));
    }
    case 'domain': {
      const e = withEntity(); const d = e.entity.domain;
      if (!d) throw Error(`${cfg.label}s do not have a personal domain. Domain skills appear in your skill tree.`);
      const first = !PW.flag(p, sys, e.key, 'domain');
      if (first) PW.checkDomain(p, sys, e.key); else if (!PW.flag(p, sys, e.key, 'awakened')) throw Error('Awaken first');
      if (!fighting) throw Error('Use this during your turn in a battle');
      return move(PW.toSkill({ ...d, cd: first ? 0 : d.cd }, 1, { first }));
    }
    case 'evolution': {
      const e = withEntity(); PW.evolve(p, sys, e.key);
      return say(`🌌 ${p.name} has reached ${cfg.label} Evolution.\n${e.entity.name}\nEvolution is now active: +${cfg.evolveBonus.toLocaleString()} power, +8% damage, +4% defence.`);
    }
  }
  return power.pass;
}
power.pass = Symbol('pass');

// Used by .messengerduel: both fighters must hold the Messenger title.
export function duelCheck(p, other) {
  if (!PW.holds(p, 'messenger')) throw Error('Only an appointed Messenger can start a Messenger duel.');
  if (!other || !PW.holds(other, 'messenger')) throw Error('The challenged player must also be a Messenger.');
  if (other.id === p.id) throw Error('Pick another Messenger.');
}
export const DOMAIN_KINDS = Object.keys(DOMAINS);
