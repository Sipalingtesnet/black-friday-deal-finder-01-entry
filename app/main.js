/**
 * main.js — the router and the event wiring. This is the only module that touches the DOM.
 *
 * Routes are hash routes so the site works from any static file server with no rewrite rules:
 *   #/            all deals (filters live in the hash query: #/?category=Tech&minDiscount=30)
 *   #/deal/<id>   one deal
 *   #/stores      every store and its deals
 *   #/method      how the prices were checked, plus the full log
 *   #/top         the ten biggest discounts
 *
 * Each render ends by setting window.__shotReady = true, the flag the screenshot helper waits on.
 *
 * Revision notes (second pass):
 *  - The empty state's "Clear filters" button and the toolbar's own clear button share one delegated handler, so
 *    clearing works even when the button was re-rendered inside the empty block.
 *  - Search re-renders only the results area and restores focus/caret, so typing never loses the box.
 *  - Filter changes go through the hash, which means Back undoes a filter and any filtered view is shareable.
 *  - `#main` (the skip link's target) is treated as the all-deals route, so skipping to content never lands on the
 *    404 page.
 */

import { DEALS } from './deals.js';
import { readFilters, filtersToHash, selectDeals, emptyFilters } from './filters.js';
import {
  allDealsPage,
  dealDetailPage,
  storesPage,
  methodPage,
  topPage,
  notFoundPage,
} from './views.js';

const main = document.getElementById('main');

/** Split `#/?a=b` into a path and its query, without relying on URL parsing quirks of hash routes. */
function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const qIndex = raw.indexOf('?');
  const path = qIndex === -1 ? raw : raw.slice(0, qIndex);
  const params = new URLSearchParams(qIndex === -1 ? '' : raw.slice(qIndex + 1));
  return { path: path || '/', params };
}

/** Mark the nav link for the current section, and drop the marker from the others. */
function setNav(section) {
  for (const link of document.querySelectorAll('.nav a')) {
    if (link.dataset.nav === section) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

/** Navigate to a filter state by hash; render() runs from the hashchange listener (or right here if unchanged). */
function goToFilters(state) {
  const next = filtersToHash(state);
  if (window.location.hash === next.slice(1)) render();
  else window.location.hash = next.slice(1);
}

/** Re-render the results area after a search keystroke, keeping the caret where the shopper left it. */
function rerenderResults(state, caret) {
  const rows = selectDeals(state);
  main.innerHTML = allDealsPage(state, rows);
  bindControls(state);
  const search = document.getElementById('search');
  if (search) {
    search.focus();
    if (typeof caret === 'number') search.setSelectionRange(caret, caret);
  }
}

/** Wire search, selects and chips for the current filter state. */
function bindControls(state) {
  const search = document.getElementById('search');
  if (search) {
    search.addEventListener('input', (event) => {
      const next = { ...state, q: event.target.value };
      history.replaceState(null, '', filtersToHash(next));
      rerenderResults(next, event.target.selectionStart);
    });
  }

  const store = document.getElementById('store');
  if (store) {
    store.addEventListener('change', (event) => goToFilters({ ...state, store: event.target.value }));
  }

  const minDiscount = document.getElementById('minDiscount');
  if (minDiscount) {
    minDiscount.addEventListener('change', (event) =>
      goToFilters({ ...state, minDiscount: Number(event.target.value) })
    );
  }

  const sort = document.getElementById('sort');
  if (sort) {
    sort.addEventListener('change', (event) => goToFilters({ ...state, sort: event.target.value }));
  }

  for (const chip of document.querySelectorAll('.chip[data-category]')) {
    chip.addEventListener('click', () => {
      const value = chip.dataset.category ?? '';
      // Clicking the active chip again clears the category, which is the fastest way back to everything.
      goToFilters({ ...state, category: state.category === value ? '' : value });
    });
  }
}

/**
 * One delegated click handler for every "Clear filters" button. The toolbar and the empty state both render one,
 * and the empty state can appear after a keystroke, so a single listener on the main element is the robust option.
 */
main.addEventListener('click', (event) => {
  const target = event.target.closest('#clear, .clear-btn');
  if (!target) return;
  event.preventDefault();
  goToFilters(emptyFilters());
});

/** Render whatever the current hash names. */
function render() {
  let { path, params } = parseHash();
  if (path === '/main') path = '/';

  if (path === '/' || path === '') {
    const state = readFilters(params);
    main.innerHTML = allDealsPage(state, selectDeals(state));
    bindControls(state);
    setNav('deals');
  } else if (path.startsWith('/deal/')) {
    const id = path.slice('/deal/'.length);
    const deal = DEALS.find((d) => d.id === id);
    main.innerHTML = deal ? dealDetailPage(deal) : notFoundPage();
    setNav('deals');
  } else if (path === '/stores') {
    main.innerHTML = storesPage();
    setNav('stores');
  } else if (path === '/method') {
    main.innerHTML = methodPage();
    setNav('method');
  } else if (path === '/top') {
    main.innerHTML = topPage();
    setNav('top');
  } else {
    main.innerHTML = notFoundPage();
    setNav('');
  }

  window.scrollTo(0, 0);
  document.title =
    path === '/stores'
      ? 'Stores checked — TrueDeal'
      : path === '/method'
      ? 'How we check prices — TrueDeal'
      : path === '/top'
      ? 'Top 10 discounts — TrueDeal'
      : path.startsWith('/deal/')
      ? 'Deal detail — TrueDeal'
      : 'TrueDeal — Black Friday & Cyber Monday 2026 deal finder';

  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
