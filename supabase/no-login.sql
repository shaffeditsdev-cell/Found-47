-- =============================================================================
-- No-login mode for the admin dashboard. Run AFTER setup.sql.
--
-- While app_config.open_dashboard = 'true', visitors who are not signed in get
-- admin rights: they can edit and publish the website, and read and change
-- bookings, enquiries, the calendar and media. Team management stays owner-only.
--
-- WARNING: this means anyone who opens /admin/ can do all of that, including
-- reading customers' names, phone numbers and emails.
--
-- Turn it OFF again (instantly, no redeploy) with:
--   update public.app_config set value = 'false' where key = 'open_dashboard';
-- Re-running setup.sql also removes no-login mode completely.
-- =============================================================================

insert into public.app_config (key, value) values ('open_dashboard', 'true')
on conflict (key) do update set value = 'true';

-- Signed-out visitors count as admin while the switch is on
create or replace function public.can(min_role public.staff_role)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then
      coalesce((select value from public.app_config where key = 'open_dashboard'), 'false') = 'true'
      and public.role_rank(min_role) <= public.role_rank('admin')
    else
      coalesce((select public.role_rank(p.role) from public.profiles p where p.id = auth.uid()), 0)
        >= public.role_rank(min_role)
  end
$$;

grant select, insert, update, delete on public.site_draft, public.site_versions, public.media,
  public.bookings, public.booking_notes, public.reminders, public.blocked_dates to anon;

drop policy if exists draft_read on public.site_draft;
create policy draft_read on public.site_draft for select to anon, authenticated using (public.can('editor'));
drop policy if exists versions_read on public.site_versions;
create policy versions_read on public.site_versions for select to anon, authenticated using (public.can('editor'));
drop policy if exists media_all on public.media;
create policy media_all on public.media for all to anon, authenticated
  using (public.can('editor')) with check (public.can('editor'));
drop policy if exists bookings_all on public.bookings;
create policy bookings_all on public.bookings for all to anon, authenticated
  using (public.can('admin')) with check (public.can('admin'));
drop policy if exists notes_all on public.booking_notes;
create policy notes_all on public.booking_notes for all to anon, authenticated
  using (public.can('admin')) with check (public.can('admin'));
drop policy if exists reminders_all on public.reminders;
create policy reminders_all on public.reminders for all to anon, authenticated
  using (public.can('admin')) with check (public.can('admin'));
drop policy if exists blocked_all on public.blocked_dates;
create policy blocked_all on public.blocked_dates for all to anon, authenticated
  using (public.can('admin')) with check (public.can('admin'));

grant execute on function public.can(public.staff_role) to anon;
grant execute on function public.get_preview_site(bigint) to anon;
grant execute on function public.save_draft(jsonb, timestamptz) to anon;
grant execute on function public.publish_site(text) to anon;
grant execute on function public.restore_version(bigint) to anon;

drop policy if exists media_objects_insert on storage.objects;
create policy media_objects_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'media' and public.can('editor'));
drop policy if exists media_objects_update on storage.objects;
create policy media_objects_update on storage.objects for update to anon, authenticated
  using (bucket_id = 'media' and public.can('editor'));
drop policy if exists media_objects_delete on storage.objects;
create policy media_objects_delete on storage.objects for delete to anon, authenticated
  using (bucket_id = 'media' and public.can('editor'));
drop policy if exists media_objects_read on storage.objects;
create policy media_objects_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'media');
