-- Replace DIRECTOR_EMAIL with the email of the dedicated Supabase Auth user.
alter table public.trip_players
  add column if not exists eliminated boolean not null default false,
  add column if not exists rebuys integer not null default 0,
  add column if not exists addons integer not null default 0,
  add column if not exists place integer,
  add column if not exists points integer not null default 0,
  add column if not exists rating integer not null default 0;

alter table public.trip_tournament
  add column if not exists tournament_finished boolean not null default false;

-- Only the functions below may change tournament results.
revoke update on public.trip_players from anon, authenticated;
revoke update on public.trip_tournament from anon, authenticated;
grant update (level, timer_seconds, status, is_break) on public.trip_tournament to anon, authenticated;

create or replace function public.trip_player_snapshot()
returns table (id text, name text, eliminated boolean, rebuys integer,
  addons integer, place integer, points integer, rating integer)
language sql security definer set search_path = ''
as $$
  select p.id::text, p.name, p.eliminated, p.rebuys, p.addons,
    p.place, p.points, p.rating
  from public.trip_players p order by p.created_at desc, p.id;
$$;
revoke all on function public.trip_player_snapshot() from public;
grant execute on function public.trip_player_snapshot() to anon, authenticated;

create or replace function public.trip_registration_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.trip_tournament where id = 1 for update;
  if not found or exists (select 1 from public.trip_tournament where id = 1 and tournament_finished)
     or exists (select 1 from public.trip_players where eliminated) then
    raise exception 'Registration is closed until the next tournament';
  end if;
  new.eliminated := false;
  new.rebuys := 0;
  new.addons := 0;
  new.place := null;
  new.points := 0;
  new.rating := 0;
  return new;
end;
$$;
drop trigger if exists trip_registration_guard on public.trip_players;
create trigger trip_registration_guard before insert on public.trip_players
  for each row execute function public.trip_registration_guard();

create or replace function public.trip_tournament_action(action text, player_id text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  remaining integer;
  award integer;
  finished boolean;
begin
  if coalesce(auth.jwt()->>'email', '') <> 'DIRECTOR_EMAIL' then
    raise exception 'Director authorization required';
  end if;
  select tournament_finished into finished from public.trip_tournament where id = 1 for update;
  if not found then raise exception 'Tournament row not found'; end if;

  if action = 'new' then
    if not finished then raise exception 'Finish the tournament first'; end if;
    update public.trip_players set eliminated = false, rebuys = 0, addons = 0, place = null, points = 0;
    update public.trip_tournament set tournament_finished = false, timer_seconds = 1200,
      level = 1, status = 'paused', is_break = false where id = 1;
    return;
  end if;
  if finished then raise exception 'Tournament already finished'; end if;

  if action in ('rebuy', 'addon') then
    update public.trip_players set
      rebuys = rebuys + case when action = 'rebuy' then 1 else 0 end,
      addons = addons + case when action = 'addon' then 1 else 0 end
      where id::text = player_id and not eliminated and place is null;
    if not found then raise exception 'Player is not playing'; end if;
  elsif action = 'eliminate' then
    select count(*) into remaining from public.trip_players where not eliminated;
    if remaining <= 1 then raise exception 'The last player is the winner'; end if;
    award := case remaining when 2 then 70 when 3 then 50 when 4 then 40 when 5 then 30 else 0 end;
    update public.trip_players set eliminated = true, place = remaining, points = award, rating = rating + award
      where id::text = player_id and not eliminated and place is null;
    if not found then raise exception 'Player is not playing'; end if;
    if remaining = 2 then
      update public.trip_players set place = 1, points = 100, rating = rating + 100
        where not eliminated and place is null;
    end if;
  elsif action = 'finish' then
    select count(*) into remaining from public.trip_players where not eliminated;
    if remaining <> 1 then raise exception 'Eliminate players until one winner remains'; end if;
    update public.trip_players set place = 1, points = 100, rating = rating + 100
      where not eliminated and place is null;
    update public.trip_tournament set tournament_finished = true, status = 'paused' where id = 1;
  else
    raise exception 'Unknown tournament action';
  end if;
end;
$$;
revoke all on function public.trip_tournament_action(text, text) from public, anon;
grant execute on function public.trip_tournament_action(text, text) to authenticated;
