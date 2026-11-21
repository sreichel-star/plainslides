# Plan to the final (due Thu Dec 4, 2026)

Two weeks. Each task has an output that goes into the final package. Nov 26-27 (US Thanksgiving) are left light.

## Week 1: get outside evidence (Nov 23-27)

| Date | Task | Output | Done when |
| --- | --- | --- | --- |
| Sun Nov 23 | Share both links and the repo with the paired team; send REVIEWER_GUIDE.md | Paired team has access | They confirm they can open the live page |
| Mon Nov 24 | Run the 20 deck cases by hand in the live page, signed in. Closes the gap that all tests ran through the command line | `tests/live-run.md`, results per case, screenshots | 20 rows filled in |
| Mon Nov 24 | Pre-register the blind rating (below) before making any decks for it | `tests/PREREGISTRATION-rating.md` | File committed with timestamp |
| Tue Nov 25 | Blind rating: 6 briefs, each made with PlainSlides and with one general AI slide tool; at least 5 raters judge "made by a person or by AI?" and "which would you present?" without knowing which is which | Rating sheet and raw answers | At least 5 raters, 12 decks each |
| Tue Nov 25 | Human code read of `core.js` (checker and prompts) by a team member | Notes in `REVIEW_NOTES.md` | Every function read once |
| Wed Nov 26 | Collect paired-team findings; add each to Known weaknesses or fix | Updated weaknesses list | Every finding has a status |

Rating criterion, to fix in the pre-registration: PlainSlides decks judged "made by a person" more often than the baseline tool's, and preferred in at least 4 of 6 briefs.

## Week 2: fix the top weaknesses, re-test, ship (Nov 30-Dec 4)

| Date | Task | Output | Done when |
| --- | --- | --- | --- |
| Sun Nov 30 | Fix: allow numbers that are sums or ratios of sourced numbers; read numbers written as words | Checker change + 4 new test cases | New cases pass, old ones still pass |
| Mon Dec 1 | Fix: second-pass claim check, where a separate call lists every factual claim on a slide and marks any not in the evidence | New check + 6 cases built from the invented-claim failures | Catches the P2 "Saturday morning" claim |
| Mon Dec 1 | Fix: 1 evidence request per key point by default, "ask me more" button for the rest; spread palette recommendations | Intake change | Lesson case asks at most 4 questions |
| Tue Dec 2 | Align the banned-phrase list with Wikipedia: Signs of AI writing, including newer-era tells | Updated list + source note | Every entry has a reason |
| Wed Dec 3 | Regression: re-run every pre-registered set once, unchanged, plus the new cases; record the results as they come | Final evidence log entry | All runs logged, misses reported verbatim |
| Wed Dec 3 | Final status memo, demo recording, update docs | Final package | Links checked from a logged-out browser |
| Thu Dec 4 | Submit | | |

## Kill list for v1 (decided, not doing)

- Native PowerPoint charts with editable data: charts stay drawn shapes
- Images, logos and photo slides
- Importing a company's own template or brand
- Checker support for languages other than English (German and Spanish decks are built but not checked for stock phrases)
- Style toggles (alignment, headline size, accent): cut on Nov 20, replaced by the slide library
- The free-text brief box: cut on Nov 20, replaced by the guided intake
