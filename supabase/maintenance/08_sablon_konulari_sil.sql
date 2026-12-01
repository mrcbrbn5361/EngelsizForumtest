-- =====================================================================
-- 08 · ŞABLON KONULARI SİL  (VERİ SİLER — önce 07'nin listesini kontrol edin)
-- Yalnızca başlığı "… Kapsamında 2026-2027 Bilgilendirme ve Deneyim Paylaşımı" olan VE içeriğinde
-- "Değerli Engelsiz Forum üyeleri … Bu başlık altında" geçen konuları siler.
-- Güvenlik:
--   * Konulardan birine bile gerçek bir cevap yazılmışsa HİÇBİR ŞEY silinmez, hata verir.
--   * Beklenmedik sayıda konu eşleşirse (40'tan fazla) HİÇBİR ŞEY silinmez.
--   * Hepsi tek işlem: bir adım hata verirse yapılan her şey geri alınır.
--   * Konuya bağlı tepki/beğeni gibi kayıtlar (topic_id sütunu olan tablolar) önce silinir.
-- =====================================================================

DO $$
DECLARE
  hedef uuid[];
  cevapli int;
  tablo record;
  silinen int;
BEGIN
  SELECT array_agg(t.id) INTO hedef
  FROM public.topics t
  WHERE t.title ILIKE '%Kapsamında 2026-2027 Bilgilendirme ve Deneyim Paylaşımı%'
    AND coalesce(to_jsonb(t)->>'content', '') ILIKE '%Değerli Engelsiz Forum üyeleri%Bu başlık altında%';

  IF hedef IS NULL THEN
    RAISE NOTICE 'Silinecek şablon konu bulunamadı (daha önce silinmiş olabilir).';
    RETURN;
  END IF;
  IF array_length(hedef, 1) > 40 THEN
    RAISE EXCEPTION 'Beklenmedik sayıda konu eşleşti (%), hiçbir şey silinmedi.', array_length(hedef, 1);
  END IF;

  SELECT count(*) INTO cevapli FROM public.comments c WHERE c.topic_id = ANY (hedef);
  IF cevapli > 0 THEN
    RAISE EXCEPTION 'Bu konulara % cevap yazılmış; hiçbir şey silinmedi. Bilge''ye haber verin.', cevapli;
  END IF;

  -- Konuya bağlı diğer kayıtlar (tepkiler, yer imleri vb.)
  FOR tablo IN
    SELECT c.table_name
    FROM information_schema.columns c
    JOIN information_schema.tables tb
      ON tb.table_schema = c.table_schema AND tb.table_name = c.table_name AND tb.table_type = 'BASE TABLE'
    WHERE c.table_schema = 'public' AND c.column_name = 'topic_id' AND c.table_name <> 'comments'
  LOOP
    EXECUTE format('DELETE FROM public.%I WHERE topic_id = ANY ($1)', tablo.table_name) USING hedef;
    GET DIAGNOSTICS silinen = ROW_COUNT;
    IF silinen > 0 THEN RAISE NOTICE '% tablosundan % kayıt silindi', tablo.table_name, silinen; END IF;
  END LOOP;

  DELETE FROM public.topics WHERE id = ANY (hedef);
  GET DIAGNOSTICS silinen = ROW_COUNT;
  RAISE NOTICE '% şablon konu silindi.', silinen;
END $$;

-- Kontrol: 0 çıkmalı
SELECT count(*) AS kalan_sablon_konu
FROM public.topics t
WHERE t.title ILIKE '%Kapsamında 2026-2027 Bilgilendirme ve Deneyim Paylaşımı%'
  AND coalesce(to_jsonb(t)->>'content', '') ILIKE '%Değerli Engelsiz Forum üyeleri%Bu başlık altında%';
