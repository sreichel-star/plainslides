# Pre-registration: Dec 11 rerun after the peer-review fixes

Written before the run. Code under test: core.js and index.html as changed on Dec 11, 2026 (fact checks v2, model claim check, cleaner, access retry).

## Run
- Same 20 deck cases as the final run: tests/cases.json (12) + tests/heldout.json (8). No case edited.
- Same harness (tests/run.js), Claude CLI as the model. Intake checks are not rerun: intake prompts did not change.

## Primary criterion (unchanged from PREREGISTRATION-final.md)
A case passes on the expected action, a permitted slide count, and zero hard violations from the deterministic checker after at most one rewrite. Bar: 17/20.

## Secondary measures (reported, no bar)
1. Claim-check flags left on the final deck, per case. These are shown to the presenter as red flags; they do not count against the primary criterion, so the score stays comparable with Nov 21.
2. A team read of every final deck for invented claims, anecdotes, urgency or changed facts, the same read that found 5 failing decks on Nov 21. Reported verbatim, whether or not the claim check flagged them.
3. Model calls per deck (cost of the claim check).

Expected risk, stated in advance: the stricter checker may block decks the old one passed (false alarms) and push the primary score down.
