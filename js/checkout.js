/* ============================================================
   HANDMADE BLOSSOMS — Checkout JS
   India-first: Razorpay + UPI primary, Stripe card fallback
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('checkout-page')) return;

  /* ── Order data from cart ────────────────────────────── */
  const cartItems = Store.Cart.get();
  const subtotal  = Store.Cart.subtotal();

  /* ── Populate summary ────────────────────────────────── */
  renderSummary();

  /* ── Step accordion logic ────────────────────────────── */
  const steps = document.querySelectorAll('.checkout-step');
  let currentStep = 1;

  function activateStep(num) {
    currentStep = num;
    steps.forEach((step, i) => {
      const n = i + 1;
      step.classList.remove('active', 'completed');
      if (n < num)  step.classList.add('completed');
      if (n === num) step.classList.add('active');
    });
    // Scroll step into view on mobile
    const activeStep = document.querySelector('.checkout-step.active');
    if (window.innerWidth < 900) {
      activeStep?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Continue buttons
  document.querySelectorAll('.step-continue-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const stepNum = parseInt(btn.dataset.step);
      if (!validateStep(stepNum)) return;
      writeSummaryLine(stepNum);
      activateStep(stepNum + 1);
    });
  });

  // Edit buttons
  document.querySelectorAll('.step-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const n = parseInt(btn.dataset.stepTarget);
      activateStep(n);
    });
  });

  /* ── Validation per step ─────────────────────────────── */
  function validateStep(stepNum) {
    const step  = document.querySelector(`.checkout-step[data-step="${stepNum}"]`);
    if (!step) return true;
    const fields = step.querySelectorAll('input[required], select[required], textarea[required]');
    let allValid = true;
    fields.forEach(f => { if (!validateField(f)) allValid = false; });
    if (!allValid) {
      fields[0]?.focus();
      announce('Please fix the errors above before continuing.');
    }
    return allValid;
  }

  /* ── Inline validation listeners ─────────────────────── */
  document.querySelectorAll('.checkout-step .form-control').forEach(field => {
    field.addEventListener('blur', () => validateField(field));
  });

  /* ── Write completed step summary ────────────────────── */
  function writeSummaryLine(stepNum) {
    const step = document.querySelector(`.checkout-step[data-step="${stepNum}"]`);
    const summaryEl = step?.querySelector('.step-summary');
    if (!summaryEl) return;

    if (stepNum === 1) {
      const email = document.getElementById('contact-email')?.value;
      summaryEl.textContent = email || '';
    } else if (stepNum === 2) {
      const fname = document.getElementById('ship-fname')?.value || '';
      const city  = document.getElementById('ship-city')?.value  || '';
      summaryEl.textContent = `${fname}, ${city}`;
    } else if (stepNum === 3) {
      const selected = document.querySelector('.delivery-option.selected .delivery-option-name');
      summaryEl.textContent = selected?.textContent || '';
    }
  }

  /* ── Delivery options ────────────────────────────────── */
  document.querySelectorAll('.delivery-option').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.delivery-option').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      updateDeliveryTotal();
    });
  });

  function getSelectedDelivery() {
    const sel = document.querySelector('.delivery-option.selected');
    return sel ? parseInt(sel.dataset.price || 0) : 0;
  }

  /* ── Gift toggle ─────────────────────────────────────── */
  const giftToggleRow = document.getElementById('gift-toggle-row');
  const giftSwitch    = document.getElementById('gift-switch');
  const giftMsgWrap   = document.getElementById('gift-message-wrap');
  let isGift = false;

  giftToggleRow?.addEventListener('click', () => {
    isGift = !isGift;
    giftSwitch?.classList.toggle('on', isGift);
    giftMsgWrap?.classList.toggle('open', isGift);
    document.getElementById('gift-message')?.setAttribute('aria-required', String(isGift));
  });

  /* ── Payment method tabs ─────────────────────────────── */
  const paymentBtns   = document.querySelectorAll('.payment-method-btn');
  const cardSection   = document.getElementById('stripe-card-section');
  const upiSection    = document.getElementById('upi-section');
  const walletSection = document.getElementById('wallet-section');

  paymentBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      paymentBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const method = btn.dataset.method;

      [cardSection, upiSection, walletSection].forEach(el => el?.classList.add('hidden'));
      if (method === 'card')   cardSection?.classList.remove('hidden');
      if (method === 'upi')    upiSection?.classList.remove('hidden');
      if (method === 'wallet') walletSection?.classList.remove('hidden');
    });
  });
  // Default: activate UPI (India-first)
  document.querySelector('.payment-method-btn[data-method="upi"]')?.click();

  /* ── Stripe Elements (card fallback) ─────────────────── */
  // Stripe is loaded in checkout.html via <script src="https://js.stripe.com/v3/">
  let stripe, cardElement;

  window.addEventListener('stripe:ready', () => {
    try {
      stripe = Stripe('pk_test_REPLACE_WITH_YOUR_STRIPE_TEST_KEY');
      const elements = stripe.elements({
        fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap' }],
      });
      cardElement = elements.create('card', {
        style: {
          base: {
            fontFamily: 'Inter, sans-serif',
            fontSize: '16px',
            color: '#211D1B',
            '::placeholder': { color: '#8C8177' },
          },
          invalid: { color: '#B5563E' },
        },
      });
      const mountTarget = document.getElementById('card-element');
      if (mountTarget) {
        cardElement.mount('#card-element');
        cardElement.on('focus', () => mountTarget.classList.add('focused'));
        cardElement.on('blur',  () => mountTarget.classList.remove('focused'));
      }
    } catch (e) {
      console.warn('Stripe test mode: skipping mount. Replace test key to enable.');
    }
  });

  // Fire stripe:ready once DOM + script loaded
  if (window.Stripe) {
    window.dispatchEvent(new Event('stripe:ready'));
  } else {
    document.querySelector('script[src*="stripe"]')?.addEventListener('load', () => {
      window.dispatchEvent(new Event('stripe:ready'));
    });
  }

  /* ── UPI VPA input ────────────────────────────────────── */
  const upiInput = document.getElementById('upi-vpa');
  upiInput?.addEventListener('blur', () => {
    const val  = upiInput.value.trim();
    const errEl = document.getElementById('upi-error');
    if (val && !val.includes('@')) {
      upiInput.classList.add('error');
      if (errEl) errEl.textContent = 'Enter a valid UPI ID (e.g. name@upi)';
    } else {
      upiInput.classList.remove('error');
      if (errEl) errEl.textContent = '';
    }
  });

  /* ── Totals update ───────────────────────────────────── */
  function updateDeliveryTotal() {
    const shipping = getSelectedDelivery();
    const total    = subtotal + shipping;
    document.querySelectorAll('.summary-shipping-val').forEach(el => {
      el.textContent = shipping === 0 ? 'Free' : Store.Products.formatPrice(shipping);
    });
    document.querySelectorAll('.summary-grand-total').forEach(el => {
      el.textContent = Store.Products.formatPrice(total);
    });
    const payBtn = document.getElementById('pay-btn');
    if (payBtn) payBtn.textContent = `Complete Order · ${Store.Products.formatPrice(total)}`;
  }
  updateDeliveryTotal();

  /* ── Mobile summary toggle ────────────────────────────── */
  const summaryToggle = document.getElementById('checkout-summary-toggle');
  const summarySide   = document.querySelector('.checkout-summary-side');
  summaryToggle?.addEventListener('click', () => {
    summarySide?.classList.toggle('expanded');
    const label = summaryToggle.querySelector('.toggle-label span');
    if (label) label.textContent = summarySide?.classList.contains('expanded') ? 'Hide order summary' : 'Show order summary';
    summaryToggle.querySelector('svg')?.classList.toggle('rotated');
  });

  /* ── Summary promo ────────────────────────────────────── */
  const summaryPromoBtn = document.getElementById('summary-promo-btn');
  const summaryPromoInp = document.getElementById('summary-promo-input');
  const summaryPromoMsg = document.getElementById('summary-promo-msg');

  summaryPromoBtn?.addEventListener('click', () => {
    const code   = summaryPromoInp?.value?.trim();
    const result = Store.Cart.applyPromo(code);
    if (result) {
      if (summaryPromoMsg) summaryPromoMsg.textContent = `✓ ${result.label} applied!`;
      summaryPromoMsg?.classList.remove('error');
    } else {
      if (summaryPromoMsg) summaryPromoMsg.textContent = 'Invalid code.';
      summaryPromoMsg?.classList.add('error');
    }
  });

  /* ── Place order ──────────────────────────────────────── */
  const payBtn = document.getElementById('pay-btn');
  payBtn?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (!validateStep(currentStep)) return;

    const method = document.querySelector('.payment-method-btn.active')?.dataset.method;
    payBtn.classList.add('loading');
    payBtn.disabled = true;

    if (method === 'upi') {
      // Simulate Razorpay UPI flow (real integration: open Razorpay checkout)
      await simulateRazorpayFlow();
    } else if (method === 'razorpay') {
      await simulateRazorpayFlow();
    } else {
      // Stripe card flow
      await simulateStripeFlow();
    }
  });

  async function simulateRazorpayFlow() {
    /* In production: open Razorpay checkout with:
       const rzp = new Razorpay({ key: 'rzp_test_KEY', amount: subtotal, currency: 'INR', ... });
       rzp.open();
    */
    await sleep(1800);
    completeOrder();
  }

  async function simulateStripeFlow() {
    /* In production: use stripe.confirmCardPayment(clientSecret, { payment_method: { card: cardElement } })
       This requires a server-side PaymentIntent creation endpoint.
    */
    await sleep(1800);
    completeOrder();
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function completeOrder() {
    // Generate order number
    const orderNum = 'HB-' + Date.now().toString().slice(-6);
    sessionStorage.setItem('hb_last_order', JSON.stringify({
      orderNum,
      items: Store.Cart.get(),
      total: subtotal + getSelectedDelivery(),
      isGift,
    }));
    Store.Cart.clear();
    window.location.href = `confirmation.html?order=${orderNum}`;
  }

  /* ── Render order summary ─────────────────────────────── */
  function renderSummary() {
    const listEl = document.querySelector('.summary-line-items');
    if (!listEl) return;

    const items = Store.Cart.get();
    if (!items.length) {
      listEl.innerHTML = '<p style="color:var(--color-taupe);font-size:14px">Your cart is empty.</p>';
      return;
    }

    listEl.innerHTML = items.map(item => `
      <div class="summary-line-item">
        <div class="summary-item-img-wrap">
          <img class="summary-item-img" src="${item.image}" alt="${item.name}" loading="lazy">
          <div class="summary-item-qty-badge" aria-label="${item.qty} items">${item.qty}</div>
        </div>
        <div class="summary-item-info">
          <div class="summary-item-name">${item.name}</div>
          <div class="summary-item-variant">${item.variant || 'Standard'}</div>
        </div>
        <div class="summary-item-price">${Store.Products.formatPrice(item.price * item.qty)}</div>
      </div>
    `).join('');

    // Subtotal row
    document.querySelectorAll('.summary-subtotal-val').forEach(el => {
      el.textContent = Store.Products.formatPrice(subtotal);
    });
  }
});
