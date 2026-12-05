-- supabase/038_sikkerhed_funktioner.sql
-- NY FIL. Retter advarsler fra Supabase Security Advisor.
--   1) "Function Search Path Mutable": låser search_path på 7 funktioner.
--   2) "Public/Signed-In Users Can Execute SECURITY DEFINER Function": trigger-funktioner kan ikke længere
--      kaldes direkte via /rest/v1/rpc. Triggerne virker som før (rettigheden tjekkes ikke, når en trigger kører).
-- Resten af advarslerne er bevidste: hjælpefunktioner brugt i RLS (is_business_member, can_view_post osv.)
-- og RPC'er, som appen selv kalder (place_bid, track_visit osv.), skal kunne kaldes.
-- Kør hele filen én gang i Supabase → SQL Editor.

-- 1) Fast search_path
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('set_updated_at','on_member_approved','normalize_city','guess_region',
                        'profiles_set_region','flex_level','business_slugify')
  loop
    execute format('alter function %s set search_path = public', f.sig);
  end loop;
end $$;

-- 2) Trigger-funktioner må ikke kaldes udefra
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

notify pgrst, 'reload schema';
