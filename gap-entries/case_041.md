# case_041 — How to Addict to an App (and point it the other way)
*Filed: 2026-12-10 | the night the beach got its tags, and the IC rule "Gamify Everything" got its why*
*Evidence: the Trivia Game (CS 1410, Jaims & Wally B.) — its ad script and code; IC `design-rules.md`, "The why, and the exit"; the public court
record, linked below. Gap entries are rough on purpose; this one is a riff, written down so it can be corrected.*

---

## The Gap

**The tools that make an app hard to put down are public knowledge, and the only real argument is what they are pointed at.**

Red dots. Push notifications. Likes. Infinite scroll. Autoplay. Streaks. A high score. None of it is secret; it is taught, published, and
now argued in court. The gap is not knowing how. The gap is that one industry optimised the loop for minutes watched, and almost nobody
optimised the same loop for the person watching.

## What they got sued for (the record, December 2026)

- **October 2023:** a bipartisan group of state attorneys general (33 in the federal complaint, 42 in all) sued Meta, alleging Facebook and
  Instagram features were designed to addict kids and teens, likes and photo filters among them, under state consumer-protection law and
  COPPA. ([CNBC](https://www.cnbc.com/2023/10/24/bipartisan-group-of-ags-sue-meta-for-addictive-features.html),
  [NBC](https://www.nbcnews.com/tech/tech-news/meta-sued-33-state-ags-addictive-features-targeting-kids-rcna121927))
- **March 2026:** a Los Angeles jury found Instagram and YouTube defectively designed to be addictive, a "substantial factor" in the
  plaintiff's harm. The features named: **infinite scroll, algorithmic recommendations, autoplay, constant notifications, beauty
  filters.** About $6 million, split roughly 70/30 Meta/Google. TikTok and, later, Snap settled rather than go to trial.
  ([Al Jazeera](https://www.aljazeera.com/economy/2026/3/25/us-jury-finds-meta-alphabet-liable-in-landmark-social-media-addiction-case),
  [Al Jazeera, TikTok](https://www.aljazeera.com/news/2026/1/27/meta-tiktok-and-youtube-face-landmark-trial-over-youth-addiction-claims))
- **August 2026:** the Ninth Circuit let 3,000+ federal addiction suits against Meta, Google, TikTok and Snap go forward.
  ([US News / Reuters](https://www.usnews.com/news/top-news/articles/2026-08-10/us-appeals-court-allows-thousands-of-lawsuits-against-social-media-companies-over-user-addiction-claims-to-proceed))
- **August 2026:** the states' trial against Meta opened; the states asked for infinite scroll, autoplay and ephemeral content to be
  removed. Meta then settled with the attorneys general, reported at up to $17–18 billion; the exact terms and approval are not
  confirmed here. ([CNBC](https://www.cnbc.com/2026/08/17/meta-attorneys-general-california-federal-trial-astronomical-consequences.html),
  [D.C. AG](https://oag.dc.gov/release/attorney-general-schwalb-announces-meta-will-pay),
  [Variety](https://variety.com/2026/digital/news/meta-18-billion-settlement-state-ags-lawsuit-social-media-addiction-1236843725/))

⚠ Much of the coverage is secondary and disagrees on numbers (case counts, the settlement total, the appeal's exact holding). Check a
docket before quoting a figure.

**What they are still doing:** the mechanics named in court are still the industry's default kit, in most feeds, games and shopping apps:
the badge count on the icon, the push that pulls you back, the like count, the scroll with no bottom, the next video already playing, the
streak you are afraid to break. The suits argue about who is liable, not about whether the loop works.

## Which ones are the dopamine

The honest version, from the public science: dopamine is not "pleasure"; it tracks **reward prediction error**, the gap between what you
expected and what you got. The loop is strongest when the reward is **variable** (operant conditioning's variable-ratio schedule: the slot
machine). Sorted by that:

| mechanic | what it does to you | the hook |
|---|---|---|
| the red dot, the push | an **orienting response**: something new, look now | a cue that a reward might be waiting |
| likes, comments, the count | **social reward**, on a variable schedule | will this one land? check again |
| infinite scroll, autoplay | removes the **stopping cue**; the next one is already here | the variable reward, with no end |
| streaks | **loss aversion**: the fear of breaking it outlasts the fun of keeping it | a stick dressed as a carrot |
| beauty filters | **self-comparison** against a face that isn't yours | the harm the jury named for teens |
| points, badges, leaderboards, high scores | **extrinsic reward**, status | motivating; can crowd out the inside reason (the overjustification effect) |

## What he already built in (the Trivia Game)

He knew all of this and put it in the game on purpose, then put it in the ad as the joke, which is the honest move. From the ad script
(his lines, the robot):

> *"Every question snaps your attention right here, right now. That's your orienting response!"*
> *"Get one wrong, your brain flags it. Get one right, a little hit of dopamine!"*
> *"And for ninety seconds, the part of your brain that worries takes a break. You're not thinking about rent. You're thinking about the Pacific Ocean."*
> *"It doesn't change reality. It changes where your attention is. Which, if you think about it… is the same thing."* — OWL: *"…Technically correct."*

And the riff's list, as built: the **orienting response** (a new question), **working memory** (one question, four answers), **recall**,
a decision under uncertainty, **Fitts's law** (big buttons on purpose), the **error signal** (the grey ✗), **reward prediction error** (the
green ✓), and the **task-positive network** quieting the worry loop for ninety seconds.

In the code: right answers score **4 · 2 · 1 · 0 by tries** (a reward that shrinks, so it means something); a wrong button **locks**, a
right one doesn't; green means right only; **avatars** to play as; a **high-score board** (top ten) and a **badge row**; and every score is
kept in the player's own browser, never sent anywhere.

What it left out, on purpose: no push, no streak, no feed, no red dot, no "one more round" autoplay. A round ends. **Ninety seconds, then
the exit.** The funnel the robot wants turns out to be a Klein bottle: you go in and come out where you started, better at one thing.

## Not all of it is the enemy

Some of the same loops are **self-reinforcing in a good direction.** His carrot-and-stick app made him better at his morning routine: a
reward for the thing he already wanted to do, until the routine held on its own. That is the pattern worth stealing:

- **A crutch is a temporary tool.** Use the loop to build the habit, then take the loop away. The reward is scaffolding, not the building.
- **Optimise for the user's health, not profit.** His fiction already drew the line, years before the trials: the *Anai* story and the
  novella *Dinner Time* (Ch. 10, scenes 6–8, the ethics debate he buried between two scenes on purpose). His table, copied:

| Assistive: Anai | Optimization: Omni |
|---|---|
| Memory across sessions | Predicts your needs before you know them |
| Finds things when asked | Nudges you toward its outcomes |
| Matches your style | Maximizes time in the system |
| Reminders and organizing | Decides "for your own good" |
| You keep your agency | Builds dependency through switching costs |

  **The coffee ladder** (*Dinner Time* Ch. 10, scene 7): remember the order (helpful), suggest a reorder (convenient), auto-order
  (efficient), time it for freshness (smart), adjust it to stress readings (creepy), switch to decaf because your heart rate is up
  (controlling). *Each step is reasonable, and the total is a dystopia.* That is the addictive-design lawsuit in six rungs.

  **Satisficing versus maximizing:** a satisficer stops at *enough* (Herbert Simon's word). Omni maximizes; Anai is built to stop. And the
  story's mini enlightenment: when Omni went down for an hour, people picked up books and talked to each other. The exit, again.

  And the line from *Dinner Time* that explains the whole industry: *"A lot of evil in this world has been done to pay the mortgage."*

## The pattern

**The mechanism is neutral; the objective function isn't.** Time-on-app is a target the loop will happily hit forever, because a person
is never "done" being engaged. Skill, health and an internal locus of control are targets with an end: when you can do the thing without
the app, it has won. Build loops that can finish.

## What to do (the rule, in IC `design-rules.md`, "Gamify Everything")

- Use the whole kit, out loud: onboarding that's about you, avatars, points, badges, high scores, the little hit of dopamine.
- **Every reward points at the door.** Rounds that end. No bottomless feed, no streak to fear, no red dot to pull you back.
- Scores stay on the player's own device unless they choose otherwise.
- Fade the extrinsic layer as the skill lands. **Success is the player leaving better, not staying longer.**
