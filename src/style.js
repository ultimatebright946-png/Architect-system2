// .bal balance card and the WhatsApp channel "View channel" button.
import fs from 'fs';

export const CHANNEL_CODE = '0029Vb9Ow5z2ER6fK2FPwD2V';
export const CHANNEL_LINK = 'https://whatsapp.com/channel/' + CHANNEL_CODE;
export const CHANNEL_NAME = 'BYROXIA [Solo-Leveling]';
export const BANK_CAP = 32_000_000;
export const bankCap = p => p.bankCap || BANK_CAP;

const LINE = '━━━━━━━━━━━━━━━━━';
const mono = s => String(s)
  .replace(/\d/g, d => String.fromCodePoint(0x1D7F6 + +d))
  .replace(/[A-Z]/g, c => String.fromCodePoint(0x1D670 + c.charCodeAt(0) - 65));
const amount = n => mono(`${n.toLocaleString('en-US')} BTG`);
const compact = n => mono(`${new Intl.NumberFormat('en-US', { notation: 'compact' }).format(n)} BTG`);

export function balanceText(p) {
  const wallet = p.btg || 0, bank = p.bank || 0;
  return [
    '🎴 ACCOUNT BALANCE',
    LINE,
    `💰 𝗪𝗮𝗹𝗹𝗲𝘁: ⟦ ${amount(wallet)} ⟧`,
    `🏦 𝗕𝗮𝗻𝗸: ⟦ ${amount(bank)} ⟧`,
    `🌌 𝗠𝗮𝘅 𝗖𝗮𝗽𝗮𝗰𝗶𝘁𝘆: ⟦ ${compact(bankCap(p))} ⟧`,
    '',
    `💠 𝗧𝗼𝘁𝗮𝗹: ⟦ ${amount(wallet + bank)} ⟧`,
    LINE
  ].join('\n');
}

async function thumbnail(sock, id) {
  let image;
  try {
    const url = await sock.profilePictureUrl(id, 'image');
    if (url) {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) image = Buffer.from(await res.arrayBuffer());
    }
  } catch { /* hidden or missing profile picture */ }
  try {
    image ||= fs.readFileSync('public/menu.jpg');
    const { default: sharp } = await import('sharp');
    return await sharp(image).resize(200, 200, { fit: 'cover' }).jpeg({ quality: 70 }).toBuffer();
  } catch { return image; }
}

export async function sendBalance(sock, m, p) {
  return sock.sendMessage(m.key.remoteJid, {
    text: balanceText(p),
    contextInfo: {
      externalAdReply: {
        title: p.name, body: 'Balance', thumbnail: await thumbnail(sock, p.id),
        sourceUrl: CHANNEL_LINK, mediaType: 1, renderLargerThumbnail: false
      }
    }
  }, { quoted: m });
}

// The button needs the channel's internal ID (…@newsletter), not the invite link.
let looked;
export async function channelContext(sock, config) {
  let jid = process.env.CHANNEL_JID || config.channelJid;
  if (!jid && looked === undefined && typeof sock.newsletterMetadata === 'function') {
    try { looked = (await sock.newsletterMetadata('invite', CHANNEL_CODE))?.id || null; }
    catch (e) { console.error('[channel] lookup failed:', e.message); }
  }
  jid ||= looked;
  if (!jid) return null;
  return {
    isForwarded: true, forwardingScore: 1,
    forwardedNewsletterMessageInfo: { newsletterJid: jid, newsletterName: CHANNEL_NAME, serverMessageId: 1 }
  };
}

// When the Creator forwards a post from the channel to the bot, remember the channel ID.
export function learnChannel(message, config) {
  for (const part of Object.values(message || {})) {
    const info = part?.contextInfo?.forwardedNewsletterMessageInfo;
    if (info?.newsletterJid?.endsWith('@newsletter') &&
        String(info.newsletterName || '').normalize('NFKC').toLowerCase().includes('byroxia') &&
        config.channelJid !== info.newsletterJid) {
      config.channelJid = info.newsletterJid;
      return true;
    }
  }
  return false;
}
