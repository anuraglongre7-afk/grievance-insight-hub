CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

GRANT UPDATE, DELETE ON public.complaints TO authenticated;

DROP POLICY "Public complaints are readable by anyone" ON public.complaints;
CREATE POLICY "Public complaints are readable by anyone" ON public.complaints FOR SELECT TO anon USING (visibility = 'public');
CREATE POLICY "Signed-in read public, admins read all" ON public.complaints FOR SELECT TO authenticated
  USING (visibility = 'public' OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update complaints" ON public.complaints FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) AND status IN ('Pending','In Progress','Resolved') AND visibility IN ('public','internal'));
CREATE POLICY "Admins delete complaints" ON public.complaints FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));