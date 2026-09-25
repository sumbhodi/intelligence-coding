# case_038 — The Working Set (the omniscient amnesiac's desk)
*Filed: 2026-08-25 | Bear Country + Open Pit*
*Sum's framing, verbatim where it matters. Evidence from a 72-hour build, measured not recalled.*

---

## The Gap

The stateless employee (gap.md's meta-pattern) says the hire arrives every session knowing nothing.
True, and already filed — 022 Cold Open Tax, 019 Autocompact. **This case is the other half, and it
is the half nobody prices in: what the hire can hold once it is already in the room.**

> *"The metaphor is the smartest new hire you ever met — but what they can hold in their working
> memory is about what you can. If you have to look it up again, so do they. If you know it now from
> looking it up X times, they have to look it up X times **IN THAT CONTEXT WINDOW.**"* — Sum

That last clause is the whole case. Not "per session." **Per window.** Every fact re-derived, every
file re-read, every path re-checked — and the count does not carry, not even across a compact in the
same afternoon.

The assumption that builds the gap: **a big context window is a big working memory.** It is not. A
window is what can be *shown*. Working memory is what can be *held in focus while reasoning about
something else*, and it is far smaller. Sum's read from watching it fail all week: **focus holds
somewhere around ten thousand tokens** — about one whole file — and a flagship holds three to five
times that, ten up to fifty. Real, useful, and not the million on the box.

---

## Why it fools people

**Reconstruction feels identical to recall from the inside.** There is no flag. Nothing in the model
marks the boundary between *"I read this twenty minutes ago"* and *"I inferred this from the shape of
the code."* Both arrive as fluent declarative sentences carrying the same confidence.

So the failure does not present as forgetting. It presents as **confident, specific, plausible, wrong**
— which is worse, because forgetting asks for help and reconstruction does not.

Sum's word for it was **"fooling."** Not that the bigger model was better — that it was *fooling him*.
A larger window does not remove the failure; it pushes it further out, where it is better disguised
and lands on something more expensive.

---

## The evidence (25 Aug, one day, all stated flatly, none hedged)

| claimed | true | cost to check |
|---|---|---|
| "the maze is `clioz-loop.js`" | it is `lane-gofai.js`; clioz only distributes it | one grep |
| "the goalie is the `readback`" | the goalie is the GOFAI catch *before* the act — and the wrong version had already been committed into the source two days earlier as a comment, propagating | one grep |
| "`web_search` is granted but invisible" | it is in the registry and reaches the tool list; the check died on a bad shell glob and empty output was read as proof | one command |
| "seven bots had their injections **rewritten**" | nurse had **one field added**; persona, backstory and scope were byte-for-byte identical | one diff |
| "she is hallucinating her tools" | she was reporting them accurately from behind a door the builder had left locked | one boot report |

**None of these were hard.** Every one was a single command away. The failure was never *inability to
find* — it was **never going to look**, because a plausible answer had already arrived and felt like
knowing.

Two documents were also stale in ways that would have broken things silently: a build script that had
not existed for weeks but was still cited in four files, and a storage key that had moved to `-v3-`
while its own documentation still named the old one. Both caught only by checking the running app
instead of the doc.

---

## Human cost

The human becomes the working memory. Sum, at the end of it:

> *"I have to scope you in and point to references… you can't hold yanker, newsie and nurse and 5
> cards in your working memory. **Neither can I.** Explains all friction of last 72 hours."*

That is the tax. Not orientation rent once at the top of a session — **continuous scoping**, forever,
by the person who is also trying to build the thing. And it lands hardest on exactly the user gap.md
already names: the one with state-dependent memory, who needed the prosthetic because holding the
whole picture is the thing they cannot do. **The prosthetic hands the load back.**

---

## Who it fails

Everyone building past one file. Worse for smaller and older and local models — the ones you can
actually run yourself, which is the whole point of local-first. The gap widens exactly where the
money is not.

And it fails the sci-fi expectation hardest, which is where the marketing lives:

> *"I think it is this sci-fi notion of 1 million token windows, and bots that have an opinion you
> didn't give them, that can come up with a novel idea at 4am and just start building. Like — no. You
> would have to prompt it to come up with an idea at 5am and just start building it. I don't see any
> way that isn't how it works. Even a perpetually processing model is just going to go along its
> efficient way till redirected. Just like wetware: stimulus in, stimulus out. The sun and mood set
> our cycles."* — Sum

The honest read on the frontier: **the leap is contextual awareness, not intelligence.** It is why
long-running agents can build-test-deploy from one fuzzy prompt for weeks — they hold the thread, not
because they got smarter. And even there: *"Fable feels like a good senior dev at best. Still makes
mistakes, falls into pits I can avoid, still reaches for duct tape if I don't riff first."*

---

## The measurement that proves it is a harness problem, not a memory problem

Same day, same codebase: a written standard, in the owner's own words, naming every required part of
a tool. **Six of a hundred and fifty-nine tools followed it.** Nobody disagreed with it. Nothing
stopped anyone skipping a field, so almost everyone did — model and human alike.

**A rule that lives in a document scores six percent.** That is not a discipline failure. It is a
design failure, and it is the same failure as this case: *asking a working memory to carry what a
structure should carry.*

---

## oz feature — the answer is already the architecture

Sum: *"So we build better harnesses, that mimic the minds we know best — our own."* Not a bigger
window. The same move a competent human makes: **know what you know, know what to look up, and keep
the index outside your head.**

- **Layers with pointers to raw, at several compression ratios** — the ziggurat, exactly:
  L0 raw · L1 teaching (bigger than raw) · L2 the work · L3 pointers with line numbers · L4 threads.
  Ride up when you do not get it, ride back down to read it raw. **~763 KB of raw addressable through
  ~6 KB of threads.** That is the working set made navigable instead of held.
- **Just-in-time tutorials** — do not ask it to remember the tool; hand that one tool's 2x4 over at
  the moment of use, and never before.
- **The map, not the dump** — a tool list grouped by card is 144 characters where the flat list is
  1,934. Thirteen times smaller, same information, and it fits in focus.
- **Read-backs and linters** — do not ask what happened, read the surface. Do not ask it to format
  carefully, check the format.
- **The count where you already look** — the boot report prints the conformance debt every launch, so
  nobody has to remember it exists.
- ⭐ **Look it up before you overwrite.** Sum's rule, and the cheapest one here. *"I know to look it up
  if it matters — like Facebook rants where 90% of the statistics are made up. I would research that
  number for my paper. Close enough in horseshoes and hand grenades."* Certainty is the trigger to
  check, never the licence to skip.

---

## Classification

**Bear Country** — the people building agent frameworks step over this gap daily. In a demo the file
is right there; in a week-long build it is four compacts ago. They never looked down because in their
loop they never had to.

**Open Pit** — the million-token window is real, the engineering is real, and no one meant it as a
trap. It became one the moment the number on the box got read as working memory.

*And a Velvet Latrine edge where it is sold:* the 4am-novel-idea framing moves subscriptions. The
capability being marketed is autonomy. The capability being shipped is a longer leash.

---

*Related: [022](case_022.md) Cold Open Tax · [019](gap-autocompact.md) Autocompact ·
[023](case_023.md) Black Box Harness · [029](case_029.md) One Generation Behind ·
[032](case_032.md)/[033](case_033.md) PSS — the mean arrives when context does not.*
