# EngelsizForum — frontend yenileme ve kalite ilerlemesi

**Başlangıç:** 31 Aralık 2026, 23:49 (Türkiye saati)  
**Güncellenen çalışma süresi:** 4 Ocak 2027 Pazartesi, 13:00'e kadar  
**Son doğrulama:** 1 Ocak 2027, 13:43 (Türkiye saati; V55 READY)

Bu çalışma yalnızca **Preview** dalında yürütülüyor. Üretim, ana dal ve Supabase şeması, verileri, depolama ve yetkilendirme ayarları değiştirilmedi.

## Ayrıntılı raporlar

- [Sayfa bazlı inceleme ve sürüm notları](frontend-route-audit.md)
- [48 sayfa şablonunun V40 son yeniden denetimi](frontend-full-matrix-v40.md)
- [182 oturumlu rol/durumun görünür kontrol envanteri](frontend-signed-in-control-inventory-v40.md)
- [V28.2 önceki temel matris](frontend-full-matrix-baseline-v28-2.md)
- [Görünen sayfa ve kontrol envanteri](frontend-visible-control-inventory.md)

48 kaynak şablonundan 44'ü sabit, 4'ü dinamik. Gerçek içerik URL'lerinin toplamı ve benzersiz özellik sayısı doğrulanmadığından 300+ sayfa veya 800–900 özellik tamamlanmış olarak sunulmuyor. Testlerde sentetik içerik ve kullanıcı durumları kullanılıyor. Otomatik kontroller tek başına tam WCAG uygunluğu veya tüm gerçek kullanıcı işlemlerinin çalıştığı anlamına gelmez.

## Son doğrulanmış önizlemeler

| Sürüm | Sonuç | Önizleme |
|---|---|---|
| V29 | Ana sayfa kategori ve gezinme hedefleri; 394 kontrol | [Ana sayfa](https://engelsizforumtest-qh9jykoc7-mrcbrbn5361s-projects.vercel.app/) |
| V29b | WebMCP altı sekme; 648 matris + 64 regresyon, 148 birim | [WebMCP](https://engelsizforumtest-ngxpli1x4-mrcbrbn5361s-projects.vercel.app/webmcp) |
| V29c | Forum okuma genişliği ve sayaçlar; 882 matris + 26 keşif regresyonu, 148 birim | [Tartışmalar](https://engelsizforumtest-p2lux4110-mrcbrbn5361s-projects.vercel.app/discussions) |
| V30 | Geliştirici merkezi kayıt durumları ve yedi sekme; 756 matris, 20 kayıt, 104 regresyon, 148 birim | [Geliştirici merkezi](https://engelsizforumtest-9h2o9pc7t-mrcbrbn5361s-projects.vercel.app/developers) |
| V31a | Asistan hesap sınırları, ses ve dikte iptali; 94 sentetik, 148 birim | [Asistan önizlemesi](https://engelsizforumtest-5svc9cnxl-mrcbrbn5361s-projects.vercel.app/) |
| V31b | Mobil gezinme, rota konumu ve yönetici başlığı; 232 arayüz kontrolü, 163 birim | [Gezinme önizlemesi](https://engelsizforumtest-7h1kp5iav-mrcbrbn5361s-projects.vercel.app/) |
| V32 | Yedi hesaplayıcı ve bölüm bağlantıları; 840 matris, 252 regresyon, 632 bölüm/odak, 163 birim | [Hesaplama merkezi](https://engelsizforumtest-qmpnmwspt-mrcbrbn5361s-projects.vercel.app/hesaplama) |

| V33 | Eksik/gerçek sıfır istatistikleri, yeniden deneme, forum keşfi; 288 matris, 980 regresyon, 163 birim | [Forum önizlemesi](https://engelsizforumtest-btaw0t7e7-mrcbrbn5361s-projects.vercel.app/) |

| V34 | Özgün marka, PWA ve iki dilde metadata; 243 marka, 90 metadata, 163 birim | [Marka önizlemesi](https://engelsizforumtest-6vyee7iri-mrcbrbn5361s-projects.vercel.app/brand) |

| V35 | Yönetim erişim uyarıları ve oturum sınırı; 1.728 arayüz, 163 birim | [Yönetim önizlemesi](https://engelsizforumtest-8rbty82yr-mrcbrbn5361s-projects.vercel.app/admin) |

| V36 | Giriş/kayıt dönüş hedefi, politika bağlantıları; 180 arayüz, 163 birim | [Kayıt önizlemesi](https://engelsizforumtest-i4zlhajwc-mrcbrbn5361s-projects.vercel.app/register) |

| V36b | Erişilebilirlik bölüm odağı, doğru kart hedefi; 394 yeni arayüz, 163 birim | [Erişilebilirlik önizlemesi](https://engelsizforumtest-cgauv85x0-mrcbrbn5361s-projects.vercel.app/accessibility) |

| V37 | Konu okuyucu görünümü, dil sözleşmesi; 156 arayüz, 1.312 mesaj eşleşmesi, 163 birim | [Tartışma önizlemesi](https://engelsizforumtest-ch6dzk5b7-mrcbrbn5361s-projects.vercel.app/discussions) |

| V38 | Geliştirici giriş düğmesi, kod ve widget regresyonu; 514 arayüz, 175 birim | [Geliştirici önizlemesi](https://engelsizforumtest-54whljovf-mrcbrbn5361s-projects.vercel.app/developers) |

| V39 | Yönetim/moderasyon güncel veri ve hata ekranı; 190 arayüz, 175 birim | [Yönetim önizlemesi](https://engelsizforumtest-pvh3kgdkq-mrcbrbn5361s-projects.vercel.app/admin) |

| V40 | Özel mesaj hesap sınırı ve çalışma alanı; 168 arayüz, 175 birim | [Özel mesaj önizlemesi](https://engelsizforumtest-lzsyzwz40-mrcbrbn5361s-projects.vercel.app/messages) |

| V41 | Geliştirici dokümantasyonu, örnek kod ve mobil yeniden akış; 758 arayüz, 184 birim | [Geliştirici önizlemesi](https://engelsizforumtest-e0w2fjtaf-mrcbrbn5361s-projects.vercel.app/developers) |

| V42 | Emeklilik doğrulama bekleyen görünüm ve model dili; 1.488 arayüz, 184 birim | [Emeklilik önizlemesi](https://engelsizforumtest-jj8mb3zmk-mrcbrbn5361s-projects.vercel.app/hesaplama/erken-emeklilik) |

| V43 | Kompakt yönetim üst menüsü; 214 arayüz, 184 birim | [Yönetim önizlemesi](https://engelsizforumtest-kdi84bmgr-mrcbrbn5361s-projects.vercel.app/admin) |

| V44 | Eski hesaplayıcı adresleri ve MCP mevzuat uyarısı; 1.052 arayüz, 184 birim | [MCP önizlemesi](https://engelsizforumtest-o7sa063um-mrcbrbn5361s-projects.vercel.app/webmcp) |

| V45 | Dar ekran üst menü metni ve erişilebilirlik kontrollerinin gruplanması; 748 arayüz, 184 birim | [Üst menü önizlemesi](https://engelsizforumtest-ljq6arskt-mrcbrbn5361s-projects.vercel.app/) |

| V46 | Hesap geçişinde ortak menü ve önceki profil ayrıştırması; 814 arayüz, 190 birim | [Hesap görünümü önizlemesi](https://engelsizforumtest-pjey4pss2-mrcbrbn5361s-projects.vercel.app/) |

| V47 | Tartışma taslağı ve rol görünümü ayrımı; 326 arayüz, 190 birim | [Tartışma önizlemesi](https://engelsizforumtest-8fsufb8e8-mrcbrbn5361s-projects.vercel.app/discussions/new) |

| V48 | Hesaplayıcı menüsü ve 8 sayfanın SEO/metaveri dili; 1.062 arayüz, 190 birim | [Hesaplama önizlemesi](https://engelsizforumtest-p9r39zkn0-mrcbrbn5361s-projects.vercel.app/hesaplama) |

| V49 | Görünen etiket ile erişilebilir ad uyumu; 1.194 arayüz, 190 birim | [Erişilebilirlik önizlemesi](https://engelsizforumtest-by4apchsv-mrcbrbn5361s-projects.vercel.app/) |

| V50 | MCP kataloğu ve geliştirici kontrol geometrisi; 3.614 arayüz, 194 birim | [MCP önizlemesi](https://engelsizforumtest-3h6yocmu6-mrcbrbn5361s-projects.vercel.app/webmcp) |

| V51 | 25 özel gün temelli kaynaklı iki dilli takvim, marka örneği; 4.268 arayüz, 198 birim | [Farkındalık takvimi önizlemesi](https://engelsizforumtest-24sjycc1z-mrcbrbn5361s-projects.vercel.app/) |

| V52 | DM tablet, footer sınırı, erişilebilir seçenekler ve takvim içeriğe geç; 908 arayüz, 198 birim | [DM önizlemesi](https://engelsizforumtest-nisahq7ci-mrcbrbn5361s-projects.vercel.app/messages) |
| V53 | Widget paleti, iki dil, dört konum ve bağımsız gerçek önizleme; 1.454 arayüz, 199 birim | [Widget önizlemesi](https://engelsizforumtest-rho99icjk-mrcbrbn5361s-projects.vercel.app/developers) |
| V54 | Açık tercihe dayalı kredi harcamayan kişisel gündem, profil ve MCP uyarısı; 670 arayüz, 203 birim | [Kişisel gündem tercihleri](https://engelsizforumtest-oupdmey9l-mrcbrbn5361s-projects.vercel.app/tercihler#personal-feed) |
| V55 | OAuth izin ve hata ekranı dar reflow, 984 gözlem + 246 tekrar, 203 birim | [OAuth önizlemesi](https://engelsizforumtest-qs6774rev-mrcbrbn5361s-projects.vercel.app/oauth/authorize) |

| V56 | WebMCP/footer ve geliştirici belge dili; 1.128 hedefli arayüz, 8.736 rol ekran ölçümü, 203 birim | [WebMCP önizlemesi](https://engelsizforumtest-1tjaqwiu7-mrcbrbn5361s-projects.vercel.app/webmcp) |

| V57 | İç içe alıntı, taslak, sesli okuma sırası ve azaltılmış hareket; 384 hedefli arayüz + 12 axe, 210 birim | [Alıntı ve tartışma önizlemesi](https://engelsizforumtest-ezpw8sn47-mrcbrbn5361s-projects.vercel.app/discussions) |


| V58 | Yeni sorgu olmadan ilgili okunan tartışmalar, geçici kullanıcı kapsamlı bellek; 192 arayüz, 217 birim | [Tartışma önizlemesi](https://engelsizforumtest-1bc49cfr4-mrcbrbn5361s-projects.vercel.app/discussions) |

Bağlantısı verilen tamamlanmış satırların GitHub Preview commit'i ve Vercel READY durumu eşleştirildi. Ayrı test takımları bazı ölçümleri tekrar edebilir; bunlar benzersiz özellik sayısı değildir.

| V59 | Ana forum kategori başlıkları ve sayaçların erişilebilir adları; 108 hedefli kontrol, 12 axe, 217 birim | [Ana forum Preview](https://engelsizforumtest-hbpykl4ky-mrcbrbn5361s-projects.vercel.app/) |

| V60 | Yedi hesaplayıcıda sonuç duyurusu ve geçerli giriş, 420 hedefli gözlem + 42 axe, 217 birim | [Hesaplama Preview](https://engelsizforumtest-3hlco01sa-mrcbrbn5361s-projects.vercel.app/hesaplama) |

| V61 | Tek erişilebilir rota duyurusu ve %200 navbar reflow; 14 geçiş, 288 navbar, 168 renk/geçiş, 217 birim | [V61 Preview](https://engelsizforumtest-i5j90n3lr-mrcbrbn5361s-projects.vercel.app/) |

## V40 yeniden denetimi

576/576 anonim durum, 4.608/4.608 ekran ölçüsü ve 576/576 otomatik erişilebilirlik taraması; bu matriste otomatik ihlal, taşma, isimsiz kontrol veya yanlış yönlendirme gözlenmedi. Üç rolde 182 oturumlu görünüm, 2.190 durum bazlı kontrol gözlemi (benzersiz özellik sayısı değil); 182 TR ekran görüntüsü alındı. 244 kaynak içi sabit bağlantı gözleminde çözümlenmeyen rota yok.

## Şu anki odak

- V51 25 özel gün takvimi READY. V52 DM/tablet/footer ve erişilebilirlik düzeltmeleri READY. V53 widget gerçek önizleme ve palet düzeni READY. V54 kullanıcı seçimine dayalı kişisel gündem READY. V55 OAuth READY. V56 READY; üç rolün tam matrisinde 1.092 durum/8.736 ekran ölçümü temiz; gerçek sayfa bağlantıları ve sonraki PR #19 iyileştirmeleri sırada.
- Hesaplayıcılardaki örnek değerler ile kullanıcının kendi verisine dayalı tahmini sonuç arasındaki ayrım.
- Eksik istatistikleri sıfır veya güncel veri gibi göstermeyen durum ekranları.
- Mevcut marka dosyaları, PWA simgeleri ve doğrulanabilir arama motoru açıklamaları.
- Oturumlu yönetim, geliştirici, mesaj, profil ve OAuth arayüzlerinin sentetik genişletilmiş testi.
- Sayfa bağlantıları, bölüm bağlantıları ve tema korumalı geçişler; eksik kalan durumların tekrar taranması.

**Supabase aşaması ayrı onay gerektirir.** Gerçek rol verme yetkisi, mesaj okundu sayacı, özel ses depolama, canlı OAuth/AI sağlayıcı işlemleri ve güncel mevzuat tutarları bu frontend çalışmasıyla doğrulanmadı veya değiştirilmedi.

| V62 | 2027 ÖTV resmî fiyat referansı / 2026 tarihsel model ayrımı, 48 sınır gözlemi, 315 bağlantı geçiş gözlemi (tekrar dahil), 217 birim | [V62 Preview](https://engelsizforumtest-8flaf7cpo-mrcbrbn5361s-projects.vercel.app/hesaplama/otv) |

| V63 | Balthazard doğrudan keşif, TR/EN tam sosyal metadata, 238 birim, 8 keşif + 22 gerçek metadata kontrolü | Preview doğrulaması bekleniyor |
