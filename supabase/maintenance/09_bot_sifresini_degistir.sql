-- =====================================================================
-- 09 · ENGELSIZAI BOT ŞİFRESİNİ DEĞİŞTİR  (ACİL · güvenlik)
-- EngelsizAI bot hesabı (rolü: moderator) herkese açık repoda yazılı bir şifreyle oluşturulmuştu.
-- Bu dosya:
--   1. Şifreyi kimsenin bilmediği rastgele bir şifreyle değiştirir.
--   2. Bot hesabıyla açılmış tüm oturumları kapatır.
--   3. Botla bugüne kadar giriş yapılıp yapılmadığını gösterir.
-- Bot normalde HİÇ giriş yapmaz; "son_giris" doluysa biri bu şifreyi kullanmış demektir.
-- Başka hiçbir kullanıcıya ve veriye dokunmaz. Tekrar çalıştırılabilir.
-- =====================================================================

DO $$
DECLARE
  bot uuid;
BEGIN
  SELECT id INTO bot FROM auth.users WHERE email = 'engelsizai@engelsizforum.internal';
  IF bot IS NULL THEN
    RAISE NOTICE 'Bot hesabı yok; yapılacak bir şey yok.';
    RETURN;
  END IF;

  UPDATE auth.users
     SET encrypted_password = extensions.crypt(encode(extensions.gen_random_bytes(32), 'base64'), extensions.gen_salt('bf')),
         updated_at = now()
   WHERE id = bot;

  DELETE FROM auth.sessions WHERE user_id = bot;
  RAISE NOTICE 'Bot şifresi değiştirildi ve oturumları kapatıldı.';
END $$;

SELECT u.email,
       to_char(u.created_at, 'YYYY-MM-DD')                AS olusturulma,
       coalesce(to_char(u.last_sign_in_at, 'YYYY-MM-DD HH24:MI'), 'HİÇ GİRİŞ YAPILMAMIŞ') AS son_giris,
       (SELECT count(*) FROM public.comments c WHERE c.author_id = u.id) AS bot_yorumlari
FROM auth.users u
WHERE u.email = 'engelsizai@engelsizforum.internal';
