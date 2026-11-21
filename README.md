# PlainSlides

A chatbot that builds short, focused slide decks that don't look AI-made. It asks what the deck is for, asks for the evidence behind each point, asks for colors, then builds the deck. It never invents facts.

## Try it (no install, no key)

**Live agent:** https://claude.ai/artifact/TQzZRAKeaKxGV4jdgdWUfW
Open it on claude.ai while signed in. It runs on your own Claude account, so there are no test credentials. Allow Claude access when the page asks.

**Spec, test results, status memo, plan:** https://claude.ai/artifact/2zuPqgbvze9KmhkDWHPrsS

**Code and test logs:** https://github.com/sreichel-star/plainslides (this repository)

**Reviewers:** start with [REVIEWER_GUIDE.md](REVIEWER_GUIDE.md). It has five scripted tries with text to paste and what should happen.

## What's in this repository

| Path | What it is |
| --- | --- |
| `index.html` | The page: guided chat, slide preview, design panel, export |
| `core.js` | Prompts, reply parsing, the evidence planner and the AI-tell checker |
| `render.js` | The slide library (22 types, 83 designs), fonts, palettes, and the HTML, PDF and .pptx renderers |
| `tests/` | Test cases, pre-registered criteria, runners, results and raw logs |
| `tests/logs/*.jsonl` | Every model call from the final run, verbatim: prompt, output, timestamp |
| `EVIDENCE_LOG.md` | Every test run in the order it happened, with results and what changed after it |
| `AI_USE_LOG.md` | What AI did on this project and what the team did |
| `SOURCES.md` | Libraries, docs and references used |
| `PLAN.md` | Plan to the Dec 4 final |

## Re-run the tests (programmers)

Needs Node 18+ and the [Claude Code](https://claude.com/claude-code) CLI signed in (`claude` on your PATH).

```
node tests/run.js cases.json,heldout.json my-results.json my-run     # 20 deck cases
node tests/run-intake.js my-intake my-intake-results.json            # guided-intake cases
```

Results go to `tests/<name>.json`, every model call to `tests/logs/<name>.jsonl`. Model output varies between runs, so expect small differences from our numbers.

## Run the page locally

Open `index.html` in a browser. The example deck, design panel and checker work offline. Writing a deck needs the claude.ai viewer, because the page calls Claude through it.
