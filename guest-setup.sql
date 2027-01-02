-- Guest Whispers. Run ONCE in Supabase > SQL Editor, AFTER keeper-setup.sql.
begin;
create table public.guest_poems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pen_name text not null check (char_length(btrim(pen_name)) between 1 and 40),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);
alter table public.guest_poems enable row level security;

create policy guest_read   on public.guest_poems for select using (true);
create policy guest_insert on public.guest_poems for insert to authenticated with check (user_id = auth.uid());
create policy guest_update on public.guest_poems for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- a guest removes their own; the keeper can remove anyone's
create policy guest_delete on public.guest_poems for delete to authenticated using (user_id = auth.uid() or public.is_keeper());

-- the server sets the date, and one account can post 5 poems a day
create function public.guest_poem_guard() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    if (select count(*) from public.guest_poems
        where user_id = new.user_id and created_at > now() - interval '24 hours') >= 5 then
      raise exception 'Five whispers a day is the limit. Come back tomorrow.';
    end if;
  else
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger guest_poem_guard before insert or update on public.guest_poems
  for each row execute function public.guest_poem_guard();
commit;
