-- =============================================================================
-- Found47 admin: database, security rules and media storage.
-- Safe to run more than once (every statement is idempotent).
--
-- Roles (enforced here, not just in the dashboard):
--   owner  - everything, plus approving staff and changing roles
--   admin  - publish/restore the website, bookings, enquiries, calendar, settings
--   editor - edit website drafts, venues, offers and media; no customer data,
--            cannot publish
-- New sign-ups get no role (pending) until the owner approves them.
-- The account whose email is in app_config.owner_email becomes owner on sign-up.
-- =============================================================================

-- ---------- Roles and team ----------
do $$ begin
  create type public.staff_role as enum ('owner', 'admin', 'editor');
exception when duplicate_object then null; end $$;

create table if not exists public.app_config (
  key text primary key,
  value text not null
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.staff_role,          -- null = pending approval
  created_at timestamptz not null default now()
);

create or replace function public.role_rank(r public.staff_role)
returns int language sql immutable as $$
  select case r when 'owner' then 3 when 'admin' then 2 when 'editor' then 1 else 0 end
$$;

-- True when the signed-in user has at least `min_role`
create or replace function public.can(min_role public.staff_role)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select public.role_rank(p.role) from public.profiles p where p.id = auth.uid()), 0)
         >= public.role_rank(min_role)
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  owner_email text := (select value from public.app_config where key = 'owner_email');
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when owner_email is not null and lower(new.email) = lower(owner_email)
         then 'owner'::public.staff_role end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Owner-only role changes. Owners cannot change their own role (no lock-out).
create or replace function public.set_member_role(member uuid, new_role public.staff_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.can('owner') then raise exception 'Only the owner can change roles'; end if;
  if member = auth.uid() then raise exception 'You cannot change your own role'; end if;
  update public.profiles set role = new_role where id = member;
end $$;

create or replace function public.update_my_name(new_name text)
returns void language sql security definer set search_path = public as $$
  update public.profiles set full_name = left(coalesce(new_name, ''), 120) where id = auth.uid()
$$;

-- ---------- Website content: one draft, many published versions ----------
create table if not exists public.site_draft (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

create table if not exists public.site_versions (
  id bigint generated always as identity primary key,
  data jsonb not null,
  note text,
  published_at timestamptz not null default now(),
  published_by uuid references public.profiles (id) on delete set null,
  published_by_email text
);

-- Anyone (the public website) can read the latest published version
create or replace function public.get_published_site()
returns jsonb language sql stable security definer set search_path = public as $$
  select data from public.site_versions order by id desc limit 1
$$;

-- Staff preview: the draft, or a specific past version
create or replace function public.get_preview_site(version_id bigint default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can('editor') then raise exception 'Not allowed'; end if;
  if version_id is null then
    return (select data from public.site_draft where id = 1);
  end if;
  return (select data from public.site_versions where id = version_id);
end $$;

-- Save the draft. Refuses if someone else saved since `base` (no silent overwrites).
create or replace function public.save_draft(new_data jsonb, base timestamptz)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare current_ts timestamptz; stamp timestamptz := clock_timestamp();
begin
  if not public.can('editor') then raise exception 'Not allowed'; end if;
  select updated_at into current_ts from public.site_draft where id = 1;
  if current_ts is not null and base is not null and current_ts > base then
    raise exception 'conflict: the draft was changed by someone else';
  end if;
  insert into public.site_draft (id, data, updated_at, updated_by)
  values (1, new_data, stamp, auth.uid())
  on conflict (id) do update set data = excluded.data, updated_at = stamp, updated_by = auth.uid();
  return stamp;
end $$;

create or replace function public.publish_site(note text default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare new_id bigint; draft jsonb;
begin
  if not public.can('admin') then raise exception 'Only admins can publish'; end if;
  select data into draft from public.site_draft where id = 1;
  if draft is null then raise exception 'There is no draft to publish'; end if;
  insert into public.site_versions (data, note, published_by, published_by_email)
  values (draft, left(note, 300), auth.uid(), (select email from public.profiles where id = auth.uid()))
  returning id into new_id;
  return new_id;
end $$;

-- Copy a past version back into the draft (publish it to make it live)
create or replace function public.restore_version(version_id bigint)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare stamp timestamptz := clock_timestamp(); old jsonb;
begin
  if not public.can('admin') then raise exception 'Only admins can restore versions'; end if;
  select data into old from public.site_versions where id = version_id;
  if old is null then raise exception 'Version not found'; end if;
  update public.site_draft set data = old, updated_at = stamp, updated_by = auth.uid() where id = 1;
  return stamp;
end $$;

-- ---------- Media library ----------
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  url text not null,
  kind text not null check (kind in ('image', 'video')),
  mime text,
  size bigint,
  width int,
  height int,
  title text,
  alt text,
  venue_id text,
  event_type text,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null
);
create index if not exists media_created_idx on public.media (created_at desc);

-- ---------- Bookings, enquiries, notes, reminders, blocked dates ----------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'enquiry' check (kind in ('enquiry', 'booking')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  name text not null,
  phone text,
  email text,
  event_date date,
  hours int check (hours between 1 and 24),
  event_type text,
  guests int check (guests between 0 and 10000),
  venue_id text,
  message text,
  quoted_total int,
  source text not null default 'website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_date_idx on public.bookings (event_date);
create index if not exists bookings_created_idx on public.bookings (created_at desc);

create table if not exists public.booking_notes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  body text not null,
  author uuid references public.profiles (id) on delete set null,
  author_email text,
  created_at timestamptz not null default now()
);
create index if not exists booking_notes_booking_idx on public.booking_notes (booking_id);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings (id) on delete cascade,
  title text not null,
  due_at timestamptz not null,
  done boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists reminders_due_idx on public.reminders (due_at) where not done;

create table if not exists public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  venue_id text,                   -- null = the whole property
  reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists blocked_dates_unique on public.blocked_dates (day, coalesce(venue_id, ''));

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- Public enquiry / booking request from the website. Validates every field and
-- rate-limits repeat submissions; the public can never read bookings back.
create or replace function public.submit_enquiry(payload jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(payload ->> 'name', ''));
  v_phone text := nullif(btrim(coalesce(payload ->> 'phone', '')), '');
  v_email text := nullif(lower(btrim(coalesce(payload ->> 'email', ''))), '');
  v_kind text := coalesce(payload ->> 'kind', 'enquiry');
  v_date date := nullif(payload ->> 'event_date', '')::date;
  v_hours int := nullif(payload ->> 'hours', '')::int;
  v_guests int := nullif(payload ->> 'guests', '')::int;
  recent int;
  new_id uuid;
begin
  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'Please enter your name'; end if;
  if v_phone is null and v_email is null then raise exception 'Please add a phone number or email'; end if;
  if v_phone is not null and v_phone !~ '^[0-9+()\-\s]{6,20}$' then raise exception 'Please check the phone number'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please check the email address'; end if;
  if v_kind not in ('enquiry', 'booking') then v_kind := 'enquiry'; end if;
  if v_date is not null and v_date < current_date then raise exception 'Please choose a future date'; end if;
  if v_hours is not null and (v_hours < 1 or v_hours > 24) then v_hours := null; end if;
  if v_guests is not null and (v_guests < 0 or v_guests > 10000) then v_guests := null; end if;

  select count(*) into recent from public.bookings
  where created_at > now() - interval '1 hour'
    and ((v_phone is not null and phone = v_phone) or (v_email is not null and email = v_email));
  if recent >= 5 then raise exception 'Too many requests. Please message us on WhatsApp instead.'; end if;

  insert into public.bookings (kind, name, phone, email, event_date, hours, event_type, guests, venue_id, message, quoted_total, source)
  values (
    v_kind, v_name, v_phone, v_email, v_date, v_hours,
    left(nullif(payload ->> 'event_type', ''), 80), v_guests,
    left(nullif(payload ->> 'venue_id', ''), 80),
    left(nullif(payload ->> 'message', ''), 2000),
    nullif(payload ->> 'quoted_total', '')::int,
    'website'
  ) returning id into new_id;
  return new_id;
end $$;

-- Dates the public calendar should show as unavailable (no customer details)
create or replace function public.get_unavailable_dates(from_day date, to_day date)
returns table (day date, venue_id text) language sql stable security definer set search_path = public as $$
  select b.day, b.venue_id from public.blocked_dates b
  where b.day between from_day and least(to_day, from_day + 400)
  union
  select k.event_date, k.venue_id from public.bookings k
  where k.status = 'confirmed' and k.event_date between from_day and least(to_day, from_day + 400)
$$;

-- ---------- Row level security ----------
alter table public.app_config enable row level security;
alter table public.profiles enable row level security;
alter table public.site_draft enable row level security;
alter table public.site_versions enable row level security;
alter table public.media enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_notes enable row level security;
alter table public.reminders enable row level security;
alter table public.blocked_dates enable row level security;

revoke all on public.app_config, public.profiles, public.site_draft, public.site_versions, public.media,
  public.bookings, public.booking_notes, public.reminders, public.blocked_dates from anon;
grant select, insert, update, delete on public.profiles, public.site_draft, public.site_versions, public.media,
  public.bookings, public.booking_notes, public.reminders, public.blocked_dates to authenticated;
revoke all on public.app_config from authenticated;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.can('admin'));

drop policy if exists draft_read on public.site_draft;
create policy draft_read on public.site_draft for select to authenticated using (public.can('editor'));

drop policy if exists versions_read on public.site_versions;
create policy versions_read on public.site_versions for select to authenticated using (public.can('editor'));

drop policy if exists media_all on public.media;
create policy media_all on public.media for all to authenticated
  using (public.can('editor')) with check (public.can('editor'));

drop policy if exists bookings_all on public.bookings;
create policy bookings_all on public.bookings for all to authenticated
  using (public.can('admin')) with check (public.can('admin'));

drop policy if exists notes_all on public.booking_notes;
create policy notes_all on public.booking_notes for all to authenticated
  using (public.can('admin')) with check (public.can('admin'));

drop policy if exists reminders_all on public.reminders;
create policy reminders_all on public.reminders for all to authenticated
  using (public.can('admin')) with check (public.can('admin'));

drop policy if exists blocked_all on public.blocked_dates;
create policy blocked_all on public.blocked_dates for all to authenticated
  using (public.can('admin')) with check (public.can('admin'));

-- Functions: lock down, then grant what each audience needs
-- (Postgres lets PUBLIC execute new functions by default, so revoke from it too)
revoke execute on all functions in schema public from public, anon;
grant execute on function public.get_published_site() to anon, authenticated;
grant execute on function public.submit_enquiry(jsonb) to anon, authenticated;
grant execute on function public.get_unavailable_dates(date, date) to anon, authenticated;
grant execute on function public.can(public.staff_role) to authenticated;
grant execute on function public.get_preview_site(bigint) to authenticated;
grant execute on function public.save_draft(jsonb, timestamptz) to authenticated;
grant execute on function public.publish_site(text) to authenticated;
grant execute on function public.restore_version(bigint) to authenticated;
grant execute on function public.set_member_role(uuid, public.staff_role) to authenticated;
grant execute on function public.update_my_name(text) to authenticated;

-- ---------- Media storage (public read, staff write) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_objects_insert on storage.objects;
create policy media_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.can('editor'));
drop policy if exists media_objects_update on storage.objects;
create policy media_objects_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.can('editor'));
drop policy if exists media_objects_delete on storage.objects;
create policy media_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.can('editor'));
-- Deleting through the Storage API needs to read the object row (the bucket is public anyway)
drop policy if exists media_objects_read on storage.objects;
create policy media_objects_read on storage.objects for select to authenticated
  using (bucket_id = 'media');
