create table if not exists public.progress (user_id uuid primary key references auth.users(id) on delete cascade, attempts jsonb not null default '[]'::jsonb check (jsonb_typeof(attempts) = 'array'));
alter table public.progress enable row level security;
drop policy if exists "read own progress" on public.progress;
create policy "read own progress" on public.progress for select to authenticated using (auth.uid() = user_id);
drop policy if exists "insert own progress" on public.progress;
create policy "insert own progress" on public.progress for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "update own progress" on public.progress;
create policy "update own progress" on public.progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.progress from anon;
grant select, insert, update on public.progress to authenticated;
