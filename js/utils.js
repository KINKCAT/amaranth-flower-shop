/* ============================================================
   HANDMADE BLOSSOMS — Utility Functions
   Shared helpers used across all pages
   ============================================================ */

/* ── Debounce ────────────────────────────────────────────── */
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

/* ── Throttle ─────────────────────────────────────────────── */
function throttle(fn, limit = 100) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= limit) { last = now; fn(...args); }
  };
}

/* ── ARIA live region announcer ──────────────────────────── */
function announce(msg) {
  const el = document.getElementById('live-region');
  if (!el) return;
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = msg; });
}

/* ── Toast notification ──────────────────────────────────── */
function toast(options = {}) {
  const {
    title   = '',
    message = '',
    link    = null,
    linkText = 'View Cart',
    duration = 4000,
    type    = 'default', // 'default' | 'success' | 'error'
  } = options;

  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = {
    default: `<svg width="18" height="18" fill="none" stroke="#566B4C" stroke-width="1.5" viewBox="0 0 24 24"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 8v4m0 4h.01"/></svg>`,
    success: `<svg width="18" height="18" fill="none" stroke="#5C7A4A" stroke-width="1.5" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    error:   `<svg width="18" height="18" fill="none" stroke="#B5563E" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
  };

  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'alert');
  t.setAttribute('aria-live', 'assertive');
  t.innerHTML = `
    <div class="toast-icon" aria-hidden="true">${icons[type] || icons.default}</div>
    <div class="toast-body">
      ${title   ? `<div class="toast-title">${title}</div>` : ''}
      ${message ? `<div class="toast-msg">${message}</div>` : ''}
      ${link    ? `<a href="${link}" class="toast-link">${linkText}</a>` : ''}
    </div>
    <button class="toast-close btn-icon" aria-label="Dismiss notification">
      <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `;

  container.appendChild(t);

  const dismiss = () => {
    t.classList.add('leaving');
    t.addEventListener('animationend', () => t.remove(), { once: true });
  };

  t.querySelector('.toast-close').addEventListener('click', dismiss);
  setTimeout(dismiss, duration);

  return t;
}

/* ── Scroll Reveal ───────────────────────────────────────── */
function initScrollReveal() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    document.querySelectorAll('.reveal, .reveal-fade, .reveal-scale')
      .forEach(el => el.classList.add('is-visible'));
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal, .reveal-fade, .reveal-scale').forEach(el => obs.observe(el));
}

/* ── Accordion ────────────────────────────────────────────── */
function initAccordions(container = document) {
  container.querySelectorAll('.accordion-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      const body     = document.getElementById(trigger.getAttribute('aria-controls'));
      trigger.setAttribute('aria-expanded', String(!expanded));
      if (body) body.classList.toggle('open', !expanded);
    });
  });
}

/* ── Carousel ─────────────────────────────────────────────── */
function createCarousel({ track, prevBtn, nextBtn, dotsContainer, itemsVisible = 4 }) {
  let currentIndex = 0;
  const items = track ? track.children : [];

  function getVisibleCount() {
    const w = window.innerWidth;
    if (w < 480)  return 1;
    if (w < 768)  return 2;
    if (w < 1024) return 3;
    return itemsVisible;
  }

  function maxIndex() {
    return Math.max(0, items.length - getVisibleCount());
  }

  function goTo(idx) {
    currentIndex = Math.max(0, Math.min(idx, maxIndex()));
    const itemW = items[0] ? items[0].offsetWidth + parseInt(getComputedStyle(track).gap || 0) : 0;
    track.style.transform = `translateX(-${currentIndex * itemW}px)`;
    updateDots();
    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex >= maxIndex();
  }

  function updateDots() {
    if (!dotsContainer) return;
    dotsContainer.querySelectorAll('.carousel-dot').forEach((d, i) => {
      d.classList.toggle('active', i === currentIndex);
    });
  }

  function buildDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = '';
    const total = maxIndex() + 1;
    for (let i = 0; i < total; i++) {
      const d = document.createElement('button');
      d.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', `Go to slide ${i + 1}`);
      d.addEventListener('click', () => goTo(i));
      dotsContainer.appendChild(d);
    }
  }

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(currentIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(currentIndex + 1));

  buildDots();
  goTo(0);

  window.addEventListener('resize', debounce(() => { buildDots(); goTo(Math.min(currentIndex, maxIndex())); }, 200));

  return { goTo, next: () => goTo(currentIndex + 1), prev: () => goTo(currentIndex - 1) };
}

/* ── Update all badge counts ─────────────────────────────── */
function updateBadgeCounts() {
  const cartCount = Store.Cart.count();
  const wishCount = Store.Wishlist.count();

  document.querySelectorAll('[data-cart-count]').forEach(el => {
    el.textContent = cartCount;
    el.setAttribute('data-count', cartCount);
  });
  document.querySelectorAll('[data-wish-count]').forEach(el => {
    el.textContent = wishCount;
    el.setAttribute('data-count', wishCount);
  });
}

/* ── Sync wishlist heart buttons on the page ─────────────── */
function syncWishlistButtons() {
  document.querySelectorAll('[data-wishlist-product-id]').forEach(btn => {
    const id = btn.dataset.wishlistProductId;
    btn.classList.toggle('wishlisted', Store.Wishlist.isWishlisted(id));
    btn.setAttribute('aria-pressed', String(Store.Wishlist.isWishlisted(id)));
    const label = Store.Wishlist.isWishlisted(id) ? 'Remove from wishlist' : 'Add to wishlist';
    btn.setAttribute('aria-label', label);
  });
}

/* ── Wishlist button click handler ───────────────────────── */
function handleWishlistClick(btn, product) {
  const added = Store.Wishlist.toggle(product);
  syncWishlistButtons();
  updateBadgeCounts();
  announce(added ? `${product.name} added to wishlist` : `${product.name} removed from wishlist`);
  toast({
    type: added ? 'success' : 'default',
    title: added ? 'Saved to Wishlist' : 'Removed from Wishlist',
    message: product.name,
    link: added ? 'wishlist.html' : null,
    linkText: 'View Wishlist',
  });
}

/* ── Trap focus inside element (for drawers/modals) ─────── */
function trapFocus(element) {
  const focusable = element.querySelectorAll(
    'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  const first = focusable[0];
  const last  = focusable[focusable.length - 1];

  function handler(e) {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
    }
  }
  element.addEventListener('keydown', handler);
  return () => element.removeEventListener('keydown', handler);
}

/* ── Lock/unlock scroll ──────────────────────────────────── */
function lockScroll()   { document.body.style.overflow = 'hidden'; }
function unlockScroll() { document.body.style.overflow = ''; }

/* ── Format Indian price ─────────────────────────────────── */
function formatINR(paise) {
  return '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}

/* ── Validate email ──────────────────────────────────────── */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ── Validate Indian phone ───────────────────────────────── */
function isValidPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone.replace(/\s/g, ''));
}

/* ── Form field inline validation ───────────────────────── */
function validateField(input) {
  const group  = input.closest('.form-group');
  const errorEl = group?.querySelector('.form-error');
  let valid = true;
  let msg   = '';

  input.classList.remove('error', 'valid');

  if (input.required && !input.value.trim()) {
    valid = false; msg = 'This field is required.';
  } else if (input.type === 'email' && !isValidEmail(input.value)) {
    valid = false; msg = 'Please enter a valid email address.';
  } else if (input.dataset.type === 'phone' && input.value && !isValidPhone(input.value)) {
    valid = false; msg = 'Please enter a valid 10-digit mobile number.';
  } else if (input.minLength > 0 && input.value.length < input.minLength) {
    valid = false; msg = `Minimum ${input.minLength} characters required.`;
  }

  input.classList.add(valid ? 'valid' : 'error');
  if (errorEl) {
    errorEl.textContent = msg;
    errorEl.style.display = msg ? 'flex' : 'none';
  }
  input.setAttribute('aria-invalid', String(!valid));
  return valid;
}

/* ── Init all global utilities ───────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initAccordions();
  updateBadgeCounts();
  syncWishlistButtons();

  // Listen for store updates
  window.addEventListener('cart:updated',    updateBadgeCounts);
  window.addEventListener('wishlist:updated', () => { updateBadgeCounts(); syncWishlistButtons(); });

  // Escape key closes overlays
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('[data-close-on-escape]').forEach(el => {
        el.classList.remove('open');
      });
      unlockScroll();
    }
  });
});
