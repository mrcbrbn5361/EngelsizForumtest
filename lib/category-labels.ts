/** English labels for the site's managed taxonomy; member-authored discussions are never translated here. */
const categories: Record<string, [string,string]> = {
 'akilli-ev-yardimci-donanimlar':['Smart home & assistive hardware','Voice controls, smart locks and assistive devices.'],
 'beceri-gelistirme-kurslar':['Skills & training','Learning opportunities, digital skills and professional training.'],
 'dijital-erisilebilirlik-yazilim':['Digital accessibility & software','Accessible websites, applications and software development.'],
 'dijital-erisim-ve-yazilim':['Screen readers & digital accessibility','Screen readers, assistive software and accessible web design.'],
 'egitim-ve-kariyer':['Education & careers','Education, skills, employment and career support.'],
 'ekran-okuyucular-sesli-asistanlar':['Screen readers & voice assistants','NVDA, JAWS, TalkBack, VoiceOver and shortcuts.'],
 'engelli-emekliligi-otv-muafiyeti':['Retirement & vehicle tax exemptions','Discuss Turkish retirement and vehicle tax procedures.'],
 'engelsiz-turizm-gezi':['Accessible travel & tourism','Accessible accommodation, transport and travel experiences.'],
 'erken-emeklilik-ve-sgk':['Disability retirement & social security','Questions about eligibility, applications and social security.'],
 'evde-bakim-engelli-maaslari':['Home care & disability allowances','Application processes and experiences with financial support.'],
 'fizik-tedavi-ve-rehabilitasyon':['Physical therapy & rehabilitation','Share experiences with therapy and rehabilitation services.'],
 'fiziksel-erisilebilirlik-mimari':['Physical accessibility & architecture','Ramps, lifts, public spaces and accessible design.'],
 'hukuki-danismanlik-hak-arama':['Legal guidance & advocacy','Discuss legal processes, appeals and disability rights.'],
 'ikinci-el-cihaz-ekipman':['Second-hand equipment exchange','Device sharing, donations and second-hand equipment.'],
 'is-ilanlari-is-deneyimleri':['Job opportunities & work experiences','Job listings, workplace experiences and remote work.'],
 'istihdam-ekpss-hazirlik':['Employment & EKPSS preparation','Public employment examinations and preparation resources.'],
 'kamu-istihdam-ekpss':['EKPSS, tax deductions & public employment','Discuss public employment and relevant procedures in Turkey.'],
 'kisisel-hikayeler-deneyimler':['Personal stories & experiences','Share lived experiences, achievements and everyday life.'],
 'medikal-cihazlar-protez':['Medical devices & orthotics','Mobility devices, hearing devices, orthotics and equipment.'],
 'medikal-tedavi-rehberi':['Medical & treatment guidance','Share healthcare experiences and find practical guidance.'],
 'mevzuat-ve-haklar':['Balthazard & medical board reports','Disability-rate assessments, health board reports and appeals.'],
 'mobil-uygulamalar-ipuclari':['Mobile apps & tips','Mobile accessibility, navigation and useful applications.'],
 'ortez-protez-ve-cihazlar':['Orthotics, prosthetics & assistive equipment','Assistive equipment and reimbursement experiences.'],
 'otv-muafiyeti-ve-araclar':['Vehicle tax exemption & adapted vehicles','Vehicle purchase procedures, adaptations and tax exemptions.'],
 'ozel-egitim-rehabilitasyon':['Special education & rehabilitation','Individual education plans, support and rehabilitation.'],
 'saglik-ve-erisilebilirlik':['Health & accessibility','Healthcare, accessibility and assistive equipment.'],
 'sosyal-yasam-kalitesi':['Social life & quality of life','Community connections, leisure and accessible experiences.'],
 'spor-sanat-hobiler':['Sports, arts & hobbies','Adaptive sports, art and shared interests.'],
 'teknofest-projeleri-ve-arge':['TEKNOFEST accessible living projects & R&D','Assistive technology, research and student projects.'],
 'teknoloji-ve-yapay-zeka':['Technology & AI','Assistive technology, artificial intelligence and digital tools.'],
 'universite-akademik-yasam':['University & academic life','Accessible campuses, scholarships and student support.'],
 'yapay-zeka-betimleme-araclari':['AI & description tools','Image description, assistive AI and practical experiences.'],
 'yasal-haklar-ve-mevzuat':['Legal rights & legislation','Benefit applications, employment and rights in Turkey.'],
};
const neutralTurkish:Record<string,string> = {
 'otv-muafiyeti-ve-araclar':'ÖTV muafiyeti, özel tertibat, araç alım süreçleri ve kullanıcı deneyimleri.',
 'engelli-emekliligi-otv-muafiyeti':'Engelli emekliliği, araç vergi muafiyeti ve başvuru süreçleri hakkında tartışmalar.',
 'erken-emeklilik-ve-sgk':'SGK başvuru süreçleri, sigortalılık ve çalışma gücü kaybı hakkında deneyimler.',
};
export function categoryLabel<T extends {slug?: string; name?: string; description?: string | null}>(category:T,locale:string):T {
 const translation=category.slug?categories[category.slug]:undefined;
 if(locale==='en'&&translation) return {...category,name:translation[0],description:translation[1]};
 const neutral=category.slug?neutralTurkish[category.slug]:undefined;
 return neutral?{...category,description:neutral}:category;
}
