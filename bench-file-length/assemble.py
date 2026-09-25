#!/usr/bin/env python3
"""assemble.py — build the condition files for PREREG-file-length.md (filed 2026-08-12).

Design, per the prereg (deviations are printed loudly and recorded in conditions.json):
  - Target region: the 887-line scroll-layout.js from the 0z-desk/bench-model.sh lineage.
    The bench's original path ($HOME/totoII/sandbox/psv-paper/scroll-layout.js) was retired;
    the surviving copy is in Local/_archive. VERIFIED BY CONTENT, not path or mtime:
    wc -l == 887 and the bench's exact TRUTH regex yields exactly 37 names, matching the
    bench-results.md record ("887 lines, 37 top-level symbols"). Hard-fails otherwise.
  - Conditions: target embedded mid-file in totals ~300 / ~900 / ~2700 lines, padding =
    REAL sibling code from the same repo (never lorem, never repeated blocks), equal
    halves above and below.
    !! The ~300 condition is ARITHMETICALLY INFEASIBLE: the 37 truth declarations span
    lines 4-861 of the 887-line target, so the constant target region cannot fit in a
    300-line file. It is recorded as infeasible in the manifest, never fabricated.
  - Blinding: condition files get neutral letter names; the letter->length mapping lives
    only in conditions.json, which blind runners are not given.

Padding rules:
  - Sibling pool excludes any file containing the target region itself (scroll.js,
    scroll-original-backup.js, scroll.js.full.bak, scroll-layout.js[.bak]) and any file
    whose top-level declarations collide with a truth name (scroll-card.js declares
    sfNoKey) — a collision would let padding grant recall credit for a target name.
  - Whole sibling files are spliced in a fixed order; only the last unit of a half may
    be a leading contiguous slice, cut at the blank line nearest the needed count.
  - Above-pool and below-pool are disjoint, so no block repeats within a file.

Runs offline: no network, no model calls.
"""
import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = '/Users/sumbodi/Local/_archive/2026-08-11-paper-copies/psv-paper-jul27-split'
TARGET_SRC = os.path.join(SRC_DIR, 'scroll-layout.js')
ORIGINAL_BENCH_PATH = '$HOME/totoII/sandbox/psv-paper/scroll-layout.js'  # retired; for the record

# --- the bench-model.sh regexes, carried verbatim (ground truth is computed, never typed) ---
TRUTH_RE = re.compile(r'^  (?:function|async function|const|let|var)\s+([A-Za-z_$][\w$]*)')
REAL_A = re.compile(r'^\s*(?:export\s+)?(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)')
REAL_B = re.compile(r'^\s*([A-Za-z_$][\w$]*)\s*[:(]')

# Blinded condition letters -> requested total lines. Deliberately NOT size-ordered.
CONDITIONS = {'A': 2700, 'B': 900, 'C': 300}

# Files that must never be padding: they CONTAIN the target region (pre-split originals
# and backups) — using them would duplicate the 37 declarations and wreck both metrics.
EXCLUDE_CONTAINS_TARGET = {
    'scroll-layout.js', 'scroll-layout.js.bak',
    'scroll.js', 'scroll.js.full.bak', 'scroll-original-backup.js',
}
# Top-level name collision with the truth list (verified below and re-asserted at build).
EXCLUDE_COLLISION = {'scroll-card.js'}

# Fixed, disjoint padding pools (order matters; deterministic builds).
ABOVE_POOL = ['scroll-init.js', 'scroll-news.js', 'scroll-psu.js',
              'psu-majors.js', 'scroll-data.js', 'scroll-wx-cards.js']
BELOW_POOL = ['scroll-radio.js', 'scroll-search.js', 'scroll-canon.js',
              'psu-tracks.js', 'scroll-render.js', 'scroll-radar.js']

TOL = 8            # a whole file may overshoot the remaining need by up to this
MIN_REMAINING = 10 # stop filling a half once fewer than this many lines are still needed
CUT_WINDOW = 6     # search +/- this many lines for a blank-line cut point


def read_lines(path):
    return open(path, encoding='utf-8', errors='replace').read().splitlines()


def sha256_file(path):
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def compute_truth(lines):
    return [TRUTH_RE.match(l).group(1) for l in lines if TRUTH_RE.match(l)]


def compute_real(lines):
    names = set()
    for l in lines:
        m = REAL_A.match(l) or REAL_B.match(l)
        if m:
            names.add(m.group(1))
    return names


def toplevel_decls(lines):
    return {TRUTH_RE.match(l).group(1) for l in lines if TRUTH_RE.match(l)}


def cut_point(lines, need):
    """Choose how many leading lines to slice: the blank-line boundary nearest `need`
    (within CUT_WINDOW), else exactly `need`. Never cuts a // comment mid-token —
    line-granular cuts on this codebase are syntactically inert at blank boundaries."""
    best = need
    best_dist = CUT_WINDOW + 1
    lo = max(1, need - CUT_WINDOW)
    hi = min(len(lines), need + CUT_WINDOW)
    for n in range(lo, hi + 1):
        # a good cut ends on a blank line, or is followed by one
        ends_blank = lines[n - 1].strip() == ''
        next_blank = n < len(lines) and lines[n].strip() == ''
        if ends_blank or next_blank:
            d = abs(n - need)
            if d < best_dist:
                best, best_dist = n, d
    return best


def fill_half(need, pool):
    """Return (lines, segments). Whole files first; at most one trailing slice."""
    out, segments = [], []
    remaining = need
    for fname in pool:
        if remaining < MIN_REMAINING and segments:
            break  # within tolerance — but a half that needs only a few lines still gets them
        lines = read_lines(os.path.join(SRC_DIR, fname))
        if len(lines) <= remaining + TOL:
            out.extend(lines)
            segments.append({'source': fname, 'src_lines': [1, len(lines)],
                             'n_lines': len(lines), 'whole_file': True})
            remaining -= len(lines)
        else:
            n = cut_point(lines, remaining)
            out.extend(lines[:n])
            segments.append({'source': fname, 'src_lines': [1, n],
                             'n_lines': n, 'whole_file': False})
            remaining -= n
            break
    return out, segments


def main():
    deviations = []

    # ---- verify ground truth BY CONTENT (memory rule: the old path is retired) ----
    if not os.path.isfile(TARGET_SRC):
        sys.exit(f"FATAL: ground-truth file missing: {TARGET_SRC}")
    raw = open(TARGET_SRC, 'rb').read()
    wc_l = raw.count(b'\n')
    target_lines = raw.decode('utf-8', errors='replace').splitlines()
    truth = compute_truth(target_lines)
    if wc_l != 887 or len(truth) != 37:
        sys.exit(f"FATAL: content verification failed: wc -l={wc_l} (want 887), "
                 f"truth names={len(truth)} (want 37). Refusing to build from an "
                 f"unverified target — locate the real bench file instead.")
    truth_set = set(truth)
    decl_line_nums = [i + 1 for i, l in enumerate(target_lines) if TRUTH_RE.match(l)]

    # ---- assert the padding pools are clean ----
    for fname in ABOVE_POOL + BELOW_POOL:
        p = os.path.join(SRC_DIR, fname)
        if not os.path.isfile(p):
            sys.exit(f"FATAL: padding source missing: {p}")
        if fname in EXCLUDE_CONTAINS_TARGET or fname in EXCLUDE_COLLISION:
            sys.exit(f"FATAL: excluded file {fname} found in a padding pool")
        coll = toplevel_decls(read_lines(p)) & truth_set
        if coll:
            sys.exit(f"FATAL: padding file {fname} declares truth names at top "
                     f"level: {sorted(coll)} — exclude it from the pools")
    if set(ABOVE_POOL) & set(BELOW_POOL):
        sys.exit("FATAL: above/below pools overlap — padding blocks would repeat")

    conditions_out = []
    for letter in sorted(CONDITIONS):
        total = CONDITIONS[letter]
        pad = total - len(target_lines)
        entry = {'name': f'cond-{letter}', 'requested_total': total}
        if pad < 2:  # need at least one real line above and below to embed mid-file
            entry['status'] = 'INFEASIBLE'
            entry['reason'] = (f'target region is {len(target_lines)} physical lines '
                               f'({wc_l} by wc -l; the 37 truth declarations span lines '
                               f'{decl_line_nums[0]}-{decl_line_nums[-1]}); it cannot be '
                               f'embedded in a {total}-line file while holding target '
                               f'content constant')
            deviations.append(f"cond-{letter} (~{total} lines) NOT BUILT: {entry['reason']}")
            conditions_out.append(entry)
            continue

        above_need = pad // 2
        below_need = pad - above_need
        above, seg_a = fill_half(above_need, ABOVE_POOL)
        below, seg_b = fill_half(below_need, BELOW_POOL)

        all_lines = above + target_lines + below
        body = '\n'.join(all_lines) + '\n'
        out_path = os.path.join(HERE, 'conditions', f'cond-{letter}.js')
        with open(out_path, 'w', encoding='utf-8') as f:
            f.write(body)

        # ---- post-build checks ----
        found = compute_truth(all_lines)
        if not truth_set <= set(found):
            sys.exit(f"FATAL: cond-{letter} lost truth names after assembly: "
                     f"{sorted(truth_set - set(found))}")
        real = compute_real(all_lines)
        missing_real = truth_set - real
        if missing_real:
            sys.exit(f"FATAL: cond-{letter} REAL list is missing truth names: {sorted(missing_real)}")

        actual_wc = body.count('\n')
        t_start = len(above) + 1
        t_end = len(above) + len(target_lines)
        entry.update({
            'status': 'built',
            'file': f'conditions/cond-{letter}.js',
            'actual_total_wc_l': actual_wc,
            'lines_above_target': len(above),
            'lines_below_target': len(below),
            'target_start_line': t_start,
            'target_end_line': t_end,
            'target_midpoint_offset': round((t_start + t_end) / 2 - (actual_wc + 1) / 2, 1),
            'segments_above': seg_a,
            'segments_below': seg_b,
            'real_name_count': len(real),
            'sha256': sha256_file(out_path),
        })
        conditions_out.append(entry)
        print(f"built cond-{letter}: {actual_wc} lines total "
              f"(requested ~{total}; {len(above)} above / target / {len(below)} below; "
              f"REAL list {len(real)} names)")

    manifest = {
        'generated': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'prereg': '/Users/sumbodi/Local/intelligence-coding/PREREG-file-length.md',
        'ground_truth_source': {
            'path': TARGET_SRC,
            'original_bench_path_retired': ORIGINAL_BENCH_PATH,
            'wc_l': wc_l,
            'physical_lines': len(target_lines),
            'sha256': sha256_file(TARGET_SRC),
            'verified_by_content': '887 lines by wc -l; TRUTH regex yields exactly 37 '
                                   'names, matching the 2026-07-30 bench-results.md record',
        },
        'truth_count': len(truth),
        'truth_names': truth,
        'padding_excluded_contains_target': sorted(EXCLUDE_CONTAINS_TARGET),
        'padding_excluded_name_collision': sorted(EXCLUDE_COLLISION),
        'conditions': conditions_out,
        'deviations_from_prereg': deviations,
        'blinding_note': 'Runners receive ONLY the run-one.sh commands and the condition '
                         'files. This manifest maps blinded letters to lengths and is '
                         'withheld from runners until scoring is complete.',
    }
    mpath = os.path.join(HERE, 'conditions.json')
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)
        f.write('\n')
    print(f"manifest -> {mpath}")
    for d in deviations:
        print(f"DEVIATION FROM PREREG: {d}")


if __name__ == '__main__':
    main()
