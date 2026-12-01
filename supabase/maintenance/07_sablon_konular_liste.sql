-- =====================================================================
-- 07 · ŞABLON KONULAR LİSTESİ  (SADECE OKUMA, hiçbir şeyi değiştirmez)
-- 7 Ekim 2026'da toplu üretilen "… Kapsamında 2026-2027 Bilgilendirme ve Deneyim Paylaşımı"
-- konularını, cevap ve tepki sayılarıyla listeler. 08 numaralı dosya tam olarak bunları siler.
-- =====================================================================

SELECT t.id,
       t.title                                                         AS baslik,
       to_char(t.created_at, 'YYYY-MM-DD HH24:MI:SS')                  AS tarih,
       coalesce(p.username, '(yazar yok)')                             AS yazar,
       (SELECT count(*) FROM public.comments c WHERE c.topic_id = t.id) AS cevap
FROM public.topics t
LEFT JOIN public.profiles p ON p.id = t.author_id
WHERE t.title ILIKE '%Kapsamında 2026-2027 Bilgilendirme ve Deneyim Paylaşımı%'
  AND coalesce(to_jsonb(t)->>'content', '') ILIKE '%Değerli Engelsiz Forum üyeleri%Bu başlık altında%'
ORDER BY t.created_at;
