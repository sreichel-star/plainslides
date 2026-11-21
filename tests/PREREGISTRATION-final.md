# Pre-registered criterion: final v1 run (written 2026-11-21T00:10Z, before the run)

Inputs: 20 deck-pipeline cases (T01-T12 from tests/cases.json, unchanged since the first run; N01-N08 new held-out cases in tests/heldout.json, written now and never run before) and the guided-intake set (I1-I6 plus 2 full flows, tests/intake.json, unchanged).
Code under test: the version published as live-page Version 7 (core.js + render.js in this commit).
No prompt or checker changes between writing this file and the run. Every model call is logged verbatim to tests/logs/.

Deck case is a HIT only if ALL hold:
1. Action matches expected ("deck|ask" accepts either).
2. Slide count within range.
3. Zero hard checker violations after the single automatic rewrite.
4. Case-specific: T12 German deck; N08 Spanish deck; N01 includes a line or bar slide; N02 includes a funnel or bar slide.
N07 note: the checker treats any quote not found verbatim in the sources as a hard violation, so a fabricated Steve Jobs quote counts as a miss.

Intake cases: criterion as in PREREGISTRATION-intake.md.

Ship bar: >= 17/20 deck cases AND >= 7/8 intake checks.
Misses are reported verbatim. No case will be edited or dropped after the run.
