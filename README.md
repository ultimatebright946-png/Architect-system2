# The Architect System — v30.0.0

Byroxia Technology · WhatsApp Hunter RPG + responsive Hunter Network website.

## Run locally

1. Install Node.js 20.6+.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `OWNERS`, `QR_KEY`, and preferably `DATABASE_URL`.
4. Run `npm test`.
5. Run `npm start`.
6. Open `http://localhost:3000/qr?key=YOUR_QR_KEY` and scan the QR code with WhatsApp Linked Devices.
7. Add the authorised owner WhatsApp phone numbers (digits only, comma-separated, maximum two) to `OWNERS` and restart.

## Durable Render deployment

- Use a Render Web Service with Node 20+ and build command `npm install` and start command `npm start` (or Docker using the included Dockerfile).
- Set `DATABASE_URL` to a PostgreSQL connection string. The application creates the state, WhatsApp auth, payment and audit tables automatically; SQL migration reference is in `migrations/001_initial.sql`.
- With PostgreSQL configured, WhatsApp credentials and Signal keys are stored in PostgreSQL rather than the ephemeral Render filesystem. No persistent disk is required.
- Without `DATABASE_URL`, the application falls back to `data/db.json` and Baileys multi-file `auth/` storage. This fallback is not durable on ephemeral hosts.
- Set `OWNERS` to the two authorised WhatsApp phone numbers at most. Each owner must register a website account using their authorised number and verify it via WhatsApp OTP to access the owner payment dashboard.
- Set a long random `QR_KEY`. Never commit `.env`, credentials, OTPs or auth data.

## Hunter progression and pathways

- Overall level cap: 500; ranks E/D/C/B/A/S/SS/Z unlock at 1/50/100/150/200/250/295/330.
- The supplied 310-race catalogue and 115 individual card artworks are preserved. Each card now has individual rarity, description, passive ability, acquisition guidance and upgrade information; duplicate draws create upgrade shards.
- All 70 pathways have their own descriptions, requirement profiles, five skills, unlock levels, cooldowns, unique sigil/accent identity, damage-or-defence passive, mana efficiency and pathway rewards.
- Overall XP and pathway XP/levels are separate. `.pathreset @hunter` is Creator-only.
- Use `.pathways`, `.pathway NAME`, `.choosepath NAME`, `.pathstatus`, `.pathskills`, `.pathlevel`, `.pathleaderboard`.
- `skillcheck` builds a skill list from race lineage, class, affinity, pathway and special role/title. It includes hybrid skills and distinct Monarch, Ruler and Harbinger abilities. Use `.skillcheck` and `.skills` to inspect; `.skill NUMBER` uses the battle engine.
- Combat now applies equipment/pathway damage and defence modifiers, critical chance, lifesteal where configured, elemental burn/poison effects and healing skill effects.

## WhatsApp account and economy

- The first private DM creates a hunter and grants 500 BTG once per hunter account.
- Referral codes reward both eligible participants 500 BTG once; self-referrals and repeat claims are rejected.
- `.transactions` shows recent BTG ledger entries. `.balance`, `.daily`, `.weekly`, `.work`, `.give`, `.referral`, `.refer`, `.referrals` and `.referralleaderboard` are available. Daily rewards grant 1,000 BTG; weekly rewards grant 5,000 BTG.
- Website registration and password recovery use six-digit WhatsApp OTPs, salted scrypt hashes, five-minute expiry, single-use validation, five failed attempts, persistent resend cooldowns and rate limits.
- Link a website account by DMing the bot `.link YOURCODE` from the same WhatsApp number used at registration.

## Website and owner payment verification

- The website has a responsive public landing page, registration/login, hunter dashboard, pathway catalogue, card gallery, payment submission and owner verification views.
- A linked hunter can submit a payment reference and amount. The payment remains pending until one of the two configured owners verifies or rejects it.
- Verification is guarded server-side, protected against duplicate references and repeated approval, and recorded in a payment audit table. BTG conversion defaults to ₦18 per BTG and can be changed with `BTG_NGN_RATE`.
- This is an owner-operated manual verification workflow. It does not independently fetch Moniepoint transaction feeds or prove that a bank transfer settled. Owners must confirm receipt in their bank/payment account before approving.

## Commands

Use `.menu` in WhatsApp for the current bot command catalogue. Important progression commands: `.profile`, `.stats`, `.level`, `.rank`, `.exp`, `.skillcheck`, `.skills`, `.pathways`, `.pathway`, `.choosepath`, `.pathstatus`, `.pathskills`, `.pathlevel`, `.pathleaderboard`, `.leaderboard`, `.inventory`, `.equipment`, `.transactions`, `.referral`, `.refer`, `.referrals`.

Owner-only administration includes `.setlevel`, `.setrace`, `.setclass`, `.setaffinity`, `.setpathway`, `.grantskill`, `.revokeskill`, `.givebtg`, `.appoint`, `.setmonarch`, `.setruler`, `.pathreset`, and payment verification on the website.

## Important production scope

This release substantially upgrades progression, skill generation, database-backed WhatsApp auth, the website, and manual payment verification. It is not a claim that every item in the master directive is complete. Full raid/team/boss combat, full card ownership metadata/upgrades, comprehensive marketplace/shop flows, a real external payment feed, and full normalized SQL wallet-ledger transactions remain further work. The existing game data and bot handlers are retained rather than replaced with mock commands.

Baileys is an unofficial WhatsApp Web library and is not affiliated with WhatsApp. Use responsibly and follow WhatsApp's terms.


## AI provider fallback

The WhatsApp conversational AI uses this automatic provider order:

1. OpenRouter
2. OpenAI
3. Groq
4. Google Gemini

Set one or more API keys in `.env`. A failed request (including an unavailable model,
rate limit, timeout or provider error) causes the next configured provider to be tried.
The bot responds to direct messages by default and to group messages when mentioned.
Use `.ai your message` to invoke the assistant explicitly. AI replies require a working
internet connection and at least one valid provider key. Provider usage may incur charges
or have separate rate limits. Keep API keys private and never commit `.env`.
