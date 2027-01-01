# EngelsizForum — V56 oturumlu rol ve sayfa denetimi

Yerel, sentetik ve kontrollü Preview fixture. Gerçek üyelerin verileri, canlı yetkilendirme, OAuth onayı veya Supabase yazmaları bu testle doğrulanmaz. Sayılar senaryo ve ölçüm tekrarlarıdır; benzersiz işlev sayısı veya WCAG sertifikası değildir.

- Tamamlanan bağımsız rol/dil/tema grubu: 18/18; beklenen 1.092 durum ve 8.736 ekran ölçümü (admin384, moderator360, user348).
- Gerçek tamamlanan 1092 durum, 8736 ölçüm, 13860 görünür kontrol gözlemi, 1092 axe taraması; 0 axe ihlali durumu, 0 adsız kontrol, 0 footer sonu, 0 taşma/kırpılma durumu; 0 koşu bulgusu ve 0 gözlenen uzak yazma.
- TR/EN × koyu/açık/sepia × normal ve yüksek kontrast/XL; 320, 390, 768, 960, 1024, 1250, 1366, 1920 piksel. Küçük hedef ve metin işaretleri manuel önemlendirme gerektirir; uzun teknik anahtarların bilinçli sarılması otomatik arayüz hatası değildir.

## Yönetici

| Rota | Durum | Ölçüm | Kontrol gözlemi | Axe (sorunlu) | Adsız | Footer | Taşma/kırpılma | Küçük hedef | Metin dışarıda |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| / | 24 | 192 | 552 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin | 12 | 96 | 216 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/categories | 24 | 192 | 252 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/content | 24 | 192 | 360 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/users | 24 | 192 | 228 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /communities | 24 | 192 | 120 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /developers | 108 | 864 | 1008 | 108 (0) | 0 | 0 | 0 | 0 | 0 |
| /discussions/new | 12 | 96 | 324 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /messages | 36 | 288 | 180 | 36 (0) | 0 | 0 | 0 | 0 | 0 |
| /profile | 12 | 96 | 288 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /tercihler | 12 | 96 | 288 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /webmcp | 72 | 576 | 1296 | 72 (0) | 0 | 0 | 0 | 0 | 0 |

**Denetlenen sayfa / TR-EN görünüm durumları**
- /: en: accessibility dialog (6); en: account menu (6); tr: accessibility dialog (6); tr: account menu (6)
- /admin: en: overview (6); tr: overview (6)
- /admin/categories: en: category tree (6); en: new category dialog (6); tr: category tree (6); tr: new category dialog (6)
- /admin/content: en: pending reports (6); en: resolved reports (6); tr: pending reports (6); tr: resolved reports (6)
- /admin/users: en: member list (6); en: member management dialog (6); tr: member list (6); tr: member management dialog (6)
- /communities: en: create form (6); en: directory (6); tr: create form (6); tr: directory (6)
- /developers: en: apps (6); en: button (6); en: console (6); en: docs (6); en: edit application dialog (6); en: register application dialog (6); en: rest (6); en: webmcp (6); en: widget (6); tr: apps (6); tr: button (6); tr: console (6); tr: docs (6); tr: edit application dialog (6); tr: register application dialog (6); tr: rest (6); tr: webmcp (6); tr: widget (6)
- /discussions/new: en: composer preview (6); tr: composer preview (6)
- /messages: en: conversation list (6); en: text conversation (6); en: voice-message conversation (6); tr: conversation list (6); tr: text conversation (6); tr: voice-message conversation (6)
- /profile: en: profile editor (6); tr: profile editor (6)
- /tercihler: en: account/device preferences (6); tr: account/device preferences (6)
- /webmcp: en: tab Configurations (6); en: tab Directory status (6); en: tab Getting started (6); en: tab MCP console (6); en: tab Server directory (6); en: tab WebMCP (6); tr: tab Başlangıç rehberi (6); tr: tab Dizin durumu (6); tr: tab MCP konsolu (6); tr: tab Sunucu dizini (6); tr: tab WebMCP (6); tr: tab Yapılandırmalar (6)

## Moderatör

| Rota | Durum | Ölçüm | Kontrol gözlemi | Axe (sorunlu) | Adsız | Footer | Taşma/kırpılma | Küçük hedef | Metin dışarıda |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| / | 24 | 192 | 552 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin | 12 | 96 | 120 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/categories | 12 | 96 | 60 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/content | 24 | 192 | 312 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/users | 12 | 96 | 60 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /communities | 24 | 192 | 120 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /developers | 108 | 864 | 1008 | 108 (0) | 0 | 0 | 0 | 0 | 0 |
| /discussions/new | 12 | 96 | 324 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /messages | 36 | 288 | 180 | 36 (0) | 0 | 0 | 0 | 0 | 0 |
| /profile | 12 | 96 | 288 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /tercihler | 12 | 96 | 288 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /webmcp | 72 | 576 | 1296 | 72 (0) | 0 | 0 | 0 | 0 | 0 |

**Denetlenen sayfa / TR-EN görünüm durumları**
- /: en: accessibility dialog (6); en: account menu (6); tr: accessibility dialog (6); tr: account menu (6)
- /admin: en: overview (6); tr: overview (6)
- /admin/categories: en: moderator gate (6); tr: moderator gate (6)
- /admin/content: en: pending reports (6); en: resolved reports (6); tr: pending reports (6); tr: resolved reports (6)
- /admin/users: en: moderator gate (6); tr: moderator gate (6)
- /communities: en: create form (6); en: directory (6); tr: create form (6); tr: directory (6)
- /developers: en: apps (6); en: button (6); en: console (6); en: docs (6); en: edit application dialog (6); en: register application dialog (6); en: rest (6); en: webmcp (6); en: widget (6); tr: apps (6); tr: button (6); tr: console (6); tr: docs (6); tr: edit application dialog (6); tr: register application dialog (6); tr: rest (6); tr: webmcp (6); tr: widget (6)
- /discussions/new: en: composer preview (6); tr: composer preview (6)
- /messages: en: conversation list (6); en: text conversation (6); en: voice-message conversation (6); tr: conversation list (6); tr: text conversation (6); tr: voice-message conversation (6)
- /profile: en: profile editor (6); tr: profile editor (6)
- /tercihler: en: account/device preferences (6); tr: account/device preferences (6)
- /webmcp: en: tab Configurations (6); en: tab Directory status (6); en: tab Getting started (6); en: tab MCP console (6); en: tab Server directory (6); en: tab WebMCP (6); tr: tab Başlangıç rehberi (6); tr: tab Dizin durumu (6); tr: tab MCP konsolu (6); tr: tab Sunucu dizini (6); tr: tab WebMCP (6); tr: tab Yapılandırmalar (6)

## Üye

| Rota | Durum | Ölçüm | Kontrol gözlemi | Axe (sorunlu) | Adsız | Footer | Taşma/kırpılma | Küçük hedef | Metin dışarıda |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| / | 24 | 192 | 540 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin | 12 | 96 | 36 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/categories | 12 | 96 | 36 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/content | 12 | 96 | 36 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /admin/users | 12 | 96 | 36 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /communities | 24 | 192 | 120 | 24 (0) | 0 | 0 | 0 | 0 | 0 |
| /developers | 108 | 864 | 1008 | 108 (0) | 0 | 0 | 0 | 0 | 0 |
| /discussions/new | 12 | 96 | 288 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /messages | 36 | 288 | 180 | 36 (0) | 0 | 0 | 0 | 0 | 0 |
| /profile | 12 | 96 | 276 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /tercihler | 12 | 96 | 288 | 12 (0) | 0 | 0 | 0 | 0 | 0 |
| /webmcp | 72 | 576 | 1296 | 72 (0) | 0 | 0 | 0 | 0 | 0 |

**Denetlenen sayfa / TR-EN görünüm durumları**
- /: en: accessibility dialog (6); en: account menu (6); tr: accessibility dialog (6); tr: account menu (6)
- /admin: en: member gate (6); tr: member gate (6)
- /admin/categories: en: member gate (6); tr: member gate (6)
- /admin/content: en: member gate (6); tr: member gate (6)
- /admin/users: en: member gate (6); tr: member gate (6)
- /communities: en: create form (6); en: directory (6); tr: create form (6); tr: directory (6)
- /developers: en: apps (6); en: button (6); en: console (6); en: docs (6); en: edit application dialog (6); en: register application dialog (6); en: rest (6); en: webmcp (6); en: widget (6); tr: apps (6); tr: button (6); tr: console (6); tr: docs (6); tr: edit application dialog (6); tr: register application dialog (6); tr: rest (6); tr: webmcp (6); tr: widget (6)
- /discussions/new: en: composer preview (6); tr: composer preview (6)
- /messages: en: conversation list (6); en: text conversation (6); en: voice-message conversation (6); tr: conversation list (6); tr: text conversation (6); tr: voice-message conversation (6)
- /profile: en: profile editor (6); tr: profile editor (6)
- /tercihler: en: account/device preferences (6); tr: account/device preferences (6)
- /webmcp: en: tab Configurations (6); en: tab Directory status (6); en: tab Getting started (6); en: tab MCP console (6); en: tab Server directory (6); en: tab WebMCP (6); tr: tab Başlangıç rehberi (6); tr: tab Dizin durumu (6); tr: tab MCP konsolu (6); tr: tab Sunucu dizini (6); tr: tab WebMCP (6); tr: tab Yapılandırmalar (6)

## Bulgular

Tamamlanan gruplarda runner tarafından sert hata kaydedilmedi. Eksik gruplar temiz sayılmaz.
