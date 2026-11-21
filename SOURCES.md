# Sources

## Design and writing references

| Source | Used for | Status |
| --- | --- | --- |
| [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) (WikiProject AI Cleanup) | Checking the banned-phrase list and punctuation rules | Opened 2026-11-21. It lists "delve", "crucial", "pivotal", "underscore", "tapestry", rule of three and "not just X, but Y", all in our rules. It also says em dashes are a historical sign (2022 to Sept 2026) and that word lists shift by model era. Our list predates this check; aligning it is in PLAN.md. |
| [Assertion-evidence approach](https://www.assertion-evidence.com/) (Michael Alley) | The rule that titles are claims, and that slide bodies show evidence, not bullet lists | Opened 2026-11-21. Our "titles are claims, not topics" rule and the chart/diagram library match it. The rule was written from model knowledge first and checked against this source after. |

The other rules (no agenda or thank-you slides, one idea per slide, the word limits, the design choices) came from Claude's general knowledge, not from a cited source. They are untested against audiences until the blind rating in PLAN.md.

## Software

| Software | Version | Used for |
| --- | --- | --- |
| [PptxGenJS](https://github.com/gitbrent/PptxGenJS) | 3.12.0 (jsDelivr) | .pptx export. We read its source to confirm custom geometry, arc options and borderless shapes. |
| [jsPDF](https://github.com/parallax/jsPDF) | 2.5.1 (cdnjs) | PDF export |
| [Google Fonts](https://fonts.google.com/) | n/a | Schibsted Grotesk, IBM Plex Sans/Mono, Source Serif 4, Source Sans 3, Newsreader, Inter, Archivo, Archivo Narrow, Instrument Serif/Sans, Space Grotesk/Mono, Bricolage Grotesque, DM Serif Display, DM Sans |
| claude.ai artifact runtime | contract 0.2.96 | Hosting; the `sample` capability (calls Claude on the viewer's account) and `downloads` capability (file saves) |
| [Claude Code](https://claude.com/claude-code) CLI | 2.1.327 | Building the project; `claude -p` as the model in test runs |
| Google Chrome (headless) | local | Render, export and end-to-end checks |
| [GitHub CLI](https://cli.github.com/) | 2.105.0 | Publishing this repository |
