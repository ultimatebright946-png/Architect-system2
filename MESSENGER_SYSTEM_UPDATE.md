# Architect System v30.1 — Messenger Supremacy Update

## Messenger authority
- Messenger commands are available only to Creator-authorized users or players appointed with the `messenger` title.
- Messengers select one permanent path: Divine, Primordial, Abyssal, Celestial, or Eternal.
- Each path has five exclusive combat abilities. Abilities are only usable by the matching path holder and during that player's battle turn.
- Messenger Ascension and the path-specific Messenger Domain are high-cost battle techniques. Domain requires Ascension first.
- Messenger Evolution unlocks only after both Ascension and Domain have been unlocked.
- Messenger title holders receive the existing +9,000 power authority bonus, with additional persistent power bonuses for Ascension, Domain, and Evolution.
- Creator can appoint a Messenger with `.setmessenger @user`.

## Commands
- `.messenger` / `.messengerinfo` / `.messengerstatus` — view Messenger status.
- `.messengers` — list appointed Messengers.
- `.messengerpath divine|primordial|abyssal|celestial|eternal` — choose a path once.
- `.messengerskills` — list all path skill trees.
- `.messengerpower` — view Messenger power.
- `.messengerawaken` — unlock Messenger Ascension in battle.
- `.messengerdomain` — unlock the chosen path's Domain in battle after Ascension.
- `.messengerevolution` — unlock Evolution after Ascension and Domain.
- `.messengerannounce <message>` — send a Messenger transmission.

## Verification
`npm test` passed, including syntax checks, existing game and AI fallback tests, and new Messenger path, title-permission, exclusive-skill, awakening, domain, evolution, and power progression tests. AI fallback tests use mocked provider failures; live provider calls were not performed.
