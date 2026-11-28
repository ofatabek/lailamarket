/**
 * Laila Market - Tayca Müşteri Mağazası (Storefront) Mantığı
 */

(function () {
  'use strict';

  const Store = window.LailaStore;
  const FALLBACK_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect fill="#EFECE6" width="600" height="450"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8A847D" font-family="sans-serif" font-size="22">Laila Market</text></svg>'
    );

  // Uygulama durumu
  let allProducts = [];
  let settings = Store.DEFAULT_SETTINGS;
  let cart = Store.getCart();
  let selectedCategory = 'all';
  let searchQuery = '';
  let sortBy = 'newest';

  // DOM referansları
  const el = {
    announcementBar: document.getElementById('announcementBar'),
    storeNameHeader: document.getElementById('storeNameHeader'),
    heroTitle: document.getElementById('heroTitle'),
    heroSubtitle: document.getElementById('heroSubtitle'),
    heroProductCount: document.getElementById('heroProductCount'),
    footerStoreName: document.getElementById('footerStoreName'),
    footerLine: document.getElementById('footerLine'),
    footerPhone: document.getElementById('footerPhone'),
    searchInput: document.getElementById('searchInput'),
    categoryPills: document.getElementById('categoryPills'),
    sortSelect: document.getElementById('sortSelect'),
    productGrid: document.getElementById('productGrid'),
    emptyState: document.getElementById('emptyState'),
    cartCountBadge: document.getElementById('cartCountBadge'),
    openCartBtn: document.getElementById('openCartBtn'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartItemsContainer: document.getElementById('cartItemsContainer'),
    cartTotalText: document.getElementById('cartTotalText'),
    proceedCheckoutBtn: document.getElementById('proceedCheckoutBtn'),
    overlay: document.getElementById('overlay'),
    productModal: document.getElementById('productModal'),
    pmTitle: document.getElementById('pmTitle'),
    pmBody: document.getElementById('pmBody'),
    checkoutModal: document.getElementById('checkoutModal'),
    checkoutSummaryBox: document.getElementById('checkoutSummaryBox'),
    checkoutForm: document.getElementById('checkoutForm'),
    submitOrderBtn: document.getElementById('submitOrderBtn'),
    successModal: document.getElementById('successModal'),
    successOrderDetails: document.getElementById('successOrderDetails'),
    toastContainer: document.getElementById('toastContainer')
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = message;
    el.toastContainer.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transition = 'opacity 0.25s ease';
      setTimeout(() => t.remove(), 260);
    }, 2400);
  }

  function getCategories() {
    const custom = Array.isArray(settings.categories) && settings.categories.length
      ? settings.categories
      : Store.DEFAULT_CATEGORIES;
    return [{ id: 'all', th: 'ทั้งหมด', tr: 'Tümü' }, ...custom];
  }

  function getCategoryLabelTh(catId) {
    const found = getCategories().find((c) => c.id === catId);
    return found ? found.th : 'อื่นๆ';
  }

  // ===================== RENDER: AYARLAR =====================
  function applySettings(s) {
    settings = s || Store.DEFAULT_SETTINGS;
    const name = settings.storeName || 'Laila Market';
    document.title = name + ' — ร้านค้าออนไลน์';
    el.storeNameHeader.textContent = name;
    el.heroTitle.textContent = 'ช้อปง่ายๆ ที่ ' + name;
    el.heroSubtitle.textContent = settings.taglineTh || Store.DEFAULT_SETTINGS.taglineTh;
    el.footerStoreName.textContent = name;
    el.footerLine.textContent = settings.contactLine || '@lailamarket';
    el.footerPhone.textContent = settings.contactPhone || '-';

    if (settings.announcementTh && settings.announcementTh.trim()) {
      el.announcementBar.textContent = settings.announcementTh;
      el.announcementBar.classList.remove('hidden');
    } else {
      el.announcementBar.classList.add('hidden');
    }

    // Seçili kategori silindiyse 'all' yap
    if (!getCategories().some((c) => c.id === selectedCategory)) {
      selectedCategory = 'all';
    }
    renderCategories();
    renderProducts();
  }

  // ===================== RENDER: KATEGORİLER =====================
  function renderCategories() {
    el.categoryPills.innerHTML = getCategories().map((cat) => {
      const active = cat.id === selectedCategory ? 'active' : '';
      return `<button type="button" class="cat-pill ${active}" data-cat="${cat.id}">${escapeHtml(cat.th)}</button>`;
    }).join('');
  }

  // ===================== RENDER: ÜRÜNLER =====================
  function getFilteredProducts() {
    let list = allProducts.filter((p) => p.active !== false);

    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.nameTh || '').toLowerCase().includes(q) ||
          (p.descriptionTh || '').toLowerCase().includes(q) ||
          getCategoryLabelTh(p.category).toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else {
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    return list;
  }

  function renderProducts() {
    const activeInStock = allProducts.filter((p) => p.active !== false && (p.stock || 0) > 0).length;
    el.heroProductCount.textContent = activeInStock;

    const list = getFilteredProducts();
    if (!list.length) {
      el.productGrid.innerHTML = '';
      el.emptyState.classList.remove('hidden');
      return;
    }
    el.emptyState.classList.add('hidden');

    const sym = settings.currencySymbol || '฿';
    el.productGrid.innerHTML = list
      .map((p) => {
        const stock = Number(p.stock) || 0;
        const isOut = stock <= 0;
        const stockClass = isOut ? 'out' : '';
        const stockLabel = isOut ? 'สินค้าหมด' : 'พร้อมส่ง';

        const imgSrc = p.image || FALLBACK_IMG;

        return `
          <article class="product-card">
            <div class="product-img-wrap" data-view-product="${p.id}">
              <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.nameTh)}" loading="lazy" onerror="this.src='${FALLBACK_IMG}'" />
              <div class="product-badges">
                ${p.featured ? '<span class="badge badge-amber">★ แนะนำ</span>' : '<span></span>'}
                ${isOut ? '<span class="badge badge-red">สินค้าหมด</span>' : ''}
              </div>
            </div>
            <div class="product-body">
              <div class="product-cat">${escapeHtml(getCategoryLabelTh(p.category))}</div>
              <h3 class="product-title" data-view-product="${p.id}">${escapeHtml(p.nameTh)}</h3>
              <div class="product-meta">
                <div>
                  <div class="product-price">${Store.formatPrice(p.price, sym)}</div>
                  <div class="product-stock-text ${stockClass}">${stockLabel}</div>
                </div>
                <button
                  type="button"
                  class="add-to-cart-btn"
                  data-add-cart="${p.id}"
                  ${isOut ? 'disabled' : ''}
                >
                  ${isOut ? 'หมด' : '+ เพิ่ม'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // ===================== ÜRÜN DETAY MODALI =====================
  function openProductModal(productId) {
    const p = allProducts.find((x) => x.id === productId);
    if (!p) return;

    const stock = Number(p.stock) || 0;
    const isOut = stock <= 0;
    const sym = settings.currencySymbol || '฿';

    el.pmTitle.textContent = getCategoryLabelTh(p.category);
    el.pmBody.innerHTML = `
      <div style="border-radius: 16px; overflow: hidden; margin-bottom: 18px; background: var(--bg-subtle); aspect-ratio: 4/3;">
        <img src="${escapeHtml(p.image || FALLBACK_IMG)}" alt="${escapeHtml(p.nameTh)}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='${FALLBACK_IMG}'" />
      </div>
      <h2 style="font-size: 1.25rem; margin-bottom: 8px;">${escapeHtml(p.nameTh)}</h2>
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
        <strong style="font-size: 1.5rem; color: var(--primary);">${Store.formatPrice(p.price, sym)}</strong>
        <span class="badge ${isOut ? 'badge-red' : 'badge-green'}">
          ${isOut ? 'สินค้าหมด' : 'พร้อมส่ง'}
        </span>
      </div>
      <p style="color: var(--text-secondary); font-size: 0.94rem; line-height: 1.65; margin-bottom: 22px; white-space: pre-line;">
        ${escapeHtml(p.descriptionTh || 'สินค้าคุณภาพดี พร้อมจัดส่งค่ะ')}
      </p>
      <button
        type="button"
        class="btn btn-primary"
        style="width: 100%;"
        id="pmAddBtn"
        ${isOut ? 'disabled' : ''}
      >
        ${isOut ? 'สินค้าหมดชั่วคราว' : '🛒 เพิ่มลงตะกร้าสินค้า'}
      </button>
    `;

    const addBtn = document.getElementById('pmAddBtn');
    if (addBtn && !isOut) {
      addBtn.addEventListener('click', () => {
        addToCart(p.id, 1);
        closeAllModals();
        openCartDrawer();
      });
    }

    openModal('productModal');
  }

  // ===================== SEPET MANTIĞI =====================
  function syncCartWithProducts() {
    // Sepetteki ürünlerin güncel fiyat ve stok bilgisini eşitle
    let changed = false;
    cart = cart
      .map((item) => {
        const prod = allProducts.find((p) => p.id === item.productId && p.active !== false);
        if (!prod || (prod.stock || 0) <= 0) {
          changed = true;
          return null;
        }
        const maxQty = Math.min(item.quantity, prod.stock);
        if (maxQty !== item.quantity || item.price !== prod.price || item.nameTh !== prod.nameTh) {
          changed = true;
        }
        return {
          productId: prod.id,
          nameTh: prod.nameTh,
          nameTr: prod.nameTr || '',
          price: prod.price,
          image: prod.image || '',
          quantity: maxQty
        };
      })
      .filter(Boolean);

    if (changed) Store.saveCart(cart);
    renderCart();
  }

  function addToCart(productId, qty = 1) {
    const prod = allProducts.find((p) => p.id === productId);
    if (!prod || (prod.stock || 0) <= 0) {
      showToast('ขออภัย สินค้าหมดค่ะ');
      return;
    }

    const existing = cart.find((c) => c.productId === productId);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty + qty > prod.stock) {
      showToast('ขออภัย สินค้าในสต็อกไม่เพียงพอค่ะ');
      return;
    }

    if (existing) {
      existing.quantity += qty;
    } else {
      cart.push({
        productId: prod.id,
        nameTh: prod.nameTh,
        nameTr: prod.nameTr || '',
        price: prod.price,
        image: prod.image || '',
        quantity: qty
      });
    }

    Store.saveCart(cart);
    renderCart();
    showToast('เพิ่มสินค้าลงตะกร้าแล้ว ✓');
  }

  function updateCartQty(productId, delta) {
    const idx = cart.findIndex((c) => c.productId === productId);
    if (idx < 0) return;

    const prod = allProducts.find((p) => p.id === productId);
    const maxStock = prod ? Number(prod.stock) || 0 : 99;
    const nextQty = cart[idx].quantity + delta;

    if (nextQty <= 0) {
      cart.splice(idx, 1);
    } else if (nextQty > maxStock) {
      showToast('ขออภัย สินค้าในสต็อกไม่เพียงพอค่ะ');
      return;
    } else {
      cart[idx].quantity = nextQty;
    }

    Store.saveCart(cart);
    renderCart();
  }

  function renderCart() {
    const totalCount = cart.reduce((s, i) => s + i.quantity, 0);
    const totalAmount = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const sym = settings.currencySymbol || '฿';

    el.cartCountBadge.textContent = totalCount;
    el.cartTotalText.textContent = Store.formatPrice(totalAmount, sym);
    el.proceedCheckoutBtn.disabled = cart.length === 0;

    if (!cart.length) {
      el.cartItemsContainer.innerHTML = `
        <div class="empty-state" style="padding: 48px 10px;">
          <div class="empty-state-icon">🛒</div>
          <p>ยังไม่มีสินค้าในตะกร้า</p>
        </div>
      `;
      return;
    }

    el.cartItemsContainer.innerHTML = cart
      .map(
        (item) => `
        <div class="cart-item">
          <img src="${escapeHtml(item.image || FALLBACK_IMG)}" alt="${escapeHtml(item.nameTh)}" onerror="this.src='${FALLBACK_IMG}'" />
          <div class="cart-item-info">
            <div class="cart-item-name">${escapeHtml(item.nameTh)}</div>
            <div class="cart-item-price">${Store.formatPrice(item.price * item.quantity, sym)}</div>
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <div class="qty-control">
                <button type="button" data-cart-dec="${item.productId}">−</button>
                <span>${item.quantity}</span>
                <button type="button" data-cart-inc="${item.productId}">+</button>
              </div>
              <button type="button" style="font-size:0.8rem; color:var(--danger);" data-cart-del="${item.productId}">ลบ</button>
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  // ===================== CHECKOUT & SİPARİŞ KAYDI =====================
  function openCheckoutModal() {
    if (!cart.length) return;
    closeCartDrawer();

    const sym = settings.currencySymbol || '฿';
    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

    el.checkoutSummaryBox.innerHTML = `
      <div style="font-weight: 600; margin-bottom: 8px;">สรุปรายการสั่งซื้อ (${cart.reduce((s, i) => s + i.quantity, 0)} ชิ้น)</div>
      ${cart
        .map(
          (i) => `
          <div style="display:flex; justify-content:space-between; gap:10px; margin-bottom:4px; color:var(--text-secondary);">
            <span>${escapeHtml(i.nameTh)} × ${i.quantity}</span>
            <span style="white-space:nowrap;">${Store.formatPrice(i.price * i.quantity, sym)}</span>
          </div>
        `
        )
        .join('')}
      <div style="display:flex; justify-content:space-between; margin-top:10px; padding-top:8px; border-top:1px solid var(--border-strong); font-weight:700; color:var(--primary);">
        <span>ยอดรวมทั้งหมด</span>
        <span>${Store.formatPrice(total, sym)}</span>
      </div>
    `;

    openModal('checkoutModal');
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    if (!cart.length) return;

    const customerName = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    const note = document.getElementById('custNote').value.trim();

    if (!customerName || !phone || !address) {
      showToast('กรุณากรอกข้อมูลให้ครบถ้วนค่ะ');
      return;
    }

    el.submitOrderBtn.disabled = true;
    el.submitOrderBtn.textContent = 'กำลังบันทึกคำสั่งซื้อ...';

    try {
      const order = await Store.createOrder({
        customerName,
        phone,
        lineId: '',
        address,
        note,
        items: cart
      });

      cart = [];
      Store.clearCart();
      renderCart();
      el.checkoutForm.reset();
      closeAllModals();

      const sym = settings.currencySymbol || '฿';
      el.successOrderDetails.innerHTML = `
        <div style="margin-bottom:6px;"><strong>หมายเลขคำสั่งซื้อ:</strong> <span style="color:var(--primary); font-weight:700;">${escapeHtml(order.orderNumber)}</span></div>
        <div style="margin-bottom:6px;"><strong>ผู้สั่งซื้อ:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.phone)})</div>
        <div><strong>ยอดรวมทั้งหมด:</strong> <strong style="color:var(--primary);">${Store.formatPrice(order.total, sym)}</strong></div>
      `;
      openModal('successModal');
    } catch (err) {
      console.error(err);
      showToast('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้งค่ะ');
    } finally {
      el.submitOrderBtn.disabled = false;
      el.submitOrderBtn.textContent = '✓ ยืนยันคำสั่งซื้อ';
    }
  }

  // ===================== DRAWER & MODAL KONTROLLERİ =====================
  function openCartDrawer() {
    el.overlay.classList.add('open');
    el.cartDrawer.classList.add('open');
    el.cartDrawer.setAttribute('aria-hidden', 'false');
  }

  function closeCartDrawer() {
    el.cartDrawer.classList.remove('open');
    el.cartDrawer.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.modal.open')) {
      el.overlay.classList.remove('open');
    }
  }

  function openModal(id) {
    el.overlay.classList.add('open');
    const m = document.getElementById(id);
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
  }

  function closeAllModals() {
    document.querySelectorAll('.modal.open').forEach((m) => {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    });
    el.cartDrawer.classList.remove('open');
    el.cartDrawer.setAttribute('aria-hidden', 'true');
    el.overlay.classList.remove('open');
  }

  // ===================== EVENT LISTENERS =====================
  el.searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderProducts();
  });

  el.sortSelect.addEventListener('change', (e) => {
    sortBy = e.target.value;
    renderProducts();
  });

  el.categoryPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    selectedCategory = btn.dataset.cat;
    renderCategories();
    renderProducts();
  });

  el.productGrid.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-cart]');
    if (addBtn) {
      addToCart(addBtn.dataset.addCart, 1);
      return;
    }
    const viewEl = e.target.closest('[data-view-product]');
    if (viewEl) {
      openProductModal(viewEl.dataset.viewProduct);
    }
  });

  el.cartItemsContainer.addEventListener('click', (e) => {
    const dec = e.target.closest('[data-cart-dec]');
    if (dec) return updateCartQty(dec.dataset.cartDec, -1);

    const inc = e.target.closest('[data-cart-inc]');
    if (inc) return updateCartQty(inc.dataset.cartInc, 1);

    const del = e.target.closest('[data-cart-del]');
    if (del) {
      cart = cart.filter((c) => c.productId !== del.dataset.cartDel);
      Store.saveCart(cart);
      renderCart();
    }
  });

  el.openCartBtn.addEventListener('click', openCartDrawer);
  el.closeCartBtn.addEventListener('click', closeCartDrawer);
  el.proceedCheckoutBtn.addEventListener('click', openCheckoutModal);
  el.checkoutForm.addEventListener('submit', handleCheckoutSubmit);
  el.overlay.addEventListener('click', closeAllModals);

  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) closeAllModals();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  // ===================== BAŞLATMA =====================
  renderCategories();
  Store.subscribeSettings(applySettings);
  Store.subscribeProducts((products) => {
    allProducts = products;
    renderProducts();
    syncCartWithProducts();
  });
})();
