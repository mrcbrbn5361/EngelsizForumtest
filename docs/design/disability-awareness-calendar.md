# EngelsizForum — farkındalık takvimi / awareness calendar

Veri inceleme tarihi / data reviewed: **2027-01-01**.

## Davranış / behaviour

- Yalnızca seçilmiş, kaynağı doğrulanmış farkındalık günlerinde tüm ziyaretçilere görünür; günün İstanbul sivil saati kullanılır. Normal günlerde kart yer kaplamaz.
- Sabit günler, ayın n'inci haftanın günü, ayın son günü (artık yıl dahil) ve tarih aralığı desteklenir. Aynı tarihteki bütün bildiriler gösterilir.
- Türkçe ve İngilizce özgün, hak temelli metinler. Dünya ve Türkiye göstergeleri ayrı; kaynak, kapsam ve veri yılı / yayın tarihi görünür. Veri yoksa sıfır, tahmin veya başka bir engel grubunun sayısı kullanılmaz.
- Sunucuda sayfa isteğinin tarihiyle ilk görünüm hesaplanır; istemci mevcut günü dakika sınırında ve sekme geri geldiğinde yeniden kontrol eder. Bu bir arayüz bileşenidir: bildirim göndermez, gönderi oluşturmaz, kişisel veri kullanmaz ve Supabase/harici veri API'si çağırmaz. Normal site gezinmesi ve mevcut görünüm seçenekleri korunur.
- The calendar is a curated, extensible set of verified observances, not a claim that every disability-related campaign worldwide has been catalogued. UN/WHO, international organisations, Türkiye official sources, and community-led days are distinguished through the linked date source.
- Counts represent different definitions: population estimates, health conditions, registered health-board reports, survey percentages and service needs are **not** interchangeable. They must not be summed, compared as denominators or extrapolated to a national population without appropriate evidence.

## Kaynaklı günler / sourced observances

The canonical bilingual list, rules, source URLs, reference metadata and wording live in `lib/disability-observances.ts`. For example, on 4 January the WHO 2019 vision estimate is explicitly described as republished in February 2026, not a count of blind people or Braille users. The Türkiye Ministry's 12 January 2026 release reports 209,180 people with visual disabilities in the registry, with no extract date stated. The 2025 TurkStat survey of people aged 15+ separately reports 2.6% with vision problems and 2.5% with hearing problems. No multiplication by all-age population is performed. The Ministry report received by Parliament on 25 July 2025 provides 4,456,701 records based on health-board reports; neither the exact extract date nor a count of the entire living population is stated. The earlier 2023 living-registry figure therefore is not conflated with this measure.

- 4 January: UN World Braille Day
- 7–14 January: White Cane Awareness Week (Türkiye)
- Second Monday of February: International Epilepsy Day
- Last day of February: Rare Disease Day
- 1 March: International Wheelchair Day
- 3 March: WHO World Hearing Day
- 21 March: UN World Down Syndrome Day
- 2 April: UN World Autism Awareness Day
- 10–16 May: Türkiye Disability Awareness Week
- 16 May: Türkiye National Accessibility Day ([Official Gazette, Circular 2025/8](https://www.resmigazete.gov.tr/eskiler/2025/05/20250516-22.htm); also falls within the week)
- Third Thursday of May: Global Accessibility Awareness Day
- 30 May: World MS Day
- 13 June: UN International Albinism Awareness Day
- 27 June: UN International Day of Deafblindness
- 5 September: World Spinal Cord Injury Day
- 7 September: UN World Duchenne Awareness Day
- 21 September: World Alzheimer's Day
- 23 September: UN International Day of Sign Languages
- 6 October: World Cerebral Palsy Day
- 8 October: International Dyslexia Awareness Day
- 10 October: World Mental Health Day
- Second Thursday of October: World Sight Day
- 22 October: International Stuttering Awareness Day
- 25 October: World Spina Bifida and Hydrocephalus Day
- 3 December: UN International Day of Persons with Disabilities

### Updating the evidence

Review linked primary publications, record the true source publication date and reference period where stated, retain scope, and leave unknown figures unavailable. Some community-led events have campaign estimates rather than population censuses; those estimates are explicitly described. Source dates are not automatically advanced to the current calendar year. The calendar rule recurs independently of the statistical reference date. Do not add health advice, identify users by disability, or modify backend data in this frontend feature.
