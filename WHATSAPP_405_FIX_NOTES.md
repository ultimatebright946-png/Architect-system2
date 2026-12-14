# WhatsApp 405 / QR / Pairing fix

This patch keeps the project on Baileys 6.7.24 and resolves the WhatsApp Web
client revision before creating the socket.

Changes:
- Prefer Baileys' `fetchLatestWaWebVersion()` live WhatsApp Web revision.
- Fall back to `fetchLatestBaileysVersion()` if the live lookup is unavailable.
- Log the selected version and its source in Render logs.
- Log the disconnect detail in addition to the status code.
- Back off for 30 seconds after HTTP 405 and resolve the version again on retry.
- Preserve the existing PostgreSQL auth state and pairing/QR handlers.

The 405 diagnosis is consistent with Baileys reports where WhatsApp rejects a
stale advertised Web client revision. A successful code build does not guarantee
a successful live WhatsApp login; verify the new Render logs after deployment.


## Compatibility and command updates
- Updated `@whiskeysockets/baileys` from 6.7.24 to 7.2.1 to align with the v29 reference project.
- Kept the live WhatsApp Web version lookup and fallback logic in `src/bot.js`; this avoids relying on a stale hard-coded Web revision.
- Added `.sm`, `.gay`, `.les`, and `.trans` responses. They use the tagged/replied user's WhatsApp profile photo when available and an anime artwork image from `public/anime`.
- Removed `.meteron` and `.meteroff` toggles; the `.gay`, `.les`, `.trans`, and `.straight` playful meter commands remain.

## Profile card update
- `.profile` now sends a styled profile card using the selected user's WhatsApp profile photo when visible.
- Supports mentioned/replied targets and the caller's own profile.
- Displays name, age, bio, registration date, role, titles, guild, gym badges, and banned status.
- Optional fields safely show `N/A`, `None`, or `Unknown` when the database has no value. New player records receive a creation timestamp; existing records without a timestamp remain `Unknown` rather than receiving a fabricated date.
- `.stats` remains available for game progression statistics.
