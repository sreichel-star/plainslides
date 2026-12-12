# PlainSlides

A chatbot that builds short, focused slide decks that don't look AI-made. It asks what the deck is for, asks for the evidence behind each point, asks for colors, then builds the deck. It is told to use only the facts you give, and two checks look for invented ones (a code check for numbers, names and quotes, and a second Claude call that reads each claim against your evidence). Neither check is complete: read every claim before you present.

## Try it (no install, no key)

**Live agent:** https://claude.ai/artifact/TQzZRAKeaKxGV4jdgdWUfW
Open it on claude.ai while signed in. It runs on your own Claude account, so there are no test credentials. Allow Claude access when the page asks. If the page says it can't reach Claude, reload it on claude.ai while signed in.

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
| `REVIEWER_GUIDE.md` | Five scripted tries for reviewers |

## Re-run the tests (programmers)

Needs Node 18+ and the [Claude Code](https://claude.com/claude-code) CLI signed in (`claude` on your PATH).

```
node tests/run.js cases.json,heldout.json my-results.json my-run     # 20 deck cases
node tests/run-intake.js my-intake my-intake-results.json            # guided-intake cases
node tests/retest-dec11.js                                           # peer-review probes, no model calls
```

Results go to `tests/<name>.json`, every model call to `tests/logs/<name>.jsonl`. Model output varies between runs, so expect small differences from our numbers.

## Run the page locally

Open `index.html` in a browser. The example deck, design panel and checker work offline. Writing a deck needs the claude.ai viewer, because the page calls Claude through it.
