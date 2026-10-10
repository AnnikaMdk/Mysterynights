-- ============================================================================
-- Mystery Nights — phase 27
--
-- Notes on a phone.
--
-- A handset carries three things worth seizing: who somebody talked to, who
-- they called, and the list of numbers they keep because they cannot remember
-- them. v25 built the first two. This is the third.
--
-- It is its own table rather than a thread the owner sent to himself, because
-- a note is not a message: it has no sender, no time it was delivered, and no
-- other end. Faking it as a conversation worked, and it read as a workaround.
--
-- Same rule as everything else on a device: no player SELECT policy. Notes
-- reach a player through open_device() and by no other route, so a locked
-- phone's notes are absent from the payload rather than hidden inside it.
--
-- Run AFTER schema-v25.sql. Idempotent: safe to re-run.
-- ============================================================================

create table if not exists public.device_notes (
  id         uuid primary key default gen_random_uuid(),
  device_id  uuid not null references public.devices (id) on delete cascade,
  title      text not null default 'Untitled',
  body       text not null default '',
  -- Free text, like the rest of a device's labels: "14 Nov", "last year",
  -- "edited 03:12". A note's date is flavour, never arithmetic.
  edited_label text,
  sort_order integer not null default 0
);

create index if not exists device_notes_device_idx
  on public.device_notes (device_id, sort_order);

alter table public.device_notes enable row level security;

drop policy if exists device_notes_manager_all on public.device_notes;
create policy device_notes_manager_all on public.device_notes for all
  to authenticated using (public.is_admin()) with check (public.is_admin());


-- ---------------------------------------------------------------------------
-- open_device(), with notes added
--
-- schema-v25's function, unchanged except for the notes key. Everything else
-- in it — the release check, the lock check, the shape of the payload — is
-- the same, and the comments there still apply.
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
  v_device   public.devices;
  v_progress public.player_device_progress;
  v_admin    boolean := public.is_admin();
  v_released boolean;
  v_open     boolean;
  v_allowed  integer;
  v_out      jsonb;
begin
  select * into v_device from public.devices d where d.id = p_device_id;
  if v_device.id is null then
    raise exception 'No such device.';
  end if;

  v_released := v_admin or exists (
    select 1 from public.session_device_access sa
    where sa.device_id = v_device.id
      and sa.session_id = public.current_session_id()
  );

  if not v_released then
    raise exception 'This device has not been released to you.';
  end if;

  select * into v_progress
  from public.player_device_progress
  where player_id = v_me and device_id = v_device.id;

  v_open := v_device.password is null or v_admin
            or coalesce(v_progress.unlocked, false);

  v_allowed := v_device.max_attempts + coalesce(v_progress.extra_attempts, 0);

  v_out := jsonb_build_object(
    'id',            v_device.id,
    'kind',          v_device.kind,
    'label',         v_device.label,
    'owner_name',    v_device.owner_name,
    'lock_hint',     v_device.lock_hint,
    'locked',        not v_open,
    'attempts_left', greatest(v_allowed - coalesce(v_progress.attempts_used, 0), 0),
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
                 select jsonb_agg(jsonb_build_object(
                          'id', m.id, 'is_them', m.is_them,
                          'body', m.body, 'sent_label', m.sent_label)
                        order by m.sort_order, m.id)
                 from public.device_messages m where m.thread_id = t.id
               ), '[]'::jsonb) as messages
        from public.device_threads t where t.device_id = v_device.id
      ) th
    ), '[]'::jsonb),

    'calls', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'contact_name', c.contact_name,
               'contact_meta', c.contact_meta, 'direction', c.direction,
               'duration_label', c.duration_label, 'called_label', c.called_label)
             order by c.sort_order, c.id)
      from public.device_calls c where c.device_id = v_device.id
    ), '[]'::jsonb),

    'notes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', n.id, 'title', n.title, 'body', n.body,
               'edited_label', n.edited_label)
             order by n.sort_order, n.id)
      from public.device_notes n where n.device_id = v_device.id
    ), '[]'::jsonb),

    'emails', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'from_name', e.from_name, 'from_addr', e.from_addr,
               'to_addr', e.to_addr, 'subject', e.subject, 'body', e.body,
               'sent_label', e.sent_label, 'unread', e.unread)
             order by e.sort_order, e.id)
      from public.device_emails e where e.device_id = v_device.id
    ), '[]'::jsonb),

    'files', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', f.id, 'folder', f.folder, 'name', f.name, 'kind', f.kind,
               'body', f.body, 'image_url', f.image_url, 'size_label', f.size_label)
             order by f.folder, f.sort_order, f.name)
      from public.device_files f where f.device_id = v_device.id
    ), '[]'::jsonb)
  );
end;
$$;

grant execute on function public.open_device(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- Check it worked
-- ---------------------------------------------------------------------------
-- select title, edited_label from public.device_notes order by sort_order;
-- As a player on a case with the phone released:
--   select public.open_device('<device id>') -> 'notes';
