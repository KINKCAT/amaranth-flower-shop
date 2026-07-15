/* ============================================================
   HANDMADE BLOSSOMS — Cart Drawer JS
   Full interactive cart drawer with localStorage persistence
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  const drawer        = document.getElementById('cart-drawer');
  if (!drawer) return;

  const itemsContainer = drawer.querySelector('.cart-items');
  const emptyState     = drawer.querySelector('.cart-empty');
  const footerEl       = drawer.querySelector('.cart-drawer-footer');
  const shippingBar    = drawer.querySelector('.cart-shipping-bar');
  const upsellsEl      = drawer.querySelector('.cart-upsells');
  const countBadge     = drawer.querySelector('.cart-item-count-badge');
  const subtotalEl     = drawer.querySelector('.cart-subtotal-amount');
  const checkoutBtn    = drawer.querySelector('.cart-checkout-btn');

  let giftWrap  = false;
  let handCard  = false;

  /* ── Render helpers ─────────────────────────────────────── */

  function shippingText(remaining) {
    if (remaining <= 0) return `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg> You've unlocked free shipping!`;
    return `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg> Add ₹${(remaining / 100).toLocaleString('en-IN', { minimumFractionDigits: 0 })} more for free shipping`;
  }

  function renderLineItem(item) {
    const price = Store.Products.formatPrice(item.price * item.qty);
    const unit  = Store.Products.formatPrice(item.price);
    const li    = document.createElement('div');
    li.className = 'cart-line-item';
    li.setAttribute('data-key', item.key);
    li.innerHTML = `
      <img class="cart-item-img" src="${item.image}" alt="${item.name}" loading="lazy">
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-variant">${item.variant || 'Standard'} · ${unit} each</div>
        <div class="cart-item-bottom">
          <div class="qty-stepper" role="group" aria-label="Quantity">
            <button class="qty-btn qty-dec" aria-label="Decrease quantity" data-key="${item.key}">−</button>
            <input class="qty-input" type="number" value="${item.qty}" min="1" max="99"
                   aria-label="Quantity" data-key="${item.key}" readonly>
            <button class="qty-btn qty-inc" aria-label="Increase quantity" data-key="${item.key}">+</button>
          </div>
          <span class="cart-item-price">${price}</span>
          <button class="cart-remove-btn" aria-label="Remove ${item.name} from cart" data-key="${item.key}">Remove</button>
        </div>
      </div>
    `;
    return li;
  }

  function render() {
    const items    = Store.Cart.get();
    const count    = Store.Cart.count();
    const subtotal = Store.Cart.subtotal();
    const remaining = Store.Cart.freeShippingRemaining();
    const progress  = Store.Cart.freeShippingProgress();

    // Badge
    if (countBadge) { countBadge.textContent = count; }

    if (count === 0) {
      itemsContainer?.classList.add('hidden');
      emptyState?.classList.remove('hidden');
      footerEl?.classList.add('hidden');
      shippingBar?.classList.add('hidden');
      upsellsEl?.classList.add('hidden');
      return;
    }

    itemsContainer?.classList.remove('hidden');
    emptyState?.classList.add('hidden');
    footerEl?.classList.remove('hidden');
    shippingBar?.classList.remove('hidden');

    // Shipping bar
    if (shippingBar) {
      shippingBar.querySelector('.cart-shipping-text').innerHTML = shippingText(remaining);
      const fill = shippingBar.querySelector('.progress-bar-fill');
      if (fill) fill.style.width = (progress * 100) + '%';
    }

    // Line items — update diff instead of full re-render to preserve animations
    if (itemsContainer) {
      // Remove items no longer in cart
      itemsContainer.querySelectorAll('.cart-line-item').forEach(el => {
        if (!items.find(i => i.key === el.dataset.key)) el.remove();
      });
      // Add / update items
      items.forEach(item => {
        const existing = itemsContainer.querySelector(`[data-key="${item.key}"]`);
        if (existing) {
          existing.querySelector('.cart-item-price').textContent = Store.Products.formatPrice(item.price * item.qty);
          existing.querySelector('.qty-input').value = item.qty;
        } else {
          itemsContainer.appendChild(renderLineItem(item));
        }
      });
    }

    // Subtotal
    let total = subtotal;
    if (giftWrap) total += 500;
    if (handCard) total += 300;
    if (subtotalEl) subtotalEl.textContent = Store.Products.formatPrice(total);
    if (checkoutBtn) {
      checkoutBtn.textContent = `Checkout · ${Store.Products.formatPrice(total)}`;
    }
  }

  /* ── Event delegation ─────────────────────────────────── */

  drawer.addEventListener('click', e => {
    // Qty decrement
    if (e.target.classList.contains('qty-dec')) {
      const key = e.target.dataset.key;
      const item = Store.Cart.get().find(i => i.key === key);
      if (item) Store.Cart.updateQty(key, item.qty - 1);
      render();
      return;
    }
    // Qty increment
    if (e.target.classList.contains('qty-inc')) {
      const key = e.target.dataset.key;
      const item = Store.Cart.get().find(i => i.key === key);
      if (item) Store.Cart.updateQty(key, item.qty + 1);
      render();
      return;
    }
    // Remove
    if (e.target.classList.contains('cart-remove-btn')) {
      const key = e.target.dataset.key;
      const item = Store.Cart.get().find(i => i.key === key);
      Store.Cart.removeItem(key);
      announce(`${item?.name || 'Item'} removed from cart`);
      render();
      return;
    }
  });

  /* ── Promo code ──────────────────────────────────────── */
  const promoToggle = drawer.querySelector('.cart-promo-toggle');
  const promoForm   = drawer.querySelector('.cart-promo-form');
  const promoInput  = drawer.querySelector('.cart-promo-input');
  const promoBtn    = drawer.querySelector('.cart-promo-apply-btn');
  const promoError  = drawer.querySelector('.cart-promo-error');
  const promoSuccess= drawer.querySelector('.cart-promo-success');

  promoToggle?.addEventListener('click', () => {
    promoForm?.classList.toggle('open');
    promoInput?.focus();
  });

  promoBtn?.addEventListener('click', () => {
    const code   = promoInput?.value?.trim();
    const result = Store.Cart.applyPromo(code);
    if (result) {
      if (promoError)   promoError.textContent = '';
      if (promoSuccess) promoSuccess.textContent = `✓ Code applied: ${result.label}`;
      announce(`Promo code applied: ${result.label}`);
    } else {
      if (promoSuccess) promoSuccess.textContent = '';
      if (promoError)   promoError.textContent = 'Invalid or expired code.';
    }
  });

  promoInput?.addEventListener('keydown', e => { if (e.key === 'Enter') promoBtn?.click(); });

  /* ── Upsell checkboxes ───────────────────────────────── */
  const giftWrapChk = drawer.querySelector('#upsell-gift-wrap');
  const handCardChk = drawer.querySelector('#upsell-hand-card');

  giftWrapChk?.addEventListener('change', () => {
    giftWrap = giftWrapChk.checked;
    render();
  });
  handCardChk?.addEventListener('change', () => {
    handCard = handCardChk.checked;
    render();
  });

  /* ── Checkout button ─────────────────────────────────── */
  checkoutBtn?.addEventListener('click', () => {
    window.location.href = 'checkout.html';
  });

  /* ── Listen for cart open event ──────────────────────── */
  window.addEventListener('cart:open', render);
  window.addEventListener('cart:updated', render);

  /* ── Initial render ──────────────────────────────────── */
  render();
});
