/**
 * Laila Market - Türkçe Yönetim Paneli (Admin) Mantığı
 */

(function () {
  'use strict';

  const Store = window.LailaStore;
  const AUTH_SESSION_KEY = 'laila_admin_logged_in_v1';
  const FALLBACK_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect fill="#EFECE6" width="200" height="200"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8A847D" font-family="sans-serif" font-size="16">Görsel Yok</text></svg>'
    );

  let products = [];
  let orders = [];
  let settings = Store.DEFAULT_SETTINGS;

  let activeTab = 'dashboard';
  let productSearch = '';
  let productCatFilter = 'all';
  let stockFilter = 'all';
  let orderStatusFilter = 'all';
  let orderSearch = '';
  let uploadedBase64Image = '';
  let currentProdPin = null;
  let warehouseSearch = '';
  let highlightedWarehouseProdId = null;
  let pickingWarehouseForProdId = null;
  let html5QrInstance = null;
  let isCameraScanning = false;

  const TAB_META = {
    dashboard: { title: 'Genel Bakış', sub: 'Mağaza satışları, stok durumu ve bekleyen sipariş özeti' },
    products: { title: 'Ürün Yönetimi', sub: 'Eklediğiniz ürünler anında Tayca mağaza sayfasında yayınlanır' },
    categories: { title: 'Kategori Yönetimi', sub: 'Mağazada ve panelde görünen kategorileri ekleyin veya kaldırın' },
    warehouse: { title: 'Görsel Depo Haritası', sub: 'Deponuzun fotoğrafı üzerinde ürünlerin tam yerini işaretleyin ve bulun' },
    stock: { title: 'Stok Takibi', sub: 'Ürün stoklarını tek tıkla artırın veya azaltın' },
    orders: { title: 'Siparişler & Satış Takibi', sub: 'Müşterilerden gelen siparişleri yönetin ve durumlarını güncelleyin' },
    settings: { title: 'Mağaza Ayarları', sub: 'Mağaza bilgileri, şifre ve veri yedekleme işlemleri' }
  };

  const el = {
    loginScreen: document.getElementById('loginScreen'),
    loginForm: document.getElementById('loginForm'),
    adminPassInput: document.getElementById('adminPassInput'),
    loginError: document.getElementById('loginError'),
    adminApp: document.getElementById('adminApp'),
    sidebarStoreName: document.getElementById('sidebarStoreName'),
    pageTitle: document.getElementById('pageTitle'),
    pageSubtitle: document.getElementById('pageSubtitle'),
    dbModeBadge: document.getElementById('dbModeBadge'),
    navProdCount: document.getElementById('navProdCount'),
    navLowStockCount: document.getElementById('navLowStockCount'),
    navNewOrderCount: document.getElementById('navNewOrderCount'),
    statTotalRevenue: document.getElementById('statTotalRevenue'),
    statCompletedRevenue: document.getElementById('statCompletedRevenue'),
    statTotalOrders: document.getElementById('statTotalOrders'),
    statNewOrders: document.getElementById('statNewOrders'),
    statProductCount: document.getElementById('statProductCount'),
    statTotalStock: document.getElementById('statTotalStock'),
    statLowStock: document.getElementById('statLowStock'),
    dashboardRecentOrders: document.getElementById('dashboardRecentOrders'),
    dashboardLowStock: document.getElementById('dashboardLowStock'),
    adminProductSearch: document.getElementById('adminProductSearch'),
    adminProductCatFilter: document.getElementById('adminProductCatFilter'),
    productsTableBody: document.getElementById('productsTableBody'),
    stockTableBody: document.getElementById('stockTableBody'),
    orderStatusPills: document.getElementById('orderStatusPills'),
    adminOrderSearch: document.getElementById('adminOrderSearch'),
    ordersListContainer: document.getElementById('ordersListContainer'),
    settingsForm: document.getElementById('settingsForm'),
    settingsDbInfo: document.getElementById('settingsDbInfo'),
    adminOverlay: document.getElementById('adminOverlay'),
    productFormModal: document.getElementById('productFormModal'),
    productModalTitle: document.getElementById('productModalTitle'),
    productForm: document.getElementById('productForm'),
    prodImgPreview: document.getElementById('prodImgPreview'),
    prodImgFile: document.getElementById('prodImgFile'),
    prodImgUrl: document.getElementById('prodImgUrl'),
    saveProductBtn: document.getElementById('saveProductBtn'),
    toastContainer: document.getElementById('adminToastContainer'),
    // Kategoriler
    categoryAddForm: document.getElementById('categoryAddForm'),
    categoriesTableBody: document.getElementById('categoriesTableBody'),
    // Depo Haritası
    warehousePhotoInput: document.getElementById('warehousePhotoInput'),
    clearWarehousePhotoBtn: document.getElementById('clearWarehousePhotoBtn'),
    warehouseEmptyBox: document.getElementById('warehouseEmptyBox'),
    warehouseContentBox: document.getElementById('warehouseContentBox'),
    warehousePickBanner: document.getElementById('warehousePickBanner'),
    warehousePickText: document.getElementById('warehousePickText'),
    cancelWarehousePickBtn: document.getElementById('cancelWarehousePickBtn'),
    warehouseMapWrap: document.getElementById('warehouseMapWrap'),
    warehouseMapImg: document.getElementById('warehouseMapImg'),
    warehousePinsLayer: document.getElementById('warehousePinsLayer'),
    warehouseProductSearch: document.getElementById('warehouseProductSearch'),
    warehouseSelectedCard: document.getElementById('warehouseSelectedCard'),
    warehouseProductList: document.getElementById('warehouseProductList'),
    // Ürün Modal Depo Pin Seçici
    clearProdPinBtn: document.getElementById('clearProdPinBtn'),
    prodPinNoWarehouse: document.getElementById('prodPinNoWarehouse'),
    prodPinPickerWrap: document.getElementById('prodPinPickerWrap'),
    prodPinPickerImg: document.getElementById('prodPinPickerImg'),
    prodPinMarker: document.getElementById('prodPinMarker'),
    prodPinHint: document.getElementById('prodPinHint'),
    // Barkod Okutma Adımı
    barcodeStepView: document.getElementById('barcodeStepView'),
    barcodeLookupForm: document.getElementById('barcodeLookupForm'),
    barcodeScanInput: document.getElementById('barcodeScanInput'),
    barcodeCameraReader: document.getElementById('barcodeCameraReader'),
    toggleCameraScanBtn: document.getElementById('toggleCameraScanBtn'),
    skipBarcodeBtn: document.getElementById('skipBarcodeBtn'),
    barcodeStatusBanner: document.getElementById('barcodeStatusBanner'),
    barcodeStatusText: document.getElementById('barcodeStatusText'),
    rescanBarcodeBtn: document.getElementById('rescanBarcodeBtn')
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    el.toastContainer.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transition = 'opacity 0.25s ease';
      setTimeout(() => t.remove(), 260);
    }, 2400);
  }

  function formatDateTr(ts) {
    if (!ts) return '-';
    return new Date(ts).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function getCategories() {
    return Array.isArray(settings.categories) && settings.categories.length
      ? settings.categories
      : Store.DEFAULT_CATEGORIES;
  }

  function getCategoryTr(catId) {
    const c = getCategories().find((x) => x.id === catId);
    return c ? c.tr : 'Diğer';
  }

  // ===================== GİRİŞ KONTROLÜ =====================
  function checkAuthAndStart() {
    if (sessionStorage.getItem(AUTH_SESSION_KEY) === '1') {
      showAdminApp();
    } else {
      el.loginScreen.classList.remove('hidden');
      el.adminApp.classList.add('hidden');
    }
  }

  function showAdminApp() {
    el.loginScreen.classList.add('hidden');
    el.adminApp.classList.remove('hidden');
    updateDbModeUI();
  }

  el.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const entered = el.adminPassInput.value.trim();
    const currentSettings = await Store.getSettings();
    const expected = currentSettings.adminPassword || 'laila2026';

    if (entered === expected) {
      sessionStorage.setItem(AUTH_SESSION_KEY, '1');
      el.loginError.classList.add('hidden');
      el.adminPassInput.value = '';
      showAdminApp();
    } else {
      el.loginError.classList.remove('hidden');
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    el.loginScreen.classList.remove('hidden');
    el.adminApp.classList.add('hidden');
  });

  // ===================== SEKME YÖNETİMİ =====================
  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.admin-tab').forEach((sec) => sec.classList.add('hidden'));
    const target = document.getElementById('tab-' + tabName);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('.admin-nav-btn[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    const meta = TAB_META[tabName] || TAB_META.dashboard;
    el.pageTitle.textContent = meta.title;
    el.pageSubtitle.textContent = meta.sub;
  }

  document.querySelectorAll('.admin-nav-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-goto-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.gotoTab));
  });

  // ===================== VERİTABANI MOD GÖSTERGESİ =====================
  function updateDbModeUI() {
    if (Store.isCloudMode()) {
      el.dbModeBadge.className = 'mode-indicator badge-green';
      el.dbModeBadge.innerHTML = '<span class="mode-dot" style="background:var(--success);"></span><span>Firebase Bulut Modu (Canlı)</span>';
      el.settingsDbInfo.innerHTML =
        '✅ <strong>Firebase Bulut Veritabanı bağlı!</strong> Eklediğiniz ürünler anında Tayland\'daki müşterilere görünür, gelen siparişler gerçek zamanlı olarak ekranınıza düşer.';
    } else {
      el.dbModeBadge.className = 'mode-indicator badge-amber';
      el.dbModeBadge.innerHTML = '<span class="mode-dot" style="background:var(--warning);"></span><span>Yerel Demo Modu</span>';
      el.settingsDbInfo.innerHTML =
        'ℹ️ Şu an <strong>Yerel Demo Modu</strong>nda çalışıyorsunuz (veriler sadece bu tarayıcıda tutulur). İnternette yayınladığınızda Tayland\'dan sipariş alabilmek için <code>firebase-config.js</code> dosyasını ücretsiz Firebase bilgilerinizle doldurun. (Detaylar: <strong>KURULUM-REHBERI.md</strong>)';
    }
  }

  // ===================== GENEL BAKIŞ (DASHBOARD) =====================
  function renderDashboard() {
    const sym = settings.currencySymbol || '฿';
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const completedOrders = orders.filter((o) => o.status === 'completed');
    const newOrders = orders.filter((o) => o.status === 'new');

    const totalRev = validOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const completedRev = completedOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalStock = products.reduce((s, p) => s + (Number(p.stock) || 0), 0);
    const lowStockList = products.filter((p) => (Number(p.stock) || 0) <= 5);

    el.statTotalRevenue.textContent = Store.formatPrice(totalRev, sym);
    el.statCompletedRevenue.textContent = 'Tamamlanan: ' + Store.formatPrice(completedRev, sym);
    el.statTotalOrders.textContent = orders.length;
    el.statNewOrders.textContent = newOrders.length + ' yeni sipariş bekliyor';
    el.statProductCount.textContent = products.length;
    el.statTotalStock.textContent = 'Toplam ' + totalStock + ' adet stok';
    el.statLowStock.textContent = lowStockList.length;

    // Sidebar rozetleri
    el.navProdCount.textContent = products.length;
    el.navLowStockCount.textContent = lowStockList.length;
    el.navLowStockCount.classList.toggle('hidden', lowStockList.length === 0);
    el.navNewOrderCount.textContent = newOrders.length;
    el.navNewOrderCount.classList.toggle('hidden', newOrders.length === 0);

    // Son 5 sipariş
    const recent = orders.slice(0, 5);
    if (!recent.length) {
      el.dashboardRecentOrders.innerHTML =
        '<p style="color:var(--text-muted); font-size:0.9rem;">Henüz sipariş gelmedi. Mağazadan test siparişi vererek hemen deneyebilirsiniz.</p>';
    } else {
      el.dashboardRecentOrders.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Sipariş No</th>
                <th>Müşteri</th>
                <th>Ürünler</th>
                <th>Tutar</th>
                <th>Durum</th>
                <th>Tarih</th>
              </tr>
            </thead>
            <tbody>
              ${recent
                .map((o) => {
                  const st = Store.ORDER_STATUSES[o.status] || Store.ORDER_STATUSES.new;
                  const qtySum = (o.items || []).reduce((s, i) => s + i.quantity, 0);
                  return `
                    <tr>
                      <td><strong>${escapeHtml(o.orderNumber)}</strong></td>
                      <td>${escapeHtml(o.customerName)}<br><span style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(o.phone)}</span></td>
                      <td>${qtySum} adet ürün</td>
                      <td><strong>${Store.formatPrice(o.total, sym)}</strong></td>
                      <td><span class="badge badge-${st.color}">${escapeHtml(st.tr)}</span></td>
                      <td style="font-size:0.82rem; color:var(--text-muted);">${formatDateTr(o.createdAt)}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // Düşük stok listesi
    if (!lowStockList.length) {
      el.dashboardLowStock.innerHTML =
        '<p style="color:var(--success); font-size:0.9rem;">✅ Harika! Kritik seviyede veya tükenen ürün bulunmuyor.</p>';
    } else {
      el.dashboardLowStock.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${lowStockList
            .map((p) => {
              const stock = Number(p.stock) || 0;
              return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 14px; border-radius:12px; background:var(--bg-main); border:1px solid var(--border);">
                  <div>
                    <strong>${escapeHtml(p.nameTr || p.nameTh)}</strong>
                    ${p.nameTr ? `<div style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(p.nameTh)}</div>` : ''}
                  </div>
                  <div style="display:flex; align-items:center; gap:10px;">
                    <span class="badge ${stock === 0 ? 'badge-red' : 'badge-amber'}">${stock === 0 ? 'Tükendi (0)' : stock + ' adet kaldı'}</span>
                    <button type="button" class="btn btn-outline btn-sm" data-quick-add-stock="${p.id}">+5 Ekle</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }
  }

  // ===================== ÜRÜNLER TABLOSU =====================
  function populateCategorySelects() {
    const cats = getCategories();
    const prevFilter = el.adminProductCatFilter.value || 'all';
    el.adminProductCatFilter.innerHTML =
      `<option value="all">Tümü</option>` +
      cats.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.tr)}</option>`).join('');
    if ([...el.adminProductCatFilter.options].some((o) => o.value === prevFilter)) {
      el.adminProductCatFilter.value = prevFilter;
    }

    const prodCatSelect = document.getElementById('prodCategory');
    const prevProdCat = prodCatSelect.value;
    prodCatSelect.innerHTML = cats
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.tr)} (${escapeHtml(c.th)})</option>`)
      .join('');
    if ([...prodCatSelect.options].some((o) => o.value === prevProdCat)) {
      prodCatSelect.value = prevProdCat;
    }
  }

  // ===================== KATEGORİ YÖNETİMİ =====================
  function renderCategoriesTable() {
    const cats = getCategories();
    el.categoriesTableBody.innerHTML = cats
      .map((c) => {
        const count = products.filter((p) => p.category === c.id).length;
        return `
          <tr>
            <td><strong>${escapeHtml(c.tr)}</strong></td>
            <td>${escapeHtml(c.th)}</td>
            <td><span class="badge badge-neutral">${count} ürün</span></td>
            <td style="text-align:right; white-space:nowrap;">
              <button type="button" class="btn btn-danger btn-sm" data-del-cat="${escapeHtml(c.id)}" ${cats.length <= 1 ? 'disabled' : ''}>Sil</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  el.categoryAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tr = document.getElementById('newCatTr').value.trim();
    const th = document.getElementById('newCatTh').value.trim();
    if (!tr || !th) return;

    const cats = [...getCategories()];
    cats.push({
      id: Store.generateId('cat'),
      tr,
      th
    });

    await Store.saveSettings({ ...settings, categories: cats });
    el.categoryAddForm.reset();
    showToast('Yeni kategori eklendi ✓');
  });

  // ===================== GÖRSEL DEPO HARİTASI =====================
  function focusProductOnWarehouse(productId) {
    highlightedWarehouseProdId = productId;
    pickingWarehouseForProdId = null;
    switchTab('warehouse');
    renderWarehouse();
  }

  function renderWarehouse() {
    const hasImg = Boolean(settings.warehouseImage);
    el.warehouseEmptyBox.classList.toggle('hidden', hasImg);
    el.warehouseContentBox.classList.toggle('hidden', !hasImg);
    el.clearWarehousePhotoBtn.classList.toggle('hidden', !hasImg);

    if (!hasImg) return;

    if (el.warehouseMapImg.src !== settings.warehouseImage) {
      el.warehouseMapImg.src = settings.warehouseImage;
    }

    // Konum atama modu banner
    if (pickingWarehouseForProdId) {
      const targetProd = products.find((p) => p.id === pickingWarehouseForProdId);
      el.warehousePickBanner.classList.remove('hidden');
      el.warehouseMapWrap.classList.add('clickable');
      el.warehousePickText.textContent = `📍 "${targetProd ? targetProd.nameTr || targetProd.nameTh : 'Ürün'}" için haritada yeni yerine tıklayın...`;
    } else {
      el.warehousePickBanner.classList.add('hidden');
      el.warehouseMapWrap.classList.remove('clickable');
    }

    // Harita pinleri
    const pinnedProducts = products.filter((p) => p.warehousePin && typeof p.warehousePin.x === 'number');
    el.warehousePinsLayer.innerHTML = pinnedProducts
      .map((p, idx) => {
        const isHigh = p.id === highlightedWarehouseProdId;
        const label = p.nameTr || p.nameTh;
        return `
          <div
            class="warehouse-pin ${isHigh ? 'highlighted' : ''}"
            style="left:${p.warehousePin.x}%; top:${p.warehousePin.y}%;"
            data-wh-pin="${p.id}"
            title="${escapeHtml(label)}"
          >
            <div class="warehouse-pin-dot"><span>${idx + 1}</span></div>
            <div class="warehouse-pin-label">${escapeHtml(label)}</div>
          </div>
        `;
      })
      .join('');

    // Seçili ürün özet kartı
    const selectedProd = highlightedWarehouseProdId
      ? products.find((p) => p.id === highlightedWarehouseProdId)
      : null;

    if (selectedProd) {
      const sym = settings.currencySymbol || '฿';
      const hasPin = Boolean(selectedProd.warehousePin);
      el.warehouseSelectedCard.classList.remove('hidden');
      el.warehouseSelectedCard.innerHTML = `
        <div style="display:flex; gap:12px; align-items:center;">
          <img class="prod-thumb" src="${escapeHtml(selectedProd.image || FALLBACK_IMG)}" alt="" onerror="this.src='${FALLBACK_IMG}'" />
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; font-size:0.95rem;">${escapeHtml(selectedProd.nameTr || selectedProd.nameTh)}</div>
            <div style="font-size:0.8rem; color:var(--text-secondary);">${escapeHtml(selectedProd.nameTh)}</div>
            <div style="font-size:0.82rem; margin-top:4px;">
              <strong>${Store.formatPrice(selectedProd.price, sym)}</strong> · Stok: <strong>${selectedProd.stock || 0} adet</strong>
            </div>
          </div>
        </div>
        <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-accent btn-sm" data-wh-start-pick="${selectedProd.id}">
            📍 ${hasPin ? 'Konumu Değiştir' : 'Haritada Yer İşaretle'}
          </button>
          ${hasPin ? `<button type="button" class="btn btn-outline btn-sm" data-wh-clear-pin="${selectedProd.id}">Konumu Sil</button>` : ''}
        </div>
      `;
    } else {
      el.warehouseSelectedCard.classList.add('hidden');
    }

    // Sağdaki ürün listesi
    let list = [...products];
    if (warehouseSearch.trim()) {
      const q = warehouseSearch.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.nameTr || '').toLowerCase().includes(q) ||
          (p.nameTh || '').toLowerCase().includes(q)
      );
    }

    if (!list.length) {
      el.warehouseProductList.innerHTML =
        '<p style="color:var(--text-muted); font-size:0.88rem; text-align:center; padding:18px;">Ürün bulunamadı.</p>';
      return;
    }

    el.warehouseProductList.innerHTML = list
      .map((p) => {
        const isHigh = p.id === highlightedWarehouseProdId;
        const hasPin = Boolean(p.warehousePin);
        return `
          <div class="warehouse-prod-item ${isHigh ? 'active' : ''}" data-wh-select="${p.id}">
            <div style="min-width:0;">
              <div style="font-weight:600; font-size:0.88rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${escapeHtml(p.nameTr || p.nameTh)}
              </div>
              <div style="font-size:0.76rem; color:var(--text-muted);">Stok: ${p.stock || 0} adet</div>
            </div>
            <span class="badge ${hasPin ? 'badge-green' : 'badge-neutral'}">
              ${hasPin ? '📍 İşaretli' : 'Konum Yok'}
            </span>
          </div>
        `;
      })
      .join('');
  }

  el.warehousePhotoInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressed = await Store.compressImageFile(file, 1200, 0.8);
      await Store.saveSettings({ ...settings, warehouseImage: compressed });
      showToast('Depo fotoğrafı yüklendi ✓');
    } catch (err) {
      showToast('Depo fotoğrafı işlenemedi: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  el.clearWarehousePhotoBtn.addEventListener('click', async () => {
    if (!confirm('Depo fotoğrafını kaldırmak istediğinize emin misiniz?')) return;
    await Store.saveSettings({ ...settings, warehouseImage: '' });
    pickingWarehouseForProdId = null;
    highlightedWarehouseProdId = null;
    showToast('Depo fotoğrafı kaldırıldı.');
  });

  el.cancelWarehousePickBtn.addEventListener('click', () => {
    pickingWarehouseForProdId = null;
    renderWarehouse();
  });

  el.warehouseProductSearch.addEventListener('input', (e) => {
    warehouseSearch = e.target.value;
    renderWarehouse();
  });

  el.warehouseMapWrap.addEventListener('click', async (e) => {
    if (!pickingWarehouseForProdId) return;
    const rect = el.warehouseMapImg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const prod = products.find((p) => p.id === pickingWarehouseForProdId);
    if (prod) {
      await Store.saveProduct({ ...prod, warehousePin: { x, y } });
      highlightedWarehouseProdId = prod.id;
      pickingWarehouseForProdId = null;
      showToast('Ürün depo konumu kaydedildi 📍');
    }
  });

  function renderProductsTable() {
    const sym = settings.currencySymbol || '฿';
    let list = [...products];

    if (productCatFilter !== 'all') {
      list = list.filter((p) => p.category === productCatFilter);
    }

    if (productSearch.trim()) {
      const q = productSearch.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.nameTh || '').toLowerCase().includes(q) ||
          (p.nameTr || '').toLowerCase().includes(q) ||
          (p.barcode || '').toLowerCase().includes(q)
      );
    }

    if (!list.length) {
      el.productsTableBody.innerHTML = `
        <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">Ürün bulunamadı.</td></tr>
      `;
      return;
    }

    el.productsTableBody.innerHTML = list
      .map((p) => {
        const stock = Number(p.stock) || 0;
        const stockBadge =
          stock === 0
            ? '<span class="badge badge-red">Tükendi (0)</span>'
            : stock <= 5
            ? `<span class="badge badge-amber">Kritik (${stock})</span>`
            : `<span class="badge badge-green">${stock} adet</span>`;

        return `
          <tr>
            <td><img class="prod-thumb" src="${escapeHtml(p.image || FALLBACK_IMG)}" alt="" onerror="this.src='${FALLBACK_IMG}'" /></td>
            <td>
              <div style="font-weight:600;">${escapeHtml(p.nameTh)}</div>
              ${p.nameTr ? `<div style="font-size:0.8rem; color:var(--text-secondary);">🇹🇷 ${escapeHtml(p.nameTr)}</div>` : ''}
              ${p.barcode ? `<div><span class="barcode-chip">🏷️ ${escapeHtml(p.barcode)}</span></div>` : ''}
              ${p.warehousePin ? `<div style="margin-top:4px;"><button type="button" class="pin-link-btn" data-goto-warehouse="${p.id}">📍 Depoda Gör</button></div>` : ''}
            </td>
            <td><span class="badge badge-neutral">${escapeHtml(getCategoryTr(p.category))}</span></td>
            <td><strong>${Store.formatPrice(p.price, sym)}</strong></td>
            <td>${stockBadge}</td>
            <td>
              ${p.active !== false ? '<span class="badge badge-green">Yayında</span>' : '<span class="badge badge-neutral">Gizli</span>'}
            </td>
            <td style="text-align:right; white-space:nowrap;">
              <button type="button" class="btn btn-outline btn-sm" data-edit-prod="${p.id}">Düzenle</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-prod="${p.id}">Sil</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // ===================== STOK TAKİBİ TABLOSU =====================
  function renderStockTable() {
    let list = [...products];
    if (stockFilter === 'low') {
      list = list.filter((p) => (Number(p.stock) || 0) > 0 && (Number(p.stock) || 0) <= 5);
    } else if (stockFilter === 'out') {
      list = list.filter((p) => (Number(p.stock) || 0) === 0);
    }

    if (!list.length) {
      el.stockTableBody.innerHTML = `
        <tr><td colspan="4" style="text-align:center; padding:32px; color:var(--text-muted);">Bu filtrede ürün bulunmuyor.</td></tr>
      `;
      return;
    }

    el.stockTableBody.innerHTML = list
      .map((p) => {
        const stock = Number(p.stock) || 0;
        const badgeClass = stock === 0 ? 'badge-red' : stock <= 5 ? 'badge-amber' : 'badge-green';
        return `
          <tr>
            <td>
              <div style="display:flex; align-items:center; gap:12px;">
                <img class="prod-thumb" src="${escapeHtml(p.image || FALLBACK_IMG)}" alt="" onerror="this.src='${FALLBACK_IMG}'" />
                <div>
                  <div style="font-weight:600;">${escapeHtml(p.nameTr || p.nameTh)}</div>
                  <div style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(p.nameTh)}</div>
                </div>
              </div>
            </td>
            <td><span class="badge ${badgeClass}" style="font-size:0.9rem; padding:6px 12px;">${stock} adet</span></td>
            <td>
              <div class="stock-quick-controls">
                <button type="button" class="stock-quick-btn" data-stock-delta="${p.id}:-1">-1</button>
                <button type="button" class="stock-quick-btn" data-stock-delta="${p.id}:1">+1</button>
                <button type="button" class="stock-quick-btn" data-stock-delta="${p.id}:5">+5</button>
                <button type="button" class="stock-quick-btn" data-stock-delta="${p.id}:10">+10</button>
              </div>
            </td>
            <td>
              <div style="display:inline-flex; gap:6px; align-items:center;">
                <input type="number" min="0" value="${stock}" id="stockInput_${p.id}" class="form-control" style="width:82px; padding:6px 10px;" />
                <button type="button" class="btn btn-primary btn-sm" data-stock-set="${p.id}">Kaydet</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // ===================== SİPARİŞLER & SATIŞ TAKİBİ =====================
  function renderOrderStatusPills() {
    const counts = { all: orders.length };
    Object.keys(Store.ORDER_STATUSES).forEach((k) => {
      counts[k] = orders.filter((o) => o.status === k).length;
    });

    const items = [
      { key: 'all', label: `Tümü (${counts.all})` },
      ...Object.entries(Store.ORDER_STATUSES).map(([k, v]) => ({
        key: k,
        label: `${v.tr} (${counts[k] || 0})`
      }))
    ];

    el.orderStatusPills.innerHTML = items
      .map(
        (it) =>
          `<button type="button" class="cat-pill ${orderStatusFilter === it.key ? 'active' : ''}" data-order-status-filter="${it.key}">${escapeHtml(it.label)}</button>`
      )
      .join('');
  }

  function renderOrdersList() {
    renderOrderStatusPills();
    const sym = settings.currencySymbol || '฿';
    let list = [...orders];

    if (orderStatusFilter !== 'all') {
      list = list.filter((o) => o.status === orderStatusFilter);
    }

    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      list = list.filter(
        (o) =>
          (o.orderNumber || '').toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.phone || '').toLowerCase().includes(q) ||
          (o.lineId || '').toLowerCase().includes(q)
      );
    }

    if (!list.length) {
      el.ordersListContainer.innerHTML = `
        <div class="panel-card" style="text-align:center; padding:48px 20px; color:var(--text-muted);">
          <div style="font-size:2.4rem; margin-bottom:10px;">🧾</div>
          <p>Bu kritere uygun sipariş bulunmuyor.</p>
        </div>
      `;
      return;
    }

    el.ordersListContainer.innerHTML = list
      .map((o) => {
        const st = Store.ORDER_STATUSES[o.status] || Store.ORDER_STATUSES.new;
        return `
          <article class="order-card">
            <div class="order-card-top">
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <strong style="font-size:1.05rem; color:var(--primary);">${escapeHtml(o.orderNumber)}</strong>
                <span class="badge badge-${st.color}">${escapeHtml(st.tr)}</span>
                <span style="font-size:0.82rem; color:var(--text-muted);">${formatDateTr(o.createdAt)}</span>
              </div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <strong style="font-size:1.2rem; color:var(--primary);">${Store.formatPrice(o.total, sym)}</strong>
                <select class="form-control" style="width:auto; padding:6px 12px; font-size:0.85rem;" data-order-status-select="${o.id}">
                  ${Object.entries(Store.ORDER_STATUSES)
                    .map(
                      ([k, v]) =>
                        `<option value="${k}" ${o.status === k ? 'selected' : ''}>${escapeHtml(v.tr)}</option>`
                    )
                    .join('')}
                </select>
                <button type="button" class="btn btn-danger btn-sm" data-del-order="${o.id}" title="Siparişi Sil">🗑️</button>
              </div>
            </div>

            <div class="order-grid">
              <div>
                <div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:6px;">Müşteri Bilgileri</div>
                <div style="font-size:0.92rem; line-height:1.6;">
                  <div><strong>Ad Soyad:</strong> ${escapeHtml(o.customerName)}</div>
                  <div><strong>Telefon:</strong> ${escapeHtml(o.phone)}</div>
                  ${o.lineId ? `<div><strong>LINE ID:</strong> ${escapeHtml(o.lineId)}</div>` : ''}
                  <div><strong>Adres:</strong> ${escapeHtml(o.address)}</div>
                  ${o.note ? `<div style="margin-top:4px; color:var(--accent);"><strong>Not:</strong> ${escapeHtml(o.note)}</div>` : ''}
                </div>
              </div>

              <div>
                <div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:8px;">
                  Sipariş Edilen Ürünler (Adet / Ekleme / Çıkarma)
                </div>
                <div style="display:flex; flex-direction:column; gap:8px;">
                  ${(o.items || [])
                    .map((it) => {
                      const matchedProd = products.find((p) => p.id === it.productId);
                      const hasPin = Boolean(matchedProd && matchedProd.warehousePin);
                      const thumbSrc = it.image || (matchedProd && matchedProd.image) || FALLBACK_IMG;
                      return `
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:0.9rem; padding:8px 10px; border-radius:12px; background:var(--bg-main); border:1px solid var(--border);">
                        <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                          <img class="prod-thumb" src="${escapeHtml(thumbSrc)}" alt="" onerror="this.src='${FALLBACK_IMG}'" style="width:46px; height:46px; flex-shrink:0;" />
                          <div style="min-width:0;">
                            <div style="font-weight:600; line-height:1.3;">${escapeHtml(it.nameTr || it.nameTh)}</div>
                            ${it.nameTr ? `<div style="font-size:0.76rem; color:var(--text-muted);">${escapeHtml(it.nameTh)}</div>` : ''}
                            <div style="display:flex; align-items:center; gap:8px; margin-top:4px; flex-wrap:wrap;">
                              <span style="font-size:0.78rem; color:var(--text-secondary);">Birim: ${Store.formatPrice(it.price, sym)}</span>
                              ${hasPin ? `<button type="button" class="pin-link-btn" data-goto-warehouse="${it.productId}">📍 Depoda Gör</button>` : ''}
                            </div>
                          </div>
                        </div>

                        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                          <div class="qty-control" style="padding:2px 8px; gap:8px; background:var(--bg-surface);">
                            <button type="button" data-ord-item-dec="${o.id}:${it.productId}" title="Adet Azalt">−</button>
                            <strong style="min-width:18px; text-align:center;">${it.quantity}</strong>
                            <button type="button" data-ord-item-inc="${o.id}:${it.productId}" title="Adet Artır">+</button>
                          </div>
                          <div style="min-width:62px; text-align:right; font-size:0.86rem; color:var(--primary); font-weight:700;">
                            ${Store.formatPrice(it.price * it.quantity, sym)}
                          </div>
                          <button type="button" class="btn btn-danger btn-sm" style="padding:4px 8px; font-size:0.76rem;" data-ord-item-del="${o.id}:${it.productId}" title="Ürünü Siparişten Çıkar">✕</button>
                        </div>
                      </div>
                    `;
                    })
                    .join('')}
                </div>

                <!-- Siparişe yeni ürün ekleme satırı -->
                <div style="display:flex; gap:8px; margin-top:10px; align-items:center;">
                  <select id="ordAddSelect_${o.id}" class="form-control" style="padding:7px 10px; font-size:0.84rem; flex:1;">
                    <option value="">+ Siparişe başka ürün ekle...</option>
                    ${products
                      .map(
                        (p) =>
                          `<option value="${escapeHtml(p.id)}">${escapeHtml(p.nameTr || p.nameTh)} — ${Store.formatPrice(p.price, sym)} (Stok: ${p.stock || 0})</option>`
                      )
                      .join('')}
                  </select>
                  <button type="button" class="btn btn-outline btn-sm" data-ord-item-add="${o.id}">Ekle</button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // ===================== ÜRÜN MODAL (EKLE / DÜZENLE) =====================
  function updateProductPinPickerUI() {
    const hasWh = Boolean(settings.warehouseImage);
    el.prodPinNoWarehouse.classList.toggle('hidden', hasWh);
    el.prodPinPickerWrap.classList.toggle('hidden', !hasWh);
    el.prodPinHint.classList.toggle('hidden', !hasWh);

    if (!hasWh) {
      el.clearProdPinBtn.classList.add('hidden');
      return;
    }

    el.prodPinPickerImg.src = settings.warehouseImage;
    if (currentProdPin && typeof currentProdPin.x === 'number') {
      el.prodPinMarker.style.left = currentProdPin.x + '%';
      el.prodPinMarker.style.top = currentProdPin.y + '%';
      el.prodPinMarker.classList.remove('hidden');
      el.clearProdPinBtn.classList.remove('hidden');
    } else {
      el.prodPinMarker.classList.add('hidden');
      el.clearProdPinBtn.classList.add('hidden');
    }
  }

  el.prodPinPickerWrap.addEventListener('click', (e) => {
    const rect = el.prodPinPickerImg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    currentProdPin = {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100))
    };
    updateProductPinPickerUI();
  });

  el.clearProdPinBtn.addEventListener('click', () => {
    currentProdPin = null;
    updateProductPinPickerUI();
  });

  // ===================== BARKOD OKUTMA & ÜRÜN MODAL =====================
  async function stopCameraScanner() {
    if (html5QrInstance && isCameraScanning) {
      try {
        await html5QrInstance.stop();
        html5QrInstance.clear();
      } catch (_) {}
    }
    isCameraScanning = false;
    el.barcodeCameraReader.classList.add('hidden');
    el.toggleCameraScanBtn.textContent = '📷 Kamera ile Okut';
  }

  async function startCameraScanner() {
    if (typeof window.Html5Qrcode === 'undefined') {
      showToast('Kamera kütüphanesi yüklenemedi; USB barkod okuyucu veya elle giriş kullanabilirsiniz.');
      return;
    }
    el.barcodeCameraReader.classList.remove('hidden');
    el.toggleCameraScanBtn.textContent = '⏹️ Kamerayı Kapat';
    try {
      html5QrInstance = new window.Html5Qrcode('barcodeCameraReader');
      isCameraScanning = true;
      await html5QrInstance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 140 } },
        async (decodedText) => {
          await stopCameraScanner();
          handleBarcodeLookup(decodedText);
        },
        () => {}
      );
    } catch (err) {
      isCameraScanning = false;
      el.barcodeCameraReader.classList.add('hidden');
      el.toggleCameraScanBtn.textContent = '📷 Kamera ile Okut';
      showToast('Kamera başlatılamadı (izin verilmemiş veya cihazda kamera yok).');
    }
  }

  el.toggleCameraScanBtn.addEventListener('click', () => {
    if (isCameraScanning) {
      stopCameraScanner();
    } else {
      startCameraScanner();
    }
  });

  function openBarcodeStepModal() {
    stopCameraScanner();
    el.productModalTitle.textContent = 'Barkod Okut / Ürün Ekle';
    el.barcodeStepView.classList.remove('hidden');
    el.productForm.classList.add('hidden');
    el.barcodeStatusBanner.classList.add('hidden');
    el.barcodeScanInput.value = '';

    el.adminOverlay.classList.add('open');
    el.productFormModal.classList.add('open');
    el.productFormModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => el.barcodeScanInput.focus(), 60);
  }

  function handleBarcodeLookup(rawCode) {
    const code = String(rawCode || '').trim();
    if (!code) {
      showToast('Lütfen bir barkod okutun veya yazın.');
      el.barcodeScanInput.focus();
      return;
    }

    const found = products.find(
      (p) => (p.barcode || '').trim().toLowerCase() === code.toLowerCase()
    );

    if (found) {
      openProductModal(found, {
        bannerType: 'found',
        bannerText: `✅ "${code}" barkodu sistemde bulundu! Mevcut ürün güncelleme için açıldı.`
      });
    } else {
      openProductModal(null, {
        prefillBarcode: code,
        bannerType: 'new-item',
        bannerText: `🆕 "${code}" barkodu sistemde kayıtlı değil. Yeni ürün olarak ekleyebilirsiniz.`
      });
    }
  }

  el.barcodeLookupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    stopCameraScanner();
    handleBarcodeLookup(el.barcodeScanInput.value);
  });

  el.skipBarcodeBtn.addEventListener('click', () => {
    stopCameraScanner();
    openProductModal(null, {});
  });

  el.rescanBarcodeBtn.addEventListener('click', () => {
    openBarcodeStepModal();
  });

  function openProductModal(product, options = {}) {
    stopCameraScanner();
    uploadedBase64Image = '';
    currentProdPin = null;
    el.productForm.reset();
    populateCategorySelects();

    el.barcodeStepView.classList.add('hidden');
    el.productForm.classList.remove('hidden');

    if (options.bannerType && options.bannerText) {
      el.barcodeStatusBanner.className = 'barcode-status-banner ' + options.bannerType;
      el.barcodeStatusText.textContent = options.bannerText;
      el.barcodeStatusBanner.classList.remove('hidden');
    } else {
      el.barcodeStatusBanner.classList.add('hidden');
    }

    if (product) {
      el.productModalTitle.textContent = 'Ürünü Güncelle';
      document.getElementById('prodId').value = product.id;
      document.getElementById('prodBarcode').value = product.barcode || '';
      document.getElementById('prodNameTh').value = product.nameTh || '';
      document.getElementById('prodNameTr').value = product.nameTr || '';
      document.getElementById('prodCategory').value = product.category || (getCategories()[0] && getCategories()[0].id) || 'other';
      document.getElementById('prodPrice').value = product.price || 0;
      document.getElementById('prodStock').value = product.stock || 0;
      document.getElementById('prodDescTh').value = product.descriptionTh || '';
      document.getElementById('prodActive').checked = product.active !== false;
      document.getElementById('prodFeatured').checked = Boolean(product.featured);
      el.prodImgUrl.value = product.image && !product.image.startsWith('data:') ? product.image : '';
      uploadedBase64Image = product.image && product.image.startsWith('data:') ? product.image : '';
      el.prodImgPreview.src = product.image || FALLBACK_IMG;
      currentProdPin = product.warehousePin ? { ...product.warehousePin } : null;
    } else {
      el.productModalTitle.textContent = 'Yeni Ürün Ekle';
      document.getElementById('prodId').value = '';
      document.getElementById('prodBarcode').value = options.prefillBarcode || '';
      document.getElementById('prodActive').checked = true;
      document.getElementById('prodFeatured').checked = false;
      el.prodImgPreview.src = FALLBACK_IMG;
    }

    updateProductPinPickerUI();
    el.adminOverlay.classList.add('open');
    el.productFormModal.classList.add('open');
    el.productFormModal.setAttribute('aria-hidden', 'false');
  }

  function closeProductModal() {
    stopCameraScanner();
    el.productFormModal.classList.remove('open');
    el.productFormModal.setAttribute('aria-hidden', 'true');
    el.adminOverlay.classList.remove('open');
  }

  el.prodImgFile.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressed = await Store.compressImageFile(file);
      uploadedBase64Image = compressed;
      el.prodImgUrl.value = '';
      el.prodImgPreview.src = compressed;
      showToast('Fotoğraf yüklendi ve optimize edildi ✓');
    } catch (err) {
      showToast('Fotoğraf işlenemedi: ' + err.message);
    }
  });

  el.prodImgUrl.addEventListener('input', (e) => {
    const url = e.target.value.trim();
    if (url) {
      uploadedBase64Image = '';
      el.prodImgPreview.src = url;
    } else {
      el.prodImgPreview.src = FALLBACK_IMG;
    }
  });

  el.productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('prodId').value.trim();
    const existing = id ? products.find((p) => p.id === id) : null;

    const image = uploadedBase64Image || el.prodImgUrl.value.trim();

    const payload = {
      id: id || undefined,
      barcode: document.getElementById('prodBarcode').value.trim(),
      nameTh: document.getElementById('prodNameTh').value.trim(),
      nameTr: document.getElementById('prodNameTr').value.trim(),
      category: document.getElementById('prodCategory').value,
      price: Number(document.getElementById('prodPrice').value) || 0,
      stock: parseInt(document.getElementById('prodStock').value, 10) || 0,
      descriptionTh: document.getElementById('prodDescTh').value.trim(),
      active: document.getElementById('prodActive').checked,
      featured: document.getElementById('prodFeatured').checked,
      image,
      warehousePin: currentProdPin,
      createdAt: existing ? existing.createdAt : Date.now()
    };

    el.saveProductBtn.disabled = true;
    try {
      await Store.saveProduct(payload);
      closeProductModal();
      showToast(id ? 'Ürün güncellendi ✓' : 'Yeni ürün mağazaya eklendi ✓');
    } catch (err) {
      console.error(err);
      showToast('Kayıt sırasında hata oluştu.');
    } finally {
      el.saveProductBtn.disabled = false;
    }
  });

  // ===================== AYARLAR FORMU =====================
  function fillSettingsForm(s) {
    settings = s || Store.DEFAULT_SETTINGS;
    el.sidebarStoreName.textContent = settings.storeName || 'Laila Market';
    document.getElementById('setStoreName').value = settings.storeName || '';
    document.getElementById('setAdminPassword').value = settings.adminPassword || 'laila2026';
    document.getElementById('setTaglineTh').value = settings.taglineTh || '';
    document.getElementById('setAnnouncementTh').value = settings.announcementTh || '';
    document.getElementById('setContactLine').value = settings.contactLine || '';
    document.getElementById('setContactPhone').value = settings.contactPhone || '';
  }

  el.settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await Store.saveSettings({
      ...settings,
      storeName: document.getElementById('setStoreName').value.trim() || 'Laila Market',
      adminPassword: document.getElementById('setAdminPassword').value.trim() || 'laila2026',
      taglineTh: document.getElementById('setTaglineTh').value.trim(),
      announcementTh: document.getElementById('setAnnouncementTh').value.trim(),
      contactLine: document.getElementById('setContactLine').value.trim(),
      contactPhone: document.getElementById('setContactPhone').value.trim(),
      currencySymbol: '฿'
    });
    showToast('Mağaza ayarları kaydedildi ✓');
  });

  // Yedekleme Export / Import
  document.getElementById('exportDataBtn').addEventListener('click', async () => {
    const data = await Store.exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laila-market-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Yedek dosyası indirildi ✓');
  });

  document.getElementById('importDataInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!confirm('Mevcut ürün ve sipariş verileri bu yedek dosyasıyla güncellensin mi?')) return;
      await Store.importAllData(parsed);
      showToast('Yedek başarıyla geri yüklendi ✓');
    } catch (err) {
      showToast('Yedek yüklenemedi: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  // ===================== GLOBAL EVENT DELEGATION =====================
  document.getElementById('quickAddProductBtn').addEventListener('click', () => openBarcodeStepModal());
  document.getElementById('addProductBtn2').addEventListener('click', () => openBarcodeStepModal());
  document.getElementById('closeProductModalBtn').addEventListener('click', closeProductModal);
  document.getElementById('cancelProductModalBtn').addEventListener('click', closeProductModal);
  el.adminOverlay.addEventListener('click', closeProductModal);

  el.adminProductSearch.addEventListener('input', (e) => {
    productSearch = e.target.value;
    renderProductsTable();
  });

  el.adminProductCatFilter.addEventListener('change', (e) => {
    productCatFilter = e.target.value;
    renderProductsTable();
  });

  el.adminOrderSearch.addEventListener('input', (e) => {
    orderSearch = e.target.value;
    renderOrdersList();
  });

  document.addEventListener('click', async (e) => {
    // Ürün düzenle
    const editBtn = e.target.closest('[data-edit-prod]');
    if (editBtn) {
      const prod = products.find((p) => p.id === editBtn.dataset.editProd);
      if (prod) openProductModal(prod);
      return;
    }

    // Ürün sil
    const delBtn = e.target.closest('[data-del-prod]');
    if (delBtn) {
      if (!confirm('Bu ürünü kalıcı olarak silmek istediğinize emin misiniz?')) return;
      await Store.deleteProduct(delBtn.dataset.delProd);
      showToast('Ürün silindi.');
      return;
    }

    // Dashboard hızlı +5 stok
    const qAdd = e.target.closest('[data-quick-add-stock]');
    if (qAdd) {
      const p = products.find((x) => x.id === qAdd.dataset.quickAddStock);
      if (p) {
        await Store.updateStock(p.id, (Number(p.stock) || 0) + 5);
        showToast('Stok +5 artırıldı ✓');
      }
      return;
    }

    // Stok sekmesi filtreleri
    const sf = e.target.closest('[data-stock-filter]');
    if (sf) {
      stockFilter = sf.dataset.stockFilter;
      document.querySelectorAll('[data-stock-filter]').forEach((b) =>
        b.classList.toggle('active', b.dataset.stockFilter === stockFilter)
      );
      renderStockTable();
      return;
    }

    // Stok hızlı delta (-1, +1, +5, +10)
    const sd = e.target.closest('[data-stock-delta]');
    if (sd) {
      const [id, deltaStr] = sd.dataset.stockDelta.split(':');
      const p = products.find((x) => x.id === id);
      if (p) {
        const next = Math.max(0, (Number(p.stock) || 0) + parseInt(deltaStr, 10));
        await Store.updateStock(id, next);
        showToast(`Stok ${next} olarak güncellendi ✓`);
      }
      return;
    }

    // Stok doğrudan kaydet
    const ss = e.target.closest('[data-stock-set]');
    if (ss) {
      const id = ss.dataset.stockSet;
      const inp = document.getElementById('stockInput_' + id);
      if (inp) {
        const next = Math.max(0, parseInt(inp.value, 10) || 0);
        await Store.updateStock(id, next);
        showToast(`Stok ${next} olarak kaydedildi ✓`);
      }
      return;
    }

    // Sipariş durum filtresi
    const osf = e.target.closest('[data-order-status-filter]');
    if (osf) {
      orderStatusFilter = osf.dataset.orderStatusFilter;
      renderOrdersList();
      return;
    }

    // Sipariş sil
    const delOrd = e.target.closest('[data-del-order]');
    if (delOrd) {
      if (!confirm('Bu siparişi listeden silmek istediğinize emin misiniz?')) return;
      await Store.deleteOrder(delOrd.dataset.delOrder);
      showToast('Sipariş silindi.');
      return;
    }

    // Sipariş içi ürün adet azalt (-)
    const ordDec = e.target.closest('[data-ord-item-dec]');
    if (ordDec) {
      const [orderId, productId] = ordDec.dataset.ordItemDec.split(':');
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      const items = (order.items || []).map((i) => ({ ...i }));
      const item = items.find((i) => i.productId === productId);
      if (!item) return;
      if (item.quantity <= 1) {
        if (!confirm('Bu ürünü siparişten tamamen çıkarmak istiyor musunuz?')) return;
        const filtered = items.filter((i) => i.productId !== productId);
        await Store.updateOrderItems(orderId, filtered);
        showToast('Ürün siparişten çıkarıldı, fiyat ve stok güncellendi ✓');
      } else {
        item.quantity -= 1;
        await Store.updateOrderItems(orderId, items);
        showToast('Adet azaltıldı, fiyat ve stok güncellendi ✓');
      }
      return;
    }

    // Sipariş içi ürün adet artır (+)
    const ordInc = e.target.closest('[data-ord-item-inc]');
    if (ordInc) {
      const [orderId, productId] = ordInc.dataset.ordItemInc.split(':');
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      const items = (order.items || []).map((i) => ({ ...i }));
      const item = items.find((i) => i.productId === productId);
      if (!item) return;
      item.quantity += 1;
      await Store.updateOrderItems(orderId, items);
      showToast('Adet artırıldı, fiyat ve stok güncellendi ✓');
      return;
    }

    // Sipariş içi ürün çıkar (✕)
    const ordDelItem = e.target.closest('[data-ord-item-del]');
    if (ordDelItem) {
      const [orderId, productId] = ordDelItem.dataset.ordItemDel.split(':');
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;
      if (!confirm('Bu ürünü siparişten çıkarmak istediğinize emin misiniz?')) return;
      const filtered = (order.items || []).filter((i) => i.productId !== productId);
      await Store.updateOrderItems(orderId, filtered);
      showToast('Ürün siparişten çıkarıldı, fiyat ve stok güncellendi ✓');
      return;
    }

    // Siparişe yeni ürün ekle
    const ordAddItem = e.target.closest('[data-ord-item-add]');
    if (ordAddItem) {
      const orderId = ordAddItem.dataset.ordItemAdd;
      const sel = document.getElementById('ordAddSelect_' + orderId);
      const productId = sel ? sel.value : '';
      if (!productId) {
        showToast('Lütfen eklemek için bir ürün seçin.');
        return;
      }
      const order = orders.find((o) => o.id === orderId);
      const prod = products.find((p) => p.id === productId);
      if (!order || !prod) return;

      const items = (order.items || []).map((i) => ({ ...i }));
      const existing = items.find((i) => i.productId === prod.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        items.push({
          productId: prod.id,
          nameTh: prod.nameTh,
          nameTr: prod.nameTr || '',
          price: Number(prod.price) || 0,
          quantity: 1,
          image: prod.image || ''
        });
      }
      await Store.updateOrderItems(orderId, items);
      showToast('Ürün siparişe eklendi, fiyat ve stok güncellendi ✓');
      return;
    }

    // Kategori sil
    const delCat = e.target.closest('[data-del-cat]');
    if (delCat) {
      const catId = delCat.dataset.delCat;
      const cats = getCategories();
      if (cats.length <= 1) {
        showToast('En az 1 kategori kalmalıdır.');
        return;
      }
      if (!confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) return;
      const nextCats = cats.filter((c) => c.id !== catId);
      await Store.saveSettings({ ...settings, categories: nextCats });
      showToast('Kategori silindi.');
      return;
    }

    // Depoda Gör kısayolu
    const gotoWh = e.target.closest('[data-goto-warehouse]');
    if (gotoWh) {
      focusProductOnWarehouse(gotoWh.dataset.gotoWarehouse);
      return;
    }

    // Depo haritası: pin veya listeden ürün seçme
    const whPin = e.target.closest('[data-wh-pin]');
    if (whPin && !pickingWarehouseForProdId) {
      highlightedWarehouseProdId = whPin.dataset.whPin;
      renderWarehouse();
      return;
    }

    const whSel = e.target.closest('[data-wh-select]');
    if (whSel) {
      highlightedWarehouseProdId = whSel.dataset.whSelect;
      pickingWarehouseForProdId = null;
      renderWarehouse();
      return;
    }

    const whStartPick = e.target.closest('[data-wh-start-pick]');
    if (whStartPick) {
      pickingWarehouseForProdId = whStartPick.dataset.whStartPick;
      renderWarehouse();
      return;
    }

    const whClearPin = e.target.closest('[data-wh-clear-pin]');
    if (whClearPin) {
      const prod = products.find((p) => p.id === whClearPin.dataset.whClearPin);
      if (prod) {
        await Store.saveProduct({ ...prod, warehousePin: null });
        showToast('Ürünün depo konumu kaldırıldı.');
      }
    }
  });

  // Sipariş durum değişikliği
  document.addEventListener('change', async (e) => {
    const sel = e.target.closest('[data-order-status-select]');
    if (!sel) return;

    const orderId = sel.dataset.orderStatusSelect;
    const newStatus = sel.value;
    let restoreStock = false;

    if (newStatus === 'cancelled') {
      restoreStock = confirm('Sipariş iptal edildi. Bu siparişteki ürünlerin adetleri stoka geri eklensin mi?');
    }

    await Store.updateOrderStatus(orderId, newStatus, restoreStock);
    showToast('Sipariş durumu güncellendi ✓');
  });

  // ===================== BAŞLATMA =====================
  populateCategorySelects();
  checkAuthAndStart();

  Store.subscribeSettings((s) => {
    fillSettingsForm(s);
    populateCategorySelects();
    renderCategoriesTable();
    renderWarehouse();
    renderDashboard();
    renderProductsTable();
    renderOrdersList();
  });

  Store.subscribeProducts((list) => {
    products = list;
    renderCategoriesTable();
    renderWarehouse();
    renderDashboard();
    renderProductsTable();
    renderStockTable();
  });

  Store.subscribeOrders((list) => {
    orders = list;
    renderDashboard();
    renderOrdersList();
  });
})();
