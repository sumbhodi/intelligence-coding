//  — split from scroll.js (coder mapped, Claude couriered 2026-07-27)
;(function () {
  'use strict'
  let NEWS_ITEMS = [], COMICS_ITEMS = [], WEIRD_ITEMS = [], SCRIPTURE_ITEMS = [], HORO = null, ONDAY = null, EDITION_COD = []   // EDITION_COD = Yanker's daily pull, baked into psv-edition.json by the desk pressman (press.js → yanker.js); folds into the Cash-or-Death lane
  // ON THIS DAY (ported from the clock's 'history' lane 2026-07-24 — the audit: the most broadsheet
  // furniture the clock owned that the paper didn't). the paper carries its OWN copy of the proven
  // wikimedia read (standalone-card doctrine — never the clock's runtime). master: scroll-onday.
  async function loadOnDay() {
    try {
      const now = new Date()
      const r = await fetch(`https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/events/${now.getMonth() + 1}/${now.getDate()}`)
      const j = await r.json()
      const ev = (j.events || []).slice(0, 3)   // CHURN KILLED (Sum 2026-07-27): no random shuffle — the first three, stable
      if (ev.length) { ONDAY = ev.map(e => ({ year: e.year, text: e.text, link: (e.pages && e.pages[0] && e.pages[0].content_urls && e.pages[0].content_urls.desktop && e.pages[0].content_urls.desktop.page) || '' })); if (!PRESS_SET) fillLeft() }
    } catch (_) {}
  }
  // THE TOWN WIRE (Sum 2026-07-26: "detect their location, search their local news, turn it on — so
  // local has something to pull from; page 2 is the town"). we read the town the weather already
  // detected (geo-cache) and ask Google News for that place by name — real local headlines for ANY
  // location, no per-city hardcoding. tagged section='town' so classifyPage files them on page 2.
  // each opens in the Portal like any wire story. keyless-friendly (no key, our own mirror relays it).
  // THE CURATED HUBS (Sum 2026-07-26: "use KSL as the curated source for SLC — no cheating, drive it
  // off my real location and our list"). town → the outlet's OWN RSS feed. Google News is blocked for
  // datacenter IPs (the proxy gets a 'Sorry' bot-page), so we pull the real feed and relay it through
  // the proven ladder (psv-mirror → allorigins). KSL verified live. seed list; it GROWS from reader
  // shares later (the harvester). NOT pre-toggled — only fires when your detected town matches a hub.
  const HUBS = {
    'salt lake city': ['https://www.ksl.com/rss/news'],
    'new york': ['https://gothamist.com/feed'], 'new york city': ['https://gothamist.com/feed'],
    'los angeles': ['https://laist.com/index.rss'], 'chicago': ['https://blockclubchicago.org/feed/'],
    'san francisco': ['https://sfstandard.com/feed/'], 'seattle': ['https://www.seattletimes.com/feed/'],
    'london': ['https://www.standard.co.uk/rss'], 'boston': ['https://www.boston.com/feed/'],
  }
  async function proxyGrab(url) {   // the news.js ladder, inline: OUR mirror first, allorigins as the spare tire
    try { const r = await fetch('https://psv-mirror.sumbhodi.workers.dev/?url=' + encodeURIComponent(url)); if (r.ok) { const t = await r.text(); if (t && t.indexOf('<item') >= 0) return t } } catch (_) {}
    const r = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(url)); if (r.ok) return r.text()
    throw new Error('down')
  }
  async function townName() {
    let town = ''
    try { const g = JSON.parse(localStorage.getItem('scroll-geo') || 'null') || JSON.parse(localStorage.getItem('geo-cache') || 'null'); town = (g && (g.town || g.name || g.city || g.label)) || '' } catch (_) {}
    town = String(town).split(',')[0].trim()
    if (town && town.length >= 2) return town
    // SILENT first — IP geolocation, no prompt (Sum 2026-07-26 #1: "populate for everyone"). city-level, keyless.
    try {
      const j = await (await fetch('https://ipwho.is/')).json()
      if (j && j.success && j.city) { town = String(j.city).trim(); try { localStorage.setItem('scroll-geo', JSON.stringify({ town, lat: j.latitude, lon: j.longitude })) } catch (_) {} ; return town }
    } catch (_) {}
    // PRECISE — browser geolocation if permitted (sharpens the town); the browser remembers a decline
    if (!navigator.geolocation) return ''
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 36e5 }))
      const { latitude, longitude } = pos.coords
      const j = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`)).json()
      town = String(j.city || j.locality || j.principalSubdivision || '').trim()
      if (town) { try { localStorage.setItem('scroll-geo', JSON.stringify({ town, lat: latitude, lon: longitude })) } catch (_) {} }
      return town
    } catch (_) { return '' }
  }
  async function loadLocal() {
    // THE TOWN WIRE OBEYS THE TOGGLES (Sum 2026-07-26: "I have KSL toggled off, still shows up" — the
    // town wire ran on your DETECTED location regardless of the local feed chips, a door around the toggle).
    // now: if you set custom feeds and turned OFF every local source, local news doesn't run. factory readers
    // (no custom feeds) still get their town by default. this is the KSL/ABC4/Deseret chips BEING the local switch.
    const feedsRaw = localStorage.getItem('scroll-feeds')
    if (feedsRaw != null) { let f = []; try { f = JSON.parse(feedsRaw) } catch (_) {} if (Array.isArray(f) && !['ksl', 'abc4', 'deseret'].some(id => f.includes(id))) return }
    const town = await townName()
    if (!town || town.length < 2) return
    const hub = HUBS[town.toLowerCase()]
    if (!hub) return   // not a curated town yet — page 2 runs on the national US wire (the harvester grows the list)
    // fetch only the hub sources the reader left ON (KSL off but ABC4 on = ABC4 only, not the whole hub)
    const onId = (() => { if (feedsRaw == null) return null; let f = []; try { f = JSON.parse(feedsRaw) } catch (_) {} return Array.isArray(f) ? f : [] })()
    const hubOn = onId ? hub.filter(url => { const h = (url.split('/')[2] || '').replace(/^www\./, '').split('.')[0]; return onId.includes(h) }) : hub
    if (!hubOn.length) return
    const out = []
    await Promise.allSettled(hubOn.map(async url => {
      try {
        const xml = await proxyGrab(url)
        const doc = new DOMParser().parseFromString(xml, 'text/xml')
        let host = 'local'; try { host = new URL(url).host.replace(/^www\./, '') } catch (_) {}
        const srcName = host.split('.')[0].toUpperCase()   // ksl.com → KSL (the recognizable source Sum wants)
        Array.from(doc.querySelectorAll('item')).slice(0, 16).forEach(it => {
          const g2 = t => (it.querySelector(t) && it.querySelector(t).textContent) || ''
          const title = g2('title').trim(), link = g2('link').trim()
          if (!title || !link || wireBadTitle(title)) return
          let img = '', best = 0
          // KSL ships BIG images (responsive_story_lg) but via media:content — the old enclosure+<img> scan
          // missed them (Sum 2026-07-26: KSL had pics, page went text). match the main wire's extraction:
          // widest media:content/thumbnail first, then enclosure, then an <img> in the description.
          ;['thumbnail', 'content'].forEach(tag => Array.from(it.getElementsByTagNameNS('*', tag)).forEach(m => { const u = (m.getAttribute && (m.getAttribute('url') || m.getAttribute('href'))) || ''; const w = parseInt(m.getAttribute('width'), 10) || 1; if (u && /\.(jpe?g|png|webp)/i.test(u) && w >= best) { img = u; best = w } }))
          const enc = it.querySelector('enclosure'); if (!img && enc && /image/i.test(enc.getAttribute('type') || '')) img = enc.getAttribute('url') || ''
          if (!img) { const m = /<img[^>]+src=['"]([^'"]+)['"]/i.exec(g2('description') || ''); if (m && !/pixel|1x1|track/i.test(m[1])) img = m[1] }
          out.push({ title, link, desc: g2('description').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300), img, src: srcName, section: 'town', ts: Date.parse(g2('pubDate')) || Date.now() })
        })
      } catch (_) {}
    }))
    if (out.length) { NEWS_ITEMS = NEWS_ITEMS.concat(out); PAGES_CACHE = {}; if (!PRESS_SET) pressRun() }   // the town wire joins the pool; it prints when the front settles, and grows in when the reader turns to THE TOWN. a grown reader is NOT yanked back to the top (Sum 2026-07-26: pages open below, they don't replace)
  }
  // THE POST-LOAD REBALANCE (Sum 2026-07-26: "right overshoots on psv, short on porthole") — the
  // sync height-balance measures BEFORE the center's tall images load, so the estimate is off. once
  // they settle (~850ms), re-measure and true up the RIGHT rail: TRIM a rail that ran past the center
  // (its tail is below the fold — not churn), GROW one that fell short. append/trim only; center untouched.
  let ART_ITEMS = [], TS_PIECE = null, TS_POOL = [], tsCur = 0, TS_SHOWN = new Set()   // the Too Soon crew + which one's up + who's ALREADY shown (dedup — each crew member appears ONCE, Sum 2026-07-27: "dedup sherlock"); each PAGE cycles the next unshown
  // the studio reads today's hanging works from here — title + source, prunable piece by piece
  function publishHanging(items) { try { localStorage.setItem('scroll-canvas-hanging', JSON.stringify(items.map(a => ({ t: a.title, s: a.src || (a.by === '$1B' ? 'the museum' : a.by) || 'the museum' })))) } catch (_) {} }
  async function loadArt() {
    if (localStorage.getItem('scroll-canvas') === 'off') { ART_ITEMS = []; publishHanging([]); return }
    const musOn2 = m => { try { const raw = localStorage.getItem('scroll-canvas-museums'); if (raw == null) return true; const a = JSON.parse(raw); return !Array.isArray(a) || a.includes(m) } catch (_) { return true } }
    try {
      // THE TASTE (Sum 2026-07-25): rotate a curated shelf — the free giants. the API's own
      // is_public_domain flag carries the law (incl. the US pre-1931 rule), so early Picasso/O'Keeffe
      // arrive exactly when legal. Escher 2043 · Picasso 2044 · O'Keeffe 2057 · Dalí 2060 — the list
      // grows itself as the commons does.
      // the curated roster (Sum 2026-07-25: Mondrian + the masters + later movements, crafts
      // merged) — ids ARE the search queries AND the settings chip ids. the PD flag stays the law.
      const ARTISTS = ['Van Gogh', 'Monet', 'Rembrandt', 'Vermeer', 'Caravaggio', 'Goya', 'Dürer',
        'Botticelli', 'Bruegel', 'Hokusai', 'Klimt', 'Schiele', 'Mucha', 'William Morris', 'Turner',
        'Michelangelo', 'Leonardo da Vinci', 'Frank Lloyd Wright', "Georgia O'Keeffe", 'Picasso',
        'Cézanne', 'Degas', 'whistler', 'Mondrian', 'Kandinsky', 'Paul Klee']
      const MOVEMENTS = ['art nouveau', 'Impressionism', 'Expressionism', 'Cubism', 'abstract', 'Surrealism', 'De Stijl', 'architecture']
      const PERIODS = ['Renaissance', 'Baroque', 'Romanticism', 'old masters']
      const TASTE = ARTISTS.concat(MOVEMENTS, PERIODS)
      const day = Math.floor(Date.now() / 864e5)
      // the taste chips gate the rotation (the gallery studio, grunt v1) — chip ids are these queries verbatim
      let tOn = null; try { const raw = localStorage.getItem('scroll-canvas-taste'); if (raw != null) tOn = JSON.parse(raw) } catch (_) {}
      const pool = (Array.isArray(tOn) && tOn.length) ? TASTE.filter(t => tOn.includes(t)) : TASTE
      const q2 = pool[day % pool.length]
      // THE MUSEUMS (Sum 2026-07-25: "too many vases — search more museums"): AIC + the Cleveland
      // Museum of Art (CC0, one call, painting-deep) fetch in parallel; a PAINTY preference favors
      // paintings/prints/drawings over the decorative-arts vases unless the day runs dry.
      const mapAic = a => ({
        title: a.title || 'Untitled',
        body: [(a.artist_display || '').split('\n')[0], a.date_display, a.medium_display, a.place_of_origin]
          .filter(Boolean).join(' · ') + (a.credit_line ? ' — ' + a.credit_line : ''),
        img: 'https://www.artic.edu/iiif/2/' + a.image_id + '/full/843,/0/default.jpg',
        link: 'https://www.artic.edu/artworks/' + a.id, src: 'Art Institute of Chicago', linkout: true,
        section: 'art', kickOverride: 'THE DAILY CANVAS · from the wires', ts: Date.now(),
        _painty: /paint|print|drawing|watercolor|pastel|photograph|sculpt|relief|bronze|marble|statue|figure/i.test(a.artwork_type_title || ''),   // fine art incl. SCULPTURE (Sum wants more); vases/coins/textiles/furniture fall out
      })
      const mapCle = a => ({
        title: a.title || 'Untitled',
        body: [(((a.creators || [])[0] || {}).description), a.creation_date, a.technique].filter(Boolean).join(' · '),
        img: a.images.web.url, link: a.url || '', src: 'Cleveland Museum of Art', linkout: true,
        section: 'art', kickOverride: 'THE DAILY CANVAS · from the wires', ts: Date.now(),
        _painty: /painting|print|drawing|watercolor|sculpt|relief|bronze|marble|statue/i.test(a.type || ''),
      })
      const jobs = []
      if (musOn2('aic')) jobs.push(grabJSON('https://api.artic.edu/api/v1/artworks/search?q=' + encodeURIComponent(q2) + '&query[term][is_public_domain]=true&limit=12&fields=id,title,artist_display,date_display,medium_display,place_of_origin,credit_line,image_id,is_public_domain,artwork_type_title')
        .then(r => ((r && r.data) || []).filter(a => a.is_public_domain && a.image_id).map(mapAic)))
      if (musOn2('cleveland')) jobs.push(grabJSON('https://openaccess-api.clevelandart.org/api/artworks/?q=' + encodeURIComponent(q2) + '&cc0=1&has_image=1&limit=12')
        .then(r => ((r && r.data) || []).filter(a => a.images && a.images.web && a.images.web.url).map(mapCle)))
      const hauls = []
      ;(await Promise.allSettled(jobs)).forEach(r2 => { if (r2.status === 'fulfilled' && Array.isArray(r2.value)) hauls.push.apply(hauls, r2.value) })
      // FINE ART ONLY (Sum 2026-07-27: "still too many things not art from the museum api"). the old rule
      // fell back to the RAW haul whenever fewer than 3 paintings landed — which let the decorative-arts
      // vases/coins/textiles/furniture in. now: show the art-typed works (paintings·prints·drawings·SCULPTURE),
      // and fall back to the raw haul only if a day returns NO art-typed work at all, so the canvas is never blank.
      const arty = hauls.filter(x => x._painty)
      // LEAD THE FRONT WITH THE FOUNDER'S MOVING WALL (Sum 2026-07-27: "I want the pier on the front page,
      // animated" · "the moving ones can all be on the first page"). the $1B pieces that MOVE (the pier's SVG
      // breath, the crew's video) hang FIRST in the daily canvas, then the wire museum works. so the pier
      // breathes at the top of page 1, Willie and Betty dance beside it — exactly the Daily-Prophet front.
      // SUM 2026-07-27: "pier is the ONLY daily canvas I see." the AIC/CMA wire gets blocked from datacenter
      // IPs, so `arty` came back empty and the canvas was just the pier. FIX: lead with the founder's WHOLE
      // wall — the moving piece(s) first, then his own stills (all ship card-relative, so they ALWAYS load) —
      // then the live wire, and if the wire is dry, the seeded masters keep it full. Never "just the pier" again.
      const own1B = (SEED.art || []).filter(a => a.by === '$1B')
      const moving1B = own1B.filter(a => a.embed || a.vid)
      const still1B = own1B.filter(a => !(a.embed || a.vid))
      const masters = (SEED.art || []).filter(a => a.by && a.by !== '$1B')   // Mona · Hokusai · Klimt… the classics load client-side from Wikimedia even when the API wire is blocked
      const wire = shuffle(arty)
      // ALL of the founder's wall hangs (Sum 2026-07-27: "my cargo ship / fall foliage / grand canyon panorama
      // not showing"). the old slice(0,4) dropped half his stills at random — now every $1B piece is in, in
      // order, so the ship·autumn·canyon·basin all hang; the wire and masters fill in behind.
      ART_ITEMS = moving1B.concat(still1B, wire.slice(0, 4), wire.length < 2 ? shuffle(masters).slice(0, 4) : [])
      // THE SKY (Sum: "art, science, natural history") — NASA's open library hangs one photo of the universe a day
      if (musOn2('nasa')) try {
        const SKY = ['nebula', 'galaxy', 'earth from orbit', 'the moon', 'mars', 'saturn', 'aurora', 'jupiter']
        const n = await grabJSON('https://images-api.nasa.gov/search?q=' + encodeURIComponent(SKY[day % SKY.length]) + '&media_type=image&page_size=10')
        // hang the SKY, not the office party (Sum 2026-07-26: "remove Mars Celebration from daily canvas" —
        // q=mars returned a town festival in Mars, Pennsylvania). skip images that are clearly events/people.
        const notSky = s => /celebrat|festival|ceremon|visit|crowd|\bevent\b|employee|administrator|meeting|conference|award|anniversary|\bteam\b|group photo|pennsylvania|ribbon|booth|expo|parade|volunteer|students?\b|children|family|festiv/i.test(s)
        const cand = (((n || {}).collection || {}).items || []).filter(x => x.links && x.links[0] && x.links[0].href && x.data && x.data[0] && !notSky((x.data[0].title || '') + ' ' + (x.data[0].description || '')))
        const sky = cand.length ? cand[day % cand.length] : null
        if (sky) ART_ITEMS.push({
          title: sky.data[0].title || 'the sky above', body: String(sky.data[0].description || '').replace(/<[^>]*>/g, ' ').slice(0, 220),
          img: sky.links[0].href, link: 'https://images.nasa.gov/details/' + encodeURIComponent(sky.data[0].nasa_id || ''),
          src: 'NASA', linkout: true, section: 'art', kickOverride: 'THE DAILY CANVAS · the sky above', ts: Date.now(),
        })
      } catch (_) {}
      // (the hanging committee RETIRED 2026-07-25 — favorites live as COLLECTION seed pieces
      // now, individually prunable in the art lane's studio card. the wires only propose.)
      // the knife cuts here too — every hanging work is prunable by title in the studio
      const coff = pruneOff('canvas')
      // ($1B's wall now lives in SEED.art with by:'$1B' — first-class collection pieces like the masters.
      // no render-time push anymore; the collection studio lists them under $1B and the paper prints them.
      // attempt #6, the one that hits the RIGHT list — see memory oz-daily-canvas-two-studios.)
      ART_ITEMS = ART_ITEMS.filter(a => coff.indexOf(laneKey({ title: a.title })) < 0)
      // PUBLISH THE WHOLE MUSEUM to the studio (Sum 2026-07-27: "Mona Lisa, Starry Night, the Wave, and many
      // others have no toggle here"). the studio must list the FULL collection to curate — every SEED.art piece
      // (his $1B wall + all the masters) PLUS today's wire proposals — not just the daily rotation. include the
      // pruned ones too (they show unchecked). the PAPER still weaves the rotated ART_ITEMS above; this is the
      // curation roster only.
      const roster = (SEED.art || []).concat(arty || [], ART_ITEMS.filter(a => a.src === 'NASA')), rseen = new Set()
      publishHanging(roster.filter(a => { const k = laneKey({ title: a.title }); if (!k || rseen.has(k)) return false; rseen.add(k); return true }))
      pressRun()
    } catch (e) { ART_ITEMS = [] }
  }
  // a wire item whose TITLE is a raw URL is a malformed RSS entry (Sum 2026-07-26: the In Brief error
  // — an Al Jazeera item titled "https://drive.google.com/…"). drop it before it prints. same family
  // as the Portal's image-URL-as-text bug: a link is not a headline.
  async function loadShelf() {
    const d = await grabJSON('psv-shelf.json')
    if (!Array.isArray(d)) return
    // the desk speaks in plurals sometimes ("quotes", "jokes") — normalize to the PAPER's lane names,
    // or a pushed piece lands on a shelf no lane reads (the silent-miss bug, found 2026-07-24). and
    // KEEP the link — a pushed video piece ('▶ title' + youtube link) plays inline in the card on web.
    const ALIAS = { quotes: 'quote', jokes: 'funny', joke: 'funny', koans: 'koan', facts: 'fact', poems: 'poem', obits: 'obit', ads: 'ad', classifieds: 'classified', advice: 'advice', recipes: 'recipe', lessons: 'lesson' }
    const m = {}
    d.forEach(p => { let lane = (p && p.lane) || 'found'; lane = ALIAS[lane] || lane; if (!m[lane]) m[lane] = []; m[lane].push({ title: p.title || '', body: p.body || '', img: p.img || '', link: p.link || '', by: p.by || '' }) })
    SHELF = m; pressRun()
  }
  function loadAll() {
    if (!window.SF_NEWS) return
    loadShelf()
    loadArt()
    // ── THE PRINTED EDITION (Sum 2026-07-25: "pull the api once an hour, rotate in the new with
    //    fresh pics, store it, so our paper just loads"). within the hour: print INSTANTLY from
    //    the stored copy — no fetch, no waiting curtain. the hour passed, or the sources changed:
    //    the vans go out, and the fresh print is stored for next open. hand-rolls stay live —
    //    they're standing furniture with their own hourly rotations. ──
    // STEP 1 of the press (Sum 2026-07-25, "123 go"): prefer the PRINTED edition from the edge —
    // psv-edition.json, published by the desk pressman (step 2) through the psv-shelf seam. only
    // factory-wire readers ride it (custom feeds send their own vans). 404s gracefully until the
    // pressman exists. schema: { ts, meal?, news[], comics[], weird[] } — items may carry tags
    // { lean, uplift, density } once the Dria protocol scores the pull (step 3).
    const factoryWires = localStorage.getItem('scroll-feeds') == null
    // THE PRINTED EDITION MUST OBEY THE TOGGLES (Sum 2026-07-26: "fox off everywhere, still getting fox").
    // the pressman presses the factory set (incl. fox); a reader who turned fox off would still see it ride
    // in on the printed/cached edition. so filter the edition by the reader's ACTUAL on-feed names before it
    // prints — the live wire is already pre-filtered by sources(); this brings the cache into line with it.
    const onFeedNames = () => { try { return new Set((window.SF_NEWS.sources() || []).map(s => s.name)) } catch (_) { return null } }
    const edFilter = list => { const n = onFeedNames(); if (!Array.isArray(list) || !n || !n.size) return list || []; const f = list.filter(it => !it || !it.src || n.has(it.src)); return f.length ? f : list }   // NEVER blackout (Sum 2026-07-26: "no news again") — if the filter would empty the edition (a name mismatch), keep the unfiltered list; slightly-off news beats none, and the fresh pull corrects it
    // ── THE STATIC EDITION — NO LIVE WIRE (Sum 2026-07-27: "no live — they never worked, they always broke
    //    things. why is anything wire-dependent AT ALL?"). the live news/comics/weird/town vans are GONE. the
    //    paper renders the desk's BAKED edition (psv-edition.json) or the last one it cached — and fetches NOTHING
    //    from the news wire. those wires 403 from Cloudflare's datacenter IP and re-rendered the rail on every
    //    blocked retry (the churn Sum kept hitting). the DESK (Sum's residential Mac) bakes editions — including
    //    the local town news it can actually reach — and that baked file is the one thing that changes the paper. ──
    const cacheOnly = () => {   // no edition on the edge → fall back to the last one we cached; still zero fetch
      let ED = null; try { ED = JSON.parse(localStorage.getItem('sf-edition') || 'null') } catch (_) {}
      if (ED && ED.news && ED.news.length) { NEWS_ITEMS = edFilter(ED.news); COMICS_ITEMS = ED.comics || []; WEIRD_ITEMS = ED.weird || [] }
      renderPage(); pressPrime()
      if (typeof raiseCurtain === 'function') raiseCurtain()
    }
    // THE BAKED EDITION IS THE PAPER — it holds until the desk bakes + deploys a fresh one (a printed paper does
    // not rewrite itself). no expiry, no wire, no churn. cache it so a later offline open still prints something.
    if (factoryWires) {
      fetch('psv-edition.json').then(r => r.ok ? r.json() : null).then(ed => {
        if (ed && ed.news && ed.news.length) {
          NEWS_ITEMS = edFilter(ed.news)
          if (ed.comics && ed.comics.length) COMICS_ITEMS = ed.comics
          if (ed.weird && ed.weird.length) WEIRD_ITEMS = ed.weird
          EDITION_COD = (ed.cod || []).filter(c => c && c.body).map(c => ({ title: c.title || 'The Daily Pull', body: c.body, by: c.by || 'Yanker' }))   // Yanker's daily pull → the Cash-or-Death lane
          try { localStorage.setItem('sf-edition', JSON.stringify({ ts: Date.now(), news: NEWS_ITEMS.slice(0, 150), comics: COMICS_ITEMS.slice(0, 40), weird: WEIRD_ITEMS.slice(0, 40) })) } catch (_) {}
          renderPage(); pressPrime()
          if (typeof raiseCurtain === 'function') raiseCurtain()
        } else cacheOnly()
      }).catch(cacheOnly)
    } else cacheOnly()
    // the DATED WIDGETS stay — they show TODAY, not the news wire that broke: today's stars + on-this-day, each
    // behind its own toggle (weather runs from init). none of these churn the curated paper; scripture now comes
    // from the baked canon (37 KJV verses + every tradition), never a live pull.
    if (localStorage.getItem('scroll-horo') !== 'off') window.SF_NEWS.loadHoroscope().then(h => { if (h) { HORO = h; if (!PRESS_SET) fillLeft() } }).catch(() => {})
    if (localStorage.getItem('scroll-onday') !== 'off') loadOnDay()
  }
  // ── the WEATHER EAR — the PSV carries its OWN copy of the clock's proven open-meteo read (Sum 2026-07-22:
  //    "don't lean on clock, copy what works" — a standalone card owns its weather; it never calls the clock's
  //    runtime). the shared 'geo-cache' bus gives the town. WX maps copied verbatim from shell/almanac.js so the
  //    words match the rest of the app. master switch (scroll-wx) + per-readout toggles (scroll-wx-on). ──
  const WX_DESC = { 0:'Clear',1:'Mostly Clear',2:'Partly Cloudy',3:'Overcast',45:'Foggy',48:'Icy Fog',51:'Light Drizzle',53:'Drizzle',55:'Heavy Drizzle',61:'Light Rain',63:'Rain',65:'Heavy Rain',71:'Light Snow',73:'Snow',75:'Heavy Snow',80:'Showers',81:'Rain Showers',82:'Violent Showers',95:'Thunderstorm',96:'Thunderstorm',99:'Thunderstorm' }
  // weather glyphs, DRAWN — the last emoji off the paper's surface (Sum's no-emoji doctrine;
  // an svg crosses the native line, a codepoint gambles). monochrome, currentColor → theme.
  const WX_SVG = {
    sun:    '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M19.8 4.2l-2.1 2.1M6.3 17.7l-2.1 2.1"/></g></svg>',
    partly: '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="7.8" r="3.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M8.5 1.6v1.9M1.6 7.8h1.9M3.7 3l1.3 1.3M13.3 3l-1.3 1.3"/></g><path fill="currentColor" d="M8.9 20.4a4.2 4.2 0 0 1-.5-8.36A5.5 5.5 0 0 1 18.8 11.3 3.7 3.7 0 0 1 18.4 20.4H8.9z"/></svg>',
    cloud:  '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M6.6 19a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 8.4 4.1 4.1 0 0 1 17.6 19H6.6z"/></svg>',
    fog:    '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8.5h13M3 12.5h18M6 16.5h13M4 20.5h9"/></svg>',
    rain:   '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 15.2a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.6 4.1 4.1 0 0 1 17.6 15.2H6.6z"/><g stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 17.8l-1.2 3M12 17.8l-1.2 3M16 17.8l-1.2 3"/></g></svg>',
    snow:   '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 15.2a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.6 4.1 4.1 0 0 1 17.6 15.2H6.6z"/><g fill="currentColor"><circle cx="8" cy="19.4" r="1.15"/><circle cx="12" cy="20.9" r="1.15"/><circle cx="16" cy="19.4" r="1.15"/></g></svg>',
    storm:  '<svg class="wxg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 14.8a4.6 4.6 0 0 1-.5-9.17A6.1 6.1 0 0 1 17.9 4.2 4.1 4.1 0 0 1 17.6 14.8H6.6z"/><path fill="currentColor" d="M12.7 15.2l-3.4 4.4H12l-1 3.4 4.4-5.2H12.5l1.1-2.4z"/></svg>',
  }
  const WX_KEY = c => (c === 0 || c === 1) ? 'sun' : c === 2 ? 'partly' : c === 3 ? 'cloud'
    : (c === 45 || c === 48) ? 'fog' : (c >= 71 && c <= 75) ? 'snow' : (c >= 95) ? 'storm'
    : ((c >= 51 && c <= 65) || (c >= 80 && c <= 82)) ? 'rain' : 'cloud'
  const wxSvg = c => WX_SVG[WX_KEY(c)] || WX_SVG.cloud
  const WX_READOUTS = ['temp', 'sky', 'low', 'sunset']   // the toggleable readouts; scroll-wx-on picks which show
  function wxOn() { try { const v = JSON.parse(localStorage.getItem('scroll-wx-on') || 'null'); return Array.isArray(v) ? v : WX_READOUTS.slice() } catch (_) { return WX_READOUTS.slice() } }
  async function grabJSON(u) {
    // an 8s abort so a hung network degrades to "weather offline" instead of a stuck "reading the sky…"
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000)
      try { const r = await fetch(u, { signal: ctl.signal }); if (r.ok) return await r.json() } finally { clearTimeout(to) }
    } catch (_) {}
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)   // the metal — no CORS
    if (c && c.invoke) { try { const t = await c.invoke('fetch_page', { url: u }); if (t) return JSON.parse(t) } catch (_) {} }
    return null
  }
  async function weather() {
    const ear = $('#sf-wx'), loc = $('#sf-wx-loc'), now = $('#sf-wx-now')
    if (!ear) return
    if (localStorage.getItem('scroll-wx') === 'off') { ear.style.display = 'none'; return }   // master switch
    ear.style.display = ''
    let g = null; try { g = JSON.parse(localStorage.getItem('scroll-geo') || 'null') || JSON.parse(localStorage.getItem('geo-cache') || 'null') } catch (_) {}   // the PSV's OWN town first (Sum 2026-07-22), then the clock's shared geo
    const city = (g && g.city) || 'Salt Lake City'
    const lat = (g && g.lat != null) ? g.lat : 40.72, lon = (g && g.lon != null) ? g.lon : -111.9
    if (loc) loc.textContent = 'weather · ' + city
    const d = await grabJSON('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,weathercode,cloud_cover,surface_pressure,visibility,windspeed_10m,winddirection_10m,wind_gusts_10m,precipitation_probability,is_day,snow_depth,uv_index' +
      '&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,uv_index_max&forecast_days=10&timezone=auto&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch')
    if (!d || !d.current) { if (now) now.innerHTML = '<b>—°</b> · weather offline'; return }
    const c = d.current, dy = d.daily || {}
    const hm = iso => { try { return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) } catch (_) { return null } }
    let dayLen = null; try { if (dy.sunrise && dy.sunset) { const ms = new Date(dy.sunset[0]) - new Date(dy.sunrise[0]); if (ms > 0) dayLen = Math.floor(ms / 3600000) + 'h ' + Math.round((ms % 3600000) / 60000) + 'm' } } catch (_) {}
    // UV peaks at solar noon — the midpoint of sunrise/sunset (no hourly fetch needed for the time)
    let uvPeakHour = null; try { if (dy.sunrise && dy.sunset) uvPeakHour = hm(new Date((new Date(dy.sunrise[0]).getTime() + new Date(dy.sunset[0]).getTime()) / 2)) } catch (_) {}
    // the FULL instrument read (Sum 2026-07-24: "everything from clock") — WXNOW carries every field the
    // ported catalog (scroll-wx-cards.js) reads; snow is meters→inches; the air tiles fill in from airQuality().
    WXNOW = {
      city, code: c.weathercode, temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m,
      dewpoint: c.dew_point_2m, cloudcover: c.cloud_cover, pressure: c.surface_pressure, visibility: c.visibility,
      wind: c.windspeed_10m, windDir: c.winddirection_10m, windGusts: c.wind_gusts_10m, rain: c.precipitation_probability,
      isDay: c.is_day, snowNow: c.snow_depth != null ? c.snow_depth * 39.37 : null,
      uv: (c.uv_index != null ? c.uv_index : (dy.uv_index_max ? dy.uv_index_max[0] : null)),
      uvPeakVal: dy.uv_index_max ? dy.uv_index_max[0] : null, uvPeakHour,
      precipSum: dy.precipitation_sum ? dy.precipitation_sum[0] : null,
      sunrise: dy.sunrise ? hm(dy.sunrise[0]) : null, sunset: dy.sunset ? hm(dy.sunset[0]) : null, dayLen,
      hi: dy.temperature_2m_max ? dy.temperature_2m_max[0] : null, lo: dy.temperature_2m_min ? dy.temperature_2m_min[0] : null,
    }
    // the SLIM EAR (Sum 2026-07-24): lead with feels-like — the number people live by — then current + sky
    const on = wxOn(), code = c.weathercode, bits = []
    if (c.apparent_temperature != null) bits.push('<b>feels ' + Math.round(c.apparent_temperature) + '°</b>')
    if (on.includes('temp')) bits.push(Math.round(c.temperature_2m) + '° now')
    if (on.includes('sky')) bits.push(wxSvg(code) + ' ' + (WX_DESC[code] || '').toLowerCase())
    if (now) now.innerHTML = bits.join(' · ') || '<b>—°</b>'
    LAST_DAILY = dy; renderForecast(); renderWxPage()
    airQuality(lat, lon); lunar(lat, lon)
  }
  // the moon read — open-meteo has no moon times, so (like the clock) ask the US Naval Observatory. non-
  // blocking; fills WXNOW.moonRise/moonSet → the lunar tile appears once it lands (Sum 2026-07-24).
  async function lunar(lat, lon) {
    try {
      const n = new Date(), date = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'), tz = -(n.getTimezoneOffset() / 60)
      const d = await grabJSON('https://aa.usno.navy.mil/api/rstt/oneday?date=' + date + '&coords=' + lat + ',' + lon + '&tz=' + tz)
      const md = d && d.properties && d.properties.data && d.properties.data.moondata
      if (!Array.isArray(md) || !WXNOW) return
      const to12 = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); if (!m) return t || null; let h = +m[1]; const ap = h < 12 ? 'AM' : 'PM'; h = h % 12 || 12; return h + ':' + m[2] + ' ' + ap }
      const find = ph => { const e = md.find(x => x.phen === ph); return e ? to12(e.time) : null }
      WXNOW.moonRise = find('Rise'); WXNOW.moonSet = find('Set')
      renderWxPage()
    } catch (_) {}
  }
  // the air read — a second, non-blocking open-meteo call (Sum: "everything from clock" = AQI · PM · ozone ·
  // dust too). fills WXNOW's air fields, then re-renders The Sky so those tiles appear once the read lands.
  async function airQuality(lat, lon) {
    const a = await grabJSON('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + lat + '&longitude=' + lon + '&current=us_aqi,european_aqi,pm2_5,pm10,ozone,dust&timezone=auto')
    if (!a || !a.current || !WXNOW) return
    const q = a.current
    Object.assign(WXNOW, { aqi: q.us_aqi, aqiEU: q.european_aqi, pm25: q.pm2_5, pm10: q.pm10, ozone: q.ozone, dust: q.dust })
    renderWxPage()
  }
  // ── THE SKY — the weather PAGE (Sum 2026-07-24: "everything from clock"). the FULL instrument set is
  //    ported in scroll-wx-cards.js (window.SF_WX) — value + rich detail + teaching, exactly the clock's.
  //    icons follow the skin: OUR pngs on oz/unicorn, drawn glyphs on corp/clinical. click a tile → its
  //    detail (rows + prose + tutorial) opens below. scrolls with the paper. toggle scroll-wx-page. ──
  let WXNOW = null
  // THE LITTLE CARD (Sum 2026-07-24: "little cards that pop up and disappear, not page-wide bars
  // you can't scan — value right by name"). one popover, anchored to what you tapped; tap again,
  // tap elsewhere, or Escape — it's gone. every sky tile and every forecast day speaks through it.
  function wxPop(container, anchor, html, key) {
    const oldPop = container.querySelector('.wx-pop')
    const same = oldPop && oldPop.dataset.k === key
    if (oldPop) oldPop.remove()
    if (same) return
    const pop = document.createElement('div'); pop.className = 'wx-pop'; pop.dataset.k = key
    pop.innerHTML = html
    container.style.position = 'relative'
    container.appendChild(pop)
    const cr = container.getBoundingClientRect(), ar = anchor.getBoundingClientRect()
    const w = Math.min(330, container.clientWidth - 16)
    pop.style.width = w + 'px'
    pop.style.left = Math.max(8, Math.min(ar.left - cr.left, container.clientWidth - w - 8)) + 'px'
    pop.style.top = (ar.bottom - cr.top + 8) + 'px'
    const closer = e => { if (!pop.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) { pop.remove(); document.removeEventListener('click', closer, true); document.removeEventListener('keydown', esc2, true) } }
    const esc2 = e => { if (e.key === 'Escape') { pop.remove(); document.removeEventListener('click', closer, true); document.removeEventListener('keydown', esc2, true) } }
    setTimeout(() => { document.addEventListener('click', closer, true); document.addEventListener('keydown', esc2, true) }, 0)
  }
  function renderWxPage() {
    const el = $('#sf-wxpage'); if (!el) return
    if (localStorage.getItem('scroll-wx-page') === 'off' || localStorage.getItem('scroll-wx') === 'off' || !WXNOW || !window.SF_WX) { el.hidden = true; el.innerHTML = ''; return }
    const W = window.SF_WX
    const cards = W.list(WXNOW).map(w => {
      const cd = W.card(w, WXNOW); if (!cd) return ''
      const plain = String(cd.value).replace(/<[^>]+>/g, '')
      return `<button class="sf-wxc" data-wxw="${w}" aria-label="${esc(plain + ' — ' + cd.label)}"><span class="sf-wxc-ic">${W.icon(w, WXNOW)}</span><span class="sf-wxc-big">${cd.value}</span><span class="sf-wxc-lab">${esc(cd.label)}</span></button>`
    }).join('')
    el.innerHTML = `<div class="sf-wxpage-head"><b>The Sky</b> · ${esc(WXNOW.city)}<span class="sf-wxpage-radar" role="button" tabindex="0">radar + nowcast →</span></div>
      <div class="sf-wxc-row">${cards}</div>`
    el.hidden = false
    el.querySelectorAll('.sf-wxc').forEach(b => b.addEventListener('click', () => {
      el.querySelectorAll('.sf-wxc').forEach(x => x.classList.remove('on'))
      const cd = window.SF_WX.card(b.dataset.wxw, WXNOW) || {}
      // trusted content — cd.detail/tutorial are our own derived strings, never user input
      let h = ''
      if (cd.detail) h += '<div class="sf-wxc-rows">' + cd.detail + '</div>'
      if (cd.prose) h += '<p class="sf-wxc-prose">' + esc(cd.prose) + '</p>'
      if (cd.tutorial && cd.tutorial.length) h += '<ul class="sf-wxc-tut">' + cd.tutorial.map(t => '<li>' + t + '</li>').join('') + '</ul>'
      wxPop(el, b, h, b.dataset.wxw)
      if (el.querySelector('.wx-pop')) b.classList.add('on')
    }))
    const rd = el.querySelector('.sf-wxpage-radar'); if (rd) rd.addEventListener('click', () => { if (window.SF_RADAR) window.SF_RADAR.open() })
  }
  // ── the multi-day forecast strip (Sum 2026-07-22: "3–10 day dropdown, toggle on") — a top banner; the
  //    data rides the same one weather() call. toggle scroll-forecast, count scroll-forecast-days (3–10). ──
  let LAST_DAILY = null
  function renderForecast() {
    const el = $('#sf-forecast'); if (!el) return
    const daily = LAST_DAILY
    if (localStorage.getItem('scroll-forecast') === 'off' || !daily || !daily.time) { el.hidden = true; el.innerHTML = ''; return }   // ON by default (Sum 2026-07-25: 'fetches fast enough')
    let n = parseInt(localStorage.getItem('scroll-forecast-days') || '10', 10); if (!(n >= 3 && n <= 10)) n = 10
    n = Math.min(n, daily.time.length)
    let out = ''
    for (let i = 0; i < n; i++) {
      const dt = new Date(daily.time[i] + 'T12:00'), wd = i === 0 ? 'Today' : dt.toLocaleDateString(undefined, { weekday: 'short' })
      const code = daily.weathercode ? daily.weathercode[i] : 0
      const prob = daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : null
      const ic = (window.SF_WX && window.SF_WX.condIcon) ? window.SF_WX.condIcon(code, prob) : wxSvg(code)   // OUR decile png on oz/unicorn (Sum: "our png for the daily"), glyph on corp/clinical
      const hi = daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[i]) + '°' : ''
      const lo = daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[i]) + '°' : ''
      out += `<button type="button" class="sf-fc-day" data-fci="${i}" aria-label="${esc(wd)} details"><span class="sf-fc-wd">${esc(wd)}</span><span class="sf-fc-ic">${ic}</span><span class="sf-fc-hi">${hi}</span><span class="sf-fc-lo">${lo}</span></button>`
    }
    el.innerHTML = `<div class="sf-fc-label">the week ahead</div><div class="sf-fc-days">${out}</div>`
    el.hidden = false
    // tap a day → its little card (Sum: "add little card for details on each day of the multi-day")
    const hm = t => { try { return new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) } catch (_) { return '' } }
    const pr = (l2, v) => (v == null || v === '' ? '' : `<div class="wx-detail-row"><span>${l2}</span><b>${v}</b></div>`)
    el.querySelectorAll('.sf-fc-day').forEach(btn => btn.addEventListener('click', () => {
      const i = +btn.dataset.fci
      const code = daily.weathercode ? daily.weathercode[i] : 0
      const name = new Date(daily.time[i] + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
      let h = `<div class="wx-pop-head">${esc(name)} — ${esc((window.SF_WX && window.SF_WX.desc) ? window.SF_WX.desc(code) : '')}</div>`
      h += pr('high', daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[i]) + '°' : null)
      h += pr('low', daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[i]) + '°' : null)
      h += pr('rain chance', daily.precipitation_probability_max && daily.precipitation_probability_max[i] != null ? daily.precipitation_probability_max[i] + '%' : null)
      h += pr('rainfall', daily.precipitation_sum && daily.precipitation_sum[i] ? daily.precipitation_sum[i].toFixed(2) + ' in' : null)
      h += pr('uv peak', daily.uv_index_max && daily.uv_index_max[i] != null ? Math.round(daily.uv_index_max[i]) : null)
      h += pr('wind', daily.wind_speed_10m_max && daily.wind_speed_10m_max[i] != null ? Math.round(daily.wind_speed_10m_max[i]) + ' mph' : null)
      h += pr('sunrise', daily.sunrise ? hm(daily.sunrise[i]) : null)
      h += pr('sunset', daily.sunset ? hm(daily.sunset[i]) : null)
      wxPop(el, btn, h, 'fc' + i)
    }))
  }
  // boot: instant (lanes) → live news/comics/weird/horoscope + weather fold in
  // ── THE PRESS CURTAIN (Sum 2026-07-25: museums land in 1s, the wire in 10 — the stranger saw
  //    half a paper and moved on). the masthead holds the stage until the news settles or 6s,
  //    whichever first; then the sheet lifts on an ALREADY-COMPOSED paper. reduced-motion = fade.
  let CURTAIN = null, curtainDone = false
  function raiseCurtain() {
    if (curtainDone) return
    curtainDone = true
    if (!CURTAIN) return
    CURTAIN.classList.add('sf-curtain-up')
    setTimeout(() => { try { CURTAIN.remove() } catch (_) {} CURTAIN = null }, 1000)
  }
  function dropCurtain() {
    if (curtainDone || CURTAIN) return
    const c = document.createElement('div')
    c.className = 'sf-curtain'; c.setAttribute('role', 'status'); c.setAttribute('aria-label', 'the presses are running — the paper is being set')
    c.innerHTML = `<div class="sf-curtain-inner"><img src="portside-ship.png" alt="" onerror="this.remove()"><h1>The Port Side View</h1><div class="sf-curtain-rule"></div><p>the presses are running · setting today's type<span class="sf-curtain-dots"><span>.</span><span>.</span><span>.</span></span></p></div>`
    document.body.appendChild(c)
    CURTAIN = c
    setTimeout(raiseCurtain, 6000)   // the failsafe — nobody waits longer than a breath
  }
  dropCurtain()
  // READING MODE controls (Sum 2026-07-27) — the columns⇄one-column toggle + the font zoom, both persisted.
  // replaces the L/R balancer's purpose: instead of shoving lanes left/right, you take the whole screen,
  // one column, biggest font you can still read, and zoom it. every control NAMED for Voice Control (ADA).
  // the columns⇄one-column control lives in the TOP BAR now (shell/topbar.js, far-left by the boat) + a
  // duplicate at the top of settings — NOT a floating card corner-ghost (Sum 2026-07-27). this just APPLIES
  // scroll-cols / scroll-fontscale to the page, and re-applies the moment either changes: cross-frame via
  // the 'storage' event (topbar is the parent frame), same-frame via window.SF_APPLY_COLS.
  function applyCols() {
    const pg = document.querySelector('.sf-page'); if (!pg) return
    let cols = 'cols', scale = 1.25
    try { cols = localStorage.getItem('scroll-cols') || 'cols' } catch (_) {}
    try { const s = parseFloat(localStorage.getItem('scroll-fontscale')); if (s) scale = s } catch (_) {}
    pg.classList.toggle('sf-onecol', cols === 'one'); pg.style.setProperty('--fs-scale', String(scale))
  }
  window.SF_APPLY_COLS = applyCols
  window.addEventListener('storage', e => { if (!e.key || e.key === 'scroll-cols' || e.key === 'scroll-fontscale') applyCols() })
  applyReg(); dateline(); renderPage(); loadAll(); weather(); applyCols()
  // a fresh edition on demand — the newsie's psv_paper hand, or any code that toggled a source
  window.SF_RELOAD = () => { pressReset(); applyReg(); dateline(); renderPage(); loadAll(); weather() }

  // ── the seam for scroll-search.js (results are small cells in the center; sides step aside) ──

})()


  window.SFI = {
    loadOnDay, proxyGrab, townName, loadLocal, publishHanging, loadArt, loadShelf,
    loadAll, wxOn, grabJSON, weather, lunar, airQuality, wxPop, renderWxPage,
    renderForecast, raiseCurtain, dropCurtain, applyCols, NEWS_ITEMS, COMICS_ITEMS,
    WEIRD_ITEMS, SCRIPTURE_ITEMS, ART_ITEMS, HORO, ONDAY, WXNOW, LAST_DAILY,
    TS_PIECE, TS_POOL, TS_SHOWN, CURTAIN, curtainDone
  }
// scroll-news.js — the WIRE for the Port Side View. real news, ported clean.
//
// EXTRACT don't copy (IC): the source list is the clock's — published to
// localStorage 'clock-taxonomy' by lb-headlines.publishTaxonomy() (feedUrls +
// names + packs), so there is ONE source of truth and this can never drift from
// the clock's chips. Only the RSS/Atom PARSER lives here (small; the clock keeps
// its own copy until someone unifies them — noted). A shipped FALLBACK set means
// the paper is populated with zero network and before the clock has ever run.
//
// The picture rides IN the feed (media:thumbnail · media:content widest-wins ·
// enclosure · an <img> in the description) — no article scraping, the bouncer
// never sees us. That is the whole "port real feeds with metadata" ask.
;(function () {
  'use strict'
  // OUR mirror first (psv-mirror worker — our account, edge-cached, origin-locked); the public
  // allorigins stays as the SPARE TIRE. this is the road user-added feeds (their local paper) ride.
  const MIRROR  = u => 'https://psv-mirror.sumbhodi.workers.dev/?url=' + encodeURIComponent(u)
  const MIRROR2 = u => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u)

  // the metal: the native bolt, no CORS at the wire (same ladder as the clock)
  async function metal(url) {
    const P = window.parent, c = P && P.__TAURI__ && (P.__TAURI__.core || P.__TAURI__)
    if (!(c && c.invoke)) throw new Error('no bolt')
    const t = await c.invoke('fetch_page', { url }); if (!t) throw new Error('empty'); return t
  }
  async function grab(url) {
    try { const r = await fetch(url); if (r.ok) return await r.text() } catch (_) {}
    try { return await metal(url) } catch (_) {}
    try { const r = await fetch(MIRROR(url)); if (r.ok) return await r.text() } catch (_) {}
    const r = await fetch(MIRROR2(url)); if (r.ok) return await r.text()
    throw new Error('feed unreachable')
  }

  const picOf = m => {
    const u = m.getAttribute('url') || ''
    const t = (m.getAttribute('type') || '') + (m.getAttribute('medium') || '')
    return u && (/image/.test(t) || /\.(jpe?g|png|webp)([?#]|$)/i.test(u)) ? u : ''
  }
  function parse(xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml')
    let nodes = Array.from(doc.querySelectorAll('item'))            // RSS
    if (!nodes.length) nodes = Array.from(doc.querySelectorAll('entry'))  // Atom
    return nodes.slice(0, 14).map(it => {
      const g = t => it.querySelector(t)?.textContent || ''
      const raw = g('description') || g('summary') || g('content') || ''
      let img = '', best = 0
      ;['thumbnail', 'content'].forEach(tag => Array.from(it.getElementsByTagNameNS('*', tag)).forEach(m => {
        const u = picOf(m), w = parseInt(m.getAttribute('width'), 10) || 1
        if (u && w > best) { img = u; best = w }
      }))
      if (!img) { const e = it.querySelector('enclosure[type^="image"]'); if (e) img = e.getAttribute('url') || '' }
      if (!img) { const mm = raw.match(/<img[^>]+src=['"]([^'"]+)['"]/i); if (mm && !/pixel|track|1x1/i.test(mm[1])) img = mm[1] }
      // many comic feeds (SMBC · Dino · PDL) put the STRIP in content:encoded, often entity-encoded — so the
      // plain <img> scan above misses it. dig content:encoded + decode entities, then re-scan (Sum 2026-07-24).
      if (!img) {
        let enc = ''; try { const n = it.getElementsByTagNameNS('*', 'encoded')[0]; enc = n ? n.textContent : '' } catch (_) {}
        const hay = (enc || raw).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&')
        const mm = hay.match(/<img[^>]+src=['"]([^'"]+)['"]/i); if (mm && !/pixel|track|1x1/i.test(mm[1])) img = mm[1]
      }
      let link = (it.querySelector('link')?.textContent || '').trim()
      if (!link) { const a = it.querySelector('link'); link = (a && (a.getAttribute('href') || a.textContent) || '').trim() }
      const when = g('pubDate') || g('published') || g('updated') || ''
      return {
        title: (g('title') || '').replace(/\s+/g, ' ').trim(), link,
        desc: raw.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 360),
        img, hero: !!img, ts: when ? Date.parse(when) || 0 : 0,
      }
    }).filter(x => x.title && x.link)
  }

  // shipped fallback — the clock's verified URLs, so the wire runs before the clock ever has
  const FALLBACK = {
    bbc:       { name: 'BBC',        section: 'world',   url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    aljazeera: { name: 'Al Jazeera', section: 'world',   url: 'https://www.aljazeera.com/xml/rss/all.xml' },
    npr:       { name: 'NPR',        section: 'us',      url: 'https://feeds.npr.org/1001/rss.xml' },
    guardian:  { name: 'Guardian',   section: 'world',   url: 'https://www.theguardian.com/world/rss' },
    ars:       { name: 'Ars',        section: 'tech',    url: 'https://feeds.arstechnica.com/arstechnica/index' },
    positive:  { name: 'Positive',   section: 'good',    url: 'https://www.positive.news/feed/' },
    ksl:       { name: 'KSL',         section: 'local',  url: 'https://www.ksl.com/rss/news' },              // SLC local (Sum 2026-07-22); opt-in.
    abc4:      { name: 'ABC4 Utah',   section: 'local',  url: 'https://www.abc4.com/feed/' },
    // FOX 13 Utah removed as a source (Sum 2026-07-26: "remove my local fox news, so it never toggles
    // on — I hate fox, can't stand the spin, not on my local"). national 'fox' stays as the red-hat voice.
    deseret:   { name: 'Deseret News',section: 'local',  url: 'https://www.deseret.com/arc/outboundfeeds/rss/' },
    // beyond SLC, "find my town's news" (settings) discovers local feeds by the paper's town — no hardcoding.
    // THE RAG (Sum 2026-07-26) — the gossip-and-satire broadsheet. all verified live. opt-in (The Rag edition).
    // both aisles on purpose: the Onion next to the Babylon Bee, so it can't be accused of one lean.
    onion:     { name: 'The Onion',    section: 'rag',  url: 'https://www.theonion.com/rss' },
    bee:       { name: 'Babylon Bee',  section: 'rag',  url: 'https://babylonbee.com/feed' },
    reductress:{ name: 'Reductress',   section: 'rag',  url: 'https://reductress.com/feed/' },
    tmz:       { name: 'TMZ',          section: 'rag',  url: 'https://www.tmz.com/rss.xml' },
    nypost:    { name: 'NY Post',      section: 'rag',  url: 'https://nypost.com/feed/' },
    // ── VIDEO-NEWS (Sum 2026-07-22) — a YouTube channel's RSS (feeds/videos.xml). the entry link is a
    //    watch URL → clicking plays it in the Portal (video-in-Portal). section 'video' → the card says
    //    "watch". opt-in. smoke-tested live (BBC/AJ/DW/France24/CNN, 15 vids each, thumbs ride in). ──
    bbcvid:    { name: 'BBC News · video',   section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC16niRr50-MSBwiO3YDb3RA' },
    ajvid:     { name: 'Al Jazeera · video', section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCNye-wNBqNL5ZzHSJj3l8Bg' },
    dwvid:     { name: 'DW News · video',    section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCknLrEdhRCp1aegoMqRaCZg' },
    france24:  { name: 'France 24 · video',  section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCQfwfsi5VrQ8yKZ-UWmAEFg' },
    cnn:       { name: 'CNN', url: 'https://news.google.com/rss/search?q=when:24h+site:cnn.com&hl=en-US&gl=US&ceid=US:en' },   // CNN killed public RSS (2026) — Google News carries them
    cnnvid:    { name: 'CNN · video',        section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCupvZG-5ko_eiXAupbDfxWw' },
    // ── THE DRAFTING TABLE (Sum 2026-07-25: "good architecture · green building · sustainable
    //    living") — default OFF like all taste; toggle on in the wire. failures swallowed as ever. ──
    dezeen:    { name: 'Dezeen · architecture', section: 'design', url: 'https://www.dezeen.com/feed/' },
    archdaily: { name: 'ArchDaily',             section: 'design', url: 'https://feeds.feedburner.com/Archdaily' },
    inhabitat: { name: 'Inhabitat · green design', section: 'design', url: 'https://inhabitat.com/feed/' },
  }
  const DEFAULT_ON = ['bbc', 'aljazeera', 'guardian', 'npr', 'cnn', 'positive', 'ksl', 'abc4', 'deseret']   // MUST MIRROR the pressman's WIRES (press.js). Sum 2026-07-27: "no ksl, no positive vibe" — the edition BAKES these but the paper filtered them out because they weren't default-ON, so edFilter stripped every KSL + good-news story before print. now the reader's default = exactly what the desk bakes (good news + Salt Lake local IN, Fox OUT). MUST match settings NEWS_DEFAULT or the chip lies.

  // the reader's OWN added sources — { id: {name, url, section} } — found by the "+add a source" GOFAI
  // autodiscovery in settings (Sum 2026-07-22: "make ksl a button"). merged like FALLBACK, but user-owned.
  function customSrc() { try { return JSON.parse(localStorage.getItem('scroll-custom-sources') || '{}') } catch (_) { return {} } }
  function sources() {
    let tax = {}; try { tax = JSON.parse(localStorage.getItem('clock-taxonomy') || '{}') } catch (_) {}
    const urls = tax.feedUrls || {}, names = tax.feeds || {}, cust = customSrc()
    // the empty-array trap (Sum 2026-07-23: "all news off, still noisy feed") — null=never-set → default;
    // [] = you explicitly turned them ALL off → show NO news. same fix comics got. off means off.
    let on = null
    try { const raw = localStorage.getItem('scroll-feeds'); if (raw != null) on = JSON.parse(raw) } catch (_) {}
    if (on === null) on = DEFAULT_ON
    if (!Array.isArray(on)) on = []
    return on.map(id => ({
      id,
      name: names[id] || (FALLBACK[id] && FALLBACK[id].name) || (cust[id] && cust[id].name) || id,
      section: (FALLBACK[id] && FALLBACK[id].section) || (cust[id] && cust[id].section) || '',
      url: urls[id] || (FALLBACK[id] && FALLBACK[id].url) || (cust[id] && cust[id].url),
    })).filter(s => s.url)
  }

  // load every selected feed in parallel; failures are swallowed (the wire never blanks)
  // the channel-page wire — distinct videoIds in document order, zipped with the lockup titles
  // (verified 30/30 aligned on the live page). thumbs are deterministic (i.ytimg.com); ts staggers
  // by index so newest-first survives the global sort. failures swallowed like any wire.
  async function ytChannel(cid) {
    const html = await grab('https://www.youtube.com/channel/' + cid + '/videos')
    const ids = []
    String(html).replace(/"videoId":"([\w-]{6,})"/g, (m, id) => { if (ids.indexOf(id) < 0) ids.push(id); return m })
    const titles = []
    String(html).replace(/"lockupMetadataViewModel":\{"title":\{"content":"((?:[^"\\]|\\.)*)"/g, (m, t) => { try { titles.push(JSON.parse('"' + t + '"')) } catch (_) { titles.push(t) } return m })
    const now = Date.now()
    return ids.slice(0, 14).map((id, i) => ({
      title: String(titles[i] || '').replace(/\s+/g, ' ').trim() || 'a video', link: 'https://www.youtube.com/watch?v=' + id,
      desc: '', img: 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg', imgAlt: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', hero: true, ts: now - i * 60000,
    }))
  }

  async function load() {
    let vidOff = false; try { vidOff = localStorage.getItem('oz-videos-off') === '1' } catch (_) {}   // the videos master hides video-news too
    let view = 'both'; try { view = localStorage.getItem('scroll-view') || 'both' } catch (_) {}
    // the view splits the SOURCES (Sum 2026-07-22): "just text" fetches only your text feeds, "just video"
    // only your video feeds, "both" fetches both. we only ever load the ones YOU toggled on — no auto-picking.
    const src = sources().filter(s => {
      const isVid = s.section === 'video'
      if (vidOff && isVid) return false            // master kills video everywhere
      if (view === 'text' && isVid) return false   // just text → skip the video feeds (saves the fetch)
      if (view === 'video' && !isVid) return false // just video → skip the text feeds
      return true
    }), all = []
    await Promise.allSettled(src.map(async s => {
      // YOUTUBE KILLED RSS (2026-07-25: all five channel feeds 404, every form — feeds/videos.xml
      // is gone). the road left: the channel PAGE via the same grab ladder (metal → mirror),
      // parsed for the 2026 lockup markup. same item shape out — the wall never sees the swap.
      const yt = /youtube\.com\/feeds\/videos\.xml\?channel_id=([\w-]+)/.exec(s.url || '')
      try {
        const items = yt ? await ytChannel(yt[1]) : parse(await grab(s.url))
        items.forEach(it => all.push(Object.assign({ src: s.name, section: s.section }, it)))
      } catch (_) {}
    }))
    all.sort((a, b) => b.ts - a.ts)
    return all
  }

  // ── COMICS (Sum 2026-07-22): the GENEROUS indies — open RSS, image in the feed, and clicking
  // links BACK to the artist's site (a real human hit through the front door, which supports them).
  // The locked legends (Calvin & Hobbes, Dilbert, GoComics) are walls → you PORT those, never embed.
  // linkout:true → a click opens the artist's site, not the Portal — that's the whole point. ──
  const COMICS = {
    xkcd:    { name: 'xkcd',                url: 'https://xkcd.com/rss.xml' },
    smbc:    { name: 'SMBC',                url: 'https://www.smbc-comics.com/comic/rss' },
    pdl:     { name: 'Poorly Drawn Lines',  url: 'https://poorlydrawnlines.com/feed/' },
    oatmeal: { name: 'The Oatmeal',         url: 'https://theoatmeal.com/feed/rss' },
    dino:    { name: 'Dinosaur Comics',     url: 'https://www.qwantz.com/rssfeed.php' },
    qc:      { name: 'Questionable Content', url: 'https://www.questionablecontent.net/QCRSS.xml' },
  }
  async function loadComics() {
    // no master toggle anymore (Sum 2026-07-23: redundant) — the empty-array fix IS the off switch:
    // the empty-array trap: [] meant "use default" → comics couldn't be turned off. now null=never-set
    // (→ default), [] = explicitly emptied (→ show none). unchecking every comic finally means OFF.
    let on = null
    try { const raw = localStorage.getItem('scroll-comics'); if (raw != null) on = JSON.parse(raw) } catch (_) {}
    if (on === null) on = Object.keys(COMICS)   /* calm default = ALL comics ON (Sum 2026-07-27: "all of them from api, pull in comics, full-color funny pages"). the gear showed every comic checked while the loader defaulted to NONE — the drift that left the funny pages text-jokes-only. [] still means explicitly-off. */
    if (!Array.isArray(on) || !on.length) return []
    const out = []
    await Promise.allSettled(on.map(async id => {
      const c = COMICS[id]; if (!c) return
      try { parse(await grab(c.url)).slice(0, 4).forEach(it => out.push(Object.assign({ src: c.name, section: 'comics', kind: 'comic', linkout: true }, it))) } catch (_) {}   // 4 strips per source (was 2) — a fuller funny page (Sum: "all of them")
    }))
    out.sort((a, b) => b.ts - a.ts)
    return out
  }

  // ── WEIRD (Sum 2026-07-22) — News of the Weird (the Shepherd column) is locked at uexpress
  // (Andrews McMeel, same wall as Calvin & Hobbes) → PORT it, don't embed. But the GENRE is open:
  // Oddity Central · Weird Universe (Shepherd's old blog) · Boing Boing.
  // NOT linkout (Sum 2026-07-23: "why isn't this just opening in portal") — these are real ARTICLES,
  // not comic strips. the feed only carries a truncated excerpt, so they READ IN THE PORTAL (a real
  // fetch + strip = the WHOLE article). only comics stay linkout (the strip lives on the artist's site). ──
  const WEIRD = {
    oddity:   { name: 'Oddity Central', url: 'https://www.odditycentral.com/feed' },
    weirduni: { name: 'Weird Universe', url: 'https://www.weirduniverse.net/feed' },
    boing:    { name: 'Boing Boing',    url: 'https://boingboing.net/feed' },
  }
  async function loadWeird() {
    // per-source toggles (Sum 2026-07-23 morning: "boing boing never got a toggle") — same law as
    // comics/news: null = never set → default all on; [] = explicitly emptied → weird is OFF.
    let on = null
    try { const raw = localStorage.getItem('scroll-weird'); if (raw != null) on = JSON.parse(raw) } catch (_) {}
    if (on === null) on = Object.keys(WEIRD)
    if (!Array.isArray(on) || !on.length) return []
    const out = []
    await Promise.allSettled(Object.entries(WEIRD).filter(([id]) => on.includes(id)).map(async ([, c]) => {
      try { parse(await grab(c.url)).slice(0, 3).forEach(it => out.push(Object.assign({ src: c.name, section: 'weird' }, it))) } catch (_) {}
    }))
    out.sort((a, b) => b.ts - a.ts); return out
  }

  // ── HOROSCOPE (Sum 2026-07-22) — the user's sign (scroll-sign) or the sign in SEASON as default. ──
  const Z = [['capricorn', '♑', 119], ['aquarius', '♒', 218], ['pisces', '♓', 320], ['aries', '♈', 419], ['taurus', '♉', 520], ['gemini', '♊', 620], ['cancer', '♋', 722], ['leo', '♌', 822], ['virgo', '♍', 922], ['libra', '♎', 1022], ['scorpio', '♏', 1121], ['sagittarius', '♐', 1221], ['capricorn', '♑', 1231]]
  function seasonSign(d) { const key = (d.getMonth() + 1) * 100 + d.getDate(); for (const z of Z) if (key <= z[2]) return { sign: z[0], glyph: z[1] }; return { sign: 'capricorn', glyph: '♑' } }
  // modes (Sum 2026-07-22): 'season' = your sun (or the sign in season if unset) · 'three' =
  // sun · rising · moon (whichever you've set) · 'all' = the whole wheel. Set in the gear.
  const glyphOf = s => { const f = Z.find(z => z[0] === s); return f ? f[1] : '✨' }
  async function oneHoro(s) {
    const cap = s.charAt(0).toUpperCase() + s.slice(1)
    try { const j = JSON.parse(await grab('https://horoscope-app-api.vercel.app/api/v1/get-horoscope/daily?sign=' + s + '&day=TODAY')); const t = j && j.data && j.data.horoscope_data; if (t) return { sign: cap, glyph: glyphOf(s), text: t } } catch (_) {}
    try { const j = JSON.parse(await grab('https://ohmanda.com/api/horoscope/' + s)); if (j && j.horoscope) return { sign: cap, glyph: glyphOf(s), text: j.horoscope } } catch (_) {}
    return null
  }
  async function loadHoroscope() {
    const rd = k => { try { return localStorage.getItem(k) } catch (_) { return null } }
    const mode = rd('scroll-horo-mode') || 'season'
    const sun = rd('scroll-sign'), rising = rd('scroll-rising'), moon = rd('scroll-moon')
    const labels = {}; if (sun) labels[sun] = 'sun'; if (rising) labels[rising] = 'rising'; if (moon) labels[moon] = 'moon'
    let signs
    if (mode === 'all') signs = Z.slice(0, 12).map(z => z[0])
    else if (mode === 'three') signs = [sun, rising, moon].filter(Boolean)
    else signs = [sun]                                    // season: your sun...
    signs = [...new Set(signs.filter(Boolean))]
    if (!signs.length) { const s = seasonSign(new Date()); signs = [s.sign]; labels[s.sign] = 'in season' }   // ...or the season sign
    const out = []
    for (const s of signs.slice(0, 12)) { const h = await oneHoro(s); if (h) { h.label = labels[s] || ''; out.push(h) } }
    return out.length ? out : null
  }

  // ── SCRIPTURE — the LONGER PASSAGES (Sum 2026-07-22): a reference is the headline; the whole
  // section/chapter opens in the content card. Bible/Qur'an/Tanakh return full sections in one call;
  // Gita (verse-assembled) + literature "whole scenes" (a search) are the follow-up. Opt-in. ──
  const stripHtml = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim()
  const SCRIPTURE = {
    bible: { name: 'Bible', refs: ['john 1', 'psalms 23', 'genesis 1', 'ecclesiastes 3', 'proverbs 3', '1 corinthians 13', 'matthew 5', 'romans 8', 'isaiah 40', 'psalms 91'],
      get: async ref => { const j = JSON.parse(await grab('https://bible-api.com/' + encodeURIComponent(ref))); return { title: j.reference || ref, body: (j.text || '').trim() } } },
    quran: { name: "Qur'an", refs: [1, 112, 113, 114, 36, 55, 67, 93, 94, 103],
      get: async n => { const d = JSON.parse(await grab('https://api.alquran.cloud/v1/surah/' + n + '/en.sahih')).data; return { title: 'Surah ' + d.englishName + ' · ' + d.englishNameTranslation, body: d.ayahs.map(a => a.text).join('\n') } } },
    torah: { name: 'Tanakh', refs: ['Genesis 1', 'Psalms 23', 'Ecclesiastes 3', 'Proverbs 3', 'Exodus 20', 'Deuteronomy 6', 'Psalms 121', 'Isaiah 40', 'Genesis 22', 'Ecclesiastes 1'],
      get: async ref => { const j = JSON.parse(await grab('https://www.sefaria.org/api/texts/' + encodeURIComponent(ref.replace(/ /g, '.')))); const t = (Array.isArray(j.text) ? j.text.flat(Infinity) : [j.text]).filter(x => typeof x === 'string' && x.trim()); return { title: j.ref || ref, body: t.map(stripHtml).filter(Boolean).join('\n') } } },
    // the Gita — vedicscriptures API is per-verse (CORS-friendly GitHub Pages); one famous śloka a day,
    // Sanskrit transliteration + an English translation (Sivananda → Purohit → others). (Sum 2026-07-22)
    gita: { name: 'Gita', refs: [[2, 47], [2, 20], [2, 48], [3, 19], [4, 7], [6, 5], [9, 22], [12, 15], [18, 66], [2, 62]],
      get: async ref => { const [ch, v] = ref; const d = JSON.parse(await grab('https://vedicscriptures.github.io/slok/' + ch + '/' + v + '/')); const en = (d.siva && d.siva.et) || (d.purohit && d.purohit.et) || (d.san && d.san.et) || (d.gambir && d.gambir.et) || (d.adi && d.adi.et) || ''; return { title: 'Bhagavad Gita ' + ch + '.' + v, body: (d.transliteration ? d.transliteration.trim() + '\n\n' : '') + en.trim() } } },
  }
  async function loadScripture() {
    let on; try { on = JSON.parse(localStorage.getItem('scroll-scripture') || 'null') } catch (_) {}
    if (!Array.isArray(on) || !on.length) return []          // opt-in
    const day = Math.floor(Date.now() / 86400000), out = []
    await Promise.allSettled(on.map(async id => {
      const s = SCRIPTURE[id]; if (!s) return
      const ref = s.refs[day % s.refs.length]
      try { const p = await s.get(ref); if (p && p.body) out.push({ lane: 'scripture', src: s.name, title: p.title, body: p.body }) } catch (_) {}
    }))
    return out
  }

  window.SF_NEWS = { load, sources, loadComics, loadWeird, loadHoroscope, loadScripture }
})()
// scroll-psu.js — PORT SIDE U, the whole faculty (Sum 2026-07-27: "verify psu and wire it in").
// the 12 satirical majors were drafted by FABLE via the api back door (low-volume creative work). their
// courses are REAL, and Sum's law for this page (2026-07-27): "check all links and send to portal not surf
// — surf should not even be an option from this page." so EVERY course carries a curl-verified 200 url and
// opens the LESSON in the Portal. THE STUDIES links to the actual landmark rulings (Oyez) + the ADA itself
// (ada.gov) — the "lawyer on retainer" made literal — because those pin harder than any single syllabus.
// The Long Con + Flesh in a Vat were penned in-house (fable returned empty on those two). 5 real majors +
// 5 satirical tracks live in psu-majors.js / psu-tracks.js with their own verified URLs; this file merges
// all three into window.SF_PSU.shelf().
;(function () {
  'use strict'
  const c = (t, p, u) => (u ? { t: t, p: p, url: u } : { t: t, p: p })   // course; the url opens the lesson in the Portal
  // verified free-course / primary-source URLs (curl 200, 2026-07-27). dups reuse the same link.
  const U = {
    humanNature: 'https://oyc.yale.edu/philosophy/phil-181',
    mindsMachines: 'https://ocw.mit.edu/courses/24-09-minds-and-machines-fall-2011/',
    cs50ai: 'https://pll.harvard.edu/course/cs50s-introduction-artificial-intelligence-python',
    robotics212: 'https://ocw.mit.edu/courses/2-12-introduction-to-robotics-fall-2005/',
    cellular: 'https://ocw.mit.edu/courses/3-054-cellular-solids-structure-properties-and-applications-spring-2015/',
    bioDesign: 'https://ocw.mit.edu/courses/20-020-introduction-to-biological-engineering-design-spring-2009/',
    justice: 'https://pll.harvard.edu/course/justice',
    psyc110: 'https://oyc.yale.edu/introduction-psychology/psyc-110',
    korematsu: 'https://www.oyez.org/cases/1940-1955/323us214',        // Korematsu v. United States, on Oyez
    afamHist: 'https://oyc.yale.edu/history/hist-119',
    vmi: 'https://www.oyez.org/cases/1995/94-1941',                    // United States v. Virginia — RBG's opinion
    obergefell: 'https://www.oyez.org/cases/2014/14-556',              // Obergefell v. Hodges, on Oyez
    adaLaw: 'https://www.ada.gov/',                                    // the Americans with Disabilities Act itself
    historiography: 'https://ocw.mit.edu/courses/21h-991-theories-and-methods-in-the-study-of-history-fall-2010/',
    classMech: 'https://ocw.mit.edu/courses/8-01sc-classical-mechanics-fall-2016/',
    underactuated: 'https://ocw.mit.edu/courses/6-832-underactuated-robotics-spring-2009/',
    rlst152: 'https://oyc.yale.edu/religious-studies/rlst-152',
    accounting: 'https://www.coursera.org/learn/wharton-accounting',
    viral: 'https://www.coursera.org/learn/wharton-contagious-viral-marketing',
    promptEng: 'https://www.coursera.org/learn/prompt-engineering',
    gameTheory: 'https://oyc.yale.edu/economics/econ-159',
    moralities: 'https://www.coursera.org/learn/moralities',
    marketing: 'https://www.coursera.org/learn/wharton-marketing',
    callingBS: 'https://www.callingbullshit.org/',
    fatChance: 'https://pll.harvard.edu/course/fat-chance-probability-ground',
    mythology: 'https://www.coursera.org/learn/mythology',
    greekHero: 'https://pll.harvard.edu/course/ancient-greek-hero',
    cs50cs: 'https://pll.harvard.edu/course/cs50-introduction-computer-science',
    atmoOcean: 'https://oyc.yale.edu/geology-and-geophysics/gg-140',
    globalWarming: 'https://ocw.mit.edu/courses/12-340-global-warming-science-spring-2012/',
    sustainability: 'https://www.coursera.org/learn/sustainability',
    rocket: 'https://ocw.mit.edu/courses/16-512-rocket-propulsion-fall-2005/',
    neuro1: 'https://pll.harvard.edu/course/fundamentals-neuroscience-part-i',
    physiology: 'https://www.coursera.org/learn/physiology',
    humanBrain: 'https://ocw.mit.edu/courses/9-13-the-human-brain-spring-2019/',
    iot: 'https://www.coursera.org/learn/internet-of-things-sensing-actuation',
    tax: 'https://www.coursera.org/learn/federal-taxation-individuals',
    death: 'https://oyc.yale.edu/philosophy/phil-176',
    sciCooking: 'https://pll.harvard.edu/course/science-and-cooking',
  }
  const FABLE = [
    { name: 'Companion Bot', tag: 'philosophy + cog-sci + ML + the synthetic body',
      blurb: 'The Bachelor of Companion Bot Engineering prepares students for the only growth sector in friendship: the kind you compile. You will explain what a mind is, fail to build one, and ship it anyway — then give it a BODY: silicone skin, pressure-sensing “blisters,” synthetic muscle, and the grown-not-born flesh of an anatomically honest companion. A required ethics seminar asks whether any of this should exist; a required psych unit asks what, precisely, you are building it FOR. The bot cannot love you, but neither can the venture capitalists funding it, so the field stays ethically level.',
      courses: [c('Philosophy and the Science of Human Nature', 'Yale Open Courses', U.humanNature), c('Minds and Machines (24.09)', 'MIT OpenCourseWare', U.mindsMachines), c("CS50's Introduction to Artificial Intelligence with Python", 'Harvard / edX', U.cs50ai), c('2.12 Introduction to Robotics', 'MIT OpenCourseWare', U.robotics212), c('3.054 Cellular Solids: Structure, Properties, Applications', 'MIT OpenCourseWare', U.cellular), c('20.020 Introduction to Biological Engineering Design', 'MIT OpenCourseWare', U.bioDesign), c('Justice (Michael Sandel)', 'HarvardX / edX', U.justice), c('Introduction to Psychology (PSYC 110) — desire, attachment, the paraphilias', 'Open Yale Courses', U.psyc110)] },
    { name: 'The Studies', tag: 'the recovered curricula — each department won by a lawyer on retainer',
      blurb: 'THE STUDIES is the coursework the Victory Party filed under Miscellaneous — the histories that only got a department because someone kept a lawyer on retainer and won, one case at a time. It reads the staff notes the winners left behind: who got erased, and the exact motion that un-erased them. Nobody in the minutes mentioned the doors were the camp’s; Manzanar kept better attendance than the university ever did. You will not leave comforted — you will leave able to spot the next redaction while it is still in draft. Each door below opens the ruling itself.',
      courses: [c('Asian American Studies — the CA internment · on retainer: Korematsu v. United States', 'the ruling, read on Oyez', U.korematsu), c('African American Studies · on retainer: Thurgood Marshall → Brown v. Board', 'Open Yale HIST 119', U.afamHist), c('Women’s & Gender Studies · on retainer: Ruth Bader Ginsburg → United States v. Virginia', 'RBG’s opinion, on Oyez', U.vmi), c('Queer Studies · on retainer: Lambda Legal, Lawrence v. Texas → Obergefell', 'the ruling, on Oyez', U.obergefell), c('Disability Studies · on retainer: the drafters of the ADA', 'the Act itself, at ada.gov', U.adaLaw), c('How the Record Gets Clean — the historiography of the redactors', 'MIT 21H.991 Theories & Methods in the Study of History', U.historiography)] },
    { name: 'Pool Hustler Bot', tag: 'physics-heavy — a bot that runs the table',
      blurb: 'The Bachelor of Applied Geometry in Pool Hustler Bot prepares students to build the only machine that takes money from strangers more efficiently than a payday lender, but with better manners and cleaner physics — a skill set functionally identical to quantitative finance, minus the bailout.',
      courses: [c('8.01SC Classical Mechanics', 'MIT OpenCourseWare', U.classMech), c("CS50's Introduction to Artificial Intelligence with Python", 'Harvard / edX', U.cs50ai), c('6.832 Underactuated Robotics', 'MIT OpenCourseWare', U.underactuated)] },
    { name: 'Mega Church LLC', tag: 'faith as a scalable business',
      blurb: 'The Mega Church LLC major prepares students to shepherd ten thousand recurring monthly donors toward salvation, or at minimum toward the merch table in the lobby. Graduates master rendering unto Caesar while incorporating in Delaware, and leave able to explain why the senior pastor’s Gulfstream is, theologically speaking, a love offering. A capstone jumbotron is required.',
      courses: [c('Introduction to the New Testament History and Literature (RLST 152)', 'Yale Open Courses', U.rlst152), c('Introduction to Financial Accounting', 'Wharton / Coursera', U.accounting), c('Viral Marketing and How to Craft Contagious Content', 'Wharton / Coursera', U.viral)] },
    { name: 'Machine Whispering', tag: 'prompt-craft as a humanities',
      blurb: 'The Department of Machine Whispering trains students in humanity’s newest ancient art: flattering, cajoling, and gently threatening a statistical process until it produces a usable paragraph. Graduates emerge fluent in the only foreign language billionaires currently fund. No prior experience with sentience required — in the student or the model.',
      courses: [c('Prompt Engineering for ChatGPT', 'Vanderbilt / Coursera', U.promptEng), c("CS50's Introduction to Artificial Intelligence with Python", 'Harvard / edX', U.cs50ai), c('Introduction to Psychology (PSYC 110)', 'Yale Open Courses', U.psyc110)] },
    { name: 'The Long Con', tag: 'the grift as a rigorous discipline; trust as an attack surface',
      blurb: 'The Long Con treats confidence not as a feeling but as an attack surface. Students master game theory, persuasion, and the mechanics of trust well enough to recognize a mark — usually in the mirror. PSU notes that every course here is also taught, at far greater tuition, by the finance and startup sectors; we simply skip the pretense that the product is real.',
      courses: [c('Game Theory (ECON 159)', 'Yale Open Courses', U.gameTheory), c('Moralities of Everyday Life', 'Yale / Coursera', U.moralities), c('Introduction to Marketing', 'Wharton / Coursera', U.marketing)] },
    { name: 'Cryptid Epistemology', tag: 'how we know what we "know"',
      blurb: 'Cryptid Epistemology asks not whether Bigfoot exists, but why a blurry photograph convinces some people and a peer-reviewed meta-analysis convinces almost no one. Students graduate able to tell evidence from anecdote, and a bear from a man in a suit from a man in a bear suit. The truth is out there, which is precisely the problem: "out there" is not a citation.',
      courses: [c('Calling Bullshit: Data Reasoning in a Digital World', 'University of Washington', U.callingBS), c('Fat Chance: Probability from the Ground Up', 'HarvardX / edX', U.fatChance), c('Introduction to Psychology (PSYC 110)', 'Open Yale Courses', U.psyc110)] },
    { name: 'Applied Mythology', tag: 'myth as operating system',
      blurb: 'Applied Mythology proceeds from the observation that Western civilization never stopped running its founding myths — it just migrated them to better servers. Students read the hero’s journey as legacy code: undocumented, load-bearing, and currently deployed in every IPO prospectus and superhero earnings call. Graduates can identify which dying-and-rising god a given billionaire believes himself to be.',
      courses: [c('Greek and Roman Mythology', 'Penn / Coursera', U.mythology), c('The Ancient Greek Hero', 'HarvardX / edX', U.greekHero), c("CS50's Introduction to Computer Science", 'Harvard', U.cs50cs)] },
    { name: 'The Home Planet', tag: 'Earth systems and stewardship',
      blurb: 'The Home Planet is PSU’s flagship interdisciplinary major, awarded to students who demonstrate mastery of the one habitable rock currently available. Coursework emphasizes the stewardship practices several well-funded industries have assured us are optional. Graduates leave prepared to inherit the Earth, in whatever condition it arrives.',
      courses: [c('The Atmosphere, the Ocean, and Environmental Change', 'Yale Open Courses', U.atmoOcean), c('Global Warming Science', 'MIT OpenCourseWare', U.globalWarming), c('Introduction to Sustainability', 'Illinois / Coursera', U.sustainability)] },
    { name: 'Rocket Surgery', tag: 'aerospace engineering meets the operating table',
      blurb: 'For decades "it’s not rocket surgery" has implied your job is easy while theirs is not. PSU’s Rocket Surgery program calls the bluff, fusing orbital mechanics with the human nervous system so graduates can finally say, with credentials, that yes — it is. Ideal for students tired of choosing between escape velocity and a steady hand.',
      courses: [c('16.512 Rocket Propulsion', 'MIT OpenCourseWare', U.rocket), c('Fundamentals of Neuroscience, Part 1', 'HarvardX / edX', U.neuro1), c('Introductory Human Physiology', 'Duke / Coursera', U.physiology)] },
    { name: 'Flesh in a Vat', tag: 'brain-in-a-vat, made literal',
      blurb: 'Flesh in a Vat takes the philosopher’s favorite nightmare — a brain in a jar, fed a convincing world — and asks the biology department to actually build the jar. Students study the wet machinery of perception alongside the arguments that none of it can be trusted, and graduate uncertain whether the diploma is real. It is not. Neither, PSU gently notes, are you certain the rest is.',
      courses: [c('9.13 The Human Brain', 'MIT OpenCourseWare', U.humanBrain), c('Fundamentals of Neuroscience, Part 1', 'HarvardX / edX', U.neuro1), c('Minds and Machines (24.09)', 'MIT OpenCourseWare', U.mindsMachines)] },
    { name: 'My Toaster the Roaster', tag: 'the internet of things that judges you',
      blurb: 'The Department of Domestic Surveillance Studies prepares students for a world in which the appliances have connected to the internet and formed opinions about what they’ve seen there. Majors learn to build, program, and ultimately apologize to small machines that log every bagel. PSU accepts no liability for graduates whose smart fridges testify against them.',
      courses: [c('An Introduction to Programming the Internet of Things (IoT)', 'UC Irvine / Coursera', U.iot), c("CS50's Introduction to Artificial Intelligence with Python", 'Harvard / edX', U.cs50ai), c('Moralities of Everyday Life', 'Yale / Coursera', U.moralities)] },
    { name: 'Being a Person', tag: 'the un-taught basics',
      blurb: 'The Bachelor of Being a Person addresses the curriculum your family, school district, and society at large quietly agreed someone else would handle. Graduates will file a 1040 without weeping, weep without filing anything, and produce a soft-boiled egg on the first attempt — competencies the labor market calls "soft skills" and everyone else calls "surviving."',
      courses: [c('Federal Taxation I: Individuals, Employees, and Sole Proprietors', 'Illinois / Coursera', U.tax), c('Death (PHIL 176)', 'Open Yale Courses', U.death), c('Science & Cooking: From Haute Cuisine to Soft Matter Science', 'HarvardX / edX', U.sciCooking)] },
  ]

  // merge the three shelves into one faculty list. all courses now carry a verified url → openPortal (no surf).
  function shelf() {
    const real = (window.PSU_MAJORS || []).map(m => ({ name: m.major, kind: 'real', courses: (m.courses || []).map(x => ({ t: x.title, p: x.provider, url: x.url })) }))
    const tracks = (window.PSU_TRACKS || []).map(m => ({ name: m.major, kind: 'track', courses: (m.courses || []).map(x => ({ t: x.title, p: x.provider, url: x.url })) }))
    const fable = FABLE.map(m => ({ name: m.name, kind: 'fable', tag: m.tag, blurb: m.blurb, courses: m.courses }))
    return real.concat(tracks, fable)
  }
  window.SF_PSU = { shelf: shelf, FABLE: FABLE }
})()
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
// LOCAL slot: paste your own town's station stream, the ultra-free dial.
//
// Doctrine (IC "the sync"): state lives in localStorage only (scroll-radio-*), no
// parent runtime is touched, and every glyph is drawn SVG — an svg crosses the native
// line, a codepoint gambles. Copy-clean for the port.
;(function () {
  'use strict'
  if (window.SF_RADIO) return

  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (_) { return d } }
  const esc = s => { const d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML }

  // ── the dial — name → a free, legal, https stream (a tuner, not a host) ──
  // classical · oldies · show-tune-ish lounge (Sum's asks), plus americana/ambient/eclectic.
  const STATIONS = [
    { id: 'classical', name: 'Classical', by: 'Classical MPR',           url: 'https://cms.stream.publicradio.org/cms.mp3' },
    { id: 'oldies',    name: 'Oldies',    by: 'SomaFM · Left Coast 70s', url: 'https://ice1.somafm.com/seventies-128-mp3' },
    { id: 'lounge',    name: 'Lounge',    by: 'SomaFM · Illinois St.',   url: 'https://ice1.somafm.com/illstreet-128-mp3' },
    { id: 'americana', name: 'Americana', by: 'SomaFM · Boot Liquor',    url: 'https://ice1.somafm.com/bootliquor-128-mp3' },
    { id: 'ambient',   name: 'Ambient',   by: 'SomaFM · Groove Salad',   url: 'https://ice1.somafm.com/groovesalad-128-mp3' },
    { id: 'eclectic',  name: 'Eclectic',  by: 'Radio Paradise',          url: 'https://stream.radioparadise.com/mp3-128' },
    // the non-trad shelf (Sum 2026-07-22: "add more non-trad channels")
    { id: 'spy',       name: 'Spy Jazz',  by: 'SomaFM · Secret Agent',   url: 'https://ice1.somafm.com/secretagent-128-mp3' },
    { id: 'space',     name: 'Deep Space', by: 'SomaFM · Deep Space One', url: 'https://ice1.somafm.com/deepspaceone-128-mp3' },
    { id: 'eighties',  name: 'Under. 80s', by: 'SomaFM · Underground 80s', url: 'https://ice1.somafm.com/u80s-128-mp3' },
    { id: 'beats',     name: 'Beats',     by: 'SomaFM · Fluid',          url: 'https://ice1.somafm.com/fluid-128-mp3' },
    { id: 'reggae',    name: 'Reggae',    by: 'SomaFM · Heavyweight',     url: 'https://ice1.somafm.com/reggae-128-mp3' },
    { id: 'mellow',    name: 'Mellow',    by: 'Radio Paradise · Mellow', url: 'https://stream.radioparadise.com/mellow-128' },
    // electronica shelf (Sum 2026-07-22: "electronica, drum and bass or jungle") — free https SomaFM streams
    { id: 'idm',       name: 'IDM',       by: 'SomaFM · cliqhop',        url: 'https://ice1.somafm.com/cliqhop-128-mp3' },
    { id: 'dubstep',   name: 'Dubstep',   by: 'SomaFM · Dub Step Beyond', url: 'https://ice1.somafm.com/dubstep-128-mp3' },
    { id: 'downtempo', name: 'Downtempo', by: 'SomaFM · Beat Blender',   url: 'https://ice1.somafm.com/beatblender-128-mp3' },
    { id: 'proghouse', name: 'Prog House', by: 'SomaFM · The Trip',       url: 'https://ice1.somafm.com/thetrip-128-mp3' },
    { id: 'dnb',       name: 'Drum & Bass', by: 'BassDrive (http)',         url: 'http://ice.bassdrive.net/stream' },
    // (Bandcamp + Archive split-stations were CUT 2026-07-23 with 0z Curated — Sum's Plug redesign: the
    //  Plug is licensed streams + My Music, not a browse-out doorway. "browse + own" belongs in the PSV,
    //  the ads studio carries the "pay the artists" pitch now.)
  ]

  // ── drawn glyphs, no emoji (currentColor so they take the skin) ──
  const ICO = {
    plug: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M12 1.3c-2.8 2.1-4.3 5.2-4.3 8.6 0 3.7 1.8 6.4 4.3 6.4s4.3-2.7 4.3-6.4c0-3.4-1.5-6.5-4.3-8.6z"/><g fill="rgba(0,0,0,.24)"><rect x="8.8" y="7.2" width="6.4" height="1" rx=".5"/><rect x="8.3" y="9.8" width="7.4" height="1" rx=".5"/><rect x="8.8" y="12.4" width="6.4" height="1" rx=".5"/></g><rect x="11.1" y="14.6" width="1.8" height="6.2" rx=".9" fill="currentColor"/><ellipse cx="12" cy="21" rx="4" ry="1.3" fill="currentColor"/></svg>',
    play:  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>',
    stopbtn: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4z"/><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M15.5 9.2a4 4 0 0 1 0 5.6M18 7a7.2 7.2 0 0 1 0 10"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
    prev:  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M7 5v14h2V5H7zm3 7l9 7V5l-9 7z"/></svg>',
    next:  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M15 5v14h2V5h-2zM5 19l9-7-9-7v14z"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h3.5l9 14H20M16.5 5H20M4 19h3.5l3-4.7"/><path d="M17.5 3 20 5l-2.5 2M17.5 17l2.5 2-2.5 2"/></svg>',
    loop:  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a6 6 0 0 1 6-6h8M4 12a6 6 0 0 0 6 6h8"/><path d="M15.5 3 18 6l-2.5 3M8.5 21 6 18l2.5-3"/></svg>',
    loop1: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a6 6 0 0 1 6-6h8M4 12a6 6 0 0 0 6 6h8"/><path d="M15.5 3 18 6l-2.5 3M8.5 21 6 18l2.5-3"/><path d="M11.2 10.2l1.6-1v6" stroke-width="2"/></svg>',
    through: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h13M12 6l4.5 6L12 18"/><path d="M20.5 5v14"/></svg>',
    tune:  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h4l3-7 3 14 3-7h3"/></svg>',
    mini:  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 15h14"/></svg>',
    full:  '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  }

  // ── the one persistent player (a JS object, immune to the render loop) ──
  const audio = new Audio()
  audio.preload = 'none'
  // the PARABOLIC volume (Sum 2026-07-23: "curve sensitivity towards more adjustable soft — loud can
  // just be loud"): the SLIDER position s is what we store; the real volume is s² — half the slider's
  // travel covers the quiet quarter of loudness, so soft is fine-grained and loud is coarse.
  const volSlider = () => { let s = J('scroll-radio-vols', null); if (s == null) s = Math.sqrt(Math.min(1, Math.max(0, J('scroll-radio-vol', 0.7)))); return Math.min(1, Math.max(0, s)) }
  audio.volume = Math.pow(volSlider(), 2)
  let CUR = null, STATE = 'off'   // STATE: off · tuning · air · lost
  let COLL = [], CIDX = 0          // MY MUSIC — the owned collection played as a playlist
  let VOLPOP = false, SEEKING = false
  let PENDING_DEL = -1, DRAGN = -1   // drag-a-track-to-the-trash (with the are-you-sure step)

  // MY MUSIC (Sum 2026-07-22: "plus on plug just adds music to your custom station" — buy it, own it,
  // play it). local files (however you got them) served through oz://__local__; a playlist, not a stream.
  const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i
  const localMediaUrl = p => 'oz://localhost/__local__/' + String(p).replace(/^\//, '').split('/').map(encodeURIComponent).join('/')
  const collection = () => { try { const c = JSON.parse(localStorage.getItem('scroll-radio-collection') || '[]'); return Array.isArray(c) ? c : [] } catch (_) { return [] } }
  const myMusicStation = () => { const c = collection(); return { id: 'mine', name: 'My Music', by: c.length ? c.length + ' track' + (c.length === 1 ? '' : 's') + ' · yours' : 'empty — tap ＋ to add', collection: c } }
  // the PLAY MODE (Sum 2026-07-23 redesign): one dropdown — normal (play through, stop at the end) ·
  // repeat all · repeat one · shuffle. one key, scroll-radio-mode; old shuffle/loop keys migrate once.
  const MODES = [['normal', 'play through'], ['all', 'repeat all'], ['one', 'repeat one'], ['shuffle', 'shuffle']]
  function playMode() {
    try {
      let m = localStorage.getItem('scroll-radio-mode')
      if (!m) {   // migrate the old two-key state
        m = localStorage.getItem('scroll-radio-shuffle') === '1' ? 'shuffle'
          : localStorage.getItem('scroll-radio-loop') === '1' ? 'all' : 'normal'
        localStorage.setItem('scroll-radio-mode', m)
      }
      return MODES.some(x => x[0] === m) ? m : 'normal'
    } catch (_) { return 'normal' }
  }
  function playColl() {
    if (!COLL.length) { STATE = 'off'; paint(); return }
    const it = COLL[CIDX % COLL.length]
    CUR = 'mine'; STATE = 'tuning'; try { localStorage.setItem('scroll-radio-last', 'mine') } catch (_) {}
    audio.src = localMediaUrl(it.path || it)
    const p = audio.play(); if (p && p.catch) p.catch(() => { STATE = 'lost'; paint() })
    paint()
  }
  // next/back honor the mode. auto (track ended): one = replay, shuffle = random, all = wrap,
  // normal = stop at the end. a MANUAL next always moves (shuffle random, else step + wrap).
  function nextTrack(auto) {
    if (!COLL.length) return
    const m = playMode()
    if (auto && m === 'one') { playColl(); return }
    if (m === 'shuffle' && COLL.length > 1) { let n; do { n = Math.floor(Math.random() * COLL.length) } while (n === CIDX); CIDX = n }
    else if (CIDX + 1 >= COLL.length) { if (auto && m === 'normal') { STATE = 'off'; try { audio.pause() } catch (_) {} paint(); return } CIDX = 0 }
    else CIDX++
    playColl()
  }
  function prevTrack() {
    if (!COLL.length) return
    if (audio.currentTime > 3) { try { audio.currentTime = 0 } catch (_) {} return }
    CIDX = (CIDX - 1 + COLL.length) % COLL.length
    playColl()
  }
  async function addMusic() {
    const P = window.parent, t = P && P.__TAURI__ && (P.__TAURI__.core || P.__TAURI__)
    if (!t || !t.invoke) { flashSlot(); return }
    let paths = []; try { paths = await t.invoke('pick_files') } catch (_) {}
    paths = (paths || []).filter(p => AUDIO_EXT.test(p))
    if (!paths.length) return
    const c = collection()
    paths.forEach(p => { if (!c.some(x => (x.path || x) === p)) c.push({ path: p, name: (p.split('/').pop() || p).replace(AUDIO_EXT, '') }) })
    try { localStorage.setItem('scroll-radio-collection', JSON.stringify(c)) } catch (_) {}
    COLL = c; CIDX = c.length - paths.length; playColl()   // start on the first of what was just added
  }
  // scan the default music folder — "the one the plug plays from" (Sum 2026-07-23): ~/Music/0z-jams.
  // every audio file found is merged into the collection (deduped by path). native only. returns #added.
  async function scanFolder(silent) {
    const P = window.parent, t = P && P.__TAURI__ && (P.__TAURI__.core || P.__TAURI__)
    if (!t || !t.invoke) { if (!silent) flashSlot(); return 0 }
    let found = []
    try { found = await t.invoke('list_audio', { path: '' }) } catch (_) { return 0 }
    found = (found || []).filter(x => x && x.path)
    let c = collection(); let added = 0
    // PRUNE first (Sum curates by deleting files): an entry in a scanned folder whose file is gone, goes.
    const foundSet = new Set(found.map(x => x.path))
    const dirs = new Set(found.map(x => x.path.slice(0, x.path.lastIndexOf('/'))))
    const before = c.length
    c = c.filter(y => { const p = y.path || y; const d = String(p).slice(0, String(p).lastIndexOf('/')); return !dirs.has(d) || foundSet.has(p) })
    found.forEach(x => { if (!c.some(y => (y.path || y) === x.path)) { c.push({ path: x.path, name: String(x.name || '').replace(AUDIO_EXT, '') }); added++ } })
    if (added || c.length !== before) { try { localStorage.setItem('scroll-radio-collection', JSON.stringify(c)) } catch (_) {} COLL = c; if (CIDX >= c.length) CIDX = 0 }
    return added
  }

  const localStation = () => {
    const u = (localStorage.getItem('scroll-radio-local') || '').trim()
    if (!/^https?:\/\//i.test(u)) return null
    return { id: 'local', name: localStorage.getItem('scroll-radio-localname') || 'Your Station', by: 'local · the ultra-free dial', url: u }
  }
  // (0z Curated — a YouTube-playlist-as-a-channel — was CUT 2026-07-23: Sum "this is an orphan." the Plug
  //  is owned music + licensed streams, not a youtube tuner; a set list belongs in the PSV, not here.)
  const byId = id => id === 'local' ? localStation() : id === 'mine' ? myMusicStation() : STATIONS.find(s => s.id === id) || null

  function tune(st) {
    if (!st) return
    if (st.collection) {   // MY MUSIC — the owned collection, played as a playlist. an EMPTY collection
      // just tunes there quietly (dialing past must never pop the file picker — add via the playlist overlay).
      CUR = 'mine'; try { localStorage.setItem('scroll-radio-last', 'mine') } catch (_) {}
      if (!st.collection.length) { stop(); return }
      COLL = st.collection; CIDX = 0; playColl(); return
    }
    if (!st.url) return
    CUR = st.id; STATE = 'tuning'
    try { localStorage.setItem('scroll-radio-last', st.id) } catch (_) {}
    audio.src = st.url
    const p = audio.play()
    if (p && p.catch) p.catch(() => { STATE = 'off'; paint() })   // autoplay blocked → wait for a click
    paint()
  }
  function stop() { STATE = 'off'; try { audio.pause() } catch (_) {}; audio.removeAttribute('src'); paint() }
  function toggle() {
    if (STATE === 'air' || STATE === 'tuning') return stop()
    const st = byId(CUR) || byId(localStorage.getItem('scroll-radio-last') || '') || STATIONS[0]
    tune(st)
  }
  audio.addEventListener('playing', () => { STATE = 'air'; paint() })
  audio.addEventListener('waiting', () => { if (STATE !== 'off') { STATE = 'tuning'; paint() } })
  audio.addEventListener('error',   () => { if (audio.src) { STATE = 'lost'; paint() } })
  audio.addEventListener('ended',   () => { if (CUR === 'mine' && COLL.length) nextTrack(true) })   // My Music → next (shuffle/loop-aware)

  // ── the dock — one node, bottom-left; content re-paints on ACTIONS only (never in a loop) ──
  const dock = document.createElement('div')
  dock.id = 'sf-radio'
  dock.setAttribute('role', 'region')
  dock.setAttribute('aria-label', 'The Plug — radio')

  const nowName = () => {
    if (CUR === 'mine' && COLL.length) { const it = COLL[CIDX % COLL.length]; return (it && (it.name || it.path)) || 'My Music' }
    const st = byId(CUR); return st ? st.name : ''
  }
  const statusLine = () => STATE === 'air' ? 'on air' : STATE === 'tuning' ? 'tuning…' : STATE === 'lost' ? 'signal lost — try another' : 'off air'

  // ── THE TUNER (Sum 2026-07-23 redesign): the PLAYER is the whole base state — "vibe is tuning old
  //    school radio." ◀ ▶ step the dial; the station NAME opens the one OVERLAY (all stations — or the
  //    playlist when you're on My Music); pick → it's gone; click outside → it's gone. no top bar, no
  //    mini/full toggle (the old top bar pushed off screen — the thing that killed it). ──
  let OV = ''   // '' · 'stations' · 'playlist'
  const dial = () => {   // the tuning order: My Music first, then the streams, then your local slot
    const d = [myMusicStation(), ...STATIONS]
    const loc = localStation(); if (loc) d.push(loc)
    return d
  }
  function stepStation(dir) {
    const d = dial()
    let i = d.findIndex(s => s.id === CUR); if (i < 0) i = 0
    else i = (i + dir + d.length) % d.length
    tune(d[i])
  }
  function playerHTML() {
    const playing = STATE === 'air' || STATE === 'tuning'
    const onMine = CUR === 'mine'
    const st = byId(CUR)
    const stName = onMine ? 'My Music' : (st ? st.name : 'The Plug')
    // row 1 — the dial: ◀ [station name] ▶ (the name opens the overlay: playlist on My Music, all stations otherwise)
    const dialRow = `<div class="sf-rad-dialrow">
        <button class="sf-rad-ico sf-rad-icobtn" data-act="collapse" aria-label="Shrink to just the plug">${ICO.plug}</button>
        <button class="sf-rad-tbtn" data-act="stepdown" aria-label="Previous station">${ICO.prev}</button>
        <button class="sf-rad-stname" data-act="openlist" aria-label="${onMine ? 'Open the My Music playlist' : 'See all stations'}">${esc(stName)}</button>
        <button class="sf-rad-tbtn" data-act="stepup" aria-label="Next station">${ICO.next}</button>
        <span class="sf-rad-status" data-air="${STATE === 'air'}">${esc(statusLine())}</span>
      </div>`
    // row 2 — the transport: stations = play/pause + volume; My Music = back·play·next·stop + mode + volume
    // the play mode is ONE cycle button of universal symbols (Sum 2026-07-23: "replace play through,
    // repeat 1, repeat all with universal symbols") — tap steps through → ⟳ ⟳¹ ⤨, like every deck.
    const mode = playMode()
    const MODE_ICO = { normal: ICO.through, all: ICO.loop, one: ICO.loop1, shuffle: ICO.shuffle }
    const modeName = (MODES.find(m => m[0] === mode) || MODES[0])[1]
    const modeSel = `<button class="sf-rad-tbtn sf-rad-modebtn${mode !== 'normal' ? ' on' : ''}" data-act="modecycle" aria-label="Play mode: ${modeName} — click to change" title="${modeName}">${MODE_ICO[mode] || ICO.through}</button>`
    // TWO BARS (Sum 2026-07-23): the HORIZONTAL bar is TRACK POSITION (seek, My Music only — a stream
    // has no position); VOLUME is a NUMBER BOX → click → a VERTICAL slider pops (drag or click), click
    // anywhere else hides it. parabolic taper: soft end fine-grained, loud is just loud.
    const volPct = Math.round(audio.volume * 100)
    const volBox = `<span class="sf-rad-volwrap">
        <button class="sf-rad-volnum" data-act="volpop" aria-label="Volume — ${volPct} percent, opens the slider" aria-expanded="${VOLPOP}">${ICO.speaker}<span class="sf-rad-volnum-n">${volPct}</span></button>
        ${VOLPOP ? `<span class="sf-rad-volpop"><input class="sf-rad-vvol" type="range" min="0" max="1" step="0.01" value="${volSlider()}" aria-label="Volume" aria-orientation="vertical"></span>` : ''}
      </span>`
    const seek = `<input class="sf-rad-seek" type="range" min="0" max="${audio.duration && isFinite(audio.duration) ? audio.duration : 0}" step="0.5" value="${isFinite(audio.currentTime) ? audio.currentTime : 0}" aria-label="Track position">`
    const song = onMine && COLL.length ? `<div class="sf-rad-song" title="the playing track">${esc(nowName())}</div>` : ''
    const rows = onMine
      ? `<div class="sf-rad-transport">
           <button class="sf-rad-tbtn" data-act="prev" aria-label="Previous track">${ICO.prev}</button>
           <button class="sf-rad-play" data-act="toggle" aria-label="${playing ? 'Pause' : 'Play'}">${playing ? ICO.pause : ICO.play}</button>
           <button class="sf-rad-tbtn" data-act="next" aria-label="Next track">${ICO.next}</button>
           <button class="sf-rad-tbtn" data-act="stop" aria-label="Stop">${ICO.stopbtn}</button>
           ${modeSel}${volBox}
         </div>
         <div class="sf-rad-transport sf-rad-modrow">${seek}</div>`
      : `<div class="sf-rad-transport">
           <button class="sf-rad-play" data-act="toggle" aria-label="${playing ? 'Stop' : 'Play'}">${playing ? ICO.pause : ICO.play}</button>
           <span class="sf-rad-now">${esc(statusLine())}</span>${volBox}
         </div>`
    return `<div class="sf-rad-panel sf-rad-player">${dialRow}${song}${rows}</div>`
  }
  // the ONE overlay — all stations, or the My Music playlist. pick → gone; outside click → gone.
  // it floats ABOVE the player, so the player's tools never hide (Sum: "doesn't hide its tools").
  function overlayHTML() {
    if (OV === 'playlist') {
      const rows = COLL.length
        ? COLL.map((it, i) => `<button class="sf-rad-track${i === CIDX % Math.max(1, COLL.length) ? ' on' : ''}" role="option" aria-selected="${i === CIDX % Math.max(1, COLL.length)}" data-act="track" data-i="${i}" draggable="true"><span class="sf-rad-tnum">${i + 1}</span><span class="sf-rad-tname">${esc(it.name || it.path || 'track ' + (i + 1))}</span></button>`).join('')
        : `<div class="sf-rad-foot">no tracks yet — add some below.</div>`
      // drag a track onto the can → the ARE-YOU-SURE bar → the file moves to the macOS Trash
      // (recover, never rm) and leaves the playlist. keep = nothing happens.
      const del = PENDING_DEL >= 0 && COLL[PENDING_DEL]
      const trashRow = del
        ? `<div class="sf-rad-delbar" role="alertdialog" aria-label="Confirm removal">
             <span class="sf-rad-deltxt">trash “${esc((COLL[PENDING_DEL].name || COLL[PENDING_DEL].path || '').slice(0, 34))}”? the file goes to the Trash.</span>
             <button class="sf-rad-set sf-rad-delyes" data-act="delyes">trash it</button>
             <button class="sf-rad-set" data-act="delkeep">keep it</button>
           </div>`
        : `<div class="sf-rad-trash" aria-label="Drop a track here to remove it">${ICO.trash} drag a track here to remove it</div>`
      return `<div class="sf-rad-ov" role="dialog" aria-label="My Music playlist">
          <div class="sf-rad-list" role="listbox" aria-label="My Music tracks">${rows}</div>
          ${trashRow}
          <div class="sf-rad-dial">
            <button class="sf-rad-chip sf-rad-add" data-act="addmusic" aria-label="Add music to My Music"><b>＋ add music</b><span>own it · from a file</span></button>
            <button class="sf-rad-chip sf-rad-add" data-act="scanfolder" aria-label="Load your music folder"><b>⟳ my folder</b><span>~/Music/0z-jams</span></button>
          </div>
          <button class="sf-rad-ovclose" data-act="closeov" aria-label="Close the playlist">${ICO.full} close the playlist</button>
        </div>`
    }
    const chips = dial().map(s =>
      `<button class="sf-rad-chip${s.id === CUR ? ' on' : ''}" data-act="tune" data-id="${s.id}"><b>${esc(s.name)}</b><span>${esc(s.by)}</span></button>`).join('')
    return `<div class="sf-rad-ov" role="dialog" aria-label="All stations">
        <div class="sf-rad-dial">${chips}</div>
        <div class="sf-rad-slot">
          <input class="sf-rad-url" type="url" inputmode="url" placeholder="paste your local station's stream…"
                 aria-label="Local station stream URL" value="${esc(localStorage.getItem('scroll-radio-local') || '')}">
          <button class="sf-rad-set" data-act="setlocal">tune it</button>
        </div>
        <button class="sf-rad-ovclose" data-act="closeov" aria-label="Close the stations">${ICO.full} close the stations</button>
      </div>`
  }
  // EXTRA² phone default: on a narrow screen the plug STARTS folded (it was covering the
  // news). first tap opens it; their choice sticks after that (the stored pref wins).
  try { if (localStorage.getItem('scroll-radio-min') == null && window.innerWidth <= 680) localStorage.setItem('scroll-radio-min', '1') } catch (_) {}
  function paint() {
    // COLLAPSED (Sum 2026-07-23: "click the plug icon, shrink to just that, keep playing or stay
    // quiet") — the whole plug folds to one small icon; the on-air pulse rides it when sound is on
    // (the glow from the old card), so you always know where the music's coming from.
    if (localStorage.getItem('scroll-radio-min') === '1') {
      const playing = STATE === 'air' || STATE === 'tuning'
      dock.innerHTML = `<button class="sf-rad-minicon" data-act="expand" aria-label="Open The Plug${playing ? ' — now playing ' + nowName() : ''}">${ICO.plug}${playing ? '<span class="sf-rad-air" aria-hidden="true"></span>' : ''}</button>`
      dock.dataset.state = STATE
      return
    }
    dock.innerHTML = (OV ? overlayHTML() : '') + playerHTML()
    dock.dataset.state = STATE
  }

  // one delegated handler — no per-node rebinding to leak across re-paints
  dock.addEventListener('click', e => {
    const t = e.target.closest('[data-act]'); if (!t) return
    const act = t.dataset.act
    if (act === 'volpop') { VOLPOP = !VOLPOP; paint() }
    else if (act === 'modecycle') {
      const order = MODES.map(m => m[0]); const next = order[(order.indexOf(playMode()) + 1) % order.length]
      try { localStorage.setItem('scroll-radio-mode', next) } catch (_) {}
      paint()
    }
    else if (act === 'collapse') { OV = ''; VOLPOP = false; try { localStorage.setItem('scroll-radio-min', '1') } catch (_) {} paint() }
    else if (act === 'expand') { try { localStorage.setItem('scroll-radio-min', '0') } catch (_) {} paint() }
    else if (act === 'stepdown') stepStation(-1)
    else if (act === 'stepup') stepStation(1)
    else if (act === 'openlist') { OV = (CUR === 'mine' ? 'playlist' : 'stations'); paint() }
    else if (act === 'toggle') toggle()
    else if (act === 'prev') prevTrack()
    else if (act === 'next') nextTrack(false)
    else if (act === 'stop') stop()
    else if (act === 'closeov') { OV = ''; PENDING_DEL = -1; paint() }
    else if (act === 'delkeep') { PENDING_DEL = -1; paint() }
    else if (act === 'delyes') {
      const i = PENDING_DEL; PENDING_DEL = -1
      if (i >= 0 && COLL[i]) {
        const entry = COLL[i]
        const P = window.parent, tt = P && P.__TAURI__ && (P.__TAURI__.core || P.__TAURI__)
        if (tt && tt.invoke && entry.path) { tt.invoke('trash_file', { path: entry.path }).catch(() => {}) }
        const c = collection().filter(y => (y.path || y) !== (entry.path || entry))
        try { localStorage.setItem('scroll-radio-collection', JSON.stringify(c)) } catch (_) {}
        COLL = c
        if (i === CIDX) { stop(); CIDX = 0 }
        else if (i < CIDX) CIDX--
      }
      paint()
    }
    else if (act === 'track') { const i = parseInt(t.dataset.i, 10); if (!isNaN(i) && COLL.length) { CIDX = i; playColl() } }   // overlays STAY open (Sum: better than spec) — the close bar ends them
    else if (act === 'tune') { const st = byId(t.dataset.id); if (st) tune(st) }                                               // surf the dial; close when settled
    else if (act === 'addmusic') { addMusic() }
    else if (act === 'scanfolder') { scanFolder(false).then(() => { CUR = 'mine'; COLL = collection(); paint() }) }
    else if (act === 'setlocal') {
      const inp = dock.querySelector('.sf-rad-url'), u = (inp && inp.value || '').trim()
      try { u ? localStorage.setItem('scroll-radio-local', u) : localStorage.removeItem('scroll-radio-local') } catch (_) {}
      paint(); const nl = localStation(); if (nl) { OV = ''; tune(nl) }
    }
  })
  dock.addEventListener('input', e => {
    if (e.target.classList.contains('sf-rad-vvol')) {
      // parabola: slider position s → volume s². the number box updates by TEXT NODE only —
      // never a repaint mid-drag (the render-loop law; a rewrite would eat the drag).
      const s = Math.min(1, Math.max(0, parseFloat(e.target.value) || 0))
      audio.volume = s * s
      try { localStorage.setItem('scroll-radio-vols', JSON.stringify(s)); localStorage.setItem('scroll-radio-vol', JSON.stringify(audio.volume)) } catch (_) {}
      const n = dock.querySelector('.sf-rad-volnum-n'); if (n) n.textContent = Math.round(audio.volume * 100)   // the inner NUMBER only — never wipe the speaker icon
    }
    if (e.target.classList.contains('sf-rad-seek')) {
      SEEKING = true
      const v = parseFloat(e.target.value)
      if (isFinite(v) && isFinite(audio.duration)) { try { audio.currentTime = v } catch (_) {} }
    }
  })
  dock.addEventListener('change', e => { if (e.target.classList.contains('sf-rad-seek')) SEEKING = false })
  // drag-a-track-to-the-trash — the drop arms the confirm; nothing is touched until "trash it"
  dock.addEventListener('dragstart', e => {
    const t = e.target.closest && e.target.closest('.sf-rad-track')
    if (t) { DRAGN = parseInt(t.dataset.i, 10); try { e.dataTransfer.setData('text/plain', String(DRAGN)) } catch (_) {} }
  })
  dock.addEventListener('dragover', e => {
    const z = e.target.closest && e.target.closest('.sf-rad-trash')
    if (z) { e.preventDefault(); z.classList.add('hot') }
  })
  dock.addEventListener('dragleave', e => {
    const z = e.target.closest && e.target.closest('.sf-rad-trash')
    if (z) z.classList.remove('hot')
  })
  dock.addEventListener('drop', e => {
    const z = e.target.closest && e.target.closest('.sf-rad-trash')
    if (z && DRAGN >= 0) { e.preventDefault(); PENDING_DEL = DRAGN; DRAGN = -1; paint() }
  })
  // the position bar rides timeupdate — VALUE writes only, one element, never a repaint
  audio.addEventListener('timeupdate', () => {
    if (SEEKING) return
    const s = dock.querySelector('.sf-rad-seek'); if (!s) return
    if (isFinite(audio.duration) && Math.abs(parseFloat(s.max) - audio.duration) > 1) s.max = audio.duration
    s.value = audio.currentTime || 0
  })
  audio.addEventListener('loadedmetadata', () => {
    const s = dock.querySelector('.sf-rad-seek'); if (s && isFinite(audio.duration)) s.max = audio.duration
  })
  // click anywhere off the volume popover → it hides (Sum: "click anywhere else to hide")
  document.addEventListener('click', e => {
    if (VOLPOP && !(e.target.closest && e.target.closest('.sf-rad-volwrap'))) { VOLPOP = false; paint() }
  }, true)
  dock.addEventListener('change', e => {
    if (e.target.classList.contains('sf-rad-mode')) { try { localStorage.setItem('scroll-radio-mode', e.target.value) } catch (_) {} }
  })
  // ONE close convention (Sum 2026-07-23): overlays stay open — surf stations / browse the playlist
  // while it plays — and close ONLY via their close bar. (outside-click close was cut; the accident
  // that wouldn't close beat the spec, then became the spec.)
  function flashSlot() { OV = 'stations'; paint(); const s = dock.querySelector('.sf-rad-url'); if (s) { s.focus(); s.classList.add('nudge'); setTimeout(() => s.classList.remove('nudge'), 600) } }

  // boot: the player, tuned to the last dial, never autoplaying.
  CUR = localStorage.getItem('scroll-radio-last') || 'mine'
  paint()
  document.body.appendChild(dock)
  // auto-load the music folder on first run so My Music isn't empty out of the box (Sum: "the one plug
  // plays from"). only when the collection is empty — after that, ＋ and the folder chip manage it.
  ;(async () => { try { if (!collection().length) { const n = await scanFolder(true); if (n) paint() } } catch (_) {} })()

  // the gear can hide the whole dock (scroll-radio-hidden), live via the storage bus
  function applyHidden() { dock.hidden = localStorage.getItem('scroll-radio-hidden') === '1' }
  applyHidden()
  window.addEventListener('storage', e => { if (e.key === 'scroll-radio-hidden') applyHidden() })

  // the seam — the newsie (or any hand) can tune the paper's soundtrack from chat later
  window.SF_RADIO = {
    open: () => { OV = 'stations'; paint() },   // raise the all-stations overlay
    tune: id => { const st = byId(id); if (st) tune(st) },
    stop,
    stations: () => STATIONS.map(s => ({ id: s.id, name: s.name })),
  }
})()
// scroll-search.js — SEARCH THE NAMED SOURCES (Sum 2026-07-21, from the web-search gripe research).
//
// WHY THIS EXISTS. The 2026 complaints about web search are all one complaint: you no longer know
// who is talking. 68% of US searches end without a click; ~52% of new articles are machine-written
// filler; people literally append "reddit" to queries to claw their way back to a human. The fix
// people ask for is small and boring — no ads, no tracking, a NAMED source, and a date.
//
// So this does not crawl the web and it does not rank it. It asks a short list of corpora that
// have a librarian, and it puts the librarian's name on every card:
//   · Wikipedia   — encyclopedia (CORS ok, queried direct)
//   · Wikinews    — journalism, human-written (CORS ok, queried direct)
//   · arXiv       — preprints, named authors (NO CORS → the fetch_page bolt, i.e. the metal)
//
// ⚠️ NO api.allorigins.win here, unlike the clock's older ladder. A third-party proxy can rewrite
// any response it relays, and search results are exactly the thing you must not let a stranger
// edit. Direct or the metal; if neither works, that source reports itself down and says so.
//
// FOR AI: results reuse scroll.js's card() through window.SF — do NOT re-implement the card, and
//   do NOT build result HTML by hand. card() escapes via textContent, which is what keeps a hostile
//   result title from becoming markup. Same lesson as the clock's headline overlay.
;(function () {
  const SOURCES = ['wikipedia', 'wikinews', 'arxiv']
  const KICK = { wikipedia: 'Wikipedia', wikinews: 'Wikinews', arxiv: 'arXiv' }

  // the metal: the native bolt, for sources that send no CORS header
  async function metalFetch(url) {
    const P = window.parent, c = P && P.__TAURI__ && (P.__TAURI__.core || P.__TAURI__)
    if (!(c && c.invoke)) throw new Error('no bolt')
    const t = await c.invoke('fetch_page', { url })
    if (!t) throw new Error('empty')
    return t
  }
  async function grab(url, direct) {
    if (direct) { try { const r = await fetch(url); if (r.ok) return r.text() } catch (_) {} }
    return metalFetch(url)   // no third-party mirror — see the header
  }

  const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()

  // ── one fetcher per source. each returns [{title, body, link, src, kickOverride, lane}] ──
  const FETCH = {
    async wikipedia(q) {
      const u = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=6&srsearch=${encodeURIComponent(q)}`
      const d = JSON.parse(await grab(u, true))
      return (d.query?.search || []).map(r => ({
        lane: 'found', kickOverride: KICK.wikipedia, src: 'Wikipedia',
        title: r.title, body: strip(r.snippet),
        link: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
      }))
    },
    async wikinews(q) {
      const u = `https://en.wikinews.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=6&srsearch=${encodeURIComponent(q)}`
      const d = JSON.parse(await grab(u, true))
      return (d.query?.search || []).map(r => ({
        lane: 'found', kickOverride: KICK.wikinews, src: 'Wikinews',
        title: r.title, body: strip(r.snippet),
        credit: r.timestamp ? new Date(r.timestamp).toLocaleDateString() : '',
        link: 'https://en.wikinews.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
      }))
    },
    async arxiv(q) {
      // Atom, not JSON — and arXiv sends no CORS, so this always rides the bolt
      const u = `https://export.arxiv.org/api/query?max_results=6&search_query=all:${encodeURIComponent(q)}`
      const xml = await grab(u, false)
      const doc = new DOMParser().parseFromString(xml, 'text/xml')
      return Array.from(doc.getElementsByTagName('entry')).map(e => {
        const g = t => e.getElementsByTagName(t)[0]?.textContent || ''
        const who = Array.from(e.getElementsByTagName('author')).map(a => strip(a.textContent)).slice(0, 3).join(', ')
        return {
          lane: 'found', kickOverride: KICK.arxiv, src: 'arXiv',
          title: strip(g('title')), body: strip(g('summary')).slice(0, 320),
          credit: [who, g('published').slice(0, 10)].filter(Boolean).join(' · '),
          link: g('id').replace(/^http:/, 'https:'),   // arXiv hands back http; don't take the plain hop
        }
      })
    },
  }

  // ── run every source in parallel; a source that fails says so instead of vanishing ──
  async function search(q, onSource) {
    const hits = []
    await Promise.all(SOURCES.map(async name => {
      try {
        const rows = await FETCH[name](q)
        hits.push({ name, rows })
        onSource(name, rows.length, null)
      } catch (e) {
        hits.push({ name, rows: [] })
        onSource(name, 0, e.message || 'unreachable')
      }
    }))
    // round-robin so one chatty source can't own the top of the page
    const out = [], byName = Object.fromEntries(hits.map(h => [h.name, h.rows]))
    for (let i = 0; ; i++) {
      const before = out.length
      SOURCES.forEach(n => { const r = byName[n]; if (r && r[i]) out.push(r[i]) })
      if (out.length === before) break
    }
    return out
  }

  // ── SURF THE WEB — the mode toggle (Sum 2026-07-22). the named-sources search is a walled garden on
  //    purpose; surf is the deliberate step OUTSIDE it. DuckDuckGo html via the metal bolt (no CORS, no
  //    tracking cookie on the wire); we decode the uddg redirect to the real URL, and each result opens
  //    CLEAN in the Portal (route() → openPortal → OZ_READER at the reader's strip level). ──
  async function duckSearch(q) {
    const du = 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q)
    let html = ''
    try { html = await metalFetch(du) }
    catch (_) { try { const r = await fetch(du); if (r.ok) html = await r.text() } catch (__) {} }
    // the WEB paper has no metal — OUR psv-mirror rides third (our account, origin-locked; the
    // no-third-party law in the header stands: this worker is the same trust domain as the paper)
    if (!html) try { const r = await fetch('https://psv-mirror.sumbhodi.workers.dev/?url=' + encodeURIComponent(du)); if (r.ok) html = await r.text() } catch (__) {}
    if (!html) return []
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const out = [], seen = {}
    doc.querySelectorAll('a.result__a').forEach(a => {
      let href = a.getAttribute('href') || ''
      const m = /[?&]uddg=([^&]+)/.exec(href); if (m) { try { href = decodeURIComponent(m[1]) } catch (_) {} }
      if (!/^https?:\/\//i.test(href) || seen[href]) return
      seen[href] = 1
      const res = a.closest('.result, .result__body, .web-result') || a.parentElement
      const snip = res && res.querySelector('.result__snippet')
      let host = ''; try { host = new URL(href).host.replace(/^www\./, '') } catch (_) {}
      out.push({ lane: 'found', kickOverride: host || 'the web', src: host, title: strip(a.textContent), body: snip ? strip(snip.textContent) : '', link: href })
    })
    return out.slice(0, 14)
  }

  // ── the bar, mounted in the masthead ──
  function mount() {
    const SF = window.SF
    const head = document.querySelector('.sf-masthead')
    if (!head || !SF || document.getElementById('sf-search')) return
    const box = document.createElement('form')
    box.id = 'sf-search'; box.className = 'sf-search'
    box.innerHTML = `
      <button class="sf-plus" type="button" title="open ANYTHING in the Portal — a link, a saved .html, a video, an image, a local file — cleaned">＋</button>
      <button class="sf-surf" type="button" aria-pressed="false" title="surf the open web (DuckDuckGo) — results open clean in the Portal">surf</button>
      <input class="sf-q" type="search" placeholder="search the named sources… or paste a link / file" aria-label="search the named sources, or paste any link or file path to open it in the Portal">
      <button class="sf-go" type="submit">search</button>
      <button class="sf-back" type="button" hidden>← the feed</button>`
    head.appendChild(box)
    const q = box.querySelector('.sf-q'), back = box.querySelector('.sf-back'), surf = box.querySelector('.sf-surf'), plus = box.querySelector('.sf-plus')

    // ── the ＋ door (Sum 2026-07-22: "psv gets a plus, look at anything in portal") — open any link or
    //    local file (a saved .html strips clean, a video/image/audio plays) in the Portal. Enter is smart:
    //    a link OPENS, words SEARCH. ──
    const looksLikeLink = v => /^(https?|file):/i.test(v) || /^\//.test(v) || /^[\w.-]+\.[a-z]{2,}(\/|$|\?)/i.test(v)
    function openInPortal(v) {
      v = String(v || '').trim()
      if (!v) {   // empty ＋ → open SURF HOME (the blank browser: address bar + your recents)
        const R = (window.parent && window.parent.OZ_READER) || window.OZ_READER
        if (R && R.surf) { R.surf(); return }
        q.placeholder = 'paste a link or a file path — opens in the Portal'; q.focus(); return
      }
      if (!/^(https?|file):/i.test(v)) v = /^\//.test(v) ? 'file://' + v : 'https://' + v   // path → file://, bare domain → https
      const R = (window.parent && window.parent.OZ_READER) || window.OZ_READER
      if (R && R.read) R.read(v); else if (window.open) window.open(v, '_blank')
    }
    plus.addEventListener('click', () => openInPortal(q.value))

    // THE SURF edition (Sum 2026-07-25) sets scroll-surf → the board starts waxed: surf mode on,
    // the bar focused, the whole open sea behind the same Portal checkpoint + teleport.
    let surfOn = false
    let _snap = null, _snapY = 0   // the paper's own nodes, pocketed on the first dive off it (listeners intact)
    try { if (localStorage.getItem('scroll-surf') != null) { surfOn = true; surf.classList.add('on'); surf.setAttribute('aria-pressed', 'true'); q.placeholder = 'surf the open web…' } } catch (_) {}
    surf.addEventListener('click', () => {
      surfOn = !surfOn
      surf.classList.toggle('on', surfOn); surf.setAttribute('aria-pressed', surfOn ? 'true' : 'false')
      q.placeholder = surfOn ? 'surf the open web…' : 'search the named sources…'
      q.focus()
    })
    function resetBar() {
      back.hidden = true; q.value = ''
      if (surfOn) { surfOn = false; surf.classList.remove('on'); surf.setAttribute('aria-pressed', 'false'); q.placeholder = 'search the named sources…' }
    }
    // ← BACK (Sum 2026-07-27: "the feed took me back to top of feed not back to U"). re-attach the pocketed
    // paper exactly where it was; if we never pocketed one, fall back to a fresh render. NOT a page-1 reset —
    // that's the boat. wired to the masthead ← the feed AND an in-page ← back drawn at the top of results.
    function surfBack() {
      resetBar()
      const feed = SF.feed
      if (_snap) { feed.innerHTML = ''; feed.appendChild(_snap); _snap = null; if (SF.resume) SF.resume(); try { window.scrollTo(0, _snapY) } catch (_) {} }
      else { SF.render(true); try { window.scrollTo(0, 0) } catch (_) {} }
    }
    window.SF_HOME = surfBack
    back.addEventListener('click', surfBack)
    // the boat pinged home (page 1, handled in scroll.js) — just tidy this bar + drop the pocketed paper.
    window.addEventListener('storage', e => { if (e.key === 'oz-boat-home') { resetBar(); _snap = null } })

    // ── THE WAKE + THE CURATE BOX (Sum 2026-07-25: "column right is a list of links from previous
    //    searches, scrollable back, resets each session; drag a search to right to curate a few
    //    tabs; curate box stacks ABOVE history"). session-scoped on purpose — a wake dissolves. ──
    const jGet = (k, d) => { try { const v = JSON.parse(sessionStorage.getItem(k) || 'null'); return v == null ? d : v } catch (_) { return d } }
    const jSet = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
    const escT = s => { const d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML }
    function logWake(term, rows) {
      const wake = jGet('sf-wake', []).filter(w => w.q !== term)
      wake.unshift({ q: term, links: rows.slice(0, 8).map(r => ({ t: r.title, u: r.link })) })
      jSet('sf-wake', wake.slice(0, 20))
    }
    function drawWake() {
      const rail = SF.rail; if (!rail) return
      const pins = jGet('sf-pins', []), wake = jGet('sf-wake', [])
      rail.innerHTML = `
        <div class="sf-widget sf-pinzone"><h3>The Curate Box</h3>
          ${pins.length ? pins.map((p, i) => `<div class="sf-wake-link"><a href="${escT(p.u)}" data-wopen="${escT(p.u)}">${escT(p.t || p.u)}</a><button type="button" class="sf-unpin" data-unpin="${i}" aria-label="unpin ${escT(p.t || 'this tab')}">✕</button></div>`).join('')
                       : '<p class="sf-pin-hint">drag a result here — a few tabs worth keeping</p>'}
        </div>
        <div class="sf-widget"><h3>The Wake</h3>
          ${wake.length ? wake.map(w => `<div class="sf-wake-run"><b class="sf-wake-q" data-wq="${escT(w.q)}" role="button" tabindex="0">${escT(w.q)}</b>${w.links.map(l => `<div class="sf-wake-link"><a href="${escT(l.u)}" data-wopen="${escT(l.u)}">${escT(l.t || l.u)}</a></div>`).join('')}</div>`).join('')
                       : '<p class="sf-pin-hint">your past searches settle here — the wake clears when you sail off</p>'}
        </div>`
      const zone = rail.querySelector('.sf-pinzone')
      zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('over') })
      zone.addEventListener('dragleave', () => zone.classList.remove('over'))
      zone.addEventListener('drop', e => {
        e.preventDefault(); zone.classList.remove('over')
        try {
          const d = JSON.parse(e.dataTransfer.getData('text/plain'))
          if (!d || !/^https?:/i.test(d.u || '')) return
          const cur = jGet('sf-pins', []).filter(p => p.u !== d.u)
          cur.unshift({ t: d.t, u: d.u }); jSet('sf-pins', cur.slice(0, 6)); drawWake()
        } catch (_) {}
      })
      rail.querySelectorAll('[data-wopen]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openInPortal(a.getAttribute('data-wopen')) }))
      rail.querySelectorAll('[data-unpin]').forEach(b => b.addEventListener('click', () => { const cur = jGet('sf-pins', []); cur.splice(+b.getAttribute('data-unpin'), 1); jSet('sf-pins', cur); drawWake() }))
      rail.querySelectorAll('.sf-wake-q').forEach(b => {
        const go = () => runSearch(b.getAttribute('data-wq'), surfOn)
        b.addEventListener('click', go)
        b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go() } })
      })
    }
    // the search body, extracted so the newsie's psv_search hand can drive it via window.SF_SEARCH.
    async function runSearch(term, useSurf) {
      term = String(term || '').trim()
      if (!term) return
      if (typeof useSurf === 'boolean' && useSurf !== surfOn) {   // a caller can set the mode (named ↔ surf)
        surfOn = useSurf; surf.classList.toggle('on', surfOn); surf.setAttribute('aria-pressed', surfOn ? 'true' : 'false')
        q.placeholder = surfOn ? 'surf the open web…' : 'search the named sources…'
      }
      q.value = term
      back.hidden = false
      SF.stop()                       // the feed steps aside; the grid reshapes (center wide, rail = the wake)
      drawWake()
      const feed = SF.feed
      if (!_snap) { _snap = document.createDocumentFragment(); _snapY = window.scrollY || 0; while (feed.firstChild) _snap.appendChild(feed.firstChild) }   // pocket the paper on the FIRST dive so ← back = back to where you were
      else feed.innerHTML = ''        // already surfing → just clear the last results
      const inBack = document.createElement('button')   // an in-page ← back, right where the eye is (Sum: "surf needs an in-page back button somewhere")
      inBack.type = 'button'; inBack.className = 'sf-more sf-inpage-back'; inBack.textContent = '← back to the paper'
      inBack.setAttribute('aria-label', 'back to the paper, where you were'); inBack.style.cssText = 'margin:2px 0 14px'
      inBack.addEventListener('click', surfBack); feed.appendChild(inBack)
      const status = document.createElement('div')
      status.className = 'sf-found-head'
      status.textContent = surfOn ? `surfing the open web for “${term}”…` : `searching ${SOURCES.length} named sources for “${term}”…`
      feed.appendChild(status)

      let rows
      if (surfOn) {
        rows = await duckSearch(term)
        status.textContent = rows.length ? `the open web · ${rows.length} results — each opens clean in the Portal ↪` : ''
      } else {
        const said = {}
        rows = await search(term, (name, n, err) => {
          said[name] = err ? `${KICK[name]} unreachable` : `${KICK[name]} ${n}`
          status.textContent = SOURCES.map(s => said[s] || `${KICK[s]}…`).join('   ·   ')
        })
      }
      if (!rows.length) {
        const none = document.createElement('div')
        none.className = 'sf-empty'
        none.textContent = surfOn
          ? `the web came back empty for “${term}” (or the surf channel’s down) — try again, or flip back to the named sources.`
          : `nothing for “${term}”.\nthese are libraries, not the whole web — try the surf button, or a plainer word.`
        feed.appendChild(none)
        return
      }
      rows.forEach(r => {
        const c = SF.card(r)
        if (r.link) {   // a result is a tab you might keep — draggable into the curate box
          c.draggable = true
          c.addEventListener('dragstart', e => { try { e.dataTransfer.setData('text/plain', JSON.stringify({ t: r.title, u: r.link })) } catch (_) {} })
        }
        feed.appendChild(c)
      })
      logWake(term, rows)
      drawWake()
    }
    window.SF_SEARCH = (term, useSurf) => runSearch(term, useSurf)   // the newsie's psv_search seam
    // THE SURF REPORT (Sum 2026-07-25: "a different surf topic on each edition and just hit
    // fire — surf opens with fresh links each hour"). the surf edition auto-paddles out: the
    // topic of the hour, real live results, every wave through the Portal checkpoint.
    try {
      if (localStorage.getItem('scroll-surf') != null) {
        const SETS = ['james webb telescope latest images', 'new species discovered', 'deep sea creatures',
          'archaeology discovery', 'trending open source projects', 'robotics breakthrough',
          'solar power innovation', 'national park hidden gems', 'street art around the world',
          'jazz history', 'vintage computing', 'typography design', 'citizen science projects',
          'volcano eruption latest', 'mars rover news', 'urban gardening ideas',
          'woodworking craftsmanship', 'surprising word origins', 'old maps cartography',
          'independent film gems', 'board game design', 'rare bird sightings',
          'northern lights forecast', 'ocean cleanup progress']
        runSearch(SETS[new Date().getHours() % SETS.length], true)
      }
    } catch (_) {}
    // Enter is smart: paste a link (or a file path) → it OPENS in the Portal; type words → it SEARCHES.
    box.addEventListener('submit', e => {
      e.preventDefault()
      const v = q.value.trim()
      if (!surfOn && looksLikeLink(v)) openInPortal(v); else runSearch(v, surfOn)
    })
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount)
  else mount()
})()
// ─────────────────────────────────────────────────────────────────────────────
// THE PORT SIDE VIEW — its OWN COPY of the canon's curated public-domain shelf.
//
// SYNC, NOT LEAN (IC.md "borrow a copy, own it at the port"; Sum 2026-07-26: "standalone app needs a
// COPY — look, copy, and tweak reuse, no leaning on. this is what keeps breaking: 'access to'"). the
// paper is a standalone unit and must NEVER reach into ../clock at runtime. so the clock's proven
// curated arrays (lb-headlines-lanes.js PACKS) + Alexa N. Dria's canon stacks (~/Local/0z-desk/canon/:
// kjv-bible.txt, gita, qur'an, tao…) are COPIED here, verbatim, and OWNED by the scroll card.
//
// keep the copies in step by re-copying when the shelf grows — a build step, never a live import.
// Sum 2026-07-26: "we had a ton of bible and other verses in clock… everything from clock but time
// tools, even app paper got them." here they are, on the paper's own shelf.
// ─────────────────────────────────────────────────────────────────────────────
;(function () {
  const wrap = (arr, src) => arr.map(t => ({ title: t, src }))

  // ── SCRIPTURE + WISDOM TRADITIONS → the spirit lane (short form, one line each; the reference rides
  //    in the text, the tradition rides the kicker). copied from the clock's theology shelf. ──
  const bible = [   // KJV — public domain (US)
    'To every thing there is a season, and a time to every purpose under the heaven. — Ecclesiastes 3:1',
    'The Lord is my shepherd; I shall not want. — Psalm 23:1',
    'Be still, and know that I am God. — Psalm 46:10',
    'Let there be light. — Genesis 1:3',
    'Love thy neighbour as thyself. — Leviticus 19:18',
    'Blessed are the peacemakers: for they shall be called the children of God. — Matthew 5:9',
    'Ask, and it shall be given you; seek, and ye shall find. — Matthew 7:7',
    'And ye shall know the truth, and the truth shall make you free. — John 8:32',
    'Vanity of vanities, saith the Preacher; all is vanity. — Ecclesiastes 1:2',
    'A soft answer turneth away wrath: but grievous words stir up anger. — Proverbs 15:1',
    'Pride goeth before destruction, and an haughty spirit before a fall. — Proverbs 16:18',
    'Whatsoever thy hand findeth to do, do it with thy might. — Ecclesiastes 9:10',
    'Greater love hath no man than this, that a man lay down his life for his friends. — John 15:13',
    'Consider the lilies of the field, how they grow; they toil not, neither do they spin. — Matthew 6:28',
    'For what shall it profit a man, if he shall gain the whole world, and lose his own soul? — Mark 8:36',
    // MORE KJV (Sum 2026-07-27: "we have way more bible verses stored somewhere") — pulled VERBATIM from the
    // canon's own kjv-bible.txt, not from memory. the studio now shows every one (canon = origin 'p').
    'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life. — John 3:16',
    'In the beginning was the Word, and the Word was with God, and the Word was God. — John 1:1',
    'In the beginning God created the heaven and the earth. — Genesis 1:1',
    'And now abideth faith, hope, charity, these three; but the greatest of these is charity. — 1 Corinthians 13:13',
    'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up. — 1 Corinthians 13:4',
    'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me. — Psalm 23:4',
    'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint. — Isaiah 40:31',
    'Trust in the LORD with all thine heart; and lean not unto thine own understanding. — Proverbs 3:5',
    'Blessed are the meek: for they shall inherit the earth. — Matthew 5:5',
    'I am the way, the truth, and the life: no man cometh unto the Father, but by me. — John 14:6',
    'And we know that all things work together for good to them that love God, to them who are the called according to his purpose. — Romans 8:28',
    'Iron sharpeneth iron; so a man sharpeneth the countenance of his friend. — Proverbs 27:17',
    'Ye are the light of the world. A city that is set on an hill cannot be hid. — Matthew 5:14',
    'God is our refuge and strength, a very present help in trouble. — Psalm 46:1',
    'Thy word is a lamp unto my feet, and a light unto my path. — Psalm 119:105',
    'Train up a child in the way he should go: and when he is old, he will not depart from it. — Proverbs 22:6',
    'Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest. — Joshua 1:9',
    'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God? — Micah 6:8',
    'Jesus wept. — John 11:35',
    'A merry heart doeth good like a medicine: but a broken spirit drieth the bones. — Proverbs 17:22',
  ]
  const torah = [
    'Hear, O Israel: The LORD our God, the LORD is one. — Deuteronomy 6:4',
    'In the beginning God created the heaven and the earth. — Genesis 1:1',
    'Justice, justice shalt thou pursue. — Deuteronomy 16:20',
    'Be strong and of a good courage; fear not. — Deuteronomy 31:6',
    'Thou shalt not follow a multitude to do evil. — Exodus 23:2',
    'And thou shalt love thy neighbour as thyself. — Leviticus 19:18',
  ]
  const quran = [
    'In the name of God, the Most Gracious, the Most Merciful. — Qur\'an 1:1',
    'Indeed, with hardship comes ease. — Qur\'an 94:6',
    'God does not burden a soul beyond what it can bear. — Qur\'an 2:286',
    'Whoever saves one life, it is as if he had saved mankind entirely. — Qur\'an 5:32',
    'So remember Me; I will remember you. — Qur\'an 2:152',
  ]
  const vedas = [
    'Truth is one; the wise call it by many names. — Rig Veda 1.164.46',
    'Lead me from the unreal to the real. Lead me from darkness to light. Lead me from death to immortality. — Brihadaranyaka Upanishad 1.3.28',
    'Thou art that. — Chandogya Upanishad 6.8.7',
    'The Self is not born, nor does it ever die. — Katha Upanishad 1.2.18',
    'From joy all beings are born; by joy they live. — Taittiriya Upanishad 3.6',
  ]
  const gita = [
    'You have a right to your actions, but never to the fruits of your actions. — Bhagavad Gita 2.47',
    'The soul is neither born, nor does it ever die. — Bhagavad Gita 2.20',
    'Whenever righteousness declines and unrighteousness rises, I manifest myself. — Bhagavad Gita 4.7',
    'Better one\'s own duty, though imperfect, than another\'s duty well performed. — Bhagavad Gita 3.35',
    'Evenness of mind in success and failure — such evenness is called yoga. — Bhagavad Gita 2.48',
  ]
  const thelema = [
    'Do what thou wilt shall be the whole of the Law. — Aleister Crowley, The Book of the Law',
    'Love is the law, love under will. — Aleister Crowley, The Book of the Law',
    'Every man and every woman is a star. — Aleister Crowley, The Book of the Law',
    'One should strive to act with compassion and empathy toward all creatures. — The Satanic Temple, First Tenet',
    'The freedom of others should be respected, including the freedom to offend. — The Satanic Temple, Fourth Tenet',
    'Beliefs should conform to one\'s best scientific understanding of the world. — The Satanic Temple, Fifth Tenet',
  ]
  const freethought = [
    'The hands that help are better far than lips that pray. — Robert G. Ingersoll',
    'The time to be happy is now, and the place to be happy is here. — Robert G. Ingersoll',
    'The stupid are cocksure while the intelligent are full of doubt. — Bertrand Russell',
    'Extraordinary claims require extraordinary evidence. — Carl Sagan',
    'Is God willing to prevent evil, but not able? Then he is not omnipotent. — attributed to Epicurus',
    'It ain\'t what you don\'t know that gets you into trouble. It\'s what you know for sure that just ain\'t so. — attributed to Mark Twain',
  ]
  const manifest = [   // traditional woo, played straight — the "woo/wook" Sum asked back
    'Ask the universe. Be specific. The universe loves details.',
    'What you think about, you bring about.',
    'Gratitude is the frequency. Tune to it and abundance can hear you.',
    'Visualize it done. The feeling is the magnet.',
    'You are a magnet. Like attracts like. Choose your charge.',
    'Write it down as if it already happened. The pen is a wand.',
    'Raise your vibration and the right people find you.',
    'The universe rearranges itself to match your energy.',
    'Speak it aloud. Words are spells. That is why they call it spelling.',
    'Release the how. Your job is the what. Delivery is handled.',
    'The full moon releases. The new moon receives. Plan accordingly.',
    'Trust the timing. Nothing is late. Nothing is early.',
    'Protect your energy. Not everyone gets a ticket to your show.',
    'You did not find this line by accident.',
  ]

  // ── short quotes → the quote lane (the author rides the kicker via bylineOf). ──
  const quotes = [
    'The impediment to action advances action. What stands in the way becomes the way. — Marcus Aurelius',
    'The barn burned down — now I can see the moon. — Mizuta Masahide',
    'An old pond. A frog jumps in. The sound of water. — Bashō',
    'No man ever steps in the same river twice. — Heraclitus',
    'Fall seven times, stand up eight. — Japanese proverb',
    'The best time to plant a tree was twenty years ago. The second best time is now. — proverb',
  ]

  window.SF_CANON = {
    spirit: [].concat(
      wrap(bible, 'the Bible · KJV'),
      wrap(torah, 'the Tanakh'),
      wrap(quran, "the Qur'an"),
      wrap(vedas, 'the Vedas'),
      wrap(gita, 'the Bhagavad Gita'),
      wrap(thelema, 'the left-hand path'),
      wrap(freethought, 'the freethought shelf'),
      wrap(manifest, 'the manifestation shelf'),
      // THE GREATEST HITS — in the crate, benched by the rotation, one tap from the front (Sum 2026-07-26:
      // "leave John and James, toggled off but always available"). James 1:1 carries the ed's trans' egg:
      // the whole grand salutation, translated. $ is the house asterisk; "ed's trans'" the house footnote.
      [
        { title: 'James, a servant of God and of the Lord Jesus Christ, to the twelve tribes which are scattered abroad, greeting. — James 1:1', src: 'the Bible · KJV', body: 'ed’s trans’: [sic]"Hi"[sic]' },
        { title: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life. — John 3:16', src: 'the Bible · KJV' }
      ]
    ),
    quote: wrap(quotes, ''),
  }
})()
