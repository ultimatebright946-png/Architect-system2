# Architect System v30.2 — Power Hierarchy & Menu Expansion (implementation report)

## What was added (extension of v30.1, nothing rebuilt)
- `src/lore.js` — data: 9 Monarchs, 6 Harbingers (death, light, peace, tranquility, darkness, chaos), 5 Messenger paths x 3 named identities (Herald/Archon/Paramount), 7 Rulers + 2 legacy (Death, Dream), 2 swappable Honoured One ability packs. Each has lore, personality, stats, skill tree, passives, ultimate, awakening, missions.
- `src/powers.js` — entitlements, progression (levels, skill points, ranks 1-5, prerequisites), passives, power scaling, missions, awakening/domain/evolution rules, public catalogue.
- `src/combat.js` — effect engine wired into `game.act`: DoT (burn/poison/bleed), freeze/stun (with tenacity immunity so nobody is chain-locked), weaken/vulnerable/silence, buffs, shields (60% cap), reflect, drain, evasion, shadow army, domains, execute/pierce/mimic, per-hit cap (45% / ultimates 65% of target max HP), battle logs.
- `src/authority.js` — Creator-only grant/revoke, JID validation, persistent audit log (+ SQL sink). Titles persist in player data; progression survives removal (dormant).
- `src/powercmds.js` — all new command handlers. `src/menu.js` — new menu (20 sections, individual Monarch/Harbinger/Messenger/Ruler sections, live header, real command count, split messages, per-user filtering).
- `migrations/002_authority_titles_permission_log.sql` (also applied idempotently in `storage.js`). Existing data untouched.
- Website: Spotify-style web-player layout + token config (`public/theme.config.js`), new `GET /api/public/powers`.

## New commands
Monarch / Harbinger / Ruler (each prefix): `X` `Xs` `Xinfo` `Xskills` `Xlearn` `Xpassives` `Xultimate` `Xstatus` `Xpower` `Xmissions` `Xclaim` `Xrank` `Xawaken` `Xevolution`.
Messenger: the same plus `messengerpath <divine|primordial|abyssal|celestial|eternal>` `messengerdomain` `messengerduel @user`.
Honoured One: `honouredone honouredones honouredinfo honouredskills honouredskill honouredlearn honouredpassives honouredstatus honouredpower honouredrank honouredmissions honouredclaim honouredawaken honoureddomain honouredevolution`.
Monarch identity commands (`rakan`, `sillad`, ... `legia`) and every ability/ultimate id (e.g. `beastroar`, `frostbind`, `armyofthedead`, `divineflare`); all listed in `.menu <section>`.
Creator only: `setmonarch setruler setharbinger setmessenger sethonoured removemonarch removeruler removeharbinger removemessenger removehonoured messengergrant messengerrevoke honouredmode titlelog`.
`.menu` (your sections), `.menu all`, `.menu list`, `.menu rakan`, `.menu messenger:divine`.

## Requires configuration
- `OWNERS` (digits, max 2) — the Creator, verified server-side; optional `OWNER_LIDS` for LID-style JIDs.
- **Honoured One direction is NOT assumed.** Abilities stay locked until the Creator runs `.honouredmode limitless` (Six Eyes/Limitless-inspired) or `.honouredmode original`.
- Titles need the Creator: `.setmonarch @user rakan`, `.setharbinger @user death`, `.setruler @user time`, `.setmessenger @user divine aurelion`, `.sethonoured @user`.

## Behaviour changes to be aware of
- Legacy generic `monarch`/`ruler` roles (no identity) keep the legacy skill tree but need `.setmonarch @user <name>` to use identity abilities (previously any monarch could use every monarch skill).
- Messenger awakening/domain/evolution now need Messenger levels 10/20/35 (and the Trial of Ascension for evolution); the old test was updated accordingly.
- The duplicate `primordialforge` command (Legia vs Primordial Messenger) was fixed: the Messenger version is now `primordialanvil`.
- `.setmonarch` etc. are logged; legacy `appoint/grant/revoke/demote` are now logged too.

## Verification actually run (bare checkout, no network)
- `npm run check` (node --check on all modules) passed.
- `node test.js` (all pre-existing tests) passed. `node ai.test.js` passed.
- `node --import ./test/register.mjs test/powers.test.js`: catalogue, security (spoofed display name, LID, bad JID), titles, persistence round-trip, progression, real-router ability use, freeze/tenacity, domains, caps, permission re-check at execution, awakening/evolution gating, power hierarchy, Honoured gating, menu accuracy (all 609 commands reach a handler for Creator and players, no duplicates), `public/menu.jpg` byte-identical.
- Website rendered in headless Chrome at 1440x900 and 390x844 with no page errors.
## Not verified
- No live WhatsApp connection or Postgres in this environment: SQL migration/sink were reviewed and syntax-checked but not executed against a real database; the bot was driven through a fake socket. Deploy and run `npm test` with dependencies installed.
- Balance numbers are reasoned and unit-tested, not playtested.

## Deployment
`npm ci && npm test`, set `OWNERS`, `DATABASE_URL` as before (migration 002 applies automatically on boot), start as usual. Test in a private chat first: `.menu`, `.setmonarch @you rakan`, `.fight`, `.beastroar`.
