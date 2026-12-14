# v30.2.1 changes

## Creator / owner
- `OWNER_NUMBER` is now the primary creator (merged with `OWNERS`, de-duplicated, max two identities).
- WhatsApp's new `@lid` ids are mapped back to phone numbers (`participantAlt`, Baileys' LID mapping, and a stored
  `db.config.lidMap`). The creator's LIDs are learned automatically the first time they message, so creator commands work in
  groups and DMs. Mentions / replies are resolved the same way.
- `.owner`, `.creator`, `.whoami` added. The AI knows Benjamin is the creator and treats only the verified sender as him.

## PvP (V3 card-vault style)
- Anyone can type `.pvp` in a group to open a lobby; anyone else joins with `.pvp`. 2-4 fighters, free-for-all.
  Starts at 4 players, with `.pvp start` (host), or automatically 30s after the 2nd player joins.
- `.pvp @user` (or reply) = private 1v1 duel; the target answers `.pvp` / `.accept` / `.decline`.
- `.pvp status | leave | cancel | forfeit | help`, `.p <action> [target#]` (also `.p4`), or bare actions: `.punch 2`,
  `.slash`, `.skill 3 2`, `.block`. In a 1v1, reply with the move number like a normal fight.
- Runs on the real combat engine (`game.act`): same damage, statuses, cooldowns, skills and powers.
- 90s turn timer; two missed turns = out. Winner gets BTG + XP (+ pathway XP); 2nd place gets a share in 3-4 player fights.
- New: `.pvpstats`, `.pvplb`. Also `.guide`, `.rps`, `.rate`.

## AI
- Providers race with a stagger (OpenRouter -> OpenAI -> Groq -> Gemini -> extra OpenRouter models): a slow one never blocks.
- Failing providers are skipped for 45s (rate limit 2 min, bad key 10 min).
- A real OpenAI key pointed at the OpenRouter URL is auto-repaired. Never errors at the user: falls back to a local reply.
- Shorter prompts/answers, 8-message memory, typing indicator no longer blocks the reply.

## Speed / .stats
- Group metadata cached 60s (was fetched on every message with antilink on and every admin command).
- `.stats` no longer hangs on the profile-photo lookup (2.5s cap), falls back to text if the image send fails, and tolerates
  missing/odd fields. Admin checks now match LID participants too.

## Tests
`npm test` now also runs `test/pvp.test.js` and `test/bot.test.js` (real router + fake socket).
