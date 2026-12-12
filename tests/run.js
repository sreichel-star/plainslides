// Runs tests/cases.json through the same pipeline the live page uses (core.js),
// with `claude -p` as the model backend. Usage: node tests/run.js
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const Core = require("../core.js");

const cases = (process.argv[2] || "cases.json").split(",").flatMap(f => JSON.parse(fs.readFileSync(path.join(__dirname, f), "utf8")));
const OUT = path.join(__dirname, (process.argv[3]||"results.json"));

const LOG = path.join(__dirname, "logs", (process.argv[4] || "run") + ".jsonl");
function logCall(tag, prompt, out, err) { fs.appendFileSync(LOG, JSON.stringify({ ts: new Date().toISOString(), case: tag, prompt, output: out, error: err || null }) + "\n"); }
function ask(prompt, tag) {
  return new Promise((resolve, reject) => {
    const p = spawn("claude", ["-p", "--tools", "", "--no-session-persistence", "--output-format", "text",
      "--system-prompt", "You answer requests from a web page. Follow the user's instructions exactly."], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "", err = "";
    p.stdout.on("data", d => out += d); p.stderr.on("data", d => err += d);
    p.on("close", code => { logCall(tag || "", prompt, out, code === 0 ? null : err); code === 0 ? resolve(out) : reject(new Error("claude exited " + code + ": " + err)); });
    p.stdin.end(prompt);
  });
}

function check(c, r) {
  const e = c.expect, fails = [];
  if (e.action.split("|").indexOf(r.action) < 0) fails.push("expected action '" + e.action + "', got '" + r.action + "'");
  if (r.action === "deck" && e.action.indexOf("deck") >= 0) {
    if (e.mustIncludeTypes && !r.deck.slides.some(s => e.mustIncludeTypes.indexOf(s.type) >= 0)) fails.push("no slide of type " + e.mustIncludeTypes.join(" or ") + " (got " + r.deck.slides.map(s => s.type).join(", ") + ")");
    if (e.language === "es") { const txt = r.deck.slides.map(s => Core.slideTexts(s).map(t => t[1]).join(" ")).join(" ").toLowerCase(); if (!/\b(el|la|los|las|de|para|una|que|en)\b/.test(txt)) fails.push("deck not in Spanish"); }
    const n = r.deck.slides.length;
    if (n < e.minSlides || n > e.maxSlides) fails.push("slide count " + n + " outside " + e.minSlides + "-" + e.maxSlides);
    const hard = (r.lintIssues || r.issues).filter(i => i.sev === "hard");
    if (hard.length) fails.push("hard lint issues after repair: " + hard.map(i => "s" + (i.slide + 1) + " " + i.msg).join(" | "));
    if (e.language === "de") {
      const txt = r.deck.slides.map(s => Core.slideTexts(s).map(t => t[1]).join(" ")).join(" ").toLowerCase();
      if (!/\b(und|der|die|das|ist|mit)\b/.test(txt)) fails.push("deck not in German");
    }
  }
  return fails;
}

(async () => {
  const results = {};
  const byId = Object.fromEntries(cases.map(c => [c.id, c]));
  const indep = cases.filter(c => !c.dependsOn), dep = cases.filter(c => c.dependsOn);
  const runOne = async c => {
    const t0 = Date.now();
    let r;
    try {
      if (c.dependsOn) {
        const base = results[c.dependsOn], bc = byId[c.dependsOn];
        if (!base || base.result.action !== "deck") r = { action: "error", reason: "base case produced no deck" };
        else r = await Core.run(p => ask(p, c.id), { brief: bc.brief, sources: bc.sources, deck: base.result.deck, instruction: c.instruction });
      } else r = await Core.run(p => ask(p, c.id), { brief: c.brief, sources: c.sources });
    } catch (e) { r = { action: "error", reason: String(e) }; }
    const fails = check(c, r);
    results[c.id] = { id: c.id, name: c.name, expect: c.expect, result: r, fails, pass: !fails.length, claimFlags: (r.claimIssues || []).map(i => "s" + (i.slide + 1) + " " + i.msg), secs: Math.round((Date.now() - t0) / 1000) };
    console.log(c.id, fails.length ? "FAIL" : "PASS", results[c.id].secs + "s", fails.join(" ; "), "| claim flags:", results[c.id].claimFlags.length);
  };
  const pool = async (list, n) => { const q = list.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await runOne(q.shift()); })); };
  await pool(indep, 6);
  await pool(dep, 1);
  const arr = cases.map(c => results[c.id]);
  const hits = arr.filter(x => x.pass).length;
  fs.writeFileSync(OUT, JSON.stringify({ ranAt: new Date().toISOString(), hits, total: arr.length, results: arr }, null, 2));
  console.log("\nHIT RATE " + hits + "/" + arr.length);
})();
