-- =====================================================================
-- 06 · SAHTE VERİ DETAYI  (SADECE OKUMA, hiçbir şeyi değiştirmez)
-- 01'in bulduğu belirsiz kayıtlar için karar vermeye yarayan bilgiler.
-- Tek tablo döner: grup | id | ad | bilgi
-- =====================================================================

WITH
toplu_konular(id) AS (VALUES
  ('c84e54ec-7f13-4e8f-b676-5a3dd11419c8'::uuid), ('52c453d3-8104-4c03-9151-12981f8647ef'),
  ('882a6e28-c3c0-4aaa-823c-dab1f7df6f79'), ('36107317-3a57-4fa7-ae10-51c9d4979b6c'),
  ('69535405-3434-491b-a801-3abd62e63fe7'), ('d89e7db5-c876-4663-ac94-270afc63ccca'),
  ('119be4c5-6533-462c-9093-d06a967e7274'), ('dddeab9b-fca3-45f2-9258-a1128e384e16'),
  ('bef03ae2-a15c-42d7-9389-dc9bb2028c77'), ('dcfe9375-c5f3-491d-b21f-7d8090a29f0e'),
  ('c5d1e4f3-a607-4dd1-8be0-116b34a2333c'), ('fb486b5a-49db-4b33-8303-4ea2fb28aaeb')
),
test_hesaplari(id) AS (VALUES
  ('c82fb1ea-e6ee-4d56-859e-1d3e82b1cc33'::uuid), ('aa5558ce-2872-4be5-8091-52f16900495b')
),
sohbetler(id) AS (VALUES
  ('35ca45e4-ec8c-4b1c-8a83-7a3a56567227'::uuid), ('d36b5a9b-418d-4ce0-9baa-8d97251760cb'),
  ('3758515a-6bae-4dd2-b567-d9e80bb75d56'), ('7a4ff3d9-917a-408d-af7f-6508a5ce85a8'),
  ('0f15af92-5f02-4e55-bf16-746beacd7931'), ('5abc28f6-7a9b-4df8-b93e-a45e87e6a910'),
  ('4236bd83-3e7d-40b2-961e-c96726a02f66'), ('a805df19-e51f-455a-be85-86141732595b'),
  ('f7674ff3-eb49-4810-a43a-1221ab3b91b2'), ('18f664a0-2e6c-4377-bfc0-ecd3e2068086'),
  ('9f2093ff-0992-4549-8dcf-3814315b3c15'), ('e1cb3bb6-32ed-402a-a53c-140f2a97bc17'),
  ('6dc028be-31b9-43c1-bfda-507c2820016d'), ('a8d4448f-7607-4a61-b442-2d3be900615f'),
  ('a30f8eff-6001-4aa3-b032-1de8c2ca4f1a'), ('4755aed7-ead0-4e9f-9624-d5a661931ff2'),
  ('486d046f-429f-459e-8fe2-c2af0e57b06d')
)

SELECT '1 konu' AS grup, t.id::text AS id, left(t.title, 70) AS ad,
       'yazar: ' || coalesce(p.username, '(yok)')
       || ' · tarih: ' || to_char(t.created_at, 'YYYY-MM-DD')
       || ' · cevap: ' || (SELECT count(*) FROM public.comments c WHERE c.topic_id = t.id)
       || ' (başka üyelerden: ' || (SELECT count(*) FROM public.comments c
                                     WHERE c.topic_id = t.id AND c.author_id IS DISTINCT FROM t.author_id) || ')'
       || ' · görüntülenme: ' || coalesce(to_jsonb(t)->>'views_count', '?')
       || ' · son cevap: ' || coalesce((SELECT to_char(max(c.created_at), 'YYYY-MM-DD')
                                        FROM public.comments c WHERE c.topic_id = t.id), '-') AS bilgi
FROM public.topics t
JOIN toplu_konular k ON k.id = t.id
LEFT JOIN public.profiles p ON p.id = t.author_id

UNION ALL
SELECT '2 hesap', p.id::text, p.username,
       'e-posta: ' || coalesce(u.email, '(auth kaydı yok)')
       || ' · rol: ' || coalesce(to_jsonb(p)->>'role', '?')
       || ' · kayıt: ' || coalesce(to_char(u.created_at, 'YYYY-MM-DD'), '-')
       || ' · son giriş: ' || coalesce(to_char(u.last_sign_in_at, 'YYYY-MM-DD'), 'hiç')
       || ' · konu: ' || (SELECT count(*) FROM public.topics t WHERE t.author_id = p.id)
       || ' · yorum: ' || (SELECT count(*) FROM public.comments c WHERE c.author_id = p.id)
       || ' · mesaj: ' || (SELECT count(*) FROM public.messages m WHERE m.sender_id = p.id)
FROM public.profiles p
JOIN test_hesaplari h ON h.id = p.id
LEFT JOIN auth.users u ON u.id = p.id

UNION ALL
SELECT '3 sohbet', cv.id::text,
       coalesce((SELECT string_agg(coalesce(p.username, '(silinmiş üye)'), ', ')
                 FROM public.conversation_members cm LEFT JOIN public.profiles p ON p.id = cm.user_id
                 WHERE cm.conversation_id = cv.id), '(üye yok)'),
       'üye: ' || (SELECT count(*) FROM public.conversation_members cm WHERE cm.conversation_id = cv.id)
       || ' · mesaj: ' || (SELECT count(*) FROM public.messages m WHERE m.conversation_id = cv.id)
       || ' · gönderenler: ' || coalesce((SELECT string_agg(DISTINCT coalesce(p.username, '(silinmiş)'), ', ')
                                          FROM public.messages m LEFT JOIN public.profiles p ON p.id = m.sender_id
                                          WHERE m.conversation_id = cv.id), '-')
       || ' · son mesaj: ' || coalesce((SELECT to_char(max(m.created_at), 'YYYY-MM-DD')
                                        FROM public.messages m WHERE m.conversation_id = cv.id), '-')
FROM public.conversations cv
JOIN sohbetler s ON s.id = cv.id

ORDER BY grup, ad;
