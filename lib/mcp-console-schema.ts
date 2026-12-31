// Frontend schema snapshot of the existing MCP tool definitions. Used for input validation, not execution.
export interface MCPParameter { type:string; description?:string; items?:{type:string}; enum?:string[] }
export interface MCPToolSchema {name:string;description:string;inputSchema:{type:string;properties?:Record<string,MCPParameter>;required?:string[]}}
export const MCP_CONSOLE_SCHEMAS: MCPToolSchema[] = [
  {
    name: 'engelsiz_harita_location_finder',
    description: 'Engelsiz Harita Projesi: Türkiye genelinde tekerlekli sandalye rampası, engelli tuvaleti, şarj istasyonu ve erişilebilir kamu/özel mekanları arar.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'İl veya ilçe adı (ör. İstanbul, Kadıköy, Ankara, İzmir)' },
        facilityType: { type: 'string', description: 'Tesis türü: rampa_asansor | sarj_istasyonu | engelli_wc | engelsiz_park | toplu_tasima' },
      },
    },
  },
  {
    name: 'engelsiz_kariyer_job_search',
    description: 'Engelsiz Kariyer & İŞKUR Projesi: Engelli bireylere özel iş ilanları, EKPSS kamu kontenjanları, uzaktan çalışma ve girişimcilik hibelerini sorgular.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Sektör veya pozisyon (ör. Yazılım, Büro Memuru, Müşteri Hizmetleri, EKPSS)' },
        city: { type: 'string', description: 'Şehir veya uzaktan çalışma tercihi' },
      },
    },
  },
  {
    name: 'engelsiz_egitim_burs_rehberi',
    description: 'Engelsiz Eğitim Projesi: Engelli öğrencilere yönelik burslar, Braille/sesli kitap kütüphaneleri, YÖK engelsiz üniversite destekleri ve materyal yardımlarını sunar.',
    inputSchema: {
      type: 'object',
      properties: {
        educationLevel: { type: 'string', description: 'Eğitim seviyesi: ilkokul_ortaokul | lise | lisans | yuksek_lisans' },
      },
    },
  },
  {
    name: 'engelsiz_sanat_etkinlik_rehberi',
    description: 'Engelsiz Sanat & Kültür Projesi: Sesli betimlemeli tiyatro/sinema, işaret dili müze turları, engelsiz spor kulüpleri ve kültür etkinliklerini listeler.',
    inputSchema: {
      type: 'object',
      properties: {
        eventCategory: { type: 'string', description: 'Etkinlik türü: tiyatro_sinema | muze_sergi | spor | konser' },
      },
    },
  },
  {
    name: 'engelsiz_teknoloji_hardware_finder',
    description: 'Engelsiz Yardımcı Teknoloji Projesi: Görme, işitme ve ortopedik engel gruplarına özel en yeni teknolojileri ve SGK SUT geri ödeme tutarlarını sorgular.',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Teknoloji kategorisi: gorme | isitme | ortopedik | akilli_ev' },
      },
    },
  },
  {
    name: 'engelsizforum_live_disability_news',
    description: 'Türkiye ve dünyadaki en güncel engelli haberlerini, Resmi Gazete Kararlarını, ÖTV 2026 düzenlemelerini, Aile Bakanlığı ve SGK duyurularını, medikal teknoloji ve erişilebilirlik gelişmelerini canlı arar ve özetler.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Haber konusu veya arama terimi (ör. ÖTV 2026 kararları, Resmi Gazete engelli kararları, EKPSS 2026, SGK protez ödemeleri, Evde bakım zammı)',
        },
        scope: {
          type: 'string',
          description: 'Arama kapsamı: turkiye | global | resmi_gazete | teknoloji',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'engelsizforum_web_search',
    description: 'İnternet üzerindeki tüm engelli hakları, erişilebilirlik, tıbbi tedavi, yasal mevzuat ve haber kaynaklarında canlı web araması yapar.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'İnternette canlı aranacak sorgu metni',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'engelsizforum_search',
    description: 'EngelsizForum üzerindeki konuları, mevzuatı, ÖTV 2026 şartlarını ve sağlık raporu rehberlerini arar.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Aranacak kelime veya konu (ör. ÖTV 2026, EKPSS, Balthazard, Erken Emeklilik)',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'engelsizforum_balthazard_calc',
    description: 'Birden fazla engel oranını Balthazard formülü ile birleştirerek net toplam engel oranını ve yasal haklarını hesaplar.',
    inputSchema: {
      type: 'object',
      properties: {
        rates: {
          type: 'array',
          items: { type: 'number' },
          description: 'Engel oranları dizisi (ör. [40, 20, 10])',
        },
      },
      required: ['rates'],
    },
  },
  {
    name: 'engelsizforum_disability_rights_guide',
    description: 'Rapor oranına (%40, %70, %90+ vb.), engel grubuna veya yaşa göre Türkiye genelinde engelli bireylere tanınan tüm yasal hakları (ÖTV, Emeklilik, Evde Bakım, İndirimler) rehber olarak sunar.',
    inputSchema: {
      type: 'object',
      properties: {
        reportPercentage: {
          type: 'number',
          description: 'Sağlık kurulu raporundaki engel oranı yüzdesi (ör. 40, 70, 90)',
        },
        disabilityType: {
          type: 'string',
          description: 'Engel grubu (ör. Ortopedik, Görme, İşitme, Zihinsel, Otizm, Kronik)',
        },
        insuranceStartDate: {
          type: 'string',
          description: 'SGK/Bağkur sigorta başlangıç yılı (ör. 2008 öncesi / sonrası)',
        },
      },
      required: ['reportPercentage'],
    },
  },
  {
    name: 'engelsizforum_legislation_lookup',
    description: 'Türkiye Cumhuriyeti Resmi Gazete ve kanunlarındaki engelli hakları mevzuatını (ÖTV Kanunu, Gelir Vergisi Kanunu, 5378 Sayılı Engelliler Hakkında Kanun, ÇÖZGER) madde madde sorgular.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Mevzuat kategorisi: otv_2026 | emeklilik | evde_bakim | ekpss | ram_egitim | saglik_raporu | cozger',
        },
      },
      required: ['category'],
    },
  },
  {
    name: 'engelsizforum_ram_special_education_info',
    description: 'Rehberlik ve Araştırma Merkezi (RAM) süreçleri, ÇÖZGER özel gereksinim raporu dereceleri, Destek Eğitim Ödeneği ve özel eğitim burs haklarını detaylandırır.',
    inputSchema: {
      type: 'object',
      properties: {
        diagnosis: {
          type: 'string',
          description: 'Özel gereksinim/tanı grubu (ör. Otizm Spektrum, Özgül Öğrenme Güçlüğü, İşitme Kaybı, Down Sendromu)',
        },
      },
    },
  },
  {
    name: 'engelsizforum_accessibility_toggle',
    description: 'EngelsizForum WCAG 2.1 AAA erişilebilirlik tercihlerini (yüksek kontrast, disleksi fontu vb.) değiştirir.',
    inputSchema: {
      type: 'object',
      properties: {
        feature: {
          type: 'string',
          description: 'Değiştirilecek özellik: highContrast | dyslexicFont | bionicReading',
        },
        enabled: {
          type: 'boolean',
          description: 'Özelliğin aktif (true) veya pasif (false) olma durumu',
        },
      },
      required: ['feature', 'enabled'],
    },
  },
  {
    name: 'engelsizforum_get_categories',
    description: 'EngelsizForum\'daki 5 ana kategori ve 20 alt kategoriyi listeler.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'engelsizforum_cozger_calculator',
    description: '18 yaş altı engelli bireyler (çocuklar) için ÇÖZGER özel gereksinim rapor katsayısı, engel yüzdesi karşılığı ve eğitim/sosyal hakları hesaplar.',
    inputSchema: {
      type: 'object',
      properties: {
        degree: {
          type: 'string',
          description: 'ÇÖZGER derecesi: ozellikel_gereksinimi_var (%40-49) | hafif (%50-59) | orta (%60-69) | agir (%70-79) | cok_agir (%80-89) | belirgin (%90+)',
        },
      },
      required: ['degree'],
    },
  },
  {
    name: 'engelsizforum_accessibility_checker',
    description: 'Bir web sitesinin, belgenin veya uygulamanın WCAG 2.1 AAA ve TS 13298 dijital erişilebilirlik standartlarına uygunluğunu analiz eder, hata ve çözüm raporu sunar.',
    inputSchema: {
      type: 'object',
      properties: {
        urlOrContent: {
          type: 'string',
          description: 'Analiz edilecek web sitesi adresi (URL) veya HTML/UI kod içeriği',
        },
        targetLevel: {
          type: 'string',
          description: 'Hedef erişilebilirlik seviyesi: WCAG_A | WCAG_AA | WCAG_AAA | TS_13298',
        },
      },
      required: ['urlOrContent'],
    },
  },
  {
    name: 'engelsizforum_assistive_tech_finder',
    description: 'Engel grubuna (Görme, İşitme, Ortopedik, Zihinsel) veya özel ihtiyaca göre en uygun yardımcı teknolojileri, ekran okuyucuları, Braille donanımlarını ve medikal çözümleri önerir.',
    inputSchema: {
      type: 'object',
      properties: {
        disabilityCategory: {
          type: 'string',
          description: 'Engel kategorisi: gorme | isitme | ortopedik | zihinsel | konuskam',
        },
        userGoal: {
          type: 'string',
          description: 'Kullanıcının hedefi veya kullanım alanı (ör. Bilgisayar kullanımı, Okul eğitimi, Akıllı ev otomasyonu, Bireysel ulaşım)',
        },
      },
      required: ['disabilityCategory'],
    },
  },
  {
    name: 'engelsizforum_tax_discount_calc',
    description: '193 Sayılı Gelir Vergisi Kanunu 31. maddesine göre engelli çalışan veya bakmakla yükümlü olduğu engelli yakını olan çalışan için 2026 yılı vergi indirimi ve net maaş artış tutarını hesaplar.',
    inputSchema: {
      type: 'object',
      properties: {
        degree: {
          type: 'number',
          description: 'Vergi indirimi derecesi: 1 (1. Derece - %80+), 2 (2. Derece - %60-79), 3 (3. Derece - %40-59)',
        },
        grossSalary: {
          type: 'number',
          description: 'Aylık brüt maaş tutarı (TL)',
        },
      },
      required: ['degree'],
    },
  },
  {
    name: 'engelsizforum_sgk_prosthesis_coverage',
    description: 'SGK Sağlık Uygulama Tebliği (SUT) kapsamında tekerlekli sandalye, işitme cihazı, biyonik protez, hasta yatağı ve solunum cihazlarının devlet katkısı ödeme tutarlarını sorgular.',
    inputSchema: {
      type: 'object',
      properties: {
        equipmentType: {
          type: 'string',
          description: 'Medikal cihaz/protez türü (ör. tekerlekli_sandalye, akulu_sandalye, isitme_cihazi, myoelektrik_protez, hasta_yatagi)',
        },
      },
      required: ['equipmentType'],
    },
  },
  {
    name: 'engelsizforum_home_care_allowance_calc',
    description: 'Evde Bakım Yardımı ve 2022 Sayılı Engelli Aylığı için hane halkı kişi başı gelir sınırını hesaplar ve hak sahipliği durumunu değerlendirir.',
    inputSchema: {
      type: 'object',
      properties: {
        householdCount: {
          type: 'number',
          description: 'Aynı evde yaşayan (hane içi) toplam birey sayısı',
        },
        totalHouseholdIncome: {
          type: 'number',
          description: 'Hane içi toplam aylık net gelir (TL)',
        },
        disabilityPercentage: {
          type: 'number',
          description: 'Engelli bireyin sağlık rapor oranı (%) veya Tam Bağımlı durumu',
        },
      },
      required: ['householdCount', 'totalHouseholdIncome'],
    },
  },
  {
    name: 'engelsizforum_wheelchair_ramp_standards',
    description: 'TS 9111 ve ISO 21542 binalarda erişilebilirlik standartlarına göre engelli rampası eğimi, yüksekliği, sahanlık ölçüsü, kapı net genişliği ve asansör standartlarını hesaplar.',
    inputSchema: {
      type: 'object',
      properties: {
        heightDifferenceCm: {
          type: 'number',
          description: 'Aşılması gereken kod/yükseklik farkı (santimetre cinsinden, ör. 50 cm, 100 cm)',
        },
      },
      required: ['heightDifferenceCm'],
    },
  },
  {
    name: 'engelsizforum_general_legislation_lookup',
    description: 'Tüm vatandaşlar için İş Kanunu (kıdem, ihbar, yıllık izin), Türk Ceza Kanunu (TCK), Borçlar Kanunu, Tüketici Hakları ve Trafik mevzuatını maddeleriyle sorgular.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Mevzuat kategorisi: is_kanunu | tüketici_haklari | borclar_kanunu | tck | trafik_mevzuati | genel_hukuk',
        },
      },
      required: ['category'],
    },
  },
  {
    name: 'engelsizforum_text_summarizer_ai',
    description: 'Uzun metinleri, raporları, makaleleri veya resmi belgeleri anlaşılır şekilde özetler, anahtar maddeleri ve aksiyon adımlarını çıkarır.',
    inputSchema: {
      type: 'object',
      properties: {
        text: {
          type: 'string',
          description: 'Özetlenecek uzun metin, haber veya belge içeriği',
        },
        maxLength: {
          type: 'string',
          description: 'Özet türü: kisa_ozet | detayli_analiz | aksiyon_maddeleri',
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'engelsizforum_fact_checker_ai',
    description: 'Sosyal medyada veya haberlerde çıkan iddiaların, istatistiklerin ve duyuruların doğruluğunu canlı internet araştırması (Resmi Gazete, Teyit.org, Bakanlıklar) ile doğrular.',
    inputSchema: {
      type: 'object',
      properties: {
        claim: {
          type: 'string',
          description: 'Doğrulanacak iddia, haber başlığı veya bilgi metni',
        },
      },
      required: ['claim'],
    },
  },
  {
    name: 'engelsizforum_general_tax_salary_calc',
    description: 'Tüm çalışanlar (Özel sektör & Kamu) için Net-Brüt maaş dönüşümü, Kıdem Tazminatı, İhbar Tazminatı, Yıllık İzin Ücreti ve Emeklilik Prim hesabı yapar.',
    inputSchema: {
      type: 'object',
      properties: {
        grossSalary: {
          type: 'number',
          description: 'Aylık brüt maaş tutarı (TL)',
        },
        workingYears: {
          type: 'number',
          description: 'İşyerindeki toplam çalışma süresi (Yıl)',
        },
        calcType: {
          type: 'string',
          description: 'Hesaplama türü: kidem_ihbar | net_brut | emeklilik_primi',
        },
      },
      required: ['grossSalary'],
    },
  },
  {
    name: 'engelsizforum_universal_ergonomics_checker',
    description: 'Ofis ve ev çalışma ortamları için ekran mesafesi, sandalye yüksekliği, duruş (postür), göz sağlığı, mola süreleri ve genel yaşam kalitesi tavsiyeleri sunar.',
    inputSchema: {
      type: 'object',
      properties: {
        workType: {
          type: 'string',
          description: 'Çalışma türü: masabasi_bilgisayar | ayakta_calisma | mobil_tablet | evden_remote',
        },
        symptoms: {
          type: 'string',
          description: 'Varsa yaşanan şikayetler (ör. Boyun ağrısı, Bel ağrısı, Göz yorgunluğu, Bilek ağrısı)',
        },
      },
      required: ['workType'],
    },
  },
  {
    name: 'engelsizforum_emergency_disaster_info',
    description: 'AFAD, Deprem, Yangın, Sel, İlkyardım ve Afet Acil Durum Rehberi; acil toplanma alanı ve afet çantası hazırlama bilgilerini sunar.',
    inputSchema: {
      type: 'object',
      properties: {
        disasterType: {
          type: 'string',
          description: 'Afet türü: deprem | yangin | sel | ilkyardim | toplanma_alani',
        },
      },
      required: ['disasterType'],
    },
  },
  {
    name: 'engelsizforum_turkiye_gov_guide',
    description: 'e-Devlet kapısı, MHRS Hastane Randevusu, CİMER Şikayet/Talep, İŞKUR İş Başvurusu ve NVİ Nüfus Hizmetleri kullanım adımlarını rehber olarak sunar.',
    inputSchema: {
      type: 'object',
      properties: {
        serviceName: {
          type: 'string',
          description: 'Kamu hizmeti adı: edevlet | mhrs | cimer | iskur | nvi_pasaport_ehliyet',
        },
      },
      required: ['serviceName'],
    },
  },
  {
    name: 'engelsizforum_career_cv_advisor',
    description: 'Özgeçmiş (CV) hazırlama, LinkedIn profil optimizasyonu, İş mülakatı simülasyonu ve kariyer geliştirme tavsiyeleri verir.',
    inputSchema: {
      type: 'object',
      properties: {
        jobTitle: {
          type: 'string',
          description: 'Hedeflenen pozisyon veya unvan (ör. Yazılım Geliştirici, Müşteri Temsilcisi, Muhasebeci, Öğretmen)',
        },
        experienceYears: {
          type: 'number',
          description: 'Toplam deneyim yılı',
        },
      },
      required: ['jobTitle'],
    },
  },
  {
    name: 'engelsizforum_code_accessibility_inspector',
    description: 'Yazılımcılar için HTML, React, Vue, CSS ve mobil uygulama kodlarındaki WCAG erişilebilirlik hatalarını, Clean Code kurallarını ve performans geliştirmelerini inceler.',
    inputSchema: {
      type: 'object',
      properties: {
        codeSnippet: {
          type: 'string',
          description: 'İncelenecek kod parçacığı (HTML/JSX/Vue/CSS)',
        },
        framework: {
          type: 'string',
          description: 'Yazılım dili / Framework: react | html | vue | flutter | css',
        },
      },
      required: ['codeSnippet'],
    },
  },
  {
    name: 'engelsizforum_universal_dictionary_slang',
    description: 'Türkçe sözlük, hukuk terimleri, tıbbi/medikal kısaltmalar, bilişim kavramları ve iş dünyası terimlerini herkesin anlayacağı dilde açıklar.',
    inputSchema: {
      type: 'object',
      properties: {
        term: {
          type: 'string',
          description: 'Açıklanması istenen terim, deyim veya kısaltma (ör. Mücbir Sebep, Balthazard, API, Postür, KVKK)',
        },
      },
      required: ['term'],
    },
  },
];

export function parseMcpArguments(schema:MCPToolSchema,values:Record<string,string>,custom?:string):Record<string,unknown>{
 const props=schema.inputSchema.properties||{},required=new Set(schema.inputSchema.required||[]);
 if(custom!==undefined){
  let parsed:unknown=JSON.parse(custom);
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('object');
  const out=parsed as Record<string,unknown>;
  for(const key of required)if(!(key in out)||out[key]===null||out[key]==='')throw new Error('required:'+key);
  for(const [key,value] of Object.entries(out)){
   const type=props[key]?.type;if(!type)continue;
   if(type==='array'?!Array.isArray(value):typeof value!==type)throw new Error('type:'+key);
   if(type==='array'&&props[key]?.items?.type==='number'&&!(value as unknown[]).every(v=>typeof v==='number'&&Number.isFinite(v)))throw new Error('type:'+key);
  }
  return out;
 }
 const result:Record<string,unknown>={};
 for(const [key,field] of Object.entries(props)){
  const raw=(values[key]??'').trim();
  if(!raw){if(required.has(key))throw new Error('required:'+key);continue}
  if(field.type==='number'){const n=Number(raw);if(!Number.isFinite(n))throw new Error('type:'+key);result[key]=n;}
  else if(field.type==='boolean'){if(raw!=='true'&&raw!=='false')throw new Error('type:'+key);result[key]=raw==='true';}
  else if(field.type==='array'){let arr:unknown;try{arr=JSON.parse(raw)}catch{throw new Error('type:'+key)}if(!Array.isArray(arr)||field.items?.type==='number'&&!arr.every(v=>typeof v==='number'&&Number.isFinite(v)))throw new Error('type:'+key);result[key]=arr;}
  else result[key]=raw;
 }
 return result;
}

export function makeMcpRequest(tool:string,args:Record<string,unknown>,id:number=1){return{jsonrpc:'2.0',id,method:'tools/call',params:{name:tool,arguments:args}};}
export function mcpResultText(body:unknown):string{
 if(!body||typeof body!=='object')throw new Error('invalid-response');
 const json=body as {error?:{message?:string};result?:{isError?:boolean;content?:{text?:string}[]}};
 if(json.error||json.result?.isError)throw new Error(json.error?.message||json.result?.content?.[0]?.text||'tool-error');
 if(!json.result)throw new Error('invalid-response');
 const texts=json.result.content?.map(v=>v.text).filter(Boolean);
 return texts?.length?texts.join('\n\n'):JSON.stringify(json.result,null,2);
}
