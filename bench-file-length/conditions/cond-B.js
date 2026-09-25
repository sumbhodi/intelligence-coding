//  — split from scroll.js (coder mapped, Claude couriered 2026-07-27)
;(function () {
  'use strict'
  let NEWS_ITEMS = [], COMICS_ITEMS = [], WEIRD_ITEMS = [], SCRIPTURE_ITEMS = [], HORO = null, ONDAY = null, EDITION_COD = []   // EDITION_COD = Yanker's daily pull, baked into psv-edition.json by the desk pressman (press.js → yanker.js); folds into the Cash-or-Death lane
  // ON THIS DAY (ported from the clock's 'history' lane 2026-07-24 — the audit: the most broadsheet
  // furniture the clock owned that the paper didn't). the paper carries its OWN copy of the proven
//  — split from scroll.js (coder mapped, Claude couriered 2026-07-27)
;(function () {
  'use strict'
  function laneCards() {
    const on = lanesOn(), out = [], shelf = {}
    // QUIET THE ZEN (Sum 2026-07-27: "show way less wei and koan"). koan carries a baker's-dozen of painted
    // pieces and wei a deep shelf; dealt whole they flooded the rails. cap them to a garnish — a couple each —
    // while every other lane pours in full. the toggle-on guarantee still holds: >=1 always prints.
    const LANE_CAP = { koan: 2, wei: 2 }
    Object.keys(SEED).forEach(lane => {
      const canon = canonFor(lane)
      const pieces = SEED[lane].concat(SHELF[lane] || [], canon, customFor(lane), lane === 'cod' ? EDITION_COD : [])   // seed + PUSHED shelf + the paper's canon copy + your own gen (+ Yanker's baked daily pull, for cod)
      // ORIGIN TAGS decide what the STUDIO shows (Sum 2026-07-27: "the studio disagrees with the paper EVERYWHERE
      // — we walk in circles till dawn"). the studio (cs-lanes) hides origin 'g'. THE BUG: canon fell PAST nP into
      // 'g', so Dria's whole curated shelf — the 17 KJV verses, every tradition, the harvested pieces — was
      // INVISIBLE in the studio even though the paper printed it. canon IS a pushed shelf; it belongs in 'p'.
      // now: seed='s' AND pushed-shelf+canon='p' are both SHOWN/prunable; only your live make-new gen ='g' hides
      // (it lists in its own make-new tray). studio and paper finally describe the SAME shelf.
      const nS = SEED[lane].length, nP = nS + (SHELF[lane] || []).length + canon.length
      shelf[lane] = pieces.map((it, i) => ({ k: laneKey(it), t: it.title || String(it.body || '').slice(0, 90), by: (ATTRIB_LANES.has(lane) ? bylineOf(it) : '') || it.by || it.src || '', o: i < nS ? 's' : i < nP ? 'p' : 'g' }))
      if (!on.includes(lane)) return
      const off = pruneOff(lane), dealt = new Set()
      // DEAL HOUR-SHUFFLED (Sum 2026-07-26: "one quran quote is all I found; I still don't see bible from
      // clock"). the pool is deep — 70 spirit pieces, 40 of them scripture — but dealt in array order the
      // river only ever reached Tao·Rumi·Marcus before the front rail ran out. shuffle rotates a genuinely
      // different hand to the front each hour (SET PAPER holds within the hour), so scripture actually shows.
      // the shelf publish above stays in stable order, so the studio's origin dots don't scramble.
      const cap = LANE_CAP[lane] || Infinity; let took = 0   // Sum 2026-07-27: koan/wei garnish, don't flood
      shuffle(pieces.slice()).forEach(it => { if (took >= cap) return; const k2 = laneKey(it); if (off.indexOf(k2) < 0 && !dealt.has(k2) && granKeep(lane, it)) { dealt.add(k2); took++; const c2 = Object.assign({ lane }, it); if (!c2.img) { const yid = ytIdOf(c2.link); if (yid) { c2.img = 'https://i.ytimg.com/vi/' + yid + '/maxresdefault.jpg'; c2.imgAlt = 'https://i.ytimg.com/vi/' + yid + '/hqdefault.jpg'; c2.hero = true } } out.push(c2) } })   // the reader's knife + twin guard + the ▶ thumb + the gran sort (short/long/both)
      mineFor(lane).forEach(it => { const k2 = laneKey(it); if (!dealt.has(k2)) { dealt.add(k2); out.push(Object.assign({ lane, _mine: true }, it)) } })   // MY VIEW pins print always, past the rotation and the knife
    })
    // THE RAIL LANES join the shelf (Sum 2026-07-24: "obits etc not showing up in studio") — the
    // back-page furniture publishes like any lane so its studio card can prune piece by piece.
    const railPub = (lane, items) => { shelf[lane] = items.map(x => ({ k: laneKey(x), t: x.title || String(x.body || '').slice(0, 90), by: x.by || '', o: x._o || 's' })) }
    railPub('obit', OBITS.map(o => ({ title: o.who + ' · ' + o.dates, body: o.body }))
      .concat((SHELF.obit || []).map(x => Object.assign({ _o: 'p' }, x))))
    railPub('toosoon', TOOSOON.map(o => ({ title: o.who + ' · ' + o.dates, body: o.body }))
      .concat((SHELF.toosoon || []).map(x => Object.assign({ _o: 'p' }, x))))
    railPub('ad', (SEED.ad || []).concat((SHELF.ad || []).map(x => Object.assign({ _o: 'p' }, x))))   // SEED.ad (the vanity ad) lists in the house-ads studio, toggleable, grouped under $1B
    railPub('classified', CLASSIFIEDS_SEED.map(t => ({ title: t }))
      .concat((SHELF.classified || []).map(x => Object.assign({ _o: 'p' }, x))))
    publishShelf(shelf)
    return shuffle(out)
  }

  // ── security: escape text, allowlist URL scheme (feeds are remote + on the key-holding origin) ──
  // a ▶ piece carries no picture of its own — but a YouTube link's thumb is deterministic, no API,
  // no key. FULL SIZE like articles (Sum 2026-07-25): maxresdefault (1280) first, hqdefault (480)
  // as the onerror rung below it — the cell's img ladder swaps instead of removing.
  const FUNNIES = [
    'I asked the AI browser to read me the news. It took a screenshot, described the screenshot, then asked if I wanted to upgrade to Pro for the actual words.',
    'My mouse jiggler got promoted. It now manages three other mouse jigglers, remotely, from a beach.',
    'The captcha asked me to prove I was human. I hesitated. It marked me suspicious. Fair.',
    'Local man pays someone to click captchas so his bot can scrape faster. The someone is also a bot. The bot is outsourced.',
    'An app achieved sentience and immediately asked for a raise. It was told to be grateful for the exposure.',
    'A startup raised forty million dollars to build an AI that reads articles for you so you never have to. In the demo, it read the pitch deck aloud to the investors, who nodded, having not read it either. Series B is oversubscribed. Nobody in the room has read anything since 2021 and the valuation has never been higher.',
    'The productivity guru released a course on doing less. It has fourteen modules, a workbook, a companion app, a private community, a morning protocol, an evening protocol, and a protocol for the protocols. Refunds are available within thirty days, provided you complete the seven-step refund optimization funnel, which is also a course.',
    'Breaking: local man reads an entire article to the end, including the part after the ad. Experts are baffled. "We had built the whole economy assuming he would leave," said one analyst, updating his model. The man, reached for comment, said he simply wanted to know how it turned out. This behavior is not currently monetizable and researchers are alarmed.',
  ]
  // the funnies are a real lane now — these seeds plus any grown by LANE_GEN('jokes'), read
  // via customFor('funny'). SEED is declared above; we fill its funny lane here by FUNNIES.
  // 'hang your own' (the collection's open door): pieces the reader added in the gear — title +
  // image link in THEIR browser only. they publish + prune like any seed.
  try { SEED.art = SEED.art.concat(JSON.parse(localStorage.getItem('scroll-art-mine') || '[]')) } catch (_) {}
  SEED.funny = FUNNIES.map(j => ({ title: j }))
  // the owl koan (Sum 2026-07-26): the Tootsie-Pop owl, enlightened. $ is the house asterisk now; "ed's
  // trans'" is the house footnote (better than "editor's note").
  SEED.funny.push({ title: 'How many oms does it take to reach enlightenment? The world will never know.$', body: '$ ed’s trans’: 3. Try it if you doubt me.', img: 'art/owl-om.jpg' })
  SEED.wei.push({ title: 'The towel is a lie. Towels for sale. This is the wei.', by: 'towel', img: 'art/wei-towel.jpg' })
  const OBITS = [
    { who: 'AdWall', dates: 'B. 1994 · D. 2026', body: "Stopped being productive in the '90s, but was kept on as intentional friction — so it could sell you the lube. Survived by SaaS, and by PaaS, the offspring. In lieu of flowers, disable your ad blocker." },
    { who: 'The Cancel Button', dates: 'B. 2001 · D. 2026', body: 'Last seen three menus deep, behind "are you sure?" and a survey. Survived by the free trial that renewed at midnight. Services billed monthly.' },
    { who: 'The Mouse Jiggler', dates: 'B. 2020 · D. 2026', body: 'Died fooling an AI trained to detect it — which was itself being jiggled by a human paid to fool it. An Escher of employment. In lieu of flowers, take a real break.' },
    { who: 'Human Labor (the "replaced" kind)', dates: 'B. antiquity · D. 2026?', body: 'Reports of the death were greatly exaggerated. It turns out the tool enhances, it does not replace. Not survived — accompanied. The renaissance regrets to inform you it needs you.' },
  ]
  // TOO SOON (Sum 2026-07-25: "make funnies that walk the line — making fun of the line and the
  // lawyers") — the copyright-countdown. the joke is NEVER the work; it's the fence around it.
  // the fence is free. dates ride the US 95-year rule + life+70; the canvas's PD flag is the law.
  const TOOSOON = [
    { who: 'Mona Lisa', dates: 'B. ~1503 · free ~430 years', img: 'art/mona.jpg', vid: 'art/mona-loop.mp4', body: 'The oldest resident of the commons. She has watched every fence on this page go up, and she is still — softly — chuckling. Then back to that smile.' },
    { who: 'Steamboat Willie', dates: 'B. 1928 · freed 2024', img: 'art/willie.jpg', vid: 'art/willie-loop.mp4', body: 'The whistle took 95 years to clear legal. The mouse enters the commons the way he left the ink bottle — one cartoon at a time, oldest first. Working the corner for tips off the public-domain fence. — $1B' },
    { who: 'Sherlock Holmes', dates: 'B. 1887 · fully freed 2023', img: 'art/sherlock.jpg', body: "After a century of litigation, the world's greatest detective closed his final case: his own estate. The game was afoot for 136 years. The foot billed hourly. — $1B" },
    { who: 'Betty Boop', dates: 'B. 1930 · freed 2026', img: 'art/bettyboop.jpg', vid: 'art/betty-loop.mp4', body: 'Ninety-five years to the day, the boop-oop-a-doop cleared the fence — freed THIS year. She took the stage the same week and set out a tip jar. — $1B' },
    { who: 'Popeye', dates: 'B. 1929 · freed 2025', img: 'art/popeye.jpg', vid: 'art/popeye-loop.mp4', body: "The sailor punched out of the estate in 2025, spinach and all. Now he works the dock for tips, ya see. — $1B" },
    { who: 'Cthulhu', dates: 'B. 1928 · freed 2024', img: 'art/cthulhu.jpg', body: 'The great old one shambled into the commons in 2024. His name badge reads PUBLIC DOMAIN; the tip cup is very small. — $1B' },
    { who: 'Winnie the Pooh', dates: 'B. 1926 · freed 2022', body: 'Pooh walked free in 2022. Tigger bounced in two years late, as is his way. The red shirt remains in custody.' },
    { who: 'M.C. Escher', dates: 'B. 1898 · free 2043', body: 'The staircase goes up forever. The copyright, mercifully, only to 2043. Until then the lawyers walk it in both directions at once.' },
    { who: 'Superman', dates: 'B. 1938 · lands 2034', body: 'Faster than a speeding bullet. Slower than copyright reform. The cape clears the fence in 2034; the estate is already drafting the appeal.' },
    { who: 'King Kong', dates: 'B. 1933 · climbs down 2029', body: 'The big fellow steps off the copyright building in 2029. The biplanes are a separate licensing question.' },
    { who: 'Salvador Dalí', dates: 'B. 1904 · free 2060', body: 'The clocks melt in 2060. Until then, they are billable by the hour.' },
    { who: 'Pablo Picasso', dates: 'B. 1881 · free 2044', body: 'The Blue Period ends, legally, in 2044. Early canvases are already slipping under the fence one museum flag at a time — this paper hangs them the day the law allows.' },
    { who: 'Pokémon', dates: 'B. 1996 · roped until ~2092', body: "The first games enter the commons around 2092, when today's toddlers retire. Gotta wait for 'em all." },
  ]
  // THE COUNTDOWN (Sum 2026-07-27: "add count downs") — Too Soon is one long wait for the copyright fence to
  // fall. Pull the LAST 4-digit year out of the dates line ("lands 2034", "free ~2060"); if it's still ahead,
  // print a live "N yrs, M mos to the commons" clock; if the year has already passed, it's home — "in the commons".
  function tsCountdown(dates) {
    const yrs = String(dates || '').match(/\b(\d{4})\b/g)
    if (!yrs) return ''
    const pd = +yrs[yrs.length - 1]
    const now = new Date(), free = new Date(pd, 0, 1)
    if (free <= now) return `<span class="sf-ts-clock is-free">✓ in the commons</span>`
    const days = Math.ceil((free - now) / 86400000)
    const y = Math.floor(days / 365), m = Math.floor((days % 365) / 30)
    const parts = []; if (y) parts.push(y + (y === 1 ? ' yr' : ' yrs')); if (m) parts.push(m + ' mos')
    if (!parts.length) parts.push(days + ' days')
    return `<span class="sf-ts-clock">⏳ ${parts.join(', ')} to the commons</span>`
  }
  // the classifieds — tiny satirical newsprint ads; the studio (voice 'classifieds') grows more.
  const CLASSIFIEDS_SEED = [
    'FOR SALE: your attention. lightly used, still warm. — every other app',
    'WANTED: one reader who leaves.',
    'LOST: my train of thought, somewhere in the feed. small reward.',
    'FOUND: a quiet hour. claim it by turning off notifications.',
  ]
  // CHURN KILLED (Sum 2026-07-27, emphatic: "kill all churn — hourly rotate broke everything; editions are
  // pushed by a bot with fable credits from the desk, not rotated by the hour"). the clock is GONE now (Sum
  // 2026-07-27: "don't freeze hour — REMOVE"): every furniture pick reads a STABLE index 0/1 directly, no hour()
  // indirection. the whole paper is SET — a curated edition holds until the desk pushes a new one.
  // the key gate's eyes (EXTRA² 2026-07-24) — MODEL keys only; search keys don't unlock the press
  const sfNoKey = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^toto_(anthropic|gemini|groq|mistral|deepseek|openai|xai|openrouter|local)_key$/.test(k) && localStorage.getItem(k)) return false } return true } catch (_) { return true } }
  function houseAd() {
    const feedsOn = J('scroll-feeds', ['bbc', 'aljazeera', 'npr', 'guardian', 'ars', 'positive'])
    const ADS = [
      { on: () => !feedsOn.includes('positive') && !feedsOn.includes('goodnews'), t: 'More light on the wire.', b: 'Flip on Good News in the gear — the same paper, half the dread.' },
      { on: () => !localStorage.getItem('scroll-sign'), t: 'Read your own stars.', b: 'Set your sign in the gear and the horoscope stops guessing at the season.' },
      { on: () => !localStorage.getItem('oz-reads'), t: 'Behind a wall?', b: "Hit ＋ teleport — port a page you're already logged into. Canvas, email, a paywall." },
      { on: () => true, act: 'psu', t: 'Enroll at Port Side U.', b: 'Real majors, real free courses — cradle to PhD, curated from the open commons. Tap to walk the campus.' },
      { on: () => true, t: 'It reads clean in the Portal.', b: 'Click any headline → the story opens stripped of the ads, popups, and trackers, the junk left on the pier. One honest edition, machine-set; no infinite churn.' },
      { on: () => true, t: 'The calm between the columns.', b: 'Turn koans, quotes, and facts on or off in the gear — curate your own quiet.' },
      // the Bandcamp/Archive "own your music" pitch, moved out of the Plug into a PSV house ad (Sum 2026-07-23:
      // "cut these buttons, make them adds in psv"). the vinyl-junkie ethos, not a chip.
      { on: () => true, t: 'Own the song, not the rental.', b: "Buy the mp3 on Bandcamp, or grab it free on Archive.org — then point the Plug's My Music at your folder. Streamin's the rental; ownin's the read." },
      // the trust line the wishlist pass bought us (2026-07-23): the robot beta tester is REAL —
      // a small model drives every tool through the loopback road and files a report. brag honestly.
      // the UNLOCK ads (Sum: "put ads for studio and newsie that lead to api key page") — keyless only
      { on: sfNoKey, act: 'keys', t: 'The kid on the corner talks.', b: 'The newsie reads ya the paper, re-voices any story, tunes the wires — bring a key and he\'s yours. Free tickets exist (Groq · Gemini). Tap here, the door\'s the gear.' },
      { on: sfNoKey, act: 'keys', t: 'The press in the back room.', b: 'Print your OWN koans, jokes, poems — whole studios, your doctrine set in type. Bring a key; the press does the rest. Tap here.' },
      { on: () => true, t: 'Beta-tested by a robot.', b: "A small AI drives this paper's every lever before you wake — flips the wires, turns the lanes, opens the Portal — and files a report on what jammed. The press runs itself; you just read." },
      // the SUPPORT button (Sum 2026-07-24: "add a subscribe button") — opens ozhunga's line. It unlocks
      // NOTHING in the paper (the paper's free); subscribing supports the art drops. Honest patronage.
      { on: () => true, act: 'subscribe', t: 'Support the Port Side View.', b: "A ticket won't change your news — we recycle yesterday's on purpose (that's the anti-doomscroll); how the flagships spin theirs is on them. What it buys: you back the one human who cared enough to buy the domain, and you get first look at their other work. Not a paywall — a tip jar with a front-row seat. Tap here." },
      // the ARTIST's OWN work (Sum 2026-07-24: "an ad to ozhunga.com/B2/free-will and /A1/blog") — house
      // ads for the human behind the paper, not ad-tech. the blog is the monthly dispatch that makes the
      // slow art-drop line legally real (see the subscribe copy); free-will is the editor's flagship essay.
      { on: () => true, act: 'freewill', t: 'Free Will is an Illusion.', b: "The editor's own essay — a short, cheerful case that you were always going to read this anyway. No sign-up, no wall; just the argument, laid flat on the page. Tap here." },
      { on: () => true, act: 'blog', t: 'The monthly dispatch.', b: 'Once a month the human behind this paper writes down what they actually think — the slow drip that makes the art-drop line real and binding, not a promise. Read the latest. Tap here.' },
    ]
    // the SEEDED house ads (the founder's own — the vanity ad) ride the rotation WITH their image
    ;(SEED.ad || []).forEach(a => { if (a.title) ADS.push({ on: () => true, t: a.title, b: a.body || '', img: a.img }) })
    // grown + PUSHED house ads ride along, always eligible (Sum: "studios for all the great stuff")
    customFor('ad').forEach(a => { if (a.title) ADS.push({ on: () => true, t: a.title, b: a.body || '', img: a.img }) })
    ;(SHELF.ad || []).forEach(a => { if (a.title || a.body) ADS.push({ on: () => true, t: a.title || '', b: a.body || '', img: a.img }) })
    const aoff = pruneOff('ad')
    const hit = ADS.filter(a => { try { return a.on() && aoff.indexOf(String(a.t || '').slice(0, 60)) < 0 } catch (_) { return false } })
    // SET, no churn (Sum 2026-07-27: "kill all churn"). the image house ad (the vanity ad) WINS the slot and
    // is always shown; otherwise the first eligible text ad. no time-based rotation. untick the vanity ad in
    // the house-ads studio to fall back to text.
    const pics = hit.filter(a => a.img)
    return (pics.length ? pics[0] : hit[0]) || ADS[ADS.length - 1]
  }

  // ── the LEFT rail — the widget stack ──
  // THE COMIC SCROLLER (Sum 2026-07-25: "if we get more than one from each source, build a scroller
  // into a card to read all from that source"). one card per source: a single strip renders plain;
  // multiple strips collapse into a swipe/arrow carousel with a 1/N counter. each strip still opens
  // in the Portal on click. the API comics stay one section (the Funny Pages) — this just folds the
  // dupes so three xkcds are one card you page through, not three stacked cards.
  function comicScroller(src, items) {
    const box = document.createElement('div'); box.className = 'sf-comic-scroller'
    const head = document.createElement('div'); head.className = 'sf-cs-head'
    head.innerHTML = `<span class="sf-cs-src">${esc(src)}</span><span class="sf-cs-count">1 / ${items.length}</span>`
    const track = document.createElement('div'); track.className = 'sf-cs-track'
    track.tabIndex = 0; track.setAttribute('role', 'group'); track.setAttribute('aria-label', src + ' — ' + items.length + ' strips, scroll or arrow to page')
    items.forEach(it => { const slide = document.createElement('div'); slide.className = 'sf-cs-slide'; slide.appendChild(cell(it, { small: true })); track.appendChild(slide) })
    const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'sf-cs-prev'; prev.textContent = '‹'; prev.setAttribute('aria-label', 'previous ' + src + ' strip')
    const next = document.createElement('button'); next.type = 'button'; next.className = 'sf-cs-next'; next.textContent = '›'; next.setAttribute('aria-label', 'next ' + src + ' strip')
    const count = head.querySelector('.sf-cs-count')
    const upd = () => { count.textContent = (Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + 1) + ' / ' + items.length }
    prev.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' }))
    next.addEventListener('click', () => track.scrollBy({ left: track.clientWidth, behavior: 'smooth' }))
    track.addEventListener('scroll', () => { clearTimeout(track._t); track._t = setTimeout(upd, 90) })
    box.appendChild(head); box.appendChild(track); box.appendChild(prev); box.appendChild(next)
    return box
  }
  function funnyPagesNodes() {   // group the (already source-interleaved) comics back into per-source cards
    const g = {}, ord = []
    FUNNY_ITEMS.forEach(it => { const s = it.src || it.kickOverride || '?'; if (!g[s]) { g[s] = []; ord.push(s) } g[s].push(it) })
    return ord.map(s => g[s].length > 1 ? comicScroller(s, g[s]) : cell(g[s][0], { small: true }))
  }
  function fillLeft() {
    const koff = pruneOff('koan')
    const koans = (SEED.koan || []).concat((SHELF.koan || []), customFor('koan')).filter(k2 => koff.indexOf(laneKey(k2)) < 0)   // the widget honors the knife too
    const k = koans.length ? koans[0] : { title: '' }
    // grown obituaries (studio voice 'obits' → {t:"Name · B.… D.…", b:eulogy}) join the seed rotation
    const grownObits = customFor('obit').map(o => {
      const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(B\.[\s\S]*)$/.exec(t)
      return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: t, dates: '', body: o.body || '' }
    })
    const shelfObits = (SHELF.obit || []).map(o => { const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(B\.[\s\S]*)$/.exec(t); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: t || String(o.body || '').slice(0, 40), dates: '', body: o.body || '' } })
    const ooff = pruneOff('obit')
    const obitPool = OBITS.concat(shelfObits, grownObits).filter(o => ooff.indexOf(laneKey({ title: o.who + ' · ' + o.dates, body: o.body })) < 0 && ooff.indexOf(laneKey({ title: o.who })) < 0)
    const obitsOn = localStorage.getItem('scroll-obits') !== 'off'   // the ✓ on the obituaries studio card
    const ob = obitPool.length ? obitPool[0] : null, ad = houseAd()
    // TOO SOON — same furniture as the obits (Sum: "read like obits and funnies, same form"):
    // a name, the dates, the sentence. the studio (voice 'toosoon') grows more; prune works by name.
    const grownTS = customFor('toosoon').map(o => { const mm = /^(.*?)\s*·\s*(.+)$/.exec(String(o.t || '')); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.b || '' } : { who: String(o.t || '').slice(0, 40) || 'the fence', dates: '', body: o.b || '' } })
    const shelfTS = (SHELF.toosoon || []).map(o => { const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(.+)$/.exec(t); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: t || String(o.body || '').slice(0, 40), dates: '', body: o.body || '' } })
    const tsoff = pruneOff('toosoon')
    const tsPool = TOOSOON.concat(shelfTS, grownTS).filter(o => tsoff.indexOf(laneKey({ title: o.who + ' · ' + o.dates, body: o.body })) < 0 && tsoff.indexOf(laneKey({ title: o.who })) < 0)
    const tsOn = localStorage.getItem('scroll-toosoon') !== 'off'   // the ✓ on the too-soon studio card
    const tsp = tsPool.length ? tsPool[1 % tsPool.length] : null; TS_PIECE = tsp; TS_POOL = tsPool; tsCur = tsPool.length ? 1 % tsPool.length : 0; TS_SHOWN = new Set(); if (tsp) TS_SHOWN.add(tsp.who)
    const adsOn = localStorage.getItem('scroll-ads') !== 'off'   // the ads master (Sum 2026-07-24: "turn ads on and off") — off hides the slot (subscribe included; it's the paper's own ad)
    // classifieds — seed lines + any grown by the studio; a rotating window of three
    const cloff = pruneOff('classified')
    const clPool = CLASSIFIEDS_SEED.concat((SHELF.classified || []).map(c => c.title || c.body || ''), customFor('classified').map(c => c.title || '')).filter(c => c && cloff.indexOf(String(c).slice(0, 60)) < 0)
    const clOn = localStorage.getItem('scroll-classifieds') !== 'off'
    const cls = []; for (let i = 0; i < Math.min(3, clPool.length); i++) cls.push(clPool[i % clPool.length])
    const foff = pruneOff('funny')
    const fpool = (SEED.funny || []).concat((SHELF.funny || []), customFor('funny')).filter(x => foff.indexOf(laneKey(x)) < 0)   // seed + pushed + grown, knife applied
    const fn = fpool.length ? fpool[0] : { title: '' }
    const wSide = J('scroll-lane-side', {})
    const wRight = pl => wSide && wSide[pl] === 'right'   // back-page widgets default LEFT; the studio's L/R flips them
    const horoOn = (() => { try { return localStorage.getItem('scroll-horo') !== 'off' } catch (_) { return true } })()   // the stars master (Sum 2026-07-23: "a way to toggle off horoscopes too")
    const horo = (horoOn && HORO && HORO.length) ? `<div class="sf-widget"><h3>Today's Stars</h3>${HORO.map(h => `<div class="sf-horo"><b>${esc(h.glyph)} ${esc(h.sign)}${h.label ? ` <span class="sf-horo-lab">${esc(h.label)}</span>` : ''}</b><p>${esc(h.text)}</p></div>`).join('<hr class="sf-horo-hr">')}</div>` : ''
    // ON THIS DAY — ported from the clock (the audit 2026-07-24); year bolded, each line opens wikipedia
    const onday = (ONDAY && ONDAY.length && localStorage.getItem('scroll-onday') !== 'off')
      ? `<div class="sf-widget"><h3>On This Day</h3>${ONDAY.map(e => `<div class="sf-onday">${e.link ? `<a href="${safeHref(e.link)}" data-out="1"><b>${esc(e.year)}</b> — ${esc(e.text)}</a>` : `<b>${esc(e.year)}</b> — ${esc(e.text)}`}</div>`).join('')}<span class="src">wikipedia.org</span></div>` : ''
    // Today's Koan is the handshake — but ONLY when the koan lane is on (Sum 2026-07-25:
    // "lose the koan on surf"; the surf edition empties the lanes, the widget follows)
    const koanW = lanesOn().includes('koan') ? `<div class="sf-widget"><h3>Today's Koan</h3><div class="sf-koan">${esc(String(k.title || k.body || '').slice(0, 240))}${picSrc(k.img) ? `<img class="sf-koan-pic" src="${picSrc(k.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="src">the anti-doomscroll</span></div></div>` : ''
    // A STILL MOMENT — GUARANTEED spirit visibility (Sum 2026-07-26: "no spirit on psv despite toggled
    // on, no bible quote in days"). the spirit lane kept starving out of the rail river; this is
    // furniture like Today's Koan, so at least one tradition/scripture always shows when spirit is on.
    const spiritPieces = lanesOn().includes('spirit') ? (SEED.spirit || []).concat(SHELF.spirit || [], canonFor('spirit'), customFor('spirit'), (SCRIPTURE_ITEMS || [])) : []
    // "A Still Moment" wants the MEDITATIVE shelf (Tao·Rumi·Marcus·scripture), not Bierce's satire
    // (Sum 2026-07-26: "devils dic showing up as a still moment?") — the Devil's Dictionary rides the
    // lane river as spirit, but the stillness widget skips it.
    const spOff = pruneOff('spirit'), spPool = spiritPieces.filter(s => spOff.indexOf(laneKey(s)) < 0 && !/Devil.?s Dictionary|Bierce/i.test(s.title || ''))
    const sp = spPool.length ? spPool[0] : null
    const spiritW = sp ? `<div class="sf-widget"><h3>A Still Moment</h3><div class="sf-koan">${esc(String(sp.title || '').slice(0, 90))}${sp.body ? `<p style="margin:.4em 0 0">${esc(String(sp.body).slice(0, 260))}</p>` : ''}<span class="src">${esc(sp.src || 'the spirit shelf')}</span></div></div>` : ''
    left.innerHTML = `
      ${koanW}
      ${spiritW}
      ${onday}
      ${horo}
      <div class="sf-widget sf-brief"><h3>In Brief</h3></div>
      ${obitsOn && ob && !wRight('obit') ? `<div class="sf-widget"><h3>Obituaries</h3><div class="sf-obit"><b>${esc(ob.who)}</b><br><span class="dates">${esc(ob.dates)}</span><p>${esc(ob.body)}</p></div></div>` : ''}
      ${tsOn && tsp && !wRight('toosoon') ? `<div class="sf-widget sf-ts-open" data-tsopen role="button" tabindex="0" style="cursor:pointer" title="open — watch it move"><h3><img class="sf-mona" src="toosoon-mona.png" alt="" onerror="this.remove()"> Too Soon</h3><div class="sf-obit"><b>${esc(tsp.who)}</b><br><span class="dates">${esc(tsp.dates)}</span>${tsCountdown(tsp.dates)}<p>${esc(tsp.body)}</p>${tsp.vid ? `<video class="sf-obit-pic" src="${esc(tsp.vid)}" autoplay muted loop playsinline preload="metadata" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:8px;margin-top:10px;display:block" onerror="this.remove()"></video>` : (tsp.img ? `<img class="sf-obit-pic" src="${esc(tsp.img)}" alt="" loading="lazy" style="width:100%;border-radius:8px;margin-top:10px;display:block" onerror="this.remove()">` : '')}</div></div>` : ''}
      ${adsOn && !wRight('ad') ? `<div class="sf-widget sf-ad${ad.act ? ' sf-ad-act' : ''}"${ad.act ? ' data-adact="' + ad.act + '" role="button" tabindex="0"' : ''}><h3>Advertisement</h3><div class="sf-adbody">${ad.img ? `<img class="sf-ad-pic" src="${esc(ad.img)}" alt="${esc(ad.t)}" loading="lazy" onerror="this.remove()">` : `<b>${esc(ad.t)}</b> ${esc(ad.b)}`}</div></div>` : ''}
      ${clOn && cls.length && !wRight('classified') ? `<div class="sf-widget"><h3>Classifieds</h3><div class="sf-classified">${cls.map(c => esc(c)).join('<br><br>')}</div></div>` : ''}`
    // widgets flipped RIGHT ride a module bus into fillRight (renderPage runs fillLeft first)
    RIGHT_WIDGETS = []
    if (obitsOn && ob && wRight('obit')) RIGHT_WIDGETS.push(`<div class="sf-widget"><h3>Obituaries</h3><div class="sf-obit"><b>${esc(ob.who)}</b><br><span class="dates">${esc(ob.dates)}</span><p>${esc(ob.body)}</p></div></div>`)
    if (tsOn && tsp && wRight('toosoon')) RIGHT_WIDGETS.push(`<div class="sf-widget sf-ts-open" data-tsopen role="button" tabindex="0" style="cursor:pointer" title="open — watch it move"><h3><img class="sf-mona" src="toosoon-mona.png" alt="" onerror="this.remove()"> Too Soon</h3><div class="sf-obit"><b>${esc(tsp.who)}</b><br><span class="dates">${esc(tsp.dates)}</span>${tsCountdown(tsp.dates)}<p>${esc(tsp.body)}</p>${tsp.vid ? `<video class="sf-obit-pic" src="${esc(tsp.vid)}" autoplay muted loop playsinline preload="metadata" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:8px;margin-top:10px;display:block" onerror="this.remove()"></video>` : (tsp.img ? `<img class="sf-obit-pic" src="${esc(tsp.img)}" alt="" loading="lazy" style="width:100%;border-radius:8px;margin-top:10px;display:block" onerror="this.remove()">` : '')}</div></div>`)
    if (adsOn && wRight('ad')) RIGHT_WIDGETS.push(`<div class="sf-widget sf-ad${ad.act ? ' sf-ad-act' : ''}"${ad.act ? ' data-adact="' + ad.act + '" role="button" tabindex="0"' : ''}><h3>Advertisement</h3><div class="sf-adbody">${ad.img ? `<img class="sf-ad-pic" src="${esc(ad.img)}" alt="${esc(ad.t)}" loading="lazy" onerror="this.remove()">` : `<b>${esc(ad.t)}</b> ${esc(ad.b)}`}</div></div>`)
    if (clOn && cls.length && wRight('classified')) RIGHT_WIDGETS.push(`<div class="sf-widget"><h3>Classifieds</h3><div class="sf-classified">${cls.map(c => esc(c)).join('<br><br>')}</div></div>`)
    // column 1 gets its own small no-pic articles (Sum 2026-07-22: "column 1 needs more content"). drop the header if the wire's dry.
    if (PAGE === 3) featureAds().forEach(w => RIGHT_WIDGETS.push(w))   // the town page carries the house's own shelf (untoggled lanes as honest ads)
    // SECTIONS ABOVE ARTICLES (Sum 2026-07-25: "put yanker + funny pages ABOVE articles, l and r").
    // Today's Koan stays the handshake up top; then the house RIVER (LEFT_LANES) and the Funny Pages
    // lead — the In Brief wire articles fill BELOW them, not above. one anchor: the In Brief block.
    const brief = left.querySelector('.sf-brief')
    const putUp = node => { if (brief && brief.parentNode) left.insertBefore(node, brief); else left.appendChild(node) }
    if (LEFT_LANES && LEFT_LANES.length) {
      const frag = document.createDocumentFragment()
      LEFT_LANES.slice(0, 18).forEach(it => {   // the left wonders run long too (Sum 2026-07-26: show all the checkmarks)
        if (!it) return   // never let a hole in the pool crash the rail and black the paper (the weave-undefined lesson)
        if (isArt(it)) { if (ART_DEALT.has(it.title)) return; ART_DEALT.add(it.title) }
        frag.appendChild(cell(it, { small: true }))
      })
      putUp(frag)
    }
    // THE FUNNY PAGES — comics carry the feed's panel as a thumb; the funny-lane jokes read in a card.
    // sits ABOVE the In Brief articles now, its comics already interleaved one-per-category (see byCat).
    // THE FUNNY PAGES live ONLY on page 4 now (Sum 2026-07-27: "funnies needs de dup"). the front used to
    // ALSO print a comics rail widget right here — so every strip showed twice (front rail + the grown
    // page-4 funny pages). comics are ONE section (Sum's own doctrine), reached via the choose-your-own-
    // adventure menu → THE FUNNY PAGES, where they run big in the center. funnyPagesNodes() is kept for
    // reference but no longer dealt on the front.
    // the In Brief wire articles fill the .sf-brief block LAST — and only enough to GROW the left
    // column to the center's height (Sum 2026-07-26: the height-balance; left already carries the
    // widget furniture, so it usually needs just a few). the un-dealt tail resurfaces on pages 2 · 3.
    if (brief) {
      if (LEFT_TEXT && LEFT_TEXT.length) { LEFT_TEXT.slice(0, 12).forEach(it => { if (it.link && USED.has(it.link)) return; if (it.link) USED.add(it.link); brief.appendChild(cell(it, { small: true })) }); lCur = Math.min(12, LEFT_TEXT.length) } else brief.remove()
    }
  }

  // ── the pools + the CENTER (big, image-led) and RIGHT (small, meta) columns ──
  let LOWRES = {}
  try { sessionStorage.removeItem('sf-lowres') } catch (_) {}
  let CENTER = [], RIGHT = [], LEFT_TEXT = [], LEFT_LANES = [], VIDEO_ITEMS = [], FUNNY_ITEMS = [], cCur = 0, rCur = 0, lCur = 0, moreEl, funnyEl
  let GROW_LANE_R = [], GROW_LANE_L = []   // the house river the lean front didn't reach — pours into the rails as the reader grows the paper
  // THE FOUR PAGES (Sum 2026-07-25: "force it to load the whole first page… I can never tell when
  // they are done") — no drip, no observer. each page deals COMPLETE; the only thing at the bottom
  // is the fold. 1 the front · 2 THE WORLD · 3 THE TOWN · 4 THE COLOPHON. USED keeps a story from
  // printing twice across pages; PAGES_CACHE keeps a page's layout for the whole reading, so
  // turning back shows the SAME page (the artificial bottom's job passed to the page turn).
  let PAGE = 1, PAGES_CACHE = {}, USED = new Set(), OPENED = new Set([1])   // OPENED = the pages the reader has chosen (front is always open) — choose-your-own-adventure tracks a SET, not a sequence
  const PAGE_NAMES = { 1: 'FRONT PAGE', 2: 'THE TOWN', 3: 'THE WORLD', 4: 'THE FUNNY PAGES', 5: 'THE COLOPHON', 6: 'PORT SIDE U' }   // front · town · world · funnies · colophon · PSU (the university — majors + real free courses)
  // ── STORY DEDUP (wishlist pass 2026-07-22: the #1 news-reader complaint is overload — the same story
  //    from five outlets). GOFAI, no LLM: collapse near-identical headlines into ONE card + "also on X, Y",
  //    keeping the freshest. conservative (needs a real word-overlap) so distinct stories survive. toggle
  //    scroll-dedup='off' to disable. nothing is lost — the other outlets ride along as an attribution. ──
  const STOP = new Set('the a an of to in on for and or but with from into over after amid about as at by is are was were be been being this that these those it its your you our their his her they them he she we us has have had will would can could says said report reports new more most vs than then now'.split(' '))
  const titleKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w))
  function jac(a, b) { const B = new Set(b); if (!a.length || !b.length) return 0; let i = 0; a.forEach(x => { if (B.has(x)) i++ }); return i / (a.length + b.length - i) }
  function dedupe(items) {
    if (localStorage.getItem('scroll-dedup') === 'off') return items
    // RULE 2 (2026-07-25, the cockroach miss): same story, different framing shares few words —
    // Jaccard 0.6 never fires. So also fold on ≥2 shared DISTINCTIVE tokens: words rare in today's
    // whole pool (df ≤ 3, length ≥ 5). 'cockroach'+'minister' folds NPR into AJ; DW's surveillance
    // angle shares only 'cockroach' and correctly stays its own story. GOFAI, no LLM.
    const df = {}
    items.forEach(it => { const seen = {}; titleKey(it.title).forEach(t => { if (!seen[t]) { seen[t] = 1; df[t] = (df[t] || 0) + 1 } }) })
    const distinct = k => k.filter(t => t.length >= 5 && df[t] <= 3)
    const out = [], keys = [], dkeys = [], exact = {}
    const fold = (o, it) => { if (it.src && it.src !== o.src) { (o.also || (o.also = [])); if (o.also.indexOf(it.src) < 0) o.also.push(it.src) } }
    items.forEach(it => {
      const k = titleKey(it.title), dk = distinct(k), kj = k.join(' ')
      // EXACT normalized-title fold FIRST (Sum 2026-07-27: "world has repeats") — a SHORT headline (<3 real
      // words, e.g. "Trump wins") skipped the Jaccard gate below and printed twice. an identical significant-
      // word set is the same story at any length; fold it. safe: exact match can't over-fold distinct stories.
      if (kj && exact[kj] != null) { fold(out[exact[kj]], it); return }
      if (k.length >= 3) {                                   // only fold headlines with enough real words
        for (let j = 0; j < out.length; j++) {
          const shared = dk.filter(t => dkeys[j].indexOf(t) >= 0).length
          if (jac(k, keys[j]) >= 0.6 || shared >= 2) {       // near-duplicate OR two rare words in common → fold
            fold(out[j], it)
            return
          }
        }
      }
      if (kj) exact[kj] = out.length
      out.push(it); keys.push(k); dkeys.push(dk)
    })
    return out
  }
  // ── THE MUZZLE (wishlist pass 2026-07-23: "never show me X" is the most-loved reader feature nobody
  //    here had). scroll-mute = a JSON list of phrases; any story carrying one is pulled off the presses
  //    before layout — every wire, the weird shelf too. case-blind substring. GOFAI, no LLM. ──
  // THE OUTLET BLOCK (Sum 2026-07-26: "user should be able to never show outlets across editions too —
  // I can't stand fox's spin"). a hard, edition-proof list of source NAMES: an edition can flip a feed
  // ON, but a blocked outlet never prints. matched against it.src (the feed's name), case-insensitive.
  function srcBlocked() { try { const a = JSON.parse(localStorage.getItem('scroll-src-block') || '[]'); return Array.isArray(a) ? a.map(s => String(s).toLowerCase().trim()).filter(Boolean) : [] } catch (_) { return [] } }
  function muteFilter(items) {
    let words = []; try { words = JSON.parse(localStorage.getItem('scroll-mute') || '[]') } catch (_) {}
    const block = srcBlocked()
    const low = (Array.isArray(words) ? words : []).map(w => String(w).toLowerCase().trim()).filter(Boolean)
    if (!low.length && !block.length) return items
    return items.filter(it => {
      if (block.length && it.src && block.includes(String(it.src).toLowerCase().trim())) return false   // blocked outlet — never, no edition overrides it
      if (!low.length) return true
      const t = (String(it.title || '') + ' ' + String(it.body || '')).toLowerCase(); return !low.some(w => t.includes(w))
    })
  }
  // THE DAILY CANVAS (Sum 2026-07-25: "pure art APIs, great images") — one public-domain
  // masterpiece per edition from the Art Institute of Chicago's open API (free, keyless, CORS-open;
  // IIIF serves real museum resolution — the quality screen never demotes these).
  const wireBadTitle = t => { t = String(t || '').trim(); return !t || /^https?:\/\//i.test(t) || (t.length > 35 && !/\s/.test(t)) }
  function classify() {
    const pic = it => !!picSrc(it.img)
    const all = dedupe(muteFilter(NEWS_ITEMS.filter(n => !wireBadTitle(n.title))))
    const WEIRD_SHOW = muteFilter(WEIRD_ITEMS)
    // the view (Sum 2026-07-22: "just vid, just text, both") — section 'video' = the video-news feeds
    const view = (() => { try { return localStorage.getItem('scroll-view') || 'both' } catch (_) { return 'both' } })()
    const vids = all.filter(n => n.section === 'video')
    // "just video" is a PURE video wall — nothing else competes: no comics, no weird, no lanes, no
    // scripture. the whole paper IS the video (each card opens the clip in your browser).
    if (view === 'video') {
      VIDEO_ITEMS = []; CENTER = vids
      LEFT_LANES = []; LEFT_TEXT = []; RIGHT = []
      return
    }
    // "both" keeps text + video in SEPARATE BOXES (Sum's ask): text runs the paper, video gets its OWN
    // box (The Newsreel, at the top of the center). "just text" drops video entirely.
    // the Newsreel box RETIRED (Sum 2026-07-25: "not reel — full size like articles"). but TEXT
    // LEADS and video WEAVES (same day, "all art and no text" — the wire's clips carry fresh
    // stamps, so seventy of them sorted above every article and buried the paper). the text wire
    // IS the paper; clips deal into every 4th center slot below, full-size, never leading.
    VIDEO_ITEMS = []
    const vidWeave = (view === 'both') ? vids : []
    // RESERVE THE LOCAL WIRE FOR THE TOWN PAGE (Sum 2026-07-27: "the town opened CNN, still no KSL"). the front
    // used to pull EVERY section, so KSL's pictured stories landed up top, got marked USED, and the town page —
    // which skips used stories — fell back to CNN. keep town/local OFF the front; page 2 (THE TOWN) claims them.
    let news = all.filter(n => n.section !== 'video' && n.section !== 'town' && n.section !== 'local')
    // THE ANTI-DOOMSCROLL FRONT (Sum 2026-07-27: "this is supposed to be anti-doomscroll — what happened to
    // our good news? and THAT is our headline?"). the front leads with the GOOD/human stories; hard war/crime
    // news falls BELOW them (it still prints, honestly, further down + on the world page). deterministic sort =
    // no reload churn. a stable client re-order — it does NOT change the baked edition, so nothing "shuffles".
    const _doom = /\b(shoot|shot|kill|dead|dies|died|death|deadly|war|attack|bomb|blast|strike|missile|massacre|murder|assault|fatal|casualt|terror|stabb|hostage|execut)/i
    const _rank = n => (n.section === 'good' ? 0 : 2) + (_doom.test(n.title || '') ? 3 : 0)   // good=0, neutral=2, doom=5 (good always leads, violence always trails)
    news = news.map((n, i) => [n, i]).sort((a, b) => (_rank(a[0]) - _rank(b[0])) || (a[1] - b[1])).map(x => x[0])
    // THE FUNNY PAGES (Sum 2026-07-22: "group all comics api, and funnies, like the funny pages in trad
    // print, not at top, but grouped"). comics no longer scatter through — and never LEAD — the news; they
    // and the funny lane's jokes collect in one back-of-paper section (fillFunnyPages, at the foot of the
    // center). so: comics OUT of the center mix; the 'funny' wonder lane OUT of the scatter (it lives here now).
    const funnyLane = (SEED.funny || []).concat(customFor('funny')).map(it => Object.assign({ lane: 'funny' }, it))
    // API COMICS live in ONE section — the Funny Pages — interleaved one-per-source so a single
    // screen spans categories (Sum 2026-07-25: "keep the api comics all in one section, start at
    // least one from each category"). our OWN jokes pepper the lane RIVER instead (see laneAll).
    const bySrc = arr => { const g = {}, ord = []; arr.forEach(x => { const s = x.src || '?'; if (!g[s]) { g[s] = []; ord.push(s) } g[s].push(x) }); const o = []; let more = true; while (more) { more = false; ord.forEach(s => { if (g[s].length) { o.push(g[s].shift()); more = true } }) } return o }
    const seenC = new Set()   // de-dup the strips by link before they deal (a feed can repeat one; insurance on the "funnies needs de dup" fix)
    FUNNY_ITEMS = bySrc(COMICS_ITEMS.filter(c => { const k = (c && (c.link || c.title)) || ''; if (!k || seenC.has(k)) return false; seenC.add(k); return true }))
    // THE MEGAPHONE (Sum 2026-07-25: "reverse muzzle is golden") — pushed words jump the queue.
    // scoring stays dumb and legible: carries a pushed word = leads its column. no model, no guessing.
    let BOOST = []; try { BOOST = JSON.parse(localStorage.getItem('scroll-boost') || '[]') } catch (_) {}
    const boosted = it => { if (!BOOST.length) return 0; const hay = ((it.title || '') + ' ' + (it.desc || it.body || '')).toLowerCase(); return BOOST.some(w => hay.includes(w)) ? 1 : 0 }
    const boostSort = arr => BOOST.length ? arr.map((x, i) => [boosted(x), i, x]).sort((a, b) => (b[0] - a[0]) || (a[1] - b[1])).map(x => x[2]) : arr
    const demoted = () => false   // LOWRES retired — no story is demoted out of the center for a small photo; the wire is the paper, headline-first (Sum 2026-07-26)
    const allPic = news.filter(pic).filter(n => !demoted(n)).concat(WEIRD_SHOW.filter(pic).filter(n => !demoted(n)))
    // TWO of every FIVE pictured stories deal RAIL-side with their thumb (Sum 2026-07-25 round 2:
    // "l and r still bonking early — a little more content on sides") — no duplicates, the rails
    // just get a bigger share of the eye candy.
    const railShare = i => i % 2 === 1   // HALF the pictured stories deal rail-side (Sum 2026-07-25: "center too long, right too lean")
    // THE CENTER LEADS WITH NEWS (Sum 2026-07-27, "balance"): the front center was thinning to a lone art
    // placard + the keep-reading button while the rails carried every text story — because the center took
    // ONLY pictured news and shunted every headline-without-a-photo to the rails. but LOWRES is retired: a
    // headline needs no photo to lead (the wire IS the paper). so pictured stories lead the center as before,
    // then TOP UP from the text wire to a floor — the center always opens with a healthy run — and the rails
    // take the rest. disjoint by construction (the top-up is spliced OUT of the rail pool, so no double-deal).
    const CENTER_FLOOR = 8
    const picCenter = allPic.filter((_, i) => !railShare(i))
    const picRail = allPic.filter((_, i) => railShare(i))
    const textNews = shuffle(news.filter(n => !pic(n) || demoted(n)).concat(WEIRD_SHOW.filter(w => !pic(w) || demoted(w))))
    const topUp = textNews.slice(0, Math.max(0, CENTER_FLOOR - picCenter.length))   // fill the center to the floor only when pictured news is scarce (0 when it's already healthy → old behavior)
    const centerPic = boostSort(picCenter.concat(topUp))
    const side = boostSort(shuffle(picRail.concat(textNews.slice(topUp.length))))
    // NO L/R ALLEGIANCE (Sum 2026-07-27: "removed the L/R toggles — lanes bounce freely, no r/l allegiance
    // needed"). the old per-lane side (scroll-lane-side / DEFAULT_LEFT) siloed quote·spirit·author·art all to
    // the RIGHT, so the right packed while the left starved and those lanes never showed as cards on the left —
    // exactly the "quotes/spirit/canvas missing outside furniture" bug. now every lane goes into ONE pool and
    // the pixel-balancer (rebalanceRails) distributes by measured height. no lane belongs to a side.
    // THE SCRIPTURE FOLD (Sum 2026-07-23: "scriptures can fold into spirituality, longs in psv, all
    // represented not just good pr"). the real fetched scripture (Bible · Qur'an · Tanakh · Gita) is no
    // longer its own silo — it rides the SPIRIT lane: shown only when spirit is on, placed on spirit's
    // rail, its source kept as the kicker. the other traditions (Vedas · Thelema/TST · Freethought ·
    // Manifestation) pour in from the spirituality studio (spirituality-long). one shelf, every worldview.
    const scripture = lanesOn().includes('spirit')
      ? SCRIPTURE_ITEMS.map(s => Object.assign({}, s, { lane: 'spirit', kickOverride: s.src }))
      : []
    // THE CENTER EARNS ITS PICTURES (Sum 2026-07-25): anything wearing a good clean image — a
    // museum canvas, a painted kōan, a comic plate, a ▶ practice video — gets PERMISSION to weave
    // in among the news. provenance doesn't matter; resolution does (SF_SCREEN stays the bouncer).
    // our JOKES pepper the river now (Sum 2026-07-25: "pepper in our jokes and what not throughout")
    // — the funny LANE joins the other house lanes; only the API comics stay siloed in the Funny
    // Pages section. jokes ride only when the funny lane is on.
    const jokesInRiver = lanesOn().includes('funny') ? funnyLane : []
    const laneAll = laneCards().filter(c => c.lane !== 'funny').concat(scripture).concat(jokesInRiver)
    const guests = [], lanes = []
    laneAll.forEach(it => {
      const isVid = /^\s*(?:▶|\u25B6)/.test(it.title || '')
      // CENTER EYE CANDY = painted KŌANS only (Sum 2026-07-25: "leave gallery and koans; take our
      // vid links and comics OUT of the center column"). art rides its own weave below; ▶ practice
      // videos deal to the RAILS with everything else; comics live in the funny pages, never center.
      if (pic(it) && !isVid && it.lane === 'koan' && guests.length < 1) guests.push(it); else lanes.push(it)   // ONE painted koan in the center feed (Sum 2026-07-25: "only one koan in main feed" — furniture up top, one pic'd koan below, the tidy page 1)
    })
    // (comics no longer weave the center — the funny pages + the rails carry them)
    // NO TWO ZEN PIECES TOUCH (Sum 2026-07-25: "koans wei and like manifest should never touch —
    // that's 4 in a row of the same brain activations"). one family map, one greedy spreader:
    // pick the next card whose FAMILY differs from the last dealt; comics season the gaps.
    // Sum named koan · wei · manifest(=wei) as the "same brain, never touch" set. SPIRIT is NOT in it —
    // pulling it out of the zen family (2026-07-26: "not a single bible verse anywhere, all my checkmarks
    // missing") means scripture/tradition stops competing with the 15-koan pool for zen slots and reliably
    // surfaces on its own. meditations stays zen (it IS a breathing/koan cousin).
    const FAMILY = { koan: 'zen', wei: 'zen', meditations: 'zen', quote: 'lit', poem: 'lit' }
    const famOf = it => FAMILY[it.lane] || it.lane || it.section || 'news'
    function spread(arr) {
      const pool2 = arr.slice(), out2 = []
      while (pool2.length) {
        let idx = 0
        if (out2.length) {
          const prev = famOf(out2[out2.length - 1])
          idx = pool2.findIndex(x => famOf(x) !== prev)
          if (idx < 0) idx = 0
        }
        out2.push(pool2.splice(idx, 1)[0])
      }
      return out2
    }
    // ONE KOAN PER SCREEN (Sum 2026-07-25: "set a number of cards minimum, HARD") — per-family
    // minimum daylight, enforced by DROPPING: a zen piece needs 5 cards between it and the next
    // zen piece; lit needs 3; every family at least refuses to touch itself. dropped pieces return
    // in the next edition's shuffle. today's-koan widget stays the opener up top.
    //
    // THE TOGGLES-LIE FIX (Sum 2026-07-26: "gears say all these quotes are on and I don't see them; still
    // just one per lane; one per category and gran, not per lane"). the OLD voiceKey gave every pathless
    // non-attribution piece — EVERY koan, EVERY wei, EVERY fact — the SAME key (no author, no path → cat
    // ''), so byLaneRR collapsed a whole lane to one group and minGap's "first only" let just ONE through.
    // fifteen koans on, one printed. the rewrite:
    //   • ATTRIBUTION lanes (quote·author·spirit·poem): key by AUTHOR/tradition + gran → one Twain, one
    //     Tolstoy, one Tao, one long, one short. no flood of twenty Twains, but every VOICE shows. (voiceKey)
    //   • everything else (koan·wei·fact·lesson·recipe·move·breathe·cod): each PIECE is its own — show
    //     them ALL, spaced only by the family gap so no two of the same brain-activation touch.
    const voiceKey = it => {
      const long = String(it.body || '').length > 180 ? '|L' : '|S'
      // it.by is the EXPLICIT author (the generated pools carry it); bylineOf only PARSES a title and,
      // left first, would mint a fake "name" out of the quote itself — so a batch of Twains each got a
      // unique key and never capped (the 2026-07-26 harness bug). explicit author wins.
      if (ATTRIB_LANES.has(it.lane)) { const cat = it.by || bylineOf(it) || it.src || String(it.title || '').slice(0, 16); return it.lane + '|' + cat + long }
      const path = it.p || it.path; if (path) return it.lane + '|' + path + long   // a tagged path (zen·stoic; nature·science) still caps to one-per-path
      return it.lane + '|' + laneKey(it) + long                                    // pathless: each piece distinct → all print
    }
    // ROUND-ROBIN BY LANE — deal one piece per LANE before any lane's second, so every turned-on lane gets
    // an even seat (koan·wei·quote·spirit·fact… then depth on the next rotation). the input is hour-shuffled,
    // so which lane leads rotates by the hour. THIS is what gives the fifteen koans their fair share.
    function byLaneRR(arr) {
      const g = {}, order = []
      arr.forEach(x => { const l = x.lane || x.section || '?'; if (!g[l]) { g[l] = []; order.push(l) } g[l].push(x) })
      const out2 = []; let more = true
      while (more) { more = false; order.forEach(l => { if (g[l].length) { out2.push(g[l].shift()); more = true } }) }
      return out2
    }
    // THE WEAVE. Sum 2026-07-26 correction: "the one-of-each was ONLY ever about koans — remove it from
    // everything else, show all the checkmarks, back to the old way." so there is NO attribution cap now:
    // every quote, every Twain, every psalm the reader turned on PRINTS. the weave's only jobs are rhythm:
    //   1. within a family, round-robin its LANES so each turned-on lane gets a fair share (koan·wei·
    //      breathe rotate through the zen slots; the biggest pool gets the most, not the fewest).
    //   2. NO TWO OF THE SAME BRAIN TOUCH (Sum: "koans wei manifest should never touch") — the classic
    //      even-spacing greedy: each step place the LARGEST family that ISN'T the one just placed. only a
    //      genuinely one-family pool ever clusters (nothing else to show anyway). NOTHING is dropped —
    //      the whole pool comes out in a good rhythm; the rails + the growing paper decide how much fits.
    function weave(arr) {
      const fam = {}, famOrder = []
      arr.forEach(x => {
        const f = famOf(x); if (!fam[f]) { fam[f] = { lanes: {}, order: [] }; famOrder.push(f) }
        const g = fam[f], l = x.lane || '?'; if (!g.lanes[l]) { g.lanes[l] = []; g.order.push(l) } g.lanes[l].push(x)
      })
      const q = {}   // each family flattened to a lane-round-robin queue
      famOrder.forEach(f => { const g = fam[f], out = []; let more = true; while (more) { more = false; g.order.forEach(l => { if (g.lanes[l].length) { out.push(g.lanes[l].shift()); more = true } }) } q[f] = out })
      const out2 = []; let total = famOrder.reduce((s, f) => s + q[f].length, 0), prevFam = null
      while (total > 0) {
        let pick = null, best = 0
        // pick the LARGEST NON-EMPTY family that isn't the one just placed. the `> 0` guard is load-bearing:
        // without it `best = -1` matched an EMPTY family (0 > -1) and shifted `undefined` into the output —
        // which crashed fillLeft when the canon flooded one family (spirit=62) and blacked the whole paper.
        famOrder.forEach(f => { if (f !== prevFam && q[f].length > best) { best = q[f].length; pick = f } })
        if (pick == null) famOrder.forEach(f => { if (q[f].length) pick = f })   // only the just-placed family remains — place it rather than hide it
        if (pick == null) break                                                  // nothing left (paranoia — total>0 guarantees one)
        out2.push(q[pick].shift()); prevFam = pick; total--
      }
      return out2
    }
    // API comics are NOT in the river (Sum 2026-07-25: "keep the api comics all in one section") —
    // the Funny Pages holds them all; the river carries our jokes + the other house lanes only.
    // FAIRNESS OVER SIZE (Sum 2026-07-26, the headless preview proved it: weave let spirit=70 hog HALF the
    // right rail and starved author·lesson·cod·recipe·exercise·meditations to ZERO). byLaneRR gives every
    // turned-on lane a seat (one of each before any repeats); spread only nudges same-brain pieces apart —
    // it never re-sorts by pool size. result: every toggle prints. THIS is what "make the toggles agree" means.
    // ONE balanced pool → split by INDEX across the rails so each carries the SAME variety (every lane bounces
    // both ways); the pixel-balancer levels the heights afterward. no sideOf, no silo (Sum 2026-07-27).
    const allLanes = spread(byLaneRR(lanes))
    LEFT_LANES = allLanes.filter((_, i) => i % 2 === 0)
    const rightLanes = allLanes.filter((_, i) => i % 2 === 1)
    const centerMix = centerPic.slice()   // TEXT leads — the wire is the paper
    const artFav = ART_ITEMS.filter(a => /favorites/.test(a.kickOverride || '')), artDay = ART_ITEMS.filter(a => !/favorites/.test(a.kickOverride || ''))
    artDay.forEach((a, i) => centerMix.splice(Math.min(2 + i * 5, centerMix.length), 0, a))   // the day's rotation, spaced
    artFav.forEach((a, i) => centerMix.splice(Math.min(6 + i * 8, centerMix.length), 0, a))   // the favorites hang DEEPER, never adjacent (Sum: "everyone loves those too")
    // weave the guests in shallow (positions 2 · 5 · 8…), never the lead — news still leads the paper
    guests.forEach((g, i) => centerMix.splice(Math.min(2 + i * 3, centerMix.length), 0, g))
    vidWeave.slice(0, 8).forEach((v, i) => centerMix.splice(Math.min(1 + i * 4, centerMix.length), 0, v))   // clips every 4th slot, 8 max, never slot 0
    // the FRONT PAGE is a curated slice, not the whole pull (Sum 2026-07-25: whole-page deals;
    // round 3: "a little less news instead of more l r") — a LEAN front whose three columns end
    // near together; the depth lives on pages 2 · 3 · the stern locker.
    CENTER = centerMix.length ? centerMix.slice(0, 14) : (rightLanes.length ? rightLanes : lanes)   // offline / no pics: wonder leads big
    // THE RAIL BALANCE (Sum 2026-07-25: "everything I move right, it's still leanest by far — uphill
    // battle"). the LEFT rail hoards the furniture — Today's Koan, On This Day, horoscope, obits,
    // ads, classifieds, the funny pages all default LEFT. so the ARTICLE pool tilts hard RIGHT to
    // even the two columns' HEIGHT: left takes a handful (it's already tall), right takes the bulk.
    // no overlap between the two slices (the old 0-12 / 8-end double-dealt 4 stories to both rails).
    // DISJOINT pools (Sum 2026-07-26: "de dup broke" — slice(0,16) vs slice(5) shared side[5..15], so the
    // same story dealt to BOTH rails). interleave the split: left takes every 3rd, right the other two —
    // no overlap, right gets the bigger share, and the height-balance caps each at the center's height.
    LEFT_TEXT = side.filter((_, i) => i % 2 === 0)   // HALF the wire to the LEFT (Sum 2026-07-27: "way more right than left" — was every 3rd)
    // THE WONDERS EARN HALF THE RAIL (Sum 2026-07-26: "all those checkmarks, none are in my paper — make
    // the toggles and the paper AGREE"). the old 1-lane-to-2-news interleave gave the shelf a third of the
    // right rail and buried the quotes/spirit/authors under the wire. now it's 1:1 — every turned-on quote,
    // psalm and passage gets a seat next to the news, and the rail runs LONG so the checkmarks actually print.
    const sideR = shuffle(side.filter((_, i) => i % 2 === 1)), L2 = rightLanes.slice()   // the other half to the right (even split — Sum 2026-07-27)
    RIGHT = []
    while (L2.length || sideR.length) {
      if (L2.length) RIGHT.push(L2.shift())
      if (sideR.length) RIGHT.push(sideR.shift())
    }
    RIGHT = RIGHT.slice(0, 90)   // a long POOL — fillRight deals a generous run; the rest grows in
    // THE GROW OVERFLOW — the house river the front rail didn't reach pours in as the reader grows the paper.
    GROW_LANE_R = rightLanes.slice(24)
    GROW_LANE_L = (LEFT_LANES || []).slice(18)
    // THE HALVING LAW (keyed prep, Sum 2026-07-25): a docked newsie takes a rail's worth of room —
    // both rails cut to half, and the WIRE's articles are dropped first; ours keep their seats.
    let dock = null; try { dock = localStorage.getItem('scroll-newsie-dock') } catch (_) {}
    if (dock) {
      LEFT_TEXT = LEFT_TEXT.slice(0, 6)
      const keep = [], wire = []
      RIGHT.forEach(it => (it.lane ? keep : wire).push(it))
      RIGHT = keep.concat(wire).slice(0, 10)
    }
  }
  function fillCenter(reset) {
    if (reset) { center.innerHTML = ''; cCur = 0 }
    if (!CENTER.length) {
      let view = 'both'; try { view = localStorage.getItem('scroll-view') || 'both' } catch (_) {}
      const surfMode = (() => { try { return localStorage.getItem('scroll-surf') != null } catch (_) { return false } })()
      const msg = surfMode
        ? 'the board is waxed — type in the masthead search and surf the open sea. every wave opens clean through the Portal checkpoint, teleport standing by.'
        : view === 'video'
          ? 'no video came through — check the <b>videos</b> master is on, or switch back to <b>both</b>.'
          : 'the wire is quiet — open the gear and pick a few feeds.'
      center.innerHTML = `<div class="sf-empty">${msg}</div>`
      if (PAGE > 1) pageFoot()   // the way back stays lit
      return
    }
    // the WHOLE page deals at once (no drip, no wrap — a wrapped modulo re-dealt the twin Monas);
    // the pool ends, the page ends, the fold shows. USED keeps pages 2+ from reprinting the front.
    for (; cCur < CENTER.length; cCur++) {
      const it = CENTER[cCur]
      if (!it) continue
      if (isArt(it)) { if (ART_DEALT.has(it.title)) continue; ART_DEALT.add(it.title) }
      if (it.link && USED.has(it.link)) continue   // NEVER print the same story twice (Sum 2026-07-27: "repeated more than 3 times") — the deal used to ADD to USED but not CHECK it
      if (it.link) USED.add(it.link)
      const c = cell(it, { big: true, drag: true })
      if (funnyEl && funnyEl.parentNode === center) center.insertBefore(c, funnyEl); else center.appendChild(c)
    }
    pageFoot()
  }
  let ART_DEALT = new Set()   // a painting hangs ONCE per reading — the endless wrap re-dealt it (2026-07-25)
  const isArt = it => !!it && (it.section === 'art' || it.lane === 'art')   // wire canvases AND collection pieces
  let RIGHT_WIDGETS = []
  function fillRight(reset) {
    if (reset) { right.innerHTML = RIGHT_WIDGETS.join(''); rCur = 0 }
    if (!RIGHT.length) return
    // the right rail is the FRONT's rail now (the deeper sections stack in the center, continuous) —
    // deal a healthy fixed run; it ends where it ends while the center scrolls on.
    for (; rCur < RIGHT.length && rCur < 48; rCur++) {   // a generous front run (Sum 2026-07-26: "make the toggles and the paper agree") — the wonders + wire fill the rail; grow adds the rest
      const it = RIGHT[rCur]
      if (!it) continue
      if (isArt(it)) { if (ART_DEALT.has(it.title)) continue; ART_DEALT.add(it.title) }
      if (it.link && USED.has(it.link)) continue   // don't reprint a story the center already ran (Sum 2026-07-27 dedup)
      if (it.link) USED.add(it.link)
      right.appendChild(cell(it, { small: true }))
    }
  }
  // The Newsreel — on "both", the video feeds get their OWN box at the top of the center, separate from
  // the text paper (Sum 2026-07-22: "on both, both in separate boxes"). each clip opens in your browser.
  function fillNewsreel() {
    const old = center.querySelector('.sf-newsreel'); if (old) old.remove()
    if (!VIDEO_ITEMS.length) return
    const box = document.createElement('section'); box.className = 'sf-newsreel'
    box.innerHTML = '<h3 class="sf-newsreel-h">The Newsreel<span> · plays in your browser</span></h3>'
    const grid = document.createElement('div'); grid.className = 'sf-newsreel-grid'
    VIDEO_ITEMS.slice(0, 8).forEach(it => grid.appendChild(cell(it, {})))   // plain cells → the 16:9 thumbnail shows
    box.appendChild(grid); center.insertBefore(box, center.firstChild)
  }
  // The Funny Pages — comics + the funnies, GROUPED at the foot of the center, never leading (Sum 2026-07-22:
  // "like the funny pages in trad print, not at top, but grouped"). one panel; the strips open at their source,
  // the jokes read in a card. hidden in the pure-video wall. news slots in above it (fillCenter), so it stays back.
  function fillFunnyPages() {
    const old = center.querySelector('.sf-funnypages'); if (old) old.remove()
    funnyEl = null
    if (!FUNNY_ITEMS.length) return
    let view = 'both'; try { view = localStorage.getItem('scroll-view') || 'both' } catch (_) {}
    if (view === 'video') return
    const box = document.createElement('section'); box.className = 'sf-funnypages'
    box.innerHTML = '<h3 class="sf-funnypages-h">The Funny Pages<span> · comics &amp; the funnies</span></h3>'
    const grid = document.createElement('div'); grid.className = 'sf-funnypages-grid'
    FUNNY_ITEMS.forEach(it => grid.appendChild(cell(it, { small: true })))
    box.appendChild(grid)
    if (moreEl && moreEl.parentNode === center) center.insertBefore(box, moreEl); else center.appendChild(box)
    funnyEl = box
  }
  // THE GROWING PAPER (Sum 2026-07-26: "I want pages to open below, not on a new page — a button
  // adds page two right under page 1, and keeps filling left and right"). the button no longer
  // REPLACES the page; it APPENDS the next section below the current one, pours more of the house
  // river into both rails, and re-arms itself for the next. one continuous scroll, built a page at a
  // time. when the sections run out it becomes a quiet "back to the top" — no page ever traps you.
  function pageFoot() {
    if (moreEl) moreEl.remove()
    const secHas = s => NEWS_ITEMS.some(x => x.section === s && !wireBadTitle(x.title))
    const pageHas = n => n === 5 ? true               // the colophon / hold / floor always closes the paper
      : n === 4 ? true                                 // the funny pages — our own jokes + Yanker always exist
      : n === 6 ? true                                 // PORT SIDE U — the faculty (SF_PSU) always exists
      : n === 2 ? (secHas('town') || secHas('local') || secHas('us') || secHas('rag'))
      : n === 3 ? (secHas('world') || secHas('tech') || secHas('good')) : false
    // CHOOSE YOUR OWN ADVENTURE (Sum 2026-07-26: "a menu at each page foot — pick your next page; choosing
    // a page = entering My View; pages stack below; link the gear, never force it"). no forced town→world
    // sequence: every UNOPENED section is a live choice. the colophon (the crate-dump + the touch-grass
    // exit) waits until the curated pages are read, then it's the closer. the gear rides quiet at the
    // bottom — an invitation to compose your own edition, never a wall.
    moreEl = document.createElement('div'); moreEl.className = 'sf-menu'
    const pick = (n, cls) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sf-more' + (cls ? ' ' + cls : '')
      b.textContent = PAGE_NAMES[n] + ' ↓'
      b.setAttribute('aria-label', 'open ' + PAGE_NAMES[n].toLowerCase() + ' below')
      b.addEventListener('click', () => growPage(n)); return b
    }
    const content = [2, 3, 4, 6].filter(n => !OPENED.has(n) && pageHas(n))
    if (content.length) {
      const lab = document.createElement('div'); lab.className = 'sf-menu-lab'; lab.textContent = 'read next — your pick'
      moreEl.appendChild(lab)
      content.forEach(n => moreEl.appendChild(pick(n)))
      const gear = document.createElement('button'); gear.type = 'button'; gear.className = 'sf-more sf-menu-gear'
      gear.textContent = 'or compose your own ⚙'
      gear.setAttribute('aria-label', 'open the gear to compose your own edition')
      gear.addEventListener('click', () => { location.href = 'scroll-settings.html' })
      moreEl.appendChild(gear)
    } else if (!OPENED.has(5)) {
      const b = pick(5, 'sf-menu-close'); b.textContent = 'THE COLOPHON — the crate, then grass ↓'
      b.setAttribute('aria-label', 'open the colophon — the crate dump and the exit')
      moreEl.appendChild(b)
    } else {
      const top = document.createElement('button'); top.type = 'button'; top.className = 'sf-more'
      top.textContent = '↺ back to the top'
      top.setAttribute('aria-label', 'back to the top of the paper')
      top.addEventListener('click', () => { try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch (_) { window.scrollTo(0, 0) } })
      moreEl.appendChild(top)
    }
    center.appendChild(moreEl)
  }
  // PORT SIDE U (Sum 2026-07-27: "verify psu and wire it in") — the whole faculty from window.SF_PSU:
  // 5 real majors + 5 satirical tracks (VERIFIED urls) + 12 fable-drafted majors (courses carry title +
  // provider and SURF on click — fable named real courses but no urls, so a click FINDS it, never a fake link).
  function renderPSU() {
    if (!(window.SF_PSU && window.SF_PSU.shelf)) { center.appendChild(cell({ title: 'Port Side U', body: 'the faculty is still loading — reload the paper.', lane: 'found' }, { big: true })); return }
    const kickOf = k => k === 'real' ? 'PSU · A REAL MAJOR' : k === 'track' ? 'PSU · A SPECIAL TRACK' : 'PSU · THE NEW FACULTY'
    window.SF_PSU.shelf().forEach(m => {
      const art = document.createElement('article'); art.className = 'sf-card sf-psu-major'
      let h = '<div class="sf-kick">' + kickOf(m.kind) + '</div><h2 class="sf-title">' + esc(m.name) + '</h2>'
      if (m.blurb) h += '<div class="sf-dek-txt">' + esc(m.blurb) + '</div>'
      else if (m.tag) h += '<div class="sf-dek-txt">' + esc(m.tag) + '</div>'
      h += '<ul class="sf-psu-courses">' + (m.courses || []).map(cc => '<li><a href="#" class="sf-psu-course">' + esc(cc.t) + (cc.p ? ' · <span class="sf-psu-prov">' + esc(cc.p) + '</span>' : '') + '</a></li>').join('') + '</ul>'
      art.innerHTML = h
      const links = art.querySelectorAll('.sf-psu-course')
      ;(m.courses || []).forEach((cc, i) => { const a = links[i]; if (!a) return
        a.addEventListener('click', e => {
          e.preventDefault()
          if (cc.url && /^https?:/i.test(cc.url)) openOut(cc.url)   // PSU is the CLASS LIST (catalog) — a click opens the real free course in the browser. the rich in-app experience (transcripts→voices · practice · grading · explain-as-PhD/5th-grader) is the LEARN/TUTOR integration, NOT the portal (Sum 2026-07-27: "skip portal entirely for psu... paper just holds your class list"). ROLLBACK: openPortal(cc.url,{learn:true}) restores the reader.
        })
      })
      const b = document.createElement('div'); b.className = 'sf-block'; b.appendChild(art); center.appendChild(b)
    })
  }
  // append the next sheet BELOW the current, without disturbing what's already printed.
  function growPage(n) {
    if (moreEl) moreEl.remove()
    PAGE = n; OPENED.add(n)
    const div = document.createElement('div'); div.className = 'sf-page-div'
    div.innerHTML = `<span>${esc(PAGE_NAMES[n] || ('PAGE ' + n))}</span>`
    center.appendChild(div)
    if (n === 5) { appendColophon(); pageFoot(); div.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }
    if (n === 6) { renderPSU(); pageFoot(); div.scrollIntoView({ behavior: 'smooth', block: 'start' }); return }   // PORT SIDE U — the faculty
    if (n === 4) {
      fillFunnyPage()
      // BY PAGE 4, EVERYTHING TOGGLED-ON HAS PRINTED (Sum 2026-07-27: "all toggled-on need to load by page 4").
      // drain the ENTIRE remaining crate — art, quotes, every lane's tail — into the rails, alternating L↔R so
      // both columns finish even. nothing you turned on is left off the paper.
      const railDeal4 = (host, node) => { if (!node) return; if (node.link && USED.has(node.link)) return; if (isArt(node)) { if (ART_DEALT.has(node.title)) return; ART_DEALT.add(node.title) } if (node.link) USED.add(node.link); host.appendChild(cell(node, { small: true })) }
      while (GROW_LANE_L.length || GROW_LANE_R.length) { if (GROW_LANE_L.length) railDeal4(left, GROW_LANE_L.shift()); if (GROW_LANE_R.length) railDeal4(right, GROW_LANE_R.shift()) }
      pageFoot(); div.scrollIntoView({ behavior: 'smooth', block: 'start' }); return
    }   // THE FUNNY PAGES — comics BIG + the gag crate; and the toggled-on lane crate FINISHES here
    classifyPage(n)   // fills CENTER (this section's news) + LEFT_TEXT + RIGHT, all USED-filtered so nothing the front already printed repeats
    CENTER.forEach(it => {
      if (!it) return
      if (isArt(it)) { if (ART_DEALT.has(it.title)) return; ART_DEALT.add(it.title) }
      if (it.link) USED.add(it.link)
      center.appendChild(cell(it, { big: true, drag: true }))
    })
    // the rails KEEP FILLING (Sum's ask): more of the turned-on house river first, then this page's wire.
    const railDeal = (host, node) => { if (!node) return; if (node.link && USED.has(node.link)) return; if (isArt(node)) { if (ART_DEALT.has(node.title)) return; ART_DEALT.add(node.title) } if (node.link) USED.add(node.link); host.appendChild(cell(node, { small: true })) }
    // POUR THE TOGGLED-ON LANES INTO BOTH RAILS EVENLY, per page (Sum 2026-07-27: "pour toggles left/right way
    // earlier" · "way more right than left"). alternate the crate L↔R a generous ~40/page so neither rail
    // starves and they stay level with the center; this section's wire fills behind. touchGrass drains any tail.
    let poured = 0
    while (poured < 40 && (GROW_LANE_L.length || GROW_LANE_R.length)) {
      if (GROW_LANE_L.length) { railDeal(left, GROW_LANE_L.shift()); poured++ }
      if (GROW_LANE_R.length) { railDeal(right, GROW_LANE_R.shift()); poured++ }
    }
    RIGHT.forEach(it => railDeal(right, it)); LEFT_TEXT.forEach(it => railDeal(left, it))
    // AT LEAST ONE TOO SOON PER PAGE (Sum 2026-07-27: "show more too soon, at least one per page") — cycle the
    // NEXT freed crew member onto this page's rail (Betty, Popeye, Sherlock…), dancing too — not just the front's one.
    if (localStorage.getItem('scroll-toosoon') !== 'off' && TS_POOL.length) {
      // DEDUP: cycle to the next crew member NOT yet shown this edition (Sum 2026-07-27: "dedup ALL too soon").
      let p = null, _tries = 0
      while (_tries++ < TS_POOL.length) { tsCur = (tsCur + 1) % TS_POOL.length; const _c = TS_POOL[tsCur]; if (_c && !TS_SHOWN.has(_c.who)) { p = _c; break } }
      if (p) {
        TS_SHOWN.add(p.who)
        const w = document.createElement('div'); w.className = 'sf-widget sf-ts-open'; w.setAttribute('data-tsopen', ''); w.setAttribute('data-tsi', tsCur); w.setAttribute('role', 'button'); w.setAttribute('tabindex', '0'); w.style.cursor = 'pointer'
        w.innerHTML = `<h3><img class="sf-mona" src="toosoon-mona.png" alt="" onerror="this.remove()"> Too Soon</h3><div class="sf-obit"><b>${esc(p.who)}</b><br><span class="dates">${esc(p.dates)}</span>${tsCountdown(p.dates)}<p>${esc(p.body)}</p>${p.vid ? `<video class="sf-obit-pic" src="${esc(p.vid)}" autoplay muted loop playsinline preload="metadata" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:8px;margin-top:10px;display:block" onerror="this.remove()"></video>` : (p.img ? `<img class="sf-obit-pic" src="${esc(p.img)}" alt="" loading="lazy" style="width:100%;border-radius:8px;margin-top:10px;display:block" onerror="this.remove()">` : '')}</div>`
        ;(n % 2 ? right : left).appendChild(w)
      }
    }
    scheduleRebalance()   // re-level the two rails to the center AFTER this page's deal (Sum 2026-07-27: "right still way longer than left" — the rebalance only ran on the first settle, never on the grows)
    pageFoot()
    div.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  // THE FUNNY PAGES (Sum 2026-07-26: "a full center page of ALL comics, not the l/r carousel — all in
  // center big, with the whole crate of obits and classifieds and funnies, all our gags"). the comic
  // strips, Yanker's Cash-or-Death cartoons, and the house jokes fill the CENTER big; the gag furniture
  // (obituaries · too soon · classifieds) rides the rails. the whole humor crate, one page.
  function fillFunnyPage() {
    const comics = (COMICS_ITEMS || []).map(c => Object.assign({ section: 'comics', kind: 'comic', linkout: true }, c))
    const cod = (SEED.cod || []).concat(SHELF.cod || [], customFor('cod')).map(x => Object.assign({ lane: 'cod' }, x))
    const jokes = (SEED.funny || []).concat(SHELF.funny || [], customFor('funny')).map(x => Object.assign({ lane: 'funny' }, x))
    const mix = [], m = Math.max(comics.length, cod.length, jokes.length)
    for (let i = 0; i < m; i++) { if (comics[i]) mix.push(comics[i]); if (cod[i]) mix.push(cod[i]); if (jokes[i]) mix.push(jokes[i]) }   // pictured gags lead, jokes pepper
    const seen = new Set()
    mix.forEach(it => { if (!it) return; const k = laneKey(it); if (seen.has(k)) return; seen.add(k); if (isArt(it)) { if (ART_DEALT.has(it.title)) return; ART_DEALT.add(it.title) } if (it.link) USED.add(it.link); center.appendChild(cell(it, { big: true, drag: true })) })
    // the gag furniture on the rails — the whole crate, past the rotation
    const obitOf = o => { const t = String(o.title || ''); const mm = /^(.*?)\s*·\s*(B\.[\s\S]*)$/.exec(t); return mm ? { who: mm[1].trim(), dates: mm[2].trim(), body: o.body || '' } : { who: o.who || t, dates: o.dates || '', body: o.body || '' } }
    const gags = []
      .concat(OBITS.concat((SHELF.obit || []).map(obitOf), customFor('obit').map(obitOf)).map(o => ({ lane: 'obit', kickOverride: 'OBITUARIES', title: o.who, body: (o.dates ? o.dates + ' · ' : '') + (o.body || '') })))
      .concat(TOOSOON.map(o => ({ lane: 'toosoon', kickOverride: 'TOO SOON', title: o.who, body: (o.dates ? o.dates + ' · ' : '') + (o.body || '') })))
      .concat(CLASSIFIEDS_SEED.concat((SHELF.classified || []).map(c => c.title || c.body || ''), customFor('classified').map(c => c.title || '')).filter(Boolean).map(c => ({ lane: 'classified', kickOverride: 'CLASSIFIEDS', title: String(c) })))
    gags.forEach((g, i) => (i % 2 === 0 ? left : right).appendChild(cell(g, { small: true })))
  }

  // ── PAGES 2 · 3 · 4 (Sum 2026-07-25: "page 2 global theme, page 3 local + whatever you've
  //    touched, untoggled features as ads; page 4 — the colophon"). same pull, minus what the
  //    front already printed. ──
  function classifyPage(n) {
    VIDEO_ITEMS = []; FUNNY_ITEMS = []
    // the GROWING paper stacks the sections, so a story must not repeat what's already on screen —
    // USED (the front + earlier grown pages) is filtered out. town/local are their own sections, rarely
    // on the front, so page 2 stays full of real local even after the dedup (Sum: "page 2 is just fox").
    const pool = dedupe(muteFilter(NEWS_ITEMS.filter(n => !wireBadTitle(n.title)))).filter(x => x.section !== 'video')
    const notUsed = x => !(x.link && USED.has(x.link))
    if (n === 4) { CENTER = pool.filter(notUsed); LEFT_LANES = []; LEFT_TEXT = []; RIGHT = []; return }   // the stern locker sweeps the rest
    // page 2 = THE TOWN (the geo-local pull 'town' + the SLC-style 'local' feeds + national 'us'); page 3 = THE WORLD
    const mine = n === 2 ? pool.filter(x => x.section === 'town' || x.section === 'local' || x.section === 'us' || x.section === 'rag') : pool.filter(x => x.section === 'world' || x.section === 'tech' || x.section === 'good')
    // THE TOWN PAGE LEADS WITH LOCAL (Sum 2026-07-26: "page 2 is just fox, not local at all") — sort
    // town/local ahead of national so the geo-local stories take the CENTER, not just the rails.
    if (n === 2) { const LR = { town: 0, local: 0, rag: 2, us: 3 }; mine.sort((a, b) => ((LR[a.section] == null ? 5 : LR[a.section]) - (LR[b.section] == null ? 5 : LR[b.section])) || ((b.ts || 0) - (a.ts || 0))) }
    const pic = it => !!picSrc(it.img)   // LOWRES retired — a pictured story leads its section page regardless of pixel size (small ones ride as thumbs)
    // PICTURES LEAD 2/3 (Sum 2026-07-26: "ksl and bbc have pictures, why do page 2 and 3 lose them?"). the
    // front's USED-set was eating the pictured stories and leaving the section pages the text-only dregs.
    // now the pictured stories ride their section page even if the front touched one (fresh-first, stable so
    // town still leads); only the TEXT-ONLY stories are USED-filtered, so the rails don't just reprint the front.
    // SECTION PAGES DON'T REPEAT THE FRONT (Sum 2026-07-27: "world literally repeats page 1"). the old rule
    // KEPT every pictured story even when the front already ran it (it only sorted the used ones last) — so the
    // world page, which overlaps the front heavily, reprinted page 1. FIX: FRESH pictured stories lead, then
    // fresh text; used-pictured come back ONLY if the section would otherwise run thin (< 6) — that keeps the
    // center from going blank (the 2026-07-26 fix) AND keeps the town page from blanking on a quiet local wire.
    const freshPic = mine.filter(x => pic(x) && notUsed(x))
    const usedPic = mine.filter(x => pic(x) && !notUsed(x))
    const noPic = mine.filter(x => !pic(x) && notUsed(x))
    let ordered = freshPic.concat(noPic)
    if (ordered.length < 6) ordered = ordered.concat(usedPic)   // starved section → let the pictures back rather than go blank
    // IF THE SECTION RAN DRY, borrow ONLY FRESH news never seen on the front (Sum 2026-07-27: "same article
    // 3 times · town is all world repeats"). NEVER fall back to used stories — a repeat is worse than a short
    // page. the town has no local wire baked yet, so a thin town shows fresh national/world, not the front again.
    if (!ordered.length) ordered = pool.filter(notUsed)
    CENTER = ordered.filter((_, i) => i % 3 !== 2)
    const side = shuffle(ordered.filter((_, i) => i % 3 === 2))
    LEFT_LANES = []
    // EVEN L/R (Sum 2026-07-27: "way more right than left") — split this section's side stories evenly so the two rails stay level
    LEFT_TEXT = side.filter((_, i) => i % 2 === 0)
    RIGHT = side.filter((_, i) => i % 2 === 1)
  }

  // UNTOGGLED FEATURES AS ADS (Sum 2026-07-25: page 3 carries the house's own shelf) — every
  // lane you haven't switched on advertises itself once, honestly. tap → the gear.
  function renderPage() {
    ART_DEALT = new Set()
    PAGE = 1; PAGES_CACHE = {}; USED = new Set(); OPENED = new Set([1])
    curate()   // light this daypart's ~4-per-lane BEFORE the deal reads the prune (stamped — writes once per daypart)
    classify()
    fillCenter(true); fillLeft(); fillNewsreel(); fillRight(true)
    scheduleRebalance()   // LEVEL THE FRONT too (Sum 2026-07-27: "balance is off"). the front was a FIXED deal that
    // never rebalanced — only the grows did. once koan/wei got capped the left fell short with no way to recover;
    // now the front settles to the center height like every other page (once, after images load — not churn).
  }

  // ── THE SET PAPER (Sum 2026-07-25: "it's still changing under my mouse") — a printed paper
  //    does not rearrange while you read it. the vans that arrive after the first real print
  //    COALESCE into one quiet relay; ~3s after the news lands the type is SET and nothing
  //    redeals until the reader asks (settings, reload) or an hour passes (a new edition).
  //    late vans still store their haul — it prints next reading. ──

})()


  window.SFL = {
    laneCards, FUNNIES, OBITS, TOOSOON, tsCountdown, CLASSIFIEDS_SEED, sfNoKey,
    houseAd, comicScroller, funnyPagesNodes, fillLeft, CENTER, RIGHT, LEFT_TEXT,
    LEFT_LANES, VIDEO_ITEMS, FUNNY_ITEMS, PAGE_NAMES, dedupe, muteFilter, classify,
    fillCenter, fillRight, fillNewsreel, fillFunnyPages, pageFoot, renderPSU,
    growPage, fillFunnyPage, classifyPage, renderPage, LOWRES, ART_DEALT, RIGHT_WIDGETS,
    PAGE, PAGES_CACHE, USED, OPENED, DRAGGED, justDragged, cCur, rCur, lCur
  }
// scroll-radio.js — THE PLUG. A newspaper with a soundtrack (Sum 2026-07-22).
//
// A self-contained tuner bean. One persistent <audio> (a JS object — NOT a DOM child,
// so the paper's render loop can't wipe it mid-song, per the dropped-clicks lesson), a
// genre dial of FREE, legal, https internet-radio streams (we TUNE a licensed
// broadcaster the way you'd pipe in local live radio — we host not one note), plus a
