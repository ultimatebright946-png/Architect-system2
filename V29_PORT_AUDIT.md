# v29 reference audit and v30.2 fixes

## Applied
- Corrected `PAIRING_NUMBER` normalization in `src/pairing.js`: the old regex matched a literal `\\D` rather than stripping non-digits. This caused formatted numbers such as `+234 800 000 0000` to be passed unchanged to Baileys.
- Updated the Baileys dependency pin to `7.2.1`, matching the working v29 reference.
- Removed the explicit Web-version resolver/override and now lets the maintained Baileys release select its bundled WhatsApp Web revision, matching v29's socket setup.
- Added `.sm`, `.gay`, `.les`, and `.trans` commands. They resolve a tagged/replied target (or the sender), use the target's WhatsApp profile photo when available, and send anime artwork.
- Removed `.meteron` and `.meteroff` toggles. Pride meter commands remain available without an opt-in toggle.
- Added 13 anime art files from the v29 archive under `public/anime/`.

## Verification
- `npm test` passed in the available local test environment, including syntax checks, game/authority/menu tests, AI tests, and pairing tests.
- Note: the local `node_modules` available during testing contained the old Baileys package; the project manifest is pinned to 7.2.1 for deployment. A clean dependency install against 7.2.1 should be performed in the deployment build.

## Porting note
The v29 and v30.2 projects have different game/data architectures. The v30.2 menu already validates 623 command entries against its own handlers. A blind copy of v29 handlers would call incompatible database and player APIs, so this package does not claim a full mechanical transplant of every v29 command. The v29 source was used as the compatibility and behavior reference.
