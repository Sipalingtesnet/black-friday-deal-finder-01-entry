# TrueDeal — a Black Friday & Cyber Monday 2026 deal finder

[![Black Friday Deal Finder](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Rank](https://make.fun/badge/black-friday-deal-finder-01/Sipalingtesnet/black-friday-deal-finder-01-entry/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Reward](https://make.fun/badge/black-friday-deal-finder-01/Sipalingtesnet/black-friday-deal-finder-01-entry/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

TrueDeal is a static, no-build deal finder: 35 Black Friday deals from 13 stores, every one with the price the
store was actually charging, the store's own usual price, the discount worked out from those two numbers, the
minute the price was read, a link straight to the product page, and a plain-English verdict on whether it is
really a deal. It runs from `app/` alone — vanilla ES modules and one stylesheet, no framework, no network
requests, no fonts or images fetched from anywhere.

## How the deals were found and checked

I checked the prices myself on **Friday 27 November 2026** in two passes — **14:57–15:15 WIB** (07:57–08:15 UTC)
and a re-check at **20:05–20:15 WIB** (13:05–13:15 UTC) — using `curl` with a desktop Chrome User-Agent against
each store's own product page. Black Friday prices move, so where a number changed between the passes the site
shows the later one and the log records both. Where a store answered a bot
wall to a plain fetch, I read the same page through a read-only text reader (`r.jina.ai`), which returns the store
page's own words and numbers. For the Shopify-hosted stores I also read the store's own product data
(`/products/<handle>` and `/products.json`), which lists `price` next to `compare_at_price` for every variant, and
I confirmed the pair side by side on the product page for the first deals of each store.

Both numbers are recorded per deal in the price-check log (`deal-checks.md`, kept in the build scratch folder,
not shipped inside `app/`): product, store, store URL,
sale price, usual price, discount %, verdict, the page the price was read on, and the exact check time. The site's
data file (`app/deals.js`) carries the same numbers, and the check time is stored in UTC and shown in WIB.

Stores whose product pages blocked every read method (Amazon, Best Buy, Home Depot, Lowe's, Target, Walmart,
Newegg) contributed **no** deals. I would rather list 35 prices I read than 60 I half-guessed.

### What the verdicts mean

| Verdict | Rule | What it tells a shopper |
| --- | --- | --- |
| **REAL DEAL** | 40% or more off the store's own usual price | A big, genuine markdown, not a rounding-down dressed up as a sale. |
| **GOOD DEAL** | 20–39% off | A real saving, but the kind of discount these stores run more than once a season. |
| **LUKEWARM** | Under 20% off | Honest but small; the usual price is close to the sale price, and the site says so. |

Two deals on the site are deliberately LUKEWARM — a coffee advent calendar at 10% off and a couple of 20%-off
bundles that are really bundle pricing. Labelling them plainly is the point: a finder that calls everything a
"steal" is no use.

## The pages

- **`#/` — All deals.** Hero with the count, average discount, total savings and store count; a search box that
  matches product *and* store; category chips; store, minimum-discount (Any / 20%+ / 30%+ / 40%+ / 50%+) and sort
  (biggest discount, lowest price, highest savings, newest checked) selects. Cards show the product, store,
  category, big sale price, struck-through usual price, discount badge, money saved, verdict badge and the exact
  check time. The result count updates live and an empty result offers a working "Clear filters".
- **`#/deal/<id>` — Deal detail.** Prices, discount and savings; the verdict with its one-line reason; a
  "why this is (or isn't) a real deal" paragraph generated from the two verified prices; where the price was read;
  the check time; a button to the store's product page; and three similar deals from the same category.
- **`#/stores` — Stores.** One card per store with its deal count, best and average discount, a one-line note, its
  deals as links, and a link that filters the main list to that store.
- **`#/method` — How we check.** The method in plain English, what each verdict means, what the site refuses to do,
  and the full price-check log of all 35 deals with their check times.
- **`#/top` — Top 10.** The ten deepest discounts, ranked, each linking to its detail page.

Filters live in the URL hash (`#/?category=Tech&minDiscount=50`), so a filtered view can be bookmarked or sent to
someone, and the Back button undoes a filter.

## Why it is a good deal finder

1. Every price has a provenance: the store page it was read on and the minute it was read, shown on the card and
   again in the log.
2. The discount is computed from the sale and usual price at render time, so the badge, the saving and the detail
   page can never disagree.
3. The verdict is honest by design — three levels with a stated rule, and lukewarm deals are kept and labelled
   rather than hidden or inflated.
4. Search covers the store as well as the product, which is how people actually shop ("everything Satechi has").
5. Three filters combine and the count updates live, so narrowing 35 deals to the 7 that matter takes two clicks.
6. Sorting by money saved answers a different question from sorting by percentage, and both are one select away.
7. The store button is above the fold on a detail page, because the whole point is to get the shopper to the
   product.
8. The stores page shows which shops are actually discounting and by how much, instead of a wall of logos.
9. It works on a 390px phone: one column, controls stacked into a 2-up grid, chips that scroll, no sideways scroll.
10. It is tiny and fast — a handful of ES modules and one CSS file, no framework, no web fonts, no images.

## Running it

```bash
node serve.ts                 # serves app/ at http://localhost:8080
node serve.ts --port 3000     # another port
```

The site is plain static files, so any static server with `app/` at its root works. To build the hand-in bundle:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `app/` and `screenshots/` into the output directory and writes `dossier.json` with the kit's
`buildDossier`. `vendor/makefun-frontend.ts` is the kit's copy and is left untouched.

## Layout

```
app/index.html   the shell: header, nav, <main>, footer, module script
app/deals.js     the deal data — one array, one object per deal (single source of truth)
app/format.js    money, discount %, savings, check time in WIB, verdict colours, HTML escaping
app/filters.js   filter state in the URL hash, filtering, sorting, hero statistics
app/views.js     every page as markup: grid, detail, stores, method, top, 404
app/main.js      the hash router and the event wiring (the only DOM code)
app/style.css    the "midnight sale" theme and the phone layout
screenshots/     four real renders: desktop grid, deal detail, a filtered grid, a 390px phone view
```

## Licence

MIT — see `LICENSE`.
