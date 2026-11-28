# Laila Market — Kurulum, Yayınlama ve Bulut Veritabanı Rehberi

Bu klasördeki tüm dosyalar **Laila Market** web sitesini oluşturur. Hiçbir sunucu kurulumu veya derleme (`npm build`) gerektirmez; doğrudan ücretsiz hosting sitelerine yükleyip yayınlayabilirsiniz.

## Dosya Yapısı
- `index.html` — Müşterilerin göreceği **Tayca (ไทย)** e-ticaret mağazası
- `admin.html` — Sizin kullanacağınız **Türkçe** yönetim paneli (Varsayılan şifre: `laila2026`)
- `styles.css` — Tasarım ve mobil uyumlu stiller
- `store.js` — Çift modlu veri katmanı (Yerel Demo + Firebase Bulut)
- `shop.js` — Mağaza, sepet ve sipariş mantığı
- `admin.js` — Admin paneli (ürün, stok, sipariş ve ayar yönetimi)
- `firebase-config.js` — Ücretsiz Firebase bağlantı ayarları

---

## 1. Hemen Bilgisayarınızda Test Etme
Klasördeki `index.html` dosyasına çift tıklayıp tarayıcıda açabilirsiniz.
- Yönetim paneli için `admin.html` dosyasını açın (veya mağazanın en altındaki **Admin Panel** linkine tıklayın).
- Giriş şifresi: **`laila2026`** (Giriş yaptıktan sonra **Mağaza Ayarları** bölümünden değiştirebilirsiniz).

> **Not:** `firebase-config.js` boşken site **Yerel Demo Modu**nda çalışır. Bu modda eklediğiniz ürünler ve siparişler sadece kendi bilgisayarınızın tarayıcısında görünür.

---

## 2. Tayland'dan Gerçek Sipariş Almak İçin Ücretsiz Firebase Bağlantısı (5 Dakika)
Eklediğiniz ürünlerin Tayland'daki müşterilere görünmesi ve onların verdiği siparişlerin anında sizin Admin ekranınıza düşmesi için ücretsiz **Firebase Firestore** bağlamanız gerekir:

1. [console.firebase.google.com](https://console.firebase.google.com) adresine Google hesabınızla giriş yapın.
2. **Create a project (Proje oluştur)** butonuna tıklayın, proje adına `laila-market` yazıp oluşturun (Google Analytics kapalı olabilir).
3. Sol menüden **Build → Firestore Database** bölümüne girin ve **Create database** deyin.
   - Konum olarak `asia-southeast1` (Singapur — Tayland'a en hızlı) seçin.
   - Başlangıç olarak **Start in test mode** seçip oluşturun.
4. Sol üstte **Project Overview** yanındaki dişli çark ikonuna (⚙️) tıklayın → **Project settings**.
5. Sayfanın altına inip **Your apps** bölümünde web ikonuna (`</>`) tıklayın, uygulama adına `laila-web` yazıp **Register app** deyin.
6. Ekranda çıkan `firebaseConfig` içindeki şu 6 değeri kopyalayıp bu klasördeki `firebase-config.js` dosyasına yapıştırın:
   ```js
   window.LAILA_FIREBASE_CONFIG = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
7. Dosyayı kaydedin. Artık `admin.html` ekranının sağ üstünde yeşil renkte **Firebase Bulut Modu (Canlı)** yazısını göreceksiniz!

---

## 3. Siteyi Ücretsiz Yayınlama (En Kolay Yöntem: Netlify Drop)
`firebase-config.js` dosyasını doldurduktan sonra:

1. [app.netlify.com/drop](https://app.netlify.com/drop) adresine gidin (ücretsiz hesap açabilirsiniz).
2. Bu `E-Ticaret` klasörünün tamamını sürükleyip sayfadaki alana bırakın.
3. 10 saniye içinde size ücretsiz bir web adresi (ör. `laila-market.netlify.app`) verecektir!
4. Müşterilerle paylaşacağınız link: `https://siteniz.netlify.app`
5. Sizin yönetim paneli linkiniz: `https://siteniz.netlify.app/admin.html`

*(Alternatif olarak aynı klasörü **GitHub Pages**, **Vercel**, **Cloudflare Pages** veya **Tiiny.host** üzerine de birebir aynı şekilde yükleyebilirsiniz.)*
