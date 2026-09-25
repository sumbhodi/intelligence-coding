# PRE-REGISTRATION — file length vs recall
*Filed 12 Aug 2026, BEFORE any run. Nothing below changes after the first token is spent.
If the analysis deviates from this file, the deviation gets reported as a deviation.*

## the claim under test
IC.md line ~148 asserts small files are read more reliably by models ("context rot: a model
reading 2000 lines loses the top while reading the bottom"). The textbook currently states a
training-distribution mechanism as fact. This experiment measures the EFFECT and stays
agnostic on the mechanism.

**H1:** recall of declarations from a target code region degrades as total file length grows,
holding the target content constant.
**H0:** recall is flat across lengths.

## design (fixed now)
- **Ground truth:** the 37 computed top-level names from the existing 887-line
  `scroll-layout.js` bench (0z-desk/bench-model.sh lineage — reuse its verified truth file,
  including the corrections from harness bugs 1–6, which are documented in
  `oz-local-model-bench` and must be carried, not rediscovered).
- **Conditions (3):** the target region embedded in a file of total length
  **~300 · ~900 · ~2700 lines**. Padding = REAL sibling code from the same repo (never
  lorem, never repeated blocks), spliced above and below in equal halves; the target sits
  mid-file in all conditions so position is not confounded with length.
- **Task prompt (verbatim, all conditions):** the same declaration-listing prompt
  bench-model.sh already uses. No condition-specific wording.
- **Models:** arm A (API): claude-haiku-4-5. Arm B (local MLX, later, caffeinated):
  gemma-4-26b-a4b · qwen2.5-coder-7b.
- **Runs:** n=3 per model per condition, temperature 0. max_tokens generous (≥24k budget
  where the model streams reasoning — harness bug 5 rule).
- **Metrics:** (a) recall = found/37 · (b) invented count, scored against the FULL name
  list of the whole padded file, not just the target (harness bug 1 rule).
- **Analysis:** report raw counts per run, mean per condition, and spread. NO significance
  tests at n=3 — the report is counts, not p-values. Effect claimed only if the recall
  ordering is monotone across conditions for ≥2 of 3 models.

## blinding
- The designer of this file does not run it.
- Runner = fresh agents (or Sum), given ONLY: the harness command and a condition file.
  The hypothesis, this file, and the condition labels are withheld from runners.
- Scoring is mechanical (the existing matcher, production-grade regex — harness bug 3 rule).

## what would falsify the textbook line
Flat recall 300→2700 on both local models. In that case IC.md's claim gets rewritten to
what the data shows, and the rewrite cites this file. Being wrong in public is the brand.

## status
- [ ] harness variant built (condition-file assembler + runner script)
- [ ] arm A run (blind) · - [ ] arm B run (blind, caffeinate -im)
- [ ] scored · - [ ] written up (raw counts + the errata tradition)

---

## AMENDMENT 1 — filed 12 Aug 2026, BEFORE any run (the only window amendments are honest)

**The harness build discovered the ~300-line condition is arithmetically infeasible:** the 37
truth declarations span lines 4–861 of the 887-line target, so no 300-line file can hold a
constant target. Nothing was fabricated; the assembler recorded it INFEASIBLE.

**Amended design, choose at run time, in this order:**
1. **Preferred — compact target slice:** re-cut the target as one contiguous ~250-line slice of
   scroll-layout.js containing however many truth names it contains (N); that slice becomes the
   constant target across ~300 / ~900 / ~2700 total lines, recall = found/N, invented scored
   against the full padded file as before. Requires one assembler parameter change; re-emit
   conditions.json before running.
2. **Fallback — two-point design (~900 / ~2700):** as built. The monotonicity criterion weakens
   to a simple directional difference on ≥2 of 3 models; the writeup must say "two points, not
   a trend."

All other prereg terms unchanged. The deviations list in bench-file-length/README.md is part
of the record. (Also noted: ground truth relocated to
`_archive/2026-08-11-paper-copies/psv-paper-jul27-split/scroll-layout.js`, verified by content.)
