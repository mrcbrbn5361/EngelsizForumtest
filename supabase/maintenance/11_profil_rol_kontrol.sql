-- Salt okunur: veri veya şema DEĞİŞTİRMEZ. Supabase SQL Editor'de çalıştırılıp
-- dört sonuç tablosu (1-4) kopyalanarak iletilmelidir.

-- 1. profiles üzerindeki RLS politikaları
SELECT policyname, cmd, roles, permissive, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'profiles'
ORDER BY policyname;

-- 2. profiles üzerindeki tetikleyiciler
SELECT tgname, tgenabled, pg_get_triggerdef(t.oid) AS tanim
FROM pg_trigger t
WHERE tgrelid = to_regclass('public.profiles') AND NOT tgisinternal;

-- 3. role sütunu üzerinde anon/authenticated yetkileri (tablo ve sütun düzeyi)
SELECT 'tablo' AS seviye, grantee, privilege_type, NULL AS sutun
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND table_name = 'profiles'
  AND grantee IN ('anon', 'authenticated') AND privilege_type IN ('INSERT', 'UPDATE')
UNION ALL
SELECT 'sutun', grantee, privilege_type, column_name
FROM information_schema.column_privileges
WHERE table_schema = 'public' AND table_name = 'profiles'
  AND grantee IN ('anon', 'authenticated') AND privilege_type IN ('INSERT', 'UPDATE')
  AND column_name = 'role'
ORDER BY 1, 2, 3;

-- 4. Şu an admin veya moderatör olan hesaplar (beklenmeyen biri var mı?)
SELECT p.id, u.email, p.role, p.created_at
FROM public.profiles p
LEFT JOIN auth.users u ON u.id = p.id
WHERE p.role IS DISTINCT FROM 'user'
ORDER BY p.created_at;
