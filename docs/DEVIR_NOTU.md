# Engelsiz Forum: Devir notu ve görev listesi (GitHub Copilot için)

Bu projede bir önceki yapay zekâ asistanıyla çalıştım. Aşağıda yapılanlar, kurallar ve sıradaki işler var. Lütfen önce bu notun tamamını oku, sonra repoda `docs/YOL_HARITASI_12_KASIM_2026.md` dosyasına bak. **Bana her zaman Türkçe cevap ver**, teknik terimleri kısaca açıkla. Ben yazılımcı değilim; adım adım yönlendir.

## Proje
- **Site:** https://engelsizforum.com (engelli bireyler için Türkçe forum; erişilebilirlik çok önemli, WCAG 2.2 AA)
- **Repo:** `mrcbrbn5361/EngelsizForumtest` (herkese açık). Sahibi Miraç; ben (Bilge) collaborator'ım.
- **Teknoloji:** Next.js 15.5 (App Router), React 19, TypeScript, Tailwind v4, Supabase (PostgreSQL + Auth + Storage + Realtime), Vercel (her PR'a önizleme, `main` → canlı), Gemini (yapay zekâ), Resend (e-posta).
- **Supabase'e benim yazma yetkim yok** (ücretsiz plan, rolüm sadece okuma). SQL'leri **Miraç** çalıştırıyor. SQL hazırlarsan dosya olarak `supabase/maintenance/` altına koy ve bana Miraç'a gönderebileceğim şekilde ne yaptığını ve beklenen sonucu yaz.

## Çalışma kuralları (lütfen uy)
1. **Her iş ayrı bir dalda ve ayrı bir PR'da.** `main`'e doğrudan push yok. PR açıklaması Türkçe olsun: Özet, Değişiklikler, Nasıl test edilir, Doğrulama.
2. **Birleştirmeden önce:** `npm run build` başarılı, `npx tsc --noEmit` 0 hata, `npm test` geçmeli. Vercel önizlemesi açılmalı. Birleştirmeyi ben onaylarım.
3. **Renkler:** Sabit hex renk (`bg-[#111B2E]`, `text-white` gibi) KULLANMA. Tema token'ları kullan: `bg-surface`, `bg-surface-raised`, `bg-surface-hover`, `border-line`, `text-fg`, `text-fg-1..6`. Renkli vurgu gerekirse `text-indigo-400 light:text-indigo-700` gibi `light:` karşılığını da ekle. Kontrol: `npm run audit:contrast`, `npm run audit:axe`. Site gece / gündüz / göz yormama temalarında ve yüksek kontrastta okunur olmalı.
4. **Erişilebilirlik:** Her buton/bağlantı ekran okuyucuyla anlaşılır olmalı (`aria-label`), klavyeyle kullanılabilmeli. 320px telefon genişliğinde yatay kaydırma olmamalı.
5. **Veri silme:** Veritabanından hiçbir şey benim onayım olmadan silinmez. Silme SQL'leri önce "sadece okuyan" bir listeleme sorgusuyla gelmeli ve güvenlik kontrolleri içermeli (bkz. `supabase/maintenance/08_sablon_konulari_sil.sql`).
6. **Gizli bilgi:** Şifre, API anahtarı, token koda yazılmaz. Repo herkese açık.
7. **Testler:** Birim testleri `app/__tests__/` (Vitest). Uçtan uca testler `tests/e2e/*.cjs` (Playwright + sahte Supabase):
   - `node tests/e2e/mock-supabase.cjs`
   - `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=test SUPABASE_SERVICE_ROLE_KEY=test npx next dev -p 3124`
   - `npm run test:e2e:auth` (ayrıca `:remember`, `:verify`, `:avatar`, `:readers`, `:prefs`)

## Şimdiye kadar yapılanlar (hepsi canlıda)
| PR | İçerik |
|---|---|
| #1 Paket 1 | Herkese açık hata ayıklama uçları kapatıldı; sahte isim/sayılar kaldırıldı; arama sayfası düzeni; boş sohbetler; silinen konuların görünmesi; ziyaretçi sayacı |
| #2 Paket 2 | Gece/gündüz/göz yormama/sistem temaları; sabit renkler token'lara taşındı; fontlar (Plus Jakarta Sans, Atkinson Hyperlegible); okuma fontu (Lexend, OpenDyslexic); yüksek kontrast; renk körlüğü filtreleri |
| #6 Paket 3 | Şifremi unuttum / şifre değiştirme (`/auth/confirm`), "oturumumu açık tut", e-posta doğrulama, profil fotoğrafı (EXIF silinir), "Bu konuyu şu an okuyanlar", `/tercihler` sayfası, hesap sayfaları tek tasarım (`components/auth/auth-card.tsx`) |
| #7 | Hızlı profil düğmeleri ikinci tıklamada kapanıyor (Muratcan'ın #5'inden) |
| #8 | Next.js 15.5.29, React 19.2.9 güvenlik güncellemesi (Muratcan'ın #3'ünden) |
| #9 | Sahte veri tespit SQL'leri; uydurma "@Topluluk Üyesi" etiketi → "Silinmiş kullanıcı" |
| #10 | Yapay zekâ uçlarına istek sınırı (`lib/rate-limit.ts`); `/api/ai/mention` giriş kontrolü; koda yazılı bot şifresi kaldırıldı |
| #11 | Şablon konu silme SQL'i düzeltmesi + teşhis sorgusu |

**Açık bırakılanlar:** Muratcan'ın (`muratcan-ates`) #3, #4, #5 PR'ları. **#3'ü birleştirme**: forumda kayıt, konu, mesaj ve profil düzenlemeyi kapatıyor ve 94 dosya siliyor; faydalı kısımları #8 ve #10 ile zaten alındı. Karar Miraç'ta.

## Miraç'ın perşembe yapacakları (bekleniyor, sen yapma)
Supabase SQL Editor'de:
- `09_bot_sifresini_degistir.sql` (**acil**): EngelsizAI bot hesabının (rolü moderator) şifresi eskiden kodda yazılıydı. Sonuçtaki `son_giris` doluysa biri kullanmış olabilir.
- `10_sablon_teshis.sql`, ardından `08_sablon_konulari_sil.sql`: Ana sayfadaki "… Kapsamında 2026-2027 Bilgilendirme ve Deneyim Paylaşımı" şablon konuları (7 Ekim, sabitlenmiş, 0 cevap) veritabanından siliniyor.
- E-posta şablonlarındaki bağlantılar (`SUPABASE_EMAIL_TEMPLATES.md`).
- `06_sahte_veri_detay.sql` (isteğe bağlı): 30 Ağustos toplu konuları, `deneme123` / `test123` hesapları, tek üyeli sohbetler.

Sonuçları bana gönderecek; geldiğinde yorumlamama yardım et.

## Sıradaki işler (bu sırayla öneriliyor)

### 1. GÜVENLİK: Herkes kendini admin yapabiliyor olabilir (önce bu)
`components/providers/auth-provider.tsx` (65 ve 83. satırlar civarı) ve `app/admin/layout.tsx`, `app/admin/page.tsx` yönetici kontrolünü `user.email === 'miracbirben@gmail.com'` ile yapıyor. Tarayıcı, Miraç'ın rolünü `supabase.from('profiles').update({ role: 'admin' })` ile değiştiriyor. Bu çalışıyorsa veritabanı kuralları (RLS) kullanıcının kendi `role` sütununu değiştirmesine izin veriyor demektir; o zaman herkes tarayıcı konsolundan kendini admin yapabilir.
- **a)** Sadece okuyan SQL (`11_profil_rol_kontrol.sql`): `profiles` tablosunun RLS politikalarını (`pg_policies`), sütun yetkilerini ve tetikleyicilerini listelesin.
- **b)** Düzeltme SQL'i (`12_rol_koruma.sql`): `role` (ve varsa `xp`, `level`) sütununun yalnızca `service_role` / `postgres` tarafından değiştirilebilmesini sağlayan bir `BEFORE UPDATE` tetikleyicisi. Miraç'ın mevcut admin rolü korunmalı. Tekrar çalıştırılabilir olsun.
- **c)** Kod: tarayıcıdan rol değiştiren satırları ve koda yazılı e-posta kontrolünü kaldır; yönetici kontrolü yalnızca sunucuda, `profiles.role` ile yapılsın.
- Test ekle.

### 2. Küçük düzeltmeler
- Telefonda sağ alttaki yüzen butonlar (Engelsiz AI, erişilebilirlik vb.) içeriğin üstüne biniyor.
- Konu fotoğraflarındaki (`components/forum/topic-editor.tsx`) konum/EXIF bilgisi silinmiyor. Profil fotoğrafında nasıl yapıldıysa (`lib/avatar-image.ts`) aynısını uygula.

### 3. Yol haritası Faz 3 (veritabanı gerektirmeyenler)
- **3.5 Alıntılama:** Alıntı butonu `[QUOTE="isim"]…[/QUOTE]` yazıyor ama bu düz metin olarak görünüyor; düzgün bir alıntı kutusu olarak göster (ekran okuyucu için `<blockquote>`).
- **3.3 Mesaj bildirimleri:** Mesaj bildirimleri normal bildirim panelinden ayrı görünsün (`notification-center.tsx`).
- **3.4 "Bunu da merak edebilirsiniz":** Konu sayfasının altında aynı kategoriden ve benzer başlıklı konular.

### 4. KVKK (2.6)
Aydınlatma metni sayfası ve "verilerimi indir" (kullanıcının kendi profil, konu, yorum ve mesajlarını JSON olarak indirmesi). Hesap silme talebi veritabanı gerektirebilir.

### 5. RAG robotu (5.2 + 5.3)
Sitedeki "Engelsiz AI" (`/api/copilot`, Gemini) şu an hiçbir kaynağa bakmadan cevap veriyor; ÖTV, emeklilik, rapor oranı gibi konularda uydurma riski var. Hedef: yalnızca güvenilir kaynaklardan (mevzuat ve sitenin rehber/hesaplayıcı sayfaları) cevap veren, her cevabın altında "Kaynak → Kaynağa git" gösteren, kaynak yoksa "bilmiyorum" diyen bir robot. Supabase pgvector + Gemini embedding. Konu sayfasında "Yapay zekâya sorun" butonu.
**Başlamadan önce benim kararımı sor:** (1) hangi kaynaklar (öneri: önce yalnızca resmî mevzuat + sitenin kendi sayfaları; forum yazıları sonra), (2) hangi mevzuatlar (ÖTV muafiyeti, engelli emekliliği, engelli aylığı, evde bakım, sağlık kurulu raporu yönetmeliği…), (3) robot nerede dursun.

### Veritabanı gerektirdiği için Miraç'la birlikte yapılacaklar
Sesli mesaj ve yazıya çevirme (3.1, 3.2), kullanıcıların topluluk açması (4.1), sahte verilerin silinmesi.

## Benim yerimde bilmen gerekenler
- Ben teknik değilim. Bir şey yapmadan önce ne yapacağını 2-3 cümleyle açıkla, bitince ne değiştiğini ve neyi denemem gerektiğini söyle.
- Miraç'a gönderilecek şeyleri (SQL, açıklama) kolay kopyalanır şekilde hazırla.
- İlk iş olarak 1. maddeyle (admin rolü güvenliği) başlamanı istiyorum. Önce ne bulduğunu bana anlat.
