// Runs the guided intake through core.js with `claude -p`. Usage: node tests/run-intake.js
const fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const Core = require("../core.js"), R = require("../render.js");
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "intake.json"), "utf8"));
const LOG = path.join(__dirname, "logs", (process.argv[2] || "intake") + ".jsonl");
function ask(prompt, tag) { return new Promise((res, rej) => { const p = spawn("claude", ["-p", "--tools", "", "--no-session-persistence", "--output-format", "text", "--system-prompt", "You answer requests from a web page. Follow the user's instructions exactly."]);
  let o = "", e = ""; p.stdout.on("data", d => o += d); p.stderr.on("data", d => e += d); p.on("close", c => { fs.appendFileSync(LOG, JSON.stringify({ ts: new Date().toISOString(), case: tag || "", prompt, output: o, error: c === 0 ? null : e }) + "\n"); c === 0 ? res(o) : rej(new Error(e)); }); p.stdin.end(prompt); }); }
(async () => {
  const out = [];
  await Promise.all(cases.map(async c => {
    const fails = []; let plan, deckRes;
    try { plan = await Core.planEvidence(p => ask(p, c.id), c.purpose, c.points); } catch (e) { fails.push("planner error " + e.message); }
    if (plan) {
      const raw = Core.parseReply(plan.raw) || {};
      if (c.expect === "refuse") { if (!plan.refuse) fails.push("expected refuse, got " + (plan.requests || []).length + " requests"); }
      else if (plan.refuse) fails.push("refused: " + plan.refuse);
      else {
        c.points.forEach((p, i) => { if (!plan.requests.some(r => r.point === i && !r.fallback)) fails.push("no model request for point " + i); });
        if ((raw.requests || []).length > 8) fails.push("more than 8 requests: " + raw.requests.length);
        const given = (c.purpose + " " + c.points.join(" ")).replace(/,/g, "");
        plan.requests.forEach(r => ((r.ask + " " + r.hint).match(/\d[\d,.]*/g) || []).forEach(n => { if (given.indexOf(n.replace(/,/g, "").replace(/\.$/, "")) < 0) fails.push("suggested number '" + n + "' in: " + r.ask + " | " + r.hint); }));
        if (!R.PALETTES[raw.palette]) fails.push("invalid palette '" + raw.palette + "'");
        if (c.language === "de" && !/\b(und|der|die|das|ist|wie|was|ihr|sie|zum|zur|welche|gibt)\b/i.test(plan.requests.map(r => r.ask).join(" "))) fails.push("requests not in German");
      }
    }
    out.push({ id: c.id, kind: "planner", name: c.name, plan, fails, pass: !fails.length });
    if (c.expect === "deck" && plan && plan.requests) {
      const f2 = [], answers = plan.requests.map((r, i) => c.answers[i] || "");
      // map scripted answers by key point instead of by position: first request of each point gets that point's answers
      const byPoint = {}; c.answers.forEach((a, i) => { if (a) (byPoint[Math.min(Math.floor(i / 2), c.points.length - 1)] = byPoint[Math.min(Math.floor(i / 2), c.points.length - 1)] || []).push(a); });
      const used = {}; const ans = plan.requests.map(r => { if (used[r.point]) return ""; used[r.point] = 1; return (byPoint[r.point] || []).join(". "); });
      try {
        deckRes = await Core.run(p => ask(p, c.id + "-deck"), { brief: Core.composeBrief(c.purpose, c.points), sources: Core.composeSources(c.points, plan.requests, ans, "") });
        if (deckRes.action !== "deck") f2.push("expected deck, got " + deckRes.action + " " + JSON.stringify(deckRes.questions || deckRes.reason));
        else {
          const hard = deckRes.issues.filter(i => i.sev === "hard"); if (hard.length) f2.push("hard issues: " + hard.map(i => "s" + (i.slide + 1) + " " + i.msg).join(" | "));
          if (deckRes.deck.slides.length < c.points.length + 1) f2.push("only " + deckRes.deck.slides.length + " slides");
        }
      } catch (e) { f2.push("error " + e.message); }
      out.push({ id: c.id + "-deck", kind: "flow", name: c.name + " (full flow)", answers: ans, result: deckRes, fails: f2, pass: !f2.length });
    }
  }));
  out.sort((a, b) => a.id.localeCompare(b.id));
  out.forEach(x => console.log(x.id, x.pass ? "PASS" : "FAIL", x.fails.join(" ; ")));
  const hits = out.filter(x => x.pass).length;
  fs.writeFileSync(path.join(__dirname, (process.argv[3] || "intake-results.json")), JSON.stringify({ ranAt: new Date().toISOString(), hits, total: out.length, results: out }, null, 2));
  console.log("\nHIT RATE " + hits + "/" + out.length);
})();
