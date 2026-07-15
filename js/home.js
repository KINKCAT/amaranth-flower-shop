/* ============================================================
   HANDMADE BLOSSOMS — Homepage JS
   Carousels, product cards, newsletter form
   ============================================================ */

/* ── Product card HTML factory ───────────────────────────── */
function buildProductCard(product, wishlistVisible = false) {
  const price = Store.Products.formatPrice(product.price);
  const origPrice = product.originalPrice ? Store.Products.formatPrice(product.originalPrice) : '';
  const wishIcon = Store.Wishlist.isWishlisted(product.id)
    ? `<svg width="16" height="16" fill="var(--color-primary)" stroke="var(--color-primary)" stroke-width="1.5" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`
    : `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
  const stars = '★'.repeat(Math.round(product.rating)) + '☆'.repeat(5 - Math.round(product.rating));

  return `
    <div class="product-card" data-product-id="${product.id}">
      <div class="product-card-image">
        <img class="img-primary" src="${product.image}" alt="${product.imageAlt || product.name}" loading="lazy">
        <img class="img-hover" src="${product.image}" alt="" aria-hidden="true" loading="lazy">
        ${product.badge ? `<div class="product-card-badge"><span class="badge badge-${product.badge.toLowerCase()}">${product.badge}</span></div>` : ''}
        <button class="wishlist-btn product-card-wishlist ${Store.Wishlist.isWishlisted(product.id) ? 'wishlisted' : ''}"
                data-wishlist-product-id="${product.id}"
                aria-label="${Store.Wishlist.isWishlisted(product.id) ? 'Remove from wishlist' : 'Add to wishlist'}"
                aria-pressed="${Store.Wishlist.isWishlisted(product.id)}">
          ${wishIcon}
        </button>
        <button class="btn btn-primary btn-sm quick-add-btn"
                data-product-id="${product.id}"
                aria-label="Quick add ${product.name} to cart">
          + Add
        </button>
      </div>
      <div class="product-card-body">
        <h3 class="product-card-title">
          <a href="product.html?id=${product.id}">${product.name}</a>
        </h3>
        <div class="product-card-rating" aria-label="${product.rating} stars, ${product.reviewCount} reviews">
          <span class="stars" aria-hidden="true">${stars}</span>
          <span class="text-sm">(${product.reviewCount})</span>
        </div>
        <div class="product-card-price">
          <span class="price-current">${price}</span>
          ${origPrice ? `<span class="price-original">${origPrice}</span>` : ''}
        </div>
      </div>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  /* ── Bestsellers carousel ────────────────────────────── */
  const track       = document.getElementById('bestsellers-track');
  const prevBtn     = document.getElementById('bestsellers-prev');
  const nextBtn     = document.getElementById('bestsellers-next');
  const dotsEl      = document.getElementById('bestsellers-dots');

  if (track) {
    // Inject product cards
    const products = Store.Products.all();
    track.innerHTML = products.map(p => buildProductCard(p)).join('');

    // Wishlist button interactions
    track.querySelectorAll('.wishlist-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.wishlistProductId;
        const product = Store.Products.find(id);
        if (product) handleWishlistClick(btn, product);
      });
    });

    // Quick add
    track.querySelectorAll('.quick-add-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.productId;
        const product = Store.Products.find(id);
        if (!product) return;

        btn.classList.add('loading');
        Store.Cart.addItem({
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          variant: 'Single Stem',
        });

        setTimeout(() => {
          btn.classList.remove('loading');
          announce(`${product.name} added to cart`);
          toast({
            type: 'success',
            title: 'Added to Bouquet',
            message: product.name,
            link: '#',
            linkText: 'View Cart',
          });
          // Bounce cart icon
          document.querySelectorAll('[data-cart-count]').forEach(el => {
            el.classList.remove('bounce');
            requestAnimationFrame(() => el.classList.add('bounce'));
          });
          // Open cart drawer
          document.getElementById('cart-drawer')?.classList.add('open');
          document.getElementById('overlay-backdrop')?.classList.add('active');
          lockScroll();
          window.dispatchEvent(new CustomEvent('cart:open'));
        }, 800);
      });
    });

    // Init carousel
    createCarousel({
      track,
      prevBtn,
      nextBtn,
      dotsContainer: dotsEl,
      itemsVisible: 4,
    });
  }

  /* ── Testimonials carousel ───────────────────────────── */
  createCarousel({
    track: document.getElementById('testimonials-track'),
    prevBtn: document.getElementById('testimonials-prev'),
    nextBtn: document.getElementById('testimonials-next'),
    dotsContainer: document.getElementById('testimonials-dots'),
    itemsVisible: 3,
  });

  /* ── Newsletter form ─────────────────────────────────── */
  const newsletterForm = document.getElementById('home-newsletter-form');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailInput = newsletterForm.querySelector('input[type="email"]');
    if (!validateField(emailInput)) return;

    const btn = newsletterForm.querySelector('button[type="submit"]');
    btn.classList.add('loading');
    btn.disabled = true;

    setTimeout(() => {
      btn.classList.remove('loading');
      btn.disabled = false;
      emailInput.value = '';
      toast({
        type: 'success',
        title: 'You\'re in!',
        message: 'Your 10% discount code is on its way.',
        duration: 6000,
      });
      announce('Subscribed successfully. Check your email for your discount code.');
    }, 1200);
  });
});
