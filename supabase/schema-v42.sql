-- ============================================================================
-- Mystery Nights - phase 42
--
-- A note can be locked on its own.
--
-- The phone is a device and a device has one password. That is the right
-- shape for a handset, and the wrong shape for the thing a man keeps his
-- codes in: opening the phone should not open everything on it.
--
-- So a note can carry a password of its own. It sits in the list with a
-- padlock on it from the moment the phone opens, and whatever opens it is
-- something a team will not have for an arc or two. It is optional by
-- design - nothing in the case may depend on what is inside one.
--
-- Same rule as everywhere else: a locked note's body is ABSENT from the
-- payload, not hidden inside it. open_device() builds the body column as
-- null while it is locked, so the words have not reached the browser.
--
-- Run AFTER schema-v39.sql. Idempotent: safe to re-run.
-- ============================================================================

alter table public.device_notes
  add column if not exists password text;

alter table public.device_notes
  add column if not exists lock_hint text;

comment on column public.device_notes.password is
  'Null for an ordinary note. Set, and the body is withheld until a player '
  'has typed it, whatever the state of the device around it.';


-- Per player, like every other kind of progress in this game.
create table if not exists public.player_note_progress (
  player_id     uuid not null references public.players (id) on delete cascade,
  note_id       uuid not null references public.device_notes (id) on delete cascade,
  attempts_used integer not null default 0,
  unlocked      boolean not null default false,
  unlocked_at   timestamptz,
  primary key (player_id, note_id)
);

alter table public.player_note_progress enable row level security;

drop policy if exists player_note_progress_own on public.player_note_progress;
create policy player_note_progress_own on public.player_note_progress
  for select to authenticated
  using (public.is_admin() or player_id = public.current_player_id());

grant select on public.player_note_progress to authenticated;


-- ---------------------------------------------------------------------------
-- open_device(), with a locked note's body left out
--
-- v39's version. Everything else about it is unchanged: the late hint, the
-- threads, the calls, the files.
-- ---------------------------------------------------------------------------

create or replace function public.open_device(p_device_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_me       uuid := public.current_player_id();
  v_admin    boolean := public.is_admin();
  v_device   public.devices;
  v_progress public.player_device_progress;
  v_open     boolean;
  v_allowed  integer;
  v_used     integer;
  v_out      jsonb;
begin
  select * into v_device from public.devices where id = p_device_id;
  if not found then
    raise exception 'No such device.';
  end if;

  if not v_admin and not exists (
    select 1 from public.session_device_access sa
    where sa.device_id = p_device_id
      and sa.session_id = public.current_session_id()
  ) then
    raise exception 'That device has not been released to your case.';
  end if;

  select * into v_progress
  from public.player_device_progress
  where player_id = v_me and device_id = p_device_id;

  v_open := v_device.password is null or v_admin
            or coalesce(v_progress.unlocked, false);

  v_allowed := v_device.max_attempts + coalesce(v_progress.extra_attempts, 0);
  v_used    := coalesce(v_progress.attempts_used, 0);

  v_out := jsonb_build_object(
    'id',            v_device.id,
    'kind',          v_device.kind,
    'label',         v_device.label,
    'owner_name',    v_device.owner_name,
    'lock_hint',     v_device.lock_hint,
    -- Held back until they have spent most of their goes.
    'late_hint',     case
                       when not v_open and v_used >= greatest(v_allowed - 2, 1)
                       then v_device.late_hint
                     end,
    'locked',        not v_open,
    'attempts_left', greatest(v_allowed - v_used, 0),
    'success_text',  case when v_open then v_device.success_text else null end
  );

  if not v_open then
    return v_out;
  end if;

  return v_out || jsonb_build_object(
    'threads', coalesce((
      select jsonb_agg(to_jsonb(th) order by th.sort_order, th.contact_name)
      from (
        select t.id, t.contact_name, t.contact_meta, t.sort_order,
               coalesce((
                 select jsonb_agg(to_jsonb(m) order by m.sort_order)
                 from (
                   select id, is_them, body, sent_label, sort_order
                   from public.device_messages
                   where thread_id = t.id
                   order by sort_order
                 ) m
               ), '[]'::jsonb) as messages
        from public.device_threads t
        where t.device_id = p_device_id
      ) th
    ), '[]'::jsonb),
    'calls', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.sort_order)
      from (
        select id, contact_name, direction, when_label, duration_label, sort_order
        from public.device_calls
        where device_id = p_device_id
        order by sort_order
      ) c
    ), '[]'::jsonb),
    -- A locked note comes back WITHOUT its body. Not hidden in the payload:
    -- absent from it, the same way a locked device's threads are.
    'notes', coalesce((
      select jsonb_agg(to_jsonb(n) order by n.sort_order)
      from (
        select dn.id, dn.title,
               case when dn.password is null
                         or v_admin
                         or coalesce(np.unlocked, false)
                    then dn.body end as body,
               dn.edited_label, dn.sort_order,
               (dn.password is not null
                and not v_admin
                and not coalesce(np.unlocked, false)) as locked,
               case when dn.password is not null
                         and not coalesce(np.unlocked, false)
                    then dn.lock_hint end as lock_hint
        from public.device_notes dn
        left join public.player_note_progress np
          on np.note_id = dn.id and np.player_id = v_me
        where dn.device_id = p_device_id
        order by dn.sort_order
      ) n
    ), '[]'::jsonb),
    'files', coalesce((
      select jsonb_agg(to_jsonb(f) order by f.sort_order)
      from (
        select id, folder, name, kind, body, image_url, size_label, sort_order
        from public.device_files
        where device_id = p_device_id
        order by sort_order
      ) f
    ), '[]'::jsonb)
  );
end;
$$;

grant execute on function public.open_device(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- Typing it in
--
-- Deliberately generous: no attempt limit. A locked note is optional colour,
-- and locking a team out of optional colour for the rest of the night is a
-- punishment with no story in it. The attempts are counted anyway, because
-- knowing how many goes a room had at something is worth having.
-- ---------------------------------------------------------------------------

create or replace function public.unlock_note(p_note_id uuid, p_guess text)
returns table (correct boolean, message text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_me    uuid := public.current_player_id();
  v_note  public.device_notes;
  v_guess text := coalesce(trim(p_guess), '');
  v_match boolean;
begin
  if v_me is null then
    raise exception 'No player profile for this account.';
  end if;

  select * into v_note from public.device_notes where id = p_note_id;
  if v_note.id is null then
    raise exception 'No such note.';
  end if;

  if not (public.is_admin() or exists (
    select 1 from public.session_device_access sa
    where sa.device_id = v_note.device_id
      and sa.session_id = public.current_session_id()
  )) then
    raise exception 'That device has not been released to your case.';
  end if;

  if v_note.password is null then
    return query select true, 'That note is not locked.'::text;
    return;
  end if;

  insert into public.player_note_progress (player_id, note_id)
  values (v_me, p_note_id)
  on conflict (player_id, note_id) do nothing;

  v_match := lower(v_guess) = lower(trim(v_note.password));

  update public.player_note_progress
     set attempts_used = attempts_used + 1,
         unlocked      = unlocked or v_match,
         unlocked_at   = case when v_match and not unlocked then now()
                              else unlocked_at end
   where player_id = v_me and note_id = p_note_id;

  if v_match then
    return query select true, 'It opens.'::text;
  else
    return query select false, 'Nothing happens.'::text;
  end if;
end;
$$;

grant execute on function public.unlock_note(uuid, text) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- select title, password is not null as locked from public.device_notes;
-- As a player with the phone open: the locked note comes back with
--   "locked": true and "body": null, and unlock_note() fills it in.
