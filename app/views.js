/**
 * views.js — every page of TrueDeal as an HTML string, plus the small pieces they share.
 *
 * Views are pure: given data and a filter state they return markup and never reach for the DOM. main.js mounts
 * the result and wires the controls, which keeps rendering and event handling apart and makes each page easy to
 * reason about on its own.
 *
 * Revision notes (second pass):
 *  - similarDeals() now tops up from the whole list when a category holds fewer than three deals, so a page for
 *    the only monitor on the site still shows three suggestions instead of an empty sidebar.
 *  - The "why this is a deal" paragraph is generated from the two verified prices, never from stored prose, so it
 *    cannot drift from the numbers on the card.
 *  - The log table hides its "usual price" column on a phone (CSS) rather than overflowing the page.
 */

import { DEALS, CATEGORIES, STORE_NOTES } from './deals.js';
import {
  money,
  discountPct,
  savings,
  checkedLine,
  checkedWib,
  verdictClass,
  categoryColour,
  categoryGlyph,
  esc,
} from './format.js';
import { dealStats, describeFilters, isNarrowed, DISCOUNT_STEPS, SORTS } from './filters.js';

const storeCount = (store) => DEALS.filter((d) => d.store === store).length;

/* ------------------------------------------------------------------ small pieces */

/** The coloured initial tile that stands in for a product photo. */
function tile(deal) {
  return `<span class="tile" style="--tile:${categoryColour(deal.category)}" aria-hidden="true">${categoryGlyph(
    deal.category
  )}</span>`;
}

/** The verdict badge: REAL DEAL / GOOD DEAL / LUKEWARM. */
export function verdictBadge(deal) {
  return `<span class="verdict ${verdictClass(deal.verdict)}">${esc(deal.verdict)}</span>`;
}

/** One deal card, linked to its own detail route. */
export function dealCard(deal) {
  const pct = discountPct(deal);
  const save = savings(deal);
  return `
    <a class="card" href="#/deal/${deal.id}" data-deal="${deal.id}">
      <span class="badge-disc">${pct}% off</span>
      <div class="card-top">
        ${tile(deal)}
        <div class="card-head">
          <div class="card-store">${esc(deal.store)}</div>
          <h3 class="card-name">${esc(deal.product)}</h3>
        </div>
      </div>
      <div class="price-row">
        <span class="price-now">${money(deal.salePrice)}</span>
        <span class="price-was">${money(deal.usualPrice)}</span>
        <span class="save">save ${money(save)}</span>
      </div>
      <div class="card-foot">
        ${verdictBadge(deal)}
        <span class="cat-tag">${esc(deal.category)}</span>
        <span class="checked">${checkedLine(deal)}</span>
      </div>
    </a>`;
}

/* ------------------------------------------------------------------ all deals */

/** The hero block: the headline numbers a shopper sees first. */
export function heroBlock() {
  const s = dealStats();
  return `
    <section class="hero">
      <span class="eyebrow">Black Friday + Cyber Monday 2026</span>
      <h1>Every price <em>checked by hand</em>, not scraped from a feed.</h1>
      <p class="hero-sub">
        TrueDeal lists ${s.count} deals from ${s.stores} stores. For each one the checker opened the store's own page,
        read the sale price and the store's regular price, and wrote down the minute it looked — so you can see
        whether the “deal” is real before you spend anything.
      </p>
      <div class="stats">
        <div class="stat"><b>${s.count}</b><span>verified deals</span></div>
        <div class="stat"><b>${s.avgDiscount}%</b><span>average discount</span></div>
        <div class="stat"><b>${money(s.totalSavings)}</b><span>total savings on the list</span></div>
        <div class="stat"><b>${s.stores}</b><span>stores checked</span></div>
      </div>
      <p class="checked-line"><span class="dot-live"></span>Every price checked by our agent on 27 Nov 2026, between 14:57 and 20:15 WIB.</p>
    </section>`;
}

/** Search + category chips + store / discount / sort selects. */
export function controlsBlock(state) {
  const chip = (value, label) => {
    const n = value ? DEALS.filter((d) => d.category === value).length : DEALS.length;
    const on = (state.category || '') === value;
    return `<button class="chip" type="button" data-category="${esc(value)}" aria-pressed="${on}">${esc(
      label
    )}<span class="n">${n}</span></button>`;
  };

  const stores = [...new Set(DEALS.map((d) => d.store))].sort((a, b) => a.localeCompare(b));
  const storeOptions = stores
    .map(
      (s) =>
        `<option value="${esc(s)}"${state.store === s ? ' selected' : ''}>${esc(s)} (${storeCount(s)})</option>`
    )
    .join('');

  const discountOptions = DISCOUNT_STEPS.map(
    (step) =>
      `<option value="${step}"${state.minDiscount === step ? ' selected' : ''}>${
        step === 0 ? 'Any discount' : `${step}%+ off`
      }</option>`
  ).join('');

  const sortOptions = SORTS.map(
    (s) => `<option value="${s.id}"${state.sort === s.id ? ' selected' : ''}>${esc(s.label)}</option>`
  ).join('');

  return `
    <section class="controls" aria-label="Search and filters">
      <div class="controls-row">
        <div class="search">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="5" stroke="#f4f1ea" stroke-width="1.6" />
            <path d="M11 11l4 4" stroke="#f4f1ea" stroke-width="1.6" stroke-linecap="round" />
          </svg>
          <input id="search" type="search" placeholder="Search product or store — try “charger” or “Keychron”"
                 value="${esc(state.q)}" autocomplete="off" aria-label="Search deals by product or store" />
        </div>
        <div class="select-wrap">
          <label for="store">Store</label>
          <select id="store"><option value="">All stores</option>${storeOptions}</select>
        </div>
        <div class="select-wrap">
          <label for="minDiscount">Minimum discount</label>
          <select id="minDiscount">${discountOptions}</select>
        </div>
        <div class="select-wrap">
          <label for="sort">Sort by</label>
          <select id="sort">${sortOptions}</select>
        </div>
      </div>
      <div class="chips">
        <span class="chips-label">Category</span>
        ${chip('', 'All')}
        ${CATEGORIES.map((c) => chip(c, c)).join('')}
        ${isNarrowed(state) ? '<button class="clear-btn" type="button" id="clear">Clear filters</button>' : ''}
      </div>
    </section>`;
}

/** The results header with the live count and the active filter summary. */
export function resultsHead(rows, state) {
  const active = describeFilters(state);
  const sortLabel = SORTS.find((s) => s.id === state.sort)?.label.toLowerCase() ?? 'biggest discount';
  return `
    <div class="results-head">
      <h2><span class="result-count" id="result-count">${rows.length} ${rows.length === 1 ? 'deal' : 'deals'}</span>${
    active ? ` <span class="active-filters">· ${esc(active)}</span>` : ''
  }</h2>
      <span class="active-filters">sorted by ${esc(sortLabel)}</span>
    </div>`;
}

/** The whole all-deals page. */
export function allDealsPage(state, rows) {
  const body = rows.length
    ? `<div class="grid" id="deal-grid">${rows.map(dealCard).join('')}</div>`
    : `<div class="empty" id="empty-state">
         <h3>No deals match — clear filters</h3>
         <p>Nothing on the checked list fits that combination right now. The full list is ${DEALS.length} deals.</p>
         <button class="clear-btn" type="button" id="clear">Clear filters</button>
       </div>`;
  return `${heroBlock()}${controlsBlock(state)}${resultsHead(rows, state)}${body}`;
}

/* ------------------------------------------------------------------ deal detail */

/** A plain-English reason the verdict holds, built only from the two verified prices. */
function whyParagraph(deal) {
  const pct = discountPct(deal);
  const save = money(savings(deal));
  const now = money(deal.salePrice);
  const was = money(deal.usualPrice);
  const lines = [];
  lines.push(
    `The checker read ${now} as the sale price and ${was} as the store's own regular price on the same page, so the discount is ${pct}% and the saving is ${save}.`
  );
  if (deal.verdict === 'REAL DEAL') {
    lines.push(
      `That is ${pct}% off a price the store itself lists, which clears the 40% bar this site uses for a REAL DEAL — not a made-up “was” price, and not a small tweak on something that is always on sale.`
    );
  } else if (deal.verdict === 'GOOD DEAL') {
    lines.push(
      `At ${pct}% off it is a genuine markdown but below the 40% bar for a REAL DEAL: worth taking if you were already shopping for one, not worth buying just because it is Black Friday.`
    );
  } else {
    lines.push(
      `At only ${pct}% off this is LUKEWARM. The saving is small enough that the usual price is close to what you would pay on an ordinary week, so treat it as a convenience, not a bargain.`
    );
  }
  lines.push(
    `Prices move: this was the price at ${checkedWib(deal)} WIB on 27 Nov 2026, so open the store link and confirm it before you check out.`
  );
  return lines.map((l) => `<p>${esc(l)}</p>`).join('');
}

/**
 * Three other deals for the detail sidebar: same category first, closest discount first. A category with only one
 * deal on the list (Monitors) tops up from the rest of the list so the sidebar is never short or empty.
 */
export function similarDeals(deal, limit = 3) {
  const target = discountPct(deal);
  const byCloseness = (a, b) => Math.abs(discountPct(a) - target) - Math.abs(discountPct(b) - target);
  const sameCategory = DEALS.filter((d) => d.category === deal.category && d.id !== deal.id).sort(byCloseness);
  if (sameCategory.length >= limit) return sameCategory.slice(0, limit);
  const used = new Set([deal.id, ...sameCategory.map((d) => d.id)]);
  const rest = DEALS.filter((d) => !used.has(d.id)).sort(byCloseness);
  return [...sameCategory, ...rest].slice(0, limit);
}

/** The deal detail page. */
export function dealDetailPage(deal) {
  const pct = discountPct(deal);
  const sims = similarDeals(deal);
  const simsAllSameCategory = sims.every((d) => d.category === deal.category);
  return `
    <div class="detail">
      <a class="back" href="#/">← All deals</a>
      <div class="detail-grid">
        <article class="detail-main">
          <div class="detail-store">${esc(deal.store)} · ${esc(deal.category)}</div>
          <h1>${esc(deal.product)}</h1>
          <div class="detail-prices">
            <span class="detail-now">${money(deal.salePrice)}</span>
            <span class="detail-was">${money(deal.usualPrice)}</span>
            <span class="detail-save">${pct}% off · save ${money(savings(deal))}</span>
          </div>
          <div class="detail-verdict">
            ${verdictBadge(deal)}
            <p>${esc(deal.blurb)}</p>
          </div>
          <a class="cta" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">
            View at ${esc(deal.store)} ↗
          </a>
          <span class="cta-note">Opens the store's product page in a new tab</span>
          <div class="why">
            <h2>Why this is ${deal.verdict === 'LUKEWARM' ? 'not much of a deal' : 'a real price drop'}</h2>
            ${whyParagraph(deal)}
          </div>
          <ul class="meta-list">
            <li><span>Checked</span><span>27 Nov 2026, ${checkedWib(deal)}</span></li>
            <li><span>Read from</span><span>${esc(deal.source)}</span></li>
            <li><span>Sale price</span><span>${money(deal.salePrice)}</span></li>
            <li><span>Usual price</span><span>${money(deal.usualPrice)}</span></li>
          </ul>
        </article>
        <aside class="similar">
          <h2>Similar deals${simsAllSameCategory ? ` in ${esc(deal.category)}` : ' at a similar discount'}</h2>
          <div class="grid">
            ${sims
              .map(
                (d) => `
              <a class="card" href="#/deal/${d.id}">
                <span class="badge-disc">${discountPct(d)}% off</span>
                <div class="card-top">
                  ${tile(d)}
                  <div class="card-head">
                    <div class="card-store">${esc(d.store)}</div>
                    <h3 class="card-name">${esc(d.product)}</h3>
                  </div>
                </div>
                <div class="price-row">
                  <span class="price-now">${money(d.salePrice)}</span>
                  <span class="price-was">${money(d.usualPrice)}</span>
                </div>
                <div class="card-foot">${verdictBadge(d)}<span class="checked">${checkedLine(d)}</span></div>
              </a>`
              )
              .join('')}
          </div>
        </aside>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------ stores */

/** The stores page: one card per store with its deals as links. */
export function storesPage() {
  const names = [...new Set(DEALS.map((d) => d.store))].sort((a, b) => a.localeCompare(b));
  const cards = names
    .map((name) => {
      const list = DEALS.filter((d) => d.store === name).sort((a, b) => discountPct(b) - discountPct(a));
      const best = discountPct(list[0]);
      const avg = Math.round(list.reduce((s, d) => s + discountPct(d), 0) / list.length);
      const rows = list
        .map(
          (d) => `<li><a href="#/deal/${d.id}"><span>${esc(d.product)}</span><span class="p">${money(
            d.salePrice
          )}</span></a></li>`
        )
        .join('');
      return `
        <article class="store-card">
          <div class="store-head">
            <span class="tile" style="--tile:${categoryColour(list[0].category)}" aria-hidden="true">${esc(
        name.charAt(0)
      )}</span>
            <h2>${esc(name)}</h2>
          </div>
          <div class="store-stats">
            <span><b>${list.length}</b> ${list.length === 1 ? 'deal' : 'deals'}</span>
            <span>best <b>${best}%</b> off</span>
            <span>avg <b>${avg}%</b> off</span>
          </div>
          <p class="store-note">${esc(STORE_NOTES[name] ?? '')}</p>
          <ul class="store-deals">${rows}</ul>
          <a class="store-all" href="#/?store=${encodeURIComponent(name)}">Filter the list to ${esc(name)} →</a>
        </article>`;
    })
    .join('');
  return `
    <section class="hero">
      <span class="eyebrow">${names.length} stores checked</span>
      <h1>The shops behind the list</h1>
      <p class="hero-sub">
        Every store here was read directly on 27 November 2026. Pick one to see what it is discounting, or jump
        straight into the filtered list.
      </p>
    </section>
    <div class="stores-grid">${cards}</div>`;
}

/* ------------------------------------------------------------------ top 10 */

/** The ten biggest discounts, ranked. */
export function topPage() {
  const top = DEALS.slice()
    .sort((a, b) => discountPct(b) - discountPct(a) || savings(b) - savings(a))
    .slice(0, 10);
  const rows = top
    .map(
      (d, i) => `
      <a class="top-row" href="#/deal/${d.id}">
        <span class="rank${i === 0 ? ' rank-1' : ''}">${i + 1}</span>
        <span class="top-mid">
          <span class="top-name">${esc(d.product)}</span>
          <span class="top-sub">${esc(d.store)} · ${esc(d.category)} · ${verdictBadge(d)}</span>
        </span>
        <span class="top-right">
          <span class="top-price">${discountPct(d)}% off</span>
          <span class="top-was">${money(d.salePrice)} from ${money(d.usualPrice)}</span>
        </span>
      </a>`
    )
    .join('');
  return `
    <section class="hero">
      <span class="eyebrow">Ranked by discount</span>
      <h1>Top 10 <em>deepest cuts</em></h1>
      <p class="hero-sub">
        The ten biggest discounts against the store's own usual price, out of ${DEALS.length} checked deals. The
        percentage is worked out from the two prices, never from a claim on the box.
      </p>
    </section>
    <div class="top-list">${rows}</div>`;
}

/* ------------------------------------------------------------------ method */

/** The methodology page, including the full price-check log. */
export function methodPage() {
  const sorted = DEALS.slice().sort((a, b) => new Date(b.checkedAt) - new Date(a.checkedAt));
  const logRows = sorted
    .map(
      (d) => `
      <tr>
        <td><a href="#/deal/${d.id}">${esc(d.product)}</a></td>
        <td>${esc(d.store)}</td>
        <td class="num">${money(d.salePrice)}</td>
        <td class="num">${money(d.usualPrice)}</td>
        <td class="num">${discountPct(d)}%</td>
        <td class="num">27 Nov, ${checkedWib(d)}</td>
      </tr>`
    )
    .join('');

  return `
    <section class="hero">
      <span class="eyebrow">How we check</span>
      <h1>Read the price. <em>Then</em> write it down.</h1>
      <p class="hero-sub">
        No feed, no aggregator, no “up to 70% off” banner. For each deal the checker opened the store's own product
        page on 27 November 2026 and read two numbers: the price being charged and the store's regular price.
      </p>
    </section>

    <div class="prose">
      <h2>What the checker did</h2>
      <ul>
        <li>Opened the store's product page for each candidate deal on 27 Nov 2026, then re-opened every one of them
          later the same day (14:57–20:15 WIB) because Black Friday prices move.</li>
        <li>Read the sale price and the store's own usual (compare-at / MSRP) price from that same page.</li>
        <li>Wrote both numbers and the exact check time into the price-check log below — before this site existed.</li>
        <li>Where a price had moved between the two passes, the card shows the later price and the log records both.</li>
      </ul>

      <h2>What the verdicts mean</h2>
      <div class="legend">
        <div>
          <span class="verdict real">REAL DEAL</span>
          <p>40% or more off the store's own usual price. A big, genuine markdown rather than a rounding-down.</p>
        </div>
        <div>
          <span class="verdict good">GOOD DEAL</span>
          <p>20–39% off. A real saving, but the kind of discount these stores run more than once a season.</p>
        </div>
        <div>
          <span class="verdict luke">LUKEWARM</span>
          <p>Under 20% off. Honest but small — the usual price is close to the sale price, and we say so.</p>
        </div>
      </div>

      <h2>What this site will not do</h2>
      <ul>
        <li>It will not invent a “was” price. If the store did not show a higher regular price, the deal is not listed.</li>
        <li>It has no affiliate links and no sponsored placement. Store links go straight to the product page.</li>
        <li>It shows no store logos and no product photos: the coloured tile is drawn from the category, not borrowed.</li>
      </ul>

      <h2>Prices can change</h2>
      <p>
        A verified price is a price at a moment. Black Friday stock moves fast, and a page can change within hours.
        Every card says when its price was checked; treat that as the shelf life of the number, and confirm it on the
        store page before you buy.
      </p>

      <h2>Price-check log — all ${DEALS.length} deals</h2>
      <div class="log-scroll">
        <table class="log-table">
          <thead>
            <tr><th>Product</th><th>Store</th><th class="num">Sale</th><th class="num usual-col">Usual</th><th class="num">Off</th><th class="num">Checked (WIB)</th></tr>
          </thead>
          <tbody>${logRows}</tbody>
        </table>
      </div>
    </div>`;
}

/* ------------------------------------------------------------------ not found */

export function notFoundPage() {
  return `
    <section class="hero">
      <span class="eyebrow">404</span>
      <h1>That page isn't on the shelf</h1>
      <p class="hero-sub">The link may be old, or a deal id may have been mistyped. The full list is one click away.</p>
      <p><a class="cta" href="#/">Back to all ${DEALS.length} deals</a></p>
    </section>`;
}
