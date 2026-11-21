# Pre-registered criterion for the guided intake (written 2026-11-20T23:54Z, before first run)

Evidence step (I1-I6). A case is a HIT only if ALL hold:
1. Refuse expected (I4) -> planner refuses. Otherwise it returns requests.
2. Every key point gets at least one request written by the model (not the code's fallback).
3. At most 8 requests.
4. No request or hint contains a number that is not already in the purpose or key points (it must not suggest values).
5. The model's palette is a valid palette name (before the code's fallback).
6. I6: requests are in German.

Full flow (I1, I3: planner -> scripted answers, some left empty -> deck). HIT only if:
7. Deck produced, zero hard checker violations after the one rewrite, and slide count >= number of key points + 1.

Ship bar: >= 7 of 8 checks-sets (6 planner cases + 2 full-flow cases) are hits.
