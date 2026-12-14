// WhatsApp pairing-code login. Set PAIRING_NUMBER to the full international number
// without a leading plus or spaces. Leave it blank to use QR login.
export const pairingNumber = () => (process.env.PAIRING_NUMBER || '').replace(/\D/g, '');

export function resetUnlinked(creds) {
  // A half-finished pairing leaves `me` behind; Baileys then tries to log in and never shows a QR.
  if (creds.account || creds.registered) return;
  // Only clear stale unlinked fields; never erase a registered account.
  delete creds.me;
  delete creds.pairingCode;
}

export function pairingHandler(sock, creds, state) {
  let requested = false;
  let inFlight = false;
  return async ({ connection, qr }) => {
    state.lastEventAt = Date.now();
    if (qr) {
      state.qr = qr;
      state.status = 'qr_ready';
      state.stage = 'qr_received';
      state.error = null;
      console.log('[whatsapp] QR event received.');
    }
    if (connection === 'open') {
      state.qr = null;
      state.code = null;
      state.status = 'connected';
      state.stage = 'connected';
      state.error = null;
      return;
    }
    if (connection === 'close') {
      state.qr = null;
      state.code = null;
      state.status = 'disconnected';
      state.stage = 'connection_closed';
      return;
    }

    const number = pairingNumber();
    if (connection === 'connecting') {
      state.status = 'connecting';
      state.stage = 'whatsapp_handshake';
    }
    if ((!qr && connection !== 'connecting') || requested || inFlight || !number || creds.account) return;

    requested = true;
    inFlight = true;
    state.status = 'requesting_pairing_code';
    state.stage = 'requesting_pairing_code';
    state.error = null;
    console.log('[pairing] Requesting WhatsApp pairing code.');
    try {
      const code = await sock.requestPairingCode(number);
      if (!code) throw new Error('WhatsApp returned an empty pairing code.');
      state.code = String(code).replace(/-/g, '').match(/.{1,4}/g).join('-');
      state.qr = null;
      state.status = 'pairing_code_ready';
      state.stage = 'pairing_code_ready';
      console.log('[pairing] Pairing code generated successfully.');
    } catch (e) {
      requested = false;
      state.status = 'pairing_error';
      state.stage = 'pairing_error';
      state.error = e?.message || String(e);
      console.error('[pairing] Could not get a code:', state.error);
    } finally {
      inFlight = false;
    }
  };
}
