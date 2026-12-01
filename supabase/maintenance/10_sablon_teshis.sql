-- =====================================================================
-- 10 · ŞABLON KONU TEŞHİSİ  (SADECE OKUMA, hiçbir şeyi değiştirmez)
-- Ana sayfadaki "… Bilgilendirme ve Deneyim Paylaşımı" konularının veritabanında
-- tam olarak nasıl durduğunu gösterir (içeriğin ilk 60 karakteri, yazar, cevap).
-- 08 bunları silmediyse nedenini bu sonuç gösterir.
-- =====================================================================

SELECT left(t.id::text, 8)                                         AS id,
       left(t.title, 60)                                           AS baslik,
       replace(left(coalesce(to_jsonb(t)->>'content', ''), 60), E'\n', '⏎') AS icerik_basi,
       coalesce(t.author_id::text, 'YOK')                          AS yazar_id,
       (p.id IS NOT NULL)                                          AS yazar_profili_var,
       (SELECT count(*) FROM public.comments c WHERE c.topic_id = t.id) AS cevap,
       (t.title ILIKE '%Kapsamında 2026-2027 Bilgilendirme ve Deneyim Paylaşımı%'
        AND coalesce(to_jsonb(t)->>'content', '') ILIKE '%Değerli Engelsiz Forum üyeleri%Bu başlık altında%') AS silme_kuralina_uyuyor
FROM public.topics t
LEFT JOIN public.profiles p ON p.id = t.author_id
WHERE t.title ILIKE '%Bilgilendirme ve Deneyim%'
ORDER BY t.created_at;
