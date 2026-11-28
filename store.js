/**
 * Laila Market - Çift Modlu Veri Katmanı (Firebase Firestore + LocalStorage Fallback)
 * Hem sunucusuz yerel testte hem de Firebase bulut modunda birebir aynı API ile çalışır.
 */

(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    PRODUCTS: 'laila_market_products_v1',
    ORDERS: 'laila_market_orders_v1',
    SETTINGS: 'laila_market_settings_v1',
    CART: 'laila_market_cart_v1'
  };

  // Varsayılan başlangıç kategorileri (Admin panelinden eklenip çıkarılabilir)
  const DEFAULT_CATEGORIES = [
    { id: 'beauty', th: 'ความงามและสกินแคร์', tr: 'Kozmetik & Cilt Bakımı' },
    { id: 'fashion', th: 'แฟชั่นและกระเป๋า', tr: 'Moda & Çanta' },
    { id: 'accessories', th: 'เครื่องประดับและของขวัญ', tr: 'Aksesuar & Hediyelik' },
    { id: 'home', th: 'ของใช้ในบ้าน', tr: 'Ev & Yaşam' },
    { id: 'snacks', th: 'ขนมและของทานเล่น', tr: 'Atıştırmalık & Gıda' },
    { id: 'other', th: 'อื่นๆ', tr: 'Diğer' }
  ];

  // Geriye dönük uyumluluk için
  const CATEGORIES = [{ id: 'all', th: 'ทั้งหมด', tr: 'Tümü' }, ...DEFAULT_CATEGORIES];

  // Sipariş durumları
  const ORDER_STATUSES = {
    new: { tr: 'Yeni Sipariş', th: 'คำสั่งซื้อใหม่', color: 'amber' },
    confirmed: { tr: 'Onaylandı / Ödeme Bekliyor', th: 'ยืนยันแล้ว / รอชำระเงิน', color: 'blue' },
    shipping: { tr: 'Hazırlanıyor / Kargoda', th: 'กำลังจัดส่ง', color: 'purple' },
    completed: { tr: 'Tamamlandı', th: 'สำเร็จแล้ว', color: 'green' },
    cancelled: { tr: 'İptal Edildi', th: 'ยกเลิกแล้ว', color: 'red' }
  };

  const DEFAULT_SETTINGS = {
    storeName: 'Laila Market',
    taglineTh: 'คัดสรรสินค้าคุณภาพดี ส่งตรงถึงมือเพื่อนๆ ทุกคน',
    announcementTh: '✨ ยินดีต้อนรับสู่ Laila Market — สั่งซื้อง่ายๆ แล้วรอทีมงานติดต่อกลับได้เลยค่ะ',
    contactLine: '@lailamarket',
    contactPhone: '08X-XXX-XXXX',
    adminPassword: 'laila2026',
    currencySymbol: '฿',
    categories: DEFAULT_CATEGORIES,
    warehouseImage: ''
  };

  // İlk açılışta mağaza boş görünmesin diye örnek başlangıç ürünleri
  const SEED_PRODUCTS = [
    {
      id: 'prod_001',
      barcode: '8850001000011',
      nameTh: 'เซรั่มวิตามินซี บำรุงผิวกระจ่างใส 30ml',
      nameTr: 'C Vitamini Aydınlatıcı Serum 30ml',
      category: 'beauty',
      price: 390,
      stock: 14,
      descriptionTh: 'เซรั่มบำรุงผิวหน้าสูตรอ่อนโยน ซึมซาบเร็ว ช่วยให้ผิวดูสว่างกระจ่างใสและชุ่มชื้นตลอดวัน เหมาะกับทุกสภาพผิว',
      image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=80',
      active: true,
      featured: true,
      createdAt: Date.now() - 86400000 * 5
    },
    {
      id: 'prod_002',
      barcode: '8850001000028',
      nameTh: 'กระเป๋าผ้าแคนวาส มินิมอล สีครีม',
      nameTr: 'Minimalist Krem Kanvas Bez Çanta',
      category: 'fashion',
      price: 290,
      stock: 8,
      descriptionTh: 'กระเป๋าผ้าแคนวาสเนื้อหนา ทนทาน จุของได้เยอะ มีช่องใส่ของด้านใน เหมาะสำหรับใช้ในชีวิตประจำวัน',
      image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=700&q=80',
      active: true,
      featured: true,
      createdAt: Date.now() - 86400000 * 4
    },
    {
      id: 'prod_003',
      barcode: '8850001000035',
      nameTh: 'เทียนหอมอโรมา กลิ่นวานิลลาและไม้จันทน์',
      nameTr: 'Vanilya & Sandal Ağacı Aromatik Mum',
      category: 'home',
      price: 350,
      stock: 4,
      descriptionTh: 'เทียนหอมทำจากไขถั่วเหลืองธรรมชาติ 100% กลิ่นหอมละมุน ช่วยผ่อนคลาย จุดได้นานกว่า 35 ชั่วโมง',
      image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=700&q=80',
      active: true,
      featured: false,
      createdAt: Date.now() - 86400000 * 3
    },
    {
      id: 'prod_004',
      barcode: '8850001000042',
      nameTh: 'สร้อยคอมุกน้ำจืด สไตล์เกาหลี',
      nameTr: 'Kore Tarzı Tatlı Su İnci Kolye',
      category: 'accessories',
      price: 450,
      stock: 6,
      descriptionTh: 'สร้อยคอมุกดีไซน์เรียบหรู ใส่ง่ายได้ทุกโอกาส ตัวเรือนชุบทองคำขาว ไม่ลอกไม่ดำ',
      image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=700&q=80',
      active: true,
      featured: true,
      createdAt: Date.now() - 86400000 * 2
    },
    {
      id: 'prod_005',
      barcode: '8850001000059',
      nameTh: 'ชาเขียวมัทฉะพรีเมียม จากอูจิ 50g',
      nameTr: 'Uji Premium Matcha Yeşil Çay 50g',
      category: 'snacks',
      price: 320,
      stock: 12,
      descriptionTh: 'ผงมัทฉะแท้เกรดพรีเมียม หอมเข้มข้น ไม่ขมฝาด ชงได้ทั้งแบบร้อน เย็น และมัทฉะลาเต้',
      image: 'https://images.unsplash.com/photo-1582793988951-9aed5509eb97?auto=format&fit=crop&w=700&q=80',
      active: true,
      featured: false,
      createdAt: Date.now() - 86400000 * 1
    },
    {
      id: 'prod_006',
      barcode: '8850001000066',
      nameTh: 'ลิปบาล์มบำรุงริมฝีปาก กลิ่นพีชธรรมชาติ',
      nameTr: 'Doğal Şeftalili Dudak Balmı',
      category: 'beauty',
      price: 189,
      stock: 3,
      descriptionTh: 'ลิปบาล์มเนื้อนุ่มผสมเชียบัตเตอร์และวิตามินอี บำรุงริมฝีปากให้เนียนนุ่มชุ่มชื้น มีสีชมพูระเรื่อดูเป็นธรรมชาติ',
      image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=700&q=80',
      active: true,
      featured: false,
      createdAt: Date.now() - 3600000 * 12
    }
  ];

  // Firebase bağlantı kontrolü
  let db = null;
  let isCloudMode = false;

  function initFirebase() {
    const cfg = global.LAILA_FIREBASE_CONFIG;
    if (cfg && cfg.apiKey && cfg.projectId && typeof global.firebase !== 'undefined') {
      try {
        if (!global.firebase.apps.length) {
          global.firebase.initializeApp(cfg);
        }
        db = global.firebase.firestore();
        isCloudMode = true;
      } catch (err) {
        console.warn('Firebase başlatılamadı, Yerel Mod aktif:', err);
        isCloudMode = false;
      }
    }
  }

  initFirebase();

  // Yardımcı: LocalStorage okuma/yazma
  function readLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function writeLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('LocalStorage yazma hatası:', e);
      alert('Tarayıcı depolama alanı doldu. Lütfen daha küçük boyutlu görseller kullanın.');
    }
  }

  function ensureLocalSeed() {
    if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) {
      writeLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    }
    if (!localStorage.getItem(STORAGE_KEYS.ORDERS)) {
      writeLocal(STORAGE_KEYS.ORDERS, []);
    }
    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      writeLocal(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    }
  }

  if (!isCloudMode) {
    ensureLocalSeed();
  }

  // Yardımcı: Benzersiz ID üretici
  function generateId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function generateOrderNumber() {
    const num = Math.floor(10000 + Math.random() * 90000);
    return 'LM-' + num;
  }

  // Yardımcı: Para birimi formatı
  function formatPrice(amount, symbol) {
    const num = Number(amount) || 0;
    const sym = symbol || '฿';
    return sym + num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  // Yardımcı: Görseli tarayıcıda sıkıştır (max 700px genişlik, JPEG %78 kalite -> ~40-80KB)
  function compressImageFile(file, maxWidth = 700, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Dosya okunamadı'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Geçersiz görsel dosyası'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ===================== STORE API =====================
  const LailaStore = {
    isCloudMode: () => isCloudMode,
    CATEGORIES,
    DEFAULT_CATEGORIES,
    ORDER_STATUSES,
    DEFAULT_SETTINGS,
    formatPrice,
    compressImageFile,
    generateId,

    // --- ÜRÜNLER ---
    async getProducts() {
      if (isCloudMode) {
        const snap = await db.collection('products').orderBy('createdAt', 'desc').get();
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      const list = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
      return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },

    subscribeProducts(callback) {
      if (isCloudMode) {
        return db.collection('products').orderBy('createdAt', 'desc').onSnapshot((snap) => {
          callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        });
      }
      const emit = () => {
        const list = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
        callback(list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      };
      emit();
      const handler = (e) => {
        if (e.key === STORAGE_KEYS.PRODUCTS) emit();
      };
      window.addEventListener('storage', handler);
      window.addEventListener('laila:products', emit);
      return () => {
        window.removeEventListener('storage', handler);
        window.removeEventListener('laila:products', emit);
      };
    },

    async saveProduct(product) {
      const now = Date.now();
      const isNew = !product.id;
      const id = product.id || generateId('prod');
      const data = {
        id,
        barcode: (product.barcode || '').trim(),
        nameTh: (product.nameTh || '').trim(),
        nameTr: (product.nameTr || '').trim(),
        category: product.category || 'other',
        price: Math.max(0, Number(product.price) || 0),
        stock: Math.max(0, parseInt(product.stock, 10) || 0),
        descriptionTh: (product.descriptionTh || '').trim(),
        image: (product.image || '').trim(),
        warehousePin:
          product.warehousePin &&
          typeof product.warehousePin.x === 'number' &&
          typeof product.warehousePin.y === 'number'
            ? {
                x: Math.max(0, Math.min(100, Number(product.warehousePin.x.toFixed(2)))),
                y: Math.max(0, Math.min(100, Number(product.warehousePin.y.toFixed(2))))
              }
            : null,
        active: product.active !== false,
        featured: Boolean(product.featured),
        createdAt: product.createdAt || now,
        updatedAt: now
      };

      if (isCloudMode) {
        await db.collection('products').doc(id).set(data, { merge: !isNew });
        return data;
      }

      const list = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
      const idx = list.findIndex((p) => p.id === id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...data };
      } else {
        list.unshift(data);
      }
      writeLocal(STORAGE_KEYS.PRODUCTS, list);
      window.dispatchEvent(new Event('laila:products'));
      return data;
    },

    async updateStock(productId, newStock) {
      const safeStock = Math.max(0, parseInt(newStock, 10) || 0);
      if (isCloudMode) {
        await db.collection('products').doc(productId).update({
          stock: safeStock,
          updatedAt: Date.now()
        });
        return safeStock;
      }
      const list = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
      const item = list.find((p) => p.id === productId);
      if (item) {
        item.stock = safeStock;
        item.updatedAt = Date.now();
        writeLocal(STORAGE_KEYS.PRODUCTS, list);
        window.dispatchEvent(new Event('laila:products'));
      }
      return safeStock;
    },

    async deleteProduct(productId) {
      if (isCloudMode) {
        await db.collection('products').doc(productId).delete();
        return;
      }
      const list = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS).filter((p) => p.id !== productId);
      writeLocal(STORAGE_KEYS.PRODUCTS, list);
      window.dispatchEvent(new Event('laila:products'));
    },

    // --- SİPARİŞLER ---
    async getOrders() {
      if (isCloudMode) {
        const snap = await db.collection('orders').orderBy('createdAt', 'desc').get();
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      const list = readLocal(STORAGE_KEYS.ORDERS, []);
      return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },

    subscribeOrders(callback) {
      if (isCloudMode) {
        return db.collection('orders').orderBy('createdAt', 'desc').onSnapshot((snap) => {
          callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        });
      }
      const emit = () => {
        const list = readLocal(STORAGE_KEYS.ORDERS, []);
        callback(list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      };
      emit();
      const handler = (e) => {
        if (e.key === STORAGE_KEYS.ORDERS) emit();
      };
      window.addEventListener('storage', handler);
      window.addEventListener('laila:orders', emit);
      return () => {
        window.removeEventListener('storage', handler);
        window.removeEventListener('laila:orders', emit);
      };
    },

    async createOrder(orderPayload) {
      const id = generateId('ord');
      const orderNumber = generateOrderNumber();
      const now = Date.now();

      const items = (orderPayload.items || []).map((it) => ({
        productId: it.productId,
        nameTh: it.nameTh,
        nameTr: it.nameTr || '',
        price: Number(it.price) || 0,
        quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
        image: it.image || ''
      }));

      const total = items.reduce((sum, it) => sum + it.price * it.quantity, 0);

      const order = {
        id,
        orderNumber,
        customerName: (orderPayload.customerName || '').trim(),
        phone: (orderPayload.phone || '').trim(),
        lineId: (orderPayload.lineId || '').trim(),
        address: (orderPayload.address || '').trim(),
        note: (orderPayload.note || '').trim(),
        items,
        total,
        status: 'new',
        stockRestored: false,
        createdAt: now,
        updatedAt: now
      };

      if (isCloudMode) {
        // Atomik olarak siparişi kaydet ve stokları düş
        await db.runTransaction(async (tx) => {
          const prodRefs = items.map((it) => db.collection('products').doc(it.productId));
          const prodDocs = await Promise.all(prodRefs.map((ref) => tx.get(ref)));

          for (let i = 0; i < items.length; i++) {
            const doc = prodDocs[i];
            if (!doc.exists) continue;
            const currentStock = Number(doc.data().stock) || 0;
            const newStock = Math.max(0, currentStock - items[i].quantity);
            tx.update(prodRefs[i], { stock: newStock, updatedAt: now });
          }

          tx.set(db.collection('orders').doc(id), order);
        });
        return order;
      }

      // Yerel mod: stok düş ve siparişi kaydet
      const products = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
      for (const it of items) {
        const p = products.find((x) => x.id === it.productId);
        if (p) {
          p.stock = Math.max(0, (Number(p.stock) || 0) - it.quantity);
          p.updatedAt = now;
        }
      }
      writeLocal(STORAGE_KEYS.PRODUCTS, products);

      const orders = readLocal(STORAGE_KEYS.ORDERS, []);
      orders.unshift(order);
      writeLocal(STORAGE_KEYS.ORDERS, orders);

      window.dispatchEvent(new Event('laila:products'));
      window.dispatchEvent(new Event('laila:orders'));
      return order;
    },

    async updateOrderStatus(orderId, newStatus, restoreStockIfCancelled = false) {
      const now = Date.now();
      if (isCloudMode) {
        const orderRef = db.collection('orders').doc(orderId);
        await db.runTransaction(async (tx) => {
          const orderDoc = await tx.get(orderRef);
          if (!orderDoc.exists) return;
          const data = orderDoc.data();
          let stockRestored = Boolean(data.stockRestored);

          if (newStatus === 'cancelled' && restoreStockIfCancelled && !stockRestored) {
            for (const it of data.items || []) {
              const pRef = db.collection('products').doc(it.productId);
              const pDoc = await tx.get(pRef);
              if (pDoc.exists) {
                const cur = Number(pDoc.data().stock) || 0;
                tx.update(pRef, { stock: cur + it.quantity, updatedAt: now });
              }
            }
            stockRestored = true;
          }

          tx.update(orderRef, { status: newStatus, stockRestored, updatedAt: now });
        });
        return;
      }

      const orders = readLocal(STORAGE_KEYS.ORDERS, []);
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;

      if (newStatus === 'cancelled' && restoreStockIfCancelled && !order.stockRestored) {
        const products = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
        for (const it of order.items || []) {
          const p = products.find((x) => x.id === it.productId);
          if (p) {
            p.stock = (Number(p.stock) || 0) + it.quantity;
            p.updatedAt = now;
          }
        }
        writeLocal(STORAGE_KEYS.PRODUCTS, products);
        order.stockRestored = true;
        window.dispatchEvent(new Event('laila:products'));
      }

      order.status = newStatus;
      order.updatedAt = now;
      writeLocal(STORAGE_KEYS.ORDERS, orders);
      window.dispatchEvent(new Event('laila:orders'));
    },

    async updateOrderItems(orderId, rawNewItems) {
      const now = Date.now();
      const newItems = (rawNewItems || [])
        .filter((it) => (parseInt(it.quantity, 10) || 0) > 0)
        .map((it) => ({
          productId: it.productId,
          nameTh: it.nameTh || '',
          nameTr: it.nameTr || '',
          price: Math.max(0, Number(it.price) || 0),
          quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
          image: it.image || ''
        }));

      const newTotal = newItems.reduce((sum, it) => sum + it.price * it.quantity, 0);

      // Eski ve yeni adetler arasındaki farkı ürün bazlı hesapla (pozitif = stoktan düş, negatif = stoka iade et)
      function computeDeltas(oldItems, nextItems) {
        const map = {};
        for (const it of oldItems || []) {
          map[it.productId] = (map[it.productId] || 0) - (parseInt(it.quantity, 10) || 0);
        }
        for (const it of nextItems || []) {
          map[it.productId] = (map[it.productId] || 0) + (parseInt(it.quantity, 10) || 0);
        }
        return map;
      }

      if (isCloudMode) {
        const orderRef = db.collection('orders').doc(orderId);
        await db.runTransaction(async (tx) => {
          const orderDoc = await tx.get(orderRef);
          if (!orderDoc.exists) return;
          const orderData = orderDoc.data();

          if (!orderData.stockRestored && orderData.status !== 'cancelled') {
            const deltas = computeDeltas(orderData.items, newItems);
            const productIds = Object.keys(deltas).filter((pid) => deltas[pid] !== 0);
            const pRefs = productIds.map((pid) => db.collection('products').doc(pid));
            const pDocs = await Promise.all(pRefs.map((ref) => tx.get(ref)));

            for (let i = 0; i < productIds.length; i++) {
              const pDoc = pDocs[i];
              if (!pDoc.exists) continue;
              const cur = Number(pDoc.data().stock) || 0;
              const nextStock = Math.max(0, cur - deltas[productIds[i]]);
              tx.update(pRefs[i], { stock: nextStock, updatedAt: now });
            }
          }

          tx.update(orderRef, { items: newItems, total: newTotal, updatedAt: now });
        });
        return;
      }

      const orders = readLocal(STORAGE_KEYS.ORDERS, []);
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;

      if (!order.stockRestored && order.status !== 'cancelled') {
        const deltas = computeDeltas(order.items, newItems);
        const products = readLocal(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
        let stockChanged = false;
        for (const [pid, delta] of Object.entries(deltas)) {
          if (delta === 0) continue;
          const p = products.find((x) => x.id === pid);
          if (p) {
            p.stock = Math.max(0, (Number(p.stock) || 0) - delta);
            p.updatedAt = now;
            stockChanged = true;
          }
        }
        if (stockChanged) {
          writeLocal(STORAGE_KEYS.PRODUCTS, products);
          window.dispatchEvent(new Event('laila:products'));
        }
      }

      order.items = newItems;
      order.total = newTotal;
      order.updatedAt = now;
      writeLocal(STORAGE_KEYS.ORDERS, orders);
      window.dispatchEvent(new Event('laila:orders'));
    },

    async deleteOrder(orderId) {
      if (isCloudMode) {
        await db.collection('orders').doc(orderId).delete();
        return;
      }
      const orders = readLocal(STORAGE_KEYS.ORDERS, []).filter((o) => o.id !== orderId);
      writeLocal(STORAGE_KEYS.ORDERS, orders);
      window.dispatchEvent(new Event('laila:orders'));
    },

    // --- AYARLAR ---
    async getSettings() {
      if (isCloudMode) {
        const doc = await db.collection('settings').doc('main').get();
        if (doc.exists) return { ...DEFAULT_SETTINGS, ...doc.data() };
        return { ...DEFAULT_SETTINGS };
      }
      return { ...DEFAULT_SETTINGS, ...readLocal(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS) };
    },

    subscribeSettings(callback) {
      if (isCloudMode) {
        return db.collection('settings').doc('main').onSnapshot((doc) => {
          callback(doc.exists ? { ...DEFAULT_SETTINGS, ...doc.data() } : { ...DEFAULT_SETTINGS });
        });
      }
      const emit = () => {
        callback({ ...DEFAULT_SETTINGS, ...readLocal(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS) });
      };
      emit();
      const handler = (e) => {
        if (e.key === STORAGE_KEYS.SETTINGS) emit();
      };
      window.addEventListener('storage', handler);
      window.addEventListener('laila:settings', emit);
      return () => {
        window.removeEventListener('storage', handler);
        window.removeEventListener('laila:settings', emit);
      };
    },

    async saveSettings(newSettings) {
      const merged = { ...DEFAULT_SETTINGS, ...newSettings, updatedAt: Date.now() };
      if (isCloudMode) {
        await db.collection('settings').doc('main').set(merged, { merge: true });
        return merged;
      }
      writeLocal(STORAGE_KEYS.SETTINGS, merged);
      window.dispatchEvent(new Event('laila:settings'));
      return merged;
    },

    // --- SEPET (Her zaman müşteri tarayıcısında tutulur) ---
    getCart() {
      return readLocal(STORAGE_KEYS.CART, []);
    },

    saveCart(cart) {
      writeLocal(STORAGE_KEYS.CART, cart);
    },

    clearCart() {
      writeLocal(STORAGE_KEYS.CART, []);
    },

    // --- YEDEKLEME (Export / Import) ---
    async exportAllData() {
      const [products, orders, settings] = await Promise.all([
        this.getProducts(),
        this.getOrders(),
        this.getSettings()
      ]);
      return {
        exportedAt: new Date().toISOString(),
        version: 1,
        products,
        orders,
        settings
      };
    },

    async importAllData(payload) {
      if (!payload || !Array.isArray(payload.products)) {
        throw new Error('Geçersiz yedek dosyası.');
      }
      if (isCloudMode) {
        const batch = db.batch();
        for (const p of payload.products) {
          batch.set(db.collection('products').doc(p.id), p);
        }
        for (const o of payload.orders || []) {
          batch.set(db.collection('orders').doc(o.id), o);
        }
        if (payload.settings) {
          batch.set(db.collection('settings').doc('main'), payload.settings, { merge: true });
        }
        await batch.commit();
        return;
      }
      writeLocal(STORAGE_KEYS.PRODUCTS, payload.products);
      writeLocal(STORAGE_KEYS.ORDERS, payload.orders || []);
      if (payload.settings) {
        writeLocal(STORAGE_KEYS.SETTINGS, { ...DEFAULT_SETTINGS, ...payload.settings });
      }
      window.dispatchEvent(new Event('laila:products'));
      window.dispatchEvent(new Event('laila:orders'));
      window.dispatchEvent(new Event('laila:settings'));
    }
  };

  global.LailaStore = LailaStore;
})(window);
