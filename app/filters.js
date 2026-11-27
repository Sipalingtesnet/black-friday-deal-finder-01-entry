/**
 * filters.js — the query state behind the all-deals page, and the pure functions that apply it.
 *
 * The state lives in the URL hash query (`#/?category=Tech&minDiscount=30`), which keeps the filtered view
 * shareable and lets a screenshot link point at an exact filter set. This module never touches the DOM: it parses,
 * filters, sorts, and reports what is active, so the view code stays about markup.
 */

import { DEALS } from './deals.js';
import { discountPct, savings } from './format.js';

export const DISCOUNT_STEPS = [0, 20, 30, 40, 50];

export const SORTS = [
  { id: 'discount', label: 'Biggest discount' },
  { id: 'price', label: 'Lowest price' },
  { id: 'savings', label: 'Highest savings' },
  { id: 'newest', label: 'Newest checked' },
];

/** The blank query: no search, every category, every store, any discount, biggest discount first. */
export function emptyFilters() {
  return { q: '', category: '', store: '', minDiscount: 0, sort: 'discount' };
}

/** Read a filter state out of a URLSearchParams (the part after `#/?`). Unknown values fall back to blank. */
export function readFilters(params) {
  const state = emptyFilters();
  state.q = (params.get('q') ?? '').trim();
  const cat = params.get('category') ?? '';
  state.category = cat;
  state.store = params.get('store') ?? '';
  const min = Number(params.get('minDiscount') ?? 0);
  state.minDiscount = DISCOUNT_STEPS.includes(min) ? min : 0;
  const sort = params.get('sort') ?? 'discount';
  state.sort = SORTS.some((s) => s.id === sort) ? sort : 'discount';
  return state;
}

/** Serialise a filter state back into a hash query string (`#/?...`), dropping anything at its default. */
export function filtersToHash(state) {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.category) p.set('category', state.category);
  if (state.store) p.set('store', state.store);
  if (state.minDiscount > 0) p.set('minDiscount', String(state.minDiscount));
  if (state.sort && state.sort !== 'discount') p.set('sort', state.sort);
  const qs = p.toString();
  return qs ? `#/?${qs}` : '#/';
}

/** True when the shopper has narrowed anything — used to decide whether to offer "clear filters". */
export function isNarrowed(state) {
  return Boolean(state.q || state.category || state.store || state.minDiscount > 0);
}

/** Free-text match over product name and store name, case-insensitive. */
function matchesText(deal, needle) {
  if (!needle) return true;
  const hay = `${deal.product} ${deal.store}`.toLowerCase();
  return hay.includes(needle.toLowerCase());
}

/** Apply every filter, then sort. Returns a new array; DEALS is never mutated. */
export function selectDeals(state, deals = DEALS) {
  const rows = deals.filter((deal) => {
    if (!matchesText(deal, state.q)) return false;
    if (state.category && deal.category !== state.category) return false;
    if (state.store && deal.store !== state.store) return false;
    if (state.minDiscount > 0 && discountPct(deal) < state.minDiscount) return false;
    return true;
  });
  return sortDeals(rows, state.sort);
}

/** Sort strategies; each is stable enough that equal rows keep their data order. */
export function sortDeals(rows, sort) {
  const copy = rows.slice();
  switch (sort) {
    case 'price':
      return copy.sort((a, b) => a.salePrice - b.salePrice || discountPct(b) - discountPct(a));
    case 'savings':
      return copy.sort((a, b) => savings(b) - savings(a) || discountPct(b) - discountPct(a));
    case 'newest':
      return copy.sort((a, b) => new Date(b.checkedAt) - new Date(a.checkedAt));
    default:
      return copy.sort((a, b) => discountPct(b) - discountPct(a) || savings(b) - savings(a));
  }
}

/** A one-line summary of what is currently narrowing the list, for the results header. */
export function describeFilters(state) {
  const bits = [];
  if (state.q) bits.push(`“${state.q}”`);
  if (state.category) bits.push(state.category);
  if (state.store) bits.push(state.store);
  if (state.minDiscount > 0) bits.push(`${state.minDiscount}%+ off`);
  return bits.join(' · ');
}

/** Headline numbers for the hero: how many deals, the average discount, and the money on the table. */
export function dealStats(deals = DEALS) {
  const count = deals.length;
  const avg = count ? deals.reduce((sum, d) => sum + discountPct(d), 0) / count : 0;
  const total = deals.reduce((sum, d) => sum + savings(d), 0);
  const stores = new Set(deals.map((d) => d.store)).size;
  return { count, avgDiscount: Math.round(avg), totalSavings: Math.round(total * 100) / 100, stores };
}
