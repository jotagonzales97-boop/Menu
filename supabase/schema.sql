-- Directory of Me Gusta Sucre on Supabase. Run once in the SQL editor of a new project, then:
--   1. Authentication > Users: add the team's accounts. Leave sign-ups on (businesses make their own account on
--      the site) with e-mail confirmation off, or they will have to confirm before they can come in.
--   2. insert into admins (user_id) select id from auth.users where email = '<the account>';
--   3. In Vercel set VITE_DIRECTORY_URL and VITE_DIRECTORY_KEY (the anon key, never the service one) and redeploy.

create table admins (user_id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security;

create function is_admin() returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create table listings (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  kind text not null check (kind in ('business', 'event')),
  category text not null check (category in ('see', 'eat', 'do', 'shop', 'sleep', 'learn')),
  name text not null check (char_length(name) between 1 and 60),
  short text not null default '' check (char_length(short) <= 110),
  story text not null default '' check (char_length(story) <= 600),
  address text not null default '' check (char_length(address) <= 120),
  whatsapp text not null default '' check (whatsapp ~ '^[0-9]{0,15}$'),
  link text not null default '' check (link = '' or (link ~ '^https://' and char_length(link) <= 200)),
  hours text not null default '' check (char_length(hours) <= 80),
  price text not null default '' check (char_length(price) <= 40),
  lasts text not null default '' check (char_length(lasts) <= 40),
  day date,
  photo text not null default '' check (char_length(photo) <= 400 and photo !~ '^data:'),
  gallery text[] not null default '{}' check (coalesce(array_length(gallery, 1), 0) <= 3 and char_length(gallery::text) <= 1300),
  -- the account that sent it, when it had one
  owner uuid references auth.users on delete set null,
  status text not null default 'pending' check (status in ('draft', 'pending', 'live', 'paused', 'blocked')),
  plan text not null default 'free' check (plan in ('free', 'featured', 'cover')),
  plan_until date,
  boost smallint not null default 0 check (boost between 0 and 3),
  stars smallint not null default 0 check (stars between 0 and 3),
  created_at date not null default current_date,
  sample boolean not null default false
);

-- What only the team may read: who sent it, and the numbers.
create table listing_private (
  listing_id text primary key references listings on delete cascade,
  person text not null default '' check (char_length(person) <= 60),
  phone text not null default '' check (phone ~ '^[0-9]{0,15}$'),
  wants text not null default 'free' check (wants in ('free', 'featured', 'cover')),
  note text not null default '' check (char_length(note) <= 300),
  views integer not null default 0,
  clicks integer not null default 0,
  saves integer not null default 0
);

-- Requests about a listing: a correction, taking it off, or a problem somebody saw.
create table listing_asks (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  listing_id text not null references listings on delete cascade,
  kind text not null check (kind in ('edit', 'remove', 'report')),
  person text not null default '' check (char_length(person) <= 60),
  phone text not null default '' check (phone ~ '^[0-9]{0,15}$'),
  note text not null default '' check (char_length(note) <= 300),
  proposal jsonb check (char_length(proposal::text) <= 5000),
  sent_at timestamptz not null default now()
);
create index on listing_asks (listing_id);

alter table listings enable row level security;
alter table listing_private enable row level security;
alter table listing_asks enable row level security;
create policy "everyone reads what is live" on listings for select using (status = 'live');
create policy "the team does everything" on listings for all to authenticated using (is_admin()) with check (is_admin());
create policy "only the team" on listing_private for all to authenticated using (is_admin()) with check (is_admin());
create policy "only the team" on listing_asks for all to authenticated using (is_admin()) with check (is_admin());

-- Whether a number sent something that ended up blocked. Not open to anyone from outside.
create function is_blocked(number text) returns boolean language sql stable security definer set search_path = '' as $$
  select number <> '' and exists (
    select 1 from public.listing_private p join public.listings l on l.id = p.listing_id where l.status = 'blocked' and p.phone = number)
$$;

-- The one way in for a business: whatever it sends, it enters as pending, on the free plan and without stars.
create function submit_listing(listing jsonb, contact jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.is_blocked(coalesce(contact->>'phone', '')) then raise exception 'blocked'; end if;
  if (select count(*) from public.listings where status = 'pending') >= 300 then raise exception 'too many waiting'; end if;
  delete from public.listings where id = listing->>'id' and status = 'draft' and owner = auth.uid();
  insert into public.listings (owner, gallery, id, kind, category, name, short, story, address, whatsapp, link, hours, price, lasts, day, photo)
  values (auth.uid(), array(select jsonb_array_elements_text(coalesce(listing->'gallery', '[]'::jsonb))), listing->>'id', listing->>'kind', listing->>'category', listing->>'name', coalesce(listing->>'short', ''), coalesce(listing->>'story', ''),
          coalesce(listing->>'address', ''), coalesce(listing->>'whatsapp', ''), coalesce(listing->>'link', ''), coalesce(listing->>'hours', ''),
          coalesce(listing->>'price', ''), coalesce(listing->>'lasts', ''),
          nullif(listing->>'day', '')::date, coalesce(listing->>'photo', ''));
  insert into public.listing_private (listing_id, person, phone, wants)
  values (listing->>'id', coalesce(contact->>'person', ''), coalesce(contact->>'phone', ''), coalesce(contact->>'wants', 'free'));
end $$;

-- The one way to ask for something about a listing that is shown. It changes nothing: the team decides.
create function ask_listing(about text, ask jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.is_blocked(coalesce(ask->>'phone', '')) then raise exception 'blocked'; end if;
  if not exists (select 1 from public.listings where id = about and status = 'live') then raise exception 'unknown listing'; end if;
  if (select count(*) from public.listing_asks where listing_id = about) >= 10 then raise exception 'too many waiting'; end if;
  insert into public.listing_asks (id, listing_id, kind, person, phone, note, proposal)
  values (ask->>'id', about, ask->>'kind', coalesce(ask->>'person', ''), coalesce(ask->>'phone', ''), coalesce(ask->>'note', ''), nullif(ask->'proposal', 'null'::jsonb));
end $$;

-- Visits, a handful at a time: {"<id>": {"views": 2, "clicks": 1, "saves": 1}}. No single call can add much.
create function track_listings(counts jsonb) returns void language sql security definer set search_path = '' as $$
  update public.listing_private p
  set views = p.views + least(greatest(coalesce((c.value->>'views')::int, 0), 0), 20),
      clicks = p.clicks + least(greatest(coalesce((c.value->>'clicks')::int, 0), 0), 20),
      saves = p.saves + least(greatest(coalesce((c.value->>'saves')::int, 0), 0), 20)
  from jsonb_each(counts) c where p.listing_id = c.key
$$;

-- Whoever publishes sees their own, drafts too, and only they can touch a draft.
create function my_listings() returns setof listings language sql stable security definer set search_path = '' as
  $$ select * from public.listings where owner = auth.uid() order by created_at desc $$;

create function save_draft(listing jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'signed out'; end if;
  delete from public.listings where id = listing->>'id' and status = 'draft' and owner = auth.uid();
  if (select count(*) from public.listings where owner = auth.uid() and status = 'draft') >= 20 then raise exception 'too many drafts'; end if;
  insert into public.listings (owner, status, gallery, id, kind, category, name, short, story, address, whatsapp, link, hours, price, lasts, day, photo)
  values (auth.uid(), 'draft', array(select jsonb_array_elements_text(coalesce(listing->'gallery', '[]'::jsonb))),
          listing->>'id', listing->>'kind', listing->>'category', listing->>'name', coalesce(listing->>'short', ''), coalesce(listing->>'story', ''),
          coalesce(listing->>'address', ''), coalesce(listing->>'whatsapp', ''), coalesce(listing->>'link', ''), coalesce(listing->>'hours', ''),
          coalesce(listing->>'price', ''), coalesce(listing->>'lasts', ''), nullif(listing->>'day', '')::date, coalesce(listing->>'photo', ''));
end $$;

create function remove_draft(about text) returns void language sql security definer set search_path = '' as
  $$ delete from public.listings where id = about and status = 'draft' and owner = auth.uid() $$;

-- "I am going": one answer per device and event or feast.
create table rsvps (
  subject text not null check (char_length(subject) between 1 and 60),
  voter text not null check (char_length(voter) between 8 and 60),
  name text not null default '' check (char_length(name) <= 60),
  answer text not null check (answer in ('yes', 'no')),
  sent_at timestamptz not null default now(),
  primary key (subject, voter)
);
alter table rsvps enable row level security;

create function set_rsvp(about text, voter text, name text, answer text) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.rsvps r where r.subject = about and r.voter = set_rsvp.voter;
  if answer is null then return; end if;
  if (select count(*) from public.rsvps r where r.subject = about) >= 2000 then raise exception 'full'; end if;
  insert into public.rsvps (subject, voter, name, answer) values (about, set_rsvp.voter, coalesce(set_rsvp.name, ''), set_rsvp.answer);
end $$;

create function going_to(about text) returns bigint language sql stable security definer set search_path = '' as
  $$ select count(*) from public.rsvps where subject = about and answer = 'yes' $$;

-- Names are only for whoever holds the event, and for the team.
create function guests_of(about text) returns table (name text, answer text) language sql stable security definer set search_path = '' as $$
  select r.name, r.answer from public.rsvps r
  where r.subject = about and (public.is_admin() or exists (select 1 from public.listings l where l.id = about and l.owner = auth.uid()))
  order by r.sent_at
$$;

revoke execute on function my_listings, save_draft, remove_draft, set_rsvp, going_to, guests_of from public, anon, authenticated;
grant execute on function set_rsvp, going_to to anon, authenticated;
grant execute on function my_listings, save_draft, remove_draft, guests_of to authenticated;

revoke execute on function submit_listing, ask_listing, track_listings, is_admin, is_blocked from public, anon, authenticated;
grant execute on function submit_listing, ask_listing, track_listings to anon, authenticated;
grant execute on function is_admin to authenticated;

-- Pictures: anyone may add a small one, everyone sees them, only the team changes or deletes them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 400000, array['image/webp', 'image/jpeg']);
create policy "add a listing photo" on storage.objects for insert to anon, authenticated with check (bucket_id = 'listing-photos');
create policy "the team manages listing photos" on storage.objects for all to authenticated using (bucket_id = 'listing-photos' and public.is_admin());

-- The houses of the brand.
insert into listings (id, kind, category, name, short, address, photo, status, stars) values
  ('me-gusta-cafe', 'business', 'eat', 'Me Gusta Café', 'Café boliviano, tortas del día y un patio verde.', 'Bolívar #603, Sucre', 'cafe', 'live', 3),
  ('me-gusta-spanish', 'business', 'learn', 'Me Gusta Spanish', 'Español con profesores de aquí. Desde una semana.', 'Audiencia #97, Sucre', 'school', 'live', 3),
  ('me-gusta-sucre-inn', 'business', 'sleep', 'Me Gusta Sucre Inn', 'Pleno centro, terraza y silencio de verdad.', 'La Paz #571, Sucre', 'room', 'live', 3);
insert into listing_private (listing_id) select id from listings;
