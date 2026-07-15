/* ============================================================
   HANDMADE BLOSSOMS — Product Detail Page JS
   Gallery, variants, add to cart, sticky bar, reviews
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('pdp')) return;

  /* ── Get product from URL param ─────────────────────────── */
  const params  = new URLSearchParams(window.location.search);
  const product = Store.Products.findBySlug(params.get('slug')) || Store.Products.find(params.get('id')) || Store.Products.all()[0];

  if (!product) return;

  // Update page title and meta
  document.title = `${product.name} — Handmade Blossoms`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', product.description);

  // Fill in product details
  document.getElementById('pdp-title').textContent   = product.name;
  document.getElementById('pdp-price').textContent   = Store.Products.formatPrice(product.price);
  document.getElementById('pdp-description').textContent = product.description;
  document.getElementById('pdp-cat-link').textContent = product.category;
  document.getElementById('pdp-cat-link').href        = `shop.html?cat=${encodeURIComponent(product.category)}`;
  document.getElementById('pdp-sticky-title').textContent = product.name;
  document.getElementById('pdp-sticky-price').textContent = Store.Products.formatPrice(product.price);
  document.getElementById('pdp-rating-count').textContent = `(${product.reviewCount} reviews)`;

  // Breadcrumb
  const breadcrumbProduct = document.getElementById('breadcrumb-product');
  if (breadcrumbProduct) breadcrumbProduct.textContent = product.name;

  // Original price
  if (product.originalPrice) {
    const origEl = document.getElementById('pdp-price-original');
    if (origEl) origEl.textContent = Store.Products.formatPrice(product.originalPrice);
  }

  /* ── Gallery ─────────────────────────────────────────────── */
  const mainImg    = document.getElementById('gallery-main-img');
  const thumbs     = document.querySelectorAll('.gallery-thumb');
  const images = [product.image, product.image]; // Use same in demo; real: multiple angles

  thumbs.forEach((thumb, i) => {
    if (images[i]) {
      const img = thumb.querySelector('img');
      if (img) img.src = images[i];
    }
    thumb.addEventListener('click', () => {
      thumbs.forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      if (mainImg) {
        mainImg.style.opacity = '0';
        setTimeout(() => { mainImg.src = images[i] || product.image; mainImg.style.opacity = '1'; }, 150);
      }
    });
  });

  // Set main image
  if (mainImg) mainImg.src = product.image;

  /* ── Gallery mobile carousel ─────────────────────────────── */
  const mobileSlides = document.querySelectorAll('.gallery-carousel-slide img');
  mobileSlides.forEach(img => { img.src = product.image; });

  // Swipe dots
  const mobileCarousel = document.querySelector('.gallery-carousel-track');
  const galleryDots    = document.querySelectorAll('.gallery-dot');
  mobileCarousel?.addEventListener('scroll', debounce(() => {
    const idx = Math.round(mobileCarousel.scrollLeft / mobileCarousel.offsetWidth);
    galleryDots.forEach((d, i) => d.classList.toggle('active', i === idx));
  }, 100));
  galleryDots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      mobileCarousel?.scrollTo({ left: i * mobileCarousel.offsetWidth, behavior: 'smooth' });
    });
  });

  /* ── Variants ────────────────────────────────────────────── */
  let selectedVariant = product.sizes?.[0] || 'Standard';
  let selectedColor   = product.colors?.[0] || 'Standard';

  // Size swatches
  const sizeSwatch = document.getElementById('size-swatches');
  if (sizeSwatch && product.sizes) {
    sizeSwatch.innerHTML = product.sizes.map((size, i) => `
      <button class="swatch-label ${i === 0 ? 'active' : ''}" data-value="${size}" aria-pressed="${i === 0}">${size}</button>
    `).join('');
    sizeSwatch.querySelectorAll('.swatch-label').forEach(btn => {
      btn.addEventListener('click', () => {
        sizeSwatch.querySelectorAll('.swatch-label').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        selectedVariant = btn.dataset.value;

        // Update price if needed (in demo: show base price)
        const sizeIdx = product.sizes.indexOf(selectedVariant);
        const multipliers = [1, 2.5, 4];
        const newPrice = Math.round(product.price * (multipliers[sizeIdx] || 1));
        document.getElementById('pdp-price').textContent = Store.Products.formatPrice(newPrice);
        document.getElementById('pdp-sticky-price').textContent = Store.Products.formatPrice(newPrice);
      });
    });
  }

  // Color swatches
  const colorSwatch = document.getElementById('color-swatches');
  const colorNames  = { 'Burgundy': '#7A1F2E', 'Blush': '#DDB2B8', 'Ivory': '#FAF5EC', 'Sage': '#566B4C', 'Dusty Rose': '#C89AA0' };
  if (colorSwatch && product.colors) {
    colorSwatch.innerHTML = product.colors.map((color, i) => `
      <button class="swatch ${i === 0 ? 'active' : ''}"
              data-value="${color}"
              style="background:${colorNames[color] || '#ccc'}"
              aria-label="${color}"
              aria-pressed="${i === 0}"
              title="${color}">
      </button>
    `).join('');
    colorSwatch.querySelectorAll('.swatch').forEach(btn => {
      btn.addEventListener('click', () => {
        colorSwatch.querySelectorAll('.swatch').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        selectedColor = btn.dataset.value;
        const label = document.getElementById('color-selected-label');
        if (label) label.textContent = selectedColor;
      });
    });
  }

  /* ── Quantity stepper ────────────────────────────────────── */
  let qty = 1;
  const qtyInput  = document.getElementById('pdp-qty');
  const qtyDecBtn = document.getElementById('pdp-qty-dec');
  const qtyIncBtn = document.getElementById('pdp-qty-inc');

  function updateQtyUI() {
    if (qtyInput) qtyInput.value = qty;
    if (qtyDecBtn) qtyDecBtn.disabled = qty <= 1;
  }
  qtyDecBtn?.addEventListener('click', () => { qty = Math.max(1, qty - 1); updateQtyUI(); });
  qtyIncBtn?.addEventListener('click', () => { qty = Math.min(99, qty + 1); updateQtyUI(); });
  updateQtyUI();

  /* ── Add to cart ─────────────────────────────────────────── */
  const addBtn = document.getElementById('pdp-add-btn');
  const stickyAddBtn = document.getElementById('pdp-sticky-add-btn');

  function addToCart(btn) {
    btn.classList.add('loading');
    Store.Cart.addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      variant: `${selectedColor} · ${selectedVariant}`,
    }, qty);

    setTimeout(() => {
      btn.classList.remove('loading');
      announce(`${product.name} added to cart`);
      toast({ type: 'success', title: 'Added to Bouquet', message: `${product.name} — ${selectedColor}, ${selectedVariant}` });

      // Open cart drawer
      document.getElementById('cart-drawer')?.classList.add('open');
      document.getElementById('overlay-backdrop')?.classList.add('active');
      lockScroll();
      window.dispatchEvent(new CustomEvent('cart:open'));
    }, 900);
  }

  addBtn?.addEventListener('click', () => addToCart(addBtn));
  stickyAddBtn?.addEventListener('click', () => addToCart(stickyAddBtn));

  /* ── Wishlist ─────────────────────────────────────────────── */
  const wishBtn = document.getElementById('pdp-wishlist-btn');
  if (wishBtn) {
    const updateWishBtn = () => {
      const isWL = Store.Wishlist.isWishlisted(product.id);
      wishBtn.classList.toggle('wishlisted', isWL);
      wishBtn.setAttribute('aria-label', isWL ? 'Remove from wishlist' : 'Save to wishlist');
      wishBtn.querySelector('svg').style.fill = isWL ? 'var(--color-primary)' : 'none';
    };
    updateWishBtn();
    wishBtn.addEventListener('click', () => {
      handleWishlistClick(wishBtn, product);
      updateWishBtn();
    });
  }

  /* ── Sticky bar on scroll ────────────────────────────────── */
  const stickyBar = document.getElementById('pdp-sticky-bar');
  const mainCTA   = addBtn;

  if (stickyBar && mainCTA) {
    const obs = new IntersectionObserver((entries) => {
      const mainVisible = entries[0].isIntersecting;
      stickyBar.classList.toggle('visible', !mainVisible);
    }, { threshold: 0, rootMargin: '-72px 0px 0px 0px' });
    obs.observe(mainCTA);
  }

  /* ── Cross-sell carousel ─────────────────────────────────── */
  const crossSellTrack = document.getElementById('cross-sell-track');
  if (crossSellTrack) {
    const others = Store.Products.all().filter(p => p.id !== product.id);
    crossSellTrack.innerHTML = others.map(p => `
      <div class="product-card" style="min-width:240px;flex-shrink:0">
        <div class="product-card-image">
          <img src="${p.image}" alt="${p.imageAlt || p.name}" loading="lazy">
        </div>
        <div class="product-card-body">
          <h4 class="product-card-title"><a href="product.html?id=${p.id}">${p.name}</a></h4>
          <div class="product-card-price"><span class="price-current">${Store.Products.formatPrice(p.price)}</span></div>
        </div>
      </div>
    `).join('');
  }
});
