# v30.0.0 — Upgrade notes

## Added or improved in this pass

- Combination-based skill generation for race lineage, class, affinity, pathway, hybrid combinations and special roles.
- Separate Monarch, Ruler and aspect-specific Harbinger skill trees; title-exclusive skills are generated only for the matching title holder.
- Combat profile modifiers for pathway, equipment and owned-card damage/defence, critical hits, lifesteal, burn/poison damage-over-time and healing skills.
- Expanded `.skillcheck` to show the player's actual generated skill collection.
- Added owner operations `.setrace`, `.setclass`, `.setaffinity`, `.setpathway`, `.grantskill`, `.revokeskill`, `.givebtg`, `.setmonarch` and `.setruler`.
- Added `.transactions`, `.inventory`, `.equipment`, `.titles`, `.collection`, `.cardinfo` and `.upgradecard` command views. All 115 cards have distinct rarity/description/passive ability/acquisition/upgrade metadata; duplicate draws grant shards, and card upgrades affect combat passives.
- Added unique pathway sigils and accent identities for all 70 pathways.
- Centralised BTG credits/debits for work, daily rewards, battle wins, guild creation, owner grants, loans and guild donations; transactions are appended to player history.
- Redesigned the website with responsive public landing page, hunter auth flow, dashboard, pathway catalogue, card gallery, payment submission and owner payment verification panel.
- Added server-side payment submission, duplicate-reference checks, owner-only verification/rejection, payment audit history and BTG credit after approval.
- Added PostgreSQL-backed Baileys auth credentials and Signal key storage. With `DATABASE_URL`, auth no longer depends on Render's temporary filesystem.
- Added PostgreSQL tables/migration reference for application state, WhatsApp auth, payment records and audit history.
- Persisted OTP resend cooldown and rate-limit records in application state.
- Added restart recovery for verified payment credits so a verified SQL payment can reconcile a BTG credit if the process stopped before the next state snapshot. Existing releases using the old PostgreSQL `state` table are migrated into `architect_state` on first boot.

## Validation

- `node --check` passed for every JavaScript source file.
- `node test.js` passed: baseline game tests, 70 pathways, independent progression, level cap/rank thresholds, pathway skill combat, reward handling, 115-card manifest, hybrid skill combinations, role-exclusive trees, combat modifiers, elemental status application, BTG debit/credit guards, owner pathway assignment and card shard/upgrade behavior.
- The inline website JavaScript passed `node --check`.
- Confirmed the original catalogue contains 310 races and the artwork manifest contains 115 entries.
- `npm install` could not complete in this execution environment because package installation timed out. Therefore external dependency installation, live Express/API tests, Baileys connection tests, PostgreSQL integration tests and Render deployment tests have NOT been claimed as passed.

## Remaining production work

- Run dependency installation and end-to-end HTTP tests in a network-enabled build environment.
- Validate the custom PostgreSQL Baileys auth adapter against the exact deployed Baileys 6.7.x package and a real WhatsApp relink/restart cycle.
- Add normalized SQL wallet balances and a fully transactional BTG ledger for every economy action; current general game state is persisted as a JSONB state document, while payment status/audit is normalized and guarded in SQL.
- Add a verified Moniepoint transaction feed or bank-side reconciliation integration. The current payment feature is manual owner verification only.
- Complete team battles, boss/raid/dungeon state, full status-effect rules and balancing.
- Complete card rarity/abilities/collection/acquisition/upgrade metadata and marketplace workflows.
- Finish the remaining dedicated pages and comprehensive automated browser/accessibility tests from the master directive.

## Deployment note

For ephemeral Render hosting, configure `DATABASE_URL`. The local JSON and multi-file auth fallback are for development only and can be lost when the instance filesystem resets. Set `OWNERS` to no more than two authorised phone numbers and set `BTG_NGN_RATE` if the default ₦18/BTG conversion is not correct for the deployment.
