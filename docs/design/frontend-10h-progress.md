# EngelsizForum — 10 saatlik frontend kalite turu
Başlangıç: 31.12.2026 23:49 (TR). Son teslim: 01.01.2027 09:49 (TR).
Yalnızca `preview/professional-forum-2027`; üretim, ana dal ve canlı veri korunur.
Başlangıç: V8 `a88ce518a9c6a50552115692182cfdcd4c818b8f`, Vercel READY `dpl_9sWigKFAuoynirtDqC2SzD62TvHc`.
Önceki doğrulama: 44 sayfa şablonu, 704 responsive kontrol; 100 kod testi, 48 izolasyonlu yönetim, 32 mesaj, 42 hesaplayıcı, 90 footer kontrolü. Gerçek yöneticinin oturumu doğrulanamadı; güvenli credential isteği iptal edildi. Yeniden isteme, kullanıcı talep ederse devam et.

## Kalite matrisi / sıralama
- [x] Aşama 9: etkileşim ve modal: geliştirici create/edit/secret, TR/EN, klavye odak/sığdırma; admin moderasyon hata ve istek davranışı; native alert/confirm.
- [ ] Aşama 10: gerçek sayfa görsel karşılaştırmaları, forum/kategori/tartışma detay ve arama; özellikle 320/390/768/1024, açık/koyu/sepya/zoom.
- [ ] Aşama 11: form ve doğrulama, profil/hesap/giriş/kayıt/şifre, durum/feedback, klavye.
- [ ] Aşama 12: tüm rehber, doküman/hesaplama ve footer; okunabilirlik, form işleyişi, uzun TR/EN metinler.
- [ ] Aşama 13: authenticated fixture — admin, geliştirici, mesajlar, profil, yoğun içerik, hata ve boş durumlar, yetki sınırları.
- [ ] Aşama 14: dil kapsamı (literal text, ARIA, tarih/sayı formatları, yardım metinleri), tutarlı başlıklar.
- [ ] Aşama 15: erişilebilirlik derinliği: zoom/reflow, reduced motion, focus, keyboard/screen reader semantiği, erişilebilir interaktif alanlar.
- [ ] Aşama 16: performans, navigasyon/değişim/loading, network hataları ve bundle, CLS.
- [ ] Aşama 17: tutarlılık ve görsel kalite: boşluk, kartlar, butonlar, tipografi, kontrast, tutarlı ikon ve sığdırma.
- [ ] Son: tüm testleri ve genişletilmiş matrisi tekrar çalıştır, Vercel READY commit doğrula, kalan bulgularla raporla.

## 23:51 — ilk bulgular (kaynak)
- Geliştirici portalında create/edit/secret üç modalı native dialog değil, label/input bağı ve focus trap bulunmuyor; kısa mobil ekran/zoomda taşma riski. Create/edit/rotate/delete feedback bazı durumlarda yalnızca TR/native alert. Form logo edit UI'da yok.
- Moderasyon tablosu ağ/RLS hatasını "eşleşen konu yok" diye gösteriyor, pin/lock işlemleri tekrar tetiklenebilir, bazı durum metinleri yalnızca TR.
- Üye düzenlemede tarayıcı confirm kullanımı anlaşılır değil; içerik silme/kimlik anahtarı döndürme gibi işlemler açık ve bağlamsal onay gerektirir.
- Tartışma detayında giriş gerektiren aksiyonlar native alert; hata geri bildiriminde bağlantı/aksiyon eksik. Preview guard korunacak; veri yazma testleri yalnızca fixture.

### V9 değişiklikleri (ilk ara kontrol)
- Geliştirici oluşturma/düzenleme ve gizli anahtar modalları native dialog; erişilebilir ad, bağlı etiketler, kısa ekran kaydırması, Escape/geri odak, veri yazma kilidi; gizli anahtar yanlışlıkla kapanmaz.
- Uygulama silme/anahtar yenileme, üye rolü/doğrulama/rozet, moderasyon silme işlemlerinde içerik odaklı onay; tehlikeli aksiyonlarda varsayılan İptal. Moderasyon için hata, bekleme, boş ve başarı durumları ayrı; 44px hedefler ve iki dil.
- Tartışma yorum/beğeni uyarıları native alert yerine erişilebilir toast.
- `npm test`: 100/100 (preview env olmadan, mock mutation testleri dahil); `tsc --noEmit`: başarılı.
- `developer-dialog-fixture-audit.cjs`: 16/16 (TR/EN × create/edit × 320×480, 390×670, 768×768, 1366×900) — etiket, odağı kaçırmama, Escape, odağı geri verme, sığdırma ve yazma devre dışı. Gerçek kullanıcı verisi değiştirilmedi. Fixture için mevcut ayrı sentetik proje içerisinde geliştirici API listesini Playwright yakalar; uygulama koduna fixture kullanıcı eklenmez.
- `confirm-action-fixture-audit.cjs`: yalnızca sentetik projede `scripts/fixtures/confirm-action-page.tsx.txt` dosyasını `app/fixture-confirm/page.tsx` olarak kopyalayarak çalıştırılır; production/preview'a fixture route eklenmez.
- İç içe onay dialogu: 6/6 (TR/EN × Escape, varsayılan Enter ile iptal, açık onay), 320 × 480, odak üst modal düğmesine geri döndü.
- Preview üretim derlemesi başarılı (`VERCEL_ENV=preview npm run build`, 66 statik sayfa oluşturuldu). İlk koşuda preview ortamıyla unit testlerin normal mutasyon bekleyen 4 mock testi beklenen şekilde bloke edildi; normal unit ortamında 100/100 başarılı.

## Devam/deploy protokolü
Yerel git HEAD halen ana baz SHA olabilir; çalışma ağacı önizleme değişikliklerini içeriyor. GitHub preview branch'teki **doğrulanmış son tree+commit üzerinden** yalnızca yeni değişen dosyaları atomik gönder. Kesin eşleşme için Git blob SHA'larını yerelde `git hash-object FILE` ile doğrula. Main üretim dalına push/merge yok. Preview deploy otomatik Git entegrasyonu ile oluşur; Vercel list/get deployment ile SHA + READY + target kontrolü yap. Testleri sentetik/okuma amaçlı çalıştır. Fixture projeleri ve .env/.next dosyaları hiçbir şekilde commit/deploy edilmez.
- Yönetim regresyonu: 48/48 (4 yönetim sayfası × TR/EN × altı ekran genişliği, sentetik yönetici), yazma kontrolleri kapalı.
- Geliştirici/tartışmalar/yeni konu responsive regresyonu: 48/48 (3 rota × iki dil × sekiz genişlik), 0 taşma, 0 HTTP/redirect anormalliği, 0 JS hatası, 0 otomatik axe ihlali.
- V9 kaynak testleri başarılı; sıradaki sürümde forum ve kategori detay ekranlarını görsel karşılaştır, özellikle liste başlıkları, arama, uzun içerik, tema/zoom ve mobil akış. Gerçek yönetici oturumu ve canlı sesli mesaj depolama geçişi ayrı bekleyen adımlardır.
