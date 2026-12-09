-- PREPARED, NOT APPLIED. Review against the live schema and existing policies first.
-- This file is excluded from the public build. Run only in the Supabase SQL Editor.
-- First assign the owner's existing Auth user app_metadata.role = 'admin' using
-- the trusted Auth Admin API/dashboard. Never put a service-role key in this site.
-- profiles.role is a customer label and does NOT grant administrator privileges.
-- Back up the database; test owner login, normal profile editing and anonymous reads.
-- This migration narrows table access even if older permissive policies remain.
-- Audit other SECURITY DEFINER RPCs separately: they can bypass table RLS.
BEGIN;

CREATE OR REPLACE FUNCTION public.hc_is_admin()
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT coalesce(auth.jwt() -> 'app_metadata' ->> 'role' IN ('admin', 'vlasnik'), false)
$$;

-- Preserve ordinary profile editing while preventing self-assigned roles/points.
CREATE OR REPLACE FUNCTION public.hc_protect_profile_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') AND NOT public.hc_is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      IF coalesce(NEW.role, 'novi') <> 'novi' OR coalesce(NEW.points, 0) <> 0 THEN
        RAISE EXCEPTION 'Protected profile fields';
      END IF;
    ELSIF (to_jsonb(NEW) - ARRAY['full_name','phone','newsletter','avatar_url','updated_at'])
       IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['full_name','phone','newsletter','avatar_url','updated_at']) THEN
      RAISE EXCEPTION 'Protected profile fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS hc_profile_fields ON public.profiles;
CREATE TRIGGER hc_profile_fields BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.hc_protect_profile_fields();

-- Each guard has a matching permissive policy; restrictive guards also constrain
-- any older permissive policies. Missing tables abort this transaction for review.
DO $$
DECLARE rule record; policy_kind text; suffix text;
BEGIN
  FOR rule IN SELECT * FROM (VALUES
    ('admin_settings','SELECT','true',''),
    ('admin_settings','INSERT','','public.hc_is_admin()'),
    ('admin_settings','UPDATE','public.hc_is_admin()','public.hc_is_admin()'),
    ('admin_settings','DELETE','public.hc_is_admin()',''),
    ('profiles','SELECT','id = auth.uid() OR public.hc_is_admin()',''),
    ('profiles','INSERT','','id = auth.uid() OR public.hc_is_admin()'),
    ('profiles','UPDATE','id = auth.uid() OR public.hc_is_admin()','id = auth.uid() OR public.hc_is_admin()'),
    ('profiles','DELETE','public.hc_is_admin()',''),
    ('reviews','SELECT','status = ''approved'' OR user_id = auth.uid() OR public.hc_is_admin()',''),
    ('reviews','INSERT','','(user_id = auth.uid() AND status = ''pending'') OR public.hc_is_admin()'),
    ('reviews','UPDATE','public.hc_is_admin()','public.hc_is_admin()'),
    ('reviews','DELETE','public.hc_is_admin()',''),
    ('gallery','SELECT','status = ''approved'' OR user_id = auth.uid() OR public.hc_is_admin()',''),
    ('gallery','INSERT','','(user_id = auth.uid() AND status = ''pending'') OR public.hc_is_admin()'),
    ('gallery','UPDATE','public.hc_is_admin()','public.hc_is_admin()'),
    ('gallery','DELETE','public.hc_is_admin()',''),
    ('blog_posts','SELECT','status = ''published'' OR public.hc_is_admin()',''),
    ('blog_posts','INSERT','','public.hc_is_admin()'),
    ('blog_posts','UPDATE','public.hc_is_admin()','public.hc_is_admin()'),
    ('blog_posts','DELETE','public.hc_is_admin()',''),
    ('blog_comments','SELECT','true',''),
    ('blog_comments','INSERT','','user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.blog_posts p WHERE p.id = post_id AND p.status = ''published'')'),
    ('blog_comments','UPDATE','public.hc_is_admin()','public.hc_is_admin()'),
    ('blog_comments','DELETE','public.hc_is_admin()',''),
    ('site_stats','SELECT','public.hc_is_admin()',''),
    ('site_stats','INSERT','','public.hc_is_admin()'),
    ('site_stats','UPDATE','public.hc_is_admin()','public.hc_is_admin()'),
    ('site_stats','DELETE','public.hc_is_admin()',''),
    ('referral_codes','SELECT','public.hc_is_admin()',''),
    ('referral_codes','INSERT','','code ~ ''^[A-Z0-9]{3,8}$'' OR public.hc_is_admin()'),
    ('referral_codes','UPDATE','public.hc_is_admin()','public.hc_is_admin()'),
    ('referral_codes','DELETE','public.hc_is_admin()','')
  ) AS rules(tbl, cmd, read_expr, write_expr) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', rule.tbl);
    FOREACH policy_kind IN ARRAY ARRAY['PERMISSIVE', 'RESTRICTIVE'] LOOP
      suffix := 'hc_' || lower(rule.cmd) || '_' || lower(policy_kind);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', suffix, rule.tbl);
      EXECUTE format('CREATE POLICY %I ON public.%I AS %s FOR %s TO anon, authenticated%s%s',
        suffix, rule.tbl, policy_kind, rule.cmd,
        CASE WHEN rule.read_expr <> '' THEN ' USING (' || rule.read_expr || ')' ELSE '' END,
        CASE WHEN rule.write_expr <> '' THEN ' WITH CHECK (' || rule.write_expr || ')' ELSE '' END);
    END LOOP;
  END LOOP;
END;
$$;

-- Replace the unsafe example previously suggested by the browser UI.
CREATE OR REPLACE FUNCTION public.update_user_role(target_id uuid, new_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.hc_is_admin() THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF new_role IS NULL OR new_role NOT IN ('vlasnik','vip','redovan','referral','novi','blokiran','ljubav') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;
  UPDATE public.profiles SET role = new_role, updated_at = now() WHERE id = target_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'User not found'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.update_user_role(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_user_role(uuid,text) TO authenticated;

-- The body of the existing get_users_with_email RPC is not in this repository.
-- Remove client execution until its body is audited and checks hc_is_admin().
-- The UI falls back to RLS-protected profiles; password-reset actions require email.
REVOKE ALL ON FUNCTION public.get_users_with_email() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.hc_get_users()
RETURNS TABLE(id uuid, full_name text, email text, phone text, role text,
  points integer, newsletter boolean, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.hc_is_admin() THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN QUERY SELECT p.id, p.full_name::text, u.email::text, p.phone::text,
    p.role::text, p.points::integer, p.newsletter, p.created_at::timestamptz
    FROM public.profiles p JOIN auth.users u ON u.id = p.id ORDER BY p.created_at DESC;
END;
$$;
REVOKE ALL ON FUNCTION public.hc_get_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hc_get_users() TO authenticated;

-- Public callers can increment a whitelisted counter, not overwrite site_stats.
CREATE OR REPLACE FUNCTION public.hc_increment_service_click(service_key text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF service_key IS NULL OR service_key NOT IN
    ('carplay','aktivacija','navi','errors','chiptuning','dpf','adapter','vulkanizer','auspuh','remote','faq') THEN
    RAISE EXCEPTION 'Invalid service';
  END IF;
  INSERT INTO public.site_stats (id, service_clicks, updated_at)
    VALUES (1, jsonb_build_object(service_key, 1), now())
  ON CONFLICT (id) DO UPDATE SET service_clicks = jsonb_set(
    coalesce(public.site_stats.service_clicks::jsonb, '{}'::jsonb), ARRAY[service_key],
    to_jsonb(coalesce((public.site_stats.service_clicks ->> service_key)::bigint, 0) + 1)),
    updated_at = now();
END;
$$;
REVOKE ALL ON FUNCTION public.hc_increment_service_click(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hc_increment_service_click(text) TO anon, authenticated;
COMMIT;
