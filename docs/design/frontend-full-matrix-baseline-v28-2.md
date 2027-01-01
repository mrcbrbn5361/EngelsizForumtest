# EngelsizForum — V28.2 başlangıç kapsamlı arayüz matrisi

> Yalnızca yerel sentetik Preview. Gerçek kullanıcı verileri kullanılmadı. Bu, WCAG sertifikası veya tüm özelliklerin çalıştığı garantisi değildir.

- Kaynak kapsamı: 44 statik + 4 dinamik sayfa şablonu. Bu raporda **48 rota, 576 sayfa/dil/tema/kontrast durumu ve 4608 ekran ölçüsü gözlemi** mevcut.
- Statik 528/528, dinamik sentetik 48/48 durum kaydedildi. Tam kapsamda 4.608 ekran ölçüsü gözlemi beklenir; eksik/başarısız koşular tamamlanmış sayılmaz.
- 576 otomatik axe taraması; 20 durumda otomatik bulgu veya koşu hatası. Manuel inceleme gereken kurallar otomatik ihlal sayılmaz.
- 320, 390, 768, 960, 1024, 1250, 1366, 1920 piksel; TR/EN; koyu/açık/sepia; normal yazı ve yüksek kontrast + XL. Boyut, kontrast ve metin büyütme etkileri bu senaryolarda birlikte değerlendirilir.
- Oturumsuz gate ekranları admin, moderasyon, DM, geliştirici ve hesap işlevlerinin tamamını temsil etmez. Bunlar önceki hedefli sentetik oturum testlerinde ayrı incelendi. Gerçek içerik ve özellik sayıları doğrulanmadı.
- Küçük hedef ve 12 px altı metin işaretleri manuel önceliklendirme içindir; dekoratif/satır içi öğelerde tek başına WCAG ihlali kabul edilmez. Bilinçli yatay kaydırma bölgeleri ayrılır.

## Öncelikli somut bulgular
- **P1: Ana sayfa kategori kontrolü.** 12 dil/tema/kontrast durumunda axe tarafından isimsiz buton bulundu. Dar ekranda görünen alt kategori sayısı gizleniyor; buton 18×44 px kalıyordu. V29 adayında kategori ve işlem adı, aç/kapat durumu, tam hedef boyutu ve boş hiyerarşide doğru devre dışı davranış ekleniyor.
- **P1: WebMCP XL + yüksek kontrast 320 px.** Üç temanın tümünde TR 20 px, EN 16 px yatay taşma. Tekrar ölçümünde sorun yapılandırma sekmesinin gerçek genişliğinden daha uzun etiketi. V29b adayında esnek kolon ve sarılabilen etiket; altı sekme ayrı taranacak.
- **P1: Forum okuma alanı (ayrı ölçüm).** 768 px + XL/HC iken tartışma satırında başlığa yalnızca 108 px kalıyor; normal yazıdaki sayaç etiketleri 11,68 px. V29c adayında konteyner genişliğine göre istatistikleri alta alma, daha okunabilir etiket ve büyük yazıda kenar çubuğunun alta taşınması.
- **P2: Ortak dil düğmesi ve marka.** 320/390 px ekranlarda dil düğmesi 40 px genişliğe düşüyordu; ayrıca 768 XL ekranında marka kısmen kırpılıyordu. V29 adayında 44 px etkileşim hedefleri ve sığmadığında tam logoya geçiş.
- **İnceleme: İki geçici React hidrasyon hatası.** EN /auth koyu normal ve TR /discussions koyu XL ayrı ayrı 1 kez. 24 seri sentetik tekrarında hata görülmedi; bu durum sorunun kesin giderildiği anlamına gelmez. Doğrudan kapsamlı matris bulgusu olarak korunur, tekrar izlenecek.
- 48 dinamik şablon durumu (4 sentetik rota × 12 dil/tema/kontrast kombinasyonu), 384 ölçü ve 48 axe taraması tamamlandı; otomatik geometri/isim/axe/HTTP/JS/yönlendirme bulgusu yok. Küçük sayaç metni kategoride de görüldü. Bu yalnızca dört temsili sentetik içeriktir; bütün gerçek kayıtları kapsamaz.

**Bu rapor değişiklikten önceki V28.2 temel kanıttır.** Düzeltmelerin sonuçları kendi sürüm raporlarında yeniden ölçülecek; bulunmuş hatalar gizlenmedi.

## Rota bazlı özet

| Rota | Durum | Ekran | Geometri/isim/anchor bulgulu durum | Axe bulgulu durum | Küçük kontrol/CTA incelemesi | Küçük metin incelemesi | Koşu/HTTP/JS/yönlendirme |
|---|---:|---:|---:|---:|---:|---:|---:|
| / | 12 | 96 | 0 | 12 | 12 | 0 | 0 |
| /about | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /accessibility | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /accessibility-settings | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /admin | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /admin/categories | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /admin/content | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /admin/users | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /auth | 12 | 96 | 0 | 0 | 12 | 0 | 1 |
| /auth/callback | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /auth/forgot-password | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /auth/reset-password | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /brand | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /category/fixture-category | 12 | 96 | 0 | 0 | 12 | 6 | 0 |
| /communities | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /communities/fixture-community | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /developer | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /developers | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /discussions | 12 | 96 | 0 | 0 | 12 | 6 | 1 |
| /discussions/fixture-topic | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /discussions/new | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hakkimizda | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /help | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama/balthazard | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama/engelli-ayligi | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama/erken-emeklilik | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama/evde-bakim | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama/kidem-ihbar | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama/otv | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /hesaplama/vergi-indirimi | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /login | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /messages | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /oauth/authorize | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /privacy | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /profile | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /profile/fixture-author | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /register | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /search | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /security | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /tercihler | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /terms | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /tools | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /visitor-stats | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /webmcp | 12 | 96 | 6 | 0 | 12 | 0 | 0 |
| /widgets | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /yardim | 12 | 96 | 0 | 0 | 12 | 0 | 0 |
| /yardim/erisilebilirlik | 12 | 96 | 0 | 0 | 12 | 0 | 0 |

## Ayrıntılı durumlar ve inceleme listeleri

### /

Başlıklar: EN: EngelsizForum; TR: EngelsizForum

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| en | light | high | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | / | 8 | 1 / 2 | 39–39 | küçük kontrol: 320,390; küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- axe button-name: [".ef-category-header > button[type=\"button\"]"] — critical; en/dark/high/390, en/dark/normal/390, en/light/high/390, en/light/normal/390 (+8 durum).
- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).
- short: 1 alt kategori — 18×44 px; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- short: 1 subcategories — 18×44 px; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /about

Başlıklar: EN: Equal access to information and community; TR: Bilgiye ve topluluğa eşit erişim

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /about | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /accessibility

Başlıklar: EN: Our accessibility statement; TR: Erişilebilirlik beyanımız

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /accessibility-settings

Başlıklar: EN: Accessibility centre; TR: Erişilebilirlik merkezi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /admin

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /admin/categories

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /admin/content

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /admin/users

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /auth

Başlıklar: EN: Member sign in; TR: Üye Girişi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390; JS: Minified React error #418; visit https://react.dev/errors/418?args[]=HTML&args[]= for the full message or use the non-minified dev environment for full errors and additional helpful warnings. |
| en | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /auth/callback

Başlıklar: EN: Member sign in; TR: Üye Girişi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /login | 8 | 0 / 1 | 0–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /login | 8 | 0 / 1 | 0–9 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /login | 8 | 0 / 1 | 0–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /login | 8 | 0 / 1 | 0–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /login | 8 | 0 / 1 | 0–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /login | 8 | 0 / 1 | 0–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /auth/forgot-password

Başlıklar: EN: Forgot password; TR: Şifremi Unuttum

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /auth/reset-password

Başlıklar: EN: Invalid link; TR: Geçersiz Bağlantı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /brand

Başlıklar: EN: Engelsiz Forum visual identity; TR: Engelsiz Forum görsel kimliği

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /category/fixture-category

Başlıklar: EN: Fixture category; TR: Fixture category

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| en | light | high | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| en | sepia | high | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| tr | dark | high | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| tr | light | high | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| tr | sepia | high | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 12–12 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).
- tiny: Görüntüleme — 11.68px; tr/dark/normal/1024, tr/dark/normal/1250, tr/dark/normal/1366, tr/dark/normal/1920 (+14 durum).
- tiny: Replies — 11.68px; en/dark/normal/1024, en/dark/normal/1250, en/dark/normal/1366, en/dark/normal/1920 (+14 durum).
- tiny: Views — 11.68px; en/dark/normal/1024, en/dark/normal/1250, en/dark/normal/1366, en/dark/normal/1920 (+14 durum).
- tiny: Yanıt — 11.68px; tr/dark/normal/1024, tr/dark/normal/1250, tr/dark/normal/1366, tr/dark/normal/1920 (+14 durum).

### /communities

Başlıklar: EN: Communities and interests; TR: Topluluklar ve ilgi alanları

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /communities/fixture-community

Başlıklar: EN: Fixture community; TR: Fixture community

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /developer

Başlıklar: EN: Applications and integrations; TR: Uygulamalar ve entegrasyonlar

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /developers

Başlıklar: EN: Applications and integrations; TR: Uygulamalar ve entegrasyonlar

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /discussions

Başlıklar: EN: Community Discussions; TR: Topluluk Tartışmaları

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| en | light | high | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| en | sepia | high | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| tr | dark | high | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390; JS: Minified React error #418; visit https://react.dev/errors/418?args[]=HTML&args[]= for the full message or use the non-minified dev environment for full errors and additional helpful warnings. |
| tr | dark | normal | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| tr | light | high | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |
| tr | sepia | high | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /discussions | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390; küçük metin: 768,960,1024,1250,1366,1920 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).
- tiny: Görüntüleme — 11.68px; tr/dark/normal/1024, tr/dark/normal/1250, tr/dark/normal/1366, tr/dark/normal/1920 (+14 durum).
- tiny: Replies — 11.68px; en/dark/normal/1024, en/dark/normal/1250, en/dark/normal/1366, en/dark/normal/1920 (+14 durum).
- tiny: Views — 11.68px; en/dark/normal/1024, en/dark/normal/1250, en/dark/normal/1366, en/dark/normal/1920 (+14 durum).
- tiny: Yanıt — 11.68px; tr/dark/normal/1024, tr/dark/normal/1250, tr/dark/normal/1366, tr/dark/normal/1920 (+14 durum).

### /discussions/fixture-topic

Başlıklar: EN: PinnedFixture public discussion; TR: SabitFixture public discussion

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /discussions/new

Başlıklar: EN: Login Required; TR: Giriş Yapılması Gerekiyor

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hakkimizda

Başlıklar: EN: Equal access to information and community; TR: Bilgiye ve topluluğa eşit erişim

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /help

Başlıklar: EN: How can we help?; TR: Nasıl yardımcı olabiliriz?

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /help | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama

Başlıklar: EN: Calculator centre; TR: Hesaplama merkezi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama/balthazard

Başlıklar: EN: Balthazard Rate Combination Calculator; TR: Balthazard Oran Birleştirme Robotu

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama/engelli-ayligi

Başlıklar: EN: Disability Pension (Law no. 2022) Needs Test (2026); TR: 2022 Engelli Aylığı Muhtaçlık Testi (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama/erken-emeklilik

Başlıklar: EN: Early Retirement Requirements Calculator for Disabled People; TR: Engelli Erken Emeklilik Şartları Hesaplama

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama/evde-bakim

Başlıklar: EN: Home Care Allowance Income Test (2026); TR: Evde Bakım Maaşı Gelir Testi (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama/kidem-ihbar

Başlıklar: EN: Severance and Notice Pay Calculator (2026); TR: Kıdem ve İhbar Tazminatı Hesaplama (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama/otv

Başlıklar: EN: Disabled ÖTV-Discounted Vehicle Calculator (2026); TR: Engelli ÖTV İndirimli Araç Hesaplama (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /hesaplama/vergi-indirimi

Başlıklar: EN: Disability Income Tax Discount Calculator (2026); TR: Engelli Gelir Vergisi İndirimi Hesaplama (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /login

Başlıklar: EN: Member sign in; TR: Üye Girişi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /messages

Başlıklar: EN: Private Messages (DM); TR: Özel Mesajlar (DM)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /oauth/authorize

Başlıklar: EN: Missing OAuth parameters; TR: Eksik OAuth parametreleri

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /privacy

Başlıklar: EN: Privacy policy and personal data; TR: Gizlilik politikası ve KVKK

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /profile

Başlıklar: EN: Profile and preferences; TR: Profil ve tercihler

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /profile/fixture-author

Başlıklar: EN: Fixture Author; TR: Fixture Author

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /register

Başlıklar: EN: Join the community; TR: Topluluğa Katıl

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /register | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /search

Başlıklar: EN: Search the forum; TR: Forumda ara

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /search | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /security

Başlıklar: EN: A safer space for mutual support; TR: Güvenli bir dayanışma ortamı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /security | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /tercihler

Başlıklar: EN: Preferences; TR: Tercihler

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /terms

Başlıklar: EN: Terms of use and community guidelines; TR: Kullanım kuralları ve topluluk ilkeleri

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /tools

Başlıklar: EN: Accessibility and calculation tools; TR: Erişilebilirlik ve hesaplama araçları

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /visitor-stats

Başlıklar: EN: Visitor statistics; TR: Ziyaretçi istatistikleri

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /webmcp

Başlıklar: EN: MCP & WebMCP; TR: MCP & WebMCP

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | taşma: 320; küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | taşma: 320; küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | taşma: 320; küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | taşma: 320; küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | taşma: 320; küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | taşma: 320; küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /widgets

Başlıklar: EN: Accessibility & WebMCP widget; TR: Erişilebilirlik ve WebMCP widget’ı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /yardim

Başlıklar: EN: How can we help?; TR: Nasıl yardımcı olabiliriz?

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

### /yardim/erisilebilirlik

Başlıklar: EN: Our accessibility statement; TR: Erişilebilirlik beyanımız

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | dark | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | light | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | light | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | sepia | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| en | sepia | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | dark | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | dark | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | light | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | light | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | sepia | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |
| tr | sepia | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | küçük ortak kontrol: 320,390 |

**Tespit edilen benzersiz örnekler**

- globalShort: Switch to English; tr/dark/high/320, tr/dark/high/390, tr/dark/normal/320, tr/dark/normal/390 (+8 durum).
- globalShort: Türkçeye geç; en/dark/high/320, en/dark/high/390, en/dark/normal/320, en/dark/normal/390 (+8 durum).

