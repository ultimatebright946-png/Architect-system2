// Menu builder. Every command listed here is verified by tests to reach a real handler (test.js "menu accuracy").
// Keeps the original box-drawing style and small-caps headings; splits into several messages for WhatsApp limits.
import * as G from './game.js';
import * as PW from './powers.js';
import { SYSTEM_COMMANDS, CREATOR_COMMANDS } from './powercmds.js';

const SC = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
export const smallCaps = t => String(t).toLowerCase().replace(/[a-z]/g, c => SC[c]);
const w = s => s.split(' ').filter(Boolean);
const sysCmds = (sys, ...skip) => SYSTEM_COMMANDS[sys].filter(c => !skip.some(s => c.endsWith(s)));

// kind: system | entity | creator | admin | normal. `entity` sections belong to {sys,eid}.
const S = [];
const add = (key, title, cmds, extra = {}) => S.push({ key, title, cmds, kind: 'normal', ...extra });
add('main', 'ᴍᴀɪɴ sʏsᴛᴇᴍ', w('menu help ping alive uptime version owner website support link myid gcid afk register creator architect whoami guide howto rps rate'));
add('profile', 'ᴘʟᴀʏᴇʀ ᴘʀᴏғɪʟᴇ', w('hunter profile stats exp rank skillcheck achievements balance bal transactions titles hierarchy title settitle country setcountry nationalboard gender'));
add('progression', 'ᴘʟᴀʏᴇʀ ᴘʀᴏɢʀᴇssɪᴏɴ', w('daily weekly claim work lb hunterboard pathways pathway choosepath pathstatus pathskills pathlevel pathleaderboard affinity affinities setaffinity class classes race upgradeskill allocate mana rest power news'));
const pub = { monarch: ['monarchs', 'monarchinfo', 'monarchskills'], harbinger: ['harbingers', 'harbingerinfo', 'harbingerskills'], ruler: ['rulers', 'rulerinfo', 'rulerskills'], messenger: ['messengers', 'messengerinfo', 'messengerskills'], honoured: ['honouredone', 'honouredones', 'honouredinfo', 'honouredskills'] };
const core = sys => SYSTEM_COMMANDS[sys].filter(c => !/(awaken|evolution|missions|claim|domain|duel|path|skill$)/.test(c));
const sysTitle = { monarch: 'ᴍᴏɴᴀʀᴄʜ sʏsᴛᴇᴍ', harbinger: 'ʜᴀʀʙɪɴɢᴇʀ sʏsᴛᴇᴍ', messenger: 'ᴍᴇssᴇɴɢᴇʀ sᴜᴘʀᴇᴍᴀᴄʏ sʏsᴛᴇᴍ', honoured: 'ʜᴏɴᴏᴜʀᴇᴅ ᴏɴᴇ sʏsᴛᴇᴍ', ruler: 'ʀᴜʟᴇʀ sʏsᴛᴇᴍ' };
const order = ['monarch', 'harbinger', 'messenger', 'honoured', 'ruler'];
const systemSection = sys => add(sys, sysTitle[sys], [...core(sys), ...(sys === 'messenger' ? ['messengerpath', 'messengerduel', 'messengerannounce'] : []), ...(sys === 'honoured' ? ['honouredskill'] : []), ...(sys === 'monarch' ? [] : []), ...(SYSTEM_COMMANDS[sys].includes(sys + 'skill') ? [] : [])].filter((c, i, a) => a.indexOf(c) === i), { kind: 'system', sys, public: pub[sys] });
const entitySections = sys => {
  for (const e of PW.entityList(sys)) {
    const ids = [...(sys === 'monarch' ? [e.id] : []), ...e.skills.map(s => s.id), e.ultimate.id];
    if (sys === 'honoured') continue;
    add(`${sys}:${e.id}`, smallCaps(`${e.name} — ${e.title}`).slice(0, 60), ids, { kind: 'entity', sys, eid: e.id, aliases: [e.id, e.name.toLowerCase()] });
  }
};
systemSection('monarch'); entitySections('monarch');
systemSection('harbinger'); entitySections('harbinger');
systemSection('messenger'); entitySections('messenger');
systemSection('honoured');
systemSection('ruler'); entitySections('ruler');
add('combat', 'ᴄᴏᴍʙᴀᴛ sʏsᴛᴇᴍ', w('fight pvp pvp4 p p4 ffa pvpstats pvprecord pvplb pvptop duel accept decline forfeit retreat fightstatus punch kick slash charge counter ultimate finish parry dodge block dungeons dungeon enter raid survival tower explore gates'));
add('skills', 'sᴋɪʟʟs ᴀɴᴅ ᴀʙɪʟɪᴛɪᴇs', w('skills skill domain'));
add('awakening', 'ᴀᴡᴀᴋᴇɴɪɴɢ ᴀɴᴅ ᴇᴠᴏʟᴜᴛɪᴏɴ', ['awaken', ...order.flatMap(s => SYSTEM_COMMANDS[s].filter(c => /(awaken|evolution|domain)$/.test(c)))], { kind: 'mixed' });
add('missions', 'ᴍɪssɪᴏɴs ᴀɴᴅ ǫᴜᴇsᴛs', ['quests', 'dailyquest', ...order.flatMap(s => SYSTEM_COMMANDS[s].filter(c => /(missions|claim)$/.test(c)))], { kind: 'mixed' });
add('guild', 'ɢᴜɪʟᴅ sʏsᴛᴇᴍ', w('createguild guilds joinguild leaveguild guild guildinfo glb guildtop guilddonate guildbank guildwithdraw guildkick guildwar'));
add('inventory', 'ɪɴᴠᴇɴᴛᴏʀʏ ᴀɴᴅ ᴇǫᴜɪᴘᴍᴇɴᴛ', w('inventory equipment weapons buyweapon equipweapon sellweapon shop buyitem use minerals dig sell forge gear artifacts unequip card viewonce cards collection cardinfo upgradecard givecard cardtop sellcard'));
add('admin', 'ᴀᴅᴍɪɴɪsᴛʀᴀᴛɪᴏɴ', w('tagall everyone hidetag mute unmute kick add promote gdemote open close glink infogc warn warnings antilink welcome setwelcome stopannounce regannounce'), { kind: 'admin' });
add('creator', 'ᴄʀᴇᴀᴛᴏʀ ᴄᴏᴍᴍᴀɴᴅs', [...CREATOR_COMMANDS, ...w('giveall setall appoint demote status setrace setclass setpathway grantskill revokeskill givebtg grant revoke pathreset setmarshal setqueen setelite sethonored setgrandmarshal removequeen dismissmarshal exile pardon ban unban revive addxp addmoney setlevel grantpower heal godmode removexp removeyul mod unmod modlist announce broadcast saveall dbstatus backup resetworld shutdown control monitor grantmana possesslog approve out')], { kind: 'creator' });
add('economy', 'ᴏᴛʜᴇʀ — ᴇᴄᴏɴᴏᴍʏ ᴀɴᴅ ᴀʀᴍʏ', w('referral refer referrals referralleaderboard bank deposit withdraw give buy loan repay debt farm mine fish hunt adoptpet pet feedpet pokemon army xm armywar armyboard miners collect rob buydungeon wat map travel'));
add('games', 'ᴏᴛʜᴇʀ — ɢᴀᴍᴇs', w('quiz memory gate boss guess a answer chips coinflip dice slots gdice roulette wheel crash highlow scratch lottery horserace chiplb blackjack hit stand double higher lower poker minigames shadowreflex tap runememory dungeonquiz gateescape manasequence bossquiz dailychallenge minigamelb wordle riddle riddleanswer'));
add('fun', 'ᴏᴛʜᴇʀ — ғᴜɴ ᴀɴᴅ ᴜᴛɪʟɪᴛʏ', w('sm ai ask sticker roll flip 8ball pick joke fact quote lore ship calc slap pat poke bonk yeet highfive wave bite feed hug tickle sigma alpha beta npc baddie cute smart dumb lucky unlucky aura rizz simp delulu downbad gay les trans straight  truth dare wouldyourather compliment motivate choose reverse mock countdown time weather pfp toimage character lgbtqinfo'));
export const SECTIONS = S;
export const ALL_COMMANDS = [...new Set(S.flatMap(x => x.cmds))];
export const TOTAL = ALL_COMMANDS.length;

const sysOfCmd = c => Object.keys(SYSTEM_COMMANDS).find(s => SYSTEM_COMMANDS[s].includes(c));
const box = (title, cmds) => `╭━━〔 ${title} 〕━━┈⊷\n${cmds.map(c => '┃ ✠ .' + c).join('\n')}\n╰━━━━━━━━━━━━┈⊷`;

export function visibleSections(p, { owner = false, admin = false } = {}) {
  const held = new Map(PW.entitlements(p).map(e => [e.sys, e]));
  const out = [];
  for (const sec of S) {
    let cmds = sec.cmds;
    if (sec.kind === 'creator') { if (!owner) continue; }
    else if (sec.kind === 'admin') { if (!owner && !admin) continue; }
    else if (sec.kind === 'entity') { const h = held.get(sec.sys); if (!owner && !(h && h.entity?.id === sec.eid)) continue; }
    else if (sec.kind === 'system') { if (!owner && !held.has(sec.sys)) cmds = sec.public; }
    else if (sec.kind === 'mixed') cmds = cmds.filter(c => { const s = sysOfCmd(c); return !s || owner || held.has(s); });
    if (cmds.length) out.push({ ...sec, cmds });
  }
  return out;
}
const chunk = (blocks, max = 3000) => { const out = []; let cur = ''; for (const b of blocks) { if (cur && cur.length + b.length + 2 > max) { out.push(cur); cur = ''; } cur += (cur ? '\n\n' : '') + b; } if (cur) out.push(cur); return out; };
const FOOT = '📢 WhatsApp Channel: https://whatsapp.com/channel/0029Vb9Ow5z2ER6fK2FPwD2V\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ a.o.s | Byroxia-ᴀᴍ';

// Returns an array of WhatsApp text messages.
export function menuMessages(p, opt = {}) {
  const arg = String(opt.arg || '').trim().toLowerCase();
  if (arg === 'list') return [`🔎 *MENU SECTIONS*\n${S.filter(s => s.kind !== 'creator' || opt.owner).map(s => `• ${s.key}`).join('\n')}\n\nUse .menu <section>, e.g. .menu monarch, .menu rakan, .menu messenger:divine`];
  let secs;
  if (!arg) secs = visibleSections(p, opt);
  else if (arg === 'all') secs = S.filter(s => (s.kind !== 'creator' || opt.owner) && (s.kind !== 'admin' || opt.owner || opt.admin));
  else {
    secs = S.filter(s => s.key === arg || s.key.startsWith(arg + ':') || s.aliases?.includes(arg) || (s.key.split(':')[1] === arg));
    secs = secs.filter(s => s.kind !== 'creator' || opt.owner);
    if (!secs.length) return [`No section called "${arg}". Use .menu list`];
  }
  const held = new Set(PW.entitlements(p).map(e => `${e.sys}:${e.entity?.id}`));
  const blocks = secs.map(s => box(s.title, s.cmds) + (s.kind === 'entity' && arg && !opt.owner && !held.has(`${s.sys}:${s.eid}`) ? '\n🔒 Locked: you do not hold this identity.' : ''));
  if (!arg) {
    const first = blocks.findIndex((_, i) => secs[i].kind === 'system');
    const hint = `🔎 Browse authority catalogues: .menu monarch · .menu harbinger · .menu messenger · .menu honoured · .menu ruler\nIndividual sections: ${PW.entityList('monarch').map(e => '.menu ' + e.id).join(' ')}\n.menu list shows every section.`;
    blocks.push(hint);
    void first;
  }
  const msgs = chunk(blocks);
  msgs[msgs.length - 1] += '\n\n' + FOOT;
  return msgs;
}
export const MENU = S.map(s => box(s.title, s.cmds)).join('\n\n') + '\n\n' + FOOT; // complete catalogue (used by tests)

export const header = (p, up) => {
  const hp = G.power(p) * 5, mp = p.mana ?? 0, maxMp = p.maxMana ?? 100;
  const pet = typeof p.pet === 'string' ? p.pet : p.pet?.name, zone = p.zone || 'Hunter Association Hall', version = process.env.BOT_VERSION || '30.1.0';
  const auth = PW.titleLabels(p).join(' + ');
  const h = `╭━━〔 ⚔️ ᴀʀᴄʜɪᴛᴇᴄᴛ sʏsᴛᴇᴍ 〕━━┈⊷
┃ ✫ 👋 ʜᴇʟʟᴏ: ${p.name}
┃ ✫ 👑 ᴏᴡɴᴇʀ: System Owner
┃ ✫ ⚡ sᴛᴀᴛᴜs: Online 🟢
┃ ✫ ⏱️ ᴜᴘᴛɪᴍᴇ: ${Math.floor(up / 3600)}h ${Math.floor(up / 60) % 60}m
┃ ✫ 🔰 ᴘʀᴇғɪx: .
┃ ✫ 📦 ᴠᴇʀsɪᴏɴ: ${version}
┃ ✫ 📚 ᴛᴏᴛᴀʟ ᴄᴏᴍᴍᴀɴᴅs: ${TOTAL}
┃ ✫ 🔐 ᴍᴏᴅᴇ: ${process.env.BOT_MODE || 'PUBLIC'}
┃ ✫ 🌑 ʀᴀᴄᴇ: ${p.race || '—'}
┃ ✫ 🩸 ᴄʟᴀss: ${p.class || '—'}
┃ ✫ 🎖️ ʀᴀɴᴋ: ${G.rank(p)}
┃ ✫ 🏅 ʟᴇᴠᴇʟ: ${p.level}
┃ ✫ ✨ ᴀғғɪɴɪᴛʏ: ${p.affinity || 'None'}
┃ ✫ 🐺 ᴘᴇᴛ: ${pet || 'None'}
┃ ✫ 🪙 ʙᴛɢ: ${(p.btg || 0).toLocaleString()}
┃ ✫ 🌍 ᴢᴏɴᴇ: ${zone}
╰━━━━━━━━━━━━┈⊷

▣ ⚙️ ʙᴏᴛ sᴛᴀᴛs ▣
✠ 🧠 ᴘᴏᴡᴇʀ: ${G.power(p).toLocaleString()}
▣ 📊 sʏsᴛᴇᴍ ▣
ʜᴘ「⚕️」◉▷ ${hp.toLocaleString()}
ᴍᴘ「💠」◉▷ ${mp}/${maxMp}
✨ xᴘ: ${p.xp || 0} / ${G.need(p.level)}
${G.bar(p)}`;
  return h.length > 1000 ? h.replace(/\n┃ ✫ 🐺[^\n]*/, '').replace(/\n┃ ✫ 🌍[^\n]*/, '') : h;
};
void auth_unused;
function auth_unused() {}
