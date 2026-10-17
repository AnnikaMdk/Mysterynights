-- ============================================================================
-- Mystery Nights — phase 39
--
-- A second hint, once they have had a few goes.
--
-- A device gets one hint line and it has to be written for the player who has
-- not tried yet, so it cannot say much. "Six digits" is honest and useless to
-- somebody on their fourth attempt with two left.
--
-- So a device may carry a late hint as well. It is withheld until a team has
-- spent most of what they have, and then it appears under the first one. The
-- rule lives in open_device(), not in the browser, for the same reason every
-- other answer does: a hint a page could read early is a hint a page can be
-- made to read early.
--
-- Shown once attempts_used is within two of the allowance — on the fourth go
-- of five, and still with two left to use it.
--
-- Run AFTER schema-v25.sql. Idempotent: safe to re-run.
-- ============================================================================

alter table public.devices
  add column if not exists late_hint text;

comment on column public.devices.late_hint is
  'A second hint, released by open_device() only once a player is within two '
  'attempts of the limit. Null means there is no second hint.';


-- ---------------------------------------------------------------------------
-- open_device(), with the late hint folded into the locked payload
--
-- Everything else is v27's version unchanged: the notes key, the threads,
-- the calls, the files.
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
    'notes', coalesce((
      select jsonb_agg(to_jsonb(n) order by n.sort_order)
      from (
        select id, title, body, edited_label, sort_order
        from public.device_notes
        where device_id = p_device_id
        order by sort_order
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
-- Check it worked
-- ---------------------------------------------------------------------------
-- select label, lock_hint, late_hint from public.devices;
-- As a player on a locked device: the late_hint key is null until the fourth
-- go of five, and carries the line from then on.
