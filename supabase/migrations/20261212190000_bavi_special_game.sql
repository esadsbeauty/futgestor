alter table public.games add column if not exists special_mode text not null default 'normal';
alter table public.games drop constraint if exists games_special_mode_check;
alter table public.games add constraint games_special_mode_check check (special_mode in ('normal','bavi'));
alter table public.game_guest_confirmations add column if not exists supporter_team text;
alter table public.game_attendances add column if not exists supporter_team text;
alter table public.game_guest_confirmations drop constraint if exists guest_supporter_team_check;
alter table public.game_guest_confirmations add constraint guest_supporter_team_check check (supporter_team in ('bahia','vitoria','indiferente') or supporter_team is null);
alter table public.game_attendances drop constraint if exists attendance_supporter_team_check;
alter table public.game_attendances add constraint attendance_supporter_team_check check (supporter_team in ('bahia','vitoria','indiferente') or supporter_team is null);

create or replace function public.is_bavi_invite(_token text)
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.games
 where public_invite_token=_token and public_invite_active and status='scheduled' and special_mode='bavi');
$$;
revoke all on function public.is_bavi_invite(text) from public;
grant execute on function public.is_bavi_invite(text) to anon, authenticated;

create or replace function public.confirm_bavi_game_presence(
 _token text,_name text,_attendance_status text,_sport_type text,_position text,_supporter_team text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
 v_game public.games;
 v_id uuid;
begin
 select * into v_game from public.games where public_invite_token=_token and public_invite_active and status='scheduled' and special_mode='bavi' for update;
 if v_game.id is null then raise exception 'convite indisponivel'; end if;
 if _attendance_status='confirmed' and _supporter_team not in ('bahia','vitoria','indiferente') then raise exception 'escolha uma torcida'; end if;
 v_id := public.confirm_public_game_presence(_token,_name,_attendance_status,_sport_type,_position);
 update public.game_guest_confirmations set
 supporter_team=case when _attendance_status='confirmed' then _supporter_team else null end,
 team_number=case when _attendance_status='confirmed' and _supporter_team='bahia' then 1 when _attendance_status='confirmed' and _supporter_team='vitoria' then 2 else null end,
 updated_at=now()
 where id=v_id and game_id=v_game.id and organization_id=v_game.organization_id;
 return v_id;
end;
$$;
revoke all on function public.confirm_bavi_game_presence(text,text,text,text,text,text) from public;
grant execute on function public.confirm_bavi_game_presence(text,text,text,text,text,text) to anon,authenticated;

create or replace function public.respond_my_bavi_attendance(_game_id uuid,_status text,_position text,_supporter_team text)
returns text language plpgsql security definer set search_path = '' as $$
declare
 v_game public.games;
 v_player uuid;
 v_result text;
begin
 select g.* into v_game from public.games g
 where g.id=_game_id and g.special_mode='bavi';
 if v_game.id is null then raise exception 'jogo BAVI indisponivel'; end if;
 select p.id into v_player from public.players p
 where p.user_id=(select auth.uid()) and p.organization_id=v_game.organization_id and p.status='active'
 limit 1;
 if v_player is null then raise exception 'jogador nao autorizado'; end if;
 if _status='confirmed' and (_supporter_team is null or _supporter_team not in ('bahia','vitoria','indiferente')) then raise exception 'escolha uma torcida'; end if;
 v_result := public.respond_my_game_attendance(_game_id,_status,_position);
 update public.game_attendances set
 supporter_team=case when _status='confirmed' then _supporter_team else null end,
 team_number=case when _status='confirmed' and _supporter_team='bahia' then 1 when _status='confirmed' and _supporter_team='vitoria' then 2 else null end,
 updated_at=now()
 where game_id=_game_id and player_id=v_player and organization_id=v_game.organization_id;
 return v_result;
end;
$$;
revoke all on function public.respond_my_bavi_attendance(uuid,text,text,text) from public;
grant execute on function public.respond_my_bavi_attendance(uuid,text,text,text) to authenticated;