# EngelsizForum — 10 saatlik frontend kalite turu
Başlangıç: 31.12.2026 23:49 (TR). Son teslim: 01.01.2027 09:49 (TR).
Yalnızca `preview/professional-forum-2027`; üretim, ana dal ve canlı veri korunur.
Başlangıç: V8 `a88ce518a9c6a50552115692182cfdcd4c818b8f`, Vercel READY `dpl_9sWigKFAuoynirtDqC2SzD62TvHc`.
Önceki doğrulama: 44 sayfa şablonu, 704 responsive kontrol; 100 kod testi, 48 izolasyonlu yönetim, 32 mesaj, 42 hesaplayıcı, 90 footer kontrolü. Gerçek yöneticinin oturumu doğrulanamadı; güvenli credential isteği iptal edildi. Yeniden isteme, kullanıcı talep ederse devam et.

## Kalite matrisi / sıralama
- [x] Aşama 9: etkileşim ve modal: geliştirici create/edit/secret, TR/EN, klavye odak/sığdırma; admin moderasyon hata ve istek davranışı; native alert/confirm.
- [x] Aşama 10: gerçek sayfa görsel karşılaştırmaları, forum/kategori/tartışma detay ve arama; özellikle 320/390/768/1024, açık/koyu/sepya/zoom.
- [x] Aşama 11: form ve doğrulama, profil/hesap/giriş/kayıt/şifre, durum/feedback, klavye.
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

## Son durum — V9 GitHub
Commit `b463ef73ce87c90429cd730a2f74a266fd828afe`; tree `d33941da98f4b2c2e95d9f3e3da46b1d9ec42ddc`. Vercel `dpl_FSkS6EAmvyBW3E3iW7h3iVgyTaJv`, preview URL https://engelsizforumtest-cqle69op5-mrcbrbn5361s-projects.vercel.app. İlk Vercel durum sorgusu BUILDING; READY doğrulanana kadar V8 son doğrulanmış preview olarak kalır.
V9 READY doğrulandı; /, /developers, /discussions canlı preview HTTP 200. GitHub main başlangıç SHA ile identical. Bu sürümde 12 dosya gönderildi; 100 unit + 16 geliştirici, 6 onay, 48 yönetim, 48 hedef responsive doğrulaması başarılı.

## V10 — Forum / arama / kategori (00:16 TR devam turu)
Kullanıcı yeni bitiş saatini 01.01.2027 10:00 TR olarak belirtti; 15 dakikalık çalışma devamlılığı ayarlandı.
Kaynak + önceki mobil/masaüstü screenshot bulguları:
- Tartışma yerel filtreleme sadece 20 yüklenmiş konuyu tarıyordu; ilk sayfada eşleşme yoksa sonraki sayfaya geçilemiyordu. Yeni arama tüm kamuya açık veri üzerinde yapılıyor; kategori ve filtre URL'de, arama terimi açık şekilde uygulanır. Geciken eski yanıtlar iptal edilir; hatalı ek sayfa mevcut sonuçları silmez; tekrar tıklama kilitli.
- Genel arama kategori slug'ı ilk yüklenmede kategoriler hazır değilse yok sayıyordu; artık doğrudan inner relation filtresi, public kategori kısıtlaması, sınırlı/güvenli PostgREST terim listesi. Boş, yükleniyor, sonuç yok, 50 sonuç sınırı ve ağ hatası ayrıldı; TR/EN kategori etiketleri, sesli aramada erişilebilir kontrol.
- Ana sayfa kategori, konu, istatistik isteklerinin hepsi bitmeden boş bekliyordu. Ayrı yükleme/başarısızlık durumları, skeleton, public inner join, full forum araması bağlantısı.
- Liste/kategori/arama satırları aynı tipografi, konu başlığı, avatar, bağlantılı yazar, konu durumları (sabit/çözüldü/kilit), yerelleştirilmiş istatistik/tarih ve 320px reflow. Yinelenen konu linki kaldırıldı.
- Unit test: 106/106; V10 typecheck başarılı. Fixture ve production preview derleme doğrulaması sürüyor.
- V10 fixture: 26/26 (TR/EN), 20 sonuç + ek sayfa hata/yeniden dene, dedup, URL kategori, gerçek PostgREST filtre isteği, boş sonuç, dört reflow genişliği, arama kategori ve ağ sorunu/toparlanma. 390px gerçek sentetik içerik ekranları gözle incelendi.
- 48/48 hedef responsive kontrol (tartışma, yeni konu, arama × 8 genişlik × 2 dil), 0 taşma / JS / axe. Üretim derlemesi ve typecheck başarılı; yeni sürümün Vercel exact build'i ayrıca doğrulanacak.
- Yeni görsel bulgu: 390px'de sabit AI düğmesi kısa ekranda sonuç başlığı/alt kontrolün önüne geliyor; mobil navbar ve preview bandı ekranın üst kısmını yoğunlaştırıyor. Sonraki erişilebilirlik düzeni aşamasında sabit düğme/scroll güvenli boşluğu ve header yoğunluğunu düzelt.

## V10 yayın sonucu
Commit `16c31743919d42b993c1328bbad0dac70e34ca66`; tree `2b271ac17160a611f8c87584fc55ba1e1ad37057`. Vercel `dpl_FCyWX7xVxw5qQ3SKfVh1mj8TGzo6` READY, target null, https://engelsizforumtest-ei8zdnpaa-mrcbrbn5361s-projects.vercel.app.
Canlı Chrome doğrulaması: 5 gerçek konu ve 33 kategori; ÖTV kategorisinde 1 sonuç, arama "transfer" + kategori ile 1 eşleşme; /search?q=transfer&category=otv-muafiyeti-ve-araclar 1 sonuç, hata yok. Üye yazısı özgün dilinde. Gerçek veri değişmedi.
Yeni canlı bulgu: ClassicSidebar "Legislation Experts & Moderators" başlığında normal kullanıcıları listeliyor; filtre/isimlendirme tutarsız. İngilizce avatar alt metni hâlâ TR; sonraki dil ve sidebar turunda düzelt.

## V11 — Hesap ekranları (çalışma devam ediyor, henüz deploy edilmedi)
Kaynak değişiklikleri başladı: app/login/page.tsx, app/register/page.tsx, components/auth/auth-card.tsx, components/auth/password-field.tsx, components/auth/verify-email-notice.tsx, messages/{tr,en}/auth.json ve app/globals.css. Auth başarısızlığı toast yerine kalıcı açıklama; ortak AuthCard + 44px şifre görünürlük kontrolü, mobil form, güvenli dönüş yolu, preview kayıt/resend kapalı. Sonraki: şifre kurtarma ve geri dönüş, preview reset UI guard; ilgili testleri çalıştır. Gerçek hesap/veri yazma yok. V10 tree üzerinden yalnızca V11 değişen dosyaları gönder.
- V11 ek: /auth/forgot-password, /auth/reset-password; 60 saniye yeniden gönderim bekleme, güvenli yerelleştirilmiş link hatası, preview kurtarma ve şifre değişimi kapalı, şifre kontrolü 44px, başarı sonrası Next router dönüşü, kaynak URL'ye bağlı başarı metni. Sadece UI sınırı; Supabase auth güvenlik politikası değişmedi.
- Önemli ayrı bulgu: önceki reset ekranı normal girişli session'ı da recovery kabul ediyordu; salt UI guard güvenlik garantisi değildir. Gerçek recovery oturumunun doğrulanması ayrı kapsamlı oturum/SDK testi gerektirir; aktif oturumuna zarar verecek değişiklik yapma. Preview tüm veri değiştirme işlemleri kapalı.
- V11 unit 106/106, tsc temiz; sentetik auth fixture devam ediyor. Test komutu: `BASE_URL=http://127.0.0.1:3013 node scripts/auth-ui-preview-audit.cjs` (ayrı /tmp/ef-auth-v11-fixture, yalnızca sentetik auth endpoint). Build log /tmp/ef-v11-build.log.
- V11 sentetik hesap fixture 42/42 (TR/EN): şifre göster/gizle, yanlış parola inline hata, güvenli dönüş parametresi, kayıt ve kurtarma yazma kilidi, parola kuralları, geçersiz reset ekranı ve 320/390/768/1366 reflow. 0 gerçek mutasyon, 0 JS hatası; mock login endpoint'i yalnızca sentetik yanlış parola yanıtı verdi. Preview üretim derlemesi başarılı.
- Sonraki küçük V12 önceliği: sidebar gerçek uzman/moderasyon yanlış etiketini düzelt; yalnızca doğrulanabilir admin/moderator rollerini göster, uzmanlık iddiası yok; sayaçlar yüklenme/başarısızlıkta 0 değil —, isimler ve rol TR/EN, avatar/online alt metni iki dil. Profil ve yeni tartışma formundaki kullanıcı adı/kategori geri bildirimini de incele.
- V11 64/64 hedef responsive + axe kontrolü (giriş, kayıt, şifremi unuttum, yeni şifre × TR/EN × 8 genişlik), 0 taşma / HTTP / redirect / JS / otomatik axe ihlali. 106 unit + 42 fixture + 64 responsive = 212 başarılı kontrol. Profil detay ve yeni konu formu sonraki turda; gerçek auth recovery güvenlik doğrulaması ayrıca açık.

## V11 yayın durumu
Commit `7f3de960428ba50e6f7c03a5a498a3dc803a8353`; tree `e5c09762f28364686fcee56822306614660940b6`; Vercel build `dpl_5EqbMAuYexqpr9XUW8fqAs8Cikds`, https://engelsizforumtest-ebw8evk15-mrcbrbn5361s-projects.vercel.app, BUILDING. READY sonucu doğrulandıktan sonra V11 tamamlandı denecek. V12 kaynak aşaması V11 SHA/tree üzerinden gönderilecek.
V11 READY; canlı Chrome /login ekranı açıldı, auth yüklenmesinden sonra giriş düğmesi etkin; /register?returnTo=/messages açık, parola kuralları mevcut ve salt okunur Preview'da kayıt düğmesi kapalı. Gerçek hesap girişi/oluşturma yapılmadı. 212 kontrol ve preview derlemesi başarılı.

## V12 — Topluluk / yeni konu (00:30 çalışma uyanışı)
- Canlı V10 bulgusu: "Mevzuat uzmanları/moderatörler" başlığı altında son üyeler (normal user) gösteriliyordu. Sorgu artık yalnızca admin/moderator; istemci de rol filtresi uygular, rozetler TR/EN; uzmanlık iddiası kaldırıldı, güncel/kısmi hata/bekleme ayrı sayaç durumları, eksik sayaç —. 44px bağlantılar, üyeye gerçek profil bağlantısı; iç içe complementary landmark kaldırıldı. Avatar ARIA adları ve çevrimiçi durum TR/EN, konu satırındaki süs avatarı tekrarlı okumuyor.
- Yeni konu ekranı artık ilk kategoriye sessizce geçmiyor; doğrudan slug/UUID ile seçilen açık kategori, hata/eksik ve yeniden deneme, login returnTo query korunur; title/content minimum kuralları; taslak kaybı onayı ve inline hata, responsive 44px aksiyonlar, preview yazma kilidi.
- Markdown editörü temaya duyarlı; düzenle/önizle yerelleştirilmiş, klavyeden resim seçici, izin verilen MIME ve boyut sınırlı, yükleme sırasında taslak koruma. Önizlemenin canlı medya yazması kapalı. Eski konu ses kaydı yalnızca geçici blob URL'si oluşturuyordu; kalıcı güvenli depolama olmadan ekleme devre dışı, dikte destekleniyor. Shared VoiceInput TR/EN, yalnızca nihai transcript ekler, mikrofon ve timer kapanış temizliği.
- 106/106 unit ve tsc temiz. V12 fixture (yeni konu, sidebar, kayıt olmayan medya işlemleri) ve üretim derlemesi sürüyor.
- Çalışma uyanışı 10 dakika aralığına (00:40–10:00 TR, saatte en fazla 6) sıklaştırıldı; ilk uyanışta V12 sürüyor.
- Markdown önizlemesinde lazy-load boşluğu görüldü; temalı ve yerelleştirilmiş yükleme durumu eklendi, test gerçek zengin metnin görünmesini bekliyor.
- V12 sentetik fixture 32/32: TR/EN 320/390/768/1366, kategori doğru ön seçim/boş seçim/hata sonrası yeniden deneme; gerçek staff filtresi ve normal üyenin listeden dışlanması; Markdown bold önizleme ve düzenlemeye dönüş; taslak iptal onayı ve Escape; preview yayımlama/medya yazma kapalı, 0 gerçek mutasyon. 64/64 hedef responsive smoke (tartışma, yeni konu, arama, profil × 2 dil × 8 genişlik), 0 taşma, HTTP/JS/axe ihlali. 106 unit + 32 fixture + 64 responsive = 202 başarılı.
- V13 sırada: global EngelsizAI panelini native modal, klavye/odak/aria-live, temalar, TR/EN; mobilde sabit düğmenin içeriği örtmesi yerine üst menü/drawer üzerinden erişim. Preview dış AI istekleri yerine açık salt-okunur tasarım; model/üretim API'sinin davranışını değiştirme. Profil yönetimi ve erişilebilirlik ayarları sonraki aşamada.

## V12 yayın durumu
Commit `d230151134b3d420f2611419e053834c993cd92e`; tree `3eed205b2627df1328c05296c551c38424643564`. Vercel `dpl_AGQyEFrAs2qAymptpvGWgZ1xhEtR`, https://engelsizforumtest-bwmx1jzs7-mrcbrbn5361s-projects.vercel.app BUILDING. V13 kaynak işi V12'den sonra başlayacak; READY ve canlı staff listesi doğrulanmalı.
V12 READY doğrulandı; canlı Chrome /discussions 5 gerçek konu, 52 yorum, 44 üye; ekip adı "Community team", 6 Administrator + 2 Moderator, normal üyeler yok. Gözlemlenen gerçek sayılar ayrı public sorgularla geldi; veri yazılmadı.

## V13 — AI asistan ve global erişim (çalışıyor)
V13 kaynak değişiklikleri henüz deploy edilmedi: components/layout/engelsiz-ai.tsx, components/layout/classic-navbar.tsx, components/layout/universal-drawer-menu.tsx, lib/assistant-ui.ts, app/api/copilot/route.ts, app/globals.css. Mobil/masaüstü sabit AI düğmesi kaldırıldı; masaüstü görünür navbar ve tüm ekranlarda drawer açma düğmesi. Native modal, focus/escape/role log, TR/EN, 2000 karakter, async hata ve taslak koruma, preview açıkça etiketli lokal örnek yanıt (harici AI çağrısı yok), canlı model aynı, locale parametresi ve preview route guard. Test edilmesi gereken: navbar/drawer açılış, focus restore, örnek cevap, dış çağrı yok, kısa ekran, iki dil ve temalar, tüm navbar reflow. V12 SHA/tree üzerinden sadece bu yeni dosyaları commit et.
- V14 ileri profil analizi (henüz kodlanmadı): profile edit formu auth context readOnly yerine istemci sonradan set edip kısa süre yazma düğmesi açabiliyor; profil okunamadığında boş alanlar, sessiz temizlik ve avatar refresh'te taslak silinmesi; Link içine Button nested interactive; profil kaydet aynı zamanda erişilebilirlik tercihlerini de gönderiyor (ayrı ayar ekranı varken). Kullanıcı adı/biografi/counter, mevcut şifre alanında ortak PasswordField ve iki dil, preview follow disable, avatar kaldırma onayını iyileştir. Canlı mutasyon yapma.
- V13 fixture 72/72 (TR/EN × dark/light/sepia, XL/high contrast/reduced motion, 320×480–1366×900). Navbar/drawer→native dialog, örnek yanıt, temizle/odak geri verme, Escape/Tab, kısa ekranda mesaj yazma alanı görünür, otomatik axe temiz. İlk testte temizleme sonrası klavye odağı kaybı bulundu; temizle/gönder sonrası giriş alanına odak geri verildi ve altı tema/dil kombinasyonunda tekrar başarılı. Harici AI/TTS ağ isteği 0. Lokal preview /api/copilot POST sentetik guard 403 preview_read_only. Unit 106/106.
- V13 exact preview build temiz; görünüm regresyonu 180/180 (TR/EN × 3 tema × 5 rota × 6 genişlik, XL/yüksek kontrast/reduced motion), taşma/marka/hızlı çubuk/nav aksiyon sorunu yok. 106 unit + 72 modal test + 180 görünüm + 1 preview API guard = 359 kontrol.
- V14 ayrı çalışma başlamıştır: app/profile/page.tsx + lib/profile-draft.ts. V13 commit bunları içermez; profil taslağını sonraki sürümde tamamla/test et.

## V13 yayın sonucu
Commit `6e72361e7c19f561a3b8b051d55de7cc1c6cbf42`; tree `4c25fed49f41b46e8af39ada2ae8f8f88769e109`; Vercel `dpl_5i6xtXqA8R8iJ5yCLcmXtQZGH9X` READY https://engelsizforumtest-cwpsycalp-mrcbrbn5361s-projects.vercel.app. Canlı Chrome /help, navbar "AI assistant" açıldı, native dialog örnek soru ve etiketli yerel cevap gösterdi; gerçek AI isteği gönderilmedi. İlk hidrasyon öncesi tıklama işe yaramadı, yükleme sonrası çalıştı; navbar tıklamalarının hidrasyon öncesi algılanabilirliği sonraki loading/performans turunda ele alınmalı.

## V14 — Profil/rozet/hesap (çalışıyor)
Kaynak: app/profile/page.tsx, lib/profile-draft.ts, app/actions.ts (profil update yalnızca değişen alanlar, sunucu uzunluk kontrolü ve gerçekten satır güncellendiğini doğrulama), components/profile/{avatar-uploader,change-password-card,profile-view-client}.tsx, components/ui/user-badge.tsx, app/__tests__/profile-draft.test.ts, scripts/profile-ui-fixture-audit.cjs ve scripts/fixtures/profile-view-page.tsx.txt. V13 SHA/tree tabanından yalnızca bu dosyaları gönder.
- Profil planı taslak/son kayıt karşılaştırması; legacy kullanıcı adı değişmeden kalır, yalnızca değişen alanlar yollanır, erişilebilirlik tercihleri beklenmedik şekilde tekrar kaydedilmez; başkasının profiline geçerken taslak kaybı onayı, yükleme/başarısız profil ayrı. İç içe Link/Button yok. Fotoğraf ayrı işlem, kaldırma onayı. Footer/sidebar aynı sistem.
- Şifre kartı ortak görünürlük kontrolü, TR/EN validasyon ve oturum kapatma sonucu doğru. Preview follow, avatar, şifre ve profil yazma düğmeleri kapalı. Rozet/online/seviye etiketleri TR/EN, daha okunabilir.
- Unit 111/111 (5 ek profil taslağı testi), typecheck temiz; V14 build ve sentetik profil fixture şu anda çalışıyor. Sentetik signed-in fixture /tmp/ef-admin-fixture içinde user ve profile verileri değiştirildi; test fixture route production/preview'a eklenmez. Profile fixture log /tmp/ef-v14-fixture.log, build /tmp/ef-v14-build.log. V14 henüz deploy edilmedi.
- V14 ek test: 116/116 unit (5 taslak + 5 server update test; 0 satır dönen RLS durumunda başarı sayılmıyor, preview/auth/uzunluk korumaları). Sentetik profil fixture 80/80 (TR/EN × dark/light, 320/390/768/1366; taslak koruma/geri alma, rozet, şifre görünürlüğü, public follow/rozet, 0 gerçek mutasyon). Ek signed-in erişilebilirlik 12/12 (profil + herkese açık profil × TR/EN × dark/light/sepia, XL/high contrast, 0 axe/taşma). Toplam 208 kontrol. Exact preview build başarılı.
- V15 önceliği: AccessibilityProvider cloud preference sync yarışları, preview cloud write denemesi, yanlış "Standard" preset göstergesi, profil çakışması ve TR/EN sesli rehber. Yerel ayarlar ve eski ekranlar çalışmaya devam etsin; canlı kullanıcı tercihleri yazılmadan fixture test et. Erişilebilirlik ayarları sayfası ile detay modalındaki kontrollerin tamamını eşleştir.
