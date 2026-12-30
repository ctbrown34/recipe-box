-- Recipe Box. Anyone with the site can read; only listed members can write.
create table public.recipe_members (
  email text primary key check (email = lower(email)),
  is_owner boolean not null default false, -- may give logins
  added_at timestamptz not null default now()
);
alter table public.recipe_members enable row level security;
revoke all on public.recipe_members from anon, authenticated;
grant select on public.recipe_members to authenticated;
create policy recipe_members_self on public.recipe_members for select to authenticated
  using (email = lower(coalesce((select auth.jwt()) ->> 'email', '')));

create table public.recipes (
  id bigint generated always as identity primary key,
  title text not null check (length(trim(title)) between 1 and 200),
  ingredients text[] not null check (cardinality(ingredients) between 1 and 200),
  instructions text[] not null check (cardinality(instructions) between 1 and 200),
  source_url text check (source_url ~* '^https?://'),
  category text not null default 'Other',
  keywords text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.recipes enable row level security;
revoke all on public.recipes from anon, authenticated;
grant select on public.recipes to anon, authenticated;
grant insert, update, delete on public.recipes to authenticated;
create policy recipes_read on public.recipes for select to anon, authenticated using (true);
create policy recipes_add on public.recipes for insert to authenticated
  with check (exists (select 1 from public.recipe_members));
create policy recipes_edit on public.recipes for update to authenticated
  using (exists (select 1 from public.recipe_members)) with check (exists (select 1 from public.recipe_members));
create policy recipes_remove on public.recipes for delete to authenticated
  using (exists (select 1 from public.recipe_members));

-- One-time sign-up links, used by the recipe-join function.
create table public.recipe_invites (
  token_hash text primary key,
  email text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz
);
alter table public.recipe_invites enable row level security;
revoke all on public.recipe_invites from anon, authenticated;

-- Makes a one-time sign-up link token. Only the owner may call it.
create function public.recipe_invite(invitee text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  who text := lower(trim(invitee));
  token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not exists (select 1 from public.recipe_members
                 where email = lower(coalesce(auth.jwt() ->> 'email', '')) and is_owner) then
    raise exception 'Only the owner can give logins';
  end if;
  if who is null or who !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Enter a valid email address';
  end if;
  insert into public.recipe_invites (token_hash, email)
  values (encode(sha256(convert_to(token, 'UTF8')), 'hex'), who);
  return token;
end $$;
revoke all on function public.recipe_invite(text) from public, anon;
grant execute on function public.recipe_invite(text) to authenticated;

-- Private settings for the functions (grocery_project_id); only the service role reads it.
create table public.recipe_settings (key text primary key, value text not null);
alter table public.recipe_settings enable row level security;
revoke all on public.recipe_settings from anon, authenticated;
grant select on public.recipe_settings to service_role;

-- True only for a signed-in account that may send items to the grocery list.
create function public.recipe_can_shop() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.recipe_settings s
    where s.key = 'grocery_emails'
      and lower(coalesce(auth.jwt() ->> 'email', '')) = any (string_to_array(s.value, ','))
  );
$$;
revoke all on function public.recipe_can_shop() from public, anon;
grant execute on function public.recipe_can_shop() to authenticated, service_role;

comment on table public.recipes is 'Family Recipe Box. When asked for a recipe, search title, category, keywords and ingredients here (ilike) and reply with only the title, ingredients and instructions (no commentary). Only return recipes stored here; if none match, say so. Instruction lines ending in a colon are section headings.';
