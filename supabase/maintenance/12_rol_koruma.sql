-- Operator review required. Do not run until existing policies, grants, triggers,
-- privileged database roles, and the signup flow have been inspected.
-- This does not repair recursive profile policies or remove existing promotions.
-- Signup cannot create an admin profile; an operator must provision admins separately.

BEGIN;

CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
SET row_security = off
AS $$
DECLARE
  db_role text := COALESCE(NULLIF(current_setting('role', true), 'none'), session_user);
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.role = 'user' THEN
      RETURN NEW;
    END IF;
  ELSIF NEW.role IS NOT DISTINCT FROM OLD.role THEN
    RETURN NEW;
  END IF;

  IF db_role IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND db_role = 'authenticated' AND auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM public.profiles
       WHERE id = auth.uid() AND role = 'admin'
     ) THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Profile role change is not authorized' USING ERRCODE = '42501';
END;
$$;

ALTER FUNCTION public.guard_profile_role() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.guard_profile_role() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_profile_role ON public.profiles;
CREATE TRIGGER guard_profile_role
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();

COMMIT;
