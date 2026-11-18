create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 48),
  show_aquarium boolean not null default true,
  show_details boolean not null default false,
  coins integer not null default 0
);

create table public.tanks (
  owner uuid references public.profiles on delete cascade,
  slot integer check (slot between 0 and 2),
  name text not null check (char_length(name) between 1 and 40),
  collection text not null check (collection in ('tropical-reef','freshwater','sharks-rays','deep-sea','jellyfish','crustaceans','mollusks','marine-invertebrates')),
  decorations jsonb not null default '[]' check (jsonb_typeof(decorations) = 'array' and jsonb_array_length(decorations) <= 16),
  maintained_at timestamptz not null default now(),
  primary key (owner, slot)
);

create table public.friendships (
  requester uuid references public.profiles on delete cascade,
  recipient uuid references public.profiles on delete cascade,
  accepted boolean not null default false,
  check (requester <> recipient),
  primary key (requester, recipient)
);
create unique index friendship_pair on public.friendships(least(requester,recipient), greatest(requester,recipient));

create table public.events (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references public.profiles on delete cascade,
  guest uuid not null references public.profiles on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  kind text not null check (kind in ('shared','challenge')),
  minutes integer not null check (minutes between 5 and 240),
  starts_at timestamptz not null,
  status text not null default 'invited' check (status in ('invited','accepted','declined','complete')),
  host_seconds integer not null default 0,
  guest_seconds integer not null default 0,
  host_finished boolean not null default false,
  guest_finished boolean not null default false,
  winner uuid references public.profiles on delete set null,
  check (host <> guest)
);

create table public.focus_runs (
  id uuid primary key,
  owner uuid not null,
  tank integer not null,
  event_id uuid references public.events on delete cascade,
  task text not null check (char_length(task) between 1 and 120),
  minutes integer not null check (minutes between 5 and 240),
  collection text not null,
  started_at timestamptz not null default clock_timestamp(),
  foreign key (owner, tank) references public.tanks on delete cascade
);

create table public.sessions (
  id uuid primary key,
  owner uuid not null,
  tank integer not null,
  event_id uuid references public.events on delete set null,
  task text not null check (char_length(task) between 1 and 120),
  minutes integer not null check (minutes between 5 and 240),
  notes text not null default '' check (char_length(notes) <= 2000),
  completed_at timestamptz not null default now(),
  foreign key (owner, tank) references public.tanks on delete cascade
);
create index session_owner_date on public.sessions(owner, completed_at desc);

create table public.catches (
  session_id uuid primary key references public.sessions on delete cascade,
  species text not null,
  collection text not null,
  rarity text not null,
  value integer not null,
  disposition text not null default 'pending' check (disposition in ('pending','kept','exchanged')),
  visible boolean not null default true
);

create table public.species_catalog (
  collection text primary key,
  species text[] not null check (cardinality(species) = 5)
);
insert into public.species_catalog values
('tropical-reef',array['Ocellaris clownfish','Blue tang','Royal gramma','Copperband butterflyfish','Flame angelfish']),
('freshwater',array['Betta','Discus','Fancy goldfish','Koi','Neon tetra']),
('sharks-rays',array['Hammerhead shark','Whale shark','Manta ray','Blue-spotted stingray','Epaulette shark']),
('deep-sea',array['Anglerfish','Lanternfish','Barreleye','Gulper eel','Vampire squid']),
('jellyfish',array['Moon jelly','Sea nettle','Lion''s mane jelly','Comb jelly','Upside-down jelly']),
('crustaceans',array['Hermit crab','Mantis shrimp','Cleaner shrimp','Spiny lobster','Porcelain crab']),
('mollusks',array['Common octopus','Cuttlefish','Chambered nautilus','Blue dragon sea slug','Bobtail squid']),
('marine-invertebrates',array['Sunflower star','Sea urchin','Anemone','Sea cucumber','Glass sponge']);

alter table public.profiles enable row level security;
alter table public.tanks enable row level security;
alter table public.friendships enable row level security;
alter table public.events enable row level security;
alter table public.focus_runs enable row level security;
alter table public.sessions enable row level security;
alter table public.catches enable row level security;
alter table public.species_catalog enable row level security;
revoke all on public.profiles,public.tanks,public.friendships,public.events,public.focus_runs,public.sessions,public.catches,public.species_catalog from anon,authenticated;
grant select on public.profiles,public.tanks,public.events,public.sessions,public.catches,public.species_catalog to authenticated;
grant update(show_aquarium,show_details) on public.profiles to authenticated;
grant update(name,collection,decorations,maintained_at) on public.tanks to authenticated;

create policy own_profile on public.profiles for select to authenticated using (id = auth.uid());
create policy update_profile on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy own_tank on public.tanks for select to authenticated using (owner = auth.uid());
create policy update_tank on public.tanks for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy own_sessions on public.sessions for select to authenticated using (owner = auth.uid());
create policy own_catches on public.catches for select to authenticated
  using (exists(select 1 from public.sessions s where s.id = session_id and s.owner = auth.uid()));
create policy event_members on public.events for select to authenticated using (auth.uid() in (host,guest));
create policy read_catalog on public.species_catalog for select to authenticated using (true);

create function public.setup_profile(handle text, label text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into public.profiles(id, username, display_name) values (auth.uid(),lower(trim(handle)),trim(label))
    on conflict (id) do nothing;
  insert into public.tanks(owner,slot,name,collection,decorations)
    select auth.uid(), d.slot,d.name,d.collection,
      '[{"id":"coral","type":"coral","color":"coral","x":0.13,"y":0.79},{"id":"grass","type":"grass","color":"mint","x":0.32,"y":0.83},{"id":"rocks","type":"rocks","color":"natural","x":0.69,"y":0.87},{"id":"driftwood","type":"driftwood","color":"natural","x":0.85,"y":0.92}]'::jsonb
    from (values (0,'Study Reef','tropical-reef'),(1,'Work Cove','freshwater'),(2,'Personal Lagoon','jellyfish')) d(slot,name,collection)
    on conflict do nothing;
end $$;

create function public.friend_list() returns table(id uuid, username text, display_name text, state text)
language sql security definer set search_path = '' as $$
  select p.id,p.username,p.display_name,
    case when f.accepted then 'friend' when f.recipient = auth.uid() then 'incoming' else 'sent' end
  from public.friendships f join public.profiles p
    on p.id = case when f.requester = auth.uid() then f.recipient else f.requester end
  where auth.uid() in (f.requester,f.recipient)
  order by p.display_name;
$$;

create function public.request_friend(handle text) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  select id into target from public.profiles where username = lower(trim(leading '@' from trim(handle)));
  if target is null or target = auth.uid() then raise exception 'Choose another registered username'; end if;
  insert into public.friendships(requester,recipient) values (auth.uid(),target) on conflict do nothing;
end $$;

create function public.respond_friend(other_id uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if accept then
    update public.friendships set accepted = true where requester = other_id and recipient = auth.uid();
  else
    delete from public.friendships where requester = other_id and recipient = auth.uid() and not accepted;
  end if;
end $$;

create function public.visit_friend(other_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare sharing public.profiles%rowtype;
begin
  if not exists(select 1 from public.friendships where accepted and
      ((requester = auth.uid() and recipient = other_id) or (recipient = auth.uid() and requester = other_id))) then
    raise exception 'You can only visit accepted friends';
  end if;
  select * into sharing from public.profiles where id = other_id;
  if not sharing.show_aquarium then return null; end if;
  return jsonb_build_object(
    'tanks', coalesce((select jsonb_agg(to_jsonb(t) order by t.slot) from public.tanks t where t.owner=other_id),'[]'::jsonb),
    'fish', coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'tank',s.tank,'species',c.species,'collection',c.collection,'rarity',c.rarity)
      || case when sharing.show_details then jsonb_build_object('task',s.task,'notes',s.notes,'minutes',s.minutes,'completed_at',s.completed_at) else '{}'::jsonb end)
      from public.sessions s join public.catches c on c.session_id=s.id
      where s.owner=other_id and c.visible and c.disposition='kept'),'[]'::jsonb)
  );
end $$;

create function public.plan_event(other_id uuid, event_title text, event_kind text, length_minutes integer, start_time timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare event_key uuid;
begin
  if not exists(select 1 from public.friendships where accepted and
      ((requester = auth.uid() and recipient = other_id) or (recipient = auth.uid() and requester = other_id))) then
    raise exception 'Choose an accepted friend';
  end if;
  insert into public.events(host,guest,title,kind,minutes,starts_at)
    values (auth.uid(),other_id,trim(event_title),event_kind,length_minutes,start_time) returning id into event_key;
  return event_key;
end $$;

create function public.respond_event(event_key uuid, accept boolean) returns void
language sql security definer set search_path = '' as $$
  update public.events set status = case when accept then 'accepted' else 'declined' end
  where id = event_key and guest = auth.uid() and status = 'invited';
$$;

create function public.begin_focus(session_key uuid, tank_slot integer, focus_task text, length_minutes integer, event_key uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare habitat text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if event_key is not null and not exists (
    select 1 from public.events e where e.id=event_key and auth.uid() in (e.host,e.guest)
      and e.status='accepted' and e.starts_at <= now() and e.minutes=length_minutes
      and not ((e.host=auth.uid() and e.host_finished) or (e.guest=auth.uid() and e.guest_finished))
  ) then raise exception 'This event is unavailable'; end if;
  select collection into strict habitat from public.tanks where owner=auth.uid() and slot=tank_slot;
  insert into public.focus_runs(id,owner,tank,event_id,task,minutes,collection)
    values(session_key,auth.uid(),tank_slot,event_key,trim(focus_task),length_minutes,habitat);
end $$;

create function public.abandon_focus(session_key uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.focus_runs where id=session_key and owner=auth.uid();
$$;

create function public.publish_progress(session_key uuid, elapsed_seconds integer) returns void
language sql security definer set search_path = '' as $$
  with progress as (
    select event_id, least(elapsed_seconds, floor(extract(epoch from clock_timestamp()-started_at))::integer, minutes*60) as seconds
    from public.focus_runs where id=session_key and owner=auth.uid()
  )
  update public.events e set
    host_seconds = case when e.host = auth.uid() and not e.host_finished then greatest(e.host_seconds,p.seconds) else e.host_seconds end,
    guest_seconds = case when e.guest = auth.uid() and not e.guest_finished then greatest(e.guest_seconds,p.seconds) else e.guest_seconds end
  from progress p where e.id = p.event_id and auth.uid() in (e.host,e.guest) and e.status = 'accepted';
$$;

create function public.complete_focus(session_key uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  tier integer;
  catalog public.species_catalog%rowtype;
  event_row public.events%rowtype;
  run_row public.focus_runs%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if exists(select 1 from public.sessions where id=session_key and owner=auth.uid()) then return; end if;
  select * into run_row from public.focus_runs where id=session_key and owner=auth.uid() for update;
  if not found then
    if exists(select 1 from public.sessions where id=session_key and owner=auth.uid()) then return; end if;
    raise exception 'Focus session was not started';
  end if;
  if clock_timestamp() < run_row.started_at + make_interval(mins => run_row.minutes) then
    raise exception 'The focus timer has not elapsed yet';
  end if;
  if run_row.event_id is not null then
    select * into event_row from public.events where id=run_row.event_id and auth.uid() in (host,guest) for update;
    if exists(select 1 from public.sessions where id=session_key and owner=auth.uid()) then return; end if;
    if event_row.id is null or event_row.status <> 'accepted' or now() < event_row.starts_at or
       event_row.minutes <> run_row.minutes or (event_row.host = auth.uid() and event_row.host_finished) or
       (event_row.guest = auth.uid() and event_row.guest_finished) then raise exception 'This event cannot be completed'; end if;
  end if;
  select * into strict catalog from public.species_catalog where collection=run_row.collection;
  tier := case when run_row.minutes >= 180 then 5 when run_row.minutes >= 90 then 4
    when run_row.minutes >= 45 then 3 when run_row.minutes >= 25 then 2 else 1 end;
  insert into public.sessions(id,owner,tank,task,minutes,event_id)
    values(session_key,auth.uid(),run_row.tank,run_row.task,run_row.minutes,run_row.event_id);
  delete from public.focus_runs where id=session_key;
  insert into public.catches(session_id,species,collection,rarity,value)
    values(session_key,catalog.species[tier],catalog.collection,
      (array['common','uncommon','rare','epic','legendary'])[tier],(array[5,8,14,24,40])[tier]);
  if run_row.event_id is not null then
    update public.events set
      winner = case when kind='challenge' then coalesce(winner,auth.uid()) else null end,
      host_finished = host_finished or host=auth.uid(),
      guest_finished = guest_finished or guest=auth.uid(),
      host_seconds = case when host=auth.uid() then minutes*60 else host_seconds end,
      guest_seconds = case when guest=auth.uid() then minutes*60 else guest_seconds end,
      status = case when (host_finished or host=auth.uid()) and (guest_finished or guest=auth.uid()) then 'complete' else status end
    where id=run_row.event_id;
  end if;
end $$;

create function public.resolve_catch(session_key uuid, decision text, session_notes text, share_fish boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare reward integer;
begin
  if decision is null or decision not in ('kept','exchanged') then raise exception 'Unknown action'; end if;
  update public.catches c set disposition=decision, visible=share_fish and decision='kept'
  from public.sessions s where c.session_id=s.id and s.id=session_key and s.owner=auth.uid() and c.disposition='pending'
  returning c.value into reward;
  if not found then return; end if;
  update public.sessions set notes=session_notes where id=session_key;
  if decision='exchanged' then update public.profiles set coins=coins+reward where id=auth.uid(); end if;
end $$;

create function public.set_fish_visibility(session_key uuid, share_fish boolean) returns void
language sql security definer set search_path = '' as $$
  update public.catches c set visible=share_fish from public.sessions s
  where s.id=c.session_id and s.id=session_key and s.owner=auth.uid() and c.disposition='kept';
$$;

revoke execute on function public.setup_profile(text,text),public.friend_list(),public.request_friend(text),
  public.respond_friend(uuid,boolean),public.visit_friend(uuid),public.plan_event(uuid,text,text,integer,timestamptz),
  public.respond_event(uuid,boolean),public.begin_focus(uuid,integer,text,integer,uuid),public.abandon_focus(uuid),
  public.publish_progress(uuid,integer),public.complete_focus(uuid),
  public.resolve_catch(uuid,text,text,boolean),public.set_fish_visibility(uuid,boolean) from public,anon;
grant execute on function public.setup_profile(text,text),public.friend_list(),public.request_friend(text),
  public.respond_friend(uuid,boolean),public.visit_friend(uuid),public.plan_event(uuid,text,text,integer,timestamptz),
  public.respond_event(uuid,boolean),public.begin_focus(uuid,integer,text,integer,uuid),public.abandon_focus(uuid),
  public.publish_progress(uuid,integer),public.complete_focus(uuid),
  public.resolve_catch(uuid,text,text,boolean),public.set_fish_visibility(uuid,boolean) to authenticated;
