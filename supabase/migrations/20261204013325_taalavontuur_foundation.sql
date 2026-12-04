create table public.taalavontuur_learners (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  avatar text not null check (avatar in ('springbok','meerkat')),
  unique (owner_id, avatar)
);
create table public.taalavontuur_completions (
  learner_id uuid not null references public.taalavontuur_learners(id) on delete cascade,
  lesson_id text not null check (length(lesson_id) between 1 and 80),
  completed_at timestamptz not null default now(),
  primary key (learner_id, lesson_id)
);
alter table public.taalavontuur_learners enable row level security;
alter table public.taalavontuur_completions enable row level security;
revoke all on public.taalavontuur_learners, public.taalavontuur_completions from public, anon, authenticated;
grant select on public.taalavontuur_learners, public.taalavontuur_completions to authenticated;
grant insert (avatar) on public.taalavontuur_learners to authenticated;
grant insert (learner_id,lesson_id) on public.taalavontuur_completions to authenticated;
create policy read_own_learners on public.taalavontuur_learners for select to authenticated using (owner_id = (select auth.uid()));
create policy add_own_learners on public.taalavontuur_learners for insert to authenticated with check (owner_id = (select auth.uid()));
create policy read_own_progress on public.taalavontuur_completions for select to authenticated using (exists (select 1 from public.taalavontuur_learners l where l.id = learner_id and l.owner_id = (select auth.uid())));
create policy add_own_progress on public.taalavontuur_completions for insert to authenticated with check (exists (select 1 from public.taalavontuur_learners l where l.id = learner_id and l.owner_id = (select auth.uid())));
