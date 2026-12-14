// Secure title & authority management. Only the Creator (verified server-side by JID) can grant or revoke.
// Every change is validated, logged (JSON state + optional SQL sink) and re-checked when abilities execute (powers.verify).
import * as G from './game.js';
import { SOVEREIGN, ENT, MESSENGER_IDENTITIES, SYSTEMS } from './powers.js';

const JID = /^\d{5,20}(:\d{1,3})?@(s\.whatsapp\.net|lid)$/;
let sink = null;
export const setSink = f => { sink = typeof f === 'function' ? f : null; };
export const normaliseJid = j => String(j || '').trim().replace(/:\d+@/, '@');
export const validJid = j => JID.test(String(j || '').trim()) || /^[\w.-]+@x$/.test(String(j || '')) /* test-only server */;

export function authorityState() { G.db.authority ||= { log: [] }; G.db.authority.log ||= []; return G.db.authority; }
export function logChange(entry) {
  const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), ...entry };
  const st = authorityState(); st.log.push(e); if (st.log.length > 2000) st.log.splice(0, st.log.length - 2000);
  if (sink) Promise.resolve().then(() => sink(e)).catch(err => console.error('Permission log sink failed:', err.message));
  return e;
}
const creatorOnly = actor => { if (!G.isOwner(actor)) { logChange({ actor, action: 'denied', target: null, system: null, note: 'non-creator attempted a title change' }); throw Error('Creator only'); } };
const cleanTarget = (targetId) => {
  const t = normaliseJid(targetId);
  if (!validJid(t)) throw Error('Mention a valid WhatsApp user.');
  if (t.startsWith('npc')) throw Error('Invalid target.');
  return t;
};
const auth = p => (p.authority ||= {});

export function grant(actor, targetId, sys, opt = {}) {
  creatorOnly(actor);
  const t = cleanTarget(targetId), p = G.player(t), a = auth(p);
  let detail = '';
  if (SOVEREIGN.includes(sys)) {
    const id = String(opt.entity || '').toLowerCase().replace(/^of\s+/, '');
    if (!ENT[sys][id]) throw Error(`Choose: ${Object.keys(ENT[sys]).join(', ')}`);
    for (const other of SOVEREIGN) if (other !== sys && a[other]) throw Error(`${p.name} already holds the ${SYSTEMS[other].label} title. Remove it first.`);
    a[sys] = id; detail = id;
    if (sys === 'harbinger') p.role = `harbinger of ${id}`; else p.role = sys; // keep the legacy role slot in sync
    if (!p.royalPaid) G.appoint(p, p.role);
  } else if (sys === 'messenger') {
    const m = a.messenger || (a.messenger = {});
    if (opt.path) { if (!ENT.messenger[opt.path]) throw Error(`Choose a path: ${Object.keys(ENT.messenger).join(', ')}`); if (p.messengerPath && p.messengerPath !== opt.path) throw Error('That player\'s path is permanent. Use .messengerrevoke first.'); p.messengerPath = opt.path; }
    if (opt.identity) {
      const idn = MESSENGER_IDENTITIES[opt.identity]; if (!idn) throw Error(`Unknown Messenger identity. Choose: ${Object.keys(MESSENGER_IDENTITIES).join(', ')}`);
      if (p.messengerPath && p.messengerPath !== idn.path) throw Error(`${p.name}'s path is ${p.messengerPath}; use .messengerrevoke to reset it first.`);
      p.messengerPath = idn.path; m.identity = idn.id;
    }
    p.title = p.title && p.title !== 'messenger' ? p.title : 'messenger'; detail = [p.messengerPath, m.identity].filter(Boolean).join('/');
  } else if (sys === 'honoured') { a.honoured = true; detail = 'honoured'; }
  else throw Error('Unknown title');
  a.by = actor; a.at = Date.now();
  logChange({ actor, action: 'grant', target: t, system: sys, note: detail });
  return p;
}
export function revoke(actor, targetId, sys, opt = {}) {
  creatorOnly(actor);
  const t = cleanTarget(targetId), p = G.player(t), a = auth(p);
  if (sys === 'messenger' && opt.demote) { // .messengerrevoke: back to base grade, path becomes selectable again
    if (!a.messenger && p.title !== 'messenger') throw Error('Not a Messenger.');
    if (a.messenger) delete a.messenger.identity; p.messengerPath = null;
    logChange({ actor, action: 'demote', target: t, system: 'messenger', note: 'identity & path reset' }); return p;
  }
  let had = false;
  if (SOVEREIGN.includes(sys)) { had = !!a[sys] || (sys === 'harbinger' ? String(p.role || '').startsWith('harbinger') : p.role === sys); delete a[sys]; if (p.role === sys || (sys === 'harbinger' && String(p.role || '').startsWith('harbinger of '))) p.role = null; }
  else if (sys === 'messenger') { had = !!a.messenger || p.title === 'messenger'; delete a.messenger; if (p.title === 'messenger') p.title = null; }
  else if (sys === 'honoured') { had = !!a.honoured || p.role === 'honored one'; delete a.honoured; if (p.role === 'honored one') p.role = null; }
  if (!had) throw Error(`${p.name} does not hold the ${SYSTEMS[sys]?.label || sys} title.`);
  // Progression (p.pw) is intentionally kept dormant so a re-appointment restores it.
  logChange({ actor, action: 'revoke', target: t, system: sys, note: '' });
  return p;
}
export function setHonouredMode(actor, mode) {
  creatorOnly(actor);
  if (!['limitless', 'original'].includes(mode)) throw Error('Choose: limitless (Six Eyes & Limitless inspired) or original');
  G.db.config ||= {}; const prev = G.db.config.honouredMode || null; G.db.config.honouredMode = mode;
  logChange({ actor, action: 'config', target: null, system: 'honoured', note: `ability direction ${prev || 'unset'} -> ${mode}` });
}
export const recentLog = (n = 15, target) => authorityState().log.filter(e => !target || e.target === target).slice(-n);
