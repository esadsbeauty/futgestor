-- Keep normal public confirmations unchanged, but deny guests on the BAVI game.
CREATE OR REPLACE FUNCTION public.confirm_public_game_presence(_token text, _name text, _attendance_status text, _sport_type text, _position text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  game_record public.games;
  confirmation_id uuid;
  resolved_sport_type text;
  allowed boolean := false;
begin
  select g.*
  into game_record
  from public.games g
  where g.public_invite_token = _token
    and g.public_invite_active
    and g.status = 'scheduled'
  for update;

  if game_record.id is null then
    raise exception 'invite unavailable' using errcode = 'P0001';
  end if;

  if game_record.special_mode = 'bavi' then
    raise exception 'BAVI reservado somente a participantes cadastrados' using errcode = 'P0001';
  end if;

  if length(trim(coalesce(_name, ''))) < 2 then
    raise exception 'invalid name' using errcode = 'P0001';
  end if;

  if _attendance_status not in ('confirmed','declined') then
    raise exception 'invalid attendance status' using errcode = 'P0001';
  end if;

  if _attendance_status = 'confirmed' then
    resolved_sport_type := case when game_record.game_format = 'field' then 'football' else 'futsal' end;

    if resolved_sport_type = 'futsal' then
      allowed := _position in ('goalkeeper','fixed','winger','pivot','other');
    else
      allowed := _position in ('goalkeeper','full_back','center_back','defensive_mid','midfielder','winger','striker','other');
    end if;

    if not allowed then
      raise exception 'invalid position' using errcode = 'P0001';
    end if;
  else
    resolved_sport_type := null;
    _position := null;
  end if;

  insert into public.game_guest_confirmations(
    organization_id,
    game_id,
    name,
    attendance_status,
    sport_type,
    position
  )
  values(
    game_record.organization_id,
    game_record.id,
    trim(_name),
    _attendance_status,
    resolved_sport_type,
    _position
  )
  returning id into confirmation_id;

  return confirmation_id;
end;
$function$
;
revoke execute on function public.confirm_public_bavi_presence(text,text,text,text,text,text) from public,anon,authenticated;
create or replace function public.block_bavi_guest_registration() returns trigger language plpgsql set search_path = '' as $$
begin
 if exists(select 1 from public.games g where g.id = new.game_id and g.special_mode = 'bavi') then
  raise exception 'BAVI reservado a participantes cadastrados' using errcode='P0001';
 end if;
 return new;
end; $$;
drop trigger if exists block_bavi_guest_registration on public.game_guest_confirmations;
create trigger block_bavi_guest_registration before insert on public.game_guest_confirmations for each row execute function public.block_bavi_guest_registration();
