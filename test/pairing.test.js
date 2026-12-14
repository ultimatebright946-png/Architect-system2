import assert from 'node:assert/strict';
import { resetUnlinked, pairingHandler } from '../src/pairing.js';
const asked = [], state = {};
const sock = { requestPairingCode: async n => { asked.push(n); return 'ABCD1234'; } };

// off unless PAIRING_NUMBER is set
delete process.env.PAIRING_NUMBER;
await pairingHandler(sock, {}, state)({ qr: 'x' });
assert.equal(asked.length, 0);

process.env.PAIRING_NUMBER = '+234 800 000 0000';
const half = { me: { id: 'x' }, pairingCode: 'OLD' };
resetUnlinked(half);
assert.deepEqual(half, {});
const linked = { me: { id: 'x' }, account: {} };
resetUnlinked(linked);
assert(linked.me, 'linked session untouched');

const h = pairingHandler(sock, {}, state);
await h({ qr: 'a' }); await h({ qr: 'b' });
assert.deepEqual(asked, ['2348000000000']);
assert.equal(state.code, 'ABCD-1234');
await h({ connection: 'open' });
assert.equal(state.code, null);
await pairingHandler(sock, linked, state)({ qr: 'c' });
assert.equal(asked.length, 1, 'no code for a linked bot');

// Some Baileys builds enter connecting without first emitting a QR update.
const connectingState = {};
await pairingHandler(sock, {}, connectingState)({ connection: 'connecting' });
assert.equal(asked.length, 2, 'pairing code is requested on connecting');
assert.equal(connectingState.code, 'ABCD-1234');
console.log('pairing code tests passed');
