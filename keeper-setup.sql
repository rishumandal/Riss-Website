-- Run once in Supabase: SQL Editor. Put YOUR sign-in email on the marked line.
begin;
create table if not exists public.keepers (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.keepers enable row level security;  -- no policies: nobody can read or edit it from the site

insert into public.keepers
  select id from auth.users where lower(email) = lower('YOUR_EMAIL_HERE')   -- <== your email
  on conflict do nothing;
do $$ begin
  if not exists (select 1 from public.keepers) then
    raise exception 'No account has that email. Nothing was changed.';
  end if;
end $$;

create or replace function public.is_keeper() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.keepers where user_id = auth.uid()) $$;

alter table public.poems enable row level security;
alter table public.stories enable row level security;

-- "restrictive" rules apply on top of whatever rules you already have
do $$ declare t text; begin
  foreach t in array array['poems','stories'] loop
    execute format('drop policy if exists keeper_insert on public.%I', t);
    execute format('drop policy if exists keeper_update on public.%I', t);
    execute format('drop policy if exists keeper_delete on public.%I', t);
    execute format('create policy keeper_insert on public.%I as restrictive for insert with check (public.is_keeper())', t);
    execute format('create policy keeper_update on public.%I as restrictive for update using (public.is_keeper()) with check (public.is_keeper())', t);
    execute format('create policy keeper_delete on public.%I as restrictive for delete using (public.is_keeper())', t);
  end loop;
end $$;
commit;
