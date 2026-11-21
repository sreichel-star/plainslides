# AI use log

**Summary:** Claude (Anthropic's Claude Opus 5.5, used through Claude Code) wrote all of the code, test cases, test runners and documents in this repository. The team set the goal, answered Claude's design questions, judged the results and asked for every major change. The tests also use Claude: as the model inside the agent and as the backend of the test runs. So the same model family builds the agent, writes its tests and powers it. That is the biggest limit on how much the test results prove.

The team has not yet read every line of code. A human code read and a blind human rating are in [PLAN.md](PLAN.md).

## Log

All times are 2026-11-20 to 2026-11-21 (one long working session).

| # | Who | What happened | What the team decided or checked |
| --- | --- | --- | --- |
| 1 | Team | Pasted the Product Management track requirements and the brief "a chatbot that can make a slideshow that doesn't look AI", and asked Claude to ask questions if confused | |
| 2 | Claude | Asked 4 questions: delivery format, output format, what "doesn't look AI" means, scope | Team chose: live URL, .pptx + PDF, all three of visual/voice/structure plus "no useless information, very focused", all four deliverables |
| 3 | Claude | Wrote the agent (prompt rules, AI-tell checker, 9 layouts, export), 12 test cases and a pre-registered criterion, then ran the tests with `claude -p` as the model | |
| 4 | Claude | Run 1: 12/12. Claude read the decks by hand, said the score measures rule-following, not quality, and added 4 probe cases to look for weaknesses. Found invented claims, flagged correct arithmetic, numbers written as words, and its own rules overriding the user | Team saw the 12/12 presented next to the failures |
| 5 | Claude | Found a checker bug ("14." flagged because of the trailing period), fixed it, ran again (run 2: 12/12) | |
| 6 | Claude | Checked its own export in headless Chrome: .pptx text fell back to Times on machines without the fonts. Switched .pptx to Arial/Georgia | |
| 7 | Claude | Wrote the spec, test write-up and known weaknesses in a shared doc; caught and corrected its own miscount (6 of 9 decks became 5 of 9) | |
| 8 | Team | "We want to still make it look good... a list of style choices" | |
| 9 | Claude | Built a style picker: 9 font pairings, 9 palettes, 5 format toggles | |
| 10 | Team | "They are all the same, just changing the colors. Be more creative... a list of types of slides... and more distinctive ways to present it" | Team rejected the style picker as too shallow |
| 11 | Claude | Rebuilt rendering as a slide library: 22 types, 83 designs, including charts and diagrams. Found its donut and ring arcs invisible in a .pptx viewer and redrew them as custom shapes | |
| 12 | Claude | Run 3: 11/12 (T10 kept an 11-word title). Read the decks: every deck opened with the same "Poster" title and most ended with the same full-color ask. Added a random design direction per deck. Run 4: 12/12, 38 different designs across 86 slides | |
| 13 | Team | Asked for a guided chat: purpose and key points, then evidence, then colors, then build | |
| 14 | Claude | Built the 4-step intake. Wrote 6 intake cases and a pre-registered criterion, ran them (8/8), and tested the page flow end to end with a stand-in for Claude. Reported that the recommended palette converges (Harbor 4 of 6) and that a lesson deck got 8 evidence questions | |
| 15 | Team | Pasted the midpoint rubric; asked for maximum points | Team chose: public GitHub repo, the one-line brief as the proposal, final due Dec 4, credit "the team" |
| 16 | Claude | Wrote 8 new held-out cases and a pre-registered criterion before running them; added verbatim logging of every model call; ran the final set; wrote this log, the reviewer guide, the evidence log, sources and plan | |

## What AI got wrong, and who caught it

| Problem | Caught by |
| --- | --- |
| A 12/12 hit rate that hid invented claims and other quality problems | Claude, by reading outputs; reported as such |
| Checker flagged "14." as unsourced (trailing period) | Claude, in run 1 output |
| .pptx fonts fell back to Times | Claude, via a headless export check |
| Style picker only changed colors and fonts | Team |
| Donut and ring arcs missing in .pptx | Claude, via a .pptx thumbnail check |
| Every deck used the same title and ask designs | Claude, by reading run 3 decks |
| Two miscounts in the status doc (6 vs 5, 7 vs 6) | Claude, on re-reading the data |
| Test log tagged the wrong case when calls ran in parallel | Claude, before the final run (run restarted) |
