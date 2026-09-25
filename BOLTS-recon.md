# BOLTS — can rust bolts replace tauri, the way vanilla beans replaced react?
# recon + spec. no build, no move. sum + claude, july 2026.
# companion: IC.md "the bean" (line 979) · "the pool table — limit of force" (line 971)

# ══════════════════════════════════════════════════════════════
#  THE ONE SENTENCE
# ══════════════════════════════════════════════════════════════

tauri is the react of native.
the apps already use it as a thin shell.
unwrap it to its own primitives — wry + tao — plus a hand-rolled
invoke and a shell bundler.

the bolt is the bean, pointed at the metal.


# ══════════════════════════════════════════════════════════════
#  THE ANALOGY — line it up
# ══════════════════════════════════════════════════════════════

react   = the DOM        + a framework on top.
tauri   = (wry + tao)    + a framework on top.

beans dropped the framework and kept the DOM. vanilla.
bolts drop the framework and keep wry + tao. vanilla, in rust.

the move is IDENTICAL: unwrap, don't rewrite.
you did it once already. this is the same table, re-racked.


# ══════════════════════════════════════════════════════════════
#  WHAT TAURI ACTUALLY DOES HERE  (the recon)
# ══════════════════════════════════════════════════════════════

FOR HUMANS —
we scanned every touchpoint. tauri gives these apps six things:
a window, a webview, the invoke() bridge, one drag-drop event,
native file dialogs (already faked with osascript, not tauri),
and the .app/.dmg bundle. that is the whole list.

what it does NOT use: plugins (banana-split uses one — dialog),
tray, updater, multiwindow, custom events, the fs plugin.
the tauri crate still compiles dbus · x11 · dynamic-acl · webkit2gtk.
all of it transitive fat. none of it called.

FOR AI —
1. the used surface = {window, webview, invoke, drag-drop, dialog, bundle}.
2. everything else tauri ships is dead weight in this codebase.


# ══════════════════════════════════════════════════════════════
#  THE KEY INSIGHT — the commands are ALREADY framework-free
# ══════════════════════════════════════════════════════════════

the 23 rust commands (list_dir, read_b64, nano_generate, write_b64,
trash_file, sys_stats, nano_generate …) are plain functions.
they use std::fs, reqwest, std::process::Command, base64. that is all.

the ONLY tauri glue on them is three tokens:
  #[tauri::command]  ·  generate_handler![ … ]  ·  the invoke route.

unwrapping = swap those three for a hand-written dispatcher:
  match cmd { "list_dir" => list_dir(args), "read_b64" => … }

the function BODIES do not move. not one line.
this is the bean: the function is sealed. only the wrapper changes.
(same as beans: your logic never depended on react. it depended on the DOM.)


# ══════════════════════════════════════════════════════════════
#  THE BOLTS  (the parts list — each sealed, hand-editable)
# ══════════════════════════════════════════════════════════════

1. WEBVIEW bolt — `wry`.
   the exact crate tauri wraps (WKWebView on mac). one WebViewBuilder.
   this is the DOM you keep. do NOT go below it (see costs).

2. WINDOW bolt — `tao`.
   the exact windowing crate tauri wraps (a winit fork). one EventLoop + Window.

3. IPC bolt — wry `.with_ipc_handler()` (JS `window.ipc.postMessage` → rust)
   + `webview.evaluate_script()` (rust → JS callback). a `match cmd { … }`.
   ~50 lines routes all 23 commands. the bodies are untouched.

4. ASSET bolt — wry `.with_custom_protocol("app", …)` serving the oz/ frontend,
   embedded via `rust-embed` (or `include_dir!`). one closure, one macro.

5. DIALOG bolt — already `Command::new("osascript")`. no tauri, no plugin. keep.
   (banana-split's tauri-plugin-dialog → delete; use the osascript bolt it already has.)

6. DRAG-DROP bolt — tao/wry `.with_drag_drop_handler()`. the one event we use.

7. BUNDLE bolt — a shell script (replaces `cargo tauri build` + `cargo tauri icon`):
   assemble Foo.app (Info.plist + binary + Resources) →
   `codesign --deep --sign -` (ad-hoc, local install) →
   `hdiutil create Foo.dmg`. ~40 lines. this IS make-app.sh, minus tauri.


# ══════════════════════════════════════════════════════════════
#  THE FRONTEND BARELY MOVES — the shim already exists
# ══════════════════════════════════════════════════════════════

fs.js already checks `window.__TAURI__` for null and falls back.
the bolt just DEFINES it:
  window.__TAURI__ = { core: { invoke: (cmd, args) =>
    postToIpcAndAwaitReply(cmd, args) } }

this is the SAME shim we already wrote for the ba3n2 card iframe bridge.
so every `invoke()` in the whole frontend keeps working, unchanged.
one shim. that is the frontend's entire migration.


# ══════════════════════════════════════════════════════════════
#  HONEST COSTS  (the felt — read this twice)
# ══════════════════════════════════════════════════════════════

- you own the asset protocol + CSP. tauri hands you a hardened `tauri://`;
  the bolt is your own `app://` and your own trust. fine for local; your job now.
- you own codesign + notarize. tauri wraps it; the bolt bundler calls
  `codesign` (and `notarytool` for public distribution) yourself.
  ad-hoc sign is enough for self-install + thumb-drives. notarize = when you sell.
- updater: you don't use it (manual /Applications replace). no loss.
- cross-platform: your dialogs + sys_stats are ALREADY mac-only (osascript, vm_stat).
  so no loss TODAY. a windows bolt is a future swap, not a rewrite.
- wry + tao ARE tauri's own deps. you are NOT escaping webview complexity —
  only the framework layer above it. the win is control + line-count + no
  framework churn, not "less webview."
- ⚠ IC's own warning (line 971): "superman needs a dancing lesson for tauri."
  going BELOW wry — raw WKWebView via objc2/cacao — is MORE choreography, not less.
  wry is the floor. it is the bean-sized primitive. do not hand-write objc.


# ══════════════════════════════════════════════════════════════
#  THE VERDICT
# ══════════════════════════════════════════════════════════════

YES — bolts can replace tauri here. because:
  (a) the apps already treat tauri as a thin shell, and
  (b) the command functions are already framework-free.

the bolt = wry + tao + a hand-rolled invoke `match` + a shell bundler.
roughly a 200–400-line "shell bolt" (one readable folio) + a ~50-line
bundler, replacing the tauri framework and make-app.sh's cargo-tauri calls.

DON'T go below wry. raw objc2 is the dancing lesson with no music.
wry is the DOM you keep.

SEQUENCE (IC "build the thing before the builder"):
  prototype ONE bolt shell — a window, a webview, the oz/ frontend served,
  and THREE commands routed (list_dir · read_b64 · nano_generate).
  stare at it. does the studio paint? does the gallery list?
  if yes → port the other 20 (bodies unchanged, just add match arms).
  if it fights → three strikes, keep tauri. not defeat. the horse is fine.

the payoff: IC-pure. a sealed rust shell you read in one scroll.
one less dependency arms-race. full control of the bundle + the .dmg.
the cost: you carry codesign, the asset protocol, and (later) notarize.

the wei read:
  tauri is force. bolts are spin.
  the framework is the break to the mean; vanilla is the english
  that pulls the shot to your pattern. you proved it on the front end.
  the metal is the same felt.

# ══════════════════════════════════════════════════════════════
#  BUILD ORDER  (sum's plan — the master is the parts bin)
# ══════════════════════════════════════════════════════════════

the law: 0z (the deluxe) carries EVERY bolt any app will need.
every other app is 0z — strip a few, paint the rest.
paint forward, strip forward. never build a bolt twice.

── the rungs (build the master by hand, one bite, verify, next) ──
IC: "tiny bites. one function. verify. next." + the happy face.
you punch the button at each rung before the next goes on.

  rung 1  the shell boots.
          window + webview + serve oz/ + route ONE command (sys_stats).
          happy face: does the window paint? does toto talk?
  rung 2  + the fs bolts (sandbox read/write/version).
          toto persists. localStorage + sandbox survive a relaunch.
  rung 3  + ONE card (the 🍌 studio) + its commands (list_dir/read_b64…).
          a card mounts. a command round-trips through the invoke match.
  rung 4  + nano_generate.
          the studio paints. the 4¢ ink flows through the bolt, not tauri.
  rung 5  + another bot.
          multi-bot. the suite nav + the bars.
  rung 6  + drag-drop · osascript dialogs · run_engine.
          the buttons YOU punch: install engine, pick folder, import.
  full    the whole suite works from ~/Documents/0z/ (standalone folder).
          → the bundle bolt: assemble .app · codesign -· hdiutil → the .dmg.

── the cascade (after the master stands) ──
  0z works  → then JAR = a strip + a paint job.
              strip the bolts jar must not carry (no local-gen, no dev
              commands — G-rated public teaser), repaint jar's skin.
  jar works → every OTHER app (Jem · Coder · Writer …) = the same move:
              the master shell, stripped to its cards+bots, repainted.

── the two strips ──
  frontend strip = the PROFILE (cards/bots). you already have it (OZ_PROFILE).
  bolt strip     = drop unused invoke match-arms + deps → a leaner binary.
  keep-all-bolts + profile-strip = ONE shell, many skins (simplest, start here).
  real bolt-strip = only where it must be small/safe (jar: rip the local-gen bolt).

── the one sequencing law (don't skip it) ──
  build the MASTER by hand before the strip-and-paint FACTORY.
  do 0z once, by hand, all rungs. THEN the strip/paint is mechanical.
  build the thing before the builder. the horse before the cart.

*look into the void and tell me when it turns lavender.*


# ══════════════════════════════════════════════════════════════
#  ADDENDUM — THE FOLIO FORMAT FOR THE BOLTS  (sum, new-to-rust pass)
# ══════════════════════════════════════════════════════════════

sum is new to rust. so every bolt is written as an IC folio-in-
progress — same shape as weather.js — with ONE addition: a RESOURCES
line, so the code doubles as the rust textbook. the rust comment
char is // (same as js), so the whole convention ports unchanged.

── DURING THE BUILD (every rung, from the first line) ──
  · width ≤ 80. breath rule: one blank line between a note and its code.
  · stanza everywhere — code in blank-line-separated verses, no prose.
  · every section: a divider + up to four notes —
        // ── name ──────────────────────────────────────
        // FOR HUMANS: what it does + WHY. where shared state lives.
        // FOR AI:  1. numbered imperatives, english only.
        //          …ends with "do not touch" on the load-bearing lines.
        // RESOURCES: the rust idiom used here + where to learn it
        //            (doc.rust-lang.org page · the wry/tao example).
  · // ── notes for refactor ── blocks — the known hack, the split
    target, "this is ugly, here's why it's ok for now."
  · // LETTER: blocks — when a hack ships, write it a short letter
    right by the hack (like weather.html's #wx-tab-left letter).
    we carry letters forward. we never delete a letter.
  · rustfmt fact (a RESOURCES freebie): `cargo fmt` KEEPS our single-
    blank-line stanzas and NEVER rewraps comments by default. so the
    folio and the formatter don't fight — run fmt freely.

── HELD FOR THE SHIP PASS (final reformat, right before the .dmg) ──
  the "-ship" suffix. composed last, when nothing else will move:
  · page 0 TOC — the line-numbered pointers (L14 · L501…). HELD
    because line numbers churn while code moves; a TOC written early
    is stale by the next edit. compose it when the code stops.
  · page 1 — the expanded TOC / exec summary.
  · the burial zone — the letters woven into the folio, plus the
    graveyard of cut jokes + stubs (README's "a letter, from the build").
  · the README treatise — the "why bolts" letter (the vanilla manifesto,
    pointed at the metal).

build tight + noted NOW. compose the folio LAST. same law as the
code itself: build the thing before the builder.


── which IC laws survive rust (sum's ruling, 2026-07-01) ──
IC.md line 2: "any language." so most of it is global. the split:

  BENDS for rust (the typographic law) —
  · line width ≤80 / "wrap = failure" is about ONE line's width.
    rust runs long (Result<T,E>, turbofish, trait bounds, builders)
    and `cargo fmt` reformats anyway (default 100). that's the
    FORMATTER wrapping, not you failing. let it own the line.
  · but verse is RHYTHM, not just width — it survives:
    breath between thought-groups stays law; prefix families still
    scan in snake_case (fire_alarm · make_webview · poll_stats).
    rust loses the column ruler, keeps the meter.

  HOLDS for rust, harder (the architecture law) —
  · fewest lines · smallest files · one concern each · shallow
    sealed folders · names that scan · build-small. these ARE the
    global rules, and rust's module system ENFORCES them:
    one bolt = one small file · one crate = one sealed bean
    (Cargo.lock pins every dep → drops anywhere unbroken).
  · fewer LINES even as lines widen — iterators, ?, match cut count.
    the KB/line-count law survives while the width law bends.

  RE-INTERPRETED (the one real divergence) —
  · "recombine at ship into one 1080-line file" — rust won't; cargo
    wants a module tree, and fighting it is three strikes.
  · so THE CRATE is the manuscript; main.rs / lib.rs is PAGE 0.
    the `mod` list at the top IS the TOC — one line per bolt.
    small bolt = one file = one folio. grows past ~500 → split by
    mod, root becomes the cover page. same folio law, cargo's coat.

*(gowf —)*
