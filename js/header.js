/* ============================================================
   HANDMADE BLOSSOMS — Header & Navigation JS
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* ── Announcement Bar ─────────────────────────────────── */
  const announcementBar = document.getElementById('announcement-bar');
  if (announcementBar) {
    const messages = [
      '🌸 Free shipping on orders over ₹1,999',
      '✦ Handcrafted to order — ships in 3–5 days',
      '📸 As seen on Instagram — @handmadeblossoms',
    ];
    const textEl = announcementBar.querySelector('.announcement-text');
    let msgIdx   = 0;

    if (textEl && messages.length > 1) {
      textEl.textContent = messages[0];
      setInterval(() => {
        msgIdx = (msgIdx + 1) % messages.length;
        textEl.style.animation = 'none';
        requestAnimationFrame(() => {
          textEl.style.animation = '';
          textEl.textContent = messages[msgIdx];
        });
      }, 5000);
    }

    const closeBtn = announcementBar.querySelector('.announcement-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        announcementBar.style.height = announcementBar.offsetHeight + 'px';
        requestAnimationFrame(() => {
          announcementBar.style.transition = 'height 0.3s ease, opacity 0.3s ease, padding 0.3s ease';
          announcementBar.style.height  = '0';
          announcementBar.style.opacity = '0';
          announcementBar.style.padding = '0';
          announcementBar.style.overflow = 'hidden';
          setTimeout(() => announcementBar.remove(), 350);
        });
        sessionStorage.setItem('hb_announcement_dismissed', '1');
      });
    }

    if (sessionStorage.getItem('hb_announcement_dismissed')) {
      announcementBar.remove();
    }
  }

  /* ── Sticky Header Scroll Behaviour ──────────────────── */
  const header = document.getElementById('site-header');
  if (header) {
    const isHeroPage = !!document.getElementById('hero');
    if (isHeroPage) header.classList.add('on-hero');

    const onScroll = throttle(() => {
      const scrolled = window.scrollY > 30;
      header.classList.toggle('scrolled', scrolled);
    }, 50);

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Mobile Menu ─────────────────────────────────────── */
  const mobileMenu  = document.getElementById('mobile-menu');
  const hamburgerBtn = document.querySelector('.hamburger-btn');
  const closeMenuBtn = document.querySelector('.mobile-menu-close');
  const backdrop     = document.getElementById('overlay-backdrop');

  function openMobileMenu() {
    mobileMenu?.classList.add('open');
    hamburgerBtn?.classList.add('open');
    backdrop?.classList.add('active');
    lockScroll();
    hamburgerBtn?.setAttribute('aria-expanded', 'true');
    hamburgerBtn?.setAttribute('aria-label', 'Close menu');
    mobileMenu?.querySelector('.mobile-menu-panel')?.focus?.();
  }

  function closeMobileMenu() {
    mobileMenu?.classList.remove('open');
    hamburgerBtn?.classList.remove('open');
    backdrop?.classList.remove('active');
    unlockScroll();
    hamburgerBtn?.setAttribute('aria-expanded', 'false');
    hamburgerBtn?.setAttribute('aria-label', 'Open menu');
  }

  hamburgerBtn?.addEventListener('click', () => {
    mobileMenu?.classList.contains('open') ? closeMobileMenu() : openMobileMenu();
  });
  closeMenuBtn?.addEventListener('click', closeMobileMenu);
  backdrop?.addEventListener('click', closeMobileMenu);

  // Mobile accordion sub-menus
  document.querySelectorAll('.mobile-nav-link[data-submenu]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      if (trigger.tagName === 'BUTTON') {
        const targetId = trigger.dataset.submenu;
        const submenu  = document.getElementById(targetId);
        const expanded = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', String(!expanded));
        submenu?.classList.toggle('open', !expanded);
      }
    });
  });

  /* ── Search Icon ─────────────────────────────────────── */
  const searchOverlay = document.getElementById('search-overlay');
  const searchBtns    = document.querySelectorAll('.search-open-btn');
  const searchClose   = document.querySelector('.search-close-btn');
  const searchInput   = document.querySelector('.search-overlay-input');

  searchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      searchOverlay?.classList.add('open');
      lockScroll();
      setTimeout(() => searchInput?.focus(), 50);
      searchOverlay?.setAttribute('aria-hidden', 'false');
    });
  });

  function closeSearch() {
    searchOverlay?.classList.remove('open');
    unlockScroll();
    searchOverlay?.setAttribute('aria-hidden', 'true');
  }

  searchClose?.addEventListener('click', closeSearch);
  searchOverlay?.addEventListener('keydown', e => { if (e.key === 'Escape') closeSearch(); });

  /* ── Cart Icon ───────────────────────────────────────── */
  const cartDrawer  = document.getElementById('cart-drawer');
  const cartOpenBtns = document.querySelectorAll('.cart-open-btn');
  const cartCloseBtn = document.querySelector('.cart-close-btn');

  cartOpenBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      cartDrawer?.classList.add('open');
      backdrop?.classList.add('active');
      lockScroll();
      // Re-render the cart drawer contents
      window.dispatchEvent(new CustomEvent('cart:open'));
    });
  });

  function closeCart() {
    cartDrawer?.classList.remove('open');
    backdrop?.classList.remove('active');
    unlockScroll();
  }

  cartCloseBtn?.addEventListener('click', closeCart);
  backdrop?.addEventListener('click', closeCart);
  cartDrawer?.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });

  /* ── Mega menu keyboard nav ──────────────────────────── */
  document.querySelectorAll('.nav-item').forEach(item => {
    const trigger = item.querySelector('.nav-link');
    const menu    = item.querySelector('.mega-menu');
    if (!menu) return;

    trigger?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const isOpen = menu.style.pointerEvents === 'all';
        menu.style.pointerEvents = isOpen ? 'none' : 'all';
        menu.style.opacity       = isOpen ? '0' : '1';
      }
    });
  });
});
