# V40 — Oturumlu görünür kontrol envanteri

1 Ocak 2027. Kaynak: V40 aynı frontend kaynakları üzerine izole sentetik hesaplar, konuşmalar, kayıtlar ve sunucu rolleri. Bu rapor canlı kullanıcı bilgisi veya gerçek yetkilendirme testi içermez.

32 yönetici, 30 moderatör, 29 üye çalışma durumu iki dilde açıldı: **182 durum, 2.190 ayrı kontrol gözlemi**. Aynı kontrol birden fazla dil, rol veya durumda görünebilir; sayı benzersiz özellik sayısı değildir. Gözlenen isimsiz kontrol, çalışma zamanı/test hatası veya veri yazma isteği yok. TR koyu görünümde 390 ve 1366 px için 182 ekran görüntüsü alındı. Bu temel envanter ayrıca genişletilmiş görünüm matrisinden bağımsızdır.

| Rol | Durum | Kontrol gözlemi | İsimsiz | Gözlenen yazma |
|---|---:|---:|---:|---:|
| Yönetici | 64 | 812 | 0 | 0 |
| Moderatör | 60 | 728 | 0 | 0 |
| Üye | 58 | 650 | 0 | 0 |

## Sayfa/durum envanteri

TR ve EN için durum başına görünür kontrol sayısı. Devre dışı kontroller de bu envanterde belirtilir; gerçek işlem veya erişim izni verilmiş sayılmaz.

### Yönetici

| Sayfa | Durum | TR | EN | TR devre dışı | EN devre dışı |
|---|---|---:|---:|---:|---:|
| /admin | overview | 18 | 18 | 0 | 0 |
| /admin/content | pending reports | 16 | 16 | 2 | 2 |
| /admin/content | resolved reports | 14 | 14 | 0 | 0 |
| /admin/users | member list | 15 | 15 | 1 | 1 |
| /admin/users | member management dialog | 4 | 4 | 2 | 2 |
| /admin/categories | category tree | 13 | 13 | 0 | 0 |
| /admin/categories | new category dialog | 8 | 8 | 1 | 1 |
| /developers | register application dialog | 7 | 7 | 1 | 1 |
| /developers | edit application dialog | 7 | 7 | 1 | 1 |
| /developers | apps | 6 | 6 | 2 | 2 |
| /developers | docs | 6 | 6 | 0 | 0 |
| /developers | button | 21 | 21 | 0 | 0 |
| /developers | widget | 23 | 23 | 0 | 0 |
| /developers | rest | 0 | 0 | 0 | 0 |
| /developers | console | 11 | 11 | 0 | 0 |
| /developers | webmcp | 1 | 1 | 0 | 0 |
| /messages | conversation list | 4 | 4 | 0 | 0 |
| /messages | text conversation | 4 | 4 | 0 | 0 |
| /messages | voice-message conversation | 7 | 7 | 0 | 0 |
| /communities | directory | 6 | 6 | 0 | 0 |
| /communities | create form | 4 | 4 | 1 | 1 |
| /webmcp | tab MCP konsolu | 46 | — | 0 | — |
| /webmcp | tab Sunucu dizini | 13 | — | 0 | — |
| /webmcp | tab Başlangıç rehberi | 10 | — | 0 | — |
| /webmcp | tab Yapılandırmalar | 12 | — | 0 | — |
| /webmcp | tab WebMCP | 11 | 11 | 0 | 0 |
| /webmcp | tab Dizin durumu | 10 | — | 0 | — |
| /profile | profile editor | 23 | 23 | 4 | 4 |
| /tercihler | account/device preferences | 13 | 13 | 7 | 7 |
| /discussions/new | composer preview | 27 | 27 | 2 | 2 |
| / | account menu | 11 | 11 | 0 | 0 |
| / | accessibility dialog | 35 | 35 | 0 | 0 |
| /webmcp | tab MCP console | — | 46 | — | 0 |
| /webmcp | tab Server directory | — | 13 | — | 0 |
| /webmcp | tab Getting started | — | 10 | — | 0 |
| /webmcp | tab Configurations | — | 12 | — | 0 |
| /webmcp | tab Directory status | — | 10 | — | 0 |

### Moderatör

| Sayfa | Durum | TR | EN | TR devre dışı | EN devre dışı |
|---|---|---:|---:|---:|---:|
| /admin | overview | 10 | 10 | 0 | 0 |
| /admin/content | pending reports | 14 | 14 | 2 | 2 |
| /admin/content | resolved reports | 12 | 12 | 0 | 0 |
| /admin/users | moderator gate | 5 | 5 | 0 | 0 |
| /admin/categories | moderator gate | 5 | 5 | 0 | 0 |
| /developers | register application dialog | 7 | 7 | 1 | 1 |
| /developers | edit application dialog | 7 | 7 | 1 | 1 |
| /developers | apps | 6 | 6 | 2 | 2 |
| /developers | docs | 6 | 6 | 0 | 0 |
| /developers | button | 21 | 21 | 0 | 0 |
| /developers | widget | 23 | 23 | 0 | 0 |
| /developers | rest | 0 | 0 | 0 | 0 |
| /developers | console | 11 | 11 | 0 | 0 |
| /developers | webmcp | 1 | 1 | 0 | 0 |
| /messages | conversation list | 4 | 4 | 0 | 0 |
| /messages | text conversation | 4 | 4 | 0 | 0 |
| /messages | voice-message conversation | 7 | 7 | 0 | 0 |
| /communities | directory | 6 | 6 | 0 | 0 |
| /communities | create form | 4 | 4 | 1 | 1 |
| /webmcp | tab MCP konsolu | 46 | — | 0 | — |
| /webmcp | tab Sunucu dizini | 13 | — | 0 | — |
| /webmcp | tab Başlangıç rehberi | 10 | — | 0 | — |
| /webmcp | tab Yapılandırmalar | 12 | — | 0 | — |
| /webmcp | tab WebMCP | 11 | 11 | 0 | 0 |
| /webmcp | tab Dizin durumu | 10 | — | 0 | — |
| /profile | profile editor | 23 | 23 | 4 | 4 |
| /tercihler | account/device preferences | 13 | 13 | 7 | 7 |
| /discussions/new | composer preview | 27 | 27 | 2 | 2 |
| / | account menu | 11 | 11 | 0 | 0 |
| / | accessibility dialog | 35 | 35 | 0 | 0 |
| /webmcp | tab MCP console | — | 46 | — | 0 |
| /webmcp | tab Server directory | — | 13 | — | 0 |
| /webmcp | tab Getting started | — | 10 | — | 0 |
| /webmcp | tab Configurations | — | 12 | — | 0 |
| /webmcp | tab Directory status | — | 10 | — | 0 |

### Üye

| Sayfa | Durum | TR | EN | TR devre dışı | EN devre dışı |
|---|---|---:|---:|---:|---:|
| /admin | member gate | 3 | 3 | 0 | 0 |
| /admin/content | member gate | 3 | 3 | 0 | 0 |
| /admin/users | member gate | 3 | 3 | 0 | 0 |
| /admin/categories | member gate | 3 | 3 | 0 | 0 |
| /developers | register application dialog | 7 | 7 | 1 | 1 |
| /developers | edit application dialog | 7 | 7 | 1 | 1 |
| /developers | apps | 6 | 6 | 2 | 2 |
| /developers | docs | 6 | 6 | 0 | 0 |
| /developers | button | 21 | 21 | 0 | 0 |
| /developers | widget | 23 | 23 | 0 | 0 |
| /developers | rest | 0 | 0 | 0 | 0 |
| /developers | console | 11 | 11 | 0 | 0 |
| /developers | webmcp | 1 | 1 | 0 | 0 |
| /messages | conversation list | 4 | 4 | 0 | 0 |
| /messages | text conversation | 4 | 4 | 0 | 0 |
| /messages | voice-message conversation | 7 | 7 | 0 | 0 |
| /communities | directory | 6 | 6 | 0 | 0 |
| /communities | create form | 4 | 4 | 1 | 1 |
| /webmcp | tab MCP konsolu | 46 | — | 0 | — |
| /webmcp | tab Sunucu dizini | 13 | — | 0 | — |
| /webmcp | tab Başlangıç rehberi | 10 | — | 0 | — |
| /webmcp | tab Yapılandırmalar | 12 | — | 0 | — |
| /webmcp | tab WebMCP | 11 | 11 | 0 | 0 |
| /webmcp | tab Dizin durumu | 10 | — | 0 | — |
| /profile | profile editor | 22 | 22 | 4 | 4 |
| /tercihler | account/device preferences | 13 | 13 | 7 | 7 |
| /discussions/new | composer preview | 24 | 24 | 2 | 2 |
| / | account menu | 10 | 10 | 0 | 0 |
| / | accessibility dialog | 35 | 35 | 0 | 0 |
| /webmcp | tab MCP console | — | 46 | — | 0 |
| /webmcp | tab Server directory | — | 13 | — | 0 |
| /webmcp | tab Getting started | — | 10 | — | 0 |
| /webmcp | tab Configurations | — | 12 | — | 0 |
| /webmcp | tab Directory status | — | 10 | — | 0 |

## Kontrol listesi (TR; durum bazında)

Kontrol adı, türü, seçili/salt okunur durum ve varsa hedef rota. Sentetik kullanıcı ve uygulama adları örnek veridir.

### Yönetici

**/admin — overview**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Üyeler (link) → `/admin/users`
- Kategoriler (link) → `/admin/categories`
- Geliştirici merkezi (link) → `/developers`
- Üyeler · İlgili alanı aç (link) → `/admin/users`
- Konular · İlgili alanı aç (link) → `/admin/content`
- Yorumlar · İlgili alanı aç (link) → `/admin/content`
- Kategoriler · İlgili alanı aç (link) → `/admin/categories`
- Bekleyen ihbarlar · İlgili alanı aç (link) → `/admin/content`
- Doğrulanan üyeler · İlgili alanı aç (link) → `/admin/users`
- Rozet tanımları · İlgili alanı aç (link) → `/admin/users`
- İçerik moderasyonuKonular, durum filtreleri ve bildirim kuyruğu. (link) → `/admin/content`
- Üye, rol ve rozet yönetimiYetkileri ve doğrulama durumunu denetle. (link) → `/admin/users`
- Kategori yönetimiTopluluk taksonomisini düzenle. (link) → `/admin/categories`
- Geliştirici merkeziOAuth, API, widget ve WebMCP. (link) → `/developers`
- ErişilebilirlikErişilebilirlik özelliklerini ve bildirim yöntemini incele. (link) → `/accessibility`

**/admin/content — pending reports**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Üyeler (link) → `/admin/users`
- Kategoriler (link) → `/admin/categories`
- Geliştirici merkezi (link) → `/developers`
- Yenile (button)
- Bekliyor (1) (button) [durum: true]
- Çözüldü (1) (button) [durum: false]
- Reddedildi (0) (button) [durum: false]
- Tümü (2) (button) [durum: false]
- Üye profili (link) → `/profile/00000000-0000-4000-8000-000000000002`
- Çöz (button) (devre dışı)
- Reddet (button) (devre dışı)
- Konu ara (search)
- Konu durumu (select)

**/admin/content — resolved reports**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Üyeler (link) → `/admin/users`
- Kategoriler (link) → `/admin/categories`
- Geliştirici merkezi (link) → `/developers`
- Yenile (button)
- Bekliyor (1) (button) [durum: false]
- Çözüldü (1) (button) [durum: true]
- Reddedildi (0) (button) [durum: false]
- Tümü (2) (button) [durum: false]
- Üye profili (link) → `/profile/00000000-0000-4000-8000-000000000003`
- Konu ara (search)
- Konu durumu (select)

**/admin/users — member list**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Üyeler (link) → `/admin/users`
- Kategoriler (link) → `/admin/categories`
- Geliştirici merkezi (link) → `/developers`
- Yenile (button)
- Rozet tanımla (button)
- Üye ara (text)
- Rol filtresi (select)
- Doğrulama filtresi (select)
- Rozet filtresi (select)
- Üyeyi yönet (button)
- Önceki (button) (devre dışı)
- Sonraki (button)

**/admin/users — member management dialog**

- Doğrula (button) (devre dışı) [durum: false]
- Synthetic helpful member · Verilmedi (button) (devre dışı) [durum: false]
- Kapat (button)
- Profil sayfası (link) → `/profile/00000000-0000-4000-8000-000000000002`

**/admin/categories — category tree**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Üyeler (link) → `/admin/users`
- Kategoriler (link) → `/admin/categories`
- Geliştirici merkezi (link) → `/developers`
- Yenile (button)
- Yeni kategori (button)
- Kategori ara (search)
- İncele (button)
- Aç (link) → `/category/synthetic-root`
- Aç (link) → `/category/synthetic-child`
- Aç (link) → `/category/synthetic-grandchild`

**/admin/categories — new category dialog**

- Ad (text)
- Kategori adresi (slug) (text)
- Açıklama (textarea)
- Üst kategori (select)
- Görüntüleme sırası (number)
- Simge (select)
- Kapat (button)
- Kaydet (button) (devre dışı)

**/developers — register application dialog**

- Kapat (button)
- Uygulama Adı * (text)
- Yönlendirme URI'leri (Redirect URIs) * (textarea)
- Açıklama (İsteğe bağlı) (text)
- Logo URL (İsteğe bağlı) (url)
- İptal (button)
- Uygulamayı kaydet (button) (devre dışı)

**/developers — edit application dialog**

- Kapat (button)
- Uygulama Adı * (text)
- Yönlendirme URI'leri * (textarea)
- Açıklama (text)
- Logo URL (İsteğe bağlı) (url)
- İptal (button)
- Değişiklikleri kaydet (button) (devre dışı)

**/developers — apps**

- Yenile (button)
- Client ID'yi kopyala (button)
- OAuth Giriş Ekranını Test Et (link) → `/api/oauth/authorize`
- Uygulamayı Düzenle (button)
- Gizli anahtarı yenile (button) (devre dışı)
- Uygulamayı Sil (button) (devre dışı)

**/developers — docs**

- Logolu Buton Kılavuzu → (button)
- NextAuth.js (button)
- nodejs (button)
- python (button)
- php (button)
- Kopyala (button)

**/developers — button**

- Yeşil (Canlı) (button) [durum: true]
- Kurumsal mavi (button) [durum: false]
- Koyu Gece (button) [durum: false]
- Beyaz Çerçeveli (button) [durum: false]
- Kompakt (button) [durum: false]
- Standart (button) [durum: true]
- Büyük (button) [durum: false]
- Logo Rozeti + MetinKompakt kurumsal rozet (button) [durum: true]
- Tam Wordmark LogoTam kurumsal logo (button) [durum: false]
- Yetkilendirilecek Uygulamanız: (select)
- Yönlendirme adresi (select)
- EngelsizForum ile giriş yap (button)
- Onay ekranını incele (yeni sekme) (link) → `/oauth/authorize`
- HTML & CSS (button) [durum: true]
- React / Next.js (button) [durum: false]
- Doğrudan İmaj (SVG Link) (button) [durum: false]
- Resmî logo (SVG) (button) [durum: false]
- Kodu Kopyala (button)
- İndir (link) → `/brand/engelsizforum-logo.svg`
- İndir (link) → `/brand/btn-login-green.svg`
- İndir (link) → `/brand/btn-login-blue.svg`

**/developers — widget**

- Sağ alt (varsayılan) (button) [durum: true]
- Sol alt (button) [durum: false]
- Sağ üst (button) [durum: false]
- Sol üst (button) [durum: false]
- İndigo (button) [durum: false]
- Engelsiz Mavisi (button) [durum: true]
- Zümrüt Yeşili (button) [durum: false]
- Turuncu (button) [durum: false]
- Mor (button) [durum: false]
- Özel widget rengi (color)
- Türkçe (tr) (button) [durum: true]
- English (en) (button) [durum: false]
- Kurulum bağlantısıBu sürüm / önizlemeCanlı site (kararlı) (select)
- Widget'ı Aç (button)
- Disleksi fontu (button)
- Okuma cetveli (button)
- HTML / Web (button) [durum: true]
- React / Next.js (button) [durum: false]
- JS API (button) [durum: false]
- Wappalyzer JSON (button) [durum: false]
- Kopyala (button)
- Tarayıcımda İmzaları Denetle (button)
- Katkı şartlarını oku (link) → `[external]`

**/developers — rest**


**/developers — console**

- POSTBalthazard Hesapla (button)
- GETTartışmalar Beslemesi (button)
- GETOAuth UserInfo (button)
- GETOIDC Discovery (button)
- GETWebMCP JSON (button)
- Metot (select)
- Uç nokta (text)
- İsteği Gönder (button)
- Authorization Header (İsteğe Bağlı Bearer Token): (password)
- JSON Biçimlendir (button)
- JSON İstek Gövdesi (Body): (textarea)

**/developers — webmcp**

- Kopyala (button)

**/messages — conversation list**

- Yenile (button)
- Sohbetlerde arama yap (search)
- SASynthetic AliceSynthetic history A2 gün önce (button) [durum: false]
- SBSynthetic BobSynthetic history B2 gün önce (button) [durum: false]

**/messages — text conversation**

- Yenile (button)
- Sohbet listesine geri dön (button)
- Mesajları yenile (button)
- Profili Gör (link) → `/profile/00000000-0000-4000-8000-000000000022`

**/messages — voice-message conversation**

- Yenile (button)
- Sohbet listesine geri dön (button)
- Mesajları yenile (button)
- Profili Gör (link) → `/profile/00000000-0000-4000-8000-000000000023`
- Sesli mesajı oynat (button)
- Sesli mesaj ilerleme çubuğu (range)
- Oynatma hızı: 1 katı (button)

**/communities — directory**

- Forum (link) → `/`
- Topluluklarda ara (search)
- Topluluk kur (button) [durum: false]
- Fixture communityA synthetic public group. (link) → `/communities/fixture-community`
- Fixture categoryA synthetic public category. (link) → `/category/fixture-category`
- Fixture child categoryA synthetic public category. (link) → `/category/fixture-child`

**/communities — create form**

- Ad (text)
- Forum kategorisi (select)
- Açıklama (textarea)
- Topluluğu oluştur (button) (devre dışı)

**/webmcp — tab MCP konsolu**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: true]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Araç ara (search)
- Araç kategorisi (select)
- Engelsiz Harita Projesi: Erişilebilir Mekanlar, Rampa & Şarj İstasyonlarıengelsiz_harita_location_finder (button) [durum: false]
- Engelsiz Kariyer Projesi: Engelli İş İlanları & EKPSS Kontenjanlarıengelsiz_kariyer_job_search (button) [durum: false]
- Engelsiz Eğitim Projesi: Engelli Öğrenci Bursları & Sesli Kütüphaneengelsiz_egitim_burs_rehberi (button) [durum: false]
- Engelsiz Sanat Projesi: Sesli Betimlemeli Tiyatro & Kapsayıcı Sporengelsiz_sanat_etkinlik_rehberi (button) [durum: false]
- Engelsiz Teknoloji Projesi: Yardımcı Donanımlar & SGK SUT Desteğiengelsiz_teknoloji_hardware_finder (button) [durum: false]
- Resmi Gazete, Aile Bakanlığı & SGK Canlı Haber Ajanıengelsizforum_live_disability_news (button) [durum: true]
- Google Grounding Canlı Web Araması & Mevzuat Tarayıcıengelsizforum_web_search (button) [durum: false]
- EngelsizForum İçi Arama & Soru-Cevapengelsizforum_search (button) [durum: false]
- Balthazard Net Engel Oranı & Hak Hesaplayıcıengelsizforum_balthazard_calc (button) [durum: false]
- Yasal Engelli Hakları & Emeklilik Sorgulamaengelsizforum_disability_rights_guide (button) [durum: false]
- ÖTV 2026, Emeklilik & Evde Bakım Mevzuatıengelsizforum_legislation_lookup (button) [durum: false]
- RAM & Özel Eğitim Destek Rehberiengelsizforum_ram_special_education_info (button) [durum: false]
- Site İçi Erişilebilirlik Tercihleri Moduengelsizforum_accessibility_toggle (button) [durum: false]
- EngelsizForum Kategori Ağacı & Konularengelsizforum_get_categories (button) [durum: false]
- ÇÖZGER Çocuk Özel Gereksinim Derecesiengelsizforum_cozger_calculator (button) [durum: false]
- Web & Mobil Erişilebilirlik Audit Aracıengelsizforum_accessibility_checker (button) [durum: false]
- engelsizforum_assistive_tech_finderengelsizforum_assistive_tech_finder (button) [durum: false]
- Engellilik Gelir Vergisi İndirimi Hesabıengelsizforum_tax_discount_calc (button) [durum: false]
- SGK Medikal Cihaz & Protez Ödeneği Sorgulamaengelsizforum_sgk_prosthesis_coverage (button) [durum: false]
- Evde Bakım Maaşı Gelir Testi & Şartlarıengelsizforum_home_care_allowance_calc (button) [durum: false]
- TS 9111 Engelli Rampası & Mimari Standartlarengelsizforum_wheelchair_ramp_standards (button) [durum: false]
- 4857 İş Kanunu, Tüketici & Borçlar Hukukuengelsizforum_general_legislation_lookup (button) [durum: false]
- AI Belge, Rapor & Dilekçe Özetleyiciengelsizforum_text_summarizer_ai (button) [durum: false]
- Resmi Gazete & Haber Doğrulama Ajanı (Fact-Checker AI)engelsizforum_fact_checker_ai (button) [durum: false]
- Maaş, Net-Brüt & Kıdem Tazminatı Hesabıengelsizforum_general_tax_salary_calc (button) [durum: false]
- Ofis, Postür & Bilgisayar Ergonomisi Danışmanıengelsizforum_universal_ergonomics_checker (button) [durum: false]
- AFAD Engelli Afet & Acil Durum Rehberiengelsizforum_emergency_disaster_info (button) [durum: false]
- e-Devlet, MHRS & CİMER Kamu Rehberiengelsizforum_turkiye_gov_guide (button) [durum: false]
- Engelli Bireyler İçin Kariyer & CV Danışmanıengelsizforum_career_cv_advisor (button) [durum: false]
- WCAG 2.2 AAA & Clean Code Denetçisiengelsizforum_code_accessibility_inspector (button) [durum: false]
- Hukuki & Medikal Terim Sözlüğü Ajanıengelsizforum_universal_dictionary_slang (button) [durum: false]
- JSON düzenle (button) [durum: false]
- topic (zorunlu)Haber konusu veya arama terimi (ör. ÖTV 2026 kararları, Resmi Gazete engelli kararları, EKPSS 2026, SGK protez ödemeleri, Evde bakım zammı) (text)
- scopeArama kapsamı: turkiye \| global \| resmi_gazete \| teknoloji (text)
- İsteği önizle (button)

**/webmcp — tab Sunucu dizini**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: true]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Yenile (button)
- Sunucu ara (search)
- Kategori (select)
- İstemci (select)

**/webmcp — tab Başlangıç rehberi**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: true]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Yapılandırmaları aç (button)

**/webmcp — tab Yapılandırmalar**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: true]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- İstemci seçin (select)
- Kopyala (button)
- JSON indir (button)

**/webmcp — tab WebMCP**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: true]
- Dizin durumu (button) [durum: false]
- Kontrol et (button)
- Erişilebilirlik ayarları (link) → `/accessibility-settings`

**/webmcp — tab Dizin durumu**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: true]
- Dizini yenile (button)

**/profile — profile editor**

- Ana sayfa (link) → `/`
- Herkese açık profil (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Özel mesajlar (link) → `/messages`
- Kullanıcı adı (text)
- Ad soyad (text)
- Biyografi (textarea)
- Değişiklikleri geri al (button) (devre dışı)
- Değişiklikleri kaydet (button) (devre dışı)
- Fotoğraf yükle (button) (devre dışı)
- Tercihlere git (link) → `/tercihler`
- Mevcut şifre (password)
- Şifreyi göster (button) [durum: false]
- Yeni şifre (password)
- Yeni şifre (tekrar) (password)
- Şifreyi Değiştir (button) (devre dışı)
- Yeni konu başlat (link) → `/discussions/new`
- Balthazard hesaplayıcı (link) → `/hesaplama/balthazard`
- ÖTV muafiyeti (link) → `/hesaplama/otv`
- Engelli erken emeklilik (link) → `/hesaplama/erken-emeklilik`
- Tekrar dene (button)
- @fixture.member (link) → `/profile/00000000-0000-4000-8000-000000000001`
- FI@fixture.memberYönetici (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Yardım merkezi (link) → `/help`

**/tercihler — account/device preferences**

- Profil (link) → `/profile`
- Konuma yanıt yazıldığında (switch) (devre dışı) [durum: true]
- Konum beğenildiğinde (switch) (devre dışı) [durum: false]
- Beni biri takip ettiğinde (switch) (devre dışı) [durum: true]
- Yeni özel mesaj geldiğinde (switch) (devre dışı) [durum: false]
- HerkesGiriş yapmamış ziyaretçiler dahil herkes profilinizi görebilir. (button) (devre dışı) [durum: true]
- Yalnızca üyelerZiyaretçiler yalnızca kullanıcı adınızı görür; biyografi, istatistikler ve konularınız gizlenir. (button) (devre dışı) [durum: false]
- Okuduğum konularda adımı göster (switch) [durum: true]
- Gizlilik Politikası (link) → `/privacy`
- Zorunlu çerezler (switch) (devre dışı) [durum: true]
- Analitik çerezler (switch) [durum: false]
- Reklam çerezleri (switch) [durum: false]
- Tüm erişilebilirlik ayarları (link) → `/accessibility-settings`

**/discussions/new — composer preview**

- Ana Sayfa (link) → `/`
- Tartışmalar (link) → `/discussions`
- Forum Kategorisi * (select)
- [ÖTV 2026] (button) [durum: false]
- [Emsal Karar] (button) [durum: false]
- [Sağlık Raporu] (button) [durum: false]
- [EKPSS 2026] (button) [durum: false]
- [Evde Bakım] (button) [durum: false]
- [SGK İtiraz] (button) [durum: false]
- [Medikal & Cihaz] (button) [durum: false]
- Konu Başlığı * (text)
- Düzenle (button) [durum: true]
- Önizle (button) [durum: false]
- Resim ekle (button) (devre dışı)
- Mesaj İçeriği * (textarea)
- Sabitle (checkbox)
- Yoruma Kilitle (checkbox)
- İptal (button)
- Konuyu Yayınla (button) (devre dışı)
- Yeni konu başlat (link) → `/discussions/new`
- Balthazard hesaplayıcı (link) → `/hesaplama/balthazard`
- ÖTV muafiyeti (link) → `/hesaplama/otv`
- Engelli erken emeklilik (link) → `/hesaplama/erken-emeklilik`
- Tekrar dene (button)
- @fixture.member (link) → `/profile/00000000-0000-4000-8000-000000000001`
- FI@fixture.memberYönetici (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Yardım merkezi (link) → `/help`

**/ — account menu**

- Forumda ara (link) → `/search`
- Switch to English (button)
- Detaylı Erişilebilirlik Menüsü (button) [durum: false]
- Profilim (button) [durum: true]
- Profilim (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Profili düzenle (link) → `/profile`
- Özel Mesajlar (link) → `/messages`
- Tercihler (link) → `/tercihler`
- Geliştirici Portalı (link) → `/developers`
- Yönetim Paneli (ACP) (link) → `/admin`
- Çıkış Yap (button)

**/ — accessibility dialog**

- Tüm erişilebilirlik ayarlarını varsayılana sıfırla (button)
- Erişilebilirlik menüsünü kapat (button)
- Standart - Yalın ve yüksek kontrastlı modern forum arayüzü. (button) [durum: true]
- Görme Desteği - Yüksek kontrast, büyük metin, belirgin imleç ve sesli etiket rehberi. (button) [durum: false]
- İşitme Desteği - Ses yerine yanıp sönmeyen görsel bildirim çerçevesi. (button) [durum: false]
- Disleksi & DEHB - OpenDyslexic fontu, satır takip cetveli ve dikkati dağıtmayan sade akış. (button) [durum: false]
- Motor Destek - Geniş tıklama hedefleri, animasyonsuzluk ve klavye kısayolları. (button) [durum: false]
- Yazı boyutunu küçült (button)
- Yazı boyutunu büyüt (button)
- Gece (button) [durum: true]
- Gündüz (button) [durum: false]
- Göz yormama (button) [durum: false]
- Sistem (button) [durum: false]
- Küçük (button) [durum: false]
- Normal (button) [durum: true]
- Büyük (button) [durum: false]
- Çok Büyük (button) [durum: false]
- Yüksek Kontrast (switch) [durum: false]
- Sesli rehber (switch) [durum: false]
- Büyük Belirgin İmleç (switch) [durum: false]
- Kapalı (button) [durum: true]
- Protanopi (Kırmızı) (button) [durum: false]
- Döteranopi (Yeşil) (button) [durum: false]
- Tritanopi (Mavi) (button) [durum: false]
- Tam Renk Körlüğü (button) [durum: false]
- Varsayılan (button) [durum: true]
- Lexend (button) [durum: false]
- OpenDyslexic (button) [durum: false]
- Geniş Harf ve Satır Aralığı (switch) [durum: false]
- Okuma Cetveli (Satır Kılavuzu) (switch) [durum: false]
- Biyonik Okuma (Bionic) (switch) [durum: false]
- Odak modu (switch) [durum: false]
- Görsel bildirimler (switch) [durum: false]
- Hareketi azalt (switch) [durum: false]
- Tüm erişilebilirlik ayarları (link) → `/accessibility-settings`

### Moderatör

**/admin — overview**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Geliştirici merkezi (link) → `/developers`
- Konular · İlgili alanı aç (link) → `/admin/content`
- Yorumlar · İlgili alanı aç (link) → `/admin/content`
- Bekleyen ihbarlar · İlgili alanı aç (link) → `/admin/content`
- İçerik moderasyonuKonular, durum filtreleri ve bildirim kuyruğu. (link) → `/admin/content`
- Geliştirici merkeziOAuth, API, widget ve WebMCP. (link) → `/developers`
- ErişilebilirlikErişilebilirlik özelliklerini ve bildirim yöntemini incele. (link) → `/accessibility`

**/admin/content — pending reports**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Geliştirici merkezi (link) → `/developers`
- Yenile (button)
- Bekliyor (1) (button) [durum: true]
- Çözüldü (1) (button) [durum: false]
- Reddedildi (0) (button) [durum: false]
- Tümü (2) (button) [durum: false]
- Üye profili (link) → `/profile/00000000-0000-4000-8000-000000000002`
- Çöz (button) (devre dışı)
- Reddet (button) (devre dışı)
- Konu ara (search)
- Konu durumu (select)

**/admin/content — resolved reports**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Geliştirici merkezi (link) → `/developers`
- Yenile (button)
- Bekliyor (1) (button) [durum: false]
- Çözüldü (1) (button) [durum: true]
- Reddedildi (0) (button) [durum: false]
- Tümü (2) (button) [durum: false]
- Üye profili (link) → `/profile/00000000-0000-4000-8000-000000000003`
- Konu ara (search)
- Konu durumu (select)

**/admin/users — moderator gate**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Geliştirici merkezi (link) → `/developers`
- Moderasyona dön (link) → `/admin/content`

**/admin/categories — moderator gate**

- Foruma dön (link) → `/`
- Genel bakış (link) → `/admin`
- Moderasyon (link) → `/admin/content`
- Geliştirici merkezi (link) → `/developers`
- Moderasyona dön (link) → `/admin/content`

**/developers — register application dialog**

- Kapat (button)
- Uygulama Adı * (text)
- Yönlendirme URI'leri (Redirect URIs) * (textarea)
- Açıklama (İsteğe bağlı) (text)
- Logo URL (İsteğe bağlı) (url)
- İptal (button)
- Uygulamayı kaydet (button) (devre dışı)

**/developers — edit application dialog**

- Kapat (button)
- Uygulama Adı * (text)
- Yönlendirme URI'leri * (textarea)
- Açıklama (text)
- Logo URL (İsteğe bağlı) (url)
- İptal (button)
- Değişiklikleri kaydet (button) (devre dışı)

**/developers — apps**

- Yenile (button)
- Client ID'yi kopyala (button)
- OAuth Giriş Ekranını Test Et (link) → `/api/oauth/authorize`
- Uygulamayı Düzenle (button)
- Gizli anahtarı yenile (button) (devre dışı)
- Uygulamayı Sil (button) (devre dışı)

**/developers — docs**

- Logolu Buton Kılavuzu → (button)
- NextAuth.js (button)
- nodejs (button)
- python (button)
- php (button)
- Kopyala (button)

**/developers — button**

- Yeşil (Canlı) (button) [durum: true]
- Kurumsal mavi (button) [durum: false]
- Koyu Gece (button) [durum: false]
- Beyaz Çerçeveli (button) [durum: false]
- Kompakt (button) [durum: false]
- Standart (button) [durum: true]
- Büyük (button) [durum: false]
- Logo Rozeti + MetinKompakt kurumsal rozet (button) [durum: true]
- Tam Wordmark LogoTam kurumsal logo (button) [durum: false]
- Yetkilendirilecek Uygulamanız: (select)
- Yönlendirme adresi (select)
- EngelsizForum ile giriş yap (button)
- Onay ekranını incele (yeni sekme) (link) → `/oauth/authorize`
- HTML & CSS (button) [durum: true]
- React / Next.js (button) [durum: false]
- Doğrudan İmaj (SVG Link) (button) [durum: false]
- Resmî logo (SVG) (button) [durum: false]
- Kodu Kopyala (button)
- İndir (link) → `/brand/engelsizforum-logo.svg`
- İndir (link) → `/brand/btn-login-green.svg`
- İndir (link) → `/brand/btn-login-blue.svg`

**/developers — widget**

- Sağ alt (varsayılan) (button) [durum: true]
- Sol alt (button) [durum: false]
- Sağ üst (button) [durum: false]
- Sol üst (button) [durum: false]
- İndigo (button) [durum: false]
- Engelsiz Mavisi (button) [durum: true]
- Zümrüt Yeşili (button) [durum: false]
- Turuncu (button) [durum: false]
- Mor (button) [durum: false]
- Özel widget rengi (color)
- Türkçe (tr) (button) [durum: true]
- English (en) (button) [durum: false]
- Kurulum bağlantısıBu sürüm / önizlemeCanlı site (kararlı) (select)
- Widget'ı Aç (button)
- Disleksi fontu (button)
- Okuma cetveli (button)
- HTML / Web (button) [durum: true]
- React / Next.js (button) [durum: false]
- JS API (button) [durum: false]
- Wappalyzer JSON (button) [durum: false]
- Kopyala (button)
- Tarayıcımda İmzaları Denetle (button)
- Katkı şartlarını oku (link) → `[external]`

**/developers — rest**


**/developers — console**

- POSTBalthazard Hesapla (button)
- GETTartışmalar Beslemesi (button)
- GETOAuth UserInfo (button)
- GETOIDC Discovery (button)
- GETWebMCP JSON (button)
- Metot (select)
- Uç nokta (text)
- İsteği Gönder (button)
- Authorization Header (İsteğe Bağlı Bearer Token): (password)
- JSON Biçimlendir (button)
- JSON İstek Gövdesi (Body): (textarea)

**/developers — webmcp**

- Kopyala (button)

**/messages — conversation list**

- Yenile (button)
- Sohbetlerde arama yap (search)
- SASynthetic AliceSynthetic history A2 gün önce (button) [durum: false]
- SBSynthetic BobSynthetic history B2 gün önce (button) [durum: false]

**/messages — text conversation**

- Yenile (button)
- Sohbet listesine geri dön (button)
- Mesajları yenile (button)
- Profili Gör (link) → `/profile/00000000-0000-4000-8000-000000000022`

**/messages — voice-message conversation**

- Yenile (button)
- Sohbet listesine geri dön (button)
- Mesajları yenile (button)
- Profili Gör (link) → `/profile/00000000-0000-4000-8000-000000000023`
- Sesli mesajı oynat (button)
- Sesli mesaj ilerleme çubuğu (range)
- Oynatma hızı: 1 katı (button)

**/communities — directory**

- Forum (link) → `/`
- Topluluklarda ara (search)
- Topluluk kur (button) [durum: false]
- Fixture communityA synthetic public group. (link) → `/communities/fixture-community`
- Fixture categoryA synthetic public category. (link) → `/category/fixture-category`
- Fixture child categoryA synthetic public category. (link) → `/category/fixture-child`

**/communities — create form**

- Ad (text)
- Forum kategorisi (select)
- Açıklama (textarea)
- Topluluğu oluştur (button) (devre dışı)

**/webmcp — tab MCP konsolu**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: true]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Araç ara (search)
- Araç kategorisi (select)
- Engelsiz Harita Projesi: Erişilebilir Mekanlar, Rampa & Şarj İstasyonlarıengelsiz_harita_location_finder (button) [durum: false]
- Engelsiz Kariyer Projesi: Engelli İş İlanları & EKPSS Kontenjanlarıengelsiz_kariyer_job_search (button) [durum: false]
- Engelsiz Eğitim Projesi: Engelli Öğrenci Bursları & Sesli Kütüphaneengelsiz_egitim_burs_rehberi (button) [durum: false]
- Engelsiz Sanat Projesi: Sesli Betimlemeli Tiyatro & Kapsayıcı Sporengelsiz_sanat_etkinlik_rehberi (button) [durum: false]
- Engelsiz Teknoloji Projesi: Yardımcı Donanımlar & SGK SUT Desteğiengelsiz_teknoloji_hardware_finder (button) [durum: false]
- Resmi Gazete, Aile Bakanlığı & SGK Canlı Haber Ajanıengelsizforum_live_disability_news (button) [durum: true]
- Google Grounding Canlı Web Araması & Mevzuat Tarayıcıengelsizforum_web_search (button) [durum: false]
- EngelsizForum İçi Arama & Soru-Cevapengelsizforum_search (button) [durum: false]
- Balthazard Net Engel Oranı & Hak Hesaplayıcıengelsizforum_balthazard_calc (button) [durum: false]
- Yasal Engelli Hakları & Emeklilik Sorgulamaengelsizforum_disability_rights_guide (button) [durum: false]
- ÖTV 2026, Emeklilik & Evde Bakım Mevzuatıengelsizforum_legislation_lookup (button) [durum: false]
- RAM & Özel Eğitim Destek Rehberiengelsizforum_ram_special_education_info (button) [durum: false]
- Site İçi Erişilebilirlik Tercihleri Moduengelsizforum_accessibility_toggle (button) [durum: false]
- EngelsizForum Kategori Ağacı & Konularengelsizforum_get_categories (button) [durum: false]
- ÇÖZGER Çocuk Özel Gereksinim Derecesiengelsizforum_cozger_calculator (button) [durum: false]
- Web & Mobil Erişilebilirlik Audit Aracıengelsizforum_accessibility_checker (button) [durum: false]
- engelsizforum_assistive_tech_finderengelsizforum_assistive_tech_finder (button) [durum: false]
- Engellilik Gelir Vergisi İndirimi Hesabıengelsizforum_tax_discount_calc (button) [durum: false]
- SGK Medikal Cihaz & Protez Ödeneği Sorgulamaengelsizforum_sgk_prosthesis_coverage (button) [durum: false]
- Evde Bakım Maaşı Gelir Testi & Şartlarıengelsizforum_home_care_allowance_calc (button) [durum: false]
- TS 9111 Engelli Rampası & Mimari Standartlarengelsizforum_wheelchair_ramp_standards (button) [durum: false]
- 4857 İş Kanunu, Tüketici & Borçlar Hukukuengelsizforum_general_legislation_lookup (button) [durum: false]
- AI Belge, Rapor & Dilekçe Özetleyiciengelsizforum_text_summarizer_ai (button) [durum: false]
- Resmi Gazete & Haber Doğrulama Ajanı (Fact-Checker AI)engelsizforum_fact_checker_ai (button) [durum: false]
- Maaş, Net-Brüt & Kıdem Tazminatı Hesabıengelsizforum_general_tax_salary_calc (button) [durum: false]
- Ofis, Postür & Bilgisayar Ergonomisi Danışmanıengelsizforum_universal_ergonomics_checker (button) [durum: false]
- AFAD Engelli Afet & Acil Durum Rehberiengelsizforum_emergency_disaster_info (button) [durum: false]
- e-Devlet, MHRS & CİMER Kamu Rehberiengelsizforum_turkiye_gov_guide (button) [durum: false]
- Engelli Bireyler İçin Kariyer & CV Danışmanıengelsizforum_career_cv_advisor (button) [durum: false]
- WCAG 2.2 AAA & Clean Code Denetçisiengelsizforum_code_accessibility_inspector (button) [durum: false]
- Hukuki & Medikal Terim Sözlüğü Ajanıengelsizforum_universal_dictionary_slang (button) [durum: false]
- JSON düzenle (button) [durum: false]
- topic (zorunlu)Haber konusu veya arama terimi (ör. ÖTV 2026 kararları, Resmi Gazete engelli kararları, EKPSS 2026, SGK protez ödemeleri, Evde bakım zammı) (text)
- scopeArama kapsamı: turkiye \| global \| resmi_gazete \| teknoloji (text)
- İsteği önizle (button)

**/webmcp — tab Sunucu dizini**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: true]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Yenile (button)
- Sunucu ara (search)
- Kategori (select)
- İstemci (select)

**/webmcp — tab Başlangıç rehberi**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: true]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Yapılandırmaları aç (button)

**/webmcp — tab Yapılandırmalar**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: true]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- İstemci seçin (select)
- Kopyala (button)
- JSON indir (button)

**/webmcp — tab WebMCP**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: true]
- Dizin durumu (button) [durum: false]
- Kontrol et (button)
- Erişilebilirlik ayarları (link) → `/accessibility-settings`

**/webmcp — tab Dizin durumu**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: true]
- Dizini yenile (button)

**/profile — profile editor**

- Ana sayfa (link) → `/`
- Herkese açık profil (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Özel mesajlar (link) → `/messages`
- Kullanıcı adı (text)
- Ad soyad (text)
- Biyografi (textarea)
- Değişiklikleri geri al (button) (devre dışı)
- Değişiklikleri kaydet (button) (devre dışı)
- Fotoğraf yükle (button) (devre dışı)
- Tercihlere git (link) → `/tercihler`
- Mevcut şifre (password)
- Şifreyi göster (button) [durum: false]
- Yeni şifre (password)
- Yeni şifre (tekrar) (password)
- Şifreyi Değiştir (button) (devre dışı)
- Yeni konu başlat (link) → `/discussions/new`
- Balthazard hesaplayıcı (link) → `/hesaplama/balthazard`
- ÖTV muafiyeti (link) → `/hesaplama/otv`
- Engelli erken emeklilik (link) → `/hesaplama/erken-emeklilik`
- Tekrar dene (button)
- @fixture.member (link) → `/profile/00000000-0000-4000-8000-000000000001`
- FI@fixture.memberModeratör (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Yardım merkezi (link) → `/help`

**/tercihler — account/device preferences**

- Profil (link) → `/profile`
- Konuma yanıt yazıldığında (switch) (devre dışı) [durum: true]
- Konum beğenildiğinde (switch) (devre dışı) [durum: false]
- Beni biri takip ettiğinde (switch) (devre dışı) [durum: true]
- Yeni özel mesaj geldiğinde (switch) (devre dışı) [durum: false]
- HerkesGiriş yapmamış ziyaretçiler dahil herkes profilinizi görebilir. (button) (devre dışı) [durum: true]
- Yalnızca üyelerZiyaretçiler yalnızca kullanıcı adınızı görür; biyografi, istatistikler ve konularınız gizlenir. (button) (devre dışı) [durum: false]
- Okuduğum konularda adımı göster (switch) [durum: true]
- Gizlilik Politikası (link) → `/privacy`
- Zorunlu çerezler (switch) (devre dışı) [durum: true]
- Analitik çerezler (switch) [durum: false]
- Reklam çerezleri (switch) [durum: false]
- Tüm erişilebilirlik ayarları (link) → `/accessibility-settings`

**/discussions/new — composer preview**

- Ana Sayfa (link) → `/`
- Tartışmalar (link) → `/discussions`
- Forum Kategorisi * (select)
- [ÖTV 2026] (button) [durum: false]
- [Emsal Karar] (button) [durum: false]
- [Sağlık Raporu] (button) [durum: false]
- [EKPSS 2026] (button) [durum: false]
- [Evde Bakım] (button) [durum: false]
- [SGK İtiraz] (button) [durum: false]
- [Medikal & Cihaz] (button) [durum: false]
- Konu Başlığı * (text)
- Düzenle (button) [durum: true]
- Önizle (button) [durum: false]
- Resim ekle (button) (devre dışı)
- Mesaj İçeriği * (textarea)
- Sabitle (checkbox)
- Yoruma Kilitle (checkbox)
- İptal (button)
- Konuyu Yayınla (button) (devre dışı)
- Yeni konu başlat (link) → `/discussions/new`
- Balthazard hesaplayıcı (link) → `/hesaplama/balthazard`
- ÖTV muafiyeti (link) → `/hesaplama/otv`
- Engelli erken emeklilik (link) → `/hesaplama/erken-emeklilik`
- Tekrar dene (button)
- @fixture.member (link) → `/profile/00000000-0000-4000-8000-000000000001`
- FI@fixture.memberModeratör (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Yardım merkezi (link) → `/help`

**/ — account menu**

- Forumda ara (link) → `/search`
- Switch to English (button)
- Detaylı Erişilebilirlik Menüsü (button) [durum: false]
- Profilim (button) [durum: true]
- Profilim (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Profili düzenle (link) → `/profile`
- Özel Mesajlar (link) → `/messages`
- Tercihler (link) → `/tercihler`
- Geliştirici Portalı (link) → `/developers`
- Yönetim Paneli (ACP) (link) → `/admin`
- Çıkış Yap (button)

**/ — accessibility dialog**

- Tüm erişilebilirlik ayarlarını varsayılana sıfırla (button)
- Erişilebilirlik menüsünü kapat (button)
- Standart - Yalın ve yüksek kontrastlı modern forum arayüzü. (button) [durum: true]
- Görme Desteği - Yüksek kontrast, büyük metin, belirgin imleç ve sesli etiket rehberi. (button) [durum: false]
- İşitme Desteği - Ses yerine yanıp sönmeyen görsel bildirim çerçevesi. (button) [durum: false]
- Disleksi & DEHB - OpenDyslexic fontu, satır takip cetveli ve dikkati dağıtmayan sade akış. (button) [durum: false]
- Motor Destek - Geniş tıklama hedefleri, animasyonsuzluk ve klavye kısayolları. (button) [durum: false]
- Yazı boyutunu küçült (button)
- Yazı boyutunu büyüt (button)
- Gece (button) [durum: true]
- Gündüz (button) [durum: false]
- Göz yormama (button) [durum: false]
- Sistem (button) [durum: false]
- Küçük (button) [durum: false]
- Normal (button) [durum: true]
- Büyük (button) [durum: false]
- Çok Büyük (button) [durum: false]
- Yüksek Kontrast (switch) [durum: false]
- Sesli rehber (switch) [durum: false]
- Büyük Belirgin İmleç (switch) [durum: false]
- Kapalı (button) [durum: true]
- Protanopi (Kırmızı) (button) [durum: false]
- Döteranopi (Yeşil) (button) [durum: false]
- Tritanopi (Mavi) (button) [durum: false]
- Tam Renk Körlüğü (button) [durum: false]
- Varsayılan (button) [durum: true]
- Lexend (button) [durum: false]
- OpenDyslexic (button) [durum: false]
- Geniş Harf ve Satır Aralığı (switch) [durum: false]
- Okuma Cetveli (Satır Kılavuzu) (switch) [durum: false]
- Biyonik Okuma (Bionic) (switch) [durum: false]
- Odak modu (switch) [durum: false]
- Görsel bildirimler (switch) [durum: false]
- Hareketi azalt (switch) [durum: false]
- Tüm erişilebilirlik ayarları (link) → `/accessibility-settings`

### Üye

**/admin — member gate**

- Foruma dön (link) → `/`
- Erişimi yeniden doğrula (button)
- Yardım merkezi (link) → `/help`

**/admin/content — member gate**

- Foruma dön (link) → `/`
- Erişimi yeniden doğrula (button)
- Yardım merkezi (link) → `/help`

**/admin/users — member gate**

- Foruma dön (link) → `/`
- Erişimi yeniden doğrula (button)
- Yardım merkezi (link) → `/help`

**/admin/categories — member gate**

- Foruma dön (link) → `/`
- Erişimi yeniden doğrula (button)
- Yardım merkezi (link) → `/help`

**/developers — register application dialog**

- Kapat (button)
- Uygulama Adı * (text)
- Yönlendirme URI'leri (Redirect URIs) * (textarea)
- Açıklama (İsteğe bağlı) (text)
- Logo URL (İsteğe bağlı) (url)
- İptal (button)
- Uygulamayı kaydet (button) (devre dışı)

**/developers — edit application dialog**

- Kapat (button)
- Uygulama Adı * (text)
- Yönlendirme URI'leri * (textarea)
- Açıklama (text)
- Logo URL (İsteğe bağlı) (url)
- İptal (button)
- Değişiklikleri kaydet (button) (devre dışı)

**/developers — apps**

- Yenile (button)
- Client ID'yi kopyala (button)
- OAuth Giriş Ekranını Test Et (link) → `/api/oauth/authorize`
- Uygulamayı Düzenle (button)
- Gizli anahtarı yenile (button) (devre dışı)
- Uygulamayı Sil (button) (devre dışı)

**/developers — docs**

- Logolu Buton Kılavuzu → (button)
- NextAuth.js (button)
- nodejs (button)
- python (button)
- php (button)
- Kopyala (button)

**/developers — button**

- Yeşil (Canlı) (button) [durum: true]
- Kurumsal mavi (button) [durum: false]
- Koyu Gece (button) [durum: false]
- Beyaz Çerçeveli (button) [durum: false]
- Kompakt (button) [durum: false]
- Standart (button) [durum: true]
- Büyük (button) [durum: false]
- Logo Rozeti + MetinKompakt kurumsal rozet (button) [durum: true]
- Tam Wordmark LogoTam kurumsal logo (button) [durum: false]
- Yetkilendirilecek Uygulamanız: (select)
- Yönlendirme adresi (select)
- EngelsizForum ile giriş yap (button)
- Onay ekranını incele (yeni sekme) (link) → `/oauth/authorize`
- HTML & CSS (button) [durum: true]
- React / Next.js (button) [durum: false]
- Doğrudan İmaj (SVG Link) (button) [durum: false]
- Resmî logo (SVG) (button) [durum: false]
- Kodu Kopyala (button)
- İndir (link) → `/brand/engelsizforum-logo.svg`
- İndir (link) → `/brand/btn-login-green.svg`
- İndir (link) → `/brand/btn-login-blue.svg`

**/developers — widget**

- Sağ alt (varsayılan) (button) [durum: true]
- Sol alt (button) [durum: false]
- Sağ üst (button) [durum: false]
- Sol üst (button) [durum: false]
- İndigo (button) [durum: false]
- Engelsiz Mavisi (button) [durum: true]
- Zümrüt Yeşili (button) [durum: false]
- Turuncu (button) [durum: false]
- Mor (button) [durum: false]
- Özel widget rengi (color)
- Türkçe (tr) (button) [durum: true]
- English (en) (button) [durum: false]
- Kurulum bağlantısıBu sürüm / önizlemeCanlı site (kararlı) (select)
- Widget'ı Aç (button)
- Disleksi fontu (button)
- Okuma cetveli (button)
- HTML / Web (button) [durum: true]
- React / Next.js (button) [durum: false]
- JS API (button) [durum: false]
- Wappalyzer JSON (button) [durum: false]
- Kopyala (button)
- Tarayıcımda İmzaları Denetle (button)
- Katkı şartlarını oku (link) → `[external]`

**/developers — rest**


**/developers — console**

- POSTBalthazard Hesapla (button)
- GETTartışmalar Beslemesi (button)
- GETOAuth UserInfo (button)
- GETOIDC Discovery (button)
- GETWebMCP JSON (button)
- Metot (select)
- Uç nokta (text)
- İsteği Gönder (button)
- Authorization Header (İsteğe Bağlı Bearer Token): (password)
- JSON Biçimlendir (button)
- JSON İstek Gövdesi (Body): (textarea)

**/developers — webmcp**

- Kopyala (button)

**/messages — conversation list**

- Yenile (button)
- Sohbetlerde arama yap (search)
- SASynthetic AliceSynthetic history A2 gün önce (button) [durum: false]
- SBSynthetic BobSynthetic history B2 gün önce (button) [durum: false]

**/messages — text conversation**

- Yenile (button)
- Sohbet listesine geri dön (button)
- Mesajları yenile (button)
- Profili Gör (link) → `/profile/00000000-0000-4000-8000-000000000022`

**/messages — voice-message conversation**

- Yenile (button)
- Sohbet listesine geri dön (button)
- Mesajları yenile (button)
- Profili Gör (link) → `/profile/00000000-0000-4000-8000-000000000023`
- Sesli mesajı oynat (button)
- Sesli mesaj ilerleme çubuğu (range)
- Oynatma hızı: 1 katı (button)

**/communities — directory**

- Forum (link) → `/`
- Topluluklarda ara (search)
- Topluluk kur (button) [durum: false]
- Fixture communityA synthetic public group. (link) → `/communities/fixture-community`
- Fixture categoryA synthetic public category. (link) → `/category/fixture-category`
- Fixture child categoryA synthetic public category. (link) → `/category/fixture-child`

**/communities — create form**

- Ad (text)
- Forum kategorisi (select)
- Açıklama (textarea)
- Topluluğu oluştur (button) (devre dışı)

**/webmcp — tab MCP konsolu**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: true]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Araç ara (search)
- Araç kategorisi (select)
- Engelsiz Harita Projesi: Erişilebilir Mekanlar, Rampa & Şarj İstasyonlarıengelsiz_harita_location_finder (button) [durum: false]
- Engelsiz Kariyer Projesi: Engelli İş İlanları & EKPSS Kontenjanlarıengelsiz_kariyer_job_search (button) [durum: false]
- Engelsiz Eğitim Projesi: Engelli Öğrenci Bursları & Sesli Kütüphaneengelsiz_egitim_burs_rehberi (button) [durum: false]
- Engelsiz Sanat Projesi: Sesli Betimlemeli Tiyatro & Kapsayıcı Sporengelsiz_sanat_etkinlik_rehberi (button) [durum: false]
- Engelsiz Teknoloji Projesi: Yardımcı Donanımlar & SGK SUT Desteğiengelsiz_teknoloji_hardware_finder (button) [durum: false]
- Resmi Gazete, Aile Bakanlığı & SGK Canlı Haber Ajanıengelsizforum_live_disability_news (button) [durum: true]
- Google Grounding Canlı Web Araması & Mevzuat Tarayıcıengelsizforum_web_search (button) [durum: false]
- EngelsizForum İçi Arama & Soru-Cevapengelsizforum_search (button) [durum: false]
- Balthazard Net Engel Oranı & Hak Hesaplayıcıengelsizforum_balthazard_calc (button) [durum: false]
- Yasal Engelli Hakları & Emeklilik Sorgulamaengelsizforum_disability_rights_guide (button) [durum: false]
- ÖTV 2026, Emeklilik & Evde Bakım Mevzuatıengelsizforum_legislation_lookup (button) [durum: false]
- RAM & Özel Eğitim Destek Rehberiengelsizforum_ram_special_education_info (button) [durum: false]
- Site İçi Erişilebilirlik Tercihleri Moduengelsizforum_accessibility_toggle (button) [durum: false]
- EngelsizForum Kategori Ağacı & Konularengelsizforum_get_categories (button) [durum: false]
- ÇÖZGER Çocuk Özel Gereksinim Derecesiengelsizforum_cozger_calculator (button) [durum: false]
- Web & Mobil Erişilebilirlik Audit Aracıengelsizforum_accessibility_checker (button) [durum: false]
- engelsizforum_assistive_tech_finderengelsizforum_assistive_tech_finder (button) [durum: false]
- Engellilik Gelir Vergisi İndirimi Hesabıengelsizforum_tax_discount_calc (button) [durum: false]
- SGK Medikal Cihaz & Protez Ödeneği Sorgulamaengelsizforum_sgk_prosthesis_coverage (button) [durum: false]
- Evde Bakım Maaşı Gelir Testi & Şartlarıengelsizforum_home_care_allowance_calc (button) [durum: false]
- TS 9111 Engelli Rampası & Mimari Standartlarengelsizforum_wheelchair_ramp_standards (button) [durum: false]
- 4857 İş Kanunu, Tüketici & Borçlar Hukukuengelsizforum_general_legislation_lookup (button) [durum: false]
- AI Belge, Rapor & Dilekçe Özetleyiciengelsizforum_text_summarizer_ai (button) [durum: false]
- Resmi Gazete & Haber Doğrulama Ajanı (Fact-Checker AI)engelsizforum_fact_checker_ai (button) [durum: false]
- Maaş, Net-Brüt & Kıdem Tazminatı Hesabıengelsizforum_general_tax_salary_calc (button) [durum: false]
- Ofis, Postür & Bilgisayar Ergonomisi Danışmanıengelsizforum_universal_ergonomics_checker (button) [durum: false]
- AFAD Engelli Afet & Acil Durum Rehberiengelsizforum_emergency_disaster_info (button) [durum: false]
- e-Devlet, MHRS & CİMER Kamu Rehberiengelsizforum_turkiye_gov_guide (button) [durum: false]
- Engelli Bireyler İçin Kariyer & CV Danışmanıengelsizforum_career_cv_advisor (button) [durum: false]
- WCAG 2.2 AAA & Clean Code Denetçisiengelsizforum_code_accessibility_inspector (button) [durum: false]
- Hukuki & Medikal Terim Sözlüğü Ajanıengelsizforum_universal_dictionary_slang (button) [durum: false]
- JSON düzenle (button) [durum: false]
- topic (zorunlu)Haber konusu veya arama terimi (ör. ÖTV 2026 kararları, Resmi Gazete engelli kararları, EKPSS 2026, SGK protez ödemeleri, Evde bakım zammı) (text)
- scopeArama kapsamı: turkiye \| global \| resmi_gazete \| teknoloji (text)
- İsteği önizle (button)

**/webmcp — tab Sunucu dizini**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: true]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Yenile (button)
- Sunucu ara (search)
- Kategori (select)
- İstemci (select)

**/webmcp — tab Başlangıç rehberi**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: true]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- Yapılandırmaları aç (button)

**/webmcp — tab Yapılandırmalar**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: true]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: false]
- İstemci seçin (select)
- Kopyala (button)
- JSON indir (button)

**/webmcp — tab WebMCP**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: true]
- Dizin durumu (button) [durum: false]
- Kontrol et (button)
- Erişilebilirlik ayarları (link) → `/accessibility-settings`

**/webmcp — tab Dizin durumu**

- Forum (link) → `/`
- Geliştiriciler (link) → `/developers`
- Geliştirici portalı (link) → `/developers`
- MCP konsolu (button) [durum: false]
- Sunucu dizini (button) [durum: false]
- Başlangıç rehberi (button) [durum: false]
- Yapılandırmalar (button) [durum: false]
- WebMCP (button) [durum: false]
- Dizin durumu (button) [durum: true]
- Dizini yenile (button)

**/profile — profile editor**

- Ana sayfa (link) → `/`
- Herkese açık profil (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Özel mesajlar (link) → `/messages`
- Kullanıcı adı (text)
- Ad soyad (text)
- Biyografi (textarea)
- Değişiklikleri geri al (button) (devre dışı)
- Değişiklikleri kaydet (button) (devre dışı)
- Fotoğraf yükle (button) (devre dışı)
- Tercihlere git (link) → `/tercihler`
- Mevcut şifre (password)
- Şifreyi göster (button) [durum: false]
- Yeni şifre (password)
- Yeni şifre (tekrar) (password)
- Şifreyi Değiştir (button) (devre dışı)
- Yeni konu başlat (link) → `/discussions/new`
- Balthazard hesaplayıcı (link) → `/hesaplama/balthazard`
- ÖTV muafiyeti (link) → `/hesaplama/otv`
- Engelli erken emeklilik (link) → `/hesaplama/erken-emeklilik`
- Tekrar dene (button)
- @fixture.member (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Yardım merkezi (link) → `/help`

**/tercihler — account/device preferences**

- Profil (link) → `/profile`
- Konuma yanıt yazıldığında (switch) (devre dışı) [durum: true]
- Konum beğenildiğinde (switch) (devre dışı) [durum: false]
- Beni biri takip ettiğinde (switch) (devre dışı) [durum: true]
- Yeni özel mesaj geldiğinde (switch) (devre dışı) [durum: false]
- HerkesGiriş yapmamış ziyaretçiler dahil herkes profilinizi görebilir. (button) (devre dışı) [durum: true]
- Yalnızca üyelerZiyaretçiler yalnızca kullanıcı adınızı görür; biyografi, istatistikler ve konularınız gizlenir. (button) (devre dışı) [durum: false]
- Okuduğum konularda adımı göster (switch) [durum: true]
- Gizlilik Politikası (link) → `/privacy`
- Zorunlu çerezler (switch) (devre dışı) [durum: true]
- Analitik çerezler (switch) [durum: false]
- Reklam çerezleri (switch) [durum: false]
- Tüm erişilebilirlik ayarları (link) → `/accessibility-settings`

**/discussions/new — composer preview**

- Ana Sayfa (link) → `/`
- Tartışmalar (link) → `/discussions`
- Forum Kategorisi * (select)
- [ÖTV 2026] (button) [durum: false]
- [Emsal Karar] (button) [durum: false]
- [Sağlık Raporu] (button) [durum: false]
- [EKPSS 2026] (button) [durum: false]
- [Evde Bakım] (button) [durum: false]
- [SGK İtiraz] (button) [durum: false]
- [Medikal & Cihaz] (button) [durum: false]
- Konu Başlığı * (text)
- Düzenle (button) [durum: true]
- Önizle (button) [durum: false]
- Resim ekle (button) (devre dışı)
- Mesaj İçeriği * (textarea)
- İptal (button)
- Konuyu Yayınla (button) (devre dışı)
- Yeni konu başlat (link) → `/discussions/new`
- Balthazard hesaplayıcı (link) → `/hesaplama/balthazard`
- ÖTV muafiyeti (link) → `/hesaplama/otv`
- Engelli erken emeklilik (link) → `/hesaplama/erken-emeklilik`
- Tekrar dene (button)
- @fixture.member (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Yardım merkezi (link) → `/help`

**/ — account menu**

- Forumda ara (link) → `/search`
- Switch to English (button)
- Detaylı Erişilebilirlik Menüsü (button) [durum: false]
- Profilim (button) [durum: true]
- Profilim (link) → `/profile/00000000-0000-4000-8000-000000000001`
- Profili düzenle (link) → `/profile`
- Özel Mesajlar (link) → `/messages`
- Tercihler (link) → `/tercihler`
- Geliştirici Portalı (link) → `/developers`
- Çıkış Yap (button)

**/ — accessibility dialog**

- Tüm erişilebilirlik ayarlarını varsayılana sıfırla (button)
- Erişilebilirlik menüsünü kapat (button)
- Standart - Yalın ve yüksek kontrastlı modern forum arayüzü. (button) [durum: true]
- Görme Desteği - Yüksek kontrast, büyük metin, belirgin imleç ve sesli etiket rehberi. (button) [durum: false]
- İşitme Desteği - Ses yerine yanıp sönmeyen görsel bildirim çerçevesi. (button) [durum: false]
- Disleksi & DEHB - OpenDyslexic fontu, satır takip cetveli ve dikkati dağıtmayan sade akış. (button) [durum: false]
- Motor Destek - Geniş tıklama hedefleri, animasyonsuzluk ve klavye kısayolları. (button) [durum: false]
- Yazı boyutunu küçült (button)
- Yazı boyutunu büyüt (button)
- Gece (button) [durum: true]
- Gündüz (button) [durum: false]
- Göz yormama (button) [durum: false]
- Sistem (button) [durum: false]
- Küçük (button) [durum: false]
- Normal (button) [durum: true]
- Büyük (button) [durum: false]
- Çok Büyük (button) [durum: false]
- Yüksek Kontrast (switch) [durum: false]
- Sesli rehber (switch) [durum: false]
- Büyük Belirgin İmleç (switch) [durum: false]
- Kapalı (button) [durum: true]
- Protanopi (Kırmızı) (button) [durum: false]
- Döteranopi (Yeşil) (button) [durum: false]
- Tritanopi (Mavi) (button) [durum: false]
- Tam Renk Körlüğü (button) [durum: false]
- Varsayılan (button) [durum: true]
- Lexend (button) [durum: false]
- OpenDyslexic (button) [durum: false]
- Geniş Harf ve Satır Aralığı (switch) [durum: false]
- Okuma Cetveli (Satır Kılavuzu) (switch) [durum: false]
- Biyonik Okuma (Bionic) (switch) [durum: false]
- Odak modu (switch) [durum: false]
- Görsel bildirimler (switch) [durum: false]
- Hareketi azalt (switch) [durum: false]
- Tüm erişilebilirlik ayarları (link) → `/accessibility-settings`

