-- ============================================================================
-- Mystery Nights — phase 47
--
-- Give the phone its calls back, and the laptop its mail.
--
-- schema-v39.sql rewrote open_device() by hand to add the late hint, and in
-- doing so lost three things that v27 had:
--
--   * the calls' contact_meta, so the phone's recents had no numbers;
--   * their called_label, renamed in the select to when_label — which is not
--     a column, so the function RAISED as soon as a device had any calls at
--     all. The phone has six. Opening it returned 400, and the screen, which
--     said the same sentence for every failure, reported it as the device not
--     being released to the case. It was released the whole time.
--   * the entire emails block, so the laptop returned no mail — including the
--     message from Dr Osei, which is the only thing pointing a team at Cole's
--     suspension and therefore at the whole of arc five.
--
-- schema-v42.sql inherited all of it. This is v42's function with those two
-- places patched and nothing else touched: the late hint, the locked notes
-- and the access check are exactly as they were.
--
-- Run AFTER schema-v42.sql. Idempotent: safe to re-run.
-- ============================================================================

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
        select id, contact_name, contact_meta, direction,
               duration_label, called_label, sort_order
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
    'emails', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.sort_order)
      from (
        select id, from_name, from_addr, to_addr, subject, body,
               sent_label, unread, sort_order
        from public.device_emails
        where device_id = p_device_id
        order by sort_order
      ) e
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
-- Check it
--
--   select jsonb_array_length(public.open_device(
--     '0c2a0008-0000-4000-8000-000000000001'::uuid) -> 'calls');
--
-- Six, for Hale's phone, once it is unlocked. And 'emails' on the laptop
-- should hold the message from osei.k@cia.gov.
-- ---------------------------------------------------------------------------
