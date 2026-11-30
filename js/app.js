(() => {
  const CART_KEY = 'belleMietteCart';
  const WISHLIST_KEY = 'belleMietteWishlist';
  const PRODUCTS = window.BELLE_PRODUCTS || [];
  const money = value => `₹${Number(value).toLocaleString('en-IN')}`;
  const getCart = () => {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); }
    catch { return []; }
  };
  const saveCart = cart => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
  };
  const cartSubtotal = cart => cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = subtotal => subtotal >= 999 || subtotal === 0 ? 0 : 50;
  const getProduct = id => PRODUCTS.find(product => product.id === id);

  function updateCartBadge() {
    const count = getCart().reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach(node => {
      node.textContent = count;
      node.setAttribute('aria-label', `${count} items in cart`);
    });
  }

  function toast(message) {
    let node = document.querySelector('.toast-message');
    if (!node) {
      node = document.createElement('div');
      node.className = 'toast-message';
      node.setAttribute('role', 'status');
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add('is-visible');
    window.clearTimeout(window.__belleToastTimer);
    window.__belleToastTimer = window.setTimeout(() => node.classList.remove('is-visible'), 2600);
  }

  function addToCart(productId, variant) {
    const product = getProduct(productId);
    if (!product) return;
    const chosen = variant || product.variants[0];
    const key = `${product.id}::${chosen.label}`;
    const cart = getCart();
    const existing = cart.find(item => item.key === key);
    if (existing) existing.qty += 1;
    else cart.push({
      key, id: product.id, name: product.name, category: product.category,
      image: product.image, description: product.description,
      price: chosen.price, variant: chosen.label, qty: 1
    });
    saveCart(cart);
    toast(`${product.name} added to your bag`);
  }

  function setQuantity(key, amount) {
    const cart = getCart();
    const item = cart.find(entry => entry.key === key);
    if (!item) return;
    item.qty += amount;
    saveCart(cart.filter(entry => entry.qty > 0));
    renderCartPage();
    renderCheckoutSummary();
  }

  function removeItem(key) {
    saveCart(getCart().filter(item => item.key !== key));
    renderCartPage();
    renderCheckoutSummary();
    toast('Item removed from your bag');
  }

  function productCard(product) {
    const wishlist = getWishlist();
    return `
      <article class="product-card">
        <div class="product-card__image-wrap">
          <a class="product-card__image-link" href="product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${product.name}">
            <img class="product-card__image" src="${product.image}" alt="${product.name}" loading="lazy">
          </a>
          ${product.tag ? `<span class="product-tag">${product.tag}</span>` : ''}
          <button class="wishlist-button ${wishlist.includes(product.id) ? 'is-saved' : ''}" type="button" data-wishlist="${product.id}" aria-label="${wishlist.includes(product.id) ? 'Remove from' : 'Add to'} wishlist">${wishlist.includes(product.id) ? '♥' : '♡'}</button>
        </div>
        <div class="product-card__body">
          <p class="eyebrow">${product.category}</p>
          <a class="product-card__name" href="product.html?id=${encodeURIComponent(product.id)}">${product.name}</a>
          <p class="product-card__description">${product.description}</p>
          <div class="product-card__bottom">
            <strong class="product-price">${money(product.price)}</strong>
            <button class="button button--small button--outline" type="button" data-add="${product.id}">Add to bag <span aria-hidden="true">+</span></button>
          </div>
        </div>
      </article>`;
  }

  function getWishlist() {
    try { return JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]'); }
    catch { return []; }
  }

  function toggleWishlist(id, button) {
    const list = getWishlist();
    const exists = list.includes(id);
    const next = exists ? list.filter(item => item !== id) : [...list, id];
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
    button.classList.toggle('is-saved', !exists);
    button.textContent = exists ? '♡' : '♥';
    button.setAttribute('aria-label', `${exists ? 'Add to' : 'Remove from'} wishlist`);
    toast(exists ? 'Removed from your wishlist' : 'Saved to your wishlist');
  }

  function renderHomeProducts() {
    const grid = document.querySelector('[data-home-products]');
    if (!grid) return;
    grid.innerHTML = PRODUCTS.slice(0, 4).map(productCard).join('');
  }

  function renderCartPage() {
    const container = document.querySelector('[data-cart-items]');
    if (!container) return;
    const cart = getCart();
    const empty = document.querySelector('[data-cart-empty]');
    const content = document.querySelector('[data-cart-content]');
    if (!cart.length) {
      container.innerHTML = '';
      if (empty) empty.hidden = false;
      if (content) content.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    if (content) content.hidden = false;
    container.innerHTML = cart.map(item => `
      <article class="cart-item">
        <a href="product.html?id=${encodeURIComponent(item.id)}" class="cart-item__image"><img src="${item.image}" alt="${item.name}"></a>
        <div class="cart-item__details">
          <p class="eyebrow">${item.category}</p>
          <a class="cart-item__name" href="product.html?id=${encodeURIComponent(item.id)}">${item.name}</a>
          <p class="cart-item__variant">${item.variant}</p>
          <button class="text-button cart-item__remove" type="button" data-remove="${item.key}">Remove</button>
        </div>
        <div class="quantity-control" aria-label="Quantity controls for ${item.name}">
          <button type="button" data-qty="-1" data-key="${item.key}" aria-label="Decrease quantity">−</button>
          <span>${item.qty}</span>
          <button type="button" data-qty="1" data-key="${item.key}" aria-label="Increase quantity">+</button>
        </div>
        <strong class="cart-item__total">${money(item.price * item.qty)}</strong>
      </article>`).join('');
    const subtotal = cartSubtotal(cart);
    const fee = deliveryFee(subtotal);
    const subtotalNode = document.querySelector('[data-cart-subtotal]');
    const feeNode = document.querySelector('[data-cart-delivery]');
    const totalNode = document.querySelector('[data-cart-total]');
    if (subtotalNode) subtotalNode.textContent = money(subtotal);
    if (feeNode) feeNode.textContent = fee === 0 ? 'Free' : money(fee);
    if (totalNode) totalNode.textContent = money(subtotal + fee);
  }

  function renderCheckoutSummary() {
    const container = document.querySelector('[data-checkout-items]');
    if (!container) return;
    const cart = getCart();
    container.innerHTML = cart.map(item => `
      <div class="checkout-product">
        <div class="checkout-product__image"><img src="${item.image}" alt=""></div>
        <div class="checkout-product__copy"><strong>${item.name}</strong><span>${item.variant} · Qty ${item.qty}</span></div>
        <strong>${money(item.price * item.qty)}</strong>
      </div>`).join('');
    const subtotal = cartSubtotal(cart);
    const fee = deliveryFee(subtotal);
    const subtotalNode = document.querySelector('[data-checkout-subtotal]');
    const feeNode = document.querySelector('[data-checkout-delivery]');
    const totalNode = document.querySelector('[data-checkout-total]');
    if (subtotalNode) subtotalNode.textContent = money(subtotal);
    if (feeNode) feeNode.textContent = fee === 0 ? 'Free' : money(fee);
    if (totalNode) totalNode.textContent = money(subtotal + fee);
  }

  function renderProductPage() {
    const root = document.querySelector('[data-product-page]');
    if (!root) return;
    const id = new URLSearchParams(window.location.search).get('id') || PRODUCTS[0]?.id;
    const product = getProduct(id);
    if (!product) {
      root.innerHTML = '<div class="empty-state"><span class="empty-state__icon">✿</span><h2>We could not find that treat.</h2><a class="button button--primary" href="shop.html">Back to the shop</a></div>';
      return;
    }
    document.title = `${product.name} | Belle Miette`;
    const gallery = product.gallery?.length ? product.gallery : [product.image];
    root.innerHTML = `
      <div class="product-detail__gallery">
        <div class="product-detail__main-image"><img data-main-product-image src="${gallery[0]}" alt="${product.name}"></div>
        <div class="product-thumbnails">${gallery.map((src, index) => `<button class="product-thumbnail ${index === 0 ? 'is-active' : ''}" type="button" data-gallery-image="${src}" aria-label="View product image ${index + 1}"><img src="${src}" alt=""></button>`).join('')}</div>
      </div>
      <div class="product-detail__info">
        <p class="eyebrow">${product.category} · Made fresh for you</p>
        <h1>${product.name}</h1>
        <div class="product-detail__price" data-detail-price>${money(product.variants[0].price)}</div>
        <p class="product-detail__description">${product.description}</p>
        ${product.variants.length > 1 ? `<label class="field-label" for="product-variant">Choose your size</label><select id="product-variant" class="select-field" data-product-variant>${product.variants.map((variant, index) => `<option value="${index}">${variant.label} — ${money(variant.price)}</option>`).join('')}</select>` : `<p class="variant-note">${product.variants[0].label}</p>`}
        <div class="product-detail__actions"><div class="quantity-control quantity-control--large"><button type="button" data-detail-qty="-1" aria-label="Decrease quantity">−</button><span data-detail-quantity>1</span><button type="button" data-detail-qty="1" aria-label="Increase quantity">+</button></div><button class="button button--primary button--wide" type="button" data-detail-add="${product.id}">Add to bag · <span data-detail-button-price>${money(product.variants[0].price)}</span></button></div>
        <div class="product-note"><span class="product-note__icon">✧</span><span>Made with care, packed beautifully and delivered fresh to your door.</span></div>
        <div class="product-accordions">
          <details open><summary>Ingredients</summary><p>${product.ingredients}</p></details>
          <details><summary>Allergen information</summary><p>${product.allergens}</p></details>
          <details><summary>Care & freshness</summary><p>Keep refrigerated where applicable. For the loveliest taste and texture, enjoy within 24–48 hours of delivery.</p></details>
        </div>
      </div>`;
    let selectedVariant = product.variants[0];
    let qty = 1;
    const variantSelect = root.querySelector('[data-product-variant]');
    const quantityNode = root.querySelector('[data-detail-quantity]');
    const refreshDetailPrice = () => {
      root.querySelector('[data-detail-price]').textContent = money(selectedVariant.price);
      root.querySelector('[data-detail-button-price]').textContent = money(selectedVariant.price * qty);
    };
    variantSelect?.addEventListener('change', event => {
      selectedVariant = product.variants[Number(event.target.value)];
      refreshDetailPrice();
    });
    root.querySelectorAll('[data-detail-qty]').forEach(button => button.addEventListener('click', () => {
      qty = Math.max(1, qty + Number(button.dataset.detailQty));
      quantityNode.textContent = qty;
      root.querySelector('[data-detail-button-price]').textContent = money(selectedVariant.price * qty);
    }));
    root.querySelector('[data-detail-add]')?.addEventListener('click', () => {
      for (let i = 0; i < qty; i += 1) addToCart(product.id, selectedVariant);
    });
    root.querySelectorAll('[data-gallery-image]').forEach(button => button.addEventListener('click', () => {
      root.querySelector('[data-main-product-image]').src = button.dataset.galleryImage;
      root.querySelectorAll('.product-thumbnail').forEach(item => item.classList.remove('is-active'));
      button.classList.add('is-active');
    }));
    const related = document.querySelector('[data-related-products]');
    if (related) related.innerHTML = PRODUCTS.filter(item => item.category === product.category && item.id !== product.id).concat(PRODUCTS.filter(item => item.id !== product.id && item.category !== product.category)).slice(0, 4).map(productCard).join('');
  }

  function renderOrderConfirmation() {
    const target = document.querySelector('[data-order-confirmation]');
    if (!target) return;
    let order;
    try { order = JSON.parse(localStorage.getItem('belleMietteLastOrder') || 'null'); } catch { order = null; }
    if (!order) {
      target.innerHTML = '<div class="empty-state"><span class="empty-state__icon">♡</span><h1>No recent order found</h1><p>Your next little treat is only a few clicks away.</p><a class="button button--primary" href="shop.html">Explore the shop</a></div>';
      return;
    }
    target.innerHTML = `
      <div class="confirmation-icon">✓</div>
      <p class="eyebrow">A little sweetness is on its way</p>
      <h1>Thank you, ${escapeHTML(order.customer.name.split(' ')[0])}!</h1>
      <p class="confirmation-intro">Your order has been placed. We’re getting your treats ready with lots of love.</p>
      <div class="order-number">Order number <strong>${escapeHTML(order.orderNumber)}</strong></div>
      <div class="confirmation-card">
        <div class="confirmation-card__heading"><h2>Order summary</h2><span>${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
        ${order.items.map(item => `<div class="confirmation-line"><span>${escapeHTML(item.name)} <small>× ${item.qty} · ${escapeHTML(item.variant)}</small></span><strong>${money(item.price * item.qty)}</strong></div>`).join('')}
        <div class="summary-line"><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
        <div class="summary-line"><span>Delivery</span><span>${order.delivery === 0 ? 'Free' : money(order.delivery)}</span></div>
        <div class="summary-line summary-line--total"><strong>Total</strong><strong>${money(order.total)}</strong></div>
        <div class="confirmation-delivery"><span>Delivering to</span><strong>${escapeHTML(order.customer.name)}</strong><p>${escapeHTML(order.customer.address)}, ${escapeHTML(order.customer.city)} – ${escapeHTML(order.customer.pincode)}</p><p>Payment: ${escapeHTML(order.payment)}</p></div>
      </div>
      <a class="button button--primary" href="shop.html">Continue exploring</a>`;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function setupShop() {
    const grid = document.querySelector('[data-shop-grid]');
    if (!grid) return;
    const search = document.querySelector('[data-shop-search]');
    const filterButtons = [...document.querySelectorAll('[data-category-filter]')];
    const sort = document.querySelector('[data-shop-sort]');
    const count = document.querySelector('[data-results-count]');
    const noResults = document.querySelector('[data-no-results]');
    const requestedCategory = new URLSearchParams(window.location.search).get('category');
    let activeCategory = ['Cakes', 'Cupcakes', 'Cookies', 'Pastries', 'Breads', 'Brownies & Desserts'].includes(requestedCategory) ? requestedCategory : 'All';
    filterButtons.forEach(button => button.classList.toggle('is-active', button.dataset.categoryFilter === activeCategory));
    const update = () => {
      const term = (search?.value || '').trim().toLowerCase();
      let list = PRODUCTS.filter(product => (activeCategory === 'All' || product.category === activeCategory) && `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(term));
      if (sort?.value === 'price-low') list.sort((a, b) => a.price - b.price);
      if (sort?.value === 'price-high') list.sort((a, b) => b.price - a.price);
      if (sort?.value === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
      grid.innerHTML = list.map(productCard).join('');
      if (count) count.textContent = `${list.length} ${list.length === 1 ? 'little treat' : 'little treats'}`;
      if (noResults) noResults.hidden = list.length !== 0;
    };
    filterButtons.forEach(button => button.addEventListener('click', () => {
      activeCategory = button.dataset.categoryFilter;
      filterButtons.forEach(item => item.classList.toggle('is-active', item === button));
      update();
    }));
    search?.addEventListener('input', update);
    sort?.addEventListener('change', update);
    update();
  }

  function setupCheckout() {
    const form = document.querySelector('[data-checkout-form]');
    if (!form) return;
    const cart = getCart();
    if (!cart.length) {
      const wrapper = document.querySelector('[data-checkout-layout]');
      if (wrapper) wrapper.hidden = true;
      const empty = document.querySelector('[data-checkout-empty]');
      if (empty) empty.hidden = false;
      return;
    }
    renderCheckoutSummary();
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const items = getCart();
      const subtotal = cartSubtotal(items);
      const delivery = deliveryFee(subtotal);
      const order = {
        orderNumber: `BM${Date.now().toString().slice(-8)}`,
        createdAt: new Date().toISOString(),
        customer: {
          name: data.get('name').trim(), email: data.get('email').trim(), phone: data.get('phone').trim(),
          address: data.get('address').trim(), city: data.get('city').trim(), pincode: data.get('pincode').trim()
        },
        payment: data.get('payment'), items, subtotal, delivery, total: subtotal + delivery
      };
      localStorage.setItem('belleMietteLastOrder', JSON.stringify(order));
      saveCart([]);
      window.location.href = 'order-success.html';
    });
  }

  function setupMobileNav() {
    const toggle = document.querySelector('[data-nav-toggle]');
    const nav = document.querySelector('[data-main-nav]');
    if (!toggle || !nav) return;
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  function setupNewsletter() {
    document.querySelectorAll('[data-newsletter-form]').forEach(form => form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const message = form.querySelector('[data-newsletter-message]');
      if (message) message.textContent = 'You’re on the list! A little sweetness is coming your way.';
      form.reset();
    }));
  }

  document.addEventListener('click', event => {
    const addButton = event.target.closest('[data-add]');
    if (addButton) addToCart(addButton.dataset.add);
    const wishlistButton = event.target.closest('[data-wishlist]');
    if (wishlistButton) toggleWishlist(wishlistButton.dataset.wishlist, wishlistButton);
    const quantityButton = event.target.closest('[data-qty]');
    if (quantityButton) setQuantity(quantityButton.dataset.key, Number(quantityButton.dataset.qty));
    const removeButton = event.target.closest('[data-remove]');
    if (removeButton) removeItem(removeButton.dataset.remove);
  });

  document.addEventListener('DOMContentLoaded', () => {
    updateCartBadge();
    setupMobileNav();
    setupNewsletter();
    renderHomeProducts();
    setupShop();
    renderProductPage();
    renderCartPage();
    setupCheckout();
    renderOrderConfirmation();
    const year = document.querySelector('[data-current-year]');
    if (year) year.textContent = new Date().getFullYear();
  });

  window.BelleMiette = { money, getCart, addToCart, toast };
})();
