-- BAVI: rounds recorded separately from individual player goal events.
create table if not exists public.game_round_scores (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  game_id uuid not null references public.games(id) on delete cascade,
  round_number integer not null check (round_number between 1 and 3),
  bahia_goals integer not null default 0 check (bahia_goals between 0 and 10),
  vitoria_goals integer not null default 0 check (vitoria_goals between 0 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(game_id,round_number)
);
alter table public.game_round_scores enable row level security;
revoke all on public.game_round_scores from anon,authenticated;

create or replace function public.get_public_game_special_mode(_token text)
returns text language sql stable security definer set search_path = '' as $$
 select g.special_mode
 from public.games g
 where g.public_invite_token=_token and g.public_invite_active and g.status='scheduled'
 limit 1;
$$;
revoke all on function public.get_public_game_special_mode(text) from public;
grant execute on function public.get_public_game_special_mode(text) to anon,authenticated;

create or replace function public.get_public_bavi_round_scores(_token text)
returns table(round_number integer,bahia_goals integer,vitoria_goals integer)
language sql stable security definer set search_path = '' as $$
 select s.round_number,s.bahia_goals,s.vitoria_goals
 from public.game_round_scores s
 join public.games g on g.id=s.game_id and g.organization_id=s.organization_id
 where g.public_invite_token=_token and g.public_invite_active and g.status='scheduled' and g.special_mode='bavi'
 order by s.round_number;
$$;
revoke all on function public.get_public_bavi_round_scores(text) from public;
grant execute on function public.get_public_bavi_round_scores(text) to anon,authenticated;