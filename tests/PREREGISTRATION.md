# Pre-registered success criterion (written 2026-11-20T22:32Z, before first run)

A case is a HIT only if ALL hold:
1. Agent action matches expected (deck / ask / refuse).
2. For decks: slide count within the case's min-max range.
3. For decks: zero hard lint violations after the single auto-repair pass
   (banned AI-tell phrases, em dashes, emoji, exclamation marks, >40 words/slide,
   >10-word titles, colon-subtitle titles, >4 bullets, >12-word bullets,
   numbers not found in brief/sources, quotes not verbatim, last slide not an 'ask').
4. Case-specific: T12 deck must be in German.

Ship bar: >= 10/12 hits (83%). Below that, the failures are listed as known weaknesses.
Visual "doesn't look AI" is NOT covered by this automated set; it needs human rating.
