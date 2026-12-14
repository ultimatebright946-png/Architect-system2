import assert from 'node:assert/strict';
import { makeSock, run, G, OWNER } from './harness.js';
const user = '2222222222@s.whatsapp.net';
const sock = makeSock();
const plain = t => t.normalize('NFKC');

const p = G.player(user, 'Nagi');
p.dmWelcome = true; p.btg = 400000; p.bank = 500000;
for (const cmd of ['.bal', '.balance', '.bank']) {
  const r = await run(sock, user, cmd);
  assert.equal(r.error, null);
  const t = plain(r.texts[0]);
  for (const s of ['ACCOUNT BALANCE', 'Wallet: ⟦ 400,000 BTG', 'Bank: ⟦ 500,000 BTG', 'Max Capacity: ⟦ 32M BTG', 'Total: ⟦ 900,000 BTG']) assert(t.includes(s), s);
  assert.equal(r.raw[0].contextInfo.externalAdReply.body, 'Balance');
}

p.bank = 31999999;
assert.match((await run(sock, user, '.deposit 5')).error.message, /room for 1 BTG/);
assert.equal(p.btg, 400000);
assert.equal((await run(sock, user, '.deposit 1')).error, null);

let r = await run(sock, user, '.menu');
assert.equal(r.error, null);
assert(r.texts.some(t => t.includes('https://whatsapp.com/channel/0029Vb9Ow5z2ER6fK2FPwD2V')));
assert.equal(r.raw.length, 1, '.menu is one message');
assert(r.raw[0].image && r.raw[0].caption.includes('.bal') && r.raw[0].caption.includes('.lgbtqinfo'));

// only the Creator forwarding a BYROXIA post links the channel
const post = { conversation: '', extendedTextMessage: { text: 'hi', contextInfo: { forwardedNewsletterMessageInfo: { newsletterJid: '123@newsletter', newsletterName: '𝙱𝚈𝚁𝙾𝚇𝙸𝙰 [Solo-Leveling]' } } } };
const { handle } = await import('../src/bot.js');
await handle(sock, { key: { remoteJid: user, id: 'x1' }, message: post });
assert.equal(G.db.config.channelJid, undefined);
await handle(sock, { key: { remoteJid: OWNER, id: 'x2' }, message: post });
assert.equal(G.db.config.channelJid, '123@newsletter');

r = await run(sock, user, '.menu');
assert.equal(r.raw[0].contextInfo.forwardedNewsletterMessageInfo.newsletterJid, '123@newsletter');
assert(!r.texts.some(t => t.includes('View channel:')));
console.log('balance card, bank cap and View channel tests passed');

// Creator title spellings, and the Angel Monarch / Angel Harbinger
const t = '3333333333@s.whatsapp.net';
const q = G.player(t, 'Target'); q.dmWelcome = true;
for (const c of ['.sethonoredone', '.sethonouredone', '.sethonored', '.sethonoured']) {
  r = await run(sock, OWNER, c + ' @x', { mention: t });
  assert.equal(r.error, null, c); assert.match(r.texts.at(-1), /Honoured One/, c);
  await run(sock, OWNER, '.removehonoredone @x', { mention: t });
  assert(!q.authority?.honoured, c + ' removed');
}
r = await run(sock, user, '.sethonoredone @x', { mention: t });
assert.match(r.error?.message || r.texts.at(-1), /Creator only/); assert(!q.authority?.honoured);
for (const sys of ['monarch', 'harbinger']) {
  if (sys === 'harbinger') await run(sock, OWNER, '.removemonarch @x', { mention: t });
  r = await run(sock, OWNER, `.set${sys} @x angel`, { mention: t });
  assert.equal(r.error, null); assert.equal(q.authority[sys], 'angel');
  r = await run(sock, t, `.${sys}skills`);
  assert.equal(r.error, null); assert.match(r.texts.join(), sys === 'monarch' ? /halolance/ : /wingguard/);
}
console.log('title spellings and Angel titles passed');
