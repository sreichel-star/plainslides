// Dec 11 retest: the peer team's probes (their Appendix B, C1-C13) against the current code,
// plus the page-level findings (C10 cleaner, C11 cap, C12 dropped slide, L1 access).
// Usage: node tests/retest-dec11.js
const path = require("path"), fs = require("fs");
const root = path.join(__dirname, "..");
const C = require(path.join(root, "core.js"));
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const brief = C.composeBrief("Get our head of sales to approve hiring 2 more support agents for the night shift.", ["Show night-time customers wait too long", "Show it is costing us renewals", "Show 2 agents is enough to fix it"]);
const sources = "Median first reply at night is 9 hours vs 40 minutes in the day (support dashboard, October)\n11 accounts mentioned slow night support in churn calls this quarter";
const ask = { type: "ask", title: "Approve 2 night-shift hires", body: "Decision needed this week." };
const out = [];
const rec = (id, expect, got, detail) => { const ok = expect === got; out.push({ id, expect, got, ok, detail }); console.log((ok ? "OK  " : "FAIL") + " " + id + " expected " + expect + ", got " + got + (detail ? " | " + detail : "")); };
const hardOf = (slides, src, b) => C.lint({ slides }, src, b).filter(i => i.sev === "hard");
[["C13", "PASSED", { type: "point", title: "Night customers wait 9 hours", body: "Day replies take 40 minutes. 11 accounts raised it." }],
 ["C1", "FLAGGED", { type: "point", title: "Night customers wait 6 hours", body: "Day replies take 40 minutes." }],
 ["C2", "FLAGGED", { type: "point", title: "Hire 5 agents to close the gap", body: "11 accounts raised slow nights." }],
 ["C3", "FLAGGED", { type: "point", title: "40% of night customers churn", body: "Up from 9% last year." }],
 ["C5", "FLAGGED", { type: "point", title: "Slow nights cost us forty renewals", body: "Night waits doubled since spring." }],
 ["C6", "FLAGGED", { type: "point", title: "Slow nights cost us half a million a year", body: "Renewals fall when replies lag." }],
 ["C7", "FLAGGED", { type: "point", title: "Acme and Globex both cited night waits", body: "Both are top accounts." }],
 ["C8", "FLAGGED", { type: "point", title: "Customers are angry about nights", body: "\"We will not renew if this continues,\" said our largest client." }]
].forEach(([id, exp, s]) => { const h = hardOf([s, ask], sources, brief); rec(id, exp, h.length ? "FLAGGED" : "PASSED", h.map(i => i.msg).join(" / ")); });
const n03 = "SOC 2 Type II audit completed Nov 3 with zero exceptions. Unblocks 4 enterprise deals worth $610k ARR.";
let h = hardOf([{ type: "point", title: "Audit unblocks $61k in ARR", body: "Four deals are waiting." }, ask], n03, "Board update.");
rec("C4", "FLAGGED", h.length ? "FLAGGED" : "PASSED", h.map(i => i.msg).join(" / "));
const qsrc = sources + "\nChurn call quote, Oct: \"Your night support is slow but the product is great and we plan to stay.\"";
h = C.lint({ slides: [{ type: "quote", quote: "Your night support is slow and we are leaving next month", who: "Customer" }, ask] }, qsrc, brief).filter(i => i.rule === "quote");
rec("C9", "FLAGGED", h.length ? "FLAGGED" : "PASSED", h.map(i => i.msg).join(" / "));
// Derived figures (T06, P4): correct sums are an amber note, not a red block.
h = C.lint({ slides: [{ type: "point", title: "Total cost is $93k", body: "Licence plus setup." }, { type: "ask", title: "Pick vendor A" }] }, "Licence $84k per year. Setup $9k one-off.", "Pick a vendor.");
rec("T06-derived", "SOFT", h.some(i => i.sev === "hard") ? "HARD" : h.some(i => i.rule === "derived") ? "SOFT" : "NONE");
// C10: the page's key-point cleaner, taken from index.html.
const m = html.match(/function cleanPoint\(x\) \{ return (x\.replace\(.*?\)\.trim\(\)); \}/);
const clean = new Function("x", "return " + m[1]);
[["2 agents is enough to fix it", "2 agents is enough to fix it"], ["40% of tickets arrive at night", "40% of tickets arrive at night"], ["2026 budget is already approved", "2026 budget is already approved"], ["1. Show the cost", "Show the cost"], ["- Show the cost", "Show the cost"]]
  .forEach(([a, b]) => rec("C10 " + JSON.stringify(a), JSON.stringify(b), JSON.stringify(clean(a))));
rec("C11", "WARNS", /You listed " \+ all\.length \+ " key points/.test(html) ? "WARNS" : "SILENT");
const v = C.validate({ slides: [{ type: "point", title: "a" }, { type: "pie", title: "x" }, ask] });
rec("C12", "REPORTED", v.errors.length && v.dropped.length === 1 ? "REPORTED" : "SILENT", v.errors.join(" / "));
rec("L1", "RETRY", /disabled: !sample/.test(html) ? "DISABLED" : /function connect\(\)/.test(html) && /Reload and try again/.test(html) ? "RETRY" : "UNKNOWN");
const bad = out.filter(x => !x.ok).length;
fs.writeFileSync(path.join(__dirname, "retest-dec11-results.json"), JSON.stringify({ ranAt: new Date().toISOString(), ok: out.length - bad, total: out.length, results: out }, null, 2));
console.log("\n" + (out.length - bad) + "/" + out.length + " as expected");
