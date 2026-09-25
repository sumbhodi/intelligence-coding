# Case 037 — The Login Toll Booth
*Filed: 2026-07-24 | Velvet Latrine*

**What failed:** Typing "cloudflare login" into Google to reach a service you already pay for serves you a wall of paid ads first — lookalikes, resellers, "experts," competitors bidding on the brand's own name — before the actual door. The direct URL (`dash.cloudflare.com`) exists, is short, and is never what the results lead with. Ten minutes of ad-fighting to open your own account. This is true for nearly every service with a login page: the search engine auctions the path to your own front door back to you.

**Human cost:** Minutes per login, multiplied by every service, every session, forever. Worse for anyone who can't visually skim past sponsored results fast — the ads are *designed* to read as the real door. Phishing lives in exactly this gap.

**Who it fails:** Everyone who navigates by search instead of by memorized URL — which is most humans, most of the time. Especially accessibility users on screen readers or switch nav, for whom "skip the first five sponsored results" is real labor, not a flick of the eyes.

**oz feature:** The direct-door book. The SURF's domain memory + the paper's named-sources search already point this way: **oz never sends you through a search engine to reach a door it already knows.** Every service the human uses gets its true URL remembered once and served first — the Port answers "cloudflare" with `dash.cloudflare.com`, not an auction. Deep links preferred over front doors (`dash.cloudflare.com/?to=/:account/add-site` lands ON the button).

**Classification:** *Velvet Latrine* — intentional. The search engine's product is the toll booth itself: the brand pays to defend its own name, the impostors pay to squat it, and the human pays in minutes and phishing risk. The door was always free. The path to it was sold.
