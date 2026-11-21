/* PlainSlides render: a catalog of slide types, each with several distinct designs.
   Deck JSON + look -> element model (inches, points) -> HTML/SVG preview, canvas (PDF), PptxGenJS shapes. */
(function (root) {
  "use strict";
  const W = 13.333, H = 7.5, MX = 0.85, CW = W - 2 * MX;

  // ---------- looks: fonts x palettes ----------
  const FONTS = {
    swiss:     { name: "Swiss",     note: "Schibsted Grotesk",                  head: "Schibsted Grotesk",   body: "Schibsted Grotesk", mono: "IBM Plex Mono", headWeight: 700, px: { head: "Arial", body: "Arial", mono: "Courier New" } },
    technical: { name: "Technical", note: "IBM Plex Sans + Mono",               head: "IBM Plex Sans",       body: "IBM Plex Sans",     mono: "IBM Plex Mono", headWeight: 600, px: { head: "Arial", body: "Arial", mono: "Courier New" } },
    report:    { name: "Report",    note: "Source Serif + Source Sans",         head: "Source Serif 4",      body: "Source Sans 3",     mono: "IBM Plex Mono", headWeight: 600, quoteItalic: true, px: { head: "Georgia", body: "Arial", mono: "Courier New" } },
    editorial: { name: "Editorial", note: "Newsreader + Inter",                 head: "Newsreader",          body: "Inter",             mono: "IBM Plex Mono", headWeight: 600, quoteItalic: true, px: { head: "Georgia", body: "Arial", mono: "Courier New" } },
    poster:    { name: "Poster",    note: "Archivo Narrow + Archivo",           head: "Archivo Narrow",      body: "Archivo",           mono: "IBM Plex Mono", headWeight: 700, px: { head: "Arial Narrow", body: "Arial", mono: "Courier New" } },
    studio:    { name: "Studio",    note: "Instrument Serif + Instrument Sans", head: "Instrument Serif",    body: "Instrument Sans",   mono: "IBM Plex Mono", headWeight: 400, quoteItalic: true, px: { head: "Georgia", body: "Arial", mono: "Courier New" } },
    lab:       { name: "Lab",       note: "Space Grotesk + Space Mono",         head: "Space Grotesk",       body: "Space Grotesk",     mono: "Space Mono",    headWeight: 700, px: { head: "Arial", body: "Arial", mono: "Courier New" } },
    friendly:  { name: "Friendly",  note: "Bricolage Grotesque + Inter",        head: "Bricolage Grotesque", body: "Inter",             mono: "IBM Plex Mono", headWeight: 700, px: { head: "Arial", body: "Arial", mono: "Courier New" } },
    classic:   { name: "Classic",   note: "DM Serif Display + DM Sans",         head: "DM Serif Display",    body: "DM Sans",           mono: "IBM Plex Mono", headWeight: 400, px: { head: "Georgia", body: "Arial", mono: "Courier New" } }
  };
  const PALETTES = {
    cobalt:   { name: "Cobalt",   bg: "FFFFFF", ink: "15171C", muted: "646A78", accent: "1F44C7", rule: "D9DCE3" },
    graphite: { name: "Graphite", bg: "1C1E21", ink: "EDEBE6", muted: "9A9EA6", accent: "93BADF", rule: "3A3E44" },
    fern:     { name: "Fern",     bg: "E8EDE7", ink: "1D2820", muted: "5C6B60", accent: "2E6A49", rule: "C5D0C6" },
    brick:    { name: "Brick",    bg: "FFFFFF", ink: "1A1716", muted: "6E6763", accent: "A82C26", rule: "E2DCD9" },
    signal:   { name: "Signal",   bg: "F5F5F2", ink: "111111", muted: "64646A", accent: "C94A06", rule: "DADAD5" },
    harbor:   { name: "Harbor",   bg: "EAF0F4", ink: "10222E", muted: "52646F", accent: "0E5E80", rule: "C9D6DE" },
    plum:     { name: "Plum",     bg: "F6F3F7", ink: "231A26", muted: "6C6070", accent: "6E2C78", rule: "DDD3E0" },
    midnight: { name: "Midnight", bg: "0F1A24", ink: "E6EDF2", muted: "8C9BA8", accent: "6FCFB0", rule: "26343F" },
    mono:     { name: "Mono",     bg: "FFFFFF", ink: "000000", muted: "5E5E5E", accent: "000000", rule: "D4D4D4" }
  };
  const PRESETS = {
    paper:    { name: "Paper",     font: "swiss",     palette: "cobalt" },
    graphite: { name: "Graphite",  font: "technical", palette: "graphite" },
    field:    { name: "Field",     font: "report",    palette: "fern" },
    newsroom: { name: "Newsroom",  font: "editorial", palette: "brick" },
    poster:   { name: "Poster",    font: "poster",    palette: "signal" },
    studio:   { name: "Studio",    font: "studio",    palette: "plum" },
    nightlab: { name: "Night lab", font: "lab",       palette: "midnight" },
    harbor:   { name: "Harbor",    font: "friendly",  palette: "harbor" },
    gallery:  { name: "Gallery",   font: "classic",   palette: "mono" }
  };
  function mix(a, b, t) {
    const p = h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
    const x = p(a), y = p(b);
    return x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  function compose(look) {
    const f = FONTS[look.font] || FONTS.swiss, p = PALETTES[look.palette] || PALETTES.cobalt;
    const th = Object.assign({}, p, f, { footer: look.footer !== false });
    th.soft = mix(p.accent, p.bg, 0.86);
    th.mid = mix(p.accent, p.bg, 0.5);
    th.inkSoft = mix(p.ink, p.bg, 0.9);
    th.series = [p.accent, p.ink, th.mid, p.muted, p.rule];
    return th;
  }

  // ---------- text fitting with real font metrics ----------
  let mctx = null;
  function ctx() { if (!mctx && typeof document !== "undefined") mctx = document.createElement("canvas").getContext("2d"); return mctx; }
  function fam(th, el) { return el.font === "head" ? th.head : el.font === "mono" ? th.mono : th.body; }
  function weight(th, el) { return el.bold ? (el.font === "head" ? th.headWeight : 600) : 400; }
  function fontCss(th, el, size) { return (el.italic ? "italic " : "") + weight(th, el) + " " + size + " \"" + fam(th, el) + "\", Helvetica, Arial, sans-serif"; }
  function wrap(c, text, maxW, sp) {
    const out = [];
    String(text).split("\n").forEach(para => {
      const words = para.split(/\s+/).filter(Boolean); let line = "";
      const width = s => c.measureText(s).width + (sp || 0) * s.length;
      words.forEach(w => { const t = line ? line + " " + w : w; if (width(t) <= maxW || !line) line = t; else { out.push(line); line = w; } });
      out.push(line);
    });
    return out;
  }
  const PPI = 100;
  function fit(th, el) {
    const c = ctx(); const text = el.caps ? String(el.text).toUpperCase() : String(el.text);
    if (!c) return { size: el.size, lines: [text] };
    const min = Math.max(8, Math.round(el.size * 0.45));
    for (let s = el.size; s >= min; s -= 1) {
      const px = s / 72 * PPI; c.font = fontCss(th, el, px + "px");
      const sp = (el.spacing || 0) / 72 * PPI;
      const lines = wrap(c, text, el.w * PPI, sp);
      const tooWide = lines.some(l => c.measureText(l).width > el.w * PPI * 1.001);
      if (lines.length * px * (el.lh || 1.15) <= el.h * PPI && !tooWide) return { size: s, lines };
    }
    const px = min / 72 * PPI; c.font = fontCss(th, el, px + "px");
    return { size: min, lines: wrap(c, text, el.w * PPI, 0), overflow: true };
  }

  // ---------- element helpers ----------
  const T = o => Object.assign({ t: "text", font: "body", color: "ink", align: "left", valign: "top", lh: 1.15, size: 20 }, o);
  const R = (x, y, w, h, color, o) => Object.assign({ t: "rect", x, y, w, h, color }, o || {});
  const E = (x, y, w, h, color, o) => Object.assign({ t: "ellipse", x, y, w, h, color }, o || {});
  const P = (pts, o) => Object.assign({ t: "poly", pts }, o || {});
  const A = (cx, cy, r, thk, a0, a1, color, o) => Object.assign({ t: "arc", cx, cy, r, th: thk, a0, a1, color }, o || {});
  const line = (x1, y1, x2, y2, color, sw, o) => P([[x1, y1], [x2, y2]], Object.assign({ stroke: color, sw: sw || 1.5 }, o || {}));
  const arrowHead = (x, y, dir, sz, color) => { // dir: angle radians the arrow points to
    const a = dir, s = sz || 0.14;
    return P([[x, y], [x - s * Math.cos(a) + s * 0.6 * Math.sin(a), y - s * Math.sin(a) - s * 0.6 * Math.cos(a)], [x - s * Math.cos(a) - s * 0.6 * Math.sin(a), y - s * Math.sin(a) + s * 0.6 * Math.cos(a)]], { color, close: true });
  };
  function num(v) { const n = parseFloat(String(v == null ? "" : v).replace(/[^\d.\-]/g, "")); return isFinite(n) ? n : 0; }
  function arr(a, n) { return (Array.isArray(a) ? a : []).slice(0, n); }
  function head(s, o) { return s.title ? [T(Object.assign({ x: MX, y: 0.55, w: 11.2, h: 1.35, text: s.title, size: 34, font: "head", bold: true, valign: "bottom", path: "title", lh: 1.06 }, o || {}))] : []; }
  function kick(text, x, y, color, path, w) { return text ? [T({ x, y, w: w || 8, h: 0.4, text, size: 13, font: "mono", caps: true, spacing: 1.5, color: color || "accent", path })] : []; }
  function initials(n) { return String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase(); }

  // ---------- the catalog ----------
  // Each type: name, use (when to use, for the agent), fields (schema for the agent), sample, variants{key:{name, draw(s,d,th)}}.
  const CATALOG = {};
  function type(key, def) { CATALOG[key] = def; }

  type("title", {
    name: "Title", use: "Opening slide", fields: "kicker? (\u22644 words), title (\u22648 words), subtitle? (\u226414 words)",
    sample: { kicker: "Q4 proposal", title: "Most new users never finish setup", subtitle: "A one-quarter fix for the data import step" },
    variants: {
      stack: { name: "Left stack", draw: s => [...kick(s.kicker, MX, 1.7, "accent", "kicker"),
        T({ x: MX, y: 2.2, w: 10.8, h: 2.7, text: s.title, size: 60, font: "head", bold: true, path: "title", lh: 1.02, valign: "bottom" }),
        T({ x: MX, y: 5.15, w: 8.6, h: 1.1, text: s.subtitle || "", size: 21, color: "muted", path: "subtitle" })] },
      split: { name: "Color split", footer: false, draw: s => [R(0, 0, 4.6, H, "accent"),
        ...kick(s.kicker, 0.7, 0.8, "bg", "kicker", 3.4),
        T({ x: 5.3, y: 1.2, w: 7.3, h: 3.9, text: s.title, size: 54, font: "head", bold: true, path: "title", lh: 1.04, valign: "bottom" }),
        T({ x: 5.3, y: 5.35, w: 7.2, h: 1.2, text: s.subtitle || "", size: 20, color: "muted", path: "subtitle" })] },
      band: { name: "Bottom band", draw: s => [...kick(s.kicker, MX, 0.8, "muted", "kicker"),
        T({ x: MX, y: 2.6, w: 11.6, h: 2.9, text: s.title, size: 66, font: "head", bold: true, path: "title", lh: 1.0, valign: "bottom" }),
        R(MX, 5.75, CW, 0.08, "accent"),
        T({ x: MX, y: 6.0, w: 10, h: 0.8, text: s.subtitle || "", size: 18, color: "muted", path: "subtitle" })] },
      frame: { name: "Framed", draw: s => [R(0.45, 0.45, W - 0.9, H - 0.9, null, { stroke: "ink", sw: 1.5 }),
        ...kick(s.kicker, 1.2, 1.5, "accent", "kicker").map(e => Object.assign(e, { x: 1.2, w: W - 2.4, align: "center" })),
        T({ x: 1.2, y: 2.0, w: W - 2.4, h: 2.8, text: s.title, size: 54, font: "head", bold: true, path: "title", lh: 1.04, align: "center", valign: "middle" }),
        R(W / 2 - 0.4, 5.05, 0.8, 0.04, "accent"),
        T({ x: 1.8, y: 5.3, w: W - 3.6, h: 0.9, text: s.subtitle || "", size: 19, color: "muted", path: "subtitle", align: "center" })] },
      poster: { name: "Poster", footer: false, bg: "accent", draw: s => [
        T({ x: MX, y: 0.7, w: 11.5, h: 4.9, text: s.title, size: 92, font: "head", bold: true, path: "title", lh: 0.95, valign: "bottom", color: "bg" }),
        ...kick(s.kicker, MX, 6.2, "bg", "kicker", 5),
        T({ x: 6.3, y: 6.05, w: 6.2, h: 0.8, text: s.subtitle || "", size: 15, color: "bg", path: "subtitle", align: "right" })] }
    }
  });

  type("section", {
    name: "Section divider", use: "Start of a new part in a longer deck (8+ slides)", fields: "label (e.g. \"Part 2\"), title (\u22646 words)",
    sample: { label: "Part 2", title: "Where users drop off" },
    variants: {
      numeral: { name: "Big numeral", draw: s => [T({ x: MX - 0.1, y: 0.6, w: 6, h: 4.2, text: ((String(s.label || "").match(/\d+/) || [""])[0].padStart(2, "0") || "\u00a7"), size: 260, font: "head", bold: true, color: "rule", lh: 0.9, valign: "bottom" }),
        ...kick(s.label, MX, 5.0, "accent", "label"),
        T({ x: MX, y: 5.4, w: 11, h: 1.2, text: s.title, size: 44, font: "head", bold: true, path: "title" })] },
      field: { name: "Color field", bg: "accent", footer: false, draw: s => [...kick(s.label, MX, 2.6, "bg", "label"),
        T({ x: MX, y: 3.05, w: 11.4, h: 2.2, text: s.title, size: 64, font: "head", bold: true, path: "title", color: "bg", lh: 1.0 })] },
      rail: { name: "Side rail", draw: s => [R(0, 0, 0.35, H, "accent"), R(W / 2 - 0.02, 1.2, 0.02, H - 2.4, "rule"),
        T({ x: MX, y: 2.6, w: 5.2, h: 2.2, text: s.label || "", size: 40, font: "mono", color: "muted", path: "label", valign: "middle" }),
        T({ x: W / 2 + 0.5, y: 1.4, w: 5.6, h: 4.6, text: s.title, size: 48, font: "head", bold: true, path: "title", valign: "middle", lh: 1.04 })] }
    }
  });

  type("statement", {
    name: "Statement", use: "One claim the audience must remember", fields: "text (one sentence, \u226418 words), emphasis? (the key phrase, copied exactly from text)",
    sample: { text: "Users who import their data in the first session stay three times longer.", emphasis: "stay three times longer" },
    variants: {
      big: { name: "Big left", draw: s => [T({ x: MX, y: 1.2, w: 11.0, h: 4.9, text: s.text, size: 50, font: "head", bold: true, path: "text", lh: 1.08, valign: "middle" })] },
      twotone: { name: "Two-tone", draw: s => {
        const t = s.text || "", em = s.emphasis && t.indexOf(s.emphasis) >= 0 ? s.emphasis : "";
        const pre = em ? t.slice(0, t.indexOf(em)).trim() : t, post = em ? (em + t.slice(t.indexOf(em) + em.length)).trim() : "";
        return em ? [T({ x: MX, y: 0.9, w: 11.4, h: 2.7, text: pre, size: 46, font: "head", bold: true, color: "muted", lh: 1.06, valign: "bottom" }),
          T({ x: MX, y: 3.75, w: 11.4, h: 2.7, text: post, size: 46, font: "head", bold: true, color: "accent", lh: 1.06 })]
          : [T({ x: MX, y: 1.2, w: 11, h: 4.9, text: t, size: 50, font: "head", bold: true, path: "text", valign: "middle" })];
      } },
      centered: { name: "Centered", draw: s => [R(W / 2 - 0.4, 1.3, 0.8, 0.05, "accent"),
        T({ x: 1.4, y: 1.6, w: W - 2.8, h: 4.4, text: s.text, size: 46, font: "head", bold: true, path: "text", lh: 1.1, align: "center", valign: "middle" })] },
      whisper: { name: "Whisper", draw: s => [R(MX, 1.0, 0.06, 1.2, "accent"),
        T({ x: 5.6, y: 3.2, w: 6.9, h: 3.0, text: s.text, size: 30, font: "head", bold: true, path: "text", lh: 1.15, valign: "bottom" })] },
      inverse: { name: "Inverse", bg: "ink", footer: false, draw: s => [T({ x: MX, y: 1.2, w: 11.2, h: 4.9, text: s.text, size: 50, font: "head", bold: true, path: "text", lh: 1.08, valign: "middle", color: "bg" })] }
    }
  });

  type("point", {
    name: "Headline + text", use: "A claim with 1-2 sentences of support", fields: "title (claim, \u226410 words), body (1-2 sentences, \u226430 words)",
    sample: { title: "The import step is where we lose them", body: "63% of new signups drop off at 'connect your data'. It drove 340 support tickets last quarter." },
    variants: {
      classic: { name: "Classic", draw: s => [...head(s, { y: 0.75, h: 2.0, size: 40 }), R(MX, 3.05, 0.5, 0.045, "accent"),
        T({ x: MX, y: 3.35, w: 7.6, h: 2.9, text: s.body || "", size: 23, path: "body", lh: 1.35 })] },
      split: { name: "Split columns", draw: s => [T({ x: MX, y: 1.2, w: 5.6, h: 4.8, text: s.title, size: 40, font: "head", bold: true, path: "title", lh: 1.06 }),
        R(6.95, 1.3, 0.02, 4.6, "rule"),
        T({ x: 7.4, y: 1.3, w: 5.0, h: 4.6, text: s.body || "", size: 22, path: "body", lh: 1.4 })] },
      sidebar: { name: "Sidebar", footer: false, draw: s => [R(0, 0, 5.2, H, "accent"),
        T({ x: 0.7, y: 0.9, w: 3.9, h: 5.6, text: s.title, size: 36, font: "head", bold: true, path: "title", color: "bg", lh: 1.08, valign: "bottom" }),
        T({ x: 6.0, y: 0.9, w: 6.4, h: 5.6, text: s.body || "", size: 24, path: "body", lh: 1.4, valign: "bottom" })] },
      lead: { name: "Big headline", draw: s => [T({ x: MX, y: 0.7, w: 11.6, h: 3.9, text: s.title, size: 64, font: "head", bold: true, path: "title", lh: 1.0, valign: "bottom" }),
        R(MX, 4.95, CW, 0.015, "rule"),
        T({ x: 6.6, y: 5.15, w: 5.9, h: 1.4, text: s.body || "", size: 17, color: "muted", path: "body", lh: 1.35 })] }
    }
  });

  type("bullets", {
    name: "List", use: "2-4 parallel items", fields: "title, items (2-4 strings, each \u226412 words)",
    sample: { title: "What the rebuild changes", items: ["Import from CSV, Sheets or Airtable", "Map columns automatically", "Show a sample project while data loads", "Save progress at every step"] },
    variants: {
      ruled: { name: "Ruled list", draw: s => { const it = arr(s.items, 5), g = Math.min(1.05, 3.9 / Math.max(1, it.length)); return [...head(s),
        ...it.flatMap((x, k) => [R(MX, 2.75 + k * g, CW, 0.012, "rule"), T({ x: MX, y: 2.92 + k * g, w: 10, h: g - 0.2, text: x, size: 23, path: "items." + k })])]; } },
      numbered: { name: "Big numbers", draw: s => { const it = arr(s.items, 5), g = Math.min(1.1, 4.0 / Math.max(1, it.length)); return [...head(s),
        ...it.flatMap((x, k) => [T({ x: MX, y: 2.6 + k * g, w: 0.9, h: g - 0.1, text: String(k + 1), size: 40, font: "head", bold: true, color: "accent", lh: 1 }),
          T({ x: MX + 1.0, y: 2.68 + k * g, w: 9.5, h: g - 0.15, text: x, size: 23, path: "items." + k, valign: "top" })])]; } },
      cards: { name: "Cards", draw: s => { const it = arr(s.items, 4), n = it.length, cols = n <= 3 ? n : 2, rows = Math.ceil(n / cols);
        const gw = (CW - 0.35 * (cols - 1)) / cols, gh = (4.2 - 0.35 * (rows - 1)) / rows; return [...head(s),
        ...it.flatMap((x, k) => { const cx = MX + (k % cols) * (gw + 0.35), cy = 2.3 + Math.floor(k / cols) * (gh + 0.35);
          return [R(cx, cy, gw, gh, "soft", { r: 0.12 }), T({ x: cx + 0.3, y: cy + 0.25, w: 1, h: 0.4, text: String(k + 1).padStart(2, "0"), size: 13, font: "mono", color: "accent" }),
            T({ x: cx + 0.3, y: cy + 0.7, w: gw - 0.6, h: gh - 0.95, text: x, size: 22, font: "head", bold: true, path: "items." + k, lh: 1.15 })]; })]; } },
      checklist: { name: "Checklist", draw: s => { const it = arr(s.items, 5), g = Math.min(1.0, 3.9 / Math.max(1, it.length)); return [...head(s),
        ...it.flatMap((x, k) => { const y = 2.7 + k * g; return [E(MX, y, 0.44, 0.44, "accent"),
          P([[MX + 0.11, y + 0.23], [MX + 0.19, y + 0.31], [MX + 0.34, y + 0.14]], { stroke: "bg", sw: 2.5 }),
          T({ x: MX + 0.75, y: y + 0.02, w: 10, h: g - 0.1, text: x, size: 23, path: "items." + k })]; })]; } },
      columns: { name: "Columns", draw: s => { const it = arr(s.items, 4), n = Math.max(1, it.length), gw = (CW - 0.4 * (n - 1)) / n; return [...head(s),
        ...it.flatMap((x, k) => { const cx = MX + k * (gw + 0.4); return [R(cx, 2.6, gw, 0.08, k === 0 ? "accent" : "ink"),
          T({ x: cx, y: 2.9, w: gw, h: 3.2, text: x, size: 24, font: "head", bold: true, path: "items." + k, lh: 1.15 })]; })]; } }
    }
  });

  type("number", {
    name: "Big number", use: "One sourced figure that carries the argument", fields: "value (as written in source, e.g. \"22%\"), label (\u22648 words), context? (\u226420 words)",
    sample: { value: "22%", label: "of signups activate within a week", context: "Competitors average 41%, per the 2026 SaaS Onboarding Report." },
    variants: {
      giant: { name: "Giant", draw: s => [T({ x: MX - 0.05, y: 0.8, w: 11.6, h: 3.0, text: s.value, size: 160, font: "head", bold: true, color: "accent", path: "value", lh: 1, valign: "bottom" }),
        T({ x: MX, y: 4.05, w: 9.5, h: 1.05, text: s.label || "", size: 30, font: "head", bold: true, path: "label" }),
        T({ x: MX, y: 5.2, w: 8.2, h: 1.0, text: s.context || "", size: 18, color: "muted", path: "context", lh: 1.3 })] },
      split: { name: "Color split", footer: false, draw: s => [R(0, 0, 6.2, H, "accent"),
        T({ x: 0.6, y: 1.0, w: 5.2, h: 5.5, text: s.value, size: 130, font: "head", bold: true, color: "bg", path: "value", valign: "middle", lh: 1 }),
        T({ x: 6.9, y: 1.6, w: 5.6, h: 2.2, text: s.label || "", size: 34, font: "head", bold: true, path: "label", valign: "bottom" }),
        R(6.9, 4.05, 0.6, 0.05, "accent"),
        T({ x: 6.9, y: 4.3, w: 5.4, h: 1.6, text: s.context || "", size: 18, color: "muted", path: "context", lh: 1.35 })] },
      ring: { name: "Progress ring", draw: s => { const pct = Math.max(0, Math.min(100, num(s.value))), cx = 3.6, cy = 3.75, r = 2.3;
        return [A(cx, cy, r, 0.42, 0, 360, "rule"), A(cx, cy, r, 0.42, 0, pct * 3.6, "accent"),
          T({ x: cx - 1.7, y: cy - 0.8, w: 3.4, h: 1.6, text: s.value, size: 70, font: "head", bold: true, path: "value", align: "center", valign: "middle", lh: 1 }),
          T({ x: 6.8, y: 1.9, w: 5.7, h: 2.0, text: s.label || "", size: 34, font: "head", bold: true, path: "label", valign: "bottom" }),
          T({ x: 6.8, y: 4.15, w: 5.5, h: 1.6, text: s.context || "", size: 18, color: "muted", path: "context", lh: 1.35 })]; } },
      underline: { name: "Underlined", draw: s => [T({ x: MX, y: 1.3, w: 6.4, h: 2.8, text: s.value, size: 120, font: "head", bold: true, path: "value", valign: "bottom", lh: 1 }),
        R(MX, 4.3, 5.6, 0.16, "accent"),
        T({ x: 7.3, y: 1.6, w: 5.2, h: 2.6, text: s.label || "", size: 30, font: "head", bold: true, path: "label", valign: "bottom" }),
        T({ x: 7.3, y: 4.6, w: 5.2, h: 1.5, text: s.context || "", size: 17, color: "muted", path: "context", lh: 1.35 })] }
    }
  });

  type("stats", {
    name: "Stat group", use: "2-4 related sourced figures", fields: "title, stats (2-4 of {value, label \u22646 words})",
    sample: { title: "Onboarding by the numbers", stats: [{ value: "22%", label: "activate in 7 days" }, { value: "63%", label: "drop at data import" }, { value: "340", label: "tickets last quarter" }] },
    variants: {
      row: { name: "Row", draw: s => { const st = arr(s.stats, 4), n = Math.max(1, st.length), gw = CW / n; return [...head(s),
        ...st.flatMap((x, k) => [k ? R(MX + k * gw, 2.7, 0.015, 3.2, "rule") : null,
          T({ x: MX + k * gw + (k ? 0.35 : 0), y: 2.8, w: gw - 0.5, h: 1.7, text: x.value, size: 72, font: "head", bold: true, color: k ? "ink" : "accent", path: "stats." + k + ".value", valign: "bottom", lh: 1 }),
          T({ x: MX + k * gw + (k ? 0.35 : 0), y: 4.7, w: gw - 0.6, h: 1.2, text: x.label, size: 19, color: "muted", path: "stats." + k + ".label" })].filter(Boolean))]; } },
      ladder: { name: "Ladder", draw: s => { const st = arr(s.stats, 4), g = Math.min(1.25, 4.4 / Math.max(1, st.length)); return [...head(s),
        ...st.flatMap((x, k) => [R(MX, 2.3 + k * g, CW, 0.015, "rule"),
          T({ x: MX, y: 2.4 + k * g, w: 7.5, h: g - 0.15, text: x.label, size: 24, path: "stats." + k + ".label", valign: "middle" }),
          T({ x: W - MX - 4, y: 2.35 + k * g, w: 4, h: g - 0.1, text: x.value, size: 56, font: "head", bold: true, color: k ? "ink" : "accent", path: "stats." + k + ".value", align: "right", valign: "middle", lh: 1 })])]; } },
      tiles: { name: "Tiles", draw: s => { const st = arr(s.stats, 4), n = Math.max(1, st.length), gw = (CW - 0.3 * (n - 1)) / n; return [...head(s),
        ...st.flatMap((x, k) => { const cx = MX + k * (gw + 0.3), on = k === 0; return [R(cx, 2.4, gw, 3.9, on ? "accent" : "soft", { r: 0.1 }),
          T({ x: cx + 0.3, y: 2.7, w: gw - 0.6, h: 1.8, text: x.value, size: 64, font: "head", bold: true, color: on ? "bg" : "accent", path: "stats." + k + ".value", lh: 1 }),
          T({ x: cx + 0.3, y: 4.6, w: gw - 0.6, h: 1.4, text: x.label, size: 19, color: on ? "bg" : "ink", path: "stats." + k + ".label", valign: "bottom" })]; })]; } },
      grid: { name: "Grid", draw: s => { const st = arr(s.stats, 4); return [
        T({ x: MX, y: 0.9, w: 4.2, h: 5.4, text: s.title || "", size: 36, font: "head", bold: true, path: "title", valign: "bottom", lh: 1.06 }),
        ...st.flatMap((x, k) => { const cx = 5.6 + (k % 2) * 3.55, cy = 0.9 + Math.floor(k / 2) * 2.85; return [R(cx, cy, 3.25, 0.03, k ? "rule" : "accent"),
          T({ x: cx, y: cy + 0.2, w: 3.2, h: 1.4, text: x.value, size: 54, font: "head", bold: true, path: "stats." + k + ".value", lh: 1 }),
          T({ x: cx, y: cy + 1.65, w: 3.1, h: 0.95, text: x.label, size: 17, color: "muted", path: "stats." + k + ".label" })]; })]; } }
    }
  });

  // ---------- charts ----------
  function scale(vals) { const mx = Math.max(...vals, 0), mn = Math.min(...vals, 0); return { mn, mx: mx === mn ? mn + 1 : mx }; }
  type("bar", {
    name: "Bar chart", use: "Compare one measure across 2-8 items or periods (sourced numbers only)",
    fields: "title (the finding), data (2-8 of {label \u22643 words, value as written in source}), highlight? (index of the bar that matters), note? (source line \u226410 words)",
    sample: { title: "Paid search costs 2.5x partnerships", data: [{ label: "Paid search", value: "$410" }, { label: "Partners", value: "$160" }, { label: "Organic", value: "$70" }], highlight: 0, note: "CAC per new customer, Q3" },
    variants: {
      columns: { name: "Columns", draw: (s) => { const d = arr(s.data, 8), v = d.map(x => num(x.value)), sc = scale(v), n = Math.max(1, d.length);
        const x0 = MX, y0 = 2.4, w = CW, h = 3.55, gw = w / n, bw = Math.min(1.6, gw * 0.62), hi = s.highlight == null ? -1 : +s.highlight;
        return [...head(s), R(x0, y0 + h, w, 0.015, "ink"),
          ...d.flatMap((x, k) => { const bh = Math.max(0.02, h * (v[k] - sc.mn) / (sc.mx - sc.mn)), bx = x0 + k * gw + (gw - bw) / 2;
            return [R(bx, y0 + h - bh, bw, bh, hi < 0 || hi === k ? "accent" : "mid"),
              T({ x: bx - 0.4, y: y0 + h - bh - 0.5, w: bw + 0.8, h: 0.45, text: x.value, size: 18, font: "head", bold: true, align: "center", valign: "bottom", path: "data." + k + ".value" }),
              T({ x: x0 + k * gw, y: y0 + h + 0.1, w: gw, h: 0.45, text: x.label, size: 14, color: "muted", align: "center", path: "data." + k + ".label" })]; }),
          T({ x: MX, y: 6.6, w: 8, h: 0.3, text: s.note || "", size: 11, color: "muted", path: "note" })]; } },
      bars: { name: "Horizontal bars", draw: (s) => { const d = arr(s.data, 8), v = d.map(x => num(x.value)), sc = scale(v), n = Math.max(1, d.length);
        const y0 = 2.3, gh = Math.min(0.85, 3.9 / n), lw = 2.8, x0 = MX + lw, w = CW - lw - 1.4, hi = s.highlight == null ? -1 : +s.highlight;
        return [...head(s), ...d.flatMap((x, k) => { const bw = Math.max(0.02, w * (v[k] - sc.mn) / (sc.mx - sc.mn)), y = y0 + k * gh;
          return [T({ x: MX, y, w: lw - 0.2, h: gh * 0.7, text: x.label, size: 17, valign: "middle", path: "data." + k + ".label" }),
            R(x0, y + gh * 0.12, bw, gh * 0.48, hi < 0 || hi === k ? "accent" : "mid"),
            T({ x: x0 + bw + 0.15, y, w: 1.3, h: gh * 0.7, text: x.value, size: 17, font: "head", bold: true, valign: "middle", path: "data." + k + ".value" })]; }),
          T({ x: MX, y: 6.6, w: 8, h: 0.3, text: s.note || "", size: 11, color: "muted", path: "note" })]; } },
      lollipop: { name: "Lollipop", draw: (s) => { const d = arr(s.data, 8), v = d.map(x => num(x.value)), sc = scale(v), n = Math.max(1, d.length);
        const x0 = MX, y0 = 2.5, w = CW, h = 3.4, gw = w / n, hi = s.highlight == null ? -1 : +s.highlight;
        return [...head(s), R(x0, y0 + h, w, 0.015, "rule"), ...d.flatMap((x, k) => { const cx = x0 + k * gw + gw / 2, y = y0 + h - h * (v[k] - sc.mn) / (sc.mx - sc.mn), c = hi < 0 || hi === k ? "accent" : "muted";
          return [line(cx, y0 + h, cx, y + 0.2, c, 2.5), E(cx - 0.2, y - 0.2, 0.4, 0.4, c),
            T({ x: cx - 0.9, y: y - 0.75, w: 1.8, h: 0.45, text: x.value, size: 18, font: "head", bold: true, align: "center", valign: "bottom", path: "data." + k + ".value" }),
            T({ x: cx - gw / 2, y: y0 + h + 0.1, w: gw, h: 0.45, text: x.label, size: 14, color: "muted", align: "center", path: "data." + k + ".label" })]; }),
          T({ x: MX, y: 6.6, w: 8, h: 0.3, text: s.note || "", size: 11, color: "muted", path: "note" })]; } },
      spotlight: { name: "Spotlight", draw: (s) => { const d = arr(s.data, 8), v = d.map(x => num(x.value)), sc = scale(v), n = Math.max(1, d.length);
        let hi = s.highlight == null ? v.indexOf(Math.max(...v)) : +s.highlight; if (!d[hi]) hi = 0;
        const x0 = 5.6, y0 = 1.3, w = W - MX - x0, h = 4.7, gw = w / n, bw = gw * 0.66;
        return [T({ x: MX, y: 0.9, w: 4.3, h: 1.5, text: s.title || "", size: 28, font: "head", bold: true, path: "title", valign: "bottom", lh: 1.08 }),
          T({ x: MX, y: 2.7, w: 4.3, h: 1.9, text: d[hi] ? d[hi].value : "", size: 96, font: "head", bold: true, color: "accent", lh: 1, valign: "bottom" }),
          T({ x: MX, y: 4.7, w: 4.3, h: 0.6, text: d[hi] ? d[hi].label : "", size: 20 }),
          T({ x: MX, y: 5.5, w: 4.3, h: 0.6, text: s.note || "", size: 12, color: "muted", path: "note" }),
          R(x0, y0 + h, w, 0.015, "rule"),
          ...d.flatMap((x, k) => { const bh = Math.max(0.02, h * (v[k] - sc.mn) / (sc.mx - sc.mn)), bx = x0 + k * gw + (gw - bw) / 2;
            return [R(bx, y0 + h - bh, bw, bh, k === hi ? "accent" : "rule"),
              T({ x: x0 + k * gw, y: y0 + h + 0.1, w: gw, h: 0.42, text: x.label, size: 12, color: k === hi ? "ink" : "muted", align: "center", path: "data." + k + ".label" })]; })]; } }
    }
  });

  type("line", {
    name: "Line chart", use: "A measure over time, 3-12 points, 1-3 series (sourced numbers only)",
    fields: "title (the finding), labels (x-axis labels, e.g. months), series (1-3 of {name, values: numbers aligned to labels}), unit? (e.g. \"%\"), note?",
    sample: { title: "Activation stalled after the March redesign", labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"], series: [{ name: "Activation", values: [31, 30, 24, 23, 22, 22] }, { name: "Benchmark", values: [38, 39, 40, 40, 41, 41] }], unit: "%" },
    variants: {
      line: { name: "Lines", draw: s => lineChart(s, { area: false }) },
      area: { name: "Area", draw: s => lineChart(s, { area: true }) },
      slope: { name: "Slope", draw: s => { const L = arr(s.labels, 12), se = arr(s.series, 3), all = se.flatMap(x => (x.values || []).map(num)), sc = scale(all);
        const x1 = 3.4, x2 = 9.9, y0 = 2.4, h = 3.6, Y = v => y0 + h - h * (v - sc.mn) / (sc.mx - sc.mn), u = s.unit || "";
        return [...head(s), line(x1, y0 - 0.1, x1, y0 + h + 0.1, "rule", 1), line(x2, y0 - 0.1, x2, y0 + h + 0.1, "rule", 1),
          T({ x: x1 - 1, y: y0 + h + 0.25, w: 2, h: 0.4, text: L[0] || "", size: 14, font: "mono", color: "muted", align: "center" }),
          T({ x: x2 - 1, y: y0 + h + 0.25, w: 2, h: 0.4, text: L[L.length - 1] || "", size: 14, font: "mono", color: "muted", align: "center" }),
          ...se.flatMap((x, k) => { const v = (x.values || []).map(num), a = v[0], b = v[v.length - 1], c = k === 0 ? "accent" : k === 1 ? "ink" : "muted";
            return [line(x1, Y(a), x2, Y(b), c, 3.5), E(x1 - 0.1, Y(a) - 0.1, 0.2, 0.2, c), E(x2 - 0.1, Y(b) - 0.1, 0.2, 0.2, c),
              T({ x: MX, y: Y(a) - 0.25, w: x1 - MX - 0.25, h: 0.5, text: a + u, size: 20, font: "head", bold: true, align: "right", valign: "middle", color: c }),
              T({ x: x2 + 0.25, y: Y(b) - 0.25, w: 2.6, h: 0.5, text: b + u + "  " + (x.name || ""), size: 18, font: "head", bold: true, valign: "middle", color: c })]; })]; } },
      hero: { name: "Hero number", draw: s => { const se = arr(s.series, 1)[0] || { values: [] }, v = (se.values || []).map(num), last = v[v.length - 1], u = s.unit || "";
        return [T({ x: MX, y: 0.8, w: 5, h: 1.6, text: s.title || "", size: 28, font: "head", bold: true, path: "title", valign: "bottom" }),
          T({ x: MX, y: 2.7, w: 5, h: 2.2, text: (last == null ? "" : last) + u, size: 120, font: "head", bold: true, color: "accent", lh: 1, valign: "bottom" }),
          T({ x: MX, y: 5.0, w: 4.6, h: 0.9, text: (se.name || "") + ", " + (arr(s.labels, 12).slice(-1)[0] || ""), size: 18, color: "muted" }),
          ...lineChart(Object.assign({}, s, { title: "", series: [se] }), { area: true, box: [6.4, 1.3, W - MX - 6.4, 4.6], bare: true })]; } }
    }
  });
  function lineChart(s, o) {
    const L = arr(s.labels, 12), se = arr(s.series, 3), all = se.flatMap(x => (x.values || []).map(num)), sc = scale(all), u = s.unit || "";
    const [x0, y0, w, h] = o.box || [MX, 2.4, CW - 2.2, 3.5], n = Math.max(2, L.length), X = i => x0 + w * i / (n - 1), Y = v => y0 + h - h * (v - sc.mn) / (sc.mx - sc.mn);
    const els = o.bare ? [] : [...head(s), R(x0, y0 + h, w, 0.015, "ink"), R(x0, y0, w, 0.01, "rule"), R(x0, y0 + h / 2, w, 0.01, "rule"),
      T({ x: x0 + w + 0.1, y: y0 - 0.2, w: 1, h: 0.4, text: Math.round(sc.mx) + u, size: 11, font: "mono", color: "muted" })];
    if (!o.bare) L.forEach((l, i) => els.push(T({ x: X(i) - 0.6, y: y0 + h + 0.1, w: 1.2, h: 0.35, text: l, size: 12, font: "mono", color: "muted", align: "center", path: "labels." + i })));
    se.forEach((x, k) => {
      const v = (x.values || []).map(num).slice(0, n), c = k === 0 ? "accent" : k === 1 ? "ink" : "muted", pts = v.map((y, i) => [X(i), Y(y)]);
      if (o.area && k === 0 && pts.length) els.splice(o.bare ? 0 : 1, 0, P([[pts[0][0], y0 + h], ...pts, [pts[pts.length - 1][0], y0 + h]], { color: "soft", close: true }));
      if (pts.length > 1) els.push(P(pts, { stroke: c, sw: k === 0 ? 4 : 2.5 }));
      if (pts.length) { const p = pts[pts.length - 1]; els.push(E(p[0] - 0.09, p[1] - 0.09, 0.18, 0.18, c));
        if (!o.bare) els.push(T({ x: p[0] + 0.2, y: p[1] - 0.3, w: 1.9, h: 0.6, text: v[v.length - 1] + u + "\n" + (x.name || ""), size: 13, font: "head", bold: true, color: c, lh: 1.1, valign: "middle" })); }
    });
    if (!o.bare) els.push(T({ x: MX, y: 6.6, w: 8, h: 0.3, text: s.note || "", size: 11, color: "muted", path: "note" }));
    return els;
  }

  type("share", {
    name: "Parts of a whole", use: "How a total splits, 2-5 parts (sourced numbers only)",
    fields: "title (the finding), data (2-5 of {label \u22643 words, value as written in source; values sum to the whole}), note?",
    sample: { title: "Paid search still brings half of new customers", data: [{ label: "Paid search", value: "48%" }, { label: "Organic", value: "33%" }, { label: "Partners", value: "19%" }] },
    variants: {
      donut: { name: "Donut", draw: (s, d, th) => { const D = arr(s.data, 5), v = D.map(x => num(x.value)), tot = v.reduce((a, b) => a + b, 0) || 1, cx = 3.9, cy = 4.1, r = 2.25; let a = 0;
        return [...head(s), ...D.map((x, k) => { const sw = 360 * v[k] / tot, el = A(cx, cy, r, 0.85, a + 1, a + sw - 1, th.series[k]); a += sw; return el; }),
          T({ x: cx - 1.3, y: cy - 0.7, w: 2.6, h: 1.0, text: D[0] ? D[0].value : "", size: 50, font: "head", bold: true, color: "accent", align: "center", valign: "bottom", lh: 1 }),
          T({ x: cx - 1.2, y: cy + 0.3, w: 2.4, h: 0.5, text: D[0] ? D[0].label : "", size: 15, color: "muted", align: "center" }),
          ...D.flatMap((x, k) => [R(7.4, 2.75 + k * 0.8, 0.32, 0.32, th.series[k]),
            T({ x: 7.9, y: 2.65 + k * 0.8, w: 3.4, h: 0.55, text: x.label, size: 20, valign: "middle", path: "data." + k + ".label" }),
            T({ x: 11.0, y: 2.65 + k * 0.8, w: 1.5, h: 0.55, text: x.value, size: 20, font: "head", bold: true, align: "right", valign: "middle", path: "data." + k + ".value" })])]; } },
      stacked: { name: "Stacked bar", draw: (s, d, th) => { const D = arr(s.data, 5), v = D.map(x => num(x.value)), tot = v.reduce((a, b) => a + b, 0) || 1; let x = MX;
        return [...head(s), ...D.flatMap((it, k) => { const w = CW * v[k] / tot, x1 = x; x += w;
          return [R(x1, 2.9, Math.max(0.02, w - 0.04), 1.5, th.series[k]),
            T({ x: x1, y: 4.65, w: Math.max(1.2, w - 0.1), h: 0.9, text: it.value, size: 36, font: "head", bold: true, color: k ? "ink" : "accent", path: "data." + k + ".value", lh: 1 }),
            T({ x: x1, y: 5.5, w: Math.max(1.2, w - 0.1), h: 0.6, text: it.label, size: 16, color: "muted", path: "data." + k + ".label" })]; })]; } },
      waffle: { name: "Waffle", draw: (s, d, th) => { const D = arr(s.data, 5), v = D.map(x => num(x.value)), tot = v.reduce((a, b) => a + b, 0) || 1;
        const cells = [], counts = v.map(x => Math.round(100 * x / tot)); let k = 0, used = 0; const sz = 0.38, gap = 0.06, x0 = MX, y0 = 1.95;
        for (let i = 0; i < 100; i++) { while (k < counts.length - 1 && i >= used + counts[k]) { used += counts[k]; k++; }
          cells.push(R(x0 + (i % 10) * (sz + gap), y0 + Math.floor(i / 10) * (sz + gap), sz, sz, th.series[k] || "rule", { r: 0.04 })); }
        return [...cells, T({ x: 6.0, y: 1.0, w: 6.5, h: 1.9, text: s.title || "", size: 32, font: "head", bold: true, path: "title", valign: "bottom", lh: 1.06 }),
          ...D.flatMap((x, j) => [R(6.0, 3.3 + j * 0.72, 0.3, 0.3, th.series[j]),
            T({ x: 6.5, y: 3.2 + j * 0.72, w: 4.2, h: 0.55, text: x.label, size: 19, valign: "middle", path: "data." + j + ".label" }),
            T({ x: 10.8, y: 3.2 + j * 0.72, w: 1.7, h: 0.55, text: x.value, size: 19, font: "head", bold: true, align: "right", valign: "middle", path: "data." + j + ".value" })])]; } },
      gauge: { name: "Gauge", draw: (s) => { const D = arr(s.data, 5), v = D.map(x => num(x.value)), tot = v.reduce((a, b) => a + b, 0) || 1, pct = (v[0] || 0) / tot, cx = W / 2, cy = 5.6, r = 3.0;
        return [...head(s, { w: CW, align: "center" }), A(cx, cy, r, 0.7, -90, 90, "rule"), A(cx, cy, r, 0.7, -90, -90 + 180 * pct, "accent"),
          T({ x: cx - 2, y: cy - 1.6, w: 4, h: 1.4, text: D[0] ? D[0].value : "", size: 80, font: "head", bold: true, align: "center", valign: "bottom", lh: 1, path: "data.0.value" }),
          T({ x: cx - 2.5, y: cy - 0.15, w: 5, h: 0.5, text: D[0] ? D[0].label : "", size: 18, color: "muted", align: "center", path: "data.0.label" })]; } }
    }
  });

  type("compare", {
    name: "Comparison", use: "Two options, before/after, or pros/cons", fields: "title, left {label, items[2-3]}, right {label, items[2-3]} (right = the recommended or new side)",
    sample: { title: "The cost is small next to the upside", left: { label: "Cost", items: ["2 engineers for one quarter", "$120k loaded"] }, right: { label: "If activation reaches 30%", items: ["$480k extra ARR per year", "Fewer onboarding tickets"] } },
    variants: {
      columns: { name: "Two columns", draw: s => { const cw = (CW - 0.6) / 2; return [...head(s), ...["left", "right"].flatMap((side, k) => { const c = s[side] || {}, x = MX + k * (cw + 0.6);
        return [...kick(c.label, x, 2.65, k ? "accent" : "muted", side + ".label", cw), R(x, 3.1, cw, k ? 0.04 : 0.015, k ? "accent" : "rule"),
          ...arr(c.items, 4).map((it, j) => T({ x, y: 3.35 + j * 0.95, w: cw - 0.2, h: 0.85, text: it, size: 21, path: side + ".items." + j, lh: 1.2 }))]; })]; } },
      versus: { name: "Versus", footer: false, draw: s => { const half = W / 2; return [R(half, 0, half, H, "accent"),
        T({ x: MX, y: 0.5, w: half - MX - 0.6, h: 1.2, text: s.title || "", size: 24, font: "head", bold: true, path: "title", color: "ink" }),
        ...["left", "right"].flatMap((side, k) => { const c = s[side] || {}, x = k ? half + 0.8 : MX, w = half - MX - 0.8, col = k ? "bg" : "ink";
          return [T({ x, y: 1.9, w, h: 1.2, text: c.label || "", size: 40, font: "head", bold: true, color: col, path: side + ".label", valign: "bottom" }),
            ...arr(c.items, 4).map((it, j) => T({ x, y: 3.4 + j * 0.85, w, h: 0.8, text: it, size: 20, color: col, path: side + ".items." + j }))]; }),
        E(half - 0.55, 3.0, 1.1, 1.1, "bg", { stroke: "ink", sw: 1.5 }), T({ x: half - 0.55, y: 3.0, w: 1.1, h: 1.1, text: "vs", size: 22, font: "head", bold: true, align: "center", valign: "middle" })]; } },
      arrow: { name: "Before \u2192 after", draw: s => { const cw = 4.8; return [...head(s), ...["left", "right"].flatMap((side, k) => { const c = s[side] || {}, x = k ? W - MX - cw : MX;
        return [R(x, 2.4, cw, 3.9, k ? "accent" : "soft", { r: 0.12 }), ...kick(c.label, x + 0.35, 2.7, k ? "bg" : "muted", side + ".label", cw - 0.7),
          ...arr(c.items, 4).map((it, j) => T({ x: x + 0.35, y: 3.3 + j * 0.9, w: cw - 0.7, h: 0.85, text: it, size: 21, font: "head", bold: true, color: k ? "bg" : "ink", path: side + ".items." + j }))]; }),
        P([[MX + cw + 0.45, 4.2], [W - MX - cw - 0.75, 4.2]], { stroke: "ink", sw: 3 }), arrowHead(W - MX - cw - 0.4, 4.2, 0, 0.32, "ink")]; } },
      table: { name: "Side-by-side rows", draw: s => { const l = s.left || {}, r = s.right || {}, n = Math.max(arr(l.items, 4).length, arr(r.items, 4).length), cw = (CW - 0.4) / 2;
        return [...head(s), T({ x: MX, y: 2.35, w: cw, h: 0.5, text: l.label || "", size: 20, font: "head", bold: true, color: "muted", path: "left.label" }),
          T({ x: MX + cw + 0.4, y: 2.35, w: cw, h: 0.5, text: r.label || "", size: 20, font: "head", bold: true, color: "accent", path: "right.label" }),
          ...Array.from({ length: n }).flatMap((_, j) => [R(MX, 3.0 + j * 0.95, CW, 0.015, "rule"),
            T({ x: MX, y: 3.15 + j * 0.95, w: cw, h: 0.75, text: (l.items || [])[j] || "", size: 20, color: "muted", path: "left.items." + j }),
            T({ x: MX + cw + 0.4, y: 3.15 + j * 0.95, w: cw, h: 0.75, text: (r.items || [])[j] || "", size: 20, font: "head", bold: true, path: "right.items." + j })])]; } }
    }
  });

  type("table", {
    name: "Table", use: "Several items compared on 2-4 attributes", fields: "title, columns (2-5 header strings), rows (2-6 arrays of cell strings), highlight? (row index)",
    sample: { title: "Stackline fits the budget and the timeline", columns: ["Vendor", "Price / yr", "Rollout", "Risk"], rows: [["Stackline", "$84k", "14 weeks", "Slow support"], ["Pallet OS", "$61k + $30k", "22 weeks", "Custom connector"], ["Kestrel", "$112k", "10 weeks", "3-year minimum"]], highlight: 0 },
    variants: {
      ruled: { name: "Ruled", draw: s => tableEls(s, "ruled") },
      zebra: { name: "Zebra", draw: s => tableEls(s, "zebra") },
      header: { name: "Header band", draw: s => tableEls(s, "header") },
      spotlight: { name: "Highlight row", draw: s => tableEls(s, "spot") }
    }
  });
  function tableEls(s, mode) {
    const cols = arr(s.columns, 5), rows = arr(s.rows, 6), nc = Math.max(1, cols.length), cw = CW / nc, rh = Math.min(0.85, 3.9 / (rows.length + 1)), y0 = 2.3, hi = s.highlight == null ? -1 : +s.highlight;
    const els = [...head(s)];
    if (mode === "header") els.push(R(MX, y0, CW, rh, "ink"));
    cols.forEach((c, j) => els.push(T({ x: MX + j * cw + 0.15, y: y0, w: cw - 0.3, h: rh, text: c, size: 13, font: "mono", caps: true, spacing: 1, color: mode === "header" ? "bg" : "muted", valign: "middle", path: "columns." + j })));
    if (mode !== "header") els.push(R(MX, y0 + rh, CW, 0.02, "ink"));
    rows.forEach((r, i) => { const y = y0 + rh * (i + 1), on = (mode === "spot" && i === hi);
      if (mode === "zebra" && i % 2 === 0) els.push(R(MX, y, CW, rh, "inkSoft"));
      if (on) els.push(R(MX, y, CW, rh, "accent"));
      if (mode !== "zebra") els.push(R(MX, y + rh, CW, 0.012, "rule"));
      arr(r, nc).forEach((c, j) => els.push(T({ x: MX + j * cw + 0.15, y, w: cw - 0.3, h: rh, text: c, size: 18, font: j === 0 ? "head" : "body", bold: j === 0, color: on ? "bg" : "ink", valign: "middle", path: "rows." + i + "." + j })));
    });
    return els;
  }

  type("timeline", {
    name: "Timeline", use: "Dated events or milestones, 2-6", fields: "title, events (2-6 of {date \u226410 chars, label \u22648 words})",
    sample: { title: "Live before peak season", events: [{ date: "Dec 15", label: "Vendor chosen" }, { date: "Jan 6", label: "Contract signed" }, { date: "Apr 14", label: "Pilot in one warehouse" }, { date: "Jul 1", label: "All sites live" }, { date: "Aug 1", label: "Peak season starts" }] },
    variants: {
      line: { name: "Line", draw: s => { const ev = arr(s.events, 6), n = Math.max(1, ev.length), gw = CW / n, y = 4.0;
        return [...head(s), R(MX, y - 0.01, CW, 0.03, "ink"), ...ev.flatMap((e, k) => { const x = MX + k * gw;
          return [E(x - 0.0, y - 0.13, 0.26, 0.26, k === n - 1 ? "accent" : "ink"),
            T({ x, y: y - 1.0, w: gw - 0.2, h: 0.6, text: e.date, size: 20, font: "head", bold: true, color: "accent", valign: "bottom", path: "events." + k + ".date" }),
            T({ x, y: y + 0.4, w: gw - 0.25, h: 1.6, text: e.label, size: 18, path: "events." + k + ".label" })]; })]; } },
      vertical: { name: "Vertical", draw: s => { const ev = arr(s.events, 6), g = Math.min(0.95, 5.2 / Math.max(1, ev.length)), x = 5.9;
        return [T({ x: MX, y: 0.9, w: 4.2, h: 5.2, text: s.title || "", size: 36, font: "head", bold: true, path: "title", valign: "bottom", lh: 1.06 }),
          R(x + 0.09, 1.0, 0.025, g * (ev.length - 1) + 0.1, "rule"),
          ...ev.flatMap((e, k) => [E(x, 1.0 + k * g - 0.02, 0.2, 0.2, k === ev.length - 1 ? "accent" : "ink"),
            T({ x: x + 0.5, y: 0.9 + k * g, w: 1.6, h: 0.45, text: e.date, size: 15, font: "mono", color: "accent", path: "events." + k + ".date" }),
            T({ x: x + 2.2, y: 0.88 + k * g, w: 4.4, h: g - 0.05, text: e.label, size: 19, path: "events." + k + ".label" })])]; } },
      stairs: { name: "Staircase", draw: s => { const ev = arr(s.events, 6), n = Math.max(1, ev.length), gw = CW / n, step = 3.0 / n;
        return [...head(s), ...ev.flatMap((e, k) => { const x = MX + k * gw, top = 5.9 - (k + 1) * step - 0.4;
          return [R(x, top, gw - 0.08, 6.3 - top, k === n - 1 ? "accent" : "soft"),
            T({ x: x + 0.2, y: top + 0.15, w: gw - 0.4, h: 0.45, text: e.date, size: 16, font: "mono", color: k === n - 1 ? "bg" : "accent", path: "events." + k + ".date" }),
            T({ x: x + 0.2, y: top + 0.6, w: gw - 0.4, h: Math.max(0.6, 6.3 - top - 0.8), text: e.label, size: 17, font: "head", bold: true, color: k === n - 1 ? "bg" : "ink", path: "events." + k + ".label" })]; })]; } },
      blocks: { name: "Blocks", draw: s => { const ev = arr(s.events, 6), n = Math.max(1, ev.length), gw = CW / n;
        return [...head(s), ...ev.flatMap((e, k) => { const x = MX + k * gw;
          return [P([[x, 3.0], [x + gw - 0.25, 3.0], [x + gw + 0.05, 3.45], [x + gw - 0.25, 3.9], [x, 3.9], [x + 0.3, 3.45]], { color: k === n - 1 ? "accent" : k % 2 ? "mid" : "soft", close: true }),
            T({ x: x + 0.4, y: 3.0, w: gw - 0.7, h: 0.9, text: e.date, size: 17, font: "head", bold: true, color: k === n - 1 ? "bg" : "ink", valign: "middle", path: "events." + k + ".date" }),
            T({ x: x + 0.1, y: 4.2, w: gw - 0.3, h: 1.8, text: e.label, size: 17, path: "events." + k + ".label" })]; })]; } }
    }
  });

  type("steps", {
    name: "Process", use: "A real ordered process, 2-5 steps", fields: "title, steps (2-5 of {label \u22644 words, detail \u226412 words})",
    sample: { title: "How the new import works", steps: [{ label: "Pick a source", detail: "CSV, Google Sheets or Airtable" }, { label: "Match columns", detail: "We guess; you confirm" }, { label: "Preview", detail: "See ten rows before anything saves" }, { label: "Import", detail: "Runs in the background" }] },
    variants: {
      columns: { name: "Numbered columns", draw: s => { const st = arr(s.steps, 5), m = Math.max(1, st.length), gap = 0.4, w = (CW - gap * (m - 1)) / m;
        return [...head(s), ...st.flatMap((p, k) => { const x = MX + k * (w + gap); return [R(x, 2.85, w, 0.015, "rule"),
          T({ x, y: 3.0, w, h: 0.8, text: String(k + 1), size: 44, font: "head", bold: true, color: "accent", lh: 1 }),
          T({ x, y: 3.9, w, h: 0.9, text: p.label, size: 21, font: "head", bold: true, path: "steps." + k + ".label" }),
          T({ x, y: 4.85, w, h: 1.4, text: p.detail || "", size: 17, color: "muted", path: "steps." + k + ".detail", lh: 1.3 })]; })]; } },
      chevrons: { name: "Chevrons", draw: s => { const st = arr(s.steps, 5), m = Math.max(1, st.length), w = CW / m, d = 0.35;
        return [...head(s), ...st.flatMap((p, k) => { const x = MX + k * w, y = 2.7, h = 1.3;
          return [P(k === 0 ? [[x, y], [x + w - 0.05, y], [x + w + d - 0.05, y + h / 2], [x + w - 0.05, y + h], [x, y + h]] : [[x, y], [x + w - 0.05, y], [x + w + d - 0.05, y + h / 2], [x + w - 0.05, y + h], [x, y + h], [x + d, y + h / 2]],
            { color: k === m - 1 ? "accent" : k % 2 ? "mid" : "soft", close: true }),
            T({ x: x + (k ? d + 0.15 : 0.3), y, w: w - d - 0.4, h, text: p.label, size: 20, font: "head", bold: true, color: k === m - 1 ? "bg" : "ink", valign: "middle", path: "steps." + k + ".label" }),
            T({ x: x + 0.1, y: 4.35, w: w - 0.3, h: 1.8, text: p.detail || "", size: 17, color: "muted", path: "steps." + k + ".detail" })]; })]; } },
      path: { name: "Connected dots", draw: s => { const st = arr(s.steps, 5), g = Math.min(1.15, 4.6 / Math.max(1, st.length)), x = MX + 0.3;
        return [...head(s, { w: CW }), R(x + 0.27, 2.55, 0.03, g * (st.length - 1), "rule"), ...st.flatMap((p, k) => { const y = 2.3 + k * g;
          return [E(x, y, 0.58, 0.58, k === st.length - 1 ? "accent" : "bg", { stroke: "accent", sw: 2 }),
            T({ x, y, w: 0.58, h: 0.58, text: String(k + 1), size: 16, font: "head", bold: true, align: "center", valign: "middle", color: k === st.length - 1 ? "bg" : "accent" }),
            T({ x: x + 0.95, y: y + 0.02, w: 3.6, h: 0.6, text: p.label, size: 21, font: "head", bold: true, valign: "middle", path: "steps." + k + ".label" }),
            T({ x: x + 4.7, y: y + 0.02, w: 6.6, h: 0.6, text: p.detail || "", size: 18, color: "muted", valign: "middle", path: "steps." + k + ".detail" })]; })]; } },
      cycle: { name: "Cycle", draw: s => { const st = arr(s.steps, 5), m = Math.max(1, st.length), cx = 8.9, cy = 4.0, r = 2.35, nr = 0.62, els = [];
        els.push(T({ x: MX, y: 0.9, w: 4.4, h: 5.2, text: s.title || "", size: 34, font: "head", bold: true, path: "title", valign: "middle", lh: 1.06 }));
        const gapDeg = (nr / r) * 180 / Math.PI + 4;
        st.forEach((p, k) => { const a = 360 * k / m, a2 = 360 * (k + 1) / m;
          els.push(A(cx, cy, r, 0.05, a + gapDeg, a2 - gapDeg, "muted"));
          const ae = (a2 - gapDeg) * Math.PI / 180, ex = cx + r * Math.sin(ae), ey = cy - r * Math.cos(ae);
          els.push(arrowHead(ex, ey, ae, 0.2, "muted"));
        });
        st.forEach((p, k) => { const a = 2 * Math.PI * k / m, nx = cx + r * Math.sin(a), ny = cy - r * Math.cos(a);
          els.push(E(nx - nr, ny - nr, 2 * nr, 2 * nr, k === 0 ? "accent" : "soft"));
          els.push(T({ x: nx - nr + 0.08, y: ny - nr, w: 2 * nr - 0.16, h: 2 * nr, text: p.label, size: 13, font: "head", bold: true, align: "center", valign: "middle", color: k === 0 ? "bg" : "ink", path: "steps." + k + ".label", lh: 1.05 }));
        });
        return els; } }
    }
  });

  type("matrix", {
    name: "2x2 matrix", use: "Placing options on two dimensions", fields: "title, xLabel (low\u2192high, \u22644 words), yLabel (\u22644 words), quadrants (4 strings: top-left, top-right, bottom-left, bottom-right, \u22648 words each), highlight? (0-3)",
    sample: { title: "Fix import first: high impact, low effort", xLabel: "Effort", yLabel: "Impact", quadrants: ["Redesign onboarding emails", "Rebuild import", "Tooltip polish", "New pricing page"], highlight: 0 },
    variants: {
      grid: { name: "Grid", draw: s => matrixEls(s, "grid") },
      crosshair: { name: "Crosshair", draw: s => matrixEls(s, "cross") },
      focus: { name: "One quadrant", draw: s => matrixEls(s, "focus") }
    }
  });
  function matrixEls(s, mode) {
    const q = arr(s.quadrants, 4), x0 = 5.0, y0 = 0.8, w = W - MX - x0, h = 5.6, hw = w / 2, hh = h / 2, hi = s.highlight == null ? -1 : +s.highlight;
    const els = [T({ x: MX, y: 0.9, w: 3.8, h: 5.4, text: s.title || "", size: 32, font: "head", bold: true, path: "title", valign: "bottom", lh: 1.08 })];
    q.forEach((t, k) => { const qx = x0 + (k % 2) * hw, qy = y0 + Math.floor(k / 2) * hh, on = k === hi;
      if (mode === "grid") els.push(R(qx + 0.06, qy + 0.06, hw - 0.12, hh - 0.12, on ? "accent" : "soft"));
      if (mode === "focus" && on) els.push(R(qx, qy, hw, hh, "accent"));
      els.push(T({ x: qx + 0.3, y: qy + 0.3, w: hw - 0.6, h: hh - 0.6, text: t, size: on ? 24 : 19, font: on ? "head" : "body", bold: on, color: on && mode !== "cross" ? "bg" : on ? "accent" : "ink", valign: mode === "cross" ? "middle" : "bottom", align: mode === "cross" ? "center" : "left", path: "quadrants." + k }));
    });
    if (mode !== "grid") { els.push(line(x0, y0 + hh, x0 + w, y0 + hh, "ink", 1.5), line(x0 + hw, y0 + h, x0 + hw, y0, "ink", 1.5), arrowHead(x0 + w, y0 + hh, 0, 0.18, "ink"), arrowHead(x0 + hw, y0, -Math.PI / 2, 0.18, "ink")); }
    els.push(T({ x: x0 + w - 3, y: y0 + h + 0.12, w: 3, h: 0.4, text: (s.xLabel || "") + " \u2192", size: 13, font: "mono", caps: true, color: "muted", align: "right", path: "xLabel" }));
    els.push(T({ x: x0, y: y0 - 0.45, w: 3, h: 0.4, text: "\u2191 " + (s.yLabel || ""), size: 13, font: "mono", caps: true, color: "muted", path: "yLabel" }));
    return els;
  }

  type("funnel", {
    name: "Funnel", use: "Counts that shrink stage by stage, 3-5 stages (sourced numbers only)", fields: "title, stages (3-5 of {label \u22643 words, value as written in source})",
    sample: { title: "Most users stop at data import", stages: [{ label: "Sign up", value: "10,000" }, { label: "Create project", value: "7,400" }, { label: "Import data", value: "2,700" }, { label: "Activate", value: "2,200" }] },
    variants: {
      funnel: { name: "Centered funnel", draw: s => { const st = arr(s.stages, 5), v = st.map(x => num(x.value)), mx = Math.max(...v, 1), g = Math.min(1.0, 4.2 / Math.max(1, st.length)), cx = 4.6;
        return [...head(s), ...st.flatMap((x, k) => { const w = Math.max(0.6, 6.4 * v[k] / mx), y = 2.3 + k * g;
          return [R(cx - w / 2, y, w, g - 0.12, k === st.length - 1 ? "accent" : "mid"),
            T({ x: 8.3, y, w: 2.4, h: g - 0.12, text: x.label, size: 19, valign: "middle", path: "stages." + k + ".label" }),
            T({ x: 10.6, y, w: 1.9, h: g - 0.12, text: x.value, size: 22, font: "head", bold: true, align: "right", valign: "middle", path: "stages." + k + ".value" })]; })]; } },
      dropoff: { name: "Drop-off", draw: s => { const st = arr(s.stages, 5), v = st.map(x => num(x.value)), mx = Math.max(...v, 1), g = Math.min(1.0, 4.2 / Math.max(1, st.length)), x0 = MX + 2.6, wmax = 6.5;
        let worst = 1, wv = 0; v.forEach((x, k) => { if (k && v[k - 1] && (v[k - 1] - x) / v[k - 1] > wv) { wv = (v[k - 1] - x) / v[k - 1]; worst = k; } });
        return [...head(s), ...st.flatMap((x, k) => { const w = Math.max(0.05, wmax * v[k] / mx), y = 2.3 + k * g, drop = k && v[k - 1] ? Math.round(100 * (v[k - 1] - v[k]) / v[k - 1]) : null;
          return [T({ x: MX, y, w: 2.4, h: g - 0.15, text: x.label, size: 18, valign: "middle", path: "stages." + k + ".label" }),
            R(x0, y + 0.08, w, g - 0.3, k === worst ? "accent" : "mid"),
            T({ x: x0 + w + 0.15, y, w: 1.5, h: g - 0.15, text: x.value, size: 18, font: "head", bold: true, valign: "middle", path: "stages." + k + ".value" }),
            drop != null ? T({ x: W - MX - 1.6, y: y - g / 2, w: 1.6, h: g - 0.15, text: "\u2212" + drop + "%", size: 18, font: "mono", align: "right", valign: "middle", color: k === worst ? "accent" : "muted" }) : null].filter(Boolean); })]; } },
      trapezoid: { name: "Stacked trapezoids", draw: s => { const st = arr(s.stages, 5), v = st.map(x => num(x.value)), mx = Math.max(...v, 1), g = 4.2 / Math.max(1, st.length), cx = W / 2 - 1.5;
        return [...head(s), ...st.flatMap((x, k) => { const w1 = 7.0 * Math.max(0.15, v[k] / mx), w2 = 7.0 * Math.max(0.12, (v[k + 1] != null ? v[k + 1] : v[k] * 0.8) / mx), y = 2.3 + k * g;
          return [P([[cx - w1 / 2, y], [cx + w1 / 2, y], [cx + w2 / 2, y + g - 0.06], [cx - w2 / 2, y + g - 0.06]], { color: k === st.length - 1 ? "accent" : k % 2 ? "mid" : "soft", close: true }),
            T({ x: cx - 1.6, y, w: 3.2, h: g - 0.06, text: x.value, size: 20, font: "head", bold: true, align: "center", valign: "middle", color: k === st.length - 1 ? "bg" : "ink", path: "stages." + k + ".value" }),
            T({ x: cx + 3.8, y, w: 3.5, h: g - 0.06, text: x.label, size: 19, valign: "middle", path: "stages." + k + ".label" })]; })]; } }
    }
  });

  type("hierarchy", {
    name: "Structure", use: "One thing broken into 2-4 parts (org, pillars, components)", fields: "title, root (\u22644 words), children (2-4 of {label \u22644 words, detail? \u226410 words})",
    sample: { title: "Two teams after the reorg", root: "Platform", children: [{ label: "Core", detail: "Data model, auth, billing" }, { label: "Integrations", detail: "Connectors, import, API" }, { label: "Shared", detail: "On-call and design system" }] },
    variants: {
      tree: { name: "Tree", draw: s => { const ch = arr(s.children, 4), n = Math.max(1, ch.length), gw = CW / n, bw = Math.min(3.2, gw - 0.3), rw = 3.4, ry = 2.2, by = 4.0;
        const els = [...head(s), R(W / 2 - rw / 2, ry, rw, 0.85, "accent", { r: 0.08 }),
          T({ x: W / 2 - rw / 2, y: ry, w: rw, h: 0.85, text: s.root || "", size: 22, font: "head", bold: true, color: "bg", align: "center", valign: "middle", path: "root" }),
          line(W / 2, ry + 0.85, W / 2, 3.5, "ink", 1.5)];
        if (n > 1) els.push(line(MX + gw / 2, 3.5, MX + gw * (n - 0.5), 3.5, "ink", 1.5));
        ch.forEach((c, k) => { const cx = MX + gw * (k + 0.5); els.push(line(cx, 3.5, cx, by, "ink", 1.5), R(cx - bw / 2, by, bw, 2.2, "bg", { stroke: "ink", sw: 1.5, r: 0.08 }),
          T({ x: cx - bw / 2 + 0.2, y: by + 0.2, w: bw - 0.4, h: 0.7, text: c.label, size: 20, font: "head", bold: true, path: "children." + k + ".label" }),
          T({ x: cx - bw / 2 + 0.2, y: by + 0.95, w: bw - 0.4, h: 1.1, text: c.detail || "", size: 15, color: "muted", path: "children." + k + ".detail" })); });
        return els; } },
      pillars: { name: "Pillars", draw: s => { const ch = arr(s.children, 4), n = Math.max(1, ch.length), gap = 0.3, gw = (CW - 0.8 - gap * (n - 1)) / n;
        return [...head(s), P([[MX, 3.05], [W / 2, 2.25], [W - MX, 3.05]], { color: "accent", close: true }),
          T({ x: W / 2 - 2.5, y: 2.55, w: 5, h: 0.5, text: s.root || "", size: 18, font: "head", bold: true, color: "bg", align: "center", valign: "middle", path: "root" }),
          ...ch.flatMap((c, k) => { const x = MX + 0.4 + k * (gw + gap); return [R(x, 3.25, gw, 2.75, "soft"),
            T({ x: x + 0.2, y: 3.45, w: gw - 0.4, h: 0.8, text: c.label, size: 20, font: "head", bold: true, path: "children." + k + ".label" }),
            T({ x: x + 0.2, y: 4.3, w: gw - 0.4, h: 1.5, text: c.detail || "", size: 15, color: "muted", path: "children." + k + ".detail" })]; }),
          R(MX, 6.1, CW, 0.12, "ink")]; } },
      outline: { name: "Outline", draw: s => { const ch = arr(s.children, 4), g = Math.min(1.0, 3.9 / Math.max(1, ch.length)), x = MX + 0.5;
        return [...head(s), T({ x: MX, y: 2.2, w: 6, h: 0.6, text: s.root || "", size: 26, font: "head", bold: true, color: "accent", path: "root" }),
          line(x, 2.85, x, 3.2 + (ch.length - 1) * g + 0.25, "rule", 1.5),
          ...ch.flatMap((c, k) => { const y = 3.15 + k * g; return [line(x, y + 0.27, x + 0.5, y + 0.27, "rule", 1.5),
            T({ x: x + 0.7, y, w: 3.8, h: 0.6, text: c.label, size: 21, font: "head", bold: true, valign: "middle", path: "children." + k + ".label" }),
            T({ x: x + 4.7, y, w: 6.3, h: 0.6, text: c.detail || "", size: 17, color: "muted", valign: "middle", path: "children." + k + ".detail" })]; })]; } }
    }
  });

  type("venn", {
    name: "Overlap", use: "Two groups and what they share", fields: "title, left (\u22644 words), right (\u22644 words), overlap (\u22646 words)",
    sample: { title: "Our sweet spot is ops teams who live in spreadsheets", left: "Ops teams", right: "Spreadsheet-heavy", overlap: "Our best customers" },
    variants: {
      circles: { name: "Circles", draw: s => { const cy = 4.3, r = 2.0, c1 = W / 2 - 1.25, c2 = W / 2 + 1.25;
        return [...head(s, { w: CW, align: "center" }), E(c1 - r, cy - r, 2 * r, 2 * r, "accent", { alpha: 0.22 }), E(c2 - r, cy - r, 2 * r, 2 * r, "ink", { alpha: 0.12 }),
          E(c1 - r, cy - r, 2 * r, 2 * r, null, { stroke: "accent", sw: 2 }), E(c2 - r, cy - r, 2 * r, 2 * r, null, { stroke: "ink", sw: 2 }),
          T({ x: c1 - r + 0.2, y: cy - 0.5, w: 1.9, h: 1, text: s.left || "", size: 18, font: "head", bold: true, valign: "middle", path: "left" }),
          T({ x: c2 + 0.35, y: cy - 0.5, w: 1.6, h: 1, text: s.right || "", size: 18, font: "head", bold: true, valign: "middle", align: "right", path: "right" }),
          T({ x: W / 2 - 0.75, y: cy - 0.7, w: 1.5, h: 1.4, text: s.overlap || "", size: 16, font: "head", bold: true, color: "accent", align: "center", valign: "middle", path: "overlap" })]; } },
      bars: { name: "Overlapping bands", draw: s => { const ax = MX, aw = 7.2, bx = W - MX - 7.2, ox = bx, ow = ax + aw - bx;
        return [...head(s), R(ax, 2.5, aw, 1.7, "soft"), R(bx, 3.6, 7.2, 1.7, "inkSoft"), R(ox, 3.6, ow, 0.6, "accent"),
          T({ x: ax + 0.3, y: 2.6, w: 4, h: 0.9, text: s.left || "", size: 22, font: "head", bold: true, valign: "middle", path: "left" }),
          T({ x: W - MX - 4.3, y: 4.35, w: 4, h: 0.9, text: s.right || "", size: 22, font: "head", bold: true, valign: "middle", align: "right", path: "right" }),
          T({ x: ox + 0.15, y: 3.6, w: ow - 0.3, h: 0.6, text: s.overlap || "", size: 16, font: "head", bold: true, color: "bg", align: "center", valign: "middle", path: "overlap" })]; } }
    }
  });

  type("quote", {
    name: "Quote", use: "A verbatim quote from the sources", fields: "quote (verbatim, \u226430 words), source (who, as given)",
    sample: { quote: "I gave up at the CSV import and went back to spreadsheets.", source: "Ops manager, 40-person logistics firm" },
    variants: {
      big: { name: "Big quote", draw: (s, d, th) => [T({ x: 1.6, y: 1.0, w: 10, h: 4.2, text: "\u201c" + (s.quote || "") + "\u201d", size: 40, font: "head", italic: !!th.quoteItalic, bold: !th.quoteItalic, path: "quote", lh: 1.15, valign: "bottom" }),
        R(1.6, 5.55, 0.5, 0.045, "accent"), T({ x: 1.6, y: 5.75, w: 9, h: 0.6, text: s.source || "", size: 16, color: "muted", path: "source" })] },
      mark: { name: "Quote mark", draw: (s, d, th) => [T({ x: MX - 0.1, y: 0.3, w: 3, h: 3.2, text: "\u201c", size: 300, font: "head", bold: true, color: "accent", lh: 1 }),
        T({ x: 3.4, y: 1.3, w: 9.0, h: 3.9, text: s.quote || "", size: 36, font: "head", italic: !!th.quoteItalic, bold: !th.quoteItalic, path: "quote", lh: 1.18, valign: "middle" }),
        T({ x: 3.4, y: 5.5, w: 9, h: 0.6, text: s.source || "", size: 16, font: "mono", caps: true, spacing: 1, color: "muted", path: "source" })] },
      panel: { name: "Color panel", bg: "accent", footer: false, draw: (s, d, th) => [T({ x: 1.3, y: 1.0, w: W - 2.6, h: 4.3, text: "\u201c" + (s.quote || "") + "\u201d", size: 42, font: "head", italic: !!th.quoteItalic, bold: !th.quoteItalic, color: "bg", path: "quote", lh: 1.15, valign: "middle", align: "center" }),
        T({ x: 1.3, y: 5.7, w: W - 2.6, h: 0.6, text: s.source || "", size: 16, color: "bg", path: "source", align: "center" })] },
      pull: { name: "Pull quote", draw: (s, d, th) => [R(2.2, 1.5, W - 4.4, 0.02, "ink"), R(2.2, 5.3, W - 4.4, 0.02, "ink"),
        T({ x: 2.4, y: 1.7, w: W - 4.8, h: 3.4, text: s.quote || "", size: 34, font: "head", italic: true, path: "quote", lh: 1.2, valign: "middle", align: "center" }),
        T({ x: 2.4, y: 5.5, w: W - 4.8, h: 0.6, text: s.source || "", size: 15, color: "muted", path: "source", align: "center" })] }
    }
  });

  type("definition", {
    name: "Definition", use: "Introduce one term the audience must learn", fields: "term (1-3 words), kind? (e.g. noun), definition (\u226425 words), example? (\u226415 words)",
    sample: { term: "Photolysis", kind: "noun", definition: "Splitting water molecules with light energy, which releases oxygen as a by-product.", example: "It happens in the thylakoid membranes." },
    variants: {
      dictionary: { name: "Dictionary", draw: s => [T({ x: MX, y: 1.0, w: 11.5, h: 2.2, text: s.term || "", size: 84, font: "head", bold: true, path: "term", valign: "bottom", lh: 1 }),
        T({ x: MX, y: 3.35, w: 6, h: 0.5, text: s.kind || "", size: 18, font: "mono", italic: true, color: "accent", path: "kind" }),
        T({ x: MX, y: 4.0, w: 9.5, h: 1.4, text: s.definition || "", size: 26, path: "definition", lh: 1.3 }),
        T({ x: MX, y: 5.6, w: 9.5, h: 0.8, text: s.example || "", size: 18, color: "muted", italic: true, path: "example" })] },
      card: { name: "Index card", draw: s => [R(2.4, 1.1, W - 4.8, 5.2, "soft", { r: 0.1 }), R(2.4, 2.35, W - 4.8, 0.02, "accent"),
        T({ x: 2.9, y: 1.3, w: W - 5.8, h: 1.0, text: s.term || "", size: 40, font: "head", bold: true, path: "term", valign: "middle" }),
        T({ x: 2.9, y: 2.65, w: W - 5.8, h: 2.2, text: s.definition || "", size: 26, path: "definition", lh: 1.3 }),
        T({ x: 2.9, y: 5.0, w: W - 5.8, h: 1.0, text: s.example || "", size: 17, color: "muted", italic: true, path: "example" })] },
      split: { name: "Split", footer: false, draw: s => [R(0, 0, 5.4, H, "ink"),
        T({ x: 0.7, y: 1, w: 4.1, h: 5.4, text: s.term || "", size: 54, font: "head", bold: true, color: "bg", path: "term", valign: "middle" }),
        T({ x: 6.1, y: 1.5, w: 6.3, h: 3.0, text: s.definition || "", size: 28, path: "definition", lh: 1.3, valign: "bottom" }),
        T({ x: 6.1, y: 4.8, w: 6.3, h: 1.2, text: s.example || "", size: 17, color: "muted", italic: true, path: "example" })] }
    }
  });

  type("team", {
    name: "People", use: "Founders, owners or a team, 2-6 people (names from sources only)", fields: "title, people (2-6 of {name, role \u22648 words})",
    sample: { title: "We know both the kitchen and the ledger", people: [{ name: "Ana Ruiz", role: "Line cook turned accountant" }, { name: "Sam Okafor", role: "Former payments engineer" }] },
    variants: {
      circles: { name: "Initials", draw: s => { const p = arr(s.people, 6), n = Math.max(1, p.length), gw = CW / n, d = Math.min(1.9, gw - 0.6);
        return [...head(s), ...p.flatMap((x, k) => { const cx = MX + gw * (k + 0.5); return [E(cx - d / 2, 2.5, d, d, k === 0 ? "accent" : "soft"),
          T({ x: cx - d / 2, y: 2.5, w: d, h: d, text: initials(x.name), size: 40, font: "head", bold: true, align: "center", valign: "middle", color: k === 0 ? "bg" : "accent" }),
          T({ x: cx - gw / 2 + 0.1, y: 2.65 + d, w: gw - 0.2, h: 0.55, text: x.name, size: 21, font: "head", bold: true, align: "center", path: "people." + k + ".name" }),
          T({ x: cx - gw / 2 + 0.2, y: 3.25 + d, w: gw - 0.4, h: 1.0, text: x.role || "", size: 16, color: "muted", align: "center", path: "people." + k + ".role" })]; })]; } },
      list: { name: "List", draw: s => { const p = arr(s.people, 6), g = Math.min(1.0, 4.2 / Math.max(1, p.length));
        return [...head(s), ...p.flatMap((x, k) => [R(MX, 2.4 + k * g, CW, 0.015, "rule"),
          T({ x: MX, y: 2.5 + k * g, w: 4.5, h: g - 0.15, text: x.name, size: 26, font: "head", bold: true, valign: "middle", path: "people." + k + ".name" }),
          T({ x: MX + 4.8, y: 2.5 + k * g, w: 6.8, h: g - 0.15, text: x.role || "", size: 19, color: "muted", valign: "middle", path: "people." + k + ".role" })])]; } },
      cards: { name: "Cards", draw: s => { const p = arr(s.people, 6), n = Math.max(1, p.length), cols = n > 3 ? 3 : n, rows = Math.ceil(n / cols), gw = (CW - 0.3 * (cols - 1)) / cols, gh = (4.1 - 0.3 * (rows - 1)) / rows;
        return [...head(s), ...p.flatMap((x, k) => { const cx = MX + (k % cols) * (gw + 0.3), cy = 2.3 + Math.floor(k / cols) * (gh + 0.3); return [R(cx, cy, gw, gh, "bg", { stroke: "rule", sw: 1.5, r: 0.1 }),
          R(cx, cy, 0.09, gh, "accent"),
          T({ x: cx + 0.4, y: cy + 0.3, w: gw - 0.7, h: 0.7, text: x.name, size: 24, font: "head", bold: true, path: "people." + k + ".name" }),
          T({ x: cx + 0.4, y: cy + 1.0, w: gw - 0.7, h: gh - 1.2, text: x.role || "", size: 17, color: "muted", path: "people." + k + ".role" })]; })]; } }
    }
  });

  type("ask", {
    name: "The ask", use: "Always the last slide: the decision or action wanted", fields: "title (the decision, \u226410 words), body (what, by when, \u226430 words), options? (2-3 choices if it is a choice, \u22645 words each)",
    sample: { title: "Approve 2 engineers for one quarter", body: "With a yes today, the rebuild starts next sprint and we report activation weekly.", options: [] },
    variants: {
      statement: { name: "Statement", draw: s => [...kick("The ask", MX, 1.45), T({ x: MX, y: 1.95, w: 11.0, h: 2.4, text: s.title || "", size: 48, font: "head", bold: true, path: "title", lh: 1.05, valign: "bottom" }),
        T({ x: MX, y: 4.65, w: 8.8, h: 1.6, text: s.body || "", size: 22, path: "body", lh: 1.3 })] },
      framed: { name: "Framed", draw: s => [R(MX, 1.1, CW, 5.2, null, { stroke: "accent", sw: 4 }),
        ...kick("Decision needed", MX + 0.6, 1.6), T({ x: MX + 0.6, y: 2.1, w: CW - 1.2, h: 2.2, text: s.title || "", size: 46, font: "head", bold: true, path: "title", lh: 1.05, valign: "bottom" }),
        T({ x: MX + 0.6, y: 4.6, w: CW - 2, h: 1.4, text: s.body || "", size: 21, path: "body", lh: 1.3 })] },
      field: { name: "Full color", bg: "accent", footer: false, draw: s => [...kick("The ask", MX, 1.45, "bg"),
        T({ x: MX, y: 1.95, w: 11.2, h: 2.6, text: s.title || "", size: 56, font: "head", bold: true, color: "bg", path: "title", lh: 1.02, valign: "bottom" }),
        T({ x: MX, y: 4.85, w: 8.8, h: 1.5, text: s.body || "", size: 22, color: "bg", path: "body", lh: 1.3 })] },
      options: { name: "Choose one", draw: s => { const o = arr(s.options, 3).filter(Boolean), list = o.length ? o : ["Yes", "Not now"], n = list.length, gw = (CW - 0.35 * (n - 1)) / n;
        return [...kick("Decision needed", MX, 0.9), T({ x: MX, y: 1.3, w: 11.4, h: 1.5, text: s.title || "", size: 40, font: "head", bold: true, path: "title", valign: "bottom" }),
          T({ x: MX, y: 2.95, w: 10, h: 1.0, text: s.body || "", size: 19, color: "muted", path: "body" }),
          ...list.flatMap((x, k) => { const cx = MX + k * (gw + 0.35); return [R(cx, 4.3, gw, 1.8, k === 0 ? "accent" : "bg", { stroke: k === 0 ? "accent" : "ink", sw: 1.5, r: 0.1 }),
            T({ x: cx + 0.3, y: 4.45, w: 1, h: 0.4, text: String.fromCharCode(65 + k), size: 14, font: "mono", color: k === 0 ? "bg" : "accent" }),
            T({ x: cx + 0.3, y: 4.85, w: gw - 0.6, h: 1.1, text: x, size: 22, font: "head", bold: true, color: k === 0 ? "bg" : "ink", path: o.length ? "options." + k : null })]; })]; } }
    }
  });

  // ---------- layout dispatch ----------
  function variantOf(s) { const c = CATALOG[s.type]; if (!c) return null; return c.variants[s.variant] ? s.variant : Object.keys(c.variants)[0]; }
  function layout(deck, i, th) {
    const s = deck.slides[i], c = CATALOG[s.type];
    if (!c) return { bg: "bg", els: [T({ x: MX, y: 2, w: CW, h: 2, text: "Unknown slide type: " + s.type, size: 24 })] };
    const vk = variantOf(s), v = c.variants[vk];
    let els = (v.draw(s, deck, th) || []).filter(e => e && (e.t !== "text" || (e.text != null && String(e.text).length)));
    const bg = v.bg || "bg";
    if (th.footer && v.footer !== false && s.type !== "title" && !(s.type === "section")) {
      const fc = bg === "bg" ? "muted" : "bg";
      els.push(T({ x: MX, y: 6.85, w: 8, h: 0.3, text: deck.title || "", size: 10, font: "mono", color: fc, footer: true }));
      els.push(T({ x: W - MX - 1.5, y: 6.85, w: 1.5, h: 0.3, text: (i + 1) + " / " + deck.slides.length, size: 10, font: "mono", color: fc, align: "right", footer: true }));
    }
    // shapes under text, keep source order within each group
    els = els.filter(e => e.t !== "text").concat(els.filter(e => e.t === "text"));
    return { bg, els };
  }

  // ---------- geometry helpers ----------
  const rad = a => (a - 90) * Math.PI / 180; // our angles: 0 = 12 o'clock, clockwise
  function arcPath(e, k) {
    const sweep = Math.min(359.99, e.a1 - e.a0); if (sweep <= 0) return "";
    const a0 = rad(e.a0), a1 = rad(e.a0 + sweep), r = e.r, ri = e.r - e.th, big = sweep > 180 ? 1 : 0;
    const p = (rr, a) => (e.cx + rr * Math.cos(a)).toFixed(4) + " " + (e.cy + rr * Math.sin(a)).toFixed(4);
    return "M" + p(r, a0) + " A" + r + " " + r + " 0 " + big + " 1 " + p(r, a1) + " L" + p(ri, a1) + " A" + ri + " " + ri + " 0 " + big + " 0 " + p(ri, a0) + " Z";
  }
  function hex(th, c) { return c ? "#" + (th[c] || c) : "none"; }

  // ---------- outputs ----------
  const SVGNS = "http://www.w3.org/2000/svg";
  function toHTML(deck, i, th, editable) {
    const L = layout(deck, i, th);
    const wrapEl = document.createElement("div"); wrapEl.className = "slide"; wrapEl.style.background = hex(th, L.bg);
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("preserveAspectRatio", "none");
    svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    L.els.forEach(el => {
      if (el.t === "text") return;
      let n;
      if (el.t === "rect") { n = document.createElementNS(SVGNS, "rect"); n.setAttribute("x", el.x); n.setAttribute("y", el.y); n.setAttribute("width", Math.max(0, el.w)); n.setAttribute("height", Math.max(0, el.h)); if (el.r) { n.setAttribute("rx", el.r); n.setAttribute("ry", el.r); } }
      else if (el.t === "ellipse") { n = document.createElementNS(SVGNS, "ellipse"); n.setAttribute("cx", el.x + el.w / 2); n.setAttribute("cy", el.y + el.h / 2); n.setAttribute("rx", el.w / 2); n.setAttribute("ry", el.h / 2); }
      else if (el.t === "poly") { n = document.createElementNS(SVGNS, "path"); n.setAttribute("d", "M" + el.pts.map(p => p[0].toFixed(4) + " " + p[1].toFixed(4)).join(" L") + (el.close ? " Z" : "")); n.setAttribute("stroke-linejoin", "round"); n.setAttribute("stroke-linecap", "round"); }
      else if (el.t === "arc") { n = document.createElementNS(SVGNS, "path"); n.setAttribute("d", arcPath(el)); }
      n.setAttribute("fill", el.t === "poly" && !el.close ? "none" : hex(th, el.color));
      if (el.alpha != null) n.setAttribute("fill-opacity", el.alpha);
      if (el.stroke) { n.setAttribute("stroke", hex(th, el.stroke)); n.setAttribute("stroke-width", (el.sw || 1) / 72); }
      svg.appendChild(n);
    });
    wrapEl.appendChild(svg);
    L.els.forEach(el => {
      if (el.t !== "text") return;
      const d = document.createElement("div");
      d.style.cssText = "position:absolute;left:calc(var(--u)*" + el.x + ");top:calc(var(--u)*" + el.y + ");width:calc(var(--u)*" + el.w + ");height:calc(var(--u)*" + el.h + ");display:flex;flex-direction:column;justify-content:" + (el.valign === "bottom" ? "flex-end" : el.valign === "middle" ? "center" : "flex-start");
      const f = fit(th, el);
      d.className = "sl-text" + (f.overflow ? " sl-overflow" : "");
      const inner = document.createElement("div"); inner.textContent = el.text;
      inner.style.cssText = "font:" + fontCss(th, el, "calc(var(--u)*" + (f.size / 72) + ")") + ";line-height:" + el.lh + ";color:" + hex(th, el.color) + ";text-align:" + el.align +
        ";letter-spacing:calc(var(--u)*" + ((el.spacing || 0) / 72) + ");" + (el.caps ? "text-transform:uppercase;" : "") + "white-space:pre-wrap;overflow-wrap:break-word;";
      if (editable && el.path) { inner.contentEditable = "plaintext-only"; inner.dataset.path = el.path; inner.spellcheck = false; inner.className = "sl-edit"; }
      d.appendChild(inner); wrapEl.appendChild(d);
    });
    return wrapEl;
  }

  function toCanvas(deck, i, th, pxW) {
    const L = layout(deck, i, th), s = pxW / W, cv = document.createElement("canvas");
    cv.width = Math.round(W * s); cv.height = Math.round(H * s);
    const c = cv.getContext("2d"); c.fillStyle = hex(th, L.bg); c.fillRect(0, 0, cv.width, cv.height);
    L.els.forEach(el => {
      c.save(); c.lineJoin = "round"; c.lineCap = "round";
      if (el.t === "text") {
        const f = fit(th, el), px = f.size / 72 * s, lh = px * el.lh;
        c.font = fontCss(th, el, px + "px"); c.fillStyle = hex(th, el.color);
        if ("letterSpacing" in c) c.letterSpacing = ((el.spacing || 0) / 72 * s) + "px";
        const text = el.caps ? String(el.text).toUpperCase() : String(el.text), lines = wrap(c, text, el.w * s, 0), total = lines.length * lh;
        let y0 = el.y * s; if (el.valign === "bottom") y0 = (el.y + el.h) * s - total; else if (el.valign === "middle") y0 = (el.y + el.h / 2) * s - total / 2;
        lines.forEach((ln, k) => { const w = c.measureText(ln).width; const x = el.align === "right" ? (el.x + el.w) * s - w : el.align === "center" ? (el.x + el.w / 2) * s - w / 2 : el.x * s; c.fillText(ln, x, y0 + k * lh + px * 0.82 + (lh - px) / 2); });
        c.restore(); return;
      }
      c.beginPath();
      if (el.t === "rect") { if (el.r && c.roundRect) c.roundRect(el.x * s, el.y * s, el.w * s, el.h * s, el.r * s); else c.rect(el.x * s, el.y * s, el.w * s, el.h * s); }
      else if (el.t === "ellipse") c.ellipse((el.x + el.w / 2) * s, (el.y + el.h / 2) * s, el.w / 2 * s, el.h / 2 * s, 0, 0, 2 * Math.PI);
      else if (el.t === "poly") { el.pts.forEach((p, k) => k ? c.lineTo(p[0] * s, p[1] * s) : c.moveTo(p[0] * s, p[1] * s)); if (el.close) c.closePath(); }
      else if (el.t === "arc") { const sw = Math.min(359.99, el.a1 - el.a0); if (sw > 0) { c.arc(el.cx * s, el.cy * s, el.r * s, rad(el.a0), rad(el.a0 + sw)); c.arc(el.cx * s, el.cy * s, (el.r - el.th) * s, rad(el.a0 + sw), rad(el.a0), true); c.closePath(); } }
      if (el.color && !(el.t === "poly" && !el.close)) { c.globalAlpha = el.alpha != null ? el.alpha : 1; c.fillStyle = hex(th, el.color); c.fill(); c.globalAlpha = 1; }
      if (el.stroke) { c.strokeStyle = hex(th, el.stroke); c.lineWidth = (el.sw || 1) / 72 * s; c.stroke(); }
      c.restore();
    });
    return cv;
  }

  function toPptx(deck, th, exactFonts) {
    const pptx = new root.PptxGenJS(); pptx.layout = "LAYOUT_WIDE"; pptx.title = deck.title || "Deck";
    const ST = pptx.ShapeType;
    deck.slides.forEach((s, i) => {
      const L = layout(deck, i, th), sl = pptx.addSlide();
      sl.background = { color: th[L.bg] };
      L.els.forEach(el => {
        const fill = el.color && !(el.t === "poly" && !el.close) ? { color: th[el.color] || el.color, transparency: el.alpha != null ? Math.round((1 - el.alpha) * 100) : 0 } : undefined;
        const ln = el.stroke ? { color: th[el.stroke] || el.stroke, width: el.sw || 1 } : undefined;
        if (el.t === "rect") sl.addShape(el.r ? ST.roundRect : ST.rect, { x: el.x, y: el.y, w: Math.max(0.01, el.w), h: Math.max(0.01, el.h), fill, line: ln || { type: "none" }, rectRadius: el.r || undefined });
        else if (el.t === "ellipse") sl.addShape(ST.ellipse, { x: el.x, y: el.y, w: el.w, h: el.h, fill, line: ln || { type: "none" } });
        else if (el.t === "poly") {
          const xs = el.pts.map(p => p[0]), ys = el.pts.map(p => p[1]), bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(0.01, Math.max(...xs) - bx), bh = Math.max(0.01, Math.max(...ys) - by);
          const points = el.pts.map(p => ({ x: p[0] - bx, y: p[1] - by })); if (el.close) points.push({ close: true });
          sl.addShape(ST.custGeom, { x: bx, y: by, w: bw, h: bh, points, fill, line: ln || { type: "none" } });
        } else if (el.t === "arc") {
          // arcs as polygons: preset blockArc is not drawn by every viewer
          const sw = Math.min(360, el.a1 - el.a0); if (sw <= 0) return;
          const steps = Math.max(8, Math.ceil(sw / 3)), pt = (r, a) => [el.cx + r * Math.cos(rad(a)), el.cy + r * Math.sin(rad(a))], pts = [];
          for (let k = 0; k <= steps; k++) pts.push(pt(el.r, el.a0 + sw * k / steps));
          for (let k = steps; k >= 0; k--) pts.push(pt(el.r - el.th, el.a0 + sw * k / steps));
          const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), bx = Math.min(...xs), by = Math.min(...ys);
          sl.addShape(ST.custGeom, { x: bx, y: by, w: Math.max(0.01, Math.max(...xs) - bx), h: Math.max(0.01, Math.max(...ys) - by), fill, line: { type: "none" },
            points: pts.map(p => ({ x: p[0] - bx, y: p[1] - by })).concat([{ close: true }]) });
        } else if (el.t === "text") {
          const f = fit(th, el), face = exactFonts ? fam(th, el) : (th.px[el.font] || "Arial");
          sl.addText(el.caps ? String(el.text).toUpperCase() : String(el.text), { x: el.x, y: el.y, w: el.w, h: el.h, margin: 0, fontFace: face, fontSize: f.size, bold: weight(th, el) >= 600, italic: !!el.italic,
            color: th[el.color] || el.color, align: el.align, valign: el.valign, lineSpacingMultiple: el.lh * 0.92, charSpacing: el.spacing || 0, fit: "shrink" });
        }
      });
      if (s.notes) sl.addNotes(s.notes);
    });
    return pptx;
  }

  // ---------- converting a slide into another type (lossless back to the original) ----------
  function extract(o) {
    const head = o.title || o.text || o.term || o.root || (o.value ? o.value + " " + (o.label || "") : "") || o.quote || "";
    const sentences = t => String(t || "").split(/(?<=[.;])\s+/).map(x => x.replace(/[.;]$/, "").trim()).filter(Boolean);
    const list = (o.items && o.items.length && o.items) || (o.steps && o.steps.map(x => x.label)) || (o.children && o.children.map(x => x.label)) ||
      (o.events && o.events.map(x => x.label)) || (o.people && o.people.map(x => x.name)) || (o.stats && o.stats.map(x => x.label)) ||
      (o.data && o.data.map(x => x.label)) || (o.stages && o.stages.map(x => x.label)) || (o.quadrants) ||
      (o.left && [].concat(o.left.items || [], o.right ? o.right.items || [] : [])) || (o.rows && o.rows.map(r => r[0])) || sentences(o.body || o.context || o.definition);
    const details = (o.steps && o.steps.map(x => x.detail)) || (o.children && o.children.map(x => x.detail)) || (o.people && o.people.map(x => x.role)) || (o.events && o.events.map(x => x.date)) || [];
    const pairs = (o.data && o.data.map(x => ({ label: x.label, value: x.value }))) || (o.stats && o.stats.map(x => ({ label: x.label, value: x.value }))) || (o.stages && o.stages.map(x => ({ label: x.label, value: x.value }))) ||
      (o.value ? [{ label: o.label, value: o.value }] : []);
    const body = o.body || o.context || o.subtitle || o.definition || o.source || "";
    return { head, list: list.filter(Boolean), details, pairs, body };
  }
  const NUM_RE = /^([$\u20ac\u00a3]?\d[\d.,]*\s?(%|k|m|bn|x)?)\s+(.*)$/i;
  function typeOptions(s) {
    const o = s._from || s, x = extract(o), out = ["statement", "point", "bullets", "steps", "hierarchy", "title", "section", "ask"];
    if (x.pairs.length >= 2) out.push("bar", "share", "stats", "funnel");
    if (x.pairs.length === 1 || NUM_RE.test(x.head)) out.push("number");
    if (x.list.length >= 2) out.push("compare", "timeline", "table");
    if (x.list.length === 4) out.push("matrix");
    if (o.type === "quote") out.push("quote");
    if (o.type === "line" || o.type === "venn" || o.type === "definition" || o.type === "team") out.push(o.type);
    if (out.indexOf(o.type) < 0) out.unshift(o.type);
    return Array.from(new Set(out));
  }
  function convert(s, type) {
    const o = s._from || s;
    if (type === o.type) return JSON.parse(JSON.stringify(o));
    const x = extract(o), L = x.list.slice(0, 4), out = { type, notes: o.notes, _from: o };
    switch (type) {
      case "title": Object.assign(out, { kicker: o.kicker, title: x.head, subtitle: x.body }); break;
      case "section": Object.assign(out, { label: "Part 2", title: x.head }); break;
      case "statement": out.text = x.head; break;
      case "point": Object.assign(out, { title: x.head, body: x.body || L.join(". ") }); break;
      case "bullets": Object.assign(out, { title: x.head, items: L.length ? L : [x.body] }); break;
      case "steps": Object.assign(out, { title: x.head, steps: (L.length ? L : [x.body]).map((l, k) => ({ label: l, detail: x.details[k] || "" })) }); break;
      case "hierarchy": Object.assign(out, { title: x.head, root: (o.root || o.title || "").split(" ").slice(0, 3).join(" "), children: (L.length ? L : [x.body]).map((l, k) => ({ label: l, detail: x.details[k] || "" })) }); break;
      case "ask": Object.assign(out, { title: x.head, body: x.body || L.join(". ") }); break;
      case "bar": case "share": Object.assign(out, { title: x.head, data: x.pairs.slice(0, type === "share" ? 5 : 8), highlight: 0 }); break;
      case "stats": Object.assign(out, { title: x.head, stats: x.pairs.slice(0, 4) }); break;
      case "funnel": Object.assign(out, { title: x.head, stages: x.pairs.slice(0, 5) }); break;
      case "number": { if (x.pairs.length) Object.assign(out, { value: x.pairs[0].value, label: x.pairs[0].label, context: x.body });
        else { const m = x.head.match(NUM_RE); Object.assign(out, { value: m ? m[1] : x.head, label: m ? m[3] : "", context: x.body }); } break; }
      case "compare": { const h = Math.ceil(L.length / 2); Object.assign(out, { title: x.head, left: { label: (o.left && o.left.label) || "Before", items: L.slice(0, h) }, right: { label: (o.right && o.right.label) || "After", items: L.slice(h) } }); break; }
      case "timeline": Object.assign(out, { title: x.head, events: L.map((l, k) => ({ date: o.events ? o.events[k].date : "Step " + (k + 1), label: l })) }); break;
      case "table": Object.assign(out, { title: x.head, columns: ["Item", "Detail"], rows: L.map((l, k) => [l, x.details[k] || ""]) }); break;
      case "matrix": Object.assign(out, { title: x.head, xLabel: "Effort", yLabel: "Impact", quadrants: L.slice(0, 4), highlight: 0 }); break;
      default: return JSON.parse(JSON.stringify(o));
    }
    return out;
  }

  function sampleSlide(type, variant) { const c = CATALOG[type]; return Object.assign(JSON.parse(JSON.stringify(c.sample)), { type, variant: variant || Object.keys(c.variants)[0], notes: "" }); }

  const api = { W, H, FONTS, PALETTES, PRESETS, CATALOG, compose, layout, fit, toHTML, toCanvas, toPptx, typeOptions, convert, variantOf, sampleSlide };
  root.PlainRender = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
