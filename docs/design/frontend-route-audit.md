# EngelsizForum — Sayfa bazlı frontend yenileme ve kalite raporu
**Çalışma hedefi:** 1 Ocak 2027 20:00 (Türkiye saati). Bu rapor yaşayan bir kayıt; tamamlanan sürümler, hâlâ yapılacak işler ve doğrulanan testler ayrı tutulur. Son üretim onayı değildir.
**Kapsam:** 48 sayfa şablonu (44 statik rota + 4 dinamik şablon), ortak menü/footer, modal, tema, mobil, kullanıcı/rol durumları. Üretim ve ana dal değiştirilmez. Canlı Supabase veri/şema/RLS/storage/auth ayarı veya migration yapılmaz; sentetik fixture ve kamuya açık salt-okunur kontrol.
**Referans:** [Engelliler.biz](https://www.engelliler.biz/) ve [Scope Community](https://forum.scope.org.uk/categories/). İlham: okunabilir ve konu odaklı forum listesi, kategori hiyerarşisi, konuyla ilişkili meta, anlaşılır ilk ziyaret. Birebir görsel kopyalama yok.
**Tasarım sistemi:** düz nötr yüzey, tek sakin vurgu, kullanıcı için anlamlı renkler sadece durum/uyarı/erişilebilirlikte; açık/koyu/sepia, yüksek kontrast, XL, azaltılmış hareket; etkileşimler minimum 44px, etiket/klavye/odak, uzun TR/EN metin, yüklenme/boş/hata/geri dönüş, aynı menü/footer. V17 sonrası tüm rotalarda bu standarda göre tekrar kontrol.
**Kanıt:** V6/V8 704 anonim reflow (44 × 2 dil × 8 ölçü), 0 otomatik axe/HTTP/JS/taşma bulgusu o sürümde. Bu, tüm işlevlerin veya güncel sürümün her durumunun doğrulandığı anlamına gelmez. V9–V16 hedeflenen testler ve canlı Preview sürümleri aşağıda. Dinamik rotalar gerçek public örnek veya sentetik ID ile, gizli kullanıcı içeriği okumadan. Kapsam dışı: yasal hesapların güncel mevzuat doğruluğunun uzman teyidi; escrow/DB güvenlik düzeltmesi; gerçek oturumlu mutasyonlar.
Öncelik P0 = veri/gizlilik/yanlış sonuç/bozuk çekirdek işlev, P1 = erişilebilirlik/navigasyon/engelleyici sorun, P2 = görünüm ve küçük ayrıntılar. Durum: **önceki sürüm doğrulandı**, **çalışıyor**, **yeniden denetim bekliyor**; her birinde kalanları ayrı belirt.

## 01:18 başlangıç envanteri — her rota
| Sayfa | Özel bulgu / kullanıcı akışı | Yapılan ve kanıt | Kalan öncelik |
|---|---|---|---|
| / | Eski büyük hero ve sponsor/istatistik önceliği, tüm veri bekletmesi | V10 ayrı veri yükleme ve kamuya açık konu akışı; V17 kompakt giriş, ölçülü renk, konu listesi ve kategori sayıları, 72 sentetik kontrol; yeniden derleme/XL taşma kontrolü sürüyor | P1 ilk boyama, SSR public içerik, kategoriler/SEO; V17 tam görsel tekrar |
| /discussions | Yalnız ilk 20 konu araması, URL filtre kaybı, sayfalama hatasında listenin silinmesi | V10 tam kamuya açık arama, URL filtre, 26 fixture içinde sayfalama/boş/hata; V12 sidebar gerçek ekip; V13 klavye/AI | P1 yoğun konu listesi/etiketler ve yeni palette tekrar, mobil CTA ve loading |
| /discussions/[id] | Yorum/beğeni/AI/sesli erişim, uzun içerik ve nested yanıtlar | V9 native alert yerine toast; önceki gerçek kamuya açık temsilci konu gezisi | P0 yetki/preview mutasyon ve AI dış çağrı; P1 yorum error/retry/odak, ardışık tarih, uzun kod/resim; sentetik detay |
| /discussions/new | Kategori seçimi, hata, Markdown preview ve taslak kaybı | V12 32-fixture, gerçek Markdown, draft onayı, preview yazma kapalı, responsive 64 kapsamı | P1 yüklenme ve editör renk/klavye, mobil açık CTA; gerçek üretim gönderimi denenmedi |
| /category/[slug] | Kategori adı/desc, özel kategoriye erişim, konu listesi | V10 33 public kategori, ÖTV örneği ve sports→forum; kategori URL filtresi | P0 özel kategori sızıntısı/404; P1 tüm public slug envanteri, alt kategori sayım/boş ve uzun metin |
| /search | Kategori seçimi hazır değilken filtre yok sayılıyordu | V10 typed public sorgu, 26 fixture içinde gerçek filtre/resets/error | P1 klavye/sonuç sayımı, erişilebilir arama, noindex, yenilenen palette |
| /communities | Boş üye toplulukları ile kategori dizini ayrımı | V6 gerçek public 33 kategori; topluluk kaydı yoksa gerçek boş durum | P1 kategori/üye topluluğu ayrımı ve yeni tema, kart yerine okunabilir liste, açık create/empty |
| /communities/[id] | Dinamik ID, üyelik ve boş olmayan/boş durum | Önceki genel reflow; gerçek topluluk kaydı yok, fake ID ayrı | P0 kimlik/yetki, P1 sentetik gerçek detay ve action write guard; gerçek üretim testi yok |
| /messages | Giriş, konuşma listesi, DM, voice ve scroll/başarısızlık | V7/V8 32 sentetik reflow, server membership guard, preview yazma kapalı; V18 taslak/scroll/çok satır/odak/ses work in progress | P0 gerçek unread_count backend 0 ve özel voice storage; izinsiz değişmez. P1 fixture interaction ve mobil/tema |
| /profile | Profil taslağı, avatar, şifre, rozet | V14 80 fixture + 12 a11y; değişen alanlar, hata ve taslak, readOnly | P1 ortak renk/uzun ad/oturum değişimi; güvenlik ve gerçek mutation ayrı |
| /profile/[id] | Herkese açık profil, takip, rozetler ve son tartışmalar | V14 canlı public profil /profile/miracbirben ve 80/12 fixture; preview follow kilidi | P1 silinmiş/bulunmayan üye, dinamik route, numara ve meta/canonical |
| /tercihler | Okuma presence/gizlilik ve ayarların tutarlılığı | V15 erişilebilirlik merkezi gizliliği korur, temel reflow | P0 hesap tercihleri/işlem başarısızlığı; P1 bu ayrı sayfada eski toggle ve UI, sentetik kayıt/restore |
| /accessibility-settings | Senkron yarışları, aynı anda profiller, cihaz/hesap | V15 405, 18 preview + 20 mock-cloud, 180 görünüm, gerçek preview hearing switch | P1 tüm profil kombinasyonu, klavye ve okunabilirlik + yeni palette; ekran okuyucu kullanıcı testi ayrı |
| /accessibility | Beyan ve ayar/yardım linkleri | Ortak ResourcePage, V6 16 reflow, footer bağlantısı | P1 güncel, iddiasız erişilebilirlik beyanı, belge ve denetim linkleri; bağımsız WCAG değerlendirmesi |
| /help | Rehber giriş, soru cevap, tüm linkler | Ortak ResourcePage, V13 AI modal, V15 responsive/appearance | P1 tüm accordion/CTA/klavye, alt rehber linkleri, iki dil |
| /yardim | Eski Türkçe alias ve yeni rehber | Önceki 16 reflow; canonical sayfa ile uyum | P1 alias/redirect doğrula, linklerin geri navigasyonu, tek canonical |
| /yardim/erisilebilirlik | Eski erişilebilirlik rehberi alias | Önceki reflow ve footer rotası | P1 canonical erişilebilirlik içerik ve linkler, no duplicate index |
| /about | Misyon, topluluk, rehber, hesaplayıcı ve erişilebilirlik bağlantıları | Ortak ResourcePage; V6 16 reflow | P2 her bağlantılı alt sayfaya erişim, marka/iddia doğruluğu, yeni palette |
| /hakkimizda | Eski about alias | Önceki 16 reflow | P1 canonical/redirect, aynı kaynak ve dil |
| /security | Güvenlik/Gizlilik açıklaması | Ortak ResourcePage önceden reflow | P1 açıklama sınırları, bağlantılar/FAQ, güvenlik iddiası gerçek teyit, erişilebilir metin |
| /privacy | Gizlilik politikası | Ortak PolicyPage, 16 reflow | P1 okunabilir başlıklar, anchor, çerez ve gerçek kullanım; hukuk uzmanı teyidi ayrıca |
| /terms | Topluluk ilkeleri/kullanım şartları | PolicyPage ve 16 reflow | P1 bölüm bağlantıları, anlaşılır TR/EN ve kural linkleri; hukuki teyit ayrı |
| /brand | Marka dosyaları ve kullanım | ResourcePage, footer erişimi | P2 doğru asset linki, indirme ve ölçü, alt metin; logoları koru |
| /tools | Dijital araçlar dizini | ResourcePage, temel reflow | P1 her araç gerçek bağlantısı, filtre, boş ve hata; MCP/AI ayırımı |
| /visitor-stats | Sayaçların gerçek durumu, veri yüklenmesi | ResourcePage, V6 anon smoke | P1 sahte metrik yok, no data/error/refresh, kişisel veri sızıntısı yok, SEO değerlendirme |
| /hesaplama | Yedi hesaplayıcıya yönlendirme | V7 ortak ResourcePage/7 link, V15/V17 görünüm kontrolü | P1 tamamı doğru route, açıklama/ön bilgilendirme, mobil |
| /hesaplama/balthazard | Engel oranı girişleri ve birleştirme sonucu | V7 form işlevleri ve ortak calculator, mevcut hesaplama AST korunmuş | P1 geçersiz/0/100, klavye, sonuç ve reset; resmi uygunluk iddiası yok |
| /hesaplama/otv | Araç fiyat/rapor/vergiler, sonuç uyarısı | V7 42 hesaplayıcı etkileşim paketi; ortak calculator | P0 yasal güncellik ayrı uzman teyidi; P1 giriş birimleri, locale, sonuç, min/max, küçük ekran |
| /hesaplama/erken-emeklilik | Sigorta/çalışma yılı, rapor, koşullar | V7 mevcut formülü koruyarak workspace | P0 mevzuat tarih/varsayım; P1 giriş koşulları ve sonuç tablosu/boş |
| /hesaplama/vergi-indirimi | Derece, brüt/net ve dönem, sonuç | V7 workspace / AST korunması | P0 mevzuat ve yıl teyidi; P1 uzun sonuç, input, kontrast ve TR/EN |
| /hesaplama/engelli-ayligi | Gelir, hane/rapor ve sonuç | V7 workspace / 42 fixture paketi | P0 güncel yardım tutarı bağımsız teyit; P1 input hata, tablo, birim, mobil |
| /hesaplama/evde-bakim | Hane/gelir, eşik ve hak sonucu | V7 workspace / 42 fixture paketi | P0 resmî eşik doğrulaması ayrı; P1 küçük ekran, değer/birim ve görünüm |
| /hesaplama/kidem-ihbar | Kıdem/ihbar, süre/maaş, birim | V7 workspace / 42 fixture paketi | P0 iş hukuku değerleri ve tarih ayrı; P1 yanlış süre/0, tablo ve akış |
| /login | Oturum açma/inline hata, doğrulama, dönüş adresi | V11 42 mock auth, 64 responsive paketi, canlı preview | P1 klavye/autofill/loading, palette; gerçek hesap şifresi test edilmez |
| /register | Kayıt, doğrulama, şifre kuralları | V11 preview yazma kapalı, form/42 fixture paketi | P0 gerçek auth/mutation aşaması sonra; P1 koşullar/inline hatalar |
| /auth | Eski giriş rotası, yönlendirme | V6/V11 gate responsive | P1 doğru /login yönü, noindex, geri davranışı |
| /auth/callback | OAuth/email doğrulama geri dönüşü | V11 ortak AuthCard, V6 auth gate reflow | P0 recovery/callback yetkisi, gerçek auth backend kullanıcı sonrası; P1 state/error/redirect |
| /auth/forgot-password | Kurtarma epostası, yeniden deneme, cooldown | V11 42 fixture, preview resend kapalı | P1 okunabilir geri bildirim ve rate, gerçek email atılmaz |
| /auth/reset-password | Geçerli/geçersiz kurtarma oturumu ve form | V11 invalid reset fixture ve preview yazma kilidi | P0 gerçek recovery session doğrulama ayrı; P1 form/keyboard/error |
| /oauth/authorize | İzin ekranı, uygulama ve redirect | Önceki V6/OAuth consent bilingual, güvenli redirect source | P0 preview token issuance kapalı, fake consent deny/allow, no secrets; P1 dönüş ve mobile |
| /developer | Eski portal yönlendirmesi | V6 alias smoke | P1 canonical /developers ve route transitions |
| /developers | Uygulamalar, docs, OAuth, button/widget, REST, console, WebMCP | V9 16 dialog fixture; V16 hedef responsive 16×2 dil kapsamı; preview readOnly | P0 stale session/secret/console; P1 7 sekmede detaylı redesign, semantik tab, form/retry/widget gerçek test, iki dil, font/renk |
| /webmcp | MCP schema, araç seçimi, directory, config, native/polyfill, sync | V16 223 kontrol; 31 şema, 60 UI fixture, canlı yerel JSON, 0 live call, no fake success | P1 yeni palette, browser registry 12 ile 31 farkı, ek safe local araç/callback ve docs; native çalışması ayrıca |
| /widgets | Widget ayar ve örnek kodlar | V6 anon reflow | P1 tüm generator kontrolü/önizleme, tema, copy/download, gerçek endpoint testi; ayrı external site testleri yok |
| /admin | Yönetim genel bakış, rapor sayaçları, role erişim | V7/V9 48 sentetik yönetici reflow ve role guard | P0 yetki/gizlilik, gerçek admin oturumu yok; P1 dashboard navigation, doğru sayaç/empty/error |
| /admin/content | Moderasyon ve rapor kuyruğu, pin/lock/delete | V9 hata/boş ayrı, bağlamsal onay, 48 fixture paketi, preview kilitli | P0 moderation role ve işlem feedback; P1 tüm filtreler, report details, queue, mobile ve keyboard |
| /admin/users | Üye rol/verifikasyon/rozet ve hesap işlemleri | V9 48 fixture paketi, native confirmation, preview kilitli | P0 rol ve yüksek yetki eylemlerine doğrulama, sandbox kullanıcı yönetimi; P1 filtre/pagination/erişim/bağlantılar |
| /admin/categories | Kategori listesi, oluştur/düzenle/sil/sıra | V7/V9 synthetic 48 reflow, write disabled | P0 hiyerarşi/aynı slug ve yetki; P1 yeni/düzenle, parent seçimi, mobil form ve hata |
| NOT-FOUND / ERROR / LOADING (ortak) | Beyaz yüklenme, bulunamayan sayfa, gerçek ağ hatası, sayfa geçişleri | V6 theme-aware skeleton/route; V13 modal ve V15 bootstrap | P1 404/500/loading üç tema/iki dil, route announcer ve hidrasyon öncesi tıklama; geçiş ölçümleri |

## Sürüm ve test kayıtları
- V9–V16 ayrıntıları ve tam SHA/Preview adresleri: [frontend-10h-progress.md](./frontend-10h-progress.md).
- V15: 405 doğrulama; V16: 223 doğrulama. Kapsamlar örtüşebilir; toplamı benzersiz test gibi göstermiyoruz.
- V17: ana sayfa 72 fixture kontrolü, 108 normal tema kontrast kontrolü başarılı; 6 XL/390 home reflow hatası bulunup düzeltildi, yeniden test bekliyor. V18: DM kaynağı çalışma aşamasında.
- Raporun son aşamasında her satıra son Preview sürümü, 2 dil + 8 genişlik, semantic/keyboard, tema ve durum kanıtı eklenecek. Test edilemeyen alanlar açıkça bırakılacak.

## V17 ilk normal reflow matrisi (01:20)
Bu kaynak koşusunda yeni renkler ve kompakt giriş vardı; küçük ekran XL için ayrı düzeltme/ikinci exact test gerekiyor. Her satır 8 ekran × 2 dil (320,390,768,960,1024,1250,1366,1920).

| Rota | TR | EN |
|---|---|---|
| / | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /accessibility-settings | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /developers | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /discussions | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /discussions/new | 8 ekran, taşma 0, axe 0, JS 0 · anonim gate | 8 ekran, taşma 0, axe 0, JS 0 · anonim gate |
| /help | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama/balthazard | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama/engelli-ayligi | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama/erken-emeklilik | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama/evde-bakim | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama/kidem-ihbar | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama/otv | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /hesaplama/vergi-indirimi | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |
| /webmcp | 8 ekran, taşma 0, axe 0, JS 0 | 8 ekran, taşma 0, axe 0, JS 0 |

Bu koşuda 240/240 normal reflow, HTTP/JS/axe problem yok. Dinamik category/discussion/profile örnekleri bu yerel koşuda veri döndürmediği için sonraki sentetik/public koşuda ayrı test.

## 01:23 — Yönetim derin kaynak incelemesi (V20 adayı)
- **/admin:** genel bakış sayıları gerçek count sorgusu; eylem linkleri metrik kutularında değil, ayrı workspace listesinde. Rapor/rozet/verified metrik arızasında — doğru fakat `error` durumu açık değil. Admin role ve moderator role görünümü farklı; `getStaffAccess` sunucu tarafı değişmeyecek. Metrik uygun hedefe tıklanır, yetki yoksa bağlantı gösterilmez; current nav ve okunabilir boş/hata durumu.
- **/admin/content:** içerik moderasyonu yanında ReportQueue, yalnız pending/all filtresi, `r.status` ham enum ve `toLocaleDateString()` locale eksik. Yenileme hatası eski kayıtları saklamıyor; başka kayıtlar da tıklanabilirken pending state tek ID; resolve/dismiss için onay yok. Ayrı yüklenme/success/action error, TR/EN durum, sonuç sayısı, onay ve 44px, preview guard; gerçek moderasyon yazması yok.
- **/admin/users:** role/verification/badge üçü ayrı ama sayaçlar load öncesi 0, listelenen üye sınırı/total ayrımı, account_status ham string; rol select doğrudan işlem başlatıyor. Açık seçim/onay, filtre temizleme, sayfalama, gerçek yüklenen sayı, fail/retry ve mevcut liste korunmalı. Admin kendi rolünü değiştiremez, mevcut güvenlik politikası katı. Yeni kısıtlama/bann işlemleri veritabanı aşamasına bırakılacak.
- **/admin/categories:** mevcut create/edit ve parent/sıra/slug kaydı var; listede gerçek hiyerarşi görünümü zayıf, parent select yalnız kendisini hariç bırakıyor, descendant seçilebiliyor (server cycle guard ayrı). URL otomatik öneri (TR transliteration), benzersiz slug, parent/descendant filtre, sıra/empty/error, preview düzenlemesi açık fakat kayıt kapalı. Silme yok; DB veya veri işlemleri eklenmez. 

## 01:25 — SEO kaynak envanteri düzeltmesi ve öncelik
İlk bulgunun kapsamı netleştirildi: `app/layout.tsx` genel canonical ve OG URL ana sayfa; 18 route alt layout'u kendi metadata'sını zaten sağlıyor (hesaplayıcılar ve about/help/policy/dev dahil), bu nedenle yanlış canonical **her sayfada** değil. /webmcp, /widgets, /tools, /visitor-stats, /messages, /login, /register, /auth/*, /admin/*, /discussions/new, /search ve /accessibility-settings gibi kendi metadata'sı olmayan rotalar özel incelenecek. Ana layout'ta çok uzun anahtar kelime doldurma listesi (il/ilçe/tıbbi/haklar, eski 2026 tutarları), tek dil dil-alternate ve tüm sayfalara OG homepage; kısa gerçek içerik tabanlı title/description, uygun private noindex, canonical ve robots, dinamik public veri yalnızca izinli read. /communities/[id] şu anda gerçek public grup veya category redirect; sitemap gerçek public community kaydı varsa eklenmeli, kategori URL'yi duplicate üretmemeli. Bu SEO aşamasında DB yapılandırması/değişikliği yok. Preview noindex/no-crawl korunacak; sonuçlar HTML/meta ve sitemap sözleşmesiyle test edilecek.

## V17 exact — 44 statik rota tek tek normal görünüm sonucu (01:26 TR)
Veriler exact V17 derlemesinden; ilk 82 route state ve son altı EN Chromium kaynak çöküşü sonrası temiz ayrı tekrar. Birleştirme 88 benzersiz page state, **704/704** breakpoint, 0 yatay taşma, HTTP/redirect, JS, otomatik axe. Gate satırları sadece anonim erişim; signed-in ayrı fixture.

| Rota | TR sekiz ekran | EN sekiz ekran | Geçiş / sınır |
|---|---|---|---|
| / | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /about | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /accessibility | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /accessibility-settings | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /admin | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /admin/categories | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /admin/content | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /admin/users | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /auth | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /auth/callback | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /auth/forgot-password | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /auth/reset-password | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /brand | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /communities | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /developer | 8/8 · 0 hata | 8/8 · 0 hata | Yönlendi: /developers |
| /developers | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /discussions | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /discussions/new | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /hakkimizda | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /help | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama/balthazard | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama/engelli-ayligi | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama/erken-emeklilik | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama/evde-bakim | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama/kidem-ihbar | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama/otv | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /hesaplama/vergi-indirimi | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /login | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /messages | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /oauth/authorize | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /privacy | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /profile | 8/8 · 0 hata | 8/8 · 0 hata | Anonim gate; yetkili fixture ayrı |
| /register | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /search | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /security | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /tercihler | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /terms | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /tools | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /visitor-stats | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /webmcp | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /widgets | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /yardim | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |
| /yardim/erisilebilirlik | 8/8 · 0 hata | 8/8 · 0 hata | HTTP 200 |

**Dinamik 4 şablon:** /category/[slug], /discussions/[id], /communities/[id], /profile/[id] kaynak ve önceki public/fixture kanıtı yukarıda; son exact test bu dört şablonu otomatik keşfedemedi, güncel temsilci fixture testi ayrı yapılacak.
**V17 diğer kanıtlar:** 72/72 home synthetic (3 tema × 2 dil, gerçek olmayan örnek içerik, filtre ve kategoriler), 180/180 XL/high-contrast/reduced-motion appearance, 108/108 normal renk/kontrast spot (önceki aynı palette source; XL düzeltmesi yerleşim içindir), 131/131 unit. Toplam 1195 kapsam kontrolü; farklı test setleri örtüşebilir.

## V18 /messages DM ayrıntılı doğrulama (01:28)
- Mobil liste ve konuşma: keyboard focus sohbet başlığına, geri listede seçilen konuşmaya; seçilen silinmiş konuşma güvenli listeye döner. Oturum değişiminde yerel taslaklar temizlenir; konuşma başına taslak korunur. Uzun yazı çok satır, Ctrl/⌘+Enter gönder, sıradan Enter newline. Başarısız gönderimde taslak geri gelir, başka konuşmaya geçildiyse aynı hesap içinde koruma. Yeni mesajda eski konum ve yeni mesaj butonu, gün ayırıcı/time, erişilebilir yüklenme, geçici hata mevcut geçmişi silmez. Manuel history refresh. Voice player aynı anda bir ses, seek güvenli, preload none, legacy data audio CSP'yi gevşetmeden sınırlı local blob, 3 saniye sentetik sessiz audio ile test.
- **34 preview / 38 fake local**: TR/EN, 320/390/768/1366/1920, scroll, focus, error/retry, date, audio play/pause/rate, preview 0 writes, simulated send failure/retry/draft; 32 normal anonymous gate reflow /messages ve /profile, 131 unit ve exact build. V18 235 kapsam kontrolü. Gerçek DM hiçbir zaman okunmadı; sahte .env ve in-memory test. Gerçek okunmamış sayı ve voice storage/RLS ayrı kullanıcı onaylı veri aşamasına kalır.

## V19 /developers çalışma alanı ayrıntısı (01:34)
- Ölçülü başlık/7 erişilebilir tabpanel (ok/Home/End, roving focus), çok küçük yazı ve gölgeli kutu kaldırma, scroll code/table bölgelerinin klavye focus etiketi. App list request stale account race, secret/token hesap değişiminde temizlenir; gerçek mutasyon sonucu eski hesaba dönmez; preview yazma kapalı. Form labels, console same-origin endpoint, invalid JSON açık hata ve mock result, gizli bearer password field ve ağ hatası/yanıt ayrımı. Widget test artık sekmeye girildiğinde otomatik script enjekte etmez; explicit endpoint check doğrulanmış yanıt, canlı test düğmesi yükleyip gerçek fonksiyonu çağırır. Sign-in button gerçek green/dark kontrastı ve theme-aware asset cards, indirilebilir assetler korunur.
- **88/88** 7 tab × TR/EN × 4 genişlik + axe (ilk docs scroll ve sign-in contrast/select etiketi bulguları giderildi), 16/16 mevcut modal fixture (create/edit, Escape/focus, preview save disabled), 80/80 responsive (developers, developer alias, WebMCP, widgets, OAuth authorize; anonim gate ayrı), 131 unit, exact build. Toplam 315 kapsam kontrolü. Gerçek uygulama, OAuth token veya gizli anahtar değiştirilmedi. Geliştirici portalı sayfası güncel UX test edildi; canlı API üretim sonuçlarının doğruluğu ayrıca backend aşaması.

## V22 information/resource source inspection
- Shared ResourcePage used by about/help/accessibility/security/tools/brand/calculator hub/visitor stats and aliases: oversized heading boxes, three-column card tiles and decorative icon fills, literal purple action instead of neutral accent. New document-like compact headings and paired link rows, underline and actual route, status colour separate. Policy page anchors keep sticky offset and narrow one-column. Brand original files verified locally (PNG 512×512, 1200×630, 180×180, 192×192, 48×48); no generated brand replacement. About links cover existing accessibility/community/calculators/developers/security/statement. Help FAQ storage updated to device + explicit account sync, hotkey Alt+A actually implemented in lib/hotkeys and navbar; report instructions do not claim a non-existent DM report action. Accessibility statement had legacy #text-size and #preferences links missing after V15, IDs restored with scroll margin; /yardim/erisilebilirlik alias shares actual content. Security text makes no absolute assurance; no user data sharing. Actual per-route link/FAQ/hash fixture needed before V22 release.

## V20 staff pages — route-specific test evidence
- /admin: metric definitions use valid dl/dt/dd structure (initial axe finding resolved), permission-aware nav and exact current route.
- /admin/content: localized report status and action confirmation, retained data on failure, content filters/pagination and action-specific error; report resolution exercised in isolated synthetic local mode.
- /admin/users: real total vs loaded count, pagination, role draft + explicit apply, self-role disabled, distinct verification and badge filters, role/award exercised only against mock action.
- /admin/categories: ordered accessible parent tree, descendant/cycle/slug checks and explicit URL-change confirmation, mock new category save.
- Signed-in synthetic admin preview **84/84**, moderator preview **42/42** (users/categories denied, accessible nav excludes those entries), isolated synthetic local admin **87/87** including report/role/badge/category actions. All true write paths used fake .env and action stubs only. Actual production admin data and role changes were not tested or modified.

### V22 /visitor-stats and /widgets — additional source fixes
- Visitor monitoring previously initialized preview=false until effect, swallowed fullscreen/clipboard errors, read and heartbeat were coupled, refresh continued in background. Uses synchronous preview read-only context, abort/sequence, pauses hidden document, optional device signal cannot write in preview, invalid counts fail closed while last successful observations remain. Separate signal/read errors; fullscreen/voice supported controls and accessible copy feedback.
- Widget portal had dormant position state, gradient styling, non-existing MCP tool name, Turkish-only copy messages and script injected into live forum (overwriting its host preferences). Real tool name/schema (Balthazard rates), explicit isolated demo sandbox, copy plus download for each snippet, bilingual help and neutral palette. Embed client rebuilt with scoped styles, readable controls, keyboard/Escape/focus, pressed state, language from host, reset truly clears link highlighting and restores original font. No absolute WCAG claim, no backend settings changed. Resource and widget behavior fixture pending.
- V20 exact build completed and 135/135 unit passed; four admin anonymous routes × two languages × eight widths **64/64**; zero HTTP, JS, overflow or axe failures. Total **412** checks (135 unit + 84 admin preview + 42 moderator preview + 87 mock local + 64 anonymous reflow). Signed-in and anonymous tests are distinct.

## V21 derin sayfa taraması: TR, koyu tema, 390 ve 1366 px (01:54)
44 statik rota (88 ekran gözlemi): 0 ölçülen yatay taşma, 0 beklenmedik HTTP/JS/axe, 0 aynı sayfa bozuk hash, 0 görünür gradient. /auth istemci yönlendirmesi ilk testte yarıştı; yeni yöntemle ayrı tekrar başarılı. Küçük hedef ve küçük metin gözlemleri bağlama göre yorumlanmalı. Önceki 704 responsive testinden ayrı.

| Rota | Görünür başlık (ilk) | Kontrol sayısı M/D | Bağlantı M/D | Bulgular |
|---|---|---:|---:|---|
| / | H1 EngelsizForum | 9/9 | 23/23 | Topluluk (10px) |
| /about | H1 Bilgiye ve topluluğa eşit erişim | 0/0 | 8/8 | Ölçülen kritik bulgu yok |
| /accessibility | H1 Erişilebilirlik beyanımız | 0/0 | 7/7 | Ölçülen kritik bulgu yok |
| /accessibility-settings | H1 Erişilebilirlik merkezi | 35/35 | 3/3 | Yazı boyutunu küçült (29×44 px); Yazı boyutunu büyüt (32×44 px) |
| /admin | H1 Yönetim alanı | 0/0 | 2/2 | Ölçülen kritik bulgu yok |
| /admin/categories | H1 Yönetim alanı | 0/0 | 2/2 | Ölçülen kritik bulgu yok |
| /admin/content | H1 Yönetim alanı | 0/0 | 2/2 | Ölçülen kritik bulgu yok |
| /admin/users | H1 Yönetim alanı | 0/0 | 2/2 | Ölçülen kritik bulgu yok |
| /auth | H1 Üye Girişi | 6/6 | 3/3 | Ölçülen kritik bulgu yok |
| /auth/callback | H1 Giriş doğrulanıyor, lütfen bekleyin... | 0/0 | 1/1 | Ölçülen kritik bulgu yok |
| /auth/forgot-password | H1 Şifremi Unuttum | 2/2 | 2/2 | Ölçülen kritik bulgu yok |
| /auth/reset-password | H1 Geçersiz Bağlantı | 0/0 | 3/3 | Ölçülen kritik bulgu yok |
| /brand | H1 Engelsiz Forum görsel kimliği | 0/0 | 11/11 | Ölçülen kritik bulgu yok |
| /communities | H1 Topluluklar ve ilgi alanları | 2/2 | 34/34 | Ölçülen kritik bulgu yok |
| /developer | H1 Uygulamalar ve entegrasyonlar | 7/7 | 3/3 | Ölçülen kritik bulgu yok |
| /developers | H1 Uygulamalar ve entegrasyonlar | 7/7 | 3/3 | Ölçülen kritik bulgu yok |
| /discussions | H1 Topluluk Tartışmaları | 8/8 | 7/7 | Ölçülen kritik bulgu yok |
| /discussions/new | H1 Giriş Yapılması Gerekiyor | 0/0 | 1/1 | Ölçülen kritik bulgu yok |
| /hakkimizda | H1 Bilgiye ve topluluğa eşit erişim | 0/0 | 8/8 | Ölçülen kritik bulgu yok |
| /help | H1 Nasıl yardımcı olabiliriz? | 0/0 | 9/9 | Ölçülen kritik bulgu yok |
| /hesaplama | H1 Hesaplama merkezi | 0/0 | 10/10 | Ölçülen kritik bulgu yok |
| /hesaplama/balthazard | H1 Balthazard Oran Birleştirme Robotu | 7/7 | 14/14 | Oranı sil Branş 1: (32×44 px); Oranı sil Branş 2: (32×44 px) |
| /hesaplama/engelli-ayligi | H1 2022 Engelli Aylığı Muhtaçlık Testi (2026) | 6/6 | 14/14 | Ölçülen kritik bulgu yok |
| /hesaplama/erken-emeklilik | H1 Engelli Erken Emeklilik Şartları Hesaplama | 5/5 | 14/14 | Ölçülen kritik bulgu yok |
| /hesaplama/evde-bakim | H1 Evde Bakım Maaşı Gelir Testi (2026) | 5/5 | 14/14 | Ölçülen kritik bulgu yok |
| /hesaplama/kidem-ihbar | H1 Kıdem ve İhbar Tazminatı Hesaplama (2026) | 8/8 | 14/14 | Ölçülen kritik bulgu yok |
| /hesaplama/otv | H1 Engelli ÖTV İndirimli Araç Hesaplama (2026) | 7/7 | 14/14 | Ölçülen kritik bulgu yok |
| /hesaplama/vergi-indirimi | H1 Engelli Gelir Vergisi İndirimi Hesaplama (2026) | 5/5 | 14/14 | Ölçülen kritik bulgu yok |
| /login | H1 Üye Girişi | 6/6 | 3/3 | Ölçülen kritik bulgu yok |
| /messages | H1 Özel Mesajlar (DM) | 0/0 | 1/1 | Ölçülen kritik bulgu yok |
| /oauth/authorize | H1 Eksik OAuth parametreleri | 0/0 | 1/1 | Ölçülen kritik bulgu yok |
| /privacy | H1 Gizlilik politikası ve KVKK | 0/0 | 8/8 | Ölçülen kritik bulgu yok |
| /profile | H1 Profil ve tercihler | 0/0 | 1/1 | Ölçülen kritik bulgu yok |
| /register | H1 Topluluğa Katıl | 6/6 | 4/4 | Ölçülen kritik bulgu yok |
| /search | H1 Forumda ara | 4/4 | 8/8 | Ölçülen kritik bulgu yok |
| /security | H1 Güvenli bir dayanışma ortamı | 0/0 | 5/5 | Ölçülen kritik bulgu yok |
| /tercihler | H1 Tercihler | 3/3 | 3/3 | Açık (48×28 px); Kapalı (48×28 px) |
| /terms | H1 Kullanım kuralları ve topluluk ilkeleri | 0/0 | 9/9 | Ölçülen kritik bulgu yok |
| /tools | H1 Erişilebilirlik ve hesaplama araçları | 0/0 | 9/9 | Ölçülen kritik bulgu yok |
| /visitor-stats | H1 Ziyaretçi istatistikleri | 6/6 | 1/1 | Ölçülen kritik bulgu yok |
| /webmcp | H1 MCP & WebMCP | 43/43 | 3/3 | Ölçülen kritik bulgu yok |
| /widgets | H1 Erişilebilirlik ve WebMCP widget’ı | 4/4 | 0/0 | Ölçülen kritik bulgu yok |
| /yardim | H1 Nasıl yardımcı olabiliriz? | 0/0 | 9/9 | Ölçülen kritik bulgu yok |
| /yardim/erisilebilirlik | H1 Erişilebilirlik beyanımız | 0/0 | 7/7 | Ölçülen kritik bulgu yok |

Düzeltme sırası: V22 sponsor etiket 10→12+ px, erişilebilirlik A−/A+ gerçek 44×44, tercih switch 48×44 hedef; V23 Balthazard sil düğmeleri 44×44. V22 ve V23 üzerinde tekrar ölçülmeli. Anonim gate arkasındaki özel sayfalar ayrı fixture ile doğrulanır.

## V21 statik SEO doğrulaması (01:54)
44 rota × TR/EN ham SSR Googlebot HTML **88/88** doğru title/description, locale, canonical ve preview noindex. robots.txt preview tüm crawler engelli, sitemap.xml preview boş (2 ek kontrol). 141/141 unit dahil exact V21 build başarılı. Canonical aliaslar /developer→/developers, /hakkimizda→/about, /yardim→/help, /yardim/erisilebilirlik→/accessibility; /auth sunucu/istemci yönlendirmesi hesap erişimi olarak noindex. Her dinamik şablon aşağıdaki sentetik fixture ile ayrı kontrol edilecek.

### Dynamic page privacy gates and HTTP status
All four actual dynamic templates rendered with synthetic data, 64/64 normal responsive observations TR/EN; no private or missing fixture secrets appeared in the gate HTML/visible text. Initial test expected HTTP 404 for every unavailable route. Next.js 15's documented streaming not-found behavior returns 200 after streaming has begun; the correct validation is unavailable UI and noindex with no leaked content (404 when non-streamed). Reference: https://nextjs.org/docs/15/app/api-reference/file-conventions/not-found. Gate-only regression repeats those assertions; V22 also replaces the old Turkish-only nested-button fallback with a bilingual themed not-found page and direct semantic links.

## V23 detailed calculator input source findings (01:53–01:58)
The seven existing client calculation formulas remain unchanged; 2026 monetary/legislative model values are displayed as recorded estimates, not verified 2027 eligibility. Exact legal values need independent official-source assessment before any future data revision.
| Page | Specific input/presentation findings | V23 frontend change (test pending) |
|---|---|---|
| /hesaplama/balthazard | Empty field treated as 0; zero shown as blank; >99 silently clamped; 32px remove target; shifting dynamic indices could keep stale drafts | Explicit invalid draft, required 0–99, zero visibly 0, 44px delete, remount when row count changes; existing combine formula retained |
| /hesaplama/otv | Empty/negative converted to zero and a false-looking estimate; step=5000 excluded ordinary whole lira values; purple preset badges | Draft validity, min positive, integer input, selected preset marked and neutral, 2026 model/eligibility note; price threshold logic unchanged |
| /hesaplama/erken-emeklilik | Empty date null result, future date could produce misleading requirement; payment-day out-of-bounds value accepted | Date bounds and required state, payment days validation, clear pending state instead of stale result; existing insurance/degree choices untouched |
| /hesaplama/vergi-indirimi | Empty salary became 0; irregular salary stepped in 500; invalid custom entry silently fell back to default discount | Valid positive salary, ordinary lira accepted; optional custom decimal value validates only when filled; reset clears draft; 2026 note |
| /hesaplama/engelli-ayligi | Blank household count converted to 1; zero income/rate displayed blank; out-of-range household count | Explicit count/income/rate bounds, zero not blank, distinct incomplete display; existing switches and model kept |
| /hesaplama/evde-bakim | Household count silently defaulted; income 0 blank vs empty; no current-year model note | Required count and nonnegative income, visible 0, invalid draft prevents misleading conclusion, model year clear; report and dependency toggles unchanged |
| /hesaplama/kidem-ihbar | Years/months/days silently normalized, blank split period; salary/perks steps excluded ordinary amounts; mixed saturated panels | Explicit years/months/days bounds + zero, salary and perks valid integer values, neutral status panels, 2026 date caveat, original calculation retained |
Shared CalculatorDetail: visible invalid field message associated by aria-describedby; no stale result or live summary while draft invalid; reset reconstructs default input even if committed value did not change. Scoped compact panels, consistent neutral accent, min 44px controls, larger text. Tests planned: all seven, TR/EN and three normal themes, empty/invalid/zero, valid changed result, reset, mobile reflow and axe.
- Dynamic gate retry **14/14** confirmed all signed-out gates: private/missing category/discussion/community 404 view/noindex (streamed HTTP 200), members-only profile generic metadata and gated visible content, no fixture names/content leaked. Combined public template reflow 64/64 + 14 gate checks = 78. V21 exact 141 unit + 90 metadata + 88 detailed static screen observations + 78 dynamic = **397** scope checks successful. Dynamic test is an isolated mock, not evidence of real account or live RLS behavior.

## V22 resource, accessibility, monitoring and widget test (02:03)
- 16 resource/alias pages individually tested in TR/EN at 320/390/768/1366/1920: **160/160**, zero overflow/HTTP/JS/axe. Includes about, accessibility statement/settings, brand, help, privacy, security, terms, tools, calculator hub, visitor stats, widgets, hakkimizda, tercihler, yardim, yardim/erisilebilirlik. **87** internal link/anchor checks successful (same-document history/hash changes intentionally have no new HTTP response). Actual target IDs and responses validated.
- /accessibility-settings and /tercihler: font buttons and switch targets now meet 44px hit size; sponsor label increased to readable text. /help and /accessibility legacy anchors restored and visited; policy link hash navigation checked. Shared 404 fallback now both languages, correct semantic direct links; **2** locale checks.
- /visitor-stats: **2** locale behavior checks, synthetic read count 125, forced failure retains last successful data, refresh recovers; eight mocked reads, **0 POST requests**. Preview heartbeat disabled. No production metric changed.
- /widgets: **2** locale behavior checks against real same-origin widget JS in isolated sandboxed demo, open/close, pressed contrast, link highlight reset, Escape keyboard, correct MCP snippet copied; no change to host accessibility preferences. First Playwright click failed because iframe was below viewport; explicitly scrolled to iframe like a visitor. Copy and actual script verified. Initial policy anchor checks wrongly treated same-document hash as an HTTP request; amended test resolves anchors, no product defect claimed. 
- V22 exact build + 141 units, 253 route/link/behavior scope checks = **394**. Widget demo responsive open state at small widths and signed-in preferences regression separately to be checked before final report.

## V24 /discussions/[id] source findings (02:03–02:08)
- Duplicate breadcrumb pointing to home, truncated title, 8–11px metadata, small action buttons/author rail; fixed canonical category crumb, clear wrapping, calmer palette, explicit locked badge and 44px controls. Reply label and actual textarea focus were missing; restored. Client was incrementing views after server, even when preview denied writes, and displaying fake zero as one; removed duplicate client increment and display true persisted count.
- Explicit preview controls disable reaction, solution, submission, microphone and presence; quote into local draft remains available. Local extract summary and browser speech, clearly labelled, no live provider calls. Preview-only API guards for summarize/tts/AI mention return before upstream or data operations, production behavior unchanged. No Supabase schema/config/data changes.
- Summary/TTS strip audio data payloads, cancel stale requests, revoke Blob URLs; inline audio MIME/size validation and preload; stop previous playback, avoid hidden recording running after account/route change. Dictation previously recreated recognizer each parent render and button defaulted to submit; now non-submit, stable callback, TR/EN, 30-second timeout and feedback. Recording prevents send while encoding. Source typecheck and focused 3/3 units passed; physical microphone and live model calls not performed. Upcoming signed-in synthetic topic fixture tests 6 locale/theme states, 8 widths, preview controls, local excerpt, stub read-aloud, silent WAV, quote focus, 3 API guards.

## V25 route transition and error source findings (02:09)
Shared route fallback already had palette-aware skeleton from earlier work, but error boundary still used literal white/slate background and Turkish-only text, nested link/button. Theme bootstrap previously ran after analytics and Clarity scripts, with a dark-only initial CSS fallback; moved early theme bootstrap, palette-matched initial HTML/body background for dark/light/sepia/high contrast. Bilingual error fallback follows forum theme and semantic direct actions. Route announcer previously announced Turkish title after fixed 400ms even if still loading; new visible content observer waits for actual heading and locale. Preview excludes analytics/Clarity scripts and external ad/analytics connection hints (production behavior unchanged). Test first paint/navigation under delayed route loads, keyboard and announcement timing, no preview trackers, error/retry; pending V25 exact.

## V26 account, privacy and communities source inspection (02:10–02:13)
- /tercihler: previous read failure set loaded=true and displayed default notification/privacy values as actual preferences; cookie saves shared the same state used to lock account controls, allowing concurrent writes; preview did not explicitly disable account controls. New account-keyed pending/ready/error, retry, explicit preview disable, serial save with rollback on failure, separate device and account feedback, honest reading-preference sync status. The existing server read action now selects only the two preference fields and propagates read failure (no Supabase configuration or data change).
- /profile: unsaved draft preserved; protect against save response from previous identity/account, reset pending/error when account changes, remount avatar/password controls for a new account. Public profile follow state tied to server viewer identity; follow controls disabled on stale account and refresh available; members-only view re-gates after sign-out; canonical login return target.
- /communities: submit handler now independently blocks preview/account-stale/double-submit; category load errors and unavailable groups no longer presented as an empty success, result counts/clear search and available real counts displayed; no invented statistics. Community detail separates unknown member count from zero, membership guarded by current viewer, error/empty/query states distinct, signed-out navigation works even in preview. No new server mutations or schema changes.
- Pending synthetic fixture: read failure→retry; account preference controls read-only in preview; device controls local; fake production save failure/rollback/retry; public profile follow gate and signed-in community search/create/join disabled. Existing own/public profile regression retained.

## V27 MCP/WebMCP browser capability source inspection (02:13–02:17)
- Existing WebMCP provider displayed an overdecorated modal “active and registered” even in fallback mode, hard-coded test success/legal rights/old category counts, hidden declarative forms with no useful submit behavior, duplicate/unused callbacks; only 12 browser registry tools although existing server catalog has 31. Registry now shares the existing 31 tool schemas, validates types/required/unexpected input, marks remote results untrusted, calculates Balthazard locally, uses actual forum search and category navigation, and whitelists supported accessibility switches. Preview preference mutation remains device-only; live account setting request requires explicit in-page confirmation. Remote browser calls require signed-in session and are blocked in preview. Direct preview MCP call gets JSON-RPC error before any live model/tool execution, discovery retained.
- Native registration feature-detected (Document API/current, legacy Navigator fallback when available); separate local registry, native accepted/pending/failure counts, no synthetic API pretending to be real. Browser registry is a compatibility layer not proof of native or remote execution. Replaced fake test panel with keyboard-safe modal and actual local Balthazard result. Native spec and updates reviewed from Chrome Developers: https://developer.chrome.com/docs/ai/webmcp/updates and https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools. Current native support experimental, no claim every browser supports it.
- Root typecheck and focused 4/4 units passed. Upcoming fixture real local registration, synthetic native API success/rejection, all 31 unique tools, invalid inputs, local calculation/navigation/a11y, preview remote zero calls. No backend legal content/AI providers or Supabase updates; actual native browser support and remote results remain independently verifiable.

### V23 verified calculator results (02:19)
Exact V23 build and 141/141 unit, original calculation update/reset regression 42/42, merged unique 210/210 width/state observations (7 actual calculator pages × TR/EN × dark/light/sepia × 5 widths) with all empty/invalid/zero/reset actions and zero final axe/overflow. Initial light/sepia contrast failures in tax/severance green table cells resolved by readable neutral numeric emphasis; two remaining sepia severance amber text issues found on rerun, corrected and final sepia Kidem/ÖTV 20/20. Test retries replace prior failed states (not added to count). **393** scope checks. Legal/formula values are existing 2026 model estimates; no updated legal rates or Supabase changes.

## User scope correction 02:21–02:24
Current palette is acceptable and should remain stable. User asks page/feature-level verification before moving to next, multiple versions for a page if necessary, real Widget preview and generated embed code, explicit separation of role assignment from ordinary admins. Current source only recognizes admin/moderator/user; **no verified higher role-management capability**. V24.1 app/UI fails closed for role assignment, while preserving admin verification and custom badges; no actual role or database changes. Source templates 48, actual accessible public dynamic instances to inventory separately; user estimates 300+ pages and 800–900 features, not yet verified. Deadline extended 1 Jan 2027 20:00 TR; report all tested and untested honestly.

### V24 discussion test
57/57 signed-in synthetic preview behavior/reflow (3 themes × 2 languages × 8 widths, plus 6 behavior and 3 API guard checks), 0 remote paid calls / 0 synthetic DB write attempts. Initial early hydration click issue fixed with explicit interactive state. 18/18 guest synthetic preview (2 languages × 8 widths and 2 guest flow checks): proper sign-in return URL, local summary and no reply form, no real provider request. Real audio only generated silent fixture; actual microphone and real user account writes not performed.

### Scope correction following source safety review (02:27)
The upload of the discussion AI server route source was rejected because it contains privileged Supabase Auth/database writes and upstream AI calls beyond the user-authorized frontend scope. **No server API guard change is included in V24 or V27**; retain existing server endpoints unchanged. Frontend preview is explicitly prevented from calling those endpoints, and verified 0 live-provider/DB-write attempts. The 3 direct endpoint checks were synthetic experiments only and are excluded from deployed V24 totals. Likewise V24.1 removes ordinary admin role-changing UI but does not claim server-level permission enforcement; existing backend role semantics need user's separately authorized backend phase. No actual Supabase data/config/auth/policy change or real role assignment.

### V24 — Discussion detail, frontend only
- Signed-in synthetic topic: 48 responsive observations plus 6 interaction checks; signed-out synthetic public topic: 18 checks, including login return, local summary and voice states. 144 unit tests and exact production-format build passed (216 checks total).
- Quote and reply focus, locked/read-only state, local excerpt and local speech, responsive detail and accessible interaction states. Preview UI does not initiate provider or write requests in the tested flows. Direct API/server endpoints are unchanged; backend enforcement remains a separate authorized task.

### V24.1 — Member role control
- The existing administrator member panel no longer offers role assignment. Current role is read-only; verification and badge actions remain. No separate owner capability is assumed.
- 24 preview and 26 local synthetic UI checks passed; 144 unit tests and exact build passed. No live member was modified. The existing server action and database policies were not modified; actual authorization enforcement must be reviewed in the separately approved backend phase.

### V24.2 — Actual standalone widget runtime
- One canonical public widget now backs the two existing JavaScript API URLs. Public SDK methods, the global/meta/DOM signatures and existing installation attributes retained. Invalid configuration/storage values are bounded; no external font download; manual init supported.
- Closed controls leave keyboard order; non-modal panel uses honest semantics, expanded/pressed state, Escape and focus restoration. 90–140% root/body text scaling, five contrast modes, six toggle controls, color filters, explicit opt-in read-on-click, reset/persistence and compact mobile/landscape behavior. Browser speech stub used, no real provider. Bionic reading was never implemented by the old widget; no claim of it or automatic AAA conformance.
- Standalone synthetic host 57 passing observations across four positions, TR/EN, six viewport sizes and controls; 5 passing endpoint/isolated forum demo checks; exact build and 144 unit tests. Total 206. Generator/SDK documentation and isolated developer preview are the next focused widget pass.

### V24.3 — Widget creation and Developer SDK preview
- /widgets: four positions, Turkish/English, accent color and current-preview versus stable production source; exact copy and downloaded HTML, clear source distinction and sandboxed live sample. The preview uses the real canonical script fetched from the current origin. No forum accessibility state is changed.
- /developers, widget tab: same isolated live sample; open, reading ruler, dyslexia and signature checks use a strict frame-specific message channel, not host injection. HTML, React, JS API and valid JSON examples display and copy identical code. Wappalyzer/WebAppAnalyzer sample and downloadable artifact now match: scriptSrc URL patterns cover all three actual URLs and category 68 is Accessibility. This is a local signature test, not third-party registration. Accurate host-specific WCAG guidance replaces unsupported conformance and bionic-reading claims.
- Exact build + 144 unit tests. Synthetic developer full seven-tab regression 88/88, extended widget generator 22/22 (TR/EN × six widths and all four snippets, source selection, clipboard and JSON download), public widget generator 12/12 (TR/EN × five widths, config/clipboard/exact download/isolation). Total 266, no live DB or provider action.
- Reference: [WebAppAnalyzer fingerprint specification](https://github.com/enthec/webappanalyzer/blob/main/README.md), [category definitions](https://github.com/enthec/webappanalyzer/blob/main/src/categories.json), [contribution requirements](https://github.com/enthec/webappanalyzer/blob/main/CONTRIBUTING.md).

### V25 — Navigation, early paint, loading and error handling
- Preserve the existing dark (#12161c), light (#f3f5f7), sepia (#f3ead7) palette; early head bootstrap and theme-aware initial background match the final stylesheet, including all three high-contrast variants. Mobile browser theme colour follows the chosen device theme. Preview skips analytics/marketing scripts and unnecessary live preconnects.
- Route announcer waits for visible settled content and announces the actual page heading instead of a stale title. Error state is localized with a semantic retry button and forum return link; route loading follows theme and reduced-motion settings.
- Exact build and 144 unit tests passed. Separate synthetic server/browser build: 168 unique checks (TR/EN × six theme states × twelve representative route transitions plus initial paint and 404); zero palette mismatch, overflow, announcement or tracker issues. Actual delayed route and synthetic error fallback: 24 checks across all locale/theme states; two additional unique fault-retry and return-to-forum action checks. Total 338 (duplicate loading/error observations excluded).
- Exact local network policy blocked a live Supabase host during an earlier read-only route attempt, so no retries were made against that host. The unfinished partial run is not counted. Complete behavioral verification uses a mock read-only database, synthetic session and cached existing fonts. No live data, schema, roles or production deployment changed. Test-only slow/error route templates are not application pages.

### V26a — Account, privacy and cookie preference workspace (/tercihler)
- Account and device preferences visibly separate. Failed account preference reads are not presented as real defaults; retry and per-account readiness prevent stale responses from an old session. Existing account preference save action retained; preview controls disabled, failed synthetic save rolls back to the previous value and success is announced separately.
- Cookie settings wait for device storage hydration; failed persistence keeps the current-page choice and says it is session/page-only, not saved. Cross-tab storage and consent events update the controls. Signed-out visitors can change optional cookies but account controls remain gated with the correct return destination.
- Exact build and 144 unit tests passed. Signed-in synthetic preview 18/18, fake local save/rejection 18/18, signed-out synthetic exact build 14/14 including TR/EN, five widths, keyboard, persistence, cross-tab, accessibility scan, zero preview account POSTs and zero real writes. Total 194. Existing server actions and database policies unchanged; no live account data was changed.

### V26b — Own profile and public profile (/profile, /profile/[id])
- The profile editor does not render an old account's draft while the current account and profile are mismatched. Draft discard/navigation confirmation is keyed to the account. Async save success, errors, avatar and password UI are guarded against stale identity; no new authentication or storage operation was introduced. Existing server actions, database policies and live credentials remain unchanged.
- Public profile follow state is tied to the viewer and target identity, with an explicit refresh when the account changes. A members-only profile's sensitive displayed content is immediately hidden on loading, signed-out or viewer mismatch states. Existing server-side member-only gate is retained; frontend checks are not an authorization substitute.
- Exact build and 144 unit tests. Synthetic preview account transition checks 28/28: draft confirmation and switch, upload/password/save preview gates, five widths, actual public follow and member-only client transition in both languages. Synthetic local operation checks 18/18: save failure/success/stale response, fake password verification after account switch blocks update, fake image upload after switch does not persist avatar. Prior same-source profile UI regression 80/80 and high-contrast/large-font accessibility regression 12/12. Total 282; no real profile, storage, password or follow changes.
- The [visible control inventory](frontend-visible-control-inventory.md) documents 88 anonymous route/language states on the V25 baseline: 44 static page templates and four dynamic templates; 488 rendered route controls per language, 460 after redirect deduplication, 41 distinct final paths and 53/54 shared controls. These are **controls, not a feature count**. Actual public content-instance count is not verified; public sitemap/index access failed. Dynamic templates and signed-in feature states are tested separately using synthetic data.

### V26c — Community directory and community detail
- The directory differentiates failed reads, genuinely empty communities and filtered search results, with localized retry and clear actions. The create form validates trimmed text and the selected public category, identifies the active account, and prevents preview submission. Forms use explicit labels and valid alert/status semantics.
- Community detail distinguishes temporary unavailability from genuine not-found/private routes, separates membership/topic/member-count errors, disables unreliable membership controls until retry, and hides stale discussions while viewer identity is changing. Member counts come from the refreshed server response rather than invented increments. Existing backend actions and permissions are unchanged.
- Exact production-format build and 144 unit tests passed. Synthetic preview 42/42 and synthetic local 42/42 in both languages: five widths per route, axe, errors/retry, empty/filter/clear, identity changes, preview locks, fake creation and failed/successful join/leave, authoritative member count and private route rejection. Total 228. All data and actions in behavioral testing were fictional; no live database writes or backend changes.

### V27 — WebMCP registry and tool workspace
- One 31-tool catalog. Detect modern document.modelContext registration, older navigator registration and legacy provideTool; do not manufacture a native API. Show the number accepted by native registration separately from the site's compatibility registry, including pending or failed registrations.
- Validate actual inputs and unknown fields; local combined disability-rate calculation and accessibility changes operate in-device, search and categories navigate to their real pages. No eligibility promise. Manual console distinguishes local versus remote tools, locks remote operations in preview, requires explicit execution, cancels stale requests on changed tool/input/route/account.
- Native remote tool invocation requires a signed-in viewer and confirmation showing bounded exact arguments and destination. Oversized descriptions are routed to the manual console; preview and account transitions block unapproved calls. Preference changes from native tool invocation also require actual confirmation when applicable. Existing remote endpoint and backend access controls are unchanged.
- Exact build and 148 unit tests passed. Synthetic 56/56 registry observations, MCP workspace 64/64, preview consent 2/2, local fake consent 10/10 (cancellation, account changes, intercepted request, oversized argument bounds, local settings). Total 280. Native registration APIs were simulated, not proof of actual browser support; remote calls intercepted, no live provider or database action.
- Chrome reference: [WebMCP updates](https://developer.chrome.com/docs/ai/webmcp/updates).

### V28 — Navbar accessibility menu and full settings control consistency
- Replaced the legacy mixed-colour popup with the same calm token-based controls as the full accessibility page. All four themes, four text sizes, five colour filters, three reading fonts with actual samples, nine switches, five combinable support profiles, font controls, reset and full settings link remain available. Switch rows are fully actionable, named and described; exact choices use explicit pressed states.
- The panel scrolls independently, retains mobile-safe header/footer and minimum 44-pixel targets including narrow and landscape screens. Visual notification demo is explicit and visible within the native dialog, instead of trying to fire from stale provider state when first enabling notifications. Existing privacy preference preserved by standard/reset. Global Alt shortcuts match exact modifiers and close the panel on navigation, including same-route navigation; Escape and focus restoration verified.
- Exact build and 148 unit tests; 160/160 menu observations in TR/EN including 72 XL viewport/theme/contrast geometry rows (six widths/heights × six theme/contrast states × two languages), 12 axe scans, actual setting effects, device theme, combined profiles, opt-in notification, reset and keyboard behavior. Full settings device-preview regression 18/18. Total 326. No palette change, live database operation or provider/backend modification.

### V28.2 — Local AXE and performance developer audit panel
- The optional a11y-debug panel uses the actual lazy-loaded axe-core engine and reports rule violations, elements, selectors, passed rules and rules needing manual review. Before a scan it states that no scan has run; it never claims certification from a clean automatic result. Scan results stay in the browser; route/query changes clear stale results. The non-modal panel uses the same existing appearance tokens, independently scrolls on small/landscape screens and restores keyboard focus on close.
- Local performance measurements use the browser's available first-document TTFB, FCP, DOMContentLoaded, load and resource counts, explicitly not route-transition timings or a Lighthouse score. Google PageSpeed remains an explicit public-homepage operation outside preview, with errors/retry; preview disallows remote analysis.
- Exact build, 148 unit tests, synthetic final preview 30/30 and synthetic local intercepted remote error/retry 30/30, total 208. Deliberate synthetic missing alt and unnamed button were detected by actual axe rules and cleared on rescan; both locales and six viewport sizes in XL/HC, own panel axe and keyboard/query state passed. An initial local runtime attempted to read the fictional synthetic database host, which was blocked, not retried; the completed local tests use in-process fake server adapters and intercepted requests. Four intercepted PageSpeed requests, zero live external provider or database actions. No existing backend endpoint changes.

### V29 — Full baseline matrix and category/navigation target corrections
- [Detailed V28.2 baseline](frontend-full-matrix-baseline-v28-2.md): all 44 static and 4 representative synthetic dynamic templates, 576 page/language/theme/contrast states, 4,608 viewport observations and 576 automatic axe scans. 20 review states: 12 home unnamed category toggle, 6 WebMCP 320px HC/XL overflow, 2 isolated React hydration errors. No unexpected redirects or HTTP failures; the 48 representative dynamic states had no hard automated findings. Counts describe template states, not 300+ actual content URLs or 800–900 product features. Baseline evidence preserved before corrections.
- Home directory toggle names contain category, action, singular/plural count and expanded state; actual clickable area at least 44×44, even when the decorative count is visually hidden. Global category controls are disabled when no nested category exists, remain functional for real nested fixtures. Navbar action and brand targets meet 44px, language icon centered. Flexible tablet/mobile header hides the complete wordmark instead of clipping it when the available column is narrow, retains the same named home link. Existing design tokens and features preserved.
- Exact final build and 148 unit tests, synthetic preview 246/246 in both locales, three themes, normal/HC XL, signed-out and fictional admin navbar, eight widths, actual keyboard/category expansion, empty/leaf cases, language switching and rich home axe. Total 394 distinct checks; intermediate 24 search-button width failures were fixed and excluded. No backend, live user data or production changes.
- Remaining matrix fixes: V29b WebMCP tab reflow; V29c forum reading width and typography. Isolated 24 repeat navigations did not reproduce the two baseline hydration errors; not claimed permanently resolved.

### V29b — WebMCP six-tab reflow and semantic directory corrections
- The tool workspace now uses adaptive tab columns and wrapped labels; the measured 320 px high-contrast/XL overflow (TR 20 px, EN 16 px) is eliminated. Long fictional server names, endpoints and tool labels also fit all eight tested viewport widths.
- Directory disclosure summary uses the existing readable link token rather than a low-contrast accent; the changing directory status retains a native definition value with an inner live status region. The initial expanded audit exposed four summary contrast and twelve definition-list observations; these are corrected and the initial partial run is not counted.
- Exact final build and 148 unit tests passed. Final six-tab synthetic workspace matrix: 648/648 (576 distinct locale/theme/contrast/tab/width observations and 72 axe scans). Previous functional MCP workspace suite reran 64/64 (some layout observations overlap; not a distinct feature count). Zero real provider calls. Existing MCP API and database operations are unchanged.

### V29c — Reading width and discussion feed reflow
- On the representative 768px high-contrast XL discussion view, the old title column was only 108px wide, producing an excessively tall long-title row. The feed now uses its own available width to stack counters below titles; global forum layout stacks the side column at the larger text breakpoints. Counter labels are legible without changing the palette. The corrected 768px view was visually checked.
- Exact final production-style preview build and 148 unit tests passed. Synthetic seven-route reflow audit: 882/882 (14 language/theme/text states × seven routes × eight widths plus axe), ensuring readable title width, counter label size, stacking, and no hard automated overflow/accessibility findings. Prior discussion discovery regression 26/26 (some observations overlap). No backend, data, or production changes.

### V30 — Geliştirici uygulama kayıtları ve yedi sekme
- Uygulama kayıtları masaüstü tablosundan duyarlı, semantik listeye dönüştü. Tam Client ID ve uzun yönlendirme adresleri okunur, kopyalama durumu ekran okuyucuda duyulur; tarih biçimi arayüz diline bağlı. Mevcut test/düzenle/anahtar yenile/sil işlemleri korundu; Preview kayıt değişikliklerine izin vermez.
- Mevcut liste sorgusundaki hata ve geçiş durumları ayrıldı: ilk yükleme, geçerli boş liste, geçersiz yanıt, hizmet erişilemezliği ve yetki doğrulanamaması. Ham sunucu hata ayrıntıları arayüze taşınmaz; aynı kullanıcı için son liste arızada açıkça eski veri olarak gösterilir ve işlemler kilitlenir. Yetki reddinde liste temizlenir. Hesap değişiminde önceki uygulamalar ve açık düzenleme penceresi kapanır, geciken eski hesabın yanıtı gösterilmez. Yeni bir backend endpoint veya yetkilendirme kuralı eklenmedi.
- İlk oturumlu matris 14 kontrast bulgusu verdi (açık/sepia doküman kopyalama, örnek giriş butonu, widget başlığı). Yerel düzeltilen renk eşleşmeleri ve dört çevrilmemiş etiket; paletin tamamı değişmedi. İlk kısmi sonuç sayılmadı.
- Son exact Preview build ve 148 birim testi geçti. Sentetik iki hesap ve özel hata durumları 20/20; yedi sekme TR/EN × üç tema × iki kontrast/metin durumu × sekiz genişlik: 672 ölçü + 84 axe = 756/756. Önceki çalışma alanı regresyonu 88/88 ve iletişim kutusu 16/16. Testlerde gerçek kayıt değişikliği yok; bazı ölçümler örtüşebilir, benzersiz özellik sayısı değildir. Mevcut Supabase ve sunucu uçları değiştirilmedi.

### V31a — AI asistanı: hesap sınırları ve bekleyen işlemler
- Ortak asistan, açık/kapalı pencere durumunu aynı hesapta korur; hesap değiştiğinde, çıkışta veya kimlik geçişinde önceki sohbet, taslak ve ses işlemleri temizlenir. Kimlik doğrulanırken mesaj gönderme ve ses eylemleri kilitlenir. Geciken yanıt, seslendirme geri dönüşü ve dikte callback'i önceki hesaba aitse artık gösterilmez veya çalışmaz. Yerel durdurma, iptal ve temizleme akışı ayrıldı.
- Preview'da örnek yanıt ve tarayıcı yerel seslendirme mevcut; doğrudan Preview işareti de sağlayıcı çağrısını engeller. 320×480 ortamında 2.000 karakterlik mesaj ve temizle düğmesinin 44px hedefi doğrulandı. Mevcut API endpointleri ve üretim veri işleme yöntemi değiştirilmedi.
- Exact Preview build ve 148 birim testi geçti. Sentetik Preview kimlik geçişleri 14/14 (0 AI/TTS çağrısı), eski asistan modal/klavye/tema regresyonu 72/72, yerel sentetik gecikme ve ses/dikte sınırı 8/8. Son testte dört AI ve iki TTS isteği tarayıcıda yakalanıp sahte yanıtlandı; gerçek sağlayıcıya veya mikrofona erişilmedi.

### V31b — Mobil gezinme, konum ve alt menüler
- Eski Türkçe rota eşleri (`/hakkimizda`, `/yardim`, `/yardim/erisilebilirlik`) artık eşdeğer sayfaları menüde doğru işaretliyor. Dinamik tartışma, kategori, topluluk ve hesaplama sayfalarında ana bölümün konumu belirtiliyor; gerçek sayfa ile bölüm konumu için uygun `aria-current` kullanılıyor. Sonradan eklenen iki hesaplayıcı ve üç destek bağlantısı kendi menü gruplarına alındı.
- 390 px örneğinde önce dört bağlantı ve tek kalan Rehber vardı; şimdi 3+2 (yetkili hesapta 3+3) dengeli satırlar. Büyütülmüş yazıda satır yüksekliği eşit ve tablette yalnız kalan bağlantı yok. İlk matristeki 768 px 40 px hedef boyutu ve XL hizalama bulguları düzeltildi. Önceki yönetici testi ayrıca 320 px'de marka ve hesap düğmesinin yaklaşık 7,6 px çakıştığını gösterdi; profil avatarı tam 44 px hedefte korunarak gereksiz ok kaldırıldı, en dar başlık boşlukları düzenlendi.
- Son exact Preview build, 163 birim testi (15 yeni rota eşdeğerliği testi), 72 rol/ekran/XL gezinme ölçümü, 120 gerçek rota/işaretleme/menü/klavye kontrolü, 24 önceki anonim gezinme regresyonu ve 16 sentetik yönetici başlık kontrolü geçti. Önceki başarısız kısmi koşular başarıya dahil edilmedi. 390 px görüntü manuel olarak da incelendi. Hesap yetkileri ve canlı veri değişmedi.

### V32 — Yedi hesaplayıcı ve sayfa içi bağlantı odağı
- Hesaplayıcıların hazır başlangıç bilgileri artık **Örnek sonuç**, kullanıcının düzenlediği geçerli değerler **Tahmini sonuç**, geçersiz alanlar **Değerleri düzeltin** olarak ayrılıyor. Sonucun yanında bilgilendirme ve model yılı açıklaması var; ekran okuyucuya sonuç türü de duyuruluyor. Formüller, 2026 tarihli model değerleri ve yasal miktarlar değiştirilmedi.
- 390 px kıdem/ihbar alanında YIL/AY/GÜN etiketleri parçalanıyordu. Süre alanları kendi duyarlı kolonlarına ve üst etiketlerine taşındı. Dört hesaplayıcıdaki 11 alanın mevcut açıklamaları gerçek form kontrollerine bağlandı; ÖTV'deki İngilizce “Presets” etiketi Türkçeleştirildi, tarih seçicinin tarayıcı biçimi açıklanıyor. Dört sonuç tablosunda yatay kaydırma ihtiyacı ölçülüyor; yalnızca taşma varsa görünür ve ekran okuyucuya bağlı yönlendirme ile klavye odağı var.
- Ayrı ilk bölüm bağlantısı tanısında 82 gerçek başlık örtülmesi (69 hesaplayıcı, 13 politika bağlantısı) gözlendi; beş erken yükleme koşusu test yazımı sorunu olarak ayrıldı. Sabit başlığın gerçek yüksekliği yazı boyutu ve ekranla birlikte ölçülüyor. Hesaplama ve politika hedefleri doğal bölüm bağlantılarıyla odaklanıyor, kısa yatay ekranda başlık sabit kalıp içeriği engellemiyor. İçeriğe atla düğmesi azaltılmış hareket tercihine uyuyor. Tartışmanın yanıt alanı da doğal odaklanabilir bölüm bağlantısına dönüştürüldü.
- Exact Preview build ve 163 birim testi geçti. Hesaplayıcı örnek/tahmin/etiket/taşma matrisinde aynı kaynak yapıda 780 ilk başarılı gözlem ve Türkçe büyük harf kontrolü düzeltildikten sonra eksik kalan 60 hedefli gözlem = 840/840; ilk altı test yazımı falso pozitifine başarı sayılmadı. Önceki doğrulama/reflow 210/210, hesaplayıcı çalışma alanı 42/42. Son politika/hesaplayıcı bölüm bağlantıları ve kısa/normal yükseklikte atla bağlantısı: **632/632**, tamamında hedef odaklandı ve başlık görünür kaldı. Yasal veri veya Supabase değişikliği yok.

### V33 — Topluluk istatistikleri ve forum keşfi

- Ana sayfa ve tartışma yan panelinde sayı yanıtı eksik veya geçersizse gerçek sıfır gibi gösterilmiyor. Bilinmeyen değerler için ekran okuyucu metni, kısmi veriler için son alınan bilgi açıklaması ve yeniden deneme düğmesi var. Eksik veride “Güncel” etiketi görünmüyor; topluluk ekibinin yüklenememesi ile boş liste ayrılıyor. Üye içeriklerinin özgün dilde gösterildiğini belirten bilgi tartışma akışına taşındı.
- Tam kaynak build ve 163 birim testi geçti. Sentetik eksik/gerçek sıfır/kısmi yanıtlar, sekiz genişlik ve otomatik erişilebilirlik: 252 ilk gözlem + kesinti sonrasında aynı build üzerinde kalan 36 hedefli gözlem = **288/288**; gözlenen veri yazma isteği yok. Ana sayfa 72/72; tartışma/arama 26/26 (yeni yan paneldeki yeniden deneme ile arama hatasındaki düğmeyi ayıran test seçicisi düzeltildi). Yedi forum/okuma rotasında yeniden akış ve erişilebilirlik 882/882. Gerçek Supabase bağlantısı veya veri değişikliği yapılmadı.

### V34 — Marka, simgeler, PWA ve metadata

- Üst menü ve footer'da yeni jenerik ikon yerine özgün EngelsizForum E simgesi kullanılıyor. Mevcut 48 px PNG yeniden tasarlanmadı; bozuk ICO kapsayıcısı aynı görüntü baytlarıyla geçerli bir ICO haline getirildi. PWA manifestindeki 192/512 px simge tanımları gerçek dosyalarla eşleştirildi; yalnız dikey ekran sınırlaması ve HTML maksimum zoom sınırı kaldırıldı.
- TR/EN açıklamalar ve yapılandırılmış veri dil ile uyumlu. Kanıtlanmamış tam erişilebilirlik, WCAG AAA, ilk olma, resmi danışmanlık, tüm sesli kontrol ve yanıp sönme tehlikesi yok iddiaları kaldırıldı. Mevcut özellikleri tanımlayan metinler korundu; yapay zekâ keşif belgelerindeki açıklamalar da uyumlu. API uçları değiştirilmedi.
- Tam kaynak build ve 163 birim test geçti. Marka ve metadata matrisinde 243/243 (dosya boyutları/ICO, iki rota, iki dil, altı görünüm/tercih durumu, sekiz genişlik ve otomatik erişilebilirlik); 44 statik rotanın iki dilde metadata/canonical kontrolü ve Preview robots/sitemap ile 90/90. Preview noindex ve boş sitemap doğrulandı. Bu, yayın ortamında SEO sıralaması veya bağımsız erişilebilirlik sertifikası değildir.

### V35 — Yönetim, moderasyon ve hesap değişimi

- /admin, /admin/content, /admin/users ve /admin/categories erişim ekranlarında oturum kontrolü, giriş yapılmamış ve giriş yapılmış ancak erişim doğrulanmamış haller ayrı. Giriş bağlantısı ilgili yönetim rotasını korur; giriş yapılmış hesap yeniden erişimi doğrulayabilir. Moderatörün üyeler/kategoriler ekranında yalnız yöneticiye ait alanın açılmadığı açıklanır ve moderasyon/genel bakış bağlantısı sunulur.
- Sunucunun önceden doğruladığı yönetim görünümü, tarayıcı hesabı değiştiğinde, kimlik doğrulaması sürerken veya istemci profili farklı rol gösterdiğinde gizlenir. Tarayıcı kendi başına erişim vermez; mevcut sunucu yetki kararı ve işlemleri aynı kalır. Açık eski üyelik işlemi diyaloğunun ve görünümün hesap değişikliğinde kapanması kontrol edildi. Rol verme yetkisi sunucu seviyesinde bu çalışmayla değiştirilmedi.
- Tam kaynak build, 163 birim testi; dört yönetim sayfası için üç oturum durumu, iki dil, altı görünüm, sekiz genişlik ve axe: **1.440/1.440** sentetik kontrol. Moderatörün iki yönetici sayfasındaki erişim durumu 240/240; yönetici/moderatör kimlik değişimi ve yetki çelişkisi 48/48 (sıfır gözlenen yazma). Toplam 1.728 arayüz gözlemi. Bunlar gerçek kullanıcı yetkilendirme/mutasyon testleri değildir.

### V36 — Giriş, kayıt ve politika bağlantıları

- Eski /auth adresi, giriş veya kayıt sayfasına aktarırken güvenli iç dönüş hedefini korur. /register ayrıca eski redirectTo parametresini tanır; dış adresler mevcut güvenli yönlendirme doğrulamasından geçmez. Giriş/kayıt geçişlerinde hedef kaybolmaz.
- Kayıt onay kutusu içindeki bağlantılar ayrı, 44 px dokunma alanlı şartlar/gizlilik bağlantılarına dönüştürüldü. Okuma amacıyla yeni sekme açıldığı iki dilde ekran okuyucuya açıklanır; taslak kullanıcı adı, e-posta, parola ve onay tercihi kaybolmaz veya kendiliğinden değişmez.
- Tam kaynak build ve 163 birim test geçti. TR/EN, altı görünüm durumu, sekiz genişlik, onay kutusu, sekme açma, kayıt/giriş hedefi, dış adres reddi ve axe: **180/180**. İlk testte Next.js'in akışlı yönlendirmesi tamamlanmadan URL karşılaştırıldı; test bekleme koşulu düzeltilip aynı build baştan doğrulandı. Preview kayıt gönderimi kapalı, gözlenen yazma isteği sıfır. Gerçek hesap veya sağlayıcı işlemi yapılmadı.

### V36b — Erişilebilirlik beyanından bölüm hedeflerine geçiş

- Hakkımızda, yardım, erişilebilirlik, gizlilik, güvenlik ve kullanım şartlarının gerçek menü/footer/içerik bağlantıları iki dilde yerel Preview'da tıklandı. İlk 158 başarılı gözlem dışında iki hedef (yazı boyutu ve okuma gizliliği) her iki dilde URL değişmesine rağmen ekranın altında kaldı. Altı Türkçe atla bağlantısı, hash'i değiştirmeyen mevcut klavye davranışına göre yeniden test edildi ve altısı da ana içerik odağını aldı. Dört iletişim e-posta bağlantısı her dilde kapsam dışı bırakıldı; ileti gönderilmedi.
- Erişilebilirlik ayarları, sayfa yüklemesi tamamlandığında ilgili bölümün odağını ve görünür kaydırmasını sağlıyor. Klavye odağı görünür; önceki görünüm tercihi korunuyor. Yanlışlıkla gizlilik bölümüne giden “Farklı cihazlardan erişim” kartı, gerçek hedefi olan “Okuma gizliliği” olarak düzeltildi; cihazlara uyum bilgisi standartlar bölümünde korunuyor.
- Tam kaynak build ve 163 birim test geçti. İki dil, üç tema, normal/XL yüksek kontrast, sekiz genişlik, iki hedef bağlantı ve doğrudan URL açma: **216/216**, hepsinde ilgili bölüm odaklandı ve görünür kaldı. Önceki dört gerçek bağlantı hatası özgün geçiş testiyle yeniden sınandı, 4/4 geçti. Menü işlevleri 160/160, anonim tercihler 14/14 (ilk testte klavye sonrası React durum güncellemesi beklenip aynı build yeniden sınandı). 394 yeni arayüz gözlemi, önceki 158 geçiş ve yeniden doğrulamalar ayrı sayılmıştır. Gerçek kullanıcı verisi veya Supabase işlemi yapılmadı.

### V37 — Tartışma okuyucu görünümü ve dil tutarlılığı

- Konu okuyucuları bölümünde önceden kalan Türkçe metinler İngilizce görünümde yerelleştirildi. Görünen üyelerin tam adı bağlantı olarak okunabilir, gizli üyeler ve misafirler ayrı sayılır. Ortak ekran okuyucu duyurusu sürekli kesilmesin diye rutin okuyucu hareketleri canlı uyarı değildir.
- Konu, hesap veya görünürlük tercihi değiştiğinde eski istemci görünümü hemen kaldırılır; ayrılan abonelikten gecikmiş olaylar yeni görünüme uygulanmaz. Mevcut presence kanalı, kimlik verisi ve gizlilik tercihi yöntemleri değiştirilmedi. Gerçek kullanıcı takibi veya canlı sağlayıcı bağlantısı yapılmadı.
- Exact build ve 163 birim testi geçti. Tamamen bellek içi okuyucu örnekleriyle iki dil, altı görünüm, sekiz genişlik, otomatik erişilebilirlik, gizlilik ve konu değişiminde gecikmiş olaylar: **156/156**. 15 TR/EN çeviri dosyasında **1.312 eşleşen mesaj** için ICU sözdizimi ve etiket/parametre sözleşmesi geçti. Bu sayı, bütün metinlerin dil kalitesi veya kullanıcı içeriğinin çevrildiği anlamına gelmez.

### V38 — Geliştirici giriş düğmesi ve widget çalışma alanı

- Giriş düğmesinde önceki kod önizleme/kopyalama uyuşmazlığı, ölçü/düzen ayarlarının yansımaması ve sabit localhost yönlendirmesi tespit edildi. Tek stil/kod modeli artık canlı görünüm, HTML ve React kodunu aynı ayarlardan üretir; kopyalanan metin gösterilenle aynıdır. Kayıtlı uygulama ve izinli kesin dönüş URI'si seçilebilir; elle girilen örnek URI doğrulanır.
- Görünüm önizlemesi gerçek OAuth oturumuna götürmez. Ayrı, açıkça etiketli onay ekranı bağlantısı, kayıtlı URI ve tek kullanımlık test state'i ile hazırlanır; uygulama örneği üretim yetkilendirme URL'sinin her istek için güvenli biçimde oluşturulması gerektiğini belirtir. Mevcut barındırılan SVG'nin sabit boyut/dili açıkça ayrılır. OAuth sunucu uçları ve kayıtları değiştirilmedi; gerçek onay veya anahtar işlemi yapılmadı.
- Exact build ve **175 birim** (12 yeni model testi dahil) geçti. İki yerleşim × üç boyut × dört tema × 12 dil/görünüm durumu = 288 görünüm; kopyalama/URI/önizleme/manuel giriş/axe ile **384/384** sentetik kontrol, sıfır yetkilendirme veya yazma isteği. Yedi geliştirici sekmesi 88/88, kayıtlı uygulama hesap geçişi 20/20, widget üreticisi (kod kopyası, konum, renk, dil, ayrı iframe ve JSON/React örnekleri) 22/22. Toplam 514 arayüz gözlemi. Canlı arka uç ve gerçek OAuth sağlayıcısı kapsam dışı.

### V39 — Yönetim ve moderasyon listelerinin güncelliği

- Üye/rozet, kategori, rapor ve moderasyon konu listelerinde yenileme hatası olduğunda eski kayıt ve işlem düğmeleri korunuyor, hata ile gerçek boş liste birbirine karışıyordu. Yenileme sürerken işlem kontrolü kilitlenir, doğrulanamayan eski kayıt ve açık düzenleme görünümü kaldırılır; yeniden deneme başarılı olunca mevcut veri gösterilir. Kategori araması etkin arayüz diline göre karşılaştırılır.
- İşlem onayından önce ve sonra istemci görünümünün güncelliği kontrol edilir; eski onay penceresinin yeni bir liste durumu için işlem başlatması engellenir. Bu bir arayüz güvenlik katmanıdır, sunucu yetkilendirme kuralları ve mevcut işlem imzaları değişmez. Admin hesaplarının rol atama kontrolü önceki gibi kapalıdır.
- Exact build ve 175 birim testi geçti. Dört liste, iki dil, iki yazı/kontrast durumu, hazır→yenileme kilidi→hata gizleme→yeniden deneme: 64/64 sentetik kontrol, sıfır gözlenen yazma. Preview yönetici 84/84 ve moderatör 42/42 (üye sayfalama/rol görüntüleme, kategori hiyerarşisi, rapor filtreleri ve ekran ölçüleri). Toplam **190 arayüz kontrolü**. Canlı Supabase veya gerçek işlemler test edilmedi.

### V40 — Özel mesajlar ve hesap geçişleri

- Mesaj çalışma alanında önceki hesap profili yeni kullanıcıyla kısa süreli eşleşebiliyor, gecikmiş konuşma açma/liste yanıtı eski durumu yeni görünüme taşıyabiliyor ve giriş bağlantısı hedef alıcıyı kaybedebiliyordu. Çalışma alanı doğrulanmış kullanıcı kimliğine göre ayrılır; gecikmiş yanıtlar ve önceki taslaklar yeni hesaba taşınmaz. Aynı hesabın geçici yüklenme durumunda taslak korunur; profil eşleşmiyorsa yalnız o hesabın yetkisiz temel görünüm bilgisi kullanılır.
- Doğrudan alıcı bağlantısı girişten sonra geri dönülecek adresi korur. Preview'da mevcut konuşma yoksa yeni sohbetin oluşturulamayacağı açıkça belirtilir. Mesaj, ses, okunma işaretleri, gerçek sorgular veya depolama sunucu yöntemleri değiştirilmedi.
- Exact build ve 175 birim testi geçti. Tamamen sentetik hesap kimliği, gecikmiş eski liste, yanlış profil, yüklenme, çıkış ve alıcı hedefi: Preview 52/52, izole geliştirme görünümü 44/44, sıfır gözlenen yazma. Önceki mesaj çalışma alanı (kaydırma/yeni mesaj bildirimi, sesli mesaj oynatma, taslak, hata, klavye ve ekran ölçüsü) Preview 34/34, yerel sahte çalışma 38/38. Toplam **168 arayüz gözlemi**. Yerel örnekte gönderim yalnız bellek içi sahte mesaj işlevinde sınandı; gerçek mesaj/kayıt/sağlayıcı kullanılmadı. Gerçek okunmamış sayaçları ve özel ses depolaması Supabase aşaması onayına bırakıldı.

### V40 kapsamlı yeniden denetim ve V41 belgeleme düzeni

- V40 son kaynakları üzerine yalnız sentetik veriyle 44 statik ve dört dinamik rota, 12 dil/tema/kontrast durumu ve sekiz genişlikte tekrar işlendi: **576/576 durum, 4.608/4.608 ekran ölçüsü ve 576/576 axe**; matriste yanlış yönlendirme, otomatik ihlal, kırpılma, taşma, isimsiz kontrol veya 12 px altı metin uyarısı gözlenmedi. [Sayfa bazlı ayrıntılı V40 matrisi](frontend-full-matrix-v40.md). Oturumlu üç rolün temel envanterinde 182 görünüm, 2.190 kontrol gözlemi, 182 seçili ekran görüntüsü; 27 görsel temas sayfası incelendi. [Rol ve kontrol envanteri](frontend-signed-in-control-inventory-v40.md). Bu sayılar benzersiz özellik veya gerçek içerik URL sayısı değildir. Statik kaynakta 244 iç bağlantı/yönlendirme gözlemi ve 43 farklı sabit hedef yol bulundu; hiçbir sabit hedef çözümsüz değildi.
- Oturumlu görsel denetimde geliştirici OAuth ve widget ölçüt tablolarında mobil yatay kırpılma, örnek kod başlığında kopyalanan/görünen uyuşmazlığı, gerçek UserInfo yanıtındaki `picture/sub` yerine yanlış örnek alan ve OAuth rehberinde alakasız widget ölçüt notu tespit edildi.
- V41'de OAuth referansı ve widget test açıklamaları genişliğe göre yeniden akan semantik kayıt listelerine taşındı. Dört OAuth işlemi ve yedi erişilebilirlik özelliği korundu; revocation yayımlanmamış olarak işaretlenir. Widget özelliklerinin tek başına uygunluk sağlamadığı not doğru bölümdedir; yanlış TTS/okuma cetveli doğrudan ölçüt iddiası kaldırıldı. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) açıklamalarına bağlantı verilir. Entegrasyon örnekleri gerçek `picture/sub` alanlarıyla ve kayıtlı dönüş adresi/sunucu callback doğrulaması açıklamalarıyla uyumlu; dört dil seçeneği aynı metni gösterir ve kopyalar. Örnekler çalıştırılmış gerçek OAuth entegrasyonu değildir.
- İlk yerel testte 768 px + XL görünümde eski marka CTA'sında 26 px içerik taşması bulundu; CTA ve yan metin sarılabilir hale getirildi. Her iki dile/altı görünüme tekrar uygulandı; test başlangıç betiğinin sandbox iframe içinde depolamaya erişme hatası da yalnız testte düzeltildi. Exact build, **184 birim** testi, 264/264 referans/kopya/axe/reflow, 88/88 geliştirici sekmeleri, 22/22 widget ve 384/384 giriş düğmesi regresyonu: **758 arayüz gözlemi**. Gerçek OAuth işlemi veya Supabase güncellemesi yok.

### V42 — Hesaplayıcılarda hak sahipliği ve mevzuat uyarısı

- V40/V41 erken emeklilik sayfasının eski hesaplama modeli, başvuru tarihini almadan Ekim 2008 öncesi 4/A için zorunlu vergi indirimi belgesi, kesin hak sahipliği ve işverenden Kod 08 çıkış isteme yönlendirmesi veriyordu. [15 Ocak 2025 Resmî Gazete'de yayımlanan 7538 sayılı Kanun](https://www.resmigazete.gov.tr/eskiler/2025/01/20250115-1.htm), eski geçiş hükümlerini değiştirdi. Bu, 2008 tarihine göre tek bir sonuç çıkarmanın güvenli olmadığını gösterir. Önceki hesap motoru kaynakta matematiksel olarak aynen korunuyor, ancak doğrulanana kadar kapalı; yeni başvuru hazırlığı görünümü girilen sigorta tarihi, statü, beyan edilen derece ve ödenmiş günü gösterir. Gerekli prim/süre, kesin hak sahipliği, işten ayrılma talimatı ve yeni hukuki hesap gösterilmez. SGK ve resmî kanun bağlantıları görünür.
- Vergi indirimi rehberindeki aynı eski zorunluluk ifadesi, hesaplama merkezi ve kullanılmayan eski rehber içeriği de düzeltildi. [15 Ocak 2025 GİB Tebliği](https://resmigazete.gov.tr/eskiler/2025/01/20250115-8.htm) uyarınca ÖTV'de beş yıllık satışta vergi işlemi ile on yıllık yeni istisnalı edinim ayrı açıklanır; güncel kişisel uygulama teyidinin gerekliliği belirtilir.
- Balthazard, engelli aylığı, evde bakım, ÖTV ve kıdem/ihbar model sonuçlarında “resmî rapor”, “onaylandı”, “aylık bağlanır”, “şartsız muafiyet” gibi kesin hak dili model karşılaştırması ve tahmin olarak değiştirildi. Önceden kayıtlı 2026 model tutarları, hesap formülleri ve oranları değiştirilmedi; 2027 değerleri varsayılmadı. Emeklilik dışındaki beş hesaplama sayfası kaynak kodu byte düzeyinde aynı; ÖTV sayfasında yalnız kaynak bağlantısı eklendi. Gerçek başvuru, yasal uygunluk veya güncel mevzuatın tamamı doğrulanmış değildir. MCP/AI arka uçlarında eski hukuki açıklama bulunabileceği için gerçek sağlayıcı ve sunucu içerik denetimi ayrı kullanıcı onayına bırakıldı.
- Exact build ve 184 birim testi geçti; 15 çift dil dosyada 1.327 eşleşen mesaj/parametre sözleşmesi. İki başlangıç dönemi, üç statü, üç derece, 12 dil/görünüm durumu, sıfırlama, sekiz genişlik, axe ve ilgili hesaplayıcılar: **396/396** önlem kontrolü. Yedi hesaplayıcının 840/840 örnek/tahmin/doğrulama bekleyen durum matrisi, 210/210 doğrulama ve 42/42 çalışma alanı regresyonu geçti. 1.488 arayüz gözlemi. İlk testin “gereken prim” ifadesini uyarı metninde yakalaması test seçicisiyle ayrıldı; yeni sayfa görünümünün gerçek çıktısında kesin verdict olmadığı kontrol edildi. Canlı Supabase, mevzuat motoru veya üretim değişmedi.

### V43 — Yönetim üst menüsünün mobil sıkıştırılması

- Yönetim başlığındaki aynı rolün tekrarlandığı satır kaldırıldı. Rol, foruma dönüş ve mevcut erişilebilir yönetim başlığı görünür kaldı. Yönetici ve moderatörün kendi mevcut bağlantıları, aktif sayfa bilgisi, klavye erişimi ve 44 px dokunma hedefleri korunur.
- İki sütunlu mobil menü ve tek kalan bağlantının tam genişliği, Türkçe yönetici başlığını 320 px normal yazıda 503→262 px, 390 px normal yazıda 370→262 px; 320 px XL'de 624→381 px ve 390 px XL'de 562→313 px düşürdü. İlk görsel kontrolde 320 px'de Moderasyon sözcüğünün tek harfe bölündüğü görüldü; dar görünümde yalnız dekoratif ikonlar kaldırılarak metin tamamen korunup tekrar test edildi. 320/390 px ve masaüstü seçili ekran görüntüleri incelendi.
- Exact build ve 184 birim testi geçti. İlk karşılaştırma 88 ölçüm; son aday 88/88 rol/klavye/axe/kelime bölünmesi kontrolü, 84/84 yönetici ve 42/42 moderatör regresyonu: **214 arayüz gözlemi**. Preview çalışmasında gözlenen yazma yok. Rol yetkileri, sunucu işlemleri ve Supabase değişmedi.
- Ayrı olarak, 320 px XL'de ortak erişilebilirlik kısayolu metninin düğme dışına sığmadığı ve üst gezinmede kelime bölündüğü tespit edildi. Sonraki aşamada ortak üst menüye özel düzeltme ve daha sıkı metin geometrisi denetimi yapılacaktır.

### V44 — Eski hesaplayıcı bağlantıları ve MCP mevzuat uyarısı

- MCP dizininde kayıtlı üç eski hesaplayıcı web adresi, yerel Preview örneğinde Türkçe ve İngilizce ayrı ayrı 404 döndürdü (6/6). Mevcut ÖTV, Balthazard ve erken emeklilik sayfalarına üç geçici sayfa yönlendirmesi eklendi. Eski adrese gelen sorgu parametreleri korunur; API yönlendirmeleri, araç şemaları ve 48 sayfa şablonu değişmedi.
- WebMCP'nin haklar ve mevzuat kategorisindeki istek oluşturucusu ile geliştirici portalının WebMCP sekmesinde güncel mevzuat kontrolü gerektiği açıkça belirtilir. Sunucu çıktılarının emeklilik veya yardım hakkını kesinleştirmediği uyarısı ve erken emeklilik doğrulama rehberine gerçek bağlantı eklenir. İstemci arayüzündeki bu bilgi, arka uçta eski mevzuat içeriğinin düzeltildiği anlamına gelmez; canlı araçların denetimi ayrı onay gerektirir.
- Exact build ve 184 birim testi geçti. 12 dil/tema/kontrast durumunda üç adresin 36/36 yönlendirmesi, iki uyarının sekiz genişlik/axe/klavye bağlantısı: **252/252** kontrol. MCP çalışma alanı 64/64, altı MCP sekmesi 648/648, geliştirici yedi sekmesi 88/88: toplam **1.052 arayüz gözlemi**. Gözlenen canlı çağrı ve yazma yok. Üretim ve Supabase değiştirilmedi.

### V45 — Çok dar ekranlarda okunabilir üst menü ve erişilebilirlik kısayolları

- Önceki görünümde Türkçe büyük yazı ile "Kişiselleştirilmiş" kısayolu kendi düğmesinden taşıyor, Türkçe ve İngilizce gezinme sözcükleri tek harf/heceye bölünüyordu. İki rolde dokuz erişilebilirlik görünümü × iki dil × on ekran genişliği ile **360 temel ölçümün 16'sında** gerçek metin geometrisi sorunu doğrulandı; hepsi 320 px'de büyük yazı veya bilişsel destek durumlarında.
- Kısayolun tam metni kendi düğmesi içinde kalır. Yazı boyutu ve sıfırlama kontrolleri her zaman birlikte aktarılır; yeterli genişlikte tek satır, yetersizse iki işlevsel satır. Yalnız dar ekran + büyük yazıda ana gezinme iki sütunla akar; beş bağlantının sonuncusu tam genişlik, altı bağlantı üç dengeli sıradır. Yüksek kontrast, yazı boyutu, gizli açıklamalar, mevcut bağlantılar ve dokunma hedefleri korunur. İlk aday artık metin taşırmıyordu, ancak reset tek başına ikinci satıra düşebiliyordu; görsel kontrolden sonra bu durum da düzeltildi.
- Exact build ve 184 birim testi geçti. İki sentetik rol için kelimenin çizim alanı ve düğme sınırı, parçalanmayan kelime, kontrol grubu ve axe: **396/396** (360 genişlik + 36 axe). Mobil gezinme 72/72, erişilebilirlik menüsündeki gerçek ayarlar/klavye/ölçüler 160/160 ve güncel bağlantı konumu 120/120: toplam **748 arayüz gözlemi**. 320/390 px yönetici ve üye seçili ekran görüntüleri incelendi. Canlı veri ve hesap değişikliği yok.

### V46 — Hesap değişiminde ortak gezinme ve profil bilgisi

- İki dil ve iki yazı/kontrast durumundaki sentetik hesabı değiştirirken yeni kimlikle eski yönetici profilinin kullanıcı adı, ana sayfa selamlaması, üst yönetim bağlantısı ve hesap/drawer menüleri eşleşebiliyordu. 16 temel gözlemde dört hesap geçişi senaryosu doğrulandı. Gerçek kullanıcının verisi okunmadı; gerçek bir veri sızıntısı olduğu ileri sürülmez.
- Tek, saf arayüz profil eşleştirme kuralı, yalnız yüklemesi tamamlanmış ve etkin kullanıcı kimliğiyle aynı olan profilin adını, avatarını ve rolünü gösterir. Hesap menüsü açık kaldığı hesabın kimliğine bağlanır; yeni hesap veya geçici yüklemede kapanır. Profil doğrulanmamışken eski yönetim bağlantısı ve kullanıcı adı gösterilmez; genel gezinme ve yeni hesaba ait temel bağlantılar korunur. Ana sayfada eski isim yerine genel selamlama, çekmece menüsünde doğrulanmamış profil açıklaması gösterilir. Bu bir istemci görünüm katmanıdır; gerçek yetkilendirme ve sunucu kuralları değişmedi.
- İlk adayın koyu yüksek kontrast çekmecesinde önceki beyaz yazılı indigo “EF” simgesinde iki axe kontrast sorunu bulundu. Sitenin mevcut 48 px marka simgesi, üst gezinme ve footer ile uyumlu olarak tekrar kullanıldı. Son seçili 320 XL ve 390 normal çekmece görünümleri incelendi.
- Exact build ve **190 birim testi** (altı yeni profil eşleştirme testi dahil) geçti. 12 dil/tema/kontrast durumunda hesap kimliği/rol, menü, yükleme, çıkış, sentetik moderatörün geri dönmesi, yedi ekran genişliği ve axe: **264/264**. Mobil gezinme 72/72, üst menü görünür yazı 198/198, güncel bağlantı konumları 120/120, erişilebilirlik menüsü 160/160: toplam **814 arayüz gözlemi**. Sıfır gözlenen yazma; gerçek oturum açma/çıkış, rol atama veya Supabase işlemi yapılmadı.

### V47 — Tartışma taslakları, yanıtlar ve profil moderasyon görünümü

- Dört sentetik dil/yazı durumunda 24 temel gözlem: yeni tartışma formunda hesap değişince eski başlık, içerik ve yetkili sabitleme/kilitleme alanları yeni hesaba taşınıyordu. Tartışma detayında önceki rolün çözüm düğmesi kalıyor ve oturum yüklenirken yazma alanı etkin olabiliyordu. Önceki yanıt taslağı zaten hesap değişiminde bir etkiyle siliniyordu; bu doğru davranış korunur. Herkese açık profilin önceki moderasyon açıklaması da eşleşmeyen rol ile gösterilebiliyordu.
- Yeni konu formu ve tartışma çalışma alanı gerçek etkin kullanıcı kimliğine bağlanır. Aynı hesabın geçici yüklenme durumunda taslak ve yetkili seçimler korunur; hesap değişiminde farklı hesabın taslağı gösterilmez. Doğrulanmış rol kaldırıldığında eski sabitleme/kilitleme tercihi sıfırlanır. Oturum yüklenirken yanıt kontrolleri kilitlenir ve açıklaması kilitli konu durumuyla karıştırılmaz. Söz konusu profil eşleştirme kuralı çözüm düğmesi ve herkese açık profilin moderasyon bağlantısına uygulanır.
- Bu düzenleme yalnız arayüz durumu ve görünür/etkin kontrolleri etkiler. Mevcut yayınlama, çözüm işaretleme, takip ve diğer sunucu işlem yöntemleri değiştirilmedi; Preview'da zaten kapalı olan gerçek işlem kontrolleri kapalı kalır.
- Exact build ve 190 birim testi geçti. 12 dil/tema/kontrast durumunda üç sayfanın hesap geçişi, taslak, role bağlı görünüm ve Preview sınırı **132/132**; tartışma detay 54/54, konu düzenleyici 32/32, profil geçişi ve üye erişimi 28/28, profil arayüzü 80/80; toplam **326 arayüz gözlemi**. Profil regresyonunda ilk testte React'in taslak durumunu işlemeyi beklemeyen seçici ve anonim sentetik sunucu ile üye profili senaryosu karışmıştı; uygun izole üye örneği ve görünür durum beklemesiyle tekrar geçti. Sentetik kayıtlar dışında gerçek kullanıcı adı, taslağı, gönderi, canlı AI veya Supabase kullanılmadı.

### V48 — Hesaplayıcı menüsü, arama ve sosyal paylaşım açıklamalarının uyumu

- Önceki çekmece menüsünde iki farklı hesaplayıcı bağlantısının yanında "Resmî Ek-2", genel bölümde eski yıl ve "robot" ifadesi vardı. İki dilde gerçek görünüm ve sekiz sayfanın arama/sosyal paylaşım metaverileri kontrol edildi (18 temel gözlem). Balthazard'ın arama açıklaması model sonucu yerine kesin kurul oranı izlenimi veriyor; çeşitli diğer açıklamalar önceki yılın tutarını güncel sonuç gibi sunuyordu. Bu kopyalar V42'de düzeltilen görünür model uyarılarıyla uyuşmuyordu.
- Gezinme menüsü ve hesaplama bağlantıları daha kısa, nötr ve iki dilde tutarlı hale geldi. Altı hesaplayıcı model etiketi, erken emeklilik ise doğrulama etiketi taşır. Eski resmî rozet ve yıl başlığı kaldırıldı; bilinmeyen profil için sahte kullanıcı adı oluşturulmaz. Mevcut yedi sayfa bağlantısı ve footer bağlantısı korunur. Ekran görüntülerinde 320 XL ve 390 normal görünümde etiketlerin okuyucuya daha anlaşılır olduğu görüldü.
- Hesaplama merkezinin ve yedi detayın başlık/açıklama/OG/Twitter metni tahmin, saklanan model ve doğrulama diliyle uyumlu hale geldi. Her sayfa kendi canonical adresini korur; Vercel Preview noindex durumunda kalır. Tarihsel 2026 model verileri, oranlar, formüller, sunucu MCP ve hukuki değerlendirme değiştirilmedi; hiçbir 2027 tutarı varsayılmadı.
- Exact build ve **190 birim testi**, 15 çift dil dosyada **1.328 mesaj sözleşmesi** geçti. İlk testteki locator argümanı ve hâlihazırda var olan footer etiketinin yanlış beklenmesi yalnız testte düzeltildi. Son 12 dil/tema/kontrast durumunda sekiz genişlik, sekiz sayfanın gerçek metaverileri, yedi klavye yönlendirmesi/aktif bağlantı, footer, model etiketleri, axe ve profil geri dönüşü: **324/324**. Yasal açıklama 396/396, hedefli tekrar 99/99; hesaplama çalışma alanı 42/42 ve hedefli tekrar 9/9; yerel AI arayüzü 72/72, konum denetimi 120/120: toplam **1.062 arayüz gözlemi**.
- İlk yasal açıklama koşusunda tek bir geçici React hydration uyarısı görüldü; tarayıcı hazır olma ve gerçek sonuç değişimi beklemesiyle yapılan tekrarlar ve tam matris temiz geçti. Bu gözlem için uygulamanın hydration kaynak kodu değiştirilmedi, genel olarak bu sınıf hatanın tamamen giderildiği ileri sürülmez. Testlerde canlı AI çağrısı veya veri yazma gözlenmedi; üretim ve Supabase değişmedi.
