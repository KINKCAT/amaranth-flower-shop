/* ============================================================
   HANDMADE BLOSSOMS — Store (Cart & Wishlist State)
   localStorage-persisted client-side state management
   ============================================================ */

const Store = (() => {
  /* ── Constants ─────────────────────────────────────────── */
  const CART_KEY    = 'hb_cart';
  const WISH_KEY    = 'hb_wishlist';
  const FREE_SHIP_THRESHOLD = 1999; // ₹1,999 in paise equivalent (stored as int paise)

  /* ── Helpers ───────────────────────────────────────────── */
  function read(key, fallback = []) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function write(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }
  function dispatch(eventName, detail = {}) {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  }

  /* ══════════════════════════════════════════════════════════
     CART
     ══════════════════════════════════════════════════════════ */

  const Cart = {
    get() { return read(CART_KEY, []); },
    save(items) {
      write(CART_KEY, items);
      dispatch('cart:updated', { items, count: Cart.count(), subtotal: Cart.subtotal() });
    },

    /**
     * Add item or increment qty if same id+variant
     * @param {{ id, name, variant, price, image, slug }} product
     * @param {number} qty
     */
    addItem(product, qty = 1) {
      const items = Cart.get();
      const key   = `${product.id}__${product.variant || ''}`;
      const idx   = items.findIndex(i => i.key === key);
      if (idx > -1) {
        items[idx].qty += qty;
      } else {
        items.push({ ...product, key, qty });
      }
      Cart.save(items);
      return items;
    },

    removeItem(key) {
      Cart.save(Cart.get().filter(i => i.key !== key));
    },

    updateQty(key, qty) {
      if (qty < 1) return Cart.removeItem(key);
      const items = Cart.get();
      const idx   = items.findIndex(i => i.key === key);
      if (idx > -1) { items[idx].qty = qty; Cart.save(items); }
    },

    clear() { Cart.save([]); },

    count() { return Cart.get().reduce((s, i) => s + i.qty, 0); },

    subtotal() { return Cart.get().reduce((s, i) => s + i.price * i.qty, 0); },

    /** ₹ remaining for free shipping */
    freeShippingRemaining() {
      return Math.max(0, FREE_SHIP_THRESHOLD - Cart.subtotal());
    },

    /** 0–1 progress towards free shipping */
    freeShippingProgress() {
      return Math.min(1, Cart.subtotal() / FREE_SHIP_THRESHOLD);
    },

    applyPromo(code) {
      const promos = {
        'BLOOM10': { type: 'percent', value: 10, label: '10% off' },
        'FIRST15': { type: 'percent', value: 15, label: '15% off' },
        'FREESHIP': { type: 'shipping', value: 0, label: 'Free Shipping' },
      };
      return promos[code.toUpperCase()] || null;
    },
  };

  /* ══════════════════════════════════════════════════════════
     WISHLIST
     ══════════════════════════════════════════════════════════ */

  const Wishlist = {
    get() { return read(WISH_KEY, []); },
    save(items) {
      write(WISH_KEY, items);
      dispatch('wishlist:updated', { items, count: items.length });
    },

    toggle(product) {
      const items = Wishlist.get();
      const idx   = items.findIndex(i => i.id === product.id);
      let wasAdded;
      if (idx > -1) {
        items.splice(idx, 1);
        wasAdded = false;
      } else {
        items.push(product);
        wasAdded = true;
      }
      Wishlist.save(items);
      return wasAdded;
    },

    isWishlisted(id) {
      return Wishlist.get().some(i => i.id === id);
    },

    count() { return Wishlist.get().length; },

    remove(id) {
      Wishlist.save(Wishlist.get().filter(i => i.id !== id));
    },
  };

  /* ══════════════════════════════════════════════════════════
     PRODUCT CATALOGUE (mock data)
     ══════════════════════════════════════════════════════════ */

  const products = [
    {
      id: 'p001',
      slug: 'eternal-bordeaux-rose',
      name: 'Eternal Bordeaux Rose',
      price: 2499,
      originalPrice: null,
      rating: 4.9,
      reviewCount: 124,
      badge: 'Bestseller',
      category: 'Roses',
      occasion: ['Anniversary', 'Valentine\'s', 'Birthday'],
      colors: ['Burgundy', 'Blush', 'Ivory'],
      sizes: ['Single Stem', 'Trio', 'Bouquet'],
      inStock: true,
      madeToOrder: true,
      image: 'images/product_rose.png',
      imageAlt: 'Handcrafted paper rose in deep burgundy red with sage green leaves',
      description: 'Hand-shaped petal by petal from archival-grade Italian crepe paper, then sealed to hold its form — and colour — for decades. Each bloom takes four hours to make and is signed by the artisan who made it.',
      tags: ['new', 'popular'],
    },
    {
      id: 'p002',
      slug: 'whisper-blush-peony',
      name: 'Whisper Blush Peony',
      price: 2999,
      originalPrice: 3499,
      rating: 4.8,
      reviewCount: 87,
      badge: 'New',
      category: 'Peonies',
      occasion: ['Wedding', 'Anniversary', 'Just Because'],
      colors: ['Blush', 'Ivory', 'Dusty Rose'],
      sizes: ['Single Stem', 'Trio', 'Bouquet'],
      inStock: true,
      madeToOrder: true,
      image: 'images/product_peony.png',
      imageAlt: 'Handcrafted paper peony in soft blush pink with crepe texture visible',
      description: 'A full, ruffled peony with every petal shaped individually — seventy-two petals in all. The blush holds a warmth that\'s impossible to photograph and unmistakable in person.',
    },
    {
      id: 'p003',
      slug: 'ivory-dahlia-heirloom',
      name: 'Ivory Dahlia Heirloom',
      price: 3499,
      originalPrice: null,
      rating: 5.0,
      reviewCount: 43,
      badge: 'Limited',
      category: 'Dahlias',
      occasion: ['Wedding', 'Sympathy', 'Just Because'],
      colors: ['Ivory', 'White', 'Cream'],
      sizes: ['Single Stem', 'Trio'],
      inStock: true,
      madeToOrder: true,
      image: 'images/product_dahlia.png',
      imageAlt: 'Handcrafted paper dahlia in ivory white with layered geometric petals',
      description: 'Ninety-six individual petals, each curled by hand over a bone tool. The ivory carries a warmth that shifts in candlelight — the same light quality found in the finest florist dahlias.',
    },
    {
      id: 'p004',
      slug: 'signature-bouquet',
      name: 'The Signature Bouquet',
      price: 7999,
      originalPrice: 9499,
      rating: 4.9,
      reviewCount: 211,
      badge: 'Bestseller',
      category: 'Bouquets',
      occasion: ['Anniversary', 'Wedding', 'Birthday'],
      colors: ['Mixed', 'Burgundy & Blush', 'Ivory & Sage'],
      sizes: ['Small (5 stems)', 'Medium (9 stems)', 'Large (15 stems)'],
      inStock: true,
      madeToOrder: true,
      image: 'images/product_signature.png',
      imageAlt: 'Luxury handmade paper flower bouquet with burgundy roses, blush peonies and ivory dahlias in ceramic vase',
      description: 'Three rose varieties, two peonies, one statement dahlia, and a sweep of sage eucalyptus — composed to look like it was just gathered from an English walled garden. Ships in a lined gift box with a handwritten care card.',
    },
  ];

  const Products = {
    all() { return products; },
    find(id) { return products.find(p => p.id === id); },
    findBySlug(slug) { return products.find(p => p.slug === slug); },
    byCategory(cat) { return products.filter(p => p.category === cat); },
    search(q) {
      const term = q.toLowerCase().trim();
      if (!term) return [];
      return products.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term) ||
        (p.occasion || []).some(o => o.toLowerCase().includes(term))
      ).slice(0, 6);
    },
    formatPrice: (paise) => '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  };

  return { Cart, Wishlist, Products };
})();

// Make globally available
window.Store = Store;
