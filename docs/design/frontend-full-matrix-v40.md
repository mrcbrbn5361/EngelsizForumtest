# EngelsizForum — V40 kapsamlı arayüz matrisi

> Yalnızca yerel sentetik Preview. Gerçek kullanıcı verileri kullanılmadı. Bu, WCAG sertifikası veya tüm özelliklerin çalıştığı garantisi değildir.

- Kaynak kapsamı: 44 statik + 4 dinamik sayfa şablonu. Bu raporda **48 rota, 576 sayfa/dil/tema/kontrast durumu ve 4608 ekran ölçüsü gözlemi** mevcut.
- Statik 528/528, dinamik sentetik 48/48 durum kaydedildi. Tam kapsamda 4.608 ekran ölçüsü gözlemi beklenir; eksik/başarısız koşular tamamlanmış sayılmaz.
- 576 otomatik axe taraması; 0 durumda otomatik bulgu veya koşu hatası. Manuel inceleme gereken kurallar otomatik ihlal sayılmaz.
- 320, 390, 768, 960, 1024, 1250, 1366, 1920 piksel; TR/EN; koyu/açık/sepia; normal yazı ve yüksek kontrast + XL. Boyut, kontrast ve metin büyütme etkileri bu senaryolarda birlikte değerlendirilir.
- Oturumsuz gate ekranları admin, moderasyon, DM, geliştirici ve hesap işlevlerinin tamamını temsil etmez. Bunlar önceki hedefli sentetik oturum testlerinde ayrı incelendi. Gerçek içerik ve özellik sayıları doğrulanmadı.
- Küçük hedef ve 12 px altı metin işaretleri manuel önceliklendirme içindir; dekoratif/satır içi öğelerde tek başına WCAG ihlali kabul edilmez. Bilinçli yatay kaydırma bölgeleri ayrılır.

## Rota bazlı özet

| Rota | Durum | Ekran | Geometri/isim/anchor bulgulu durum | Axe bulgulu durum | Küçük kontrol/CTA incelemesi | Küçük metin incelemesi | Koşu/HTTP/JS/yönlendirme |
|---|---:|---:|---:|---:|---:|---:|---:|
| / | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /about | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /accessibility | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /accessibility-settings | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /admin | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /admin/categories | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /admin/content | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /admin/users | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /auth | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /auth/callback | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /auth/forgot-password | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /auth/reset-password | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /brand | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /category/fixture-category | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /communities | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /communities/fixture-community | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /developer | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /developers | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /discussions | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /discussions/fixture-topic | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /discussions/new | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hakkimizda | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /help | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama/balthazard | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama/engelli-ayligi | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama/erken-emeklilik | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama/evde-bakim | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama/kidem-ihbar | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama/otv | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /hesaplama/vergi-indirimi | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /login | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /messages | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /oauth/authorize | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /privacy | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /profile | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /profile/fixture-author | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /register | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /search | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /security | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /tercihler | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /terms | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /tools | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /visitor-stats | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /webmcp | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /widgets | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /yardim | 12 | 96 | 0 | 0 | 0 | 0 | 0 |
| /yardim/erisilebilirlik | 12 | 96 | 0 | 0 | 0 | 0 | 0 |

## Ayrıntılı durumlar ve inceleme listeleri

### /

Başlıklar: EN: EngelsizForum; TR: EngelsizForum

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| en | dark | normal | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| en | light | high | 200 | / | 8 | 0 / 2 | 30–40 | Otomatik bulgu yok |
| en | light | normal | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| en | sepia | high | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| en | sepia | normal | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| tr | dark | high | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| tr | dark | normal | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| tr | light | high | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| tr | light | normal | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| tr | sepia | high | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | / | 8 | 0 / 2 | 40–40 | Otomatik bulgu yok |

### /about

Başlıklar: EN: Equal access to information and community; TR: Bilgiye ve topluluğa eşit erişim

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | dark | normal | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | light | high | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | light | normal | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | sepia | high | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | dark | high | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | light | high | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | light | normal | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /about | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |

### /accessibility

Başlıklar: EN: Our accessibility statement; TR: Erişilebilirlik beyanımız

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | dark | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | light | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | light | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | sepia | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | dark | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | light | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | light | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /accessibility | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |

### /accessibility-settings

Başlıklar: EN: Accessibility centre; TR: Erişilebilirlik merkezi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | Otomatik bulgu yok |
| en | dark | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | Otomatik bulgu yok |
| en | light | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | Otomatik bulgu yok |
| en | light | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | Otomatik bulgu yok |
| en | sepia | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | Otomatik bulgu yok |
| tr | dark | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | Otomatik bulgu yok |
| tr | light | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | Otomatik bulgu yok |
| tr | light | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /accessibility-settings | 8 | 0 / 1 | 37–37 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /accessibility-settings | 8 | 0 / 1 | 38–38 | Otomatik bulgu yok |

### /admin

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | dark | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | high | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | high | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | high | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | high | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /admin | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |

### /admin/categories

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | dark | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /admin/categories | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |

### /admin/content

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | dark | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /admin/content | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |

### /admin/users

Başlıklar: EN: Staff workspace; TR: Yönetim alanı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | dark | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | light | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | light | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /admin/users | 8 | 0 / 1 | 2–2 | Otomatik bulgu yok |

### /auth

Başlıklar: EN: Member sign in; TR: Üye Girişi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /auth/callback

Başlıklar: EN: Member sign in; TR: Üye Girişi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /login | 8 | 0 / 1 | 0–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /login | 8 | 0 / 1 | 0–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /login | 8 | 0 / 1 | 0–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /auth/forgot-password

Başlıklar: EN: Forgot password; TR: Şifremi Unuttum

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | dark | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | light | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | light | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | sepia | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | dark | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | light | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | light | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /auth/forgot-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |

### /auth/reset-password

Başlıklar: EN: Invalid link; TR: Geçersiz Bağlantı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | dark | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | light | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | light | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | sepia | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | dark | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | light | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | light | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /auth/reset-password | 8 | 0 / 1 | 3–3 | Otomatik bulgu yok |

### /brand

Başlıklar: EN: Engelsiz Forum visual identity; TR: Engelsiz Forum görsel kimliği

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| en | dark | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| en | light | high | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| en | light | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| en | sepia | high | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| tr | dark | high | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| tr | light | high | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| tr | light | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /brand | 8 | 0 / 1 | 11–11 | Otomatik bulgu yok |

### /category/fixture-category

Başlıklar: EN: Fixture category; TR: Fixture category

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | dark | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | light | high | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | light | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | sepia | high | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | dark | high | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | light | high | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | light | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /category/fixture-category | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |

### /communities

Başlıklar: EN: Communities and interests; TR: Topluluklar ve ilgi alanları

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | dark | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | light | high | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | light | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | sepia | high | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | dark | high | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | light | high | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | light | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /communities | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |

### /communities/fixture-community

Başlıklar: EN: Fixture community; TR: Fixture community

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | dark | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | light | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | light | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | sepia | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | dark | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | light | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | light | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /communities/fixture-community | 8 | 0 / 1 | 6–6 | Otomatik bulgu yok |

### /developer

Başlıklar: EN: Applications and integrations; TR: Uygulamalar ve entegrasyonlar

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |

### /developers

Başlıklar: EN: Applications and integrations; TR: Uygulamalar ve entegrasyonlar

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | dark | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | light | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | light | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /developers | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |

### /discussions

Başlıklar: EN: Community Discussions; TR: Topluluk Tartışmaları

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| en | dark | normal | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| en | light | high | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| en | light | normal | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| en | sepia | high | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| tr | dark | high | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| tr | light | high | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| tr | light | normal | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /discussions | 8 | 0 / 1 | 23–23 | Otomatik bulgu yok |

### /discussions/fixture-topic

Başlıklar: EN: PinnedFixture public discussion; TR: SabitFixture public discussion

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | dark | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | light | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | light | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | sepia | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | dark | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | light | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | light | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /discussions/fixture-topic | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |

### /discussions/new

Başlıklar: EN: Login Required; TR: Giriş Yapılması Gerekiyor

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | dark | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /discussions/new | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |

### /hakkimizda

Başlıklar: EN: Equal access to information and community; TR: Bilgiye ve topluluğa eşit erişim

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | light | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | light | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | light | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hakkimizda | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |

### /help

Başlıklar: EN: How can we help?; TR: Nasıl yardımcı olabiliriz?

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /help | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /hesaplama

Başlıklar: EN: Calculator centre; TR: Hesaplama merkezi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama | 8 | 0 / 1 | 10–10 | Otomatik bulgu yok |

### /hesaplama/balthazard

Başlıklar: EN: Balthazard Rate Combination Calculator; TR: Balthazard Oran Birleştirme Robotu

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama/balthazard | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |

### /hesaplama/engelli-ayligi

Başlıklar: EN: Disability Pension (Law no. 2022) Needs Test (2026); TR: 2022 Engelli Aylığı Muhtaçlık Testi (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama/engelli-ayligi | 8 | 0 / 1 | 20–20 | Otomatik bulgu yok |

### /hesaplama/erken-emeklilik

Başlıklar: EN: Early Retirement Requirements Calculator for Disabled People; TR: Engelli Erken Emeklilik Şartları Hesaplama

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama/erken-emeklilik | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |

### /hesaplama/evde-bakim

Başlıklar: EN: Home Care Allowance Income Test (2026); TR: Evde Bakım Maaşı Gelir Testi (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama/evde-bakim | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |

### /hesaplama/kidem-ihbar

Başlıklar: EN: Severance and Notice Pay Calculator (2026); TR: Kıdem ve İhbar Tazminatı Hesaplama (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama/kidem-ihbar | 8 | 0 / 1 | 22–22 | Otomatik bulgu yok |

### /hesaplama/otv

Başlıklar: EN: Disabled ÖTV-Discounted Vehicle Calculator (2026); TR: Engelli ÖTV İndirimli Araç Hesaplama (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama/otv | 8 | 0 / 1 | 21–21 | Otomatik bulgu yok |

### /hesaplama/vergi-indirimi

Başlıklar: EN: Disability Income Tax Discount Calculator (2026); TR: Engelli Gelir Vergisi İndirimi Hesaplama (2026)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | dark | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | light | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | light | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | sepia | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | dark | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | light | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | light | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /hesaplama/vergi-indirimi | 8 | 0 / 1 | 19–19 | Otomatik bulgu yok |

### /login

Başlıklar: EN: Member sign in; TR: Üye Girişi

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /login | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /messages

Başlıklar: EN: Private Messages (DM); TR: Özel Mesajlar (DM)

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | dark | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | high | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | high | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | high | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | high | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /messages | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |

### /oauth/authorize

Başlıklar: EN: Missing OAuth parameters; TR: Eksik OAuth parametreleri

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | dark | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /oauth/authorize | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |

### /privacy

Başlıklar: EN: Privacy policy and personal data; TR: Gizlilik politikası ve KVKK

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | dark | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | light | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | light | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | sepia | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | dark | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | light | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | light | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /privacy | 8 | 0 / 1 | 8–8 | Otomatik bulgu yok |

### /profile

Başlıklar: EN: Profile and preferences; TR: Profil ve tercihler

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | dark | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | high | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | light | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | high | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | high | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | high | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | light | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /profile | 8 | 0 / 1 | 1–1 | Otomatik bulgu yok |

### /profile/fixture-author

Başlıklar: EN: Fixture Author; TR: Fixture Author

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| en | dark | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| en | light | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| en | light | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| en | sepia | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| tr | dark | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| tr | light | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| tr | light | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /profile/fixture-author | 8 | 0 / 1 | 4–4 | Otomatik bulgu yok |

### /register

Başlıklar: EN: Join the community; TR: Topluluğa Katıl

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /register | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /search

Başlıklar: EN: Search the forum; TR: Forumda ara

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| en | dark | normal | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| en | light | high | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| en | light | normal | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| en | sepia | high | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| tr | dark | high | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| tr | light | high | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| tr | light | normal | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /search | 8 | 0 / 1 | 14–14 | Otomatik bulgu yok |

### /security

Başlıklar: EN: A safer space for mutual support; TR: Güvenli bir dayanışma ortamı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | dark | normal | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | light | high | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | light | normal | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | sepia | high | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | dark | high | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | light | high | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | light | normal | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /security | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |

### /tercihler

Başlıklar: EN: Preferences; TR: Tercihler

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | dark | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | light | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | light | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | sepia | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | dark | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | light | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | light | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /tercihler | 8 | 0 / 1 | 5–5 | Otomatik bulgu yok |

### /terms

Başlıklar: EN: Terms of use and community guidelines; TR: Kullanım kuralları ve topluluk ilkeleri

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /terms | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /tools

Başlıklar: EN: Accessibility and calculation tools; TR: Erişilebilirlik ve hesaplama araçları

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /tools | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /visitor-stats

Başlıklar: EN: Visitor statistics; TR: Ziyaretçi istatistikleri

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| en | dark | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| en | light | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| en | light | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| en | sepia | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| tr | dark | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /visitor-stats | 8 | 0 / 2 | 5–6 | Otomatik bulgu yok |
| tr | light | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| tr | light | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /visitor-stats | 8 | 0 / 2 | 6–6 | Otomatik bulgu yok |

### /webmcp

Başlıklar: EN: MCP & WebMCP; TR: MCP & WebMCP

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| en | dark | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| en | light | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| en | light | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| en | sepia | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| tr | dark | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| tr | light | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| tr | light | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /webmcp | 8 | 0 / 1 | 46–46 | Otomatik bulgu yok |

### /widgets

Başlıklar: EN: Accessibility & WebMCP widget; TR: Erişilebilirlik ve WebMCP widget’ı

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | dark | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | light | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | light | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | sepia | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | dark | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | light | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | light | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /widgets | 8 | 0 / 1 | 13–13 | Otomatik bulgu yok |

### /yardim

Başlıklar: EN: How can we help?; TR: Nasıl yardımcı olabiliriz?

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | dark | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | light | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | light | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /yardim | 8 | 0 / 1 | 9–9 | Otomatik bulgu yok |

### /yardim/erisilebilirlik

Başlıklar: EN: Our accessibility statement; TR: Erişilebilirlik beyanımız

| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |
|---|---|---|---:|---|---:|---:|---:|---|
| en | dark | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | dark | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | light | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | light | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | sepia | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| en | sepia | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | dark | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | dark | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | light | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | light | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | sepia | high | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |
| tr | sepia | normal | 200 | /yardim/erisilebilirlik | 8 | 0 / 1 | 7–7 | Otomatik bulgu yok |

