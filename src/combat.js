// Combat effect engine for authority abilities. Pure: takes units and numbers, never touches the database.
// Safety rails (no infinite damage / resources): per-hit HP cap, capped shields/armies/evade, stackless buffs,
// stun & freeze immunity window (tenacity) so a target can never be chain-locked, domains expire, healing is bounded.
import { DOMAINS } from './lore.js';

const cache = new Map();
export function parseFx(str) {
  if (!str) return [];
  if (cache.has(str)) return cache.get(str);
  const list = str.split(';').filter(Boolean).map(tok => { const [t, ...a] = tok.split(':'); return { t, a: a.map(x => (x !== '' && !isNaN(x) ? Number(x) : x)) }; });
  cache.set(str, list);
  return list;
}
const DOT = ['burn', 'poison', 'bleed'], CONTROL = ['freeze', 'stun'];
const NEGATIVE = [...DOT, ...CONTROL, 'weaken', 'vuln', 'silence'];
const SELF_EFFECTS = ['atk', 'def', 'regen', 'reflect'];
const HIT_CAP = .45, ULT_CAP = .65, DOMAIN_TICK_CAP = .08, SHIELD_CAP = .6;
const EMOJI = { burn: '🔥', poison: '☠️', bleed: '🩸', freeze: '❄️', stun: '💫', weaken: '⬇️', vuln: '🎯', silence: '🔇', atk: '⚔️', def: '🛡️', regen: '💚', reflect: '🪞' };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function initUnit(u, mods = {}) {
  u.max = u.max || u.hp; u.shield ||= 0; u.evade ||= 0; u.army ||= 0; u.tenacity ||= 0; u.effects ||= {}; u.mods = mods;
  u.mpMax = Math.max(100, (u.p?.maxMana || 100) + (mods.mp || 0));
  if (mods.mp) u.mana = (u.mana || 0) + mods.mp;
  return u;
}
const ensure = u => { u.max ||= u.hp; u.shield ||= 0; u.evade ||= 0; u.army ||= 0; u.tenacity ||= 0; u.effects ||= {}; u.mods ||= {}; u.mpMax ||= Math.max(100, u.mana || 100); return u; };

export function setEffect(target, name, turns, power = 0, self = false) {
  ensure(target);
  const cur = target.effects[name];
  if (cur && (cur.power || 0) > power && cur.turns >= turns) return false; // never weaken an existing stronger effect
  target.effects[name] = { turns: Math.min(turns, 6), power: Math.min(power, 5), fresh: self };
  return true;
}
function control(target, name, turns) {
  ensure(target);
  if (target.tenacity > 0 || CONTROL.some(c => target.effects[c])) return false; // immune window / no stacking
  target.effects[name] = { turns: 1, power: 0 }; // control is never longer than a single skipped turn
  return true;
}

// Start of a unit's turn: regen, domain, damage-over-time. Returns whether the turn is lost.
export function startTurn(b, u, tickStatuses) {
  ensure(u);
  let text = '';
  if (u.tenacity > 0) u.tenacity--;
  const regen = (u.mods.regen || 0) + (u.effects.regen?.power || 0);
  if (regen && u.hp > 0) { const h = Math.round(u.max * regen); u.hp = Math.min(u.max, u.hp + h); if (h) text += `💚 ${u.p.name} regenerates ${h} HP. `; }
  if (u.mods.mpRegen) u.mana = Math.min(u.mpMax, (u.mana || 0) + u.mods.mpRegen);
  const dom = b.domain && b.domain.owner === u ? DOMAINS[b.domain.kind] : null;
  if (dom) {
    for (const f of b.list.filter(x => x.t !== u.t && x.hp > 0)) {
      if (dom.tick) { const d = Math.min(Math.round(ensure(f).max * dom.tick), Math.round(f.max * DOMAIN_TICK_CAP)); f.hp = Math.max(0, f.hp - d); text += `🌀 ${dom.name} deals ${d} to ${f.p.name}. `; }
    }
    if (dom.selfRegen) u.hp = Math.min(u.max, u.hp + Math.round(u.max * dom.selfRegen));
    if (dom.selfMp) u.mana = Math.min(u.mpMax, (u.mana || 0) + dom.selfMp);
    if (--b.domain.turns <= 0) { text += `🌀 ${dom.name} fades. `; b.domain = null; }
  }
  const skip = CONTROL.some(c => u.effects[c]);
  if (skip) { for (const c of CONTROL) delete u.effects[c]; u.tenacity = 2; text += `${u.effects.freeze ? '' : ''}${EMOJI.freeze} ${u.p.name} cannot act this turn. `; }
  const dmg = tickStatuses(u);
  if (dmg) text += `☠️ ${u.p.name} suffers ${dmg} status damage. `;
  return { text, skip: skip || u.hp <= 0 };
}

// End of the unit's action: tick down buffs/debuffs (DoT ticks live in tickStatuses).
export function endTurn(u) {
  ensure(u);
  for (const [k, v] of Object.entries(u.effects)) {
    if (DOT.includes(k)) continue;
    if (v.fresh) { v.fresh = false; continue; }
    if (--v.turns <= 0) delete u.effects[k];
  }
}

export function setDomain(b, owner, kind, turns = 3) {
  if (!DOMAINS[kind]) return false;
  b.domain = { owner, kind, turns };
  return true;
}
const domainOf = (b, kind) => (b.domain ? DOMAINS[b.domain.kind] : null);

// Modifies a raw hit. `opts`: { fx, ult, authority }. Returns {dmg, notes}.
export function resolveHit(b, me, foe, raw, opts = {}) {
  ensure(me); ensure(foe);
  const fx = opts.fx || [], g = t => fx.find(x => x.t === t);
  const dom = b.domain ? DOMAINS[b.domain.kind] : null, mine = b.domain?.owner?.t === me.t, theirs = b.domain && !mine;
  let out = 1 + (me.mods.dmg || 0) + (me.effects.atk?.power || 0) + Math.min(.4, me.army * .05) - (me.effects.weaken?.power || 0);
  if (dom && mine) out += dom.selfAtk || 0;
  if (dom && theirs) out -= dom.foeWeaken || 0;
  out = clamp(out, .3, 2.5);
  let dr = (foe.mods.def || 0) + (foe.effects.def?.power || 0);
  if (dom && b.domain.owner?.t === foe.t) dr += dom.selfDef || 0;
  dr *= 1 - clamp(g('pierce')?.a[0] || 0, 0, .6);
  dr = clamp(dr, 0, .7);
  let vuln = foe.effects.vuln?.power || 0;
  if (dom && mine) vuln += dom.foeVuln || 0;
  let d = raw * out * (1 - dr) * (1 + vuln);
  const ex = g('exec'); if (ex && foe.hp / foe.max < .35) d *= 1 + ex.a[0];
  const notes = [];
  if (foe.evade > 0) { foe.evade--; d *= .3; notes.push('💨 evaded (-70%)'); }
  if (opts.authority) d = Math.min(d, foe.max * (opts.ult ? ULT_CAP : HIT_CAP));
  d = Math.max(1, Math.round(d));
  if (foe.shield > 0) { const a = Math.min(foe.shield, d); foe.shield -= a; d -= a; if (a) notes.push(`🛡️ ${a} absorbed`); }
  foe.hp = Math.max(0, foe.hp - d);
  const refl = foe.effects.reflect?.power;
  if (refl && d > 0) { const back = Math.min(Math.round(d * refl), Math.round(me.max * .1)); if (back) { me.hp = Math.max(0, me.hp - back); notes.push(`🪞 ${back} reflected`); } }
  return { dmg: d, notes };
}

// Apply the non-damage parts of an effect string. `dealt` is damage dealt this action.
export function applyFx(b, me, foe, fx, dealt, helpers) {
  ensure(me); ensure(foe);
  const notes = [];
  for (const { t, a } of fx) {
    switch (t) {
      case 'burn': case 'poison': case 'bleed':
        if (dealt > 0 && foe.hp > 0) { helpers.applyStatus(foe, t, a[0] || 2, Math.max(1, Math.round(dealt * (a[1] || .06)))); notes.push(`${EMOJI[t]} ${t}`); } break;
      case 'freeze': case 'stun': if (foe.hp > 0) notes.push(control(foe, t, a[0] || 1) ? `${EMOJI[t]} ${t === 'freeze' ? 'frozen' : 'stunned'}` : '🛑 resisted control'); break;
      case 'weaken': case 'vuln': if (foe.hp > 0 && setEffect(foe, t, a[0] || 2, a[1] || .15)) notes.push(`${EMOJI[t]} ${t === 'weaken' ? 'weakened' : 'exposed'}`); break;
      case 'silence': if (foe.hp > 0 && setEffect(foe, 'silence', Math.min(2, a[0] || 1))) notes.push(`${EMOJI.silence} silenced`); break;
      case 'atk': case 'def': case 'regen': case 'reflect': if (setEffect(me, t, a[0] || 2, a[1] || .15, true)) notes.push(`${EMOJI[t]} ${t}↑`); break;
      case 'shield': me.shield = Math.min(Math.round(me.max * SHIELD_CAP), me.shield + Math.round(me.max * (a[0] || .2))); notes.push('🛡️ shielded'); break;
      case 'heal': { const h = Math.round(me.max * (a[0] || .1) * (helpers.healing || 1)); me.hp = Math.min(me.max, me.hp + h); notes.push(`💚 +${h}`); break; }
      case 'drain': { const h = Math.round(dealt * Math.min(.3, a[0] || .1)); if (h > 0) { me.hp = Math.min(me.max, me.hp + h); notes.push(`🩸 drained ${h}`); } break; }
      case 'cleanse': for (const n of NEGATIVE) delete me.effects[n]; notes.push('✨ cleansed'); break;
      case 'evade': me.evade = Math.min(3, me.evade + (a[0] || 1)); notes.push('💨 evasive'); break;
      case 'mp': me.mana = Math.min(me.mpMax, (me.mana || 0) + (a[0] || 10)); notes.push(`🔷 +${a[0] || 10} mana`); break;
      case 'army': me.army = Math.min(8, me.army + (a[0] || 1)); notes.push(`🌑 shadow army ×${me.army}`); break;
      case 'dom': if (setDomain(b, me, a[0], a[1] || 3)) notes.push(`🌀 ${DOMAINS[a[0]].name} spreads`); break;
      default: break; // pierce / exec / crit / mimic are consumed in the damage step
    }
  }
  return notes;
}
export const describeEffects = fxStr => parseFx(fxStr).map(({ t, a }) => ({
  burn: `burn ${a[0]}t`, poison: `poison ${a[0]}t`, bleed: `bleed ${a[0]}t`, freeze: 'freeze 1t', stun: 'stun 1t', weaken: `weaken ${Math.round((a[1] || 0) * 100)}%`, vuln: `expose ${Math.round((a[1] || 0) * 100)}%`,
  silence: 'silence', atk: `+${Math.round((a[1] || 0) * 100)}% damage`, def: `+${Math.round((a[1] || 0) * 100)}% defence`, regen: 'regen', reflect: 'reflect', shield: `shield ${Math.round((a[0] || 0) * 100)}%`, heal: `heal ${Math.round((a[0] || 0) * 100)}%`, drain: 'life drain', cleanse: 'cleanse',
  evade: 'evasion', mp: `+${a[0]} mana`, army: `+${a[0]} shadow`, dom: `domain: ${DOMAINS[a[0]]?.name || a[0]}`, pierce: `pierce ${Math.round((a[0] || 0) * 100)}%`, exec: 'execute', mimic: 'mimic'
}[t] || t));
