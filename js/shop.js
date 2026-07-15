/* ============================================================
   HANDMADE BLOSSOMS — Shop Page JS
   Filtering, sorting, grid rendering, load more
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('shop-page')) return;

  const grid       = document.getElementById('product-grid');
  const countEl    = document.getElementById('shop-count');
  const sortSelect = document.getElementById('sort-select');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const loadMoreProgress = document.getElementById('load-more-progress-fill');
  const loadMoreText = document.getElementById('load-more-text');

  let allProducts = Store.Products.all();
  let filtered    = [...allProducts];
  let displayed   = 8;
  const PAGE_SIZE = 8;

  // Filter state
  const filters = {
    categories: new Set(),
    colors:     new Set(),
    occasions:  new Set(),
    inStockOnly: false,
    priceMin: 0,
    priceMax: Infinity,
  };

  /* ── URL param filters ─────────────────────────────────── */
  const params = new URLSearchParams(window.location.search);
  if (params.get('cat'))      filters.categories.add(params.get('cat'));
  if (params.get('color'))    filters.colors.add(params.get('color'));
  if (params.get('occasion')) filters.occasions.add(params.get('occasion'));
  if (params.get('q')) {
    const q = params.get('q');
    allProducts = Store.Products.search(q);
    if (allProducts.length === 0) showEmpty(q);
  }

  /* ── Render ─────────────────────────────────────────────── */
  function applyFilters() {
    filtered = allProducts.filter(p => {
      if (filters.categories.size && !filters.categories.has(p.category)) return false;
      if (filters.occasions.size  && !p.occasion?.some(o => filters.occasions.has(o))) return false;
      if (filters.colors.size     && !p.colors?.some(c => filters.colors.has(c))) return false;
      if (filters.inStockOnly && !p.inStock) return false;
      if (p.price < filters.priceMin * 100) return false;
      if (p.price > filters.priceMax * 100) return false;
      return true;
    });
    applySort();
  }

  function applySort() {
    const val = sortSelect?.value || 'featured';
    if (val === 'price-asc')  filtered.sort((a,b) => a.price - b.price);
    if (val === 'price-desc') filtered.sort((a,b) => b.price - a.price);
    if (val === 'rating')     filtered.sort((a,b) => b.rating - a.rating);
    displayed = PAGE_SIZE;
    renderGrid();
  }

  function renderGrid() {
    if (!grid) return;
    const slice = filtered.slice(0, displayed);
    if (slice.length === 0) { showEmpty(); return; }

    grid.innerHTML = slice.map(p => {
      const price = Store.Products.formatPrice(p.price);
      const orig  = p.originalPrice ? Store.Products.formatPrice(p.originalPrice) : '';
      const stars = '★'.repeat(Math.round(p.rating));
      return `
        <div class="product-card" data-product-id="${p.id}">
          <div class="product-card-image">
            <img class="img-primary" src="${p.image}" alt="${p.imageAlt || p.name}" loading="lazy">
            ${p.badge ? `<div class="product-card-badge"><span class="badge badge-${p.badge.toLowerCase()}">${p.badge}</span></div>` : ''}
            <button class="wishlist-btn product-card-wishlist ${Store.Wishlist.isWishlisted(p.id) ? 'wishlisted' : ''}"
                    data-wishlist-product-id="${p.id}"
                    aria-label="${Store.Wishlist.isWishlisted(p.id) ? 'Remove from wishlist' : 'Add to wishlist'}"
                    aria-pressed="${Store.Wishlist.isWishlisted(p.id)}">
              <svg width="16" height="16" fill="${Store.Wishlist.isWishlisted(p.id) ? 'var(--color-primary)' : 'none'}" stroke="${Store.Wishlist.isWishlisted(p.id) ? 'var(--color-primary)' : 'currentColor'}" stroke-width="1.5" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </button>
            <button class="btn btn-primary btn-sm quick-add-btn" data-product-id="${p.id}" aria-label="Quick add ${p.name} to cart">+ Add to Bouquet</button>
          </div>
          <div class="product-card-body">
            <h3 class="product-card-title"><a href="product.html?id=${p.id}">${p.name}</a></h3>
            <div class="product-card-rating" aria-label="${p.rating} stars">
              <span class="stars" aria-hidden="true">${stars}</span>
              <span class="text-sm">(${p.reviewCount})</span>
            </div>
            <div class="product-card-price">
              <span class="price-current">${price}</span>
              ${orig ? `<span class="price-original">${orig}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Sync wishlist state
    syncWishlistButtons();

    // Wishlist clicks
    grid.querySelectorAll('.wishlist-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.wishlistProductId;
        const product = Store.Products.find(id);
        if (product) handleWishlistClick(btn, product);
      });
    });

    // Quick add clicks
    grid.querySelectorAll('.quick-add-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.productId;
        const product = Store.Products.find(id);
        if (!product) return;
        btn.classList.add('loading');
        Store.Cart.addItem({ id: product.id, name: product.name, price: product.price, image: product.image, variant: 'Single Stem' });
        setTimeout(() => {
          btn.classList.remove('loading');
          toast({ type: 'success', title: 'Added to Bouquet', message: product.name });
        }, 600);
      });
    });

    // Re-init scroll reveal for new cards
    grid.querySelectorAll('.product-card').forEach((el, i) => {
      el.classList.add('reveal');
      el.style.transitionDelay = (i % PAGE_SIZE * 60) + 'ms';
    });
    initScrollReveal();

    // Count text
    if (countEl) countEl.textContent = `Showing ${Math.min(displayed, filtered.length)} of ${filtered.length} items`;

    // Load more state
    if (loadMoreBtn) {
      const hasMore = displayed < filtered.length;
      loadMoreBtn.style.display = hasMore ? 'inline-flex' : 'none';
      if (loadMoreProgress) loadMoreProgress.style.width = (Math.min(displayed, filtered.length) / filtered.length * 100) + '%';
      if (loadMoreText) loadMoreText.textContent = `Showing ${Math.min(displayed, filtered.length)} of ${filtered.length}`;
    }
  }

  function showEmpty(query = '') {
    if (!grid) return;
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <svg class="empty-state-icon" fill="none" stroke="currentColor" stroke-width="1" viewBox="0 0 80 80"><circle cx="40" cy="30" r="18" stroke-width="1.5"/><path d="M25 48 Q30 38 40 48 Q50 58 55 48" stroke-width="1.5" fill="none"/><path d="M40 30 Q44 24 48 30" stroke-width="1" fill="none"/><path d="M40 12 L40 55" stroke-width="1.5"/></svg>
        <h3>${query ? `No results for "${query}"` : 'No flowers match these filters'}</h3>
        <p>${query ? 'Try a different search term or browse our collections.' : 'Try adjusting or clearing your filters.'}</p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:8px">
          <a href="shop.html" class="btn btn-primary btn-sm">View All Flowers</a>
          <a href="contact.html" class="btn btn-secondary btn-sm">Request Custom</a>
        </div>
      </div>
    `;
  }

  /* ── Filter checkboxes ─────────────────────────────────── */
  document.querySelectorAll('.filter-checkbox').forEach(chk => {
    chk.addEventListener('change', () => {
      const type  = chk.dataset.filterType;
      const value = chk.dataset.filterValue;
      if (type === 'category') {
        chk.checked ? filters.categories.add(value) : filters.categories.delete(value);
      } else if (type === 'color') {
        chk.checked ? filters.colors.add(value) : filters.colors.delete(value);
      } else if (type === 'occasion') {
        chk.checked ? filters.occasions.add(value) : filters.occasions.delete(value);
      } else if (type === 'availability') {
        filters.inStockOnly = chk.checked;
      }
      applyFilters();
    });
  });

  sortSelect?.addEventListener('change', applySort);

  /* ── Load more ─────────────────────────────────────────── */
  loadMoreBtn?.addEventListener('click', () => {
    displayed += PAGE_SIZE;
    renderGrid();
  });

  /* ── Clear filters ─────────────────────────────────────── */
  document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
    filters.categories.clear();
    filters.colors.clear();
    filters.occasions.clear();
    filters.inStockOnly = false;
    document.querySelectorAll('.filter-checkbox').forEach(c => c.checked = false);
    allProducts = Store.Products.all();
    applyFilters();
  });

  /* ── Mobile filter drawer ──────────────────────────────── */
  const filterDrawer = document.getElementById('filter-drawer');
  document.getElementById('mobile-filter-open')?.addEventListener('click', () => {
    filterDrawer?.classList.add('open');
    document.getElementById('overlay-backdrop')?.classList.add('active');
    lockScroll();
  });
  document.getElementById('mobile-filter-close')?.addEventListener('click', () => {
    filterDrawer?.classList.remove('open');
    document.getElementById('overlay-backdrop')?.classList.remove('active');
    unlockScroll();
  });
  document.getElementById('filter-apply-btn')?.addEventListener('click', () => {
    filterDrawer?.classList.remove('open');
    document.getElementById('overlay-backdrop')?.classList.remove('active');
    unlockScroll();
    applyFilters();
  });

  /* ── Init ──────────────────────────────────────────────── */
  applyFilters();
});
