# bench-file-length — harness for PREREG-file-length.md

Pre-registered experiment; the design is frozen in
`/Users/sumbodi/Local/intelligence-coding/PREREG-file-length.md`. Scoring is mechanical
(`bench-model.sh` lineage matchers, carried verbatim). **The runs are blinded.**

## How a BLIND runner executes it

The operator pastes ONLY the command block below to the runner (a fresh agent, or Sum).
Runners do not get the prereg, this README's other sections, or `conditions.json` — the
condition names are neutral letters on purpose. Do not open `conditions.json`.

```sh
cd /Users/sumbodi/Local/intelligence-coding/bench-file-length
# arm A (API):
./run-one.sh --api claude-haiku-4-5 conditions/cond-A.js 1
./run-one.sh --api claude-haiku-4-5 conditions/cond-A.js 2
./run-one.sh --api claude-haiku-4-5 conditions/cond-A.js 3
./run-one.sh --api claude-haiku-4-5 conditions/cond-B.js 1
./run-one.sh --api claude-haiku-4-5 conditions/cond-B.js 2
./run-one.sh --api claude-haiku-4-5 conditions/cond-B.js 3
# arm B (local MLX via yocal, later, keep the lid open):
#   caffeinate -im ./run-one.sh --mlx <model> conditions/cond-A.js 1   ... etc, n=3 per
#   model per condition, models: gemma-4-26b-a4b · qwen2.5-coder-7b (yocal's ids for them)
```

Each command makes exactly one model call (temperature 0, generous max_tokens) and
writes the raw reply to `results/<model>-<cond>-<n>.txt`. Existing results are never
overwritten — a re-run needs a new index. Timing/usage go to `results/run.log`.

## Scoring (operator, after all runs)

```sh
python3 score.py results/<model>-cond-A-<n>.txt conditions/cond-A.js
python3 score.py results/<model>-cond-B-<n>.txt conditions/cond-B.js
```

Recall = found/37 against the computed truth list; invented = names not in the FULL
name list of the whole padded condition file (prereg metric b). Report raw counts per
run, mean per condition, spread. No significance tests at n=3.

## Status (checklist from the prereg)

- [x] harness variant built (condition-file assembler + runner script)
- [ ] arm A run (blind) · - [ ] arm B run (blind, caffeinate -im)
- [ ] scored · - [ ] written up (raw counts + the errata tradition)

## Deviations from the prereg (reported as deviations)

1. **The ~300-line condition is not built.** The 37 truth declarations span lines 4–861
   of the 887-line target region; holding the target constant, it cannot fit in a
   300-line file. `assemble.py` records it as INFEASIBLE in `conditions.json` and
   refuses to fabricate a condensed target. The experiment proceeds with two lengths
   (~900, ~2700); the prereg's monotone-ordering-across-3-conditions analysis rule
   degrades to a 2-point comparison unless the designer amends the prereg. (A third
   longer condition ~8100 was considered and is also infeasible: only 2,759 unique
   eligible sibling lines exist, and the prereg forbids repeated blocks and lorem.)
2. **Ground-truth path relocated.** bench-model.sh's `$HOME/totoII/sandbox/psv-paper/`
   is retired; the surviving copy is
   `Local/_archive/2026-08-11-paper-copies/psv-paper-jul27-split/scroll-layout.js`,
   verified by CONTENT (887 lines by wc -l, exactly 37 truth names — matches the
   2026-07-30 bench-results.md record), not by path or mtime.
3. **No `head -60` on the reply.** bench-model.sh capped the captured answer at 60
   lines; padded conditions legitimately have more top-level names, so a cap would
   punish exactly the manipulation under test. Raw, untruncated output is scored
   (the prereg specifies raw output and generous budgets).
4. **API max_tokens 24000, not `_api_ask.py`'s 1400** — the prereg's harness-bug-5
   rule (≥24k where a model streams reasoning), applied to the API arm too.
   `_api_ask_generous.py` is otherwise a copy of `0z-desk/_api_ask.py`.
5. **Ollama path pins temperature 0** (format-test.sh rule); bench-model.sh's ollama
   path ran at default temperature, which was measurement bug 4.
