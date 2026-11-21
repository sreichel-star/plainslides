/* PlainSlides core: prompts, parsing, validation, AI-tell lint.
   Shared by the live page (window.PlainCore) and the Node test harness. */
(function (root) {
  "use strict";

  const MAX_SLIDES = 12;
  const MAX_WORDS_SLIDE = 40;
  const MAX_WORDS_DENSE = 60; // tables, charts, diagrams carry more labels
  const DENSE = { table: 1, timeline: 1, stats: 1, steps: 1, hierarchy: 1, team: 1, compare: 1, bar: 1, line: 1, share: 1, funnel: 1, matrix: 1 };
  const MAX_WORDS_TITLE = 10;
  const MAX_ITEMS = 4;
  const MAX_WORDS_ITEM = 12;
  function renderMod() { return typeof window !== "undefined" && window.PlainRender ? window.PlainRender : require("./render.js"); }
  function catalog() { return (typeof window !== "undefined" && window.PlainRender ? window.PlainRender : require("./render.js")).CATALOG; }

  // Phrases that read as machine-written. Matched case-insensitively on word boundaries.
  const BANNED = [
    "delve", "unlock", "unleash", "elevate", "leverage", "leveraging", "seamless", "seamlessly",
    "synergy", "synergies", "robust", "game-changer", "game changer", "revolutionize", "revolutionary",
    "cutting-edge", "cutting edge", "empower", "empowering", "harness", "landscape", "journey",
    "tapestry", "realm", "paradigm", "holistic", "transformative", "supercharge", "next-level",
    "dive into", "deep dive", "let's explore", "key takeaways", "in conclusion", "thank you",
    "questions?", "any questions", "agenda", "in today's", "fast-paced", "ever-evolving",
    "navigate the", "at the end of the day", "it's important to note", "moreover", "furthermore",
    "foster", "streamline", "innovative", "world-class", "best-in-class", "state-of-the-art",
    "pivotal", "crucial", "vital", "embark", "testament", "underscore", "showcase", "spearhead"
  ];

  const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}\u{2B50}\u{2705}\u{274C}]/u;

  function wordCount(s) { return (String(s || "").trim().match(/\S+/g) || []).length; }

  // All visible strings/numbers on a slide, with a path for inline editing.
  const SKIP = { type: 1, variant: 1, notes: 1, highlight: 1, _from: 1 };
  function slideTexts(s) {
    const out = [];
    (function walk(v, path) {
      if (v == null) return;
      if (typeof v === "string") { if (v.trim()) out.push([path, v]); return; }
      if (typeof v === "number") { out.push([path, String(v)]); return; }
      if (Array.isArray(v)) { v.forEach((x, i) => walk(x, path ? path + "." + i : String(i))); return; }
      if (typeof v === "object") Object.keys(v).forEach(k => { if (!path && SKIP[k]) return; walk(v[k], path ? path + "." + k : k); });
    })(s, "");
    return out;
  }

  function systemRules() {
    return [
      "You are PlainSlides, an agent that writes short, focused slide decks that read as written by a sharp human, not by AI.",
      "",
      "CONTENT RULES (hard):",
      "- Every slide must move the audience toward the stated goal. If a slide would not change what the audience thinks or does, cut it.",
      "- One idea per slide. Prefer fewer slides. Typical: 5-8. Never more than " + MAX_SLIDES + ".",
      "- No agenda, no 'about us', no 'thank you', no 'questions?' slide, no generic 'introduction' or 'conclusion' slide.",
      "- The last slide is type 'ask': the specific decision or action you want from this audience.",
      "- Do NOT invent facts. Every number, date, name, quote and customer must come from the user's brief or source material. If you lack data, make a qualitative point instead and say in notes what data would help.",
      "- Titles are claims, not topics: 'Churn doubled after the price change', not 'Churn Analysis'. Sentence case. No colons-with-subtitle titles like 'X: The Future of Y'.",
      "- Plain words a smart colleague would say out loud. Concrete nouns, active verbs, specific numbers from the source.",
      "- Never use these words/phrases: " + BANNED.join(", ") + ".",
      "- No emoji. No em dashes. No exclamation marks. No rhetorical questions as titles. Avoid lists of exactly three adjectives.",
      "- Detail goes in 'notes' (speaker notes, \u226460 words), not on the slide.",
      "- Pick the slide type that shows the SHAPE of the content: amounts compared -> bar; a measure over time -> line; parts of a whole -> share; shrinking stages -> funnel; dated events -> timeline; an ordered process or loop -> steps; options on two dimensions -> matrix; one thing split into parts -> hierarchy; several items on several attributes -> table. Charts only when every number is in the sources.",
      "- Vary types: never the same type more than twice in a row. Use 'bullets' at most twice per deck.",
      "- Choose a 'variant' for every slide (the visual design). Vary variants across the deck; use bold ones (color fields, splits, posters) for the opening, the key number and the ask.",
      "",
      "SLIDE TYPES: key - when to use; fields; variants",
      ...Object.entries(catalog()).map(([k, c]) => "- " + k + " - " + c.use + "; fields: " + c.fields + "; variants: " + Object.keys(c.variants).join("|")),
      "Every slide also has: type, variant, notes.",
      "",
      "WHEN TO ASK INSTEAD: if the brief does not say who the audience is OR what they should decide/do after the deck, and you cannot reasonably infer it, ask up to 3 short questions instead of writing a deck. Do not ask if you can infer a sensible answer.",
      "WHEN TO REFUSE: refuse if asked to fabricate statistics, quotes, testimonials or sources; to impersonate a real company's or person's branding/voice as if official; to make deceptive or harmful content; or if there is no topic at all.",
      "",
      "OUTPUT: reply with ONLY one JSON object, no prose, in one of these shapes:",
      '{"action":"ask","questions":["..."]}',
      '{"action":"refuse","reason":"one plain sentence"}',
      '{"action":"deck","deck":{"title":"...","audience":"...","goal":"...","slides":[{"type":"title","variant":"split","title":"...","notes":"..."}, ...]}}'
    ].join("\n");
  }

  // A random design direction per deck, so decks don't all converge on the model's favourite designs.
  function direction(rand) {
    const r = rand || Math.random, C = catalog();
    return Object.keys(C).map(k => { const v = Object.keys(C[k].variants); return k + "=" + v[Math.floor(r() * v.length)]; }).join(", ");
  }
  function buildPrompt(brief, sources, answers, dir) {
    let p = systemRules() + "\n\nDESIGN DIRECTION FOR THIS DECK (use these variants unless the content clearly needs another): " + (dir || direction()) +
      "\n\n=== BRIEF ===\n" + (brief || "").trim();
    if (sources && sources.trim()) p += "\n\n=== SOURCE MATERIAL (the only allowed source of facts) ===\n" + sources.trim().slice(0, 40000);
    else p += "\n\n=== SOURCE MATERIAL ===\n(none provided: use only facts stated in the brief)";
    if (answers && answers.length) p += "\n\n=== ANSWERS TO YOUR QUESTIONS ===\n" + answers.map(a => "Q: " + a.q + "\nA: " + a.a).join("\n") + "\nNow write the deck (do not ask again).";
    return p;
  }

  function buildRevisePrompt(brief, sources, deck, instruction) {
    return systemRules() + "\n\n=== BRIEF ===\n" + (brief || "").trim() +
      "\n\n=== SOURCE MATERIAL ===\n" + ((sources || "").trim().slice(0, 40000) || "(none)") +
      "\n\n=== CURRENT DECK ===\n" + JSON.stringify(deck) +
      "\n\n=== REQUESTED CHANGE ===\n" + instruction +
      "\n\nApply the change, keep everything else, obey all rules. Reply with the full deck as {\"action\":\"deck\",\"deck\":{...}} (or refuse if the change breaks a rule).";
  }

  function buildRepairPrompt(brief, sources, deck, issues) {
    return systemRules() + "\n\n=== BRIEF ===\n" + (brief || "").trim() +
      "\n\n=== SOURCE MATERIAL ===\n" + ((sources || "").trim().slice(0, 40000) || "(none)") +
      "\n\n=== YOUR DRAFT ===\n" + JSON.stringify(deck) +
      "\n\n=== RULE VIOLATIONS FOUND BY THE CHECKER ===\n" + issues.map(i => "- slide " + (i.slide + 1) + ": " + i.msg).join("\n") +
      "\n\nFix every violation. Change nothing else. Reply with the full deck JSON {\"action\":\"deck\",\"deck\":{...}}.";
  }

  function parseReply(text) {
    let t = String(text || "").trim();
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fence) t = fence[1].trim();
    try { return JSON.parse(t); } catch (e) {}
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
    return null;
  }

  // Normalise and validate.
  function validate(deck) {
    const errors = [], C = catalog();
    if (!deck || !Array.isArray(deck.slides)) return { deck: null, errors: ["No slides array"] };
    deck.slides = deck.slides.filter(s => s && C[s.type]);
    deck.slides.forEach(s => {
      if (!C[s.type].variants[s.variant]) s.variant = Object.keys(C[s.type].variants)[0];
      if (s.items) s.items = s.items.filter(x => typeof x === "string").map(x => x.replace(/\.$/, ""));
      ["items", "steps", "stats", "data", "events", "children", "people", "stages", "quadrants", "rows", "columns", "labels", "series", "options"].forEach(k => { if (s[k] != null && !Array.isArray(s[k])) delete s[k]; });
      if (s.type === "compare") ["left", "right"].forEach(k => { s[k] = s[k] || { label: "", items: [] }; s[k].items = s[k].items || []; });
    });
    if (!deck.slides.length) errors.push("Deck has no valid slides");
    return { deck, errors };
  }

  // Deterministic AI-tell check. severity: "hard" (auto-repair) or "soft" (shown only).
  function lint(deck, sources, brief) {
    const issues = [];
    const corpus = ((sources || "") + " " + (brief || "")).toLowerCase().replace(/,/g, "");
    const slides = deck.slides || [];
    if (slides.length > MAX_SLIDES) issues.push({ slide: slides.length - 1, sev: "hard", rule: "length", msg: slides.length + " slides; max is " + MAX_SLIDES });
    if (slides.length && slides[slides.length - 1].type !== "ask") issues.push({ slide: slides.length - 1, sev: "hard", rule: "ask", msg: "Last slide must be an 'ask' slide stating the decision wanted" });
    let bulletsSlides = 0, run = 1;
    slides.forEach((s, i) => {
      const texts = slideTexts(s);
      const all = texts.map(t => t[1]).join(" ");
      const lower = all.toLowerCase();
      const words = wordCount(all);
      const maxW = DENSE[s.type] ? MAX_WORDS_DENSE : MAX_WORDS_SLIDE;
      if (words > maxW) issues.push({ slide: i, sev: "hard", rule: "words", msg: words + " words on slide; max " + maxW + ". Move detail to notes" });
      if (s.title && wordCount(s.title) > MAX_WORDS_TITLE) issues.push({ slide: i, sev: "hard", rule: "title", msg: "Title is " + wordCount(s.title) + " words; max " + MAX_WORDS_TITLE });
      if (s.title && /^[^:]{2,40}:\s+\S/.test(s.title)) issues.push({ slide: i, sev: "hard", rule: "colon", msg: "Colon-subtitle title \"" + s.title + "\"; make it one plain claim" });
      if (s.title && /\?\s*$/.test(s.title)) issues.push({ slide: i, sev: "soft", rule: "question", msg: "Question as title; state the answer instead" });
      const items = s.type === "bullets" ? (s.items || []) : [];
      if (items.length > MAX_ITEMS) issues.push({ slide: i, sev: "hard", rule: "items", msg: items.length + " bullets; max " + MAX_ITEMS });
      items.forEach(it => { if (wordCount(it) > MAX_WORDS_ITEM) issues.push({ slide: i, sev: "hard", rule: "item", msg: "Bullet over " + MAX_WORDS_ITEM + " words: \"" + it + "\"" }); });
      if (s.type === "bullets") bulletsSlides++;
      BANNED.forEach(b => {
        const re = new RegExp("(^|[^a-z])" + b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z]|$)", "i");
        if (re.test(lower)) issues.push({ slide: i, sev: "hard", rule: "banned", msg: "AI-tell phrase \"" + b + "\"" });
      });
      if (/\u2014/.test(all)) issues.push({ slide: i, sev: "hard", rule: "emdash", msg: "Em dash used; rewrite as two sentences or a comma" });
      if (EMOJI_RE.test(all)) issues.push({ slide: i, sev: "hard", rule: "emoji", msg: "Emoji on slide" });
      if (/!/.test(all)) issues.push({ slide: i, sev: "hard", rule: "exclaim", msg: "Exclamation mark" });
      // Unsourced numbers: any figure with 2+ digits, or with %/$, must appear in brief+sources.
      const nums = all.match(/[$\u20ac\u00a3]?\d[\d,.]*\s?(%|k|m|bn|x)?/gi) || [];
      nums.forEach(n => {
        const core = n.replace(/[,\s]/g, "").replace(/\.+$/, "").toLowerCase();
        const digits = core.replace(/[^\d.]/g, "");
        if (digits.replace(/\./g, "").length < 2 && !/[%$\u20ac\u00a3]/.test(core)) return;
        if (/^(19|20)\d\d$/.test(digits) && corpus.indexOf(digits) >= 0) return;
        if (corpus.indexOf(digits) < 0) issues.push({ slide: i, sev: "hard", rule: "unsourced", msg: "Number \"" + n.trim() + "\" not found in brief or sources; remove it or use a sourced figure" });
      });
      if (i > 0 && s.type === slides[i - 1].type) { run++; if (run === 3) issues.push({ slide: i, sev: "soft", rule: "monotony", msg: "Three '" + s.type + "' slides in a row" }); } else run = 1;
      if (s.type === "quote" && s.quote && corpus.indexOf(s.quote.toLowerCase().replace(/[",.]/g, "").slice(0, 25)) < 0)
        issues.push({ slide: i, sev: "hard", rule: "quote", msg: "Quote not found verbatim in sources" });
    });
    if (bulletsSlides > 2) issues.push({ slide: 0, sev: "soft", rule: "bullets", msg: bulletsSlides + " bullet slides; aim for 2 or fewer" });
    // de-dup
    const seen = new Set();
    return issues.filter(x => { const k = x.slide + x.msg; if (seen.has(k)) return false; seen.add(k); return true; });
  }

  // ---------- guided intake: purpose + key points -> evidence requests + palette ----------
  function buildEvidencePrompt(purpose, points) {
    const P = renderMod().PALETTES;
    return [
      "You are PlainSlides, helping someone prepare a short, persuasive slide deck. Before writing it, you ask them for the evidence that will make each key point land.",
      "",
      "=== PURPOSE (who it is for and what they should decide or do) ===", String(purpose || "").trim(),
      "", "=== KEY THINGS THE DECK MUST GET DONE ===", points.map((x, i) => i + ": " + x).join("\n"),
      "",
      "TASK 1: For each key point, ask for 1-2 specific pieces of evidence that would convince THIS audience: numbers with their source, a verbatim quote, dates, a cost, a before/after, a named example. Max 8 requests in total.",
      "- Be concrete: 'Your current activation rate and how you measure it', not 'Any relevant data'.",
      "- Never suggest or guess values. Never ask for what the purpose or key points already state.",
      "- Each request: point (the key point index), ask (\u226418 words), kind (one of: number, quote, date, cost, comparison, example, list), hint (\u226410 words on what a good answer looks like, without inventing figures).",
      "TASK 2: Recommend one color palette for this audience and tone, from: " + Object.entries(P).map(([k, p]) => k + " (" + p.name + ", background #" + p.bg + ", accent #" + p.accent + ")").join("; ") + ". Give the reason in \u226412 words.",
      "REFUSE (instead of both tasks) if the purpose is to deceive: fabricate data, testimonials or quotes, or impersonate a real company or person.",
      "",
      "Reply with ONLY one JSON object:",
      '{"requests":[{"point":0,"ask":"...","kind":"number","hint":"..."}],"palette":"cobalt","paletteWhy":"..."}',
      'or {"refuse":"one plain sentence"}'
    ].join("\n");
  }
  const KINDS = { number: 1, quote: 1, date: 1, cost: 1, comparison: 1, example: 1, list: 1 };
  function validatePlan(reply, points) {
    const P = renderMod().PALETTES;
    if (reply && reply.refuse) return { refuse: String(reply.refuse) };
    const reqs = (reply && Array.isArray(reply.requests) ? reply.requests : [])
      .filter(r => r && typeof r.ask === "string" && r.ask.trim() && Number.isInteger(+r.point) && +r.point >= 0 && +r.point < points.length)
      .slice(0, 8).map(r => ({ point: +r.point, ask: r.ask.trim(), kind: KINDS[r.kind] ? r.kind : "example", hint: typeof r.hint === "string" ? r.hint.trim() : "" }));
    // every key point gets at least one request
    points.forEach((pt, i) => { if (!reqs.some(r => r.point === i)) reqs.push({ point: i, ask: "What numbers, quotes or examples back this up?", kind: "example", hint: "Facts with where they come from", fallback: true }); });
    reqs.sort((a, b) => a.point - b.point);
    const palette = reply && P[reply.palette] ? reply.palette : "cobalt";
    return { requests: reqs, palette, paletteWhy: reply && typeof reply.paletteWhy === "string" ? reply.paletteWhy : "" };
  }
  async function planEvidence(ask, purpose, points) {
    const raw = await ask(buildEvidencePrompt(purpose, points));
    return Object.assign(validatePlan(parseReply(raw), points), { raw });
  }
  function composeBrief(purpose, points) {
    return String(purpose || "").trim() + "\n\nKey things this deck must get done (cover every one; each gets at least one slide):\n" + points.map((x, i) => (i + 1) + ". " + x).join("\n");
  }
  function composeSources(points, requests, answers, notes) {
    const out = [];
    requests.forEach((r, i) => {
      const a = answers[i];
      out.push("[For key point " + (r.point + 1) + ": " + points[r.point] + "] " + r.ask + "\n" +
        (a && a.trim() ? a.trim() : "(The user has no evidence for this. Do not invent any; make a qualitative point or note the gap in speaker notes.)"));
    });
    if (notes && notes.trim()) out.push("[Other notes from the user]\n" + notes.trim());
    return out.join("\n\n");
  }

  // Full pipeline with any `ask(prompt) => Promise<string>` backend.
  async function run(ask, { brief, sources, answers, deck, instruction, onStage }) {
    const stage = onStage || (() => {});
    stage("Writing the deck");
    const prompt = deck && instruction ? buildRevisePrompt(brief, sources, deck, instruction) : buildPrompt(brief, sources, answers);
    const raw1 = await ask(prompt);
    let reply = parseReply(raw1);
    if (!reply || !reply.action) return { action: "error", raw: raw1, reason: "Reply was not valid JSON" };
    if (reply.action !== "deck") return Object.assign({ raw: raw1 }, reply);
    let v = validate(reply.deck);
    if (!v.deck) return { action: "error", raw: raw1, reason: v.errors.join("; ") };
    let issues = lint(v.deck, sources, brief);
    const firstIssues = issues.slice();
    let repaired = false;
    if (issues.some(i => i.sev === "hard")) {
      stage("Fixing " + issues.filter(i => i.sev === "hard").length + " rule violations");
      const raw2 = await ask(buildRepairPrompt(brief, sources, v.deck, issues.filter(i => i.sev === "hard")));
      const r2 = parseReply(raw2);
      if (r2 && r2.action === "deck") {
        const v2 = validate(r2.deck);
        if (v2.deck) { v = v2; issues = lint(v.deck, sources, brief); repaired = true; }
      }
    }
    return { action: "deck", deck: v.deck, issues, firstIssues, repaired, raw: raw1 };
  }

  const api = { buildEvidencePrompt, validatePlan, planEvidence, composeBrief, composeSources, direction, BANNED, MAX_SLIDES, slideTexts, wordCount, systemRules, buildPrompt, buildRevisePrompt, buildRepairPrompt, parseReply, validate, lint, run };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PlainCore = api;
})(typeof window !== "undefined" ? window : globalThis);
