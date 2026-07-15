/* ============================================================
   HANDMADE BLOSSOMS — Search Overlay JS
   Live predictive search with popular + recent searches
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const overlay      = document.getElementById('search-overlay');
  if (!overlay) return;

  const input        = overlay.querySelector('.search-overlay-input');
  const clearBtn     = overlay.querySelector('.search-clear-btn');
  const resultsSection  = overlay.querySelector('#search-products-section');
  const defaultSection  = overlay.querySelector('#search-default-section');
  const noResults       = overlay.querySelector('#search-no-results');
  const resultsList     = overlay.querySelector('#search-results-list');
  const recentList      = overlay.querySelector('#search-recent-list');

  const RECENT_KEY = 'hb_recent_searches';

  /* ── Recent searches (session) ──────────────────────── */
  function getRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; }
    catch { return []; }
  }
  function addRecent(term) {
    const list = getRecent().filter(t => t !== term);
    list.unshift(term);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
  }

  function renderRecent() {
    if (!recentList) return;
    const list = getRecent();
    recentList.innerHTML = list.length
      ? list.map(t => `<a href="shop.html?q=${encodeURIComponent(t)}" class="search-tag" data-term="${t}">${t}</a>`).join('')
      : '<span style="font-size:13px;color:var(--color-taupe)">No recent searches</span>';
  }

  /* ── Render product results ──────────────────────────── */
  function renderResults(products) {
    if (!resultsList) return;
    resultsList.innerHTML = products.map(p => `
      <a class="search-result-item" href="product.html?id=${p.id}" data-product-id="${p.id}">
        <img class="search-result-img" src="${p.image}" alt="${p.imageAlt || p.name}" loading="lazy">
        <div class="search-result-info">
          <div class="search-result-name">${p.name}</div>
          <div class="search-result-cat">${p.category}</div>
        </div>
        <div class="search-result-price">${Store.Products.formatPrice(p.price)}</div>
      </a>
    `).join('');
  }

  /* ── Main search handler ─────────────────────────────── */
  const doSearch = debounce((query) => {
    const q = query.trim();

    clearBtn?.classList.toggle('visible', q.length > 0);

    if (!q) {
      defaultSection?.classList.remove('hidden');
      resultsSection?.classList.add('hidden');
      noResults?.classList.add('hidden');
      renderRecent();
      return;
    }

    const products = Store.Products.search(q);

    defaultSection?.classList.add('hidden');
    if (products.length) {
      resultsSection?.classList.remove('hidden');
      noResults?.classList.add('hidden');
      renderResults(products);
    } else {
      resultsSection?.classList.add('hidden');
      noResults?.classList.remove('hidden');
      // populate suggestions in no-results
      const suggWrap = overlay.querySelector('.search-suggestions');
      if (suggWrap) {
        const popular = ['Anniversary Bouquet', 'Blush Peony', 'Wedding', 'Gift'];
        suggWrap.innerHTML = popular.map(t =>
          `<a class="search-tag" href="shop.html?q=${encodeURIComponent(t)}">${t}</a>`
        ).join('');
      }
    }
  }, 250);

  input?.addEventListener('input', (e) => doSearch(e.target.value));

  clearBtn?.addEventListener('click', () => {
    if (input) { input.value = ''; input.focus(); }
    doSearch('');
  });

  // Clicking a result saves to recent
  resultsList?.addEventListener('click', (e) => {
    const link = e.target.closest('.search-result-item');
    if (link && input?.value) addRecent(input.value.trim());
  });

  // Popular search tags
  overlay.querySelectorAll('.search-tag[data-term]').forEach(tag => {
    tag.addEventListener('click', () => addRecent(tag.dataset.term));
  });

  // Submit search on Enter
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      addRecent(input.value.trim());
      window.location.href = `shop.html?q=${encodeURIComponent(input.value.trim())}`;
    }
  });

  // Init recent on open
  window.addEventListener('searchOverlay:open', () => { renderRecent(); doSearch(''); });

  // Clear input when closed
  window.addEventListener('searchOverlay:close', () => {
    if (input) input.value = '';
    doSearch('');
  });

  renderRecent();
});
