# EngelsizForum — görünen sayfa ve kontrol envanteri (V25)

> Bu rapor 1 Ocak 2027 tarihinde V25 kaynak kodunun **sentetik, oturum açılmamış** yerel önizlemesinde oluşturuldu. Gerçek kullanıcı verileri kullanılmadı. Kontroller ve bağlantılar **özellik sayısı değildir**; oturumlu yönetim, profil, DM, geliştirici ve diğer durumlar ayrı sürüm ve test raporlarında yer alır.

## Doğrulanmış kapsam

- Kaynak kodu: **48 sayfa şablonu**, 44 sabit ve 4 dinamik.
- Türkçe ve İngilizce 44 sabit rota: **88 gözlenen durum**; her dilde 488 ayrı rota içi görünür kontrol; üç yönlendirme tekilleştirildiğinde 41 hedef ve 460 kontrol.
- Ortak başlık/altlık: Türkçede 53, İngilizcede 54 ayrı görünür kontrol. Dil sayıları toplanarak özellik sayısı elde edilmez.
- 88 durumun tamamı HTTP <400; 0 tespit edilen isimsiz görünür kontrol. Bu bir uçtan uca tüm özelliklerin çalıştığı veya WCAG sertifikası iddiası değildir.
- Dinamik şablonlar: `/category/[slug]`, `/communities/[id]`, `/discussions/[id]`, `/profile/[id]`. Bunlar ayrı sentetik içerikle test edilir. Gerçek içerik URL sayısı (300+ tahmini) açık sitemap/indeks erişimiyle henüz doğrulanamadı; sayı uydurulmadı.
- Yönlendirmeler: `/auth` ve `/auth/callback` → `/login`; `/developer` → `/developers`.

## Sayfa bazında özet

| Rota | Son hedef | TR kontroller | EN kontroller | TR/EN başlık |
|---|---|---:|---:|---|
| `/` | `/` | 30 | 30 | EngelsizForum / EngelsizForum |
| `/about` | `/about` | 8 | 8 | Bilgiye ve topluluğa eşit erişim / Equal access to information and community |
| `/accessibility` | `/accessibility` | 7 | 7 | Erişilebilirlik beyanımız / Our accessibility statement |
| `/accessibility-settings` | `/accessibility-settings` | 38 | 38 | Erişilebilirlik merkezi / Accessibility centre |
| `/admin` | `/admin` | 2 | 2 | Yönetim alanı / Staff workspace |
| `/admin/categories` | `/admin/categories` | 2 | 2 | Yönetim alanı / Staff workspace |
| `/admin/content` | `/admin/content` | 2 | 2 | Yönetim alanı / Staff workspace |
| `/admin/users` | `/admin/users` | 2 | 2 | Yönetim alanı / Staff workspace |
| `/auth` | `/login` | 9 | 9 | Üye Girişi / Member sign in |
| `/auth/callback` | `/login` | 9 | 9 | Üye Girişi / Member sign in |
| `/auth/forgot-password` | `/auth/forgot-password` | 4 | 4 | Şifremi Unuttum / Forgot password |
| `/auth/reset-password` | `/auth/reset-password` | 3 | 3 | Geçersiz Bağlantı / Invalid link |
| `/brand` | `/brand` | 11 | 11 | Engelsiz Forum görsel kimliği / Engelsiz Forum visual identity |
| `/communities` | `/communities` | 6 | 6 | Topluluklar ve ilgi alanları / Communities and interests |
| `/developer` | `/developers` | 10 | 10 | Uygulamalar ve entegrasyonlar / Applications and integrations |
| `/developers` | `/developers` | 10 | 10 | Uygulamalar ve entegrasyonlar / Applications and integrations |
| `/discussions` | `/discussions` | 15 | 15 | Topluluk Tartışmaları / Community Discussions |
| `/discussions/new` | `/discussions/new` | 1 | 1 | Giriş Yapılması Gerekiyor / Login Required |
| `/hakkimizda` | `/hakkimizda` | 8 | 8 | Bilgiye ve topluluğa eşit erişim / Equal access to information and community |
| `/help` | `/help` | 9 | 9 | Nasıl yardımcı olabiliriz? / How can we help? |
| `/hesaplama` | `/hesaplama` | 10 | 10 | Hesaplama merkezi / Calculator centre |
| `/hesaplama/balthazard` | `/hesaplama/balthazard` | 21 | 21 | Balthazard Oran Birleştirme Robotu / Balthazard Rate Combination Calculator |
| `/hesaplama/engelli-ayligi` | `/hesaplama/engelli-ayligi` | 20 | 20 | 2022 Engelli Aylığı Muhtaçlık Testi (2026) / Disability Pension (Law no. 2022) Needs Test (2026) |
| `/hesaplama/erken-emeklilik` | `/hesaplama/erken-emeklilik` | 19 | 19 | Engelli Erken Emeklilik Şartları Hesaplama / Early Retirement Requirements Calculator for Disabled People |
| `/hesaplama/evde-bakim` | `/hesaplama/evde-bakim` | 19 | 19 | Evde Bakım Maaşı Gelir Testi (2026) / Home Care Allowance Income Test (2026) |
| `/hesaplama/kidem-ihbar` | `/hesaplama/kidem-ihbar` | 22 | 22 | Kıdem ve İhbar Tazminatı Hesaplama (2026) / Severance and Notice Pay Calculator (2026) |
| `/hesaplama/otv` | `/hesaplama/otv` | 21 | 21 | Engelli ÖTV İndirimli Araç Hesaplama (2026) / Disabled ÖTV-Discounted Vehicle Calculator (2026) |
| `/hesaplama/vergi-indirimi` | `/hesaplama/vergi-indirimi` | 19 | 19 | Engelli Gelir Vergisi İndirimi Hesaplama (2026) / Disability Income Tax Discount Calculator (2026) |
| `/login` | `/login` | 9 | 9 | Üye Girişi / Member sign in |
| `/messages` | `/messages` | 1 | 1 | Özel Mesajlar (DM) / Private Messages (DM) |
| `/oauth/authorize` | `/oauth/authorize` | 1 | 1 | Eksik OAuth parametreleri / Missing OAuth parameters |
| `/privacy` | `/privacy` | 8 | 8 | Gizlilik politikası ve KVKK / Privacy policy and personal data |
| `/profile` | `/profile` | 1 | 1 | Profil ve tercihler / Profile and preferences |
| `/register` | `/register` | 10 | 10 | Topluluğa Katıl / Join the community |
| `/search` | `/search` | 12 | 12 | Forumda ara / Search the forum |
| `/security` | `/security` | 5 | 5 | Güvenli bir dayanışma ortamı / A safer space for mutual support |
| `/tercihler` | `/tercihler` | 6 | 6 | Tercihler / Preferences |
| `/terms` | `/terms` | 9 | 9 | Kullanım kuralları ve topluluk ilkeleri / Terms of use and community guidelines |
| `/tools` | `/tools` | 9 | 9 | Erişilebilirlik ve hesaplama araçları / Accessibility and calculation tools |
| `/visitor-stats` | `/visitor-stats` | 7 | 7 | Ziyaretçi istatistikleri / Visitor statistics |
| `/webmcp` | `/webmcp` | 46 | 46 | MCP & WebMCP / MCP & WebMCP |
| `/widgets` | `/widgets` | 11 | 11 | Erişilebilirlik ve WebMCP widget’ı / Accessibility & WebMCP widget |
| `/yardim` | `/yardim` | 9 | 9 | Nasıl yardımcı olabiliriz? / How can we help? |
| `/yardim/erisilebilirlik` | `/yardim/erisilebilirlik` | 7 | 7 | Erişilebilirlik beyanımız / Our accessibility statement |

## Sayfa bazında gerçek görünür kontroller

### `/`

**TR** — HTTP 200, hedef `/`, 30 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: EngelsizForum; Güncel tartışmalar; Forum kategorileri; Topluluk istatistikleri; İhtiyacına göre keşfet; Güvenli ve saygılı bir alan; Haklar ve hesaplamalar; Erişilebilirlik ayarları; Proje Destekçileri & Partnerler
 - Soru sor (link → /discussions/new)
 - Topluluğa katıl (link → /register)
 - Forumda bir konu veya soru ara (search)
 - Ara (button)
 - Tüm tartışmalar (link → /discussions)
 - Haklar ve hesaplamalar (link → /hesaplama)
 - Topluluklar (link → /communities)
 - Yardım ve rehber (link → /help)
 - Geliştirici merkezi (link → /developers)
 - Tümü (button; state=true)
 - Yanıt bekleyen (button; state=false)
 - Çözülen (button; state=false)
 - Sabitlenen (button; state=false)
 - Son yüklenen konularda ara (search)
 - Tümünü aç (button; disabled)
 - Tümünü kapat (button; disabled)
 - Haklar ve hesaplamalarBalthazard, ÖTV, aylıklar ve diğer araçlar. (link → /hesaplama)
 - TopluluklarDeneyim paylaşımı ve dayanışma. (link → /communities)
 - Yardım ve rehberForum kullanımı ve erişilebilirlik. (link → /help)
 - Geliştirici merkeziAPI, OAuth, WebMCP ve widget. (link → /developers)
 - Topluluk kuralları (link → /terms)
 - Gizlilik (link → /privacy)
 - Engel oranı hesapla (link → /hesaplama/balthazard)
 - ÖTV araç hesaplama (link → /hesaplama/otv)
 - Erişilebilirlik ayarları (link → /accessibility-settings)
 - Yardım merkezi (link → /help)
 - Geliştirici araçları (link → /developers)
 - İletişim & Destek (link → [external])
 - yeterly.ai (link → [external])
 - goldhost.com.tr (link → [external])

**EN** — HTTP 200, hedef `/`, 30 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: EngelsizForum; Recent discussions; Forum categories; Community statistics; Explore by need; A respectful, safer space; Rights and calculators; Accessibility settings; Project Supporters & Partners
 - Ask a question (link → /discussions/new)
 - Join the community (link → /register)
 - Search for a topic or question (search)
 - Search (button)
 - All discussions (link → /discussions)
 - Rights and calculators (link → /hesaplama)
 - Communities (link → /communities)
 - Help and guides (link → /help)
 - Developer centre (link → /developers)
 - All (button; state=true)
 - Unanswered (button; state=false)
 - Solved (button; state=false)
 - Pinned (button; state=false)
 - Filter recent discussions (search)
 - Expand all (button; disabled)
 - Collapse all (button; disabled)
 - Rights and calculatorsBalthazard, SCT, allowances and more. (link → /hesaplama)
 - CommunitiesShare experiences and find mutual support. (link → /communities)
 - Help and guidesUsing the forum and accessibility. (link → /help)
 - Developer centreAPI, OAuth, WebMCP and widgets. (link → /developers)
 - Community rules (link → /terms)
 - Privacy (link → /privacy)
 - Combine disability rates (link → /hesaplama/balthazard)
 - Vehicle SCT calculator (link → /hesaplama/otv)
 - Accessibility settings (link → /accessibility-settings)
 - Help centre (link → /help)
 - Developer tools (link → /developers)
 - Contact & Support (link → [external])
 - yeterly.ai (link → [external])
 - goldhost.com.tr (link → [external])

### `/about`

**TR** — HTTP 200, hedef `/about`, 8 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Bilgiye ve topluluğa eşit erişim; Neden varız?; Misyonumuz; Vizyonumuz; Platformun parçaları; Kişiselleştirilebilir erişilebilirlik; Topluluk ve deneyim paylaşımı; Bilgilendirici hesaplayıcılar; Geliştirici ekosistemi; Güvenlik ve gizlilik; Erişilebilirlik beyanı; Topluluğun bir parçası olun
 - Forum (link → /)
 - Kişiselleştirilebilir erişilebilirlikTema, boyut, kontrast, okuma desteği ve hareket tercihleri. (link → /accessibility-settings)
 - Topluluk ve deneyim paylaşımıSorular, yanıtlar ve dayanışma için forum. (link → /discussions)
 - Bilgilendirici hesaplayıcılarTürkiye’de haklar ve desteklerle ilgili ön değerlendirme araçları. (link → /hesaplama)
 - Geliştirici ekosistemiOAuth, REST API ve WebMCP entegrasyon rehberleri. (link → /developers)
 - Güvenlik ve gizlilikHesap ve platform güvenliği hakkında bilgi. (link → /security)
 - Erişilebilirlik beyanıErişilebilirlik hedefleri ve geri bildirim yolları. (link → /accessibility)
 - Yeni konu aç (link → /discussions/new)

**EN** — HTTP 200, hedef `/about`, 8 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Equal access to information and community; Why we exist; Our mission; Our vision; Explore the platform; Personalised accessibility; Community and shared experiences; Informational calculators; Developer ecosystem; Security and privacy; Accessibility statement; Be part of the community
 - Forum (link → /)
 - Personalised accessibilityThemes, text size, contrast, reading support and motion preferences. (link → /accessibility-settings)
 - Community and shared experiencesA forum for questions, answers and mutual support. (link → /discussions)
 - Informational calculatorsEstimation tools for rights and support in Türkiye. (link → /hesaplama)
 - Developer ecosystemOAuth, REST API and WebMCP integration guides. (link → /developers)
 - Security and privacyInformation on account and platform security. (link → /security)
 - Accessibility statementAccessibility goals and feedback channels. (link → /accessibility)
 - Start a topic (link → /discussions/new)

### `/accessibility`

**TR** — HTTP 200, hedef `/accessibility`, 7 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Erişilebilirlik beyanımız; Kullanabileceğiniz özellikler; Görme ve kontrast; Okuma ve metin; Klavye ve gezinme; Farklı cihazlardan erişim; Standartlar ve doğrulama; Geri bildirim
 - Forum (link → /)
 - Görme ve kontrastYüksek kontrast, tema, renk filtreleri ve büyük imleç tercihleri. (link → /accessibility-settings)
 - Okuma ve metinMetin boyutu, okuma yazı tipi, okuma cetveli ve biyonik okuma seçenekleri. (link → /accessibility-settings#text-size)
 - Klavye ve gezinmeKlavye ile gezinme, görünür odak, menü kısayolları. (link → /help)
 - Farklı cihazlardan erişimTelefon, tablet ve masaüstü ekranlarına uyumlu olmayı hedefleyen arayüz. (link → /accessibility-settings#preferences)
 - E-posta ile bildir (link → [external])
 - Tercihleri özelleştir (link → /accessibility-settings)

**EN** — HTTP 200, hedef `/accessibility`, 7 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Our accessibility statement; Features available to you; Vision and contrast; Reading and text; Keyboard and navigation; Access across devices; Standards and verification; Feedback
 - Forum (link → /)
 - Vision and contrastHigh contrast, themes, colour filters and larger cursor preferences. (link → /accessibility-settings)
 - Reading and textText size, reading fonts, reading ruler and bionic reading options. (link → /accessibility-settings#text-size)
 - Keyboard and navigationKeyboard navigation, visible focus and menu shortcuts. (link → /help)
 - Access across devicesAn interface designed to adapt to phones, tablets and desktop screens. (link → /accessibility-settings#preferences)
 - Email feedback (link → [external])
 - Open settings (link → /accessibility-settings)

### `/accessibility-settings`

**TR** — HTTP 200, hedef `/accessibility-settings`, 38 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Erişilebilirlik merkezi; Hızlı profiller; Görünüm ve görme desteği; Okuma ve dikkat desteği; İşitme ve hareket desteği; Canlı görünüm örneği; Okuma gizliliği; Erişilebilirlik yaklaşımımız
 - Forum (link → /)
 - Varsayılana dön (button)
 - Standart - Yalın ve yüksek kontrastlı modern forum arayüzü. (button; state=true)
 - Görme Desteği - Yüksek kontrast, büyük metin, belirgin imleç ve sesli etiket rehberi. (button; state=false)
 - İşitme Desteği - Ses yerine yanıp sönmeyen görsel bildirim çerçevesi. (button; state=false)
 - Disleksi & DEHB - OpenDyslexic fontu, satır takip cetveli ve dikkati dağıtmayan sade akış. (button; state=false)
 - Motor Destek - Geniş tıklama hedefleri, animasyonsuzluk ve klavye kısayolları. (button; state=false)
 - Yazı boyutunu küçült (button)
 - Yazı boyutunu büyüt (button)
 - Tüm erişilebilirlik ayarlarını varsayılana sıfırla (button)
 - GeceKoyu tema (button; state=true)
 - GündüzAçık tema (button; state=false)
 - Göz yormamaSıcak, düşük mavi ışıklı kâğıt tonu (button; state=false)
 - SistemCihazın açık/koyu ayarını izler (button; state=false)
 - Küçük (button; state=false)
 - Normal (button; state=true)
 - Büyük (button; state=false)
 - Çok Büyük (button; state=false)
 - Yüksek Kontrast (switch)
 - Sesli rehber (switch)
 - Büyük Belirgin İmleç (switch)
 - Kapalı (button; state=true)
 - Protanopi (Kırmızı) (button; state=false)
 - Döteranopi (Yeşil) (button; state=false)
 - Tritanopi (Mavi) (button; state=false)
 - Tam Renk Körlüğü (button; state=false)
 - VarsayılanAtkinson Hyperlegible: az gören okurlar için tasarlandı (button; state=true)
 - LexendOkuma akıcılığı için; disleksi ve DEHB (button; state=false)
 - OpenDyslexicAlt kısmı ağırlıklı harfler; harflerin dönmesini önler (button; state=false)
 - Geniş Harf ve Satır Aralığı (switch)
 - Okuma Cetveli (Satır Kılavuzu) (switch)
 - Biyonik Okuma (Bionic) (switch)
 - Odak modu (switch)
 - Görsel bildirimler (switch)
 - Hareketi azalt (switch)
 - Okuma durumumu göster (switch)
 - Tüm gizlilik tercihleri (link → /tercihler)
 - Erişilebilirlik beyanı (link → /accessibility)

**EN** — HTTP 200, hedef `/accessibility-settings`, 38 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Accessibility centre; Quick profiles; Appearance and vision support; Reading and attention support; Hearing and motor support; Live reading sample; Reading privacy; Our accessibility approach
 - Forum (link → /)
 - Reset defaults (button)
 - Standard - A clean, high-contrast modern forum interface. (button; state=true)
 - Vision Support - High contrast, large text, prominent cursor and a read-aloud label guide. (button; state=false)
 - Hearing Support - Non-flashing visual notifications that do not rely on sound. (button; state=false)
 - Dyslexia & ADHD - OpenDyslexic font, a line-tracking reading ruler and a calm, distraction-free layout. (button; state=false)
 - Motor Support - Large click targets, no animations and keyboard shortcuts. (button; state=false)
 - Decrease text size (button)
 - Increase text size (button)
 - Reset all accessibility settings to their defaults (button)
 - NightDark theme (button; state=true)
 - DayLight theme (button; state=false)
 - Eye comfortWarm, low blue-light paper tone (button; state=false)
 - SystemFollows your device's light/dark setting (button; state=false)
 - Small (button; state=false)
 - Normal (button; state=true)
 - Large (button; state=false)
 - Extra Large (button; state=false)
 - High Contrast (switch)
 - Read-aloud guide (switch)
 - Large, Prominent Cursor (switch)
 - Off (button; state=true)
 - Protanopia (Red) (button; state=false)
 - Deuteranopia (Green) (button; state=false)
 - Tritanopia (Blue) (button; state=false)
 - Achromatopsia (Total Colour Blindness) (button; state=false)
 - DefaultAtkinson Hyperlegible: designed for readers with low vision (button; state=true)
 - LexendFor reading fluency; dyslexia and ADHD (button; state=false)
 - OpenDyslexicLetters with weighted bottoms; helps prevent letters from appearing to rotate (button; state=false)
 - Wide Letter and Line Spacing (switch)
 - Reading Ruler (Line Guide) (switch)
 - Bionic Reading (switch)
 - Focus mode (switch)
 - Visual notifications (switch)
 - Reduce motion (switch)
 - Show my reading presence (switch)
 - All privacy preferences (link → /tercihler)
 - Accessibility statement (link → /accessibility)

### `/admin`

**TR** — HTTP 200, hedef `/admin`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Yönetim alanı
 - Giriş yap (link → /login)
 - Foruma dön (link → /)

**EN** — HTTP 200, hedef `/admin`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Staff workspace
 - Sign in (link → /login)
 - Return to forum (link → /)

### `/admin/categories`

**TR** — HTTP 200, hedef `/admin/categories`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Yönetim alanı
 - Giriş yap (link → /login)
 - Foruma dön (link → /)

**EN** — HTTP 200, hedef `/admin/categories`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Staff workspace
 - Sign in (link → /login)
 - Return to forum (link → /)

### `/admin/content`

**TR** — HTTP 200, hedef `/admin/content`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Yönetim alanı
 - Giriş yap (link → /login)
 - Foruma dön (link → /)

**EN** — HTTP 200, hedef `/admin/content`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Staff workspace
 - Sign in (link → /login)
 - Return to forum (link → /)

### `/admin/users`

**TR** — HTTP 200, hedef `/admin/users`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Yönetim alanı
 - Giriş yap (link → /login)
 - Foruma dön (link → /)

**EN** — HTTP 200, hedef `/admin/users`, 2 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Staff workspace
 - Sign in (link → /login)
 - Return to forum (link → /)

### `/auth`

**TR** — HTTP 200, hedef `/login`, 9 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Üye Girişi
 - Ana Sayfa (link → /)
 - E-posta Adresi * (email)
 - Şifremi Unuttum? (link → /auth/forgot-password)
 - Şifre * (password)
 - Şifreyi göster (button; state=false)
 - Oturumumu bu cihazda açık tut (checkbox)
 - Giriş Yap (button)
 - Google Hesabı ile Giriş Yap (button)
 - Hemen Kayıt Olun (link → /register)

**EN** — HTTP 200, hedef `/login`, 9 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Member sign in
 - Home (link → /)
 - Email address * (email)
 - Forgot password? (link → /auth/forgot-password)
 - Password * (password)
 - Show password (button; state=false)
 - Remember me on this device (checkbox)
 - Sign in (button)
 - Sign in with Google (button)
 - Sign up now (link → /register)

### `/auth/callback`

**TR** — HTTP 200, hedef `/login`, 9 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Üye Girişi
 - Ana Sayfa (link → /)
 - E-posta Adresi * (email)
 - Şifremi Unuttum? (link → /auth/forgot-password)
 - Şifre * (password)
 - Şifreyi göster (button; state=false)
 - Oturumumu bu cihazda açık tut (checkbox)
 - Giriş Yap (button)
 - Google Hesabı ile Giriş Yap (button)
 - Hemen Kayıt Olun (link → /register)

**EN** — HTTP 200, hedef `/login`, 9 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Member sign in
 - Home (link → /)
 - Email address * (email)
 - Forgot password? (link → /auth/forgot-password)
 - Password * (password)
 - Show password (button; state=false)
 - Remember me on this device (checkbox)
 - Sign in (button)
 - Sign in with Google (button)
 - Sign up now (link → /register)

### `/auth/forgot-password`

**TR** — HTTP 200, hedef `/auth/forgot-password`, 4 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Şifremi Unuttum
 - Ana Sayfa (link → /)
 - E-posta Adresi * (email)
 - Sıfırlama Bağlantısı Gönder (button; disabled)
 - Giriş sayfasına dön (link → /login)

**EN** — HTTP 200, hedef `/auth/forgot-password`, 4 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Forgot password
 - Home (link → /)
 - Email address * (email)
 - Send reset link (button; disabled)
 - Back to sign in (link → /login)

### `/auth/reset-password`

**TR** — HTTP 200, hedef `/auth/reset-password`, 3 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Geçersiz Bağlantı
 - Ana Sayfa (link → /)
 - Yeni Bağlantı İste (link → /auth/forgot-password)
 - Giriş sayfasına dön (link → /login)

**EN** — HTTP 200, hedef `/auth/reset-password`, 3 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Invalid link
 - Home (link → /)
 - Request a new link (link → /auth/forgot-password)
 - Back to sign in (link → /login)

### `/brand`

**TR** — HTTP 200, hedef `/brand`, 11 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Engelsiz Forum görsel kimliği; Marka varlıkları; Kurumsal logo; Sosyal medya kartı; Apple Touch Icon; PWA App Icon; Favicon
 - Forum (link → /)
 - İndir (link → /logo.png)
 - Yeni sekmede aç (link → /logo.png)
 - İndir (link → /og-image.png)
 - Yeni sekmede aç (link → /og-image.png)
 - İndir (link → /apple-icon.png)
 - Yeni sekmede aç (link → /apple-icon.png)
 - İndir (link → /icon.png)
 - Yeni sekmede aç (link → /icon.png)
 - İndir (link → /favicon.png)
 - Yeni sekmede aç (link → /favicon.png)

**EN** — HTTP 200, hedef `/brand`, 11 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Engelsiz Forum visual identity; Brand assets; Brand logo; Social media card; Apple Touch Icon; PWA App Icon; Favicon
 - Forum (link → /)
 - Download (link → /logo.png)
 - Open in new tab (link → /logo.png)
 - Download (link → /og-image.png)
 - Open in new tab (link → /og-image.png)
 - Download (link → /apple-icon.png)
 - Open in new tab (link → /apple-icon.png)
 - Download (link → /icon.png)
 - Open in new tab (link → /icon.png)
 - Download (link → /favicon.png)
 - Open in new tab (link → /favicon.png)

### `/communities`

**TR** — HTTP 200, hedef `/communities`, 6 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Topluluklar ve ilgi alanları; Üye toplulukları; Fixture community; Forum kategorileri; Fixture category; Fixture child category
 - Forum (link → /)
 - Topluluklarda ara (search)
 - Topluluk kur (button; state=false)
 - Fixture communityA synthetic public group. (link → /communities/fixture-community)
 - Fixture categoryA synthetic public category. (link → /category/fixture-category)
 - Fixture child categoryA synthetic public category. (link → /category/fixture-child)

**EN** — HTTP 200, hedef `/communities`, 6 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Communities and interests; Member communities; Fixture community; Forum categories; Fixture category; Fixture child category
 - Forum (link → /)
 - Search communities (search)
 - Create a community (button; state=false)
 - Fixture communityA synthetic public group. (link → /communities/fixture-community)
 - Fixture categoryA synthetic public category. (link → /category/fixture-category)
 - Fixture child categoryA synthetic public category. (link → /category/fixture-child)

### `/developer`

**TR** — HTTP 200, hedef `/developers`, 10 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Uygulamalar ve entegrasyonlar
 - Ana Sayfa (link → /)
 - Giriş Yaparak Başla (link → /login)
 - Uygulamalarım (tab; state=true)
 - OAuth 2.0 Rehberi (tab; state=false)
 - Giriş Butonu (tab; state=false)
 - Widget (tab; state=false)
 - REST API (tab; state=false)
 - API Konsolu (tab; state=false)
 - WebMCP (tab; state=false)
 - Giriş Yap / Üye Ol (link → /login)

**EN** — HTTP 200, hedef `/developers`, 10 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Applications and integrations
 - Home (link → /)
 - Sign in to get started (link → /login)
 - My applications (tab; state=true)
 - OAuth 2.0 guide (tab; state=false)
 - Sign-in button (tab; state=false)
 - Widget (tab; state=false)
 - REST API (tab; state=false)
 - API console (tab; state=false)
 - WebMCP (tab; state=false)
 - Sign in / Register (link → /login)

### `/developers`

**TR** — HTTP 200, hedef `/developers`, 10 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Uygulamalar ve entegrasyonlar
 - Ana Sayfa (link → /)
 - Giriş Yaparak Başla (link → /login)
 - Uygulamalarım (tab; state=true)
 - OAuth 2.0 Rehberi (tab; state=false)
 - Giriş Butonu (tab; state=false)
 - Widget (tab; state=false)
 - REST API (tab; state=false)
 - API Konsolu (tab; state=false)
 - WebMCP (tab; state=false)
 - Giriş Yap / Üye Ol (link → /login)

**EN** — HTTP 200, hedef `/developers`, 10 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Applications and integrations
 - Home (link → /)
 - Sign in to get started (link → /login)
 - My applications (tab; state=true)
 - OAuth 2.0 guide (tab; state=false)
 - Sign-in button (tab; state=false)
 - Widget (tab; state=false)
 - REST API (tab; state=false)
 - API console (tab; state=false)
 - WebMCP (tab; state=false)
 - Sign in / Register (link → /login)

### `/discussions`

**TR** — HTTP 200, hedef `/discussions`, 15 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Topluluk Tartışmaları; Konular; Popüler araçlar; Topluluk istatistikleri; Topluluk ekibi
 - Forum (link → /)
 - Yeni Konu (link → /discussions/new)
 - Tümü (button; state=true)
 - Yanıt bekleyen (button; state=false)
 - Çözülenler (button; state=false)
 - Sabitler (button; state=false)
 - Popüler (button; state=false)
 - Tüm tartışmalarda ara… (search)
 - Ara (button)
 - Kategori filtresi (select; options: Tüm Kategoriler)
 - Yeni konu başlat (link → /discussions/new)
 - Balthazard hesaplayıcı (link → /hesaplama/balthazard)
 - ÖTV muafiyeti (link → /hesaplama/otv)
 - Engelli erken emeklilik (link → /hesaplama/erken-emeklilik)
 - Yardım merkezi (link → /help)

**EN** — HTTP 200, hedef `/discussions`, 15 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Community Discussions; Topics; Popular tools; Community statistics; Community team
 - Forum (link → /)
 - New Topic (link → /discussions/new)
 - All (button; state=true)
 - Unanswered (button; state=false)
 - Solved (button; state=false)
 - Pinned (button; state=false)
 - Popular (button; state=false)
 - Search all discussions… (search)
 - Search (button)
 - Category filter (select; options: All Categories)
 - Start a discussion (link → /discussions/new)
 - Combined disability calculator (link → /hesaplama/balthazard)
 - Vehicle tax exemption (link → /hesaplama/otv)
 - Disability retirement (link → /hesaplama/erken-emeklilik)
 - Help centre (link → /help)

### `/discussions/new`

**TR** — HTTP 200, hedef `/discussions/new`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Giriş Yapılması Gerekiyor
 - Giriş Yap (link → /login)

**EN** — HTTP 200, hedef `/discussions/new`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Login Required
 - Log In (link → /login)

### `/hakkimizda`

**TR** — HTTP 200, hedef `/hakkimizda`, 8 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Bilgiye ve topluluğa eşit erişim; Neden varız?; Misyonumuz; Vizyonumuz; Platformun parçaları; Kişiselleştirilebilir erişilebilirlik; Topluluk ve deneyim paylaşımı; Bilgilendirici hesaplayıcılar; Geliştirici ekosistemi; Güvenlik ve gizlilik; Erişilebilirlik beyanı; Topluluğun bir parçası olun
 - Forum (link → /)
 - Kişiselleştirilebilir erişilebilirlikTema, boyut, kontrast, okuma desteği ve hareket tercihleri. (link → /accessibility-settings)
 - Topluluk ve deneyim paylaşımıSorular, yanıtlar ve dayanışma için forum. (link → /discussions)
 - Bilgilendirici hesaplayıcılarTürkiye’de haklar ve desteklerle ilgili ön değerlendirme araçları. (link → /hesaplama)
 - Geliştirici ekosistemiOAuth, REST API ve WebMCP entegrasyon rehberleri. (link → /developers)
 - Güvenlik ve gizlilikHesap ve platform güvenliği hakkında bilgi. (link → /security)
 - Erişilebilirlik beyanıErişilebilirlik hedefleri ve geri bildirim yolları. (link → /accessibility)
 - Yeni konu aç (link → /discussions/new)

**EN** — HTTP 200, hedef `/hakkimizda`, 8 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Equal access to information and community; Why we exist; Our mission; Our vision; Explore the platform; Personalised accessibility; Community and shared experiences; Informational calculators; Developer ecosystem; Security and privacy; Accessibility statement; Be part of the community
 - Forum (link → /)
 - Personalised accessibilityThemes, text size, contrast, reading support and motion preferences. (link → /accessibility-settings)
 - Community and shared experiencesA forum for questions, answers and mutual support. (link → /discussions)
 - Informational calculatorsEstimation tools for rights and support in Türkiye. (link → /hesaplama)
 - Developer ecosystemOAuth, REST API and WebMCP integration guides. (link → /developers)
 - Security and privacyInformation on account and platform security. (link → /security)
 - Accessibility statementAccessibility goals and feedback channels. (link → /accessibility)
 - Start a topic (link → /discussions/new)

### `/help`

**TR** — HTTP 200, hedef `/help`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Nasıl yardımcı olabiliriz?; İhtiyacınıza göre rehberler; Erişilebilirlik tercihleri; Hesaplayıcılar; Özel mesajlar; Topluluk ilkeleri; Hesabım; Geliştirici belgeleri; Sıkça sorulan sorular; Başka bir sorunuz mu var?
 - Forum (link → /)
 - Erişilebilirlik tercihleriMetin boyutunu, kontrastı, temayı ve okuma desteğini ayarlayın. (link → /accessibility-settings)
 - HesaplayıcılarTüm hesaplama araçlarına ulaşın. (link → /hesaplama)
 - Özel mesajlarÜyelerle bire bir iletişim kurun. (link → /messages)
 - Topluluk ilkeleriSaygılı ve güvenli bir topluluk için kullanım koşulları. (link → /terms)
 - HesabımProfil ve hesap ayarlarınızı yönetin. (link → /profile)
 - Geliştirici belgeleriEntegrasyonlar ve API kullanımı. (link → /developers)
 - Topluluğa sor (link → /discussions/new)
 - Erişilebilirlik beyanı (link → /accessibility)

**EN** — HTTP 200, hedef `/help`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: How can we help?; Find the right guide; Accessibility preferences; Calculators; Direct messages; Community guidelines; My account; Developer documentation; Frequently asked questions; Still need help?
 - Forum (link → /)
 - Accessibility preferencesAdjust text size, contrast, theme and reading support. (link → /accessibility-settings)
 - CalculatorsBrowse all calculation tools. (link → /hesaplama)
 - Direct messagesCommunicate with other members privately. (link → /messages)
 - Community guidelinesRead the terms for a respectful, safe community. (link → /terms)
 - My accountManage your profile and account settings. (link → /profile)
 - Developer documentationIntegrations and API usage. (link → /developers)
 - Ask the community (link → /discussions/new)
 - Accessibility statement (link → /accessibility)

### `/hesaplama`

**TR** — HTTP 200, hedef `/hesaplama`, 10 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Hesaplama merkezi; Tüm hesaplayıcılar; Balthazard oran hesaplama; ÖTV muafiyetli araç; Engelli erken emeklilik; Gelir vergisi indirimi; Engelli aylığı; Evde bakım yardımı; Kıdem ve ihbar tazminatı; Daha fazla bilgi; Kullanım rehberi; Topluluğa danışın
 - Forum (link → /)
 - Balthazard oran hesaplamaBirden fazla engellilik oranını birleştiren Balthazard hesaplayıcısı. (link → /hesaplama/balthazard)
 - ÖTV muafiyetli araçAraç fiyatı ve vergi senaryolarını karşılaştırın. (link → /hesaplama/otv)
 - Engelli erken emeklilikSigorta başlangıcı, prim ve engellilik bilgilerini kullanarak ön değerlendirme yapın. (link → /hesaplama/erken-emeklilik)
 - Gelir vergisi indirimiEngellilik derecesine göre olası vergi indirimi hesaplamaları. (link → /hesaplama/vergi-indirimi)
 - Engelli aylığıHane geliri ve diğer bilgilerinize göre kriterleri inceleyin. (link → /hesaplama/engelli-ayligi)
 - Evde bakım yardımıHane ve bakım bilgileriyle bir ön değerlendirme yapın. (link → /hesaplama/evde-bakim)
 - Kıdem ve ihbar tazminatıÇalışma süresi, ücret ve diğer girdilere göre tutarı tahmin edin. (link → /hesaplama/kidem-ihbar)
 - Kullanım rehberiAraçların ve forumun kullanımını öğrenin. (link → /help)
 - Topluluğa danışınDeneyimleri okuyun ve sorunuzu paylaşın. (link → /discussions)

**EN** — HTTP 200, hedef `/hesaplama`, 10 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Calculator centre; All calculators; Combined disability rating; Vehicle tax exemption; Disability retirement; Income tax relief; Disability allowance; Home care allowance; Severance and notice pay; More information; User guide; Ask the community
 - Forum (link → /)
 - Combined disability ratingCombine multiple disability ratings using the Balthazard calculator. (link → /hesaplama/balthazard)
 - Vehicle tax exemptionCompare vehicle price and tax scenarios in Türkiye. (link → /hesaplama/otv)
 - Disability retirementExplore retirement scenarios using insurance, contributions and disability information. (link → /hesaplama/erken-emeklilik)
 - Income tax reliefEstimate potential income tax relief by disability grade. (link → /hesaplama/vergi-indirimi)
 - Disability allowanceExplore eligibility criteria based on household income and other information. (link → /hesaplama/engelli-ayligi)
 - Home care allowanceExplore home care support scenarios using household and care information. (link → /hesaplama/evde-bakim)
 - Severance and notice payEstimate payment based on service duration, wages and other inputs. (link → /hesaplama/kidem-ihbar)
 - User guideLearn how to use the tools and community. (link → /help)
 - Ask the communityRead experiences and share your question. (link → /discussions)

### `/hesaplama/balthazard`

**TR** — HTTP 200, hedef `/hesaplama/balthazard`, 21 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Balthazard Oran Birleştirme Robotu; Hesaplama bilgileri; Hesaplama sonucu; Hesap ayrıntıları ve açıklamalar
 - Ana Sayfa (link → /)
 - Hesaplama merkezi (link → /hesaplama)
 - Tüm hesaplayıcılar (link → /hesaplama)
 - % Balthazard Formülü (link → /hesaplama/balthazard)
 - 2026 ÖTV Araç İndirimi (link → /hesaplama/otv)
 - Engelli Erken Emeklilik (link → /hesaplama/erken-emeklilik)
 - Gelir Vergisi İndirimi (link → /hesaplama/vergi-indirimi)
 - 2022 Engelli Aylığı (link → /hesaplama/engelli-ayligi)
 - Evde Bakım Maaşı (link → /hesaplama/evde-bakim)
 - Kıdem & İhbar Tazminatı (link → /hesaplama/kidem-ihbar)
 - Tüm hesaplayıcılara dön (link → /hesaplama)
 - Sıfırla (button)
 - Branş 1: (number)
 - Oranı sil Branş 1: (button)
 - Branş 2: (number)
 - Oranı sil Branş 2: (button)
 - Yeni Branş Oranı Ekle (button)
 - 65 Yaş ve Üzeri (+%10 Yaşlılık Payı Ekle) (checkbox)
 - Sonucu görüntüle (link → /hesaplama/balthazard#ef-calc-output)
 - Başka bir hesaplama aracı seçin (link → /hesaplama)
 - Kullanım rehberi (link → /help)

**EN** — HTTP 200, hedef `/hesaplama/balthazard`, 21 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Balthazard Rate Combination Calculator; Calculation inputs; Calculation result; Breakdown and guidance
 - Home (link → /)
 - Calculator centre (link → /hesaplama)
 - All calculators (link → /hesaplama)
 - % Balthazard Formula (link → /hesaplama/balthazard)
 - 2026 ÖTV Vehicle Discount (link → /hesaplama/otv)
 - Early Retirement for Disabled Workers (link → /hesaplama/erken-emeklilik)
 - Income Tax Reduction (link → /hesaplama/vergi-indirimi)
 - 2022 Disability Pension (link → /hesaplama/engelli-ayligi)
 - Home Care Allowance (link → /hesaplama/evde-bakim)
 - Severance & Notice Pay (link → /hesaplama/kidem-ihbar)
 - Back to all calculators (link → /hesaplama)
 - Reset (button)
 - Specialty 1: (number)
 - Delete rate Specialty 1: (button)
 - Specialty 2: (number)
 - Delete rate Specialty 2: (button)
 - Add New Specialty Rate (button)
 - Aged 65 or Over (Add +10% Age Supplement) (checkbox)
 - View result (link → /hesaplama/balthazard#ef-calc-output)
 - Choose another calculator (link → /hesaplama)
 - User guide (link → /help)

### `/hesaplama/engelli-ayligi`

**TR** — HTTP 200, hedef `/hesaplama/engelli-ayligi`, 20 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: 2022 Engelli Aylığı Muhtaçlık Testi (2026); Hesaplama bilgileri; Hesaplama sonucu; GELİR KRİTERİ UYGUN: Aylık Bağlanabilir; Hesap ayrıntıları ve açıklamalar
 - Ana Sayfa (link → /)
 - Hesaplama merkezi (link → /hesaplama)
 - Tüm hesaplayıcılar (link → /hesaplama)
 - % Balthazard Formülü (link → /hesaplama/balthazard)
 - 2026 ÖTV Araç İndirimi (link → /hesaplama/otv)
 - Engelli Erken Emeklilik (link → /hesaplama/erken-emeklilik)
 - Gelir Vergisi İndirimi (link → /hesaplama/vergi-indirimi)
 - 2022 Engelli Aylığı (link → /hesaplama/engelli-ayligi)
 - Evde Bakım Maaşı (link → /hesaplama/evde-bakim)
 - Kıdem & İhbar Tazminatı (link → /hesaplama/kidem-ihbar)
 - Tüm hesaplayıcılara dön (link → /hesaplama)
 - Sıfırla (button)
 - Hanedeki Birey Sayısı (number)
 - Hanenin Aylık Net Geliri (number)
 - Engelli Rapor Oranı (number)
 - Aktif SGK Kaydı veya Emekli Aylığı Var mı?2022 aylığı yalnızca SGK kapsamında aktif sigortalı olmayan ve sosyal güvences (checkbox)
 - Hanede Evde Bakım Maaşı Alan Var mı? (+11.400 TL Gelire Eklenir)SYDV muhtaçlık testinde, haneye giren evde bakım yardıml (checkbox)
 - Sonucu görüntüle (link → /hesaplama/engelli-ayligi#ef-calc-output)
 - Başka bir hesaplama aracı seçin (link → /hesaplama)
 - Kullanım rehberi (link → /help)

**EN** — HTTP 200, hedef `/hesaplama/engelli-ayligi`, 20 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Disability Pension (Law no. 2022) Needs Test (2026); Calculation inputs; Calculation result; INCOME CRITERION MET: Pension Can Be Granted; Breakdown and guidance
 - Home (link → /)
 - Calculator centre (link → /hesaplama)
 - All calculators (link → /hesaplama)
 - % Balthazard Formula (link → /hesaplama/balthazard)
 - 2026 ÖTV Vehicle Discount (link → /hesaplama/otv)
 - Early Retirement for Disabled Workers (link → /hesaplama/erken-emeklilik)
 - Income Tax Reduction (link → /hesaplama/vergi-indirimi)
 - 2022 Disability Pension (link → /hesaplama/engelli-ayligi)
 - Home Care Allowance (link → /hesaplama/evde-bakim)
 - Severance & Notice Pay (link → /hesaplama/kidem-ihbar)
 - Back to all calculators (link → /hesaplama)
 - Reset (button)
 - Number of People in the Household (number)
 - Monthly Net Household Income (number)
 - Disability Report Rate (number)
 - Do You Have Active SGK Insurance or a Retirement Pension?The Law no. 2022 pension is granted only to people in need who  (checkbox)
 - Does Anyone in the Household Receive a Home Care Allowance? (+11,400 TL Is Added to Income)In the SYDV needs test, home  (checkbox)
 - View result (link → /hesaplama/engelli-ayligi#ef-calc-output)
 - Choose another calculator (link → /hesaplama)
 - User guide (link → /help)

### `/hesaplama/erken-emeklilik`

**TR** — HTTP 200, hedef `/hesaplama/erken-emeklilik`, 19 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Engelli Erken Emeklilik Şartları Hesaplama; Erken Emeklilikte 01.10.2008 Tarihi Neden Önemlidir?; Hesaplama bilgileri; Hesaplama sonucu; TEBRİKLER: Emeklilik Şartlarını Eksiksiz Tamamladınız!; Hesap ayrıntıları ve açıklamalar; Malulen vs Erken Emeklilik; Başvuru Adımları
 - Ana Sayfa (link → /)
 - Hesaplama merkezi (link → /hesaplama)
 - Tüm hesaplayıcılar (link → /hesaplama)
 - % Balthazard Formülü (link → /hesaplama/balthazard)
 - 2026 ÖTV Araç İndirimi (link → /hesaplama/otv)
 - Engelli Erken Emeklilik (link → /hesaplama/erken-emeklilik)
 - Gelir Vergisi İndirimi (link → /hesaplama/vergi-indirimi)
 - 2022 Engelli Aylığı (link → /hesaplama/engelli-ayligi)
 - Evde Bakım Maaşı (link → /hesaplama/evde-bakim)
 - Kıdem & İhbar Tazminatı (link → /hesaplama/kidem-ihbar)
 - Tüm hesaplayıcılara dön (link → /hesaplama)
 - Sıfırla (button)
 - İşe Giriş Tarihi (date)
 - Sigorta Statüsü (select; options: 4A - SSK (Hizmet Akdi), 4B - Bağ-Kur (Esnaf), 4C - Emekli Sandığı (Memur))
 - Engel Derecesi (select; options: 1. Derece (%80+), 2. Derece (%60-79), 3. Derece (%40-59))
 - Ödenmiş Prim Günü (number)
 - Sonucu görüntüle (link → /hesaplama/erken-emeklilik#ef-calc-output)
 - Başka bir hesaplama aracı seçin (link → /hesaplama)
 - Kullanım rehberi (link → /help)

**EN** — HTTP 200, hedef `/hesaplama/erken-emeklilik`, 19 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Early Retirement Requirements Calculator for Disabled People; Why Does 1 October 2008 Matter for Early Retirement?; Calculation inputs; Calculation result; CONGRATULATIONS: You Have Met All Retirement Requirements!; Breakdown and guidance; Disability Pension (Malulen) vs Early Retirement; Application Steps
 - Home (link → /)
 - Calculator centre (link → /hesaplama)
 - All calculators (link → /hesaplama)
 - % Balthazard Formula (link → /hesaplama/balthazard)
 - 2026 ÖTV Vehicle Discount (link → /hesaplama/otv)
 - Early Retirement for Disabled Workers (link → /hesaplama/erken-emeklilik)
 - Income Tax Reduction (link → /hesaplama/vergi-indirimi)
 - 2022 Disability Pension (link → /hesaplama/engelli-ayligi)
 - Home Care Allowance (link → /hesaplama/evde-bakim)
 - Severance & Notice Pay (link → /hesaplama/kidem-ihbar)
 - Back to all calculators (link → /hesaplama)
 - Reset (button)
 - Insurance Start Date (date)
 - Insurance Status (select; options: 4A - SSK (Employee), 4B - Bağ-Kur (Self-employed), 4C - Pension Fund (Civil Servant))
 - Disability Degree (select; options: 1st Degree (80%+), 2nd Degree (60-79%), 3rd Degree (40-59%))
 - Premium Days Paid (number)
 - View result (link → /hesaplama/erken-emeklilik#ef-calc-output)
 - Choose another calculator (link → /hesaplama)
 - User guide (link → /help)

### `/hesaplama/evde-bakim`

**TR** — HTTP 200, hedef `/hesaplama/evde-bakim`, 19 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Evde Bakım Maaşı Gelir Testi (2026); Hesaplama bilgileri; Hesaplama sonucu; ŞARTLAR UYGUN: Bakım Maaşı Alabilirsiniz; Hesap ayrıntıları ve açıklamalar; Kimler Bakıcı Olabilir?; Başvuru Prosedürü
 - Ana Sayfa (link → /)
 - Hesaplama merkezi (link → /hesaplama)
 - Tüm hesaplayıcılar (link → /hesaplama)
 - % Balthazard Formülü (link → /hesaplama/balthazard)
 - 2026 ÖTV Araç İndirimi (link → /hesaplama/otv)
 - Engelli Erken Emeklilik (link → /hesaplama/erken-emeklilik)
 - Gelir Vergisi İndirimi (link → /hesaplama/vergi-indirimi)
 - 2022 Engelli Aylığı (link → /hesaplama/engelli-ayligi)
 - Evde Bakım Maaşı (link → /hesaplama/evde-bakim)
 - Kıdem & İhbar Tazminatı (link → /hesaplama/kidem-ihbar)
 - Tüm hesaplayıcılara dön (link → /hesaplama)
 - Sıfırla (button)
 - Hanedeki Kişi Sayısı (number)
 - Aylık Net Toplam Gelir (number)
 - Raporunuzda "Tam Bağımlı" İbaresi Var mı?2019 öncesi raporlarda "Ağır Engelli: EVET" ibaresi olması şarttır. (checkbox)
 - Rapor e-Rapor Sisteminde Kayıtlı mı?Sağlık Bakanlığı veri tabanında teyit edilebilir geçerli rapor durumu. (checkbox)
 - Sonucu görüntüle (link → /hesaplama/evde-bakim#ef-calc-output)
 - Başka bir hesaplama aracı seçin (link → /hesaplama)
 - Kullanım rehberi (link → /help)

**EN** — HTTP 200, hedef `/hesaplama/evde-bakim`, 19 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Home Care Allowance Income Test (2026); Calculation inputs; Calculation result; CONDITIONS MET: You Can Receive the Care Allowance; Breakdown and guidance; Who Can Be a Caregiver?; Application Procedure
 - Home (link → /)
 - Calculator centre (link → /hesaplama)
 - All calculators (link → /hesaplama)
 - % Balthazard Formula (link → /hesaplama/balthazard)
 - 2026 ÖTV Vehicle Discount (link → /hesaplama/otv)
 - Early Retirement for Disabled Workers (link → /hesaplama/erken-emeklilik)
 - Income Tax Reduction (link → /hesaplama/vergi-indirimi)
 - 2022 Disability Pension (link → /hesaplama/engelli-ayligi)
 - Home Care Allowance (link → /hesaplama/evde-bakim)
 - Severance & Notice Pay (link → /hesaplama/kidem-ihbar)
 - Back to all calculators (link → /hesaplama)
 - Reset (button)
 - Number of People in the Household (number)
 - Total Monthly Net Income (number)
 - Does Your Report State "Fully Dependent"?For reports issued before 2019, the statement "Severely Disabled: YES" is requi (checkbox)
 - Is the Report Registered in the e-Report System?A valid report status that can be verified in the Ministry of Health dat (checkbox)
 - View result (link → /hesaplama/evde-bakim#ef-calc-output)
 - Choose another calculator (link → /hesaplama)
 - User guide (link → /help)

### `/hesaplama/kidem-ihbar`

**TR** — HTTP 200, hedef `/hesaplama/kidem-ihbar`, 22 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Kıdem ve İhbar Tazminatı Hesaplama (2026); Haklı Fesih Hakkı (4857 İş Kanunu m.24/I-a); Hesaplama bilgileri; Hesaplama sonucu; Hesap ayrıntıları ve açıklamalar
 - Ana Sayfa (link → /)
 - Hesaplama merkezi (link → /hesaplama)
 - Tüm hesaplayıcılar (link → /hesaplama)
 - % Balthazard Formülü (link → /hesaplama/balthazard)
 - 2026 ÖTV Araç İndirimi (link → /hesaplama/otv)
 - Engelli Erken Emeklilik (link → /hesaplama/erken-emeklilik)
 - Gelir Vergisi İndirimi (link → /hesaplama/vergi-indirimi)
 - 2022 Engelli Aylığı (link → /hesaplama/engelli-ayligi)
 - Evde Bakım Maaşı (link → /hesaplama/evde-bakim)
 - Kıdem & İhbar Tazminatı (link → /hesaplama/kidem-ihbar)
 - Tüm hesaplayıcılara dön (link → /hesaplama)
 - Sıfırla (button)
 - YIL (number)
 - AY (number)
 - GÜN (number)
 - Aylık Çıplak Brüt Maaş (number)
 - Aylık Düzenli Yan Haklar (number)
 - Sağlık Sebebiyle Haklı Fesih / İstifa (m.24/I-a)İhbar ödenmez ancak kıdem tazminatının tamamı yasal olarak alınabilir. (checkbox)
 - Bildirimsiz İşten Çıkarılma (İhbar Dahil)İhbar süresi kullandırılmadan işten çıkarılma durumunda ödenen tazminat. (checkbox)
 - Sonucu görüntüle (link → /hesaplama/kidem-ihbar#ef-calc-output)
 - Başka bir hesaplama aracı seçin (link → /hesaplama)
 - Kullanım rehberi (link → /help)

**EN** — HTTP 200, hedef `/hesaplama/kidem-ihbar`, 22 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Severance and Notice Pay Calculator (2026); Right to Justified Termination (Labor Law No. 4857, Art. 24/I-a); Calculation inputs; Calculation result; Breakdown and guidance
 - Home (link → /)
 - Calculator centre (link → /hesaplama)
 - All calculators (link → /hesaplama)
 - % Balthazard Formula (link → /hesaplama/balthazard)
 - 2026 ÖTV Vehicle Discount (link → /hesaplama/otv)
 - Early Retirement for Disabled Workers (link → /hesaplama/erken-emeklilik)
 - Income Tax Reduction (link → /hesaplama/vergi-indirimi)
 - 2022 Disability Pension (link → /hesaplama/engelli-ayligi)
 - Home Care Allowance (link → /hesaplama/evde-bakim)
 - Severance & Notice Pay (link → /hesaplama/kidem-ihbar)
 - Back to all calculators (link → /hesaplama)
 - Reset (button)
 - YEARS (number)
 - MONTHS (number)
 - DAYS (number)
 - Monthly Base Gross Salary (number)
 - Regular Monthly Benefits (number)
 - Justified Termination / Resignation for Health Reasons (Art. 24/I-a)No notice pay is due, but the full severance pay can (checkbox)
 - Dismissal Without Notice (Including Notice Pay)Compensation paid when you are dismissed without being given the notice p (checkbox)
 - View result (link → /hesaplama/kidem-ihbar#ef-calc-output)
 - Choose another calculator (link → /hesaplama)
 - User guide (link → /help)

### `/hesaplama/otv`

**TR** — HTTP 200, hedef `/hesaplama/otv`, 21 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Engelli ÖTV İndirimli Araç Hesaplama (2026); Hesaplama bilgileri; Hesaplama sonucu; Hesap ayrıntıları ve açıklamalar
 - Ana Sayfa (link → /)
 - Hesaplama merkezi (link → /hesaplama)
 - Tüm hesaplayıcılar (link → /hesaplama)
 - % Balthazard Formülü (link → /hesaplama/balthazard)
 - 2026 ÖTV Araç İndirimi (link → /hesaplama/otv)
 - Engelli Erken Emeklilik (link → /hesaplama/erken-emeklilik)
 - Gelir Vergisi İndirimi (link → /hesaplama/vergi-indirimi)
 - 2022 Engelli Aylığı (link → /hesaplama/engelli-ayligi)
 - Evde Bakım Maaşı (link → /hesaplama/evde-bakim)
 - Kıdem & İhbar Tazminatı (link → /hesaplama/kidem-ihbar)
 - Tüm hesaplayıcılara dön (link → /hesaplama)
 - Sıfırla (button)
 - Araç Anahtar Teslim Liste Fiyatı (number)
 - 1.400.000 ₺ (button; state=false)
 - 1.850.000 ₺ (button; state=true)
 - 2.100.000 ₺ (button; state=false)
 - 2026 TAVAN (button; state=false)
 - Motor Tipi ve Vergi Dilimi (select; options: 1600 cm³'e Kadar Benzin / Dizel (%80 ÖTV), Hibrit (HEV - Standart Kendi Şarj Eden) (%80 ÖTV), Plug-in Hibrit (PHEV - Kablolu Şarj Edilebilir) (%30 ÖTV), Tam Elektrikli (EV) - %10 Dilimi (%10 ÖTV), Tam Elektrikli (EV) - %40 Dilimi (%40 ÖTV), Tam Elektrikli (EV) - %50 Dilimi (Güçlü Motor) (%50 ÖTV))
 - Sonucu görüntüle (link → /hesaplama/otv#ef-calc-output)
 - Başka bir hesaplama aracı seçin (link → /hesaplama)
 - Kullanım rehberi (link → /help)

**EN** — HTTP 200, hedef `/hesaplama/otv`, 21 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Disabled ÖTV-Discounted Vehicle Calculator (2026); Calculation inputs; Calculation result; Breakdown and guidance
 - Home (link → /)
 - Calculator centre (link → /hesaplama)
 - All calculators (link → /hesaplama)
 - % Balthazard Formula (link → /hesaplama/balthazard)
 - 2026 ÖTV Vehicle Discount (link → /hesaplama/otv)
 - Early Retirement for Disabled Workers (link → /hesaplama/erken-emeklilik)
 - Income Tax Reduction (link → /hesaplama/vergi-indirimi)
 - 2022 Disability Pension (link → /hesaplama/engelli-ayligi)
 - Home Care Allowance (link → /hesaplama/evde-bakim)
 - Severance & Notice Pay (link → /hesaplama/kidem-ihbar)
 - Back to all calculators (link → /hesaplama)
 - Reset (button)
 - Vehicle Turnkey List Price (number)
 - 1,400,000 ₺ (button; state=false)
 - 1,850,000 ₺ (button; state=true)
 - 2,100,000 ₺ (button; state=false)
 - 2026 CAP (button; state=false)
 - Engine Type and Tax Bracket (select; options: Petrol / Diesel up to 1600 cm³ (80% ÖTV), Hybrid (HEV - Standard Self-Charging) (80% ÖTV), Plug-in Hybrid (PHEV - Externally Chargeable) (30% ÖTV), Fully Electric (EV) - 10% Bracket (10% ÖTV), Fully Electric (EV) - 40% Bracket (40% ÖTV), Fully Electric (EV) - 50% Bracket (Powerful Motor) (50% ÖTV))
 - View result (link → /hesaplama/otv#ef-calc-output)
 - Choose another calculator (link → /hesaplama)
 - User guide (link → /help)

### `/hesaplama/vergi-indirimi`

**TR** — HTTP 200, hedef `/hesaplama/vergi-indirimi`, 19 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Engelli Gelir Vergisi İndirimi Hesaplama (2026); Hesaplama bilgileri; Hesaplama sonucu; Hesap ayrıntıları ve açıklamalar; Vergi İndirimi Başvuru Süreci
 - Ana Sayfa (link → /)
 - Hesaplama merkezi (link → /hesaplama)
 - Tüm hesaplayıcılar (link → /hesaplama)
 - % Balthazard Formülü (link → /hesaplama/balthazard)
 - 2026 ÖTV Araç İndirimi (link → /hesaplama/otv)
 - Engelli Erken Emeklilik (link → /hesaplama/erken-emeklilik)
 - Gelir Vergisi İndirimi (link → /hesaplama/vergi-indirimi)
 - 2022 Engelli Aylığı (link → /hesaplama/engelli-ayligi)
 - Evde Bakım Maaşı (link → /hesaplama/evde-bakim)
 - Kıdem & İhbar Tazminatı (link → /hesaplama/kidem-ihbar)
 - Tüm hesaplayıcılara dön (link → /hesaplama)
 - Sıfırla (button)
 - Aylık Brüt Maaş (number)
 - Engellilik Derecesi (select; options: 1. Derece Engelli (%80 ve Üzeri), 2. Derece Engelli (%60 - %79 Arası), 3. Derece Engelli (%40 - %59 Arası))
 - Vergi Dilimi (select; options: %15 (1. Dilim - Yıl Başı), %20 (2. Dilim), %27 (3. Dilim), %35 (4. Dilim), %40 (5. Dilim - Yüksek Gelir))
 - Özel Tutar: (number)
 - Sonucu görüntüle (link → /hesaplama/vergi-indirimi#ef-calc-output)
 - Başka bir hesaplama aracı seçin (link → /hesaplama)
 - Kullanım rehberi (link → /help)

**EN** — HTTP 200, hedef `/hesaplama/vergi-indirimi`, 19 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Disability Income Tax Discount Calculator (2026); Calculation inputs; Calculation result; Breakdown and guidance; Tax Discount Application Process
 - Home (link → /)
 - Calculator centre (link → /hesaplama)
 - All calculators (link → /hesaplama)
 - % Balthazard Formula (link → /hesaplama/balthazard)
 - 2026 ÖTV Vehicle Discount (link → /hesaplama/otv)
 - Early Retirement for Disabled Workers (link → /hesaplama/erken-emeklilik)
 - Income Tax Reduction (link → /hesaplama/vergi-indirimi)
 - 2022 Disability Pension (link → /hesaplama/engelli-ayligi)
 - Home Care Allowance (link → /hesaplama/evde-bakim)
 - Severance & Notice Pay (link → /hesaplama/kidem-ihbar)
 - Back to all calculators (link → /hesaplama)
 - Reset (button)
 - Monthly Gross Salary (number)
 - Disability Degree (select; options: Degree 1 Disability (80% and Above), Degree 2 Disability (60% - 79%), Degree 3 Disability (40% - 59%))
 - Tax Bracket (select; options: 15% (Bracket 1 - Start of Year), 20% (Bracket 2), 27% (Bracket 3), 35% (Bracket 4), 40% (Bracket 5 - High Income))
 - Custom Amount: (number)
 - View result (link → /hesaplama/vergi-indirimi#ef-calc-output)
 - Choose another calculator (link → /hesaplama)
 - User guide (link → /help)

### `/login`

**TR** — HTTP 200, hedef `/login`, 9 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Üye Girişi
 - Ana Sayfa (link → /)
 - E-posta Adresi * (email)
 - Şifremi Unuttum? (link → /auth/forgot-password)
 - Şifre * (password)
 - Şifreyi göster (button; state=false)
 - Oturumumu bu cihazda açık tut (checkbox)
 - Giriş Yap (button)
 - Google Hesabı ile Giriş Yap (button)
 - Hemen Kayıt Olun (link → /register)

**EN** — HTTP 200, hedef `/login`, 9 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Member sign in
 - Home (link → /)
 - Email address * (email)
 - Forgot password? (link → /auth/forgot-password)
 - Password * (password)
 - Show password (button; state=false)
 - Remember me on this device (checkbox)
 - Sign in (button)
 - Sign in with Google (button)
 - Sign up now (link → /register)

### `/messages`

**TR** — HTTP 200, hedef `/messages`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Özel Mesajlar (DM)
 - Giriş Yap (link → /login)

**EN** — HTTP 200, hedef `/messages`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Private Messages (DM)
 - Log in (link → /login)

### `/oauth/authorize`

**TR** — HTTP 200, hedef `/oauth/authorize`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Eksik OAuth parametreleri
 - Geliştirici portalına dön (link → /developers)

**EN** — HTTP 200, hedef `/oauth/authorize`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Missing OAuth parameters
 - Back to developer portal (link → /developers)

### `/privacy`

**TR** — HTTP 200, hedef `/privacy`, 8 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Gizlilik politikası ve KVKK; Bu sayfada; Veri kullanım ilkeleri; Hesap ve kişisel veri talepleri; Toplanan kişisel veriler; Verilerin işlenme amacı; Çerez ve yerel depolama; İletişim
 - Forum (link → /)
 - Veri kullanım ilkeleri (link → /privacy#section-1)
 - Hesap ve kişisel veri talepleri (link → /privacy#section-2)
 - Toplanan kişisel veriler (link → /privacy#section-3)
 - Verilerin işlenme amacı (link → /privacy#section-4)
 - Çerez ve yerel depolama (link → /privacy#section-5)
 - İletişim (link → /privacy#contact)
 - miracbirben@gmail.com (link → [external])

**EN** — HTTP 200, hedef `/privacy`, 8 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Privacy policy and personal data; On this page; Principles of data use; Account and personal data requests; Personal data collected; Purpose of processing; Cookies and local storage; Contact
 - Forum (link → /)
 - Principles of data use (link → /privacy#section-1)
 - Account and personal data requests (link → /privacy#section-2)
 - Personal data collected (link → /privacy#section-3)
 - Purpose of processing (link → /privacy#section-4)
 - Cookies and local storage (link → /privacy#section-5)
 - Contact (link → /privacy#contact)
 - miracbirben@gmail.com (link → [external])

### `/profile`

**TR** — HTTP 200, hedef `/profile`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Profil ve tercihler
 - Giriş yap (link → /login)

**EN** — HTTP 200, hedef `/profile`, 1 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Profile and preferences
 - Sign in (link → /login)

### `/register`

**TR** — HTTP 200, hedef `/register`, 10 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Topluluğa Katıl
 - Ana Sayfa (link → /)
 - Kullanıcı Adı * (text)
 - E-posta Adresi * (email)
 - Şifre * (password)
 - Şifreyi göster (button; state=false)
 - Kullanım şartlarını ve gizlilik politikasını okudum, kabul ediyorum. (checkbox)
 - Kullanım şartlarını (link → /terms)
 - gizlilik politikasını (link → /privacy)
 - Kaydı Tamamla (button; disabled)
 - Giriş Yapın (link → /login)

**EN** — HTTP 200, hedef `/register`, 10 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Join the community
 - Home (link → /)
 - Username * (text)
 - Email address * (email)
 - Password * (password)
 - Show password (button; state=false)
 - I have read and accept the terms of use and the privacy policy. (checkbox)
 - terms of use (link → /terms)
 - privacy policy (link → /privacy)
 - Complete sign up (button; disabled)
 - Sign in (link → /login)

### `/search`

**TR** — HTTP 200, hedef `/search`, 12 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Forumda ara; Arama sonuçları; Popüler araçlar; Topluluk istatistikleri; Topluluk ekibi
 - Ana Sayfa (link → /)
 - Forumlar (link → /discussions)
 - Arama terimi (search)
 - Ara (button)
 - Kategoriye göre filtrele (select; options: Tüm Forumlar)
 - Sesli Ara (button; state=false)
 - Tartışmalara göz at (link → /discussions)
 - Yeni konu başlat (link → /discussions/new)
 - Balthazard hesaplayıcı (link → /hesaplama/balthazard)
 - ÖTV muafiyeti (link → /hesaplama/otv)
 - Engelli erken emeklilik (link → /hesaplama/erken-emeklilik)
 - Yardım merkezi (link → /help)

**EN** — HTTP 200, hedef `/search`, 12 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: Search the forum; Search results; Popular tools; Community statistics; Community team
 - Home (link → /)
 - Forums (link → /discussions)
 - Search term (search)
 - Search (button)
 - Filter by category (select; options: All Forums)
 - Voice Search (button; state=false)
 - Browse discussions (link → /discussions)
 - Start a discussion (link → /discussions/new)
 - Combined disability calculator (link → /hesaplama/balthazard)
 - Vehicle tax exemption (link → /hesaplama/otv)
 - Disability retirement (link → /hesaplama/erken-emeklilik)
 - Help centre (link → /help)

### `/security`

**TR** — HTTP 200, hedef `/security`, 5 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Güvenli bir dayanışma ortamı; Güvenlik yaklaşımımız; Hesap doğrulaması; Yetkilendirme; Özel veriler; Uygulama bağlantıları; İlgili sayfalar; Gizlilik politikası; Kullanım şartları; Geliştirici portalı; Güvenlik bildirimi
 - Forum (link → /)
 - Gizlilik politikasıVeri işleme ve gizlilik bilgileri. (link → /privacy)
 - Kullanım şartlarıTopluluk ve kullanım kuralları. (link → /terms)
 - Geliştirici portalıYetkilendirme ve API belgeleri. (link → /developers)
 - Güvenlik ekibine yaz (link → [external])

**EN** — HTTP 200, hedef `/security`, 5 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: A safer space for mutual support; Our security approach; Account authentication; Access control; Personal information; Application connections; Related pages; Privacy policy; Terms of use; Developer portal; Report a security issue
 - Forum (link → /)
 - Privacy policyInformation about privacy and data processing. (link → /privacy)
 - Terms of useCommunity and usage rules. (link → /terms)
 - Developer portalAuthorization and API documentation. (link → /developers)
 - Email security contact (link → [external])

### `/tercihler`

**TR** — HTTP 200, hedef `/tercihler`, 6 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Tercihler; Çerezler; Erişilebilirlik ve görünüm
 - Giriş yap (link → /login)
 - Gizlilik Politikası (link → /privacy)
 - Zorunlu çerezler (switch; disabled)
 - Analitik çerezler (switch)
 - Reklam çerezleri (switch)
 - Tüm erişilebilirlik ayarları (link → /accessibility-settings)

**EN** — HTTP 200, hedef `/tercihler`, 6 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Preferences; Cookies; Accessibility and appearance
 - Sign in (link → /login)
 - Privacy policy (link → /privacy)
 - Essential cookies (switch; disabled)
 - Analytics cookies (switch)
 - Advertising cookies (switch)
 - All accessibility settings (link → /accessibility-settings)

### `/terms`

**TR** — HTTP 200, hedef `/terms`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Kullanım kuralları ve topluluk ilkeleri; Bu sayfada; Saygı ve kapsayıcılık; Doğru ve teyitli bilgi; Erişilebilir içerik; Hizmet şartlarının kabulü; Üyelik ve hesap güvenliği; İçerik sorumluluğu ve tıbbi/hukuki sorumluluk reddi; İletişim
 - Forum (link → /)
 - Saygı ve kapsayıcılık (link → /terms#section-1)
 - Doğru ve teyitli bilgi (link → /terms#section-2)
 - Erişilebilir içerik (link → /terms#section-3)
 - Hizmet şartlarının kabulü (link → /terms#section-4)
 - Üyelik ve hesap güvenliği (link → /terms#section-5)
 - İçerik sorumluluğu ve tıbbi/hukuki sorumluluk reddi (link → /terms#section-6)
 - İletişim (link → /terms#contact)
 - miracbirben@gmail.com (link → [external])

**EN** — HTTP 200, hedef `/terms`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Terms of use and community guidelines; On this page; Respect and inclusion; Accurate and verified information; Accessible content; Acceptance of terms; Membership and account security; Content responsibility and medical/legal disclaimer; Contact
 - Forum (link → /)
 - Respect and inclusion (link → /terms#section-1)
 - Accurate and verified information (link → /terms#section-2)
 - Accessible content (link → /terms#section-3)
 - Acceptance of terms (link → /terms#section-4)
 - Membership and account security (link → /terms#section-5)
 - Content responsibility and medical/legal disclaimer (link → /terms#section-6)
 - Contact (link → /terms#contact)
 - miracbirben@gmail.com (link → [external])

### `/tools`

**TR** — HTTP 200, hedef `/tools`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Erişilebilirlik ve hesaplama araçları; Günlük kullanım; Hesaplama merkezi; Araç vergisi hesaplama; Engelli emeklilik; Erişilebilirlik ayarları; Geliştirici ve platform araçları; WebMCP; Geliştirici portalı; Ziyaretçi istatistikleri; Erişilebilirlik beyanı
 - Forum (link → /)
 - Hesaplama merkeziTüm hesaplayıcıları keşfedin. (link → /hesaplama)
 - Araç vergisi hesaplamaAraç fiyatı ve vergi tahminleri. (link → /hesaplama/otv)
 - Engelli emeklilikEmeklilik ve prim senaryoları. (link → /hesaplama/erken-emeklilik)
 - Erişilebilirlik ayarlarıTarayıcınızda okuma ve görünüm tercihlerini ayarlayın. (link → /accessibility-settings)
 - WebMCPYapay zekâ ve tarayıcı araçları hakkında bilgi. (link → /webmcp)
 - Geliştirici portalıAPI ve OAuth entegrasyon dokümantasyonu. (link → /developers)
 - Ziyaretçi istatistikleriPlatformun ziyaretçi göstergeleri. (link → /visitor-stats)
 - Erişilebilirlik beyanıErişilebilirlik hedefleri ve geri bildirim. (link → /accessibility)

**EN** — HTTP 200, hedef `/tools`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Accessibility and calculation tools; Everyday tools; Calculator centre; Vehicle tax calculator; Disability retirement; Accessibility settings; Developer and platform tools; WebMCP; Developer portal; Visitor statistics; Accessibility statement
 - Forum (link → /)
 - Calculator centreExplore all calculators. (link → /hesaplama)
 - Vehicle tax calculatorVehicle price and tax estimates. (link → /hesaplama/otv)
 - Disability retirementRetirement and contribution scenarios. (link → /hesaplama/erken-emeklilik)
 - Accessibility settingsPersonalise reading and appearance in your browser. (link → /accessibility-settings)
 - WebMCPLearn about browser and AI tools. (link → /webmcp)
 - Developer portalAPI and OAuth integration documentation. (link → /developers)
 - Visitor statisticsView platform visitor indicators. (link → /visitor-stats)
 - Accessibility statementAccessibility goals and feedback. (link → /accessibility)

### `/visitor-stats`

**TR** — HTTP 200, hedef `/visitor-stats`, 7 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Ziyaretçi istatistikleri; Toplam cihaz; Son 5 dakikada aktif; Kiosk ayarları; Python ile veri okuma
 - Forum (link → /)
 - Yenile (button)
 - Sesli anons (button; state=false)
 - Tam ekran (button; state=false)
 - Cihaz etiketi (input)
 - Cihaz sinyali kapalı (switch; disabled)
 - Kopyala (button)

**EN** — HTTP 200, hedef `/visitor-stats`, 7 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Visitor statistics; Total devices; Active in the last 5 minutes; Kiosk settings; Read data with Python
 - Forum (link → /)
 - Refresh (button)
 - Voice announcements (button; state=false)
 - Fullscreen (button; state=false)
 - Device label (input)
 - Device heartbeat off (switch; disabled)
 - Copy (button)

### `/webmcp`

**TR** — HTTP 200, hedef `/webmcp`, 46 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: MCP & WebMCP; Araç kataloğu; İstek oluşturucu; Araç çıktısı
 - Forum (link → /)
 - Geliştiriciler (link → /developers)
 - Geliştirici portalı (link → /developers)
 - MCP konsolu (button; state=true)
 - Sunucu dizini (button; state=false)
 - Başlangıç rehberi (button; state=false)
 - Yapılandırmalar (button; state=false)
 - WebMCP (button; state=false)
 - Dizin durumu (button; state=false)
 - Araç ara (search)
 - Araç kategorisi (select; options: Tümü, Projeler, Haber ve arama, Haklar ve mevzuat, Erişilebilirlik ve sağlık, Forum araçları)
 - Engelsiz Harita Projesi: Erişilebilir Mekanlar, Rampa & Şarj İstasyonlarıengelsiz_harita_location_finder (button; state=false)
 - Engelsiz Kariyer Projesi: Engelli İş İlanları & EKPSS Kontenjanlarıengelsiz_kariyer_job_search (button; state=false)
 - Engelsiz Eğitim Projesi: Engelli Öğrenci Bursları & Sesli Kütüphaneengelsiz_egitim_burs_rehberi (button; state=false)
 - Engelsiz Sanat Projesi: Sesli Betimlemeli Tiyatro & Kapsayıcı Sporengelsiz_sanat_etkinlik_rehberi (button; state=false)
 - Engelsiz Teknoloji Projesi: Yardımcı Donanımlar & SGK SUT Desteğiengelsiz_teknoloji_hardware_finder (button; state=false)
 - Resmi Gazete, Aile Bakanlığı & SGK Canlı Haber Ajanıengelsizforum_live_disability_news (button; state=true)
 - Google Grounding Canlı Web Araması & Mevzuat Tarayıcıengelsizforum_web_search (button; state=false)
 - EngelsizForum İçi Arama & Soru-Cevapengelsizforum_search (button; state=false)
 - Balthazard Net Engel Oranı & Hak Hesaplayıcıengelsizforum_balthazard_calc (button; state=false)
 - Yasal Engelli Hakları & Emeklilik Sorgulamaengelsizforum_disability_rights_guide (button; state=false)
 - ÖTV 2026, Emeklilik & Evde Bakım Mevzuatıengelsizforum_legislation_lookup (button; state=false)
 - RAM & Özel Eğitim Destek Rehberiengelsizforum_ram_special_education_info (button; state=false)
 - Site İçi Erişilebilirlik Tercihleri Moduengelsizforum_accessibility_toggle (button; state=false)
 - EngelsizForum Kategori Ağacı & Konularengelsizforum_get_categories (button; state=false)
 - ÇÖZGER Çocuk Özel Gereksinim Derecesiengelsizforum_cozger_calculator (button; state=false)
 - Web & Mobil Erişilebilirlik Audit Aracıengelsizforum_accessibility_checker (button; state=false)
 - engelsizforum_assistive_tech_finderengelsizforum_assistive_tech_finder (button; state=false)
 - Engellilik Gelir Vergisi İndirimi Hesabıengelsizforum_tax_discount_calc (button; state=false)
 - SGK Medikal Cihaz & Protez Ödeneği Sorgulamaengelsizforum_sgk_prosthesis_coverage (button; state=false)
 - Evde Bakım Maaşı Gelir Testi & Şartlarıengelsizforum_home_care_allowance_calc (button; state=false)
 - TS 9111 Engelli Rampası & Mimari Standartlarengelsizforum_wheelchair_ramp_standards (button; state=false)
 - 4857 İş Kanunu, Tüketici & Borçlar Hukukuengelsizforum_general_legislation_lookup (button; state=false)
 - AI Belge, Rapor & Dilekçe Özetleyiciengelsizforum_text_summarizer_ai (button; state=false)
 - Resmi Gazete & Haber Doğrulama Ajanı (Fact-Checker AI)engelsizforum_fact_checker_ai (button; state=false)
 - Maaş, Net-Brüt & Kıdem Tazminatı Hesabıengelsizforum_general_tax_salary_calc (button; state=false)
 - Ofis, Postür & Bilgisayar Ergonomisi Danışmanıengelsizforum_universal_ergonomics_checker (button; state=false)
 - AFAD Engelli Afet & Acil Durum Rehberiengelsizforum_emergency_disaster_info (button; state=false)
 - e-Devlet, MHRS & CİMER Kamu Rehberiengelsizforum_turkiye_gov_guide (button; state=false)
 - Engelli Bireyler İçin Kariyer & CV Danışmanıengelsizforum_career_cv_advisor (button; state=false)
 - WCAG 2.2 AAA & Clean Code Denetçisiengelsizforum_code_accessibility_inspector (button; state=false)
 - Hukuki & Medikal Terim Sözlüğü Ajanıengelsizforum_universal_dictionary_slang (button; state=false)
 - JSON düzenle (button; state=false)
 - topic (zorunlu)Haber konusu veya arama terimi (ör. ÖTV 2026 kararları, Resmi Gazete engelli kararları, EKPSS 2026, SGK p (text)
 - scopeArama kapsamı: turkiye \| global \| resmi_gazete \| teknoloji (text)
 - İsteği önizle (button)

**EN** — HTTP 200, hedef `/webmcp`, 46 kontrol, 1 form, 0 açık iletişim kutusu.

Başlıklar: MCP & WebMCP; Tool catalogue; Request builder; Tool output
 - Forum (link → /)
 - Developers (link → /developers)
 - Developer portal (link → /developers)
 - MCP console (button; state=true)
 - Server directory (button; state=false)
 - Getting started (button; state=false)
 - Configurations (button; state=false)
 - WebMCP (button; state=false)
 - Directory status (button; state=false)
 - Search tools (search)
 - Tool category (select; options: All, Projects, News and search, Rights and legislation, Accessibility and health, Forum tools)
 - Accessible placesengelsiz_harita_location_finder (button; state=false)
 - Accessible careersengelsiz_kariyer_job_search (button; state=false)
 - Education and scholarshipsengelsiz_egitim_burs_rehberi (button; state=false)
 - Accessible cultural eventsengelsiz_sanat_etkinlik_rehberi (button; state=false)
 - Assistive devicesengelsiz_teknoloji_hardware_finder (button; state=false)
 - Disability newsengelsizforum_live_disability_news (button; state=true)
 - Web searchengelsizforum_web_search (button; state=false)
 - Forum searchengelsizforum_search (button; state=false)
 - Combined disability rateengelsizforum_balthazard_calc (button; state=false)
 - Disability rights guideengelsizforum_disability_rights_guide (button; state=false)
 - Legislation lookupengelsizforum_legislation_lookup (button; state=false)
 - Special education resourcesengelsizforum_ram_special_education_info (button; state=false)
 - Accessibility preferenceengelsizforum_accessibility_toggle (button; state=false)
 - Forum categoriesengelsizforum_get_categories (button; state=false)
 - Child special-needs classificationengelsizforum_cozger_calculator (button; state=false)
 - Accessibility checkengelsizforum_accessibility_checker (button; state=false)
 - Assistive technologyengelsizforum_assistive_tech_finder (button; state=false)
 - Income tax reductionengelsizforum_tax_discount_calc (button; state=false)
 - Prosthesis coverageengelsizforum_sgk_prosthesis_coverage (button; state=false)
 - Home care allowanceengelsizforum_home_care_allowance_calc (button; state=false)
 - Wheelchair ramp standardsengelsizforum_wheelchair_ramp_standards (button; state=false)
 - General legislationengelsizforum_general_legislation_lookup (button; state=false)
 - Text summaryengelsizforum_text_summarizer_ai (button; state=false)
 - Fact checkingengelsizforum_fact_checker_ai (button; state=false)
 - Salary estimateengelsizforum_general_tax_salary_calc (button; state=false)
 - Ergonomics guidanceengelsizforum_universal_ergonomics_checker (button; state=false)
 - Emergency informationengelsizforum_emergency_disaster_info (button; state=false)
 - Government servicesengelsizforum_turkiye_gov_guide (button; state=false)
 - Career and CV guidanceengelsizforum_career_cv_advisor (button; state=false)
 - Code accessibility inspectionengelsizforum_code_accessibility_inspector (button; state=false)
 - Terminologyengelsizforum_universal_dictionary_slang (button; state=false)
 - Edit JSON (button; state=false)
 - Topic (required) (text)
 - Scope (text)
 - Preview request (button)

### `/widgets`

**TR** — HTTP 200, hedef `/widgets`, 11 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Erişilebilirlik ve WebMCP widget’ı; Neler sunar?; Widget oluştur; HTML entegrasyonu; MCP JavaScript örneği
 - Forum (link → /)
 - Canlı widget’ı dene (button; state=false)
 - Geliştirici merkezi (link → /developers)
 - MCP araçlarını keşfet (link → /webmcp)
 - Düğme konumuSağ altSol altSağ üstSol üst (select; options: Sağ alt, Sol alt, Sağ üst, Sol üst)
 - Widget diliTürkçeEnglish (select; options: Türkçe, English)
 - Widget rengi (color)
 - Kurulum bağlantısıBu sürüm / önizlemeCanlı site (kararlı) (select; options: Bu sürüm / önizleme, Canlı site (kararlı))
 - Yapılandırmayı önizle (button)
 - Kodu kopyala (button)
 - Dosyayı indir (button)

**EN** — HTTP 200, hedef `/widgets`, 11 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Accessibility & WebMCP widget; What is included?; Build your widget; HTML integration; MCP JavaScript example
 - Forum (link → /)
 - Test the live widget (button; state=false)
 - Developer center (link → /developers)
 - Explore MCP tools (link → /webmcp)
 - Button positionBottom rightBottom leftTop rightTop left (select; options: Bottom right, Bottom left, Top right, Top left)
 - Widget languageTürkçeEnglish (select; options: Türkçe, English)
 - Widget color (color)
 - Install sourceThis version / previewProduction site (stable) (select; options: This version / preview, Production site (stable))
 - Preview configuration (button)
 - Copy code (button)
 - Download file (button)

### `/yardim`

**TR** — HTTP 200, hedef `/yardim`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Nasıl yardımcı olabiliriz?; İhtiyacınıza göre rehberler; Erişilebilirlik tercihleri; Hesaplayıcılar; Özel mesajlar; Topluluk ilkeleri; Hesabım; Geliştirici belgeleri; Sıkça sorulan sorular; Başka bir sorunuz mu var?
 - Forum (link → /)
 - Erişilebilirlik tercihleriMetin boyutunu, kontrastı, temayı ve okuma desteğini ayarlayın. (link → /accessibility-settings)
 - HesaplayıcılarTüm hesaplama araçlarına ulaşın. (link → /hesaplama)
 - Özel mesajlarÜyelerle bire bir iletişim kurun. (link → /messages)
 - Topluluk ilkeleriSaygılı ve güvenli bir topluluk için kullanım koşulları. (link → /terms)
 - HesabımProfil ve hesap ayarlarınızı yönetin. (link → /profile)
 - Geliştirici belgeleriEntegrasyonlar ve API kullanımı. (link → /developers)
 - Topluluğa sor (link → /discussions/new)
 - Erişilebilirlik beyanı (link → /accessibility)

**EN** — HTTP 200, hedef `/yardim`, 9 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: How can we help?; Find the right guide; Accessibility preferences; Calculators; Direct messages; Community guidelines; My account; Developer documentation; Frequently asked questions; Still need help?
 - Forum (link → /)
 - Accessibility preferencesAdjust text size, contrast, theme and reading support. (link → /accessibility-settings)
 - CalculatorsBrowse all calculation tools. (link → /hesaplama)
 - Direct messagesCommunicate with other members privately. (link → /messages)
 - Community guidelinesRead the terms for a respectful, safe community. (link → /terms)
 - My accountManage your profile and account settings. (link → /profile)
 - Developer documentationIntegrations and API usage. (link → /developers)
 - Ask the community (link → /discussions/new)
 - Accessibility statement (link → /accessibility)

### `/yardim/erisilebilirlik`

**TR** — HTTP 200, hedef `/yardim/erisilebilirlik`, 7 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Erişilebilirlik beyanımız; Kullanabileceğiniz özellikler; Görme ve kontrast; Okuma ve metin; Klavye ve gezinme; Farklı cihazlardan erişim; Standartlar ve doğrulama; Geri bildirim
 - Forum (link → /)
 - Görme ve kontrastYüksek kontrast, tema, renk filtreleri ve büyük imleç tercihleri. (link → /accessibility-settings)
 - Okuma ve metinMetin boyutu, okuma yazı tipi, okuma cetveli ve biyonik okuma seçenekleri. (link → /accessibility-settings#text-size)
 - Klavye ve gezinmeKlavye ile gezinme, görünür odak, menü kısayolları. (link → /help)
 - Farklı cihazlardan erişimTelefon, tablet ve masaüstü ekranlarına uyumlu olmayı hedefleyen arayüz. (link → /accessibility-settings#preferences)
 - E-posta ile bildir (link → [external])
 - Tercihleri özelleştir (link → /accessibility-settings)

**EN** — HTTP 200, hedef `/yardim/erisilebilirlik`, 7 kontrol, 0 form, 0 açık iletişim kutusu.

Başlıklar: Our accessibility statement; Features available to you; Vision and contrast; Reading and text; Keyboard and navigation; Access across devices; Standards and verification; Feedback
 - Forum (link → /)
 - Vision and contrastHigh contrast, themes, colour filters and larger cursor preferences. (link → /accessibility-settings)
 - Reading and textText size, reading fonts, reading ruler and bionic reading options. (link → /accessibility-settings#text-size)
 - Keyboard and navigationKeyboard navigation, visible focus and menu shortcuts. (link → /help)
 - Access across devicesAn interface designed to adapt to phones, tablets and desktop screens. (link → /accessibility-settings#preferences)
 - Email feedback (link → [external])
 - Open settings (link → /accessibility-settings)

## Ortak gezinme kontrolleri

**TR (53)**

- Standart - Yalın ve yüksek kontrastlı modern forum arayüzü. (button; state=true)
- Görme Desteği - Yüksek kontrast, büyük metin, belirgin imleç ve sesli etiket rehberi. (button; state=false)
- İşitme Desteği - Ses yerine yanıp sönmeyen görsel bildirim çerçevesi. (button; state=false)
- Disleksi & DEHB - OpenDyslexic fontu, satır takip cetveli ve dikkati dağıtmayan sade akış. (button; state=false)
- Motor Destek - Geniş tıklama hedefleri, animasyonsuzluk ve klavye kısayolları. (button; state=false)
- Yazı boyutunu küçült (button)
- Yazı boyutunu büyüt (button)
- Tüm erişilebilirlik ayarlarını varsayılana sıfırla (button)
- Tüm Sayfalar ve Yetki Menüsü (button; state=false)
- Engelsiz Forum (link → /)
- Forum (link → /)
- Tartışmalar (link → /discussions)
- Hesaplama (link → /hesaplama)
- Hakkımızda (link → /about)
- Rehber (link → /help)
- AI Asistan (button)
- Forum ve Mevzuatta Arama Yap (search)
- Yeni Konu (link → /discussions/new)
- Switch to English (button)
- Detaylı Erişilebilirlik Menüsü (button; state=false)
- Giriş (link → /login)
- Kayıt Ol (link → /register)
- ENGELSİZ FORUM (link → /)
- Erişilebilirliği kişiselleştir (link → /accessibility-settings)
- Topluluklar (link → /communities)
- Yeni konu aç (link → /discussions/new)
- Özel mesajlar (link → /messages)
- Hesabım (link → /profile)
- Tüm hesaplamalar (link → /hesaplama)
- Balthazard oranı (link → /hesaplama/balthazard)
- ÖTV muafiyetli araç (link → /hesaplama/otv)
- Engelli erken emeklilik (link → /hesaplama/erken-emeklilik)
- Gelir vergisi indirimi (link → /hesaplama/vergi-indirimi)
- Engelli aylığı (link → /hesaplama/engelli-ayligi)
- Evde bakım yardımı (link → /hesaplama/evde-bakim)
- Kıdem ve ihbar tazminatı (link → /hesaplama/kidem-ihbar)
- Yardım & SSS (link → /help)
- Erişilebilirlik tercihleri (link → /accessibility-settings)
- Erişilebilirlik beyanı (link → /accessibility)
- Güvenlik ve gizlilik (link → /security)
- Hesap tercihleri (link → /tercihler)
- Kullanım Kuralları (link → /terms)
- Gizlilik Politikası (link → /privacy)
- Geliştirici merkezi (link → /developers)
- WebMCP ve ajan araçları (link → /webmcp)
- Widget ve entegrasyonlar (link → /widgets)
- Dijital araçlar (link → /tools)
- Marka varlıkları (link → /brand)
- yeterly.ai (yeni sekmede açılır) (link → [external])
- goldhost.com.tr (yeni sekmede açılır) (link → [external])
- Destekçi olun (link → [external])
- Çerez Tercihleri (button)
- Sayfanın Başına Dön (button)

**EN (54)**

- Standard - A clean, high-contrast modern forum interface. (button; state=true)
- Vision Support - High contrast, large text, prominent cursor and a read-aloud label guide. (button; state=false)
- Hearing Support - Non-flashing visual notifications that do not rely on sound. (button; state=false)
- Dyslexia & ADHD - OpenDyslexic font, a line-tracking reading ruler and a calm, distraction-free layout. (button; state=false)
- Motor Support - Large click targets, no animations and keyboard shortcuts. (button; state=false)
- Decrease text size (button)
- Increase text size (button)
- Reset all accessibility settings to their defaults (button)
- All pages and permissions menu (button; state=false)
- Engelsiz Forum (link → /)
- Forum (link → /)
- Discussions (link → /discussions)
- Calculators (link → /hesaplama)
- About us (link → /about)
- Guide (link → /help)
- AI assistant (button)
- Search the forum and legislation (search)
- New topic (link → /discussions/new)
- Türkçeye geç (button)
- Detailed accessibility menu (button; state=false)
- Sign in (link → /login)
- Sign up (link → /register)
- ENGELSİZ FORUM (link → /)
- Personalise accessibility (link → /accessibility-settings)
- Forum home (link → /)
- Communities (link → /communities)
- Start a discussion (link → /discussions/new)
- Private messages (link → /messages)
- My account (link → /profile)
- All calculators (link → /hesaplama)
- Combined disability rating (link → /hesaplama/balthazard)
- Vehicle tax exemption (ÖTV) (link → /hesaplama/otv)
- Early retirement (link → /hesaplama/erken-emeklilik)
- Income tax relief (link → /hesaplama/vergi-indirimi)
- Disability allowance (link → /hesaplama/engelli-ayligi)
- Home care allowance (link → /hesaplama/evde-bakim)
- Severance and notice pay (link → /hesaplama/kidem-ihbar)
- Help & FAQ (link → /help)
- Accessibility settings (link → /accessibility-settings)
- Accessibility statement (link → /accessibility)
- Security and privacy (link → /security)
- Account preferences (link → /tercihler)
- Terms of Use (link → /terms)
- Privacy Policy (link → /privacy)
- Developer centre (link → /developers)
- WebMCP and agent tools (link → /webmcp)
- Widgets and integrations (link → /widgets)
- Digital tools (link → /tools)
- Brand assets (link → /brand)
- yeterly.ai (opens in a new tab) (link → [external])
- goldhost.com.tr (opens in a new tab) (link → [external])
- Become a supporter (link → [external])
- Cookie Preferences (button)
- Back to the top of the page (button)

## Test ve sınır

Yalnızca bu yerel sentetik gözlem; form gönderilmedi, canlı Supabase sorgusu/rol/veri değişikliği yapılmadı. Mobil görünüm, etkileşimler, erişilebilirlik taramaları ve oturumlu profiller için ana [sayfa inceleme raporuna](frontend-route-audit.md) bakın.
