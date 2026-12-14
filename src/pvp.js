// PvP in the style of the V3 card vault: ANYONE can type .pvp in a group to open a lobby, anyone can join with .pvp,
// 2-4 fighters, free-for-all, last one standing wins. Turns go round by power. Every move runs through the real combat
// engine (game.act) so damage, statuses, cooldowns, skills and authority powers behave exactly like a normal fight.
//
//   .pvp                  open a lobby (or join the one that is open)
//   .pvp @user / reply    challenge one person (a 1v1 duel that starts the moment they accept)
//   .pvp start | leave | cancel | status | forfeit | help
//   .p <action> [target#] take your turn (also .p4, or just the action: .punch 2, .skill 3 2, .block)
//   .accept / .decline    answer a challenge
import * as G from './game.js';
import * as C from './combat.js';
import * as P from './pathways.js';
import * as UI from './play.js';
import {skillOf, MOVES} from './moves.js';

const lobbies = new Map(), games = new Map(), byUser = new Map();   // chat -> lobby / game, userId -> chat
const LOBBY_TTL = 5 * 60000, TURN_MS = 90000, AUTO_START_MS = 30000, MAX = 4, MIN = 2, MAX_MISSES = 2;
export const hooks = {notify: null};   // set by bot.js: (chat, text, mentions) => void

const ALIAS = {guard: 'block', dodge: 'block', parry: 'block', jump: 'block', defend: 'block', atk: 'punch', attack: 'punch', hit: 'punch', ult: 'ultimate'};
const TYPED = Object.keys(MOVES);                         // punch kick slash counter charge finish ultimate
export const ACTIONS = [...TYPED, 'skill', 'block'];
export const ACTION_WORDS = new Set([...ACTIONS, ...Object.keys(ALIAS)]);
const num = id => String(id).split('@')[0], tag = id => '@' + num(id);
const notify = (chat, text, mentions = []) => { try { hooks.notify?.(chat, text, mentions); } catch {} };
const R = (ok, text, mentions = []) => ({ok, text, mentions});

function expire() {
  const now = Date.now();
  for (const [chat, l] of lobbies) if (now - l.t > LOBBY_TTL) drop(chat, l);
  for (const [chat, g] of games) if (now - g.t > 15 * 60000) { clearTimeout(g.timer); g.users.forEach(u => byUser.delete(u.id)); games.delete(chat); }
}
function drop(chat, l) { clearTimeout(l.timer); l.players.forEach(u => byUser.delete(u.id)); lobbies.delete(chat); }

export const inGame = (chat, id) => !!games.get(chat)?.users.some(u => u.id === id);
export const busyChat = chat => games.has(chat);
export const turnOf = chat => { const g = games.get(chat); return g && !g.done ? userOf(g, cur(g)).id : null; };

const lobbyText = l => '⚔️ *PVP LOBBY*' + (l.target ? ' · duel' : '') + '\n\n' +
  l.players.map((u, i) => `${i + 1}. ${u.name} · Lv ${u.level} · ⚡${G.power(u).toLocaleString()}${i === 0 ? ' 👑 host' : ''}`).join('\n') +
  `\n\nPlayers: ${l.players.length}/${l.target ? 2 : MAX}` +
  (l.target ? `\n${tag(l.target)}, type *.pvp* (or *.accept*) to fight, *.decline* to refuse.`
    : `\nAnyone can join with *.pvp* · leave: *.pvp leave*\n` + (l.players.length >= MIN ? `Host: *.pvp start* to begin now${l.timer ? ' (auto-starts in 30s)' : ''}.` : `Needs ${MIN - l.players.length} more to be startable (${MAX} starts by itself).`));

function check(p, chat) {
  if (p.status) return `You are ${String(p.status).toUpperCase()} and cannot fight.`;
  if (games.has(chat)) return '⚔️ A PvP fight is already running here. Watch it with *.pvp status*.';
  const other = byUser.get(p.id); if (other && other !== chat) return '❌ You are already in a PvP lobby or fight in another chat.';
  return null;
}

// opts.targets = array of player objects who were tagged / replied to.
export function open(p, chat, opts = {}) {
  expire();
  const bad = check(p, chat); if (bad) return R(false, bad);
  const foes = (opts.targets || []).filter(t => t.id !== p.id);
  let l = lobbies.get(chat);
  if (l) {
    if (l.players.some(u => u.id === p.id)) return R(false, 'You are already in the lobby.\n\n' + lobbyText(l), l.players.map(u => u.id));
    if (l.target && l.target.id !== p.id) return R(false, `🔒 That lobby is a private duel for ${tag(l.target.id)}. Open your own after it ends.`, [l.target.id]);
    if (l.players.length >= (l.target ? 2 : MAX)) return R(false, 'The lobby is full.');
    l.players.push(p); l.t = Date.now(); byUser.set(p.id, chat);
    if (l.target || l.players.length >= MAX) return begin(chat);
    if (l.players.length >= MIN && !l.timer) {
      l.timer = setTimeout(() => { const cur = lobbies.get(chat); if (cur === l && l.players.length >= MIN) { const r = begin(chat); notify(chat, r.text, r.mentions); } }, AUTO_START_MS);
    }
    return R(true, lobbyText(l), l.players.map(u => u.id));
  }
  l = {chat, host: p.id, players: [p], t: Date.now(), target: foes[0] || null, timer: null};
  lobbies.set(chat, l); byUser.set(p.id, chat);
  if (l.target) {
    if (l.target.status) { drop(chat, l); return R(false, `${l.target.name} cannot fight right now.`); }
    return R(true, '⚔️ *DUEL CHALLENGE*\n\n' + `${p.name} · Lv ${p.level} · ⚡${G.power(p).toLocaleString()}\nᴠs\n${l.target.name} · Lv ${l.target.level} · ⚡${G.power(l.target).toLocaleString()}\n\n${tag(l.target.id)}, type *.pvp* or *.accept* to fight, *.decline* to refuse (5 min).`, [l.target.id, p.id]);
  }
  return R(true, lobbyText(l) + '\n\n_Anyone in this group can join by typing *.pvp*_', [p.id]);
}
export function accept(p, chat) {
  const l = lobbies.get(chat);
  if (!l?.target || l.target.id !== p.id) return R(false, 'No challenge waiting for you here.');
  return open(p, chat);
}
export function decline(p, chat) {
  const l = lobbies.get(chat);
  if (!l?.target || l.target.id !== p.id) return R(false, 'No challenge waiting for you here.');
  const host = l.players[0]; drop(chat, l); return R(true, `🚫 ${p.name} declined the duel.`, [host.id]);
}
export function leave(p, chat) {
  const l = lobbies.get(chat); if (!l || !l.players.some(u => u.id === p.id)) return R(false, 'You are not in a lobby here.');
  l.players = l.players.filter(u => u.id !== p.id); byUser.delete(p.id);
  if (!l.players.length) { drop(chat, l); return R(true, 'Lobby closed.'); }
  if (l.host === p.id) l.host = l.players[0].id;
  if (l.players.length < MIN) { clearTimeout(l.timer); l.timer = null; }
  return R(true, lobbyText(l), l.players.map(u => u.id));
}
export function cancel(p, chat, force = false) {
  const l = lobbies.get(chat); if (!l) return R(false, 'No lobby to cancel.');
  if (l.host !== p.id && !force) return R(false, 'Only the host (or an admin) can cancel.');
  drop(chat, l); return R(true, '🚫 Lobby cancelled.');
}
export function start(p, chat) {
  const l = lobbies.get(chat); if (!l) return R(false, 'No lobby here. Open one with *.pvp*.');
  if (l.host !== p.id) return R(false, 'Only the host can start early.');
  if (l.players.length < MIN) return R(false, `You need at least ${MIN} players.`);
  return begin(chat);
}

const cur = g => g.p[g.order[g.turn % g.order.length]];
const alive = g => g.p.filter(f => f.hp > 0);
const userOf = (g, f) => g.users[f.slot - 1];

function fighter(p, slot) {
  const hp = G.power(p) * 5;
  const u = C.initUnit({p, t: slot, hp, max: hp, mana: p.mana, guard: false, effects: {}}, G.PW.battleMods(p));
  u.slot = slot + 1; return u;
}
function begin(chat) {
  const l = lobbies.get(chat); if (!l) return R(false, 'No lobby here.');
  clearTimeout(l.timer); lobbies.delete(chat);
  const fs = l.players.map((p, i) => fighter(p, i));
  const order = fs.map((_, i) => i).sort((a, b) => G.power(fs[b].p) - G.power(fs[a].p));
  const g = {chat, users: l.players, p: fs, order, turn: 0, n: 1, log: [`🔔 The fight begins! ${fs[order[0]].p.name} is the strongest and moves first.`], out: [], done: false, t: Date.now(), timer: null, miss: {}};
  games.set(chat, g); arm(g);
  return R(true, render(g), g.users.map(u => u.id));
}
function arm(g) {
  clearTimeout(g.timer); const who = cur(g), mark = g.n + ':' + g.turn;
  g.timer = setTimeout(() => {
    if (g.done || games.get(g.chat) !== g || g.n + ':' + g.turn !== mark) return;
    const u = userOf(g, who); g.miss[u.id] = (g.miss[u.id] || 0) + 1;
    g.log = [`⏰ *${who.p.name}* took too long and loses the turn.`];
    if (g.miss[u.id] >= MAX_MISSES) { who.hp = 0; g.out.push(g.p.indexOf(who)); g.log.push(`🏳️ *${who.p.name}* was away twice and is out.`); }
    advance(g); notify(g.chat, render(g), g.done ? g.users.map(x => x.id) : [userOf(g, cur(g)).id]);
    if (!g.done) arm(g);
  }, TURN_MS);
}
function advance(g) {
  if (alive(g).length <= 1) return finish(g);
  let guard = 0; do { g.turn++; guard++; if (g.turn % g.order.length === 0) g.n++; } while (cur(g).hp <= 0 && guard < 10);
}
function finish(g) {
  g.done = true; clearTimeout(g.timer);
  const win = alive(g)[0] || null, n = g.p.length;
  const place = (win ? [win] : []).concat(g.out.slice().reverse().map(i => g.p[i])).filter((f, i, a) => a.indexOf(f) === i);
  for (const f of g.p) if (!place.includes(f)) place.push(f);
  const lvlAvg = Math.round(g.p.reduce((s, f) => s + (f.p.level || 1), 0) / n), lines = [];
  place.forEach((f, i) => {
    const p = f.p, btg = i === 0 ? 200 + 100 * (n - 2) : i === 1 && n > 2 ? 60 : 0, xp = Math.round((60 + lvlAvg * 5) * (i === 0 ? 1 : i === 1 ? 0.5 : 0.2));
    try {
      if (i === 0) { p.wins = (Number(p.wins) || 0) + 1; p.pvpWins = (Number(p.pvpWins) || 0) + 1; }
      else p.losses = (Number(p.losses) || 0) + 1;
      p.pvpPlayed = (Number(p.pvpPlayed) || 0) + 1;
      if (btg) G.creditBTG(p, btg, 'pvp #' + (i + 1));
      const before = p.level; G.addXp(p, xp); if (p.pathway) P.addPathXP(p, i === 0 ? 50 : 20);
      if (i === 0) G.PW.onVictory(p, {foeLevel: Math.max(1, ...g.p.filter(x => x !== f).map(x => x.p.level || 1)), pvp: true});
      lines.push(`${['🥇', '🥈', '🥉', '4️⃣'][i]} *${p.name}*: +${xp} XP${btg ? `, +${btg} BTG` : ''}${p.level > before ? ' · LEVEL UP!' : ''}`);
    } catch (e) { lines.push(`${['🥇', '🥈', '🥉', '4️⃣'][i]} *${p.name}*`); }
  });
  g.winner = win; g.final = lines.join('\n');
  g.users.forEach(u => byUser.delete(u.id)); games.delete(g.chat);
}

const bar = f => `❤️ ${UI.meter(f.hp, f.max)} ${Math.max(0, Math.round(f.hp)).toLocaleString()}/${f.max.toLocaleString()}  💠 ${Math.floor(f.mana)}`;
export function render(g) {
  const logs = g.log.filter(Boolean).slice(-6).join('\n');
  const head = `⚔️ *PVP* · round ${g.n}${logs ? '\n' + logs : ''}\n\n`;
  const board = g.p.map(f => `${f.hp > 0 ? '🧑' : '💀'} [${f.slot}] *${f.p.name}* Lv${f.p.level}\n   ${bar(f)}`).join('\n');
  if (g.done) return head + board + '\n\n🏆 ' + (g.winner ? `*${g.winner.p.name}* is the last one standing!` : 'Nobody survived.') + '\n\n' + g.final;
  const me = cur(g), mine = userOf(g, me);
  if (alive(g).length === 2) {          // 1v1: same numbered move menu as a normal fight
    const menu = UI.moves(me, G.SKILLS(me.p)).map(o => { const s = o.s, cost = Math.max(0, Math.ceil(s[3] * (1 - (me.p.pathwayManaEfficiencyPct || 0) / 100))); const cd = me.cool?.[s[0]] || 0; return `*${o.n}* ${s[0]}${cost ? ` (${cost} ᴍᴘ)` : ''}${cd > 0 ? ` ⏳${cd}` : ''}`; });
    return head + board + `\n\n▶️ ${tag(mine.id)}, your move:\n${menu.join('\n')}\n*0* 🛡️ Block (+20 ᴍᴘ)\n\n_Reply with a number · .forfeit to quit_`;
  }
  return head + board + `\n\n▶️ Turn: ${tag(mine.id)}\n_.p <punch|kick|slash|counter|charge|finish|ultimate> <target#> · .p skill <n> <target#> · .p block · .pvp forfeit_`;
}

function pickTarget(g, me, arg) {
  const foes = alive(g).filter(f => f !== me);
  if (/^[1-4]$/.test(String(arg || ''))) {
    const f = g.p[Number(arg) - 1];
    if (!f || f === me) return {err: 'You cannot target yourself. Pick another number.'};
    if (f.hp <= 0) return {err: f.p.name + ' is already out.'};
    return {f};
  }
  if (foes.length === 1) return {f: foes[0]};
  return {err: 'Pick a target number: ' + foes.map(f => `[${f.slot}] ${f.p.name}`).join(', ')};
}

// action: punch|kick|slash|...|skill|block ; args: remaining words (skill number and/or target number)
export function act(p, chat, rawAction, args = []) {
  const g = games.get(chat);
  if (!g || !g.users.some(u => u.id === p.id)) return R(false, 'You are not in a PvP fight here. Open one with *.pvp*.');
  let action = String(rawAction || '').toLowerCase(); action = ALIAS[action] || action;
  if (!ACTIONS.includes(action)) return R(false, '❌ Actions: ' + ACTIONS.join(', ') + ' (guard = block)');
  const me = cur(g); if (userOf(g, me).id !== p.id) return R(false, `⏳ It is not your turn. It is *${me.p.name}*'s.`);
  args = [...args]; let tArg = null, n;
  if (action === 'skill') {
    if (args.length > 1 && /^[1-4]$/.test(args[args.length - 1])) tArg = args.pop();
    n = Number(args[0]); if (!Number.isInteger(n) || n < 1) return R(false, 'Use: .p skill <skill number> [target#]. See .skills');
  } else if (action === 'block') n = 0;
  else { n = skillOf(action); tArg = args[0]; }
  let foe;
  if (action === 'block') foe = alive(g).find(f => f !== me);
  else { const t = pickTarget(g, me, tArg); if (t.err) return R(false, '❌ ' + t.err); foe = t.f; }
  // Run the real engine on a two-unit view of the fight; hp/mana/cooldowns/statuses mutate the real fighters.
  const view = {list: [me, foe], turn: 0, at: Date.now(), domain: g.domain || null, log: []};
  const keep = [me.t, foe.t]; me.t = 0; foe.t = 1;
  let r;
  try { r = G.act(view, n); }
  catch (e) { return R(false, '❌ ' + e.message); }
  finally { me.t = keep[0]; foe.t = keep[1]; g.domain = view.domain; }
  g.miss[p.id] = 0; g.log = [r.text];
  g.p.forEach((f, i) => { if (f.hp <= 0 && !g.out.includes(i)) { g.out.push(i); g.log.push(`💀 *${f.p.name}* is out of the fight!`); } });
  g.t = Date.now(); advance(g); if (!g.done) arm(g);
  return R(true, render(g), g.done ? g.users.map(u => u.id) : [userOf(g, cur(g)).id]);
}
// "reply with a number" support for 1v1 fights: 0 = block, n = move number from the menu.
export function quick(p, chat, text) {
  const g = games.get(chat); if (!g || g.done || alive(g).length !== 2) return null;
  const me = cur(g); if (userOf(g, me).id !== p.id || !/^\d{1,2}$/.test(text)) return null;
  const k = Number(text); if (k === 0) return act(p, chat, 'block');
  const o = UI.moves(me, G.SKILLS(me.p)).find(x => x.n === k); if (!o) return null;
  const foe = alive(g).find(f => f !== me);
  return typeof o.use === 'number' ? act(p, chat, 'skill', [String(o.use), String(foe.slot)]) : act(p, chat, o.s[0], [String(foe.slot)]);
}

export function forfeit(p, chat) {
  const g = games.get(chat);
  if (!g || !g.users.some(u => u.id === p.id)) {
    const l = lobbies.get(chat); if (l?.players.some(u => u.id === p.id)) return leave(p, chat);
    return R(false, 'You are not in a PvP fight here.');
  }
  const f = g.p.find(x => userOf(g, x).id === p.id), was = cur(g) === f;
  f.hp = 0; g.out.push(g.p.indexOf(f)); g.log = [`🏳️ *${f.p.name}* forfeits.`];
  if (alive(g).length <= 1) finish(g); else if (was) { advance(g); if (!g.done) arm(g); }
  return R(true, render(g), g.done ? g.users.map(u => u.id) : [userOf(g, cur(g)).id]);
}
export function status(chat) {
  expire(); const g = games.get(chat); if (g) return R(true, render(g), [userOf(g, cur(g)).id]);
  const l = lobbies.get(chat); if (l) return R(true, lobbyText(l), l.players.map(u => u.id));
  return R(false, 'No PvP here. Open one with *.pvp*.');
}
export const help = () => R(true, '⚔️ *PVP COMMANDS*\n\n*.pvp* — open a lobby, or join the open one (anyone can)\n*.pvp @user* — challenge one person to a duel\n*.pvp start* — host starts early (2-4 players)\n*.pvp leave* · *.pvp cancel* · *.pvp status* · *.pvp forfeit*\n*.accept* / *.decline* — answer a duel challenge\n\n*In a fight (your turn):*\n*.p punch 2* · *.p kick 3* · *.p slash 1* · *.p counter* · *.p charge* · *.p finish* · *.p ultimate*\n*.p skill <n> <target#>* — use a skill from .skills\n*.p block* — guard and gain mana\n1v1: just reply with the move number.\n\nWinner earns BTG + XP; 2nd place earns a share in 3-4 player fights.');
export const lobbyOf = chat => lobbies.get(chat);
export const _state = {lobbies, games, byUser};
