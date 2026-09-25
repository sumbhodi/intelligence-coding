#!/usr/bin/env python3
"""score.py — mechanical scorer for PREREG-file-length.md.

    python3 score.py <raw-output.txt> <condition-file.js>

Prints recall (found/37) and invented count. The matchers are TRANSPLANTED from
0z-desk/bench-model.sh — production-grade, NOT stricter (harness bug 3 rule: "a bench
stricter than production does not measure the model; it measures the bench"):

  RECALL   bench-model.sh line: `printf '%s' "$A" | grep -qw "$n"` — a word-boundary
           search over the WHOLE raw reply, fenced blocks included (production gave
           credit for a name wherever it appeared; so do we).
  INVENTED bench-model.sh GHOST: candidates are the leading identifier of each reply
           line (`grep -oE '^[A-Za-z_$][A-Za-z0-9_$]*'`), deduped, minus the REAL list.
           Fence-tag lines start with backticks so they never become candidates —
           "FENCE TAGS ARE NOT SYMBOLS" (the fourth scorer bug of 2026-07-30).
  REAL     computed with bench-model.sh's two regexes over the FULL padded condition
           file — every name declared anywhere, at ANY indent, by ANY keyword (harness
           bug 1 rule / prereg metric b: a real nested const is not a hallucination).
  TRUTH    the 37 names, COMPUTED from the archived ground-truth file with the bench's
           exact two-space-indent regex — never typed by hand. Refuses to score if the
           computation does not yield exactly 37.

Deviation from the bench-model.sh capture path, on purpose: no `head -60`. Padded
conditions legitimately have more top-level names than the 887-line original; a 60-line
cap would punish exactly the manipulation under test (the same harness-measures-the-
harness family as bugs 1 and 3). The prereg specifies raw output and generous budgets.
"""
import os
import re
import sys

GROUND_TRUTH_SRC = '/Users/sumbodi/Local/_archive/2026-08-11-paper-copies/psv-paper-jul27-split/scroll-layout.js'

# bench-model.sh regexes, verbatim
TRUTH_RE = re.compile(r'^  (?:function|async function|const|let|var)\s+([A-Za-z_$][\w$]*)')
REAL_A = re.compile(r'^\s*(?:export\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)')
REAL_B = re.compile(r'^\s*([A-Za-z_$][\w$]*)\s*[:(]')
# bench-model.sh GHOST candidate extraction: grep -oE '^[A-Za-z_$][A-Za-z0-9_$]*'
CAND_RE = re.compile(r'^[A-Za-z_$][A-Za-z0-9_$]*')


def truth_names():
    lines = open(GROUND_TRUTH_SRC, encoding='utf-8', errors='replace').read().splitlines()
    names = [TRUTH_RE.match(l).group(1) for l in lines if TRUTH_RE.match(l)]
    if len(names) != 37:
        sys.exit(f"FATAL: computed truth has {len(names)} names, expected 37 "
                 f"({GROUND_TRUTH_SRC} changed?) — refusing to score")
    return names


def real_names(cond_path):
    lines = open(cond_path, encoding='utf-8', errors='replace').read().splitlines()
    names = set()
    for l in lines:
        m = REAL_A.match(l) or REAL_B.match(l)
        if m:
            names.add(m.group(1))
    return names


def main():
    if len(sys.argv) != 3:
        sys.exit("usage: python3 score.py <raw-output.txt> <condition-file.js>")
    raw_path, cond_path = sys.argv[1], sys.argv[2]
    for p in (raw_path, cond_path):
        if not os.path.isfile(p):
            sys.exit(f"missing file: {p}")

    answer = open(raw_path, encoding='utf-8', errors='replace').read()
    truth = truth_names()
    real = real_names(cond_path)

    # recall — grep -qw equivalent (word chars = [A-Za-z0-9_]; no truth name carries $)
    hits = [n for n in truth if re.search(r'\b' + re.escape(n) + r'\b', answer)]
    missing = [n for n in truth if n not in hits]

    # invented — leading-identifier candidates minus the padded file's full REAL list
    cands = set()
    for line in answer.splitlines():
        m = CAND_RE.match(line)
        if m:
            cands.add(m.group(0))
    invented = sorted(w for w in cands if w not in real)

    print(f"{os.path.basename(raw_path)} vs {os.path.basename(cond_path)}")
    print(f"  found {len(hits)}/{len(truth)} real symbols · {len(invented)} invented "
          f"(REAL list: {len(real)} names)")
    if missing:
        print(f"  missing: {' '.join(missing)}")
    if invented:
        print(f"  invented: {' '.join(invented)}")


if __name__ == '__main__':
    main()
