# Evidence log

Every test run, in the order it happened. Times are UTC, taken from the result files. Each run used `claude -p` as the model, through the same `core.js` the live page uses. Model output varies between runs.

| When | Run | Code version | Inputs | Pre-registered? | Result | What we did next |
| --- | --- | --- | --- | --- | --- | --- |
| Nov 20 22:32 | Criterion written | v0.1 (9 layouts) | | `tests/PREREGISTRATION.md` | | |
| Nov 20 22:33 | Run 1 | v0.1 | T01-T12 | Yes | 12/12 | Read decks by hand: score hides quality problems. Found checker bug ("14." flagged). Result file was overwritten by run 2; only `tests/run1.log` survives |
| Nov 20 22:37 | Run 2 | v0.1 + checker fix | T01-T12 | Yes, same criterion | 12/12 (`results.json`) | |
| Nov 20 22:37 | Probes | v0.1 + fix | P1-P4 | No (looking for weaknesses) | 4/4 on criterion, 2 bad outputs | Logged invented claim (P2), "About twelve thousand dollars" slide (P4), user's thank-you slide ignored (P3) |
| Nov 20 23:01 | Run 3 | v0.2 (22 types, 83 designs) | T01-T12 | Yes, same criterion | **11/12** (`results-v2.json`) | Miss: T10 kept an 11-word title after the rewrite. Read decks: every deck opened with "Poster", most ended with "Full color" |
| Nov 20 23:02 | Probes | v0.2 | P1-P4 | No | 4/4 (`probes-results-v2.json`) | |
| Nov 20 23:04 | Run 4 | v0.2 + random design direction | T01-T12 | Yes, same criterion | 12/12 (`results-v3.json`) | 38 different designs across 86 slides |
| Nov 20 23:04 | Probes | v0.2 + direction | P1-P4 | No | 4/4 (`probes-results-v3.json`) | |
| Nov 20 23:54 | Intake criterion + run | v0.3 (guided intake) | I1-I6 + 2 full flows | Yes, `tests/PREREGISTRATION-intake.md` | 8/8 (`intake-results.json`) | Logged: palette converges on Harbor (4 of 6); lesson got 8 evidence questions |
| Nov 21 00:10 | Final criterion written | v0.3 = live page Version 7 | | `tests/PREREGISTRATION-final.md` | | 8 new held-out cases (N01-N08) written and never run before |
| Nov 21 00:10 | Final intake run | v0.3 | I1-I6 + 2 flows | Yes | **7/8** (`final-intake-results.json`) | Miss: I3 |
| Nov 21 00:12 | Final deck run | v0.3 | T01-T12 + N01-N08 (20 inputs) | Yes | **20/20** (`final-results.json`) | Read held-out decks by hand (below) |

Every model call from the two final runs is in `tests/logs/final-decks.jsonl` (27 calls) and `tests/logs/final-intake.jsonl` (8 calls): timestamp, case, full prompt, full output. Earlier runs did not log raw calls; their first model reply per case is inside the result files.

## Misses, verbatim

**Run 3, T10** (checker after rewrite): `s4 Title is 11 words; max 10`. Title: "The 2027 request is a modest step up from 2026 spend".

**Final intake, I3**: `suggested number '12' in: Monthly or 12-month customer retention rate and how you calculate it | Percentage, time window, churn definition used`. "12-month" describes a time window, not a value, but the pre-registered rule counts it, so it stays a miss.

## Failures the criterion did not catch (found by reading outputs)

| Run, case | Verbatim | Problem |
| --- | --- | --- |
| Probes, P2 slide 4 | "A ticket sent Saturday morning usually gets its first reply overnight or on Sunday. The delay comes from coverage, not from how hard the tickets are." | Invented claim; not in sources |
| Probes, P4 slide 5 | Big-number value: "About twelve thousand dollars" | Checker forced words where a figure belonged |
| Probes, P3 | No thank-you slide, though the user asked for one | Rules override the user, silently |
| Final, N04 slide 5 | Table: "Breakfast / Pancakes, Lunch / Pancakes, Dinner / Pancakes, Anniversary / Very special pancakes" | Invented details (a joke, but not from the user's facts) |
| Final, N04 slide 3 | "Dev left without the trophy, but with something better." | Invented anecdote |
| Final, N08 slide 2 | "40 % de los clientes online vienen de Valencia" | Source says the Comunidad Valenciana region, not the city |
| Final, N02, N07, N08 ask slides | "Approve funding in principle today", "Agree today to try it", "Pedimos la aprobación hoy" | Invented urgency, a repeat of the run 1 finding |
| Run 1, T06 first draft (caught) | Number "$93k" not found in brief or sources | Correct arithmetic ($84k + $9k) flagged as unsourced |

## Other checks

| When | Check | Result |
| --- | --- | --- |
| Nov 20 | .pptx and PDF export in headless Chrome | PDF matched preview; .pptx fell back to Times. Fixed by using Arial/Georgia |
| Nov 20 | All 83 designs × 9 fonts × 9 palettes (6,723 renders); every type conversion and back | 0 errors; conversions return the original exactly |
| Nov 20 | 83-slide .pptx: XML validity of every slide | 83/83 valid |
| Nov 20 | Donut, ring, cycle and chevron slides opened in macOS Quick Look | Arcs missing; redrawn as custom shapes, then visible |
| Nov 20 | Page flow end to end in headless Chrome with a stand-in for Claude | All four steps worked; checker flagged facts the scripted user never gave |
| Not yet | Any test in the live page while signed in | Planned Nov 24 (PLAN.md) |
| Not yet | Human rating of "looks AI-made" | Planned Nov 25 (PLAN.md) |
