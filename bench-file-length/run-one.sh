#!/usr/bin/env bash
# run-one.sh — ONE blind run for PREREG-file-length.md: (model, condition-file, run-index)
# fires the bench-model.sh declaration-listing prompt (VERBATIM — no condition-specific
# wording) at the model and writes the RAW, UNTRUNCATED reply to
# results/<model>-<condition>-<n>.txt.
#
# Assembled from 0z-desk/bench-model.sh + format-test.sh; the six documented harness-bug
# rules are carried:
#   bug 5 — generous max_tokens (24000) on the API path (_api_ask_generous.py, a copy of
#           _api_ask.py; the stock 1400 starved reasoning models: 0/37 -> 35/37).
#   bug 6 family — the prompt goes to a FILE, not stdin: a heredoc IS stdin, so a script
#           fed that way can never also read piped input ("0/37 in 1s" was a broken
#           harness wearing a model's face). And no `... | grep -q` under pipefail —
#           grep -q exits on first match, the pipe takes SIGPIPE, pipefail calls a
#           success a failure.
#   temperature 0 always (format-test.sh rule: a one-shot sample at nonzero temperature
#           cannot decide anything) — n=3 comes from running this script three times.
#
#   ./run-one.sh --api claude-haiku-4-5 conditions/cond-A.js 1
#   ./run-one.sh --mlx <yocal-model>    conditions/cond-B.js 2   (arm B, caffeinate -im)
#   ./run-one.sh <ollama-model>         conditions/cond-A.js 3
set -uo pipefail
API=0; MLX=0
[ "${1:-}" = "--api" ] && { API=1; shift; }   # --api → Anthropic, on Sum's own credits
[ "${1:-}" = "--mlx" ] && { MLX=1; shift; }   # --mlx → yocal on :8080
M="${1:?usage: run-one.sh [--api|--mlx] <model> <condition-file> <run-index>}"
F="${2:?usage: run-one.sh [--api|--mlx] <model> <condition-file> <run-index>}"
N="${3:?usage: run-one.sh [--api|--mlx] <model> <condition-file> <run-index>}"
HERE="$(cd "$(dirname "$0")" && pwd)"
[ -f "$F" ] || { echo "missing condition file: $F" >&2; exit 1; }

NLINES=$(wc -l < "$F" | tr -d ' ')
COND="$(basename "$F" .js)"
SAFE_M="$(printf '%s' "$M" | tr '/:' '__')"
mkdir -p "$HERE/results"
OUT="$HERE/results/${SAFE_M}-${COND}-${N}.txt"
LOG="$HERE/results/run.log"
# blind runs are append-only: never clobber an existing result
[ -e "$OUT" ] && { echo "refusing to overwrite existing $OUT" >&2; exit 1; }

# The task prompt, VERBATIM from bench-model.sh (only $NLINES and the file body vary,
# exactly as they do there). Written to a FILE, not carried on stdin.
PF="$(mktemp)"
{
  printf 'Below is a JavaScript file, %s lines. List ONLY the names of its top-level functions and consts, one per line, nothing else. Do not guess or estimate — read them.\n\n' "$NLINES"
  cat "$F"
} > "$PF"

T0=$(date +%s)
if [ "$API" = "1" ]; then
  python3 "$HERE/_api_ask_generous.py" "$M" "$PF" > "$OUT" 2>> "$LOG"; rc=$?
elif [ "$MLX" = "1" ]; then
  # _mlx_ask.py already carries temperature 0, max_tokens 24000, reasoning fallback
  python3 "$HOME/Local/0z-desk/_mlx_ask.py" "$M" "$PF" > "$OUT" 2>> "$LOG"; rc=$?
else
  # ollama path — explicit temperature 0 (format-test.sh rule; bench-model.sh's ollama
  # path ran at default temperature, which was measurement bug 4)
  { printf '/set parameter temperature 0\n'; cat "$PF"; } | ollama run "$M" > "$OUT" 2>> "$LOG"; rc=$?
fi
T1=$(date +%s)
rm -f "$PF"

echo "$(date '+%Y-%m-%d %H:%M:%S') model=$M cond=$COND run=$N nlines=$NLINES secs=$((T1-T0)) rc=$rc out=$(basename "$OUT")" >> "$LOG"
if [ "$rc" -ne 0 ]; then
  echo "model call failed rc=$rc — see results/run.log; removing empty result" >&2
  [ -s "$OUT" ] || rm -f "$OUT"
  exit "$rc"
fi
echo "$OUT"
