/**
 * format.js — turning raw deal numbers and timestamps into the strings the pages show.
 *
 * Everything the UI prints about money, discounts and check times goes through here, so a card, a detail page and
 * the price-check log can never disagree about a price. Discount and savings are always recomputed from
 * (usualPrice - salePrice) rather than stored, which is why the numbers on the site always add up.
 */

/** US dollar formatting, no cents when the amount is whole (stores list both $34 and $48.99). */
export function money(value) {
  const cents = Math.round(value * 100) / 100;
  const whole = Number.isInteger(cents);
  return (
    '$' +
    cents.toLocaleString('en-US', {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}

/** Percent off, rounded to the nearest whole percent — the same number the badge shows. */
export function discountPct(deal) {
  return Math.round(((deal.usualPrice - deal.salePrice) / deal.usualPrice) * 100);
}

/** Money saved against the usual price, in dollars. */
export function savings(deal) {
  return Math.round((deal.usualPrice - deal.salePrice) * 100) / 100;
}

/**
 * "15:14 WIB" — the check time in the shopper's zone (WIB, UTC+7). The data stores UTC so the log stays
 * unambiguous; only this display step shifts it.
 */
export function checkedWib(deal) {
  const d = new Date(deal.checkedAt);
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const mm = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

/** The full check line a card carries: "Checked 27 Nov 2026, 15:14 WIB". */
export function checkedLine(deal) {
  return `Checked 27 Nov 2026, ${checkedWib(deal)}`;
}

/** Verdict → the CSS class that colours its badge. */
export function verdictClass(verdict) {
  if (verdict === 'REAL DEAL') return 'real';
  if (verdict === 'GOOD DEAL') return 'good';
  return 'luke';
}

/** A colour per category, used for the initial tile on each card (no logos, no images). */
const TILE_COLOURS = {
  Tech: '#ffb638',
  'Phone Accessories': '#7fc4ff',
  Keyboards: '#c9a4ff',
  Gaming: '#ff8f6b',
  Monitors: '#6fe3d2',
  'Bedding & Bath': '#ffd1e3',
  'Home & Kitchen': '#b8e986',
  Fashion: '#ffa3c7',
};

export function categoryColour(category) {
  return TILE_COLOURS[category] ?? '#9a9aac';
}

/** First letter of a category, for the tile glyph. */
export function categoryGlyph(category) {
  return category.charAt(0).toUpperCase();
}

/** Escape a string before it goes into an HTML template (product names carry quotes and ampersands). */
export function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
