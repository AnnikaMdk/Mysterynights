-- ============================================================================
-- Mystery Nights — phase 63
--
-- Keep the device passwords off the desk.
--
-- v25 let a player select a device's row once it was released to their case,
-- so that devices_public would resolve for them. The app only ever asked the
-- view, but the table answered anyone who asked it directly: one line in the
-- browser console returned the phone's code, the laptop's password, and the
-- late hint that is meant to wait until two tries are left.
--
-- Now locks have the arrangement devices should have had. The table is the
-- manager's alone. devices_public runs with its owner's rights, carries the
-- release rule itself, and has no secret column in it, so it is the only way
-- a player sees a device at all. open_device() and unlock_device() are
-- security definer and are not affected.
--
-- Run AFTER schema-v62.sql, which recreates devices_public. Running v62 again
-- afterwards puts the leak back, so if you ever rerun v62, rerun this too.
-- Idempotent: safe to re-run.
-- ============================================================================

create or replace view public.devices_public
with (security_invoker = false)
as
select d.id, d.storyline_id, d.kind, d.label, d.owner_name, d.lock_hint,
       (d.password is not null) as is_locked,
       d.max_attempts, d.sort_order, d.created_at,
       d.place_id,
       d.carryable
from public.devices d
where public.is_admin()
   or exists (
     select 1 from public.session_device_access sa
     where sa.device_id = d.id
       and sa.session_id = (select public.current_session_id())
   );

alter view public.devices_public set (security_invoker = false);
grant select on public.devices_public to anon, authenticated;

drop policy if exists devices_read on public.devices;
create policy devices_read on public.devices for select
  using (public.is_admin());


-- ---------------------------------------------------------------------------
-- Check it, signed in as a player whose case has the phone:
--
--   select password from public.devices;          -- no rows
--   select label, is_locked from public.devices_public;   -- the phone, true
-- ---------------------------------------------------------------------------
