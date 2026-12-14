// Drives the real bot router (src/bot.js handle) with a fake WhatsApp socket.
process.env.OWNERS ||= '1111111111';
export const OWNER = '1111111111@s.whatsapp.net';
const { handle } = await import('../src/bot.js');
export const G = await import('../src/game.js');
export function makeSock() {
  const out = [];
  const sock = { user: { id: 'bot@s.whatsapp.net' }, out,
    sendMessage: async (jid, content) => { out.push({ jid, ...content }); return { key: { id: 'k' + out.length } }; },
    sendPresenceUpdate: async () => {}, profilePictureUrl: async () => null,
    groupMetadata: async () => ({ subject: 'T', participants: [{ id: OWNER, admin: 'admin' }] }), groupLeave: async () => {}, groupFetchAllParticipating: async () => ({}),
    groupParticipantsUpdate: async () => {}, groupSettingUpdate: async () => {}, groupInviteCode: async () => 'x' };
  return sock;
}
let n = 0;
export async function run(sock, from, text, { mention, group = false } = {}) {
  const chat = group ? 'g1@g.us' : from;
  const m = { key: { remoteJid: chat, id: 'm' + ++n, fromMe: false, participant: group ? from : undefined }, pushName: 'Tester ' + from.split('@')[0],
    message: mention ? { extendedTextMessage: { text, contextInfo: { mentionedJid: [].concat(mention) } } } : { conversation: text } };
  const start = sock.out.length;
  let error = null;
  try { await handle(sock, m); } catch (e) { error = e; }
  return { texts: sock.out.slice(start).map(x => x.text || x.caption || '').filter(Boolean), error, raw: sock.out.slice(start) };
}
