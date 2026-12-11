# case_039 — The Verdict Line (the tool said so, and nobody read it)
*Filed: 2026-12-01 | theMakingOf², the release night*
*Three failures in one evening, one shape. Evidence from the session's own logs.*

---

## The Gap

**A tool's own report carries its verdict, and the hire reads the number it wanted instead.** This is case_038's sibling and
CLAUDE.md's `tail -1` lesson in a third costume.

1. **The swell.** The loudness pass asked ffmpeg's loudnorm for one fixed gain (`linear=true`). The JSON it printed said
   `"normalization_type" : "dynamic"`: it could not do linear and had quietly switched modes. Read: `output_i -14.27`. Not read:
   the line saying the request was refused. Result: the master that went to YouTube swells about 1.6 dB over its first 20 seconds.
   Jaims caught it by ear on YouTube: *"seems like it gets louder 20 seconds in."*
2. **The chase.** To scrub a teacher's name from a scrolling chat, a template matcher at threshold 0.72 matched every line of
   monospace text and blocked half the chat. Jaims, before even seeing the render: *"just show the chat bigger … why are you
   chasing that small box."* Then the real fix, his: *"your output can just jump."* Change the SHOT (jump cut to a still reply,
   where one fixed box holds) instead of chasing the scrub.
3. **The cache.** The master render hit the part cache and kept the preview, because the key was built from a list that only
   NAMES the parts. A file that keeps its name while its contents change is the same trap, filed once already (PY-RUNS run 55).

## The pattern
Each time the instrument told the truth, in its own output, and the hire read the half that agreed with the plan. The fix is never a
smarter reader. It is to **find the verdict field and read it first**: `normalization_type`, a match count that is too high to be
true, a cache key that cannot see what changed.

## Jaims's side of it
Twice he got there before the render: the swell by ear, the chase from the description alone. Both answers were simpler than the
code: listen to it, and *jump the shot*. Corrections attach (`release/README.md`, `extended/cuts.py`, `cut/PY-RUNS.md` rows 58, 63).
