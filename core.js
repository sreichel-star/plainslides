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
      "\n\nFix every violation: remove or rewrite any number, name, quote or claim the sources do not support (say what data is missing in the notes instead). Change nothing else. Reply with the full deck JSON {\"action\":\"deck\",\"deck\":{...}}.";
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
    const dropped = deck.slides.filter(s => !s || !C[s.type]).map(s => (s && s.type) || "empty");
    deck.slides = deck.slides.filter(s => s && C[s.type]);
    if (dropped.length) errors.push("Removed " + dropped.length + " slide" + (dropped.length > 1 ? "s" : "") + " of unsupported type: " + dropped.join(", "));
    deck.slides.forEach(s => {
      if (!C[s.type].variants[s.variant]) s.variant = Object.keys(C[s.type].variants)[0];
      if (s.items) s.items = s.items.filter(x => typeof x === "string").map(x => x.replace(/\.$/, ""));
      ["items", "steps", "stats", "data", "events", "children", "people", "stages", "quadrants", "rows", "columns", "labels", "series", "options"].forEach(k => { if (s[k] != null && !Array.isArray(s[k])) delete s[k]; });
      if (s.type === "compare") ["left", "right"].forEach(k => { s[k] = s[k] || { label: "", items: [] }; s[k].items = s[k].items || []; });
    });
    if (!deck.slides.length) return { deck: null, errors: errors.concat("Deck has no valid slides") };
    return { deck, errors, dropped };
  }


  // ---------- fact checks (v2, Dec 11, after the peer code review) ----------
  const ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const SCALE = { k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, million: 1e6, bn: 1e9, b: 1e9, billion: 1e9 };
  const UNITS = /^(second|minute|min|hour|hr|day|week|month|year|yr|quarter|percent|times)s?$/;
  const COMPARE_WORDS = ["doubled", "tripled", "quadrupled", "halved", "twice"];
  const RATIO = { doubled: [1.8, 3], twice: [1.8, 3], tripled: [2.8, 4], quadrupled: [3.7, 5], halved: [1.8, 2.5] };
  const URGENCY = ["today", "this meeting", "this week", "this month", "immediately", "right away", "hoy", "esta semana", "heute"];
  const NAME_OK = /^(I|Q[1-4]|H[12]|FY\d*|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)$/;
  const wordsRe = "(?:(?:" + Object.keys(TENS).join("|") + ")(?:[- ](?:" + Object.keys(ONES).filter(k => ONES[k] && ONES[k] < 10).join("|") + "))?|" + Object.keys(ONES).join("|") + "|a|half a|a half)";
  const NUM_RE = new RegExp("([$€£])?\\s?(?:(\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.(\\d+))?|\\b(" + wordsRe + ")\\b)(?:\\s?(%|percent\\b|prozent\\b|k\\b|mm?\\b|bn\\b|b\\b|thousand\\b|million\\b|billion\\b|x\\b|hundred\\b))?(?:\\s?(thousand|million|billion)\\b)?([\\s-]+([a-zá-ú]+))?", "gi");
  const UNIT_ALIAS = { yr: "year", yrs: "year", hr: "hour", hrs: "hour", min: "minute", mins: "minute", wk: "week", wks: "week", mo: "month", mos: "month" };
  function unitOf(w) { w = (w || "").toLowerCase(); return UNIT_ALIAS[w] || w.replace(/s$/, ""); }
  function wordVal(w) {
    w = w.toLowerCase().replace(/-/g, " ");
    if (w === "a") return 1; if (w === "half a" || w === "a half") return 0.5;
    if (ONES[w] != null) return ONES[w];
    const [t, o] = w.split(" "); return TENS[t] + (o ? ONES[o] : 0);
  }
  // Every figure in a text: value, kind (money|pct|ratio|plain), the word after it, the matched text.
  function numbersIn(text) {
    const out = [];
    String(text || "").replace(NUM_RE, (m, cur, int, frac, word, suf, suf2, _n, next) => {
      let v, isWord = !!word;
      if (isWord) { v = wordVal(word); const sc = (suf || "").toLowerCase(); if (!/^(hundred|thousand|million|billion)$/.test(sc) && !suf2 && (v === 1 || v === 0.5)) return m; }
      else v = parseFloat(int.replace(/,/g, "") + (frac ? "." + frac : ""));
      let kind = cur ? "money" : "plain";
      [suf, suf2].forEach(x => { x = (x || "").toLowerCase(); if (x === "%" || x === "percent" || x === "prozent") kind = "pct"; else if (x === "x") kind = "ratio"; else if (x === "hundred") v *= 100; else if (SCALE[x] && !(isWord && x.length < 3)) v *= SCALE[x]; });
      if (next && /^(dollars?|usd|euros?)$/i.test(next)) kind = "money";
      if (next && /^times$/i.test(next)) kind = "ratio";
      out.push({ v: Math.round(v * 1000) / 1000, kind, next: unitOf(next), word: (next || "").toLowerCase(), text: m.replace(/[\s-]+[a-zá-ú]+$/i, "").trim(), digits: !isWord });
      return m;
    });
    return out;
  }
  function normQ(q) { return String(q).toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9á-ú' ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function corpusOf(sources, brief) {
    const text = ((sources || "") + " \n " + (brief || "")).toLowerCase();
    const nums = numbersIn(text.replace(/(^|\n)\s*\d{1,2}[.)]\s+/g, "$1"));
    return { text, norm: " " + normQ(text) + " ", nums, words: new Set(text.match(/[a-zá-ú]+/g) || []) };
  }
  const near = (a, b) => Math.abs(a - b) <= Math.max(0.005 * Math.abs(b), 1e-9);
  function compatible(n, c) { return n.kind === c.kind || (n.kind === "plain" && c.kind !== "ratio") || (n.kind === "money" && c.kind === "plain"); }
  function derived(n, cs) {
    if (n.kind === "plain" && n.v < 10) return false;
    const pool = cs.filter(c => n.kind === "pct" || n.kind === "ratio" || compatible(n, c)).slice(0, 60);
    for (let a = 0; a < pool.length; a++) for (let b = 0; b < pool.length; b++) {
      if (a === b) continue; const x = pool[a].v, y = pool[b].v;
      if (n.kind !== "ratio" && n.kind !== "pct" && (near(n.v, x + y) || near(n.v, x - y))) return true;
      if (y && (n.kind === "ratio" || n.kind === "plain") && Math.abs(n.v - x / y) < 0.05 * Math.max(1, n.v)) return true;
      if (y && n.kind === "pct" && pool[a].kind === pool[b].kind && (Math.abs(n.v - 100 * x / y) < 0.6 || Math.abs(n.v - 100 * (x - y) / y) < 0.6)) return true;
      if (n.kind === "pct" && pool[a].kind === "pct" && pool[b].kind === "pct" && near(n.v, x - y)) return true;
    }
    return false;
  }
  function checkNumbers(text, cx) {
    const out = [], seen = new Set();
    numbersIn(text).forEach(n => {
      if (seen.has(n.text)) return; seen.add(n.text);
      if (!n.digits && n.v < 10 && n.kind === "plain") { if (UNITS.test(n.next) && !cx.nums.some(c => near(n.v, c.v))) out.push({ sev: "soft", rule: "derived", msg: "\"" + n.text + " " + n.word + "\" is not in the sources; check it" }); return; }
      const same = cx.nums.filter(c => near(n.v, c.v) && compatible(n, c));
      if (same.length) {
        // The value exists, but only with a different time unit or noun (C3: "40% churn" vs "40 minutes"; C5).
        const unitN = UNITS.test(n.next), units = same.map(c => c.next);
        if (n.next && !units.includes(n.next) && (unitN || units.every(u => UNITS.test(u)))) out.push({ sev: "hard", rule: "unsourced", msg: "\"" + n.text + " " + n.word + "\": the sources give this figure only as " + same[0].text + " " + same[0].word });
        return;
      }
      if (derived(n, cx.nums)) { out.push({ sev: "soft", rule: "derived", msg: "\"" + n.text + "\" is not in the sources but matches a sum, difference or ratio of sourced figures; check the arithmetic" }); return; }
      out.push({ sev: "hard", rule: "unsourced", msg: "Number \"" + n.text + "\" not found in brief or sources; remove it or use a sourced figure" });
    });
    return out;
  }
  function quotesOn(s) {
    const out = [];
    if (s.type === "quote" && s.quote) out.push(String(s.quote).replace(/^["“]|["”]$/g, ""));
    slideTexts(s).forEach(([p, t]) => { if (p === "quote") return; String(t).replace(/["“]([^"“”]{12,})["”]/g, (m, q) => { out.push(q); return m; }); });
    return out.filter(q => normQ(q).split(" ").length >= 3);
  }
  function namesOn(texts, cx) {
    const out = new Set();
    texts.forEach(([p, t]) => {
      if (/(^|\.)(variant|type|icon)$/.test(p)) return;
      String(t).split(/(?<=[.!?:;])\s+|\n+|\s+[–—-]\s+/).forEach(sent => {
        const ws = sent.match(/[A-Za-zÀ-ÿ][\wÀ-ÿ'&.-]*/g) || [];
        ws.slice(1).forEach(w => {
          w = w.replace(/['.]s?$/, "");
          if (!/^[A-Z][a-zà-ÿ]+([A-Z][a-z]+)*$/.test(w) || NAME_OK.test(w) || /(an|ese|ish)$/.test(w)) return;
          if (!cx.words.has(w.toLowerCase())) out.add(w);
        });
      });
    });
    return Array.from(out);
  }

  // Model claim check: lists statements in words that the sources do not support (invented causes, anecdotes, urgency).
  function buildClaimCheckPrompt(brief, sources, deck) {
    return [
      "You are a strict fact checker for a slide deck. The SOURCES and BRIEF are the only facts the deck may use.",
      "List every statement on a slide (not in notes) that the sources do not support: an invented cause or explanation, anecdote, story, customer, name, place, deadline or urgency, a number used for something other than what the source says, or a claim stronger than the source (a projection stated as a result, a region stated as a city).",
      "Do not list style issues, reasonable summaries, or the deck's ask itself unless it adds a deadline or amount the brief does not give.",
      "", "=== BRIEF ===", String(brief || "").trim(),
      "", "=== SOURCES ===", (String(sources || "").trim().slice(0, 40000) || "(none: only the brief)"),
      "", "=== DECK (slides numbered from 1) ===", JSON.stringify((deck.slides || []).map((s, i) => { const o = Object.assign({ slide: i + 1 }, s); delete o.notes; delete o.variant; delete o._from; return o; })),
      "", 'Reply with ONLY JSON: {"unsupported":[{"slide":1,"text":"exact words from the slide","why":"one short sentence"}]} or {"unsupported":[]}'
    ].join("\n");
  }
  async function checkClaims(ask, brief, sources, deck) {
    const reply = parseReply(await ask(buildClaimCheckPrompt(brief, sources, deck)));
    const list = reply && Array.isArray(reply.unsupported) ? reply.unsupported : [];
    const n = (deck.slides || []).length;
    return list.filter(x => x && Number.isInteger(+x.slide) && +x.slide >= 1 && +x.slide <= n && typeof x.text === "string")
      .map(x => ({ slide: +x.slide - 1, sev: "hard", rule: "claim", msg: "Unsupported claim \"" + x.text.slice(0, 90) + "\": " + String(x.why || "not in the sources").slice(0, 120) }));
  }

  // Deterministic AI-tell check. severity: "hard" (auto-repair) or "soft" (shown only).
  function lint(deck, sources, brief) {
    const issues = [];
    const cx = corpusOf(sources, brief);
    const deckText = (deck.slides || []).map(s => slideTexts(s).map(t => t[1]).join(" ")).join(" ").toLowerCase();
    const english = (deckText.match(/\b(the|and|of|to|is|for|we|our)\b/g) || []).length >= (deckText.match(/\b(und|der|die|das|ist|mit|el|los|las|para|que|una|y)\b/g) || []).length;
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
      // Unsourced numbers (v2, Dec 11): whole-value matching, single digits, number words, units.
      checkNumbers(all, cx).forEach(x => issues.push(Object.assign({ slide: i }, x)));
      // Comparison words ("doubled") must be in the sources.
      COMPARE_WORDS.forEach(w => {
        if (!new RegExp("\\b" + w + "\\b", "i").test(all) || new RegExp("\\b" + w, "i").test(cx.text)) return;
        const [lo, hi] = RATIO[w], ok = cx.nums.some(a => cx.nums.some(b => a !== b && a.kind === b.kind && b.v && a.v / b.v >= lo && a.v / b.v <= hi));
        issues.push(ok ? { slide: i, sev: "soft", rule: "derived", msg: "\"" + w + "\" is not in the sources; check the sourced figures support it" } : { slide: i, sev: "hard", rule: "unsourced", msg: "\"" + w + "\" is not in the brief or sources and no sourced figures support it" });
      });
      // Quotes: every quoted passage on any slide must appear in full in the sources.
      quotesOn(s).forEach(q => { if (cx.norm.indexOf(normQ(q)) < 0) issues.push({ slide: i, sev: "hard", rule: "quote", msg: "Quote \"" + q.slice(0, 60) + (q.length > 60 ? "..." : "") + "\" not found word for word in the sources" }); });
      // Names: capitalised words mid-sentence that the sources never mention.
      if (english) namesOn(texts, cx).forEach(n => issues.push({ slide: i, sev: "hard", rule: "name", msg: "Name \"" + n + "\" not found in brief or sources" }));
      // Deadlines and urgency the user never gave.
      URGENCY.forEach(u => { if (new RegExp("(^|[^a-z\u00e1-\u00fa])" + u + "(?!['\u2019]s)([^a-z\u00e1-\u00fa]|$)", "i").test(lower) && cx.text.indexOf(u) < 0) issues.push({ slide: i, sev: "soft", rule: "urgency", msg: "Deadline \"" + u + "\" is not in the brief; check the timing is real" }); });
      if (i > 0 && s.type === slides[i - 1].type) { run++; if (run === 3) issues.push({ slide: i, sev: "soft", rule: "monotony", msg: "Three '" + s.type + "' slides in a row" }); } else run = 1;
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
  async function run(ask, { brief, sources, answers, deck, instruction, onStage, claimCheck }) {
    const stage = onStage || (() => {});
    stage("Writing the deck");
    const prompt = deck && instruction ? buildRevisePrompt(brief, sources, deck, instruction) : buildPrompt(brief, sources, answers);
    const raw1 = await ask(prompt);
    let reply = parseReply(raw1);
    if (!reply || !reply.action) return { action: "error", raw: raw1, reason: "Reply was not valid JSON" };
    if (reply.action !== "deck") return Object.assign({ raw: raw1 }, reply);
    let v = validate(reply.deck);
    if (!v.deck) return { action: "error", raw: raw1, reason: v.errors.join("; ") };
    const notices = v => (v.dropped || []).length ? [{ slide: 0, sev: "soft", rule: "dropped", msg: v.errors[0] + ". Ask for it again in another form if you need it" }] : [];
    const claims = async d => { if (claimCheck === false) return []; try { return await checkClaims(ask, brief, sources, d); } catch (e) { return [{ slide: 0, sev: "soft", rule: "claim", msg: "Claim check did not run (" + (e.code || e.message || e) + "); check every claim yourself" }]; } };
    stage("Checking claims against your evidence");
    let claimIssues = await claims(v.deck);
    let issues = lint(v.deck, sources, brief).concat(notices(v));
    const firstIssues = issues.concat(claimIssues);
    let repaired = false;
    const toFix = firstIssues.filter(i => i.sev === "hard");
    if (toFix.length) {
      stage("Fixing " + toFix.length + " problems");
      const raw2 = await ask(buildRepairPrompt(brief, sources, v.deck, toFix));
      const r2 = parseReply(raw2);
      if (r2 && r2.action === "deck") {
        const v2 = validate(r2.deck);
        if (v2.deck) {
          v = v2; repaired = true;
          stage("Rechecking claims");
          claimIssues = await claims(v.deck);
          issues = lint(v.deck, sources, brief).concat(notices(v));
        }
      }
    }
    return { action: "deck", deck: v.deck, issues: issues.concat(claimIssues), lintIssues: issues, claimIssues, firstIssues, repaired, raw: raw1 };
  }

  const api = { numbersIn, checkNumbers, checkClaims, buildClaimCheckPrompt, buildEvidencePrompt, validatePlan, planEvidence, composeBrief, composeSources, direction, BANNED, MAX_SLIDES, slideTexts, wordCount, systemRules, buildPrompt, buildRevisePrompt, buildRepairPrompt, parseReply, validate, lint, run };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PlainCore = api;
})(typeof window !== "undefined" ? window : globalThis);
