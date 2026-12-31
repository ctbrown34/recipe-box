# Recipe Box

A small family recipe database. Load a recipe from a link, photos (handwritten card, cookbook, magazine)
or pasted text, check it, and save it. Looking one up shows only the ingredients and instructions.
Nothing appears here unless someone on the member list saved it.

**Site:** https://recipe-box-mocha-three.vercel.app

**Were you sent this?** Open the project in Claude Code and ask Claude to read [`START-HERE.md`](START-HERE.md).
It walks you through using this site or building your own.

## Using it

- **Find a recipe:** open the site and use the search bar at the top, or pick a category. Search covers titles,
  categories, keywords and ingredients. No login needed.
- **Add one:** sign in, choose *Add recipe*, then give it a link, up to 4 photos, or text.
  Check the draft (especially amounts read from handwriting; unreadable words show as `[unclear]`) and save.

- **Share one:** signed in, open a recipe and choose *Share recipe card*. The card link shows just that recipe,
  no login needed. The owner can also make a one-time sign-up link there for someone who should get a login.

- **Shop for one:** signed in, open a recipe and choose *Add to grocery list* to send its ingredients to Todoist
  (ingredient as the item, quantity underneath), sorted into department sections.
  Only the accounts you list can use it. A scheduled job also sorts items added to that list any other way.

## Ask Claude instead

With the Supabase connector enabled in Claude, you can ask for a recipe in chat. To make Claude look here,
add something like this to your Claude preferences:

> When I ask for a recipe, search the `public.recipes` table in my Supabase project (title, category, keywords, ingredients)
> and reply with only the title, ingredients and instructions. If it isn't there, say so.

## Set up your own

1. In a Supabase project, run [`supabase/schema.sql`](supabase/schema.sql), then add yourself:
   `insert into public.recipe_members (email, is_owner) values ('you@example.com', true);`
2. In **Authentication**, turn off public sign-ups and add each person with **Add user**.
3. Deploy the functions: `supabase functions deploy recipe-import` and
   `supabase functions deploy recipe-join --no-verify-jwt`
4. For photos, pasted text, and sites without built-in recipe data, add an `ANTHROPIC_API_KEY`
   secret under **Edge Functions → Secrets** (billed by Anthropic per use).
5. Copy `web/config.example.js` to `web/config.js`, fill it in, and deploy `web/` to any static host
   (on Vercel: root directory `web`, with `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` set).

For the grocery button: `supabase functions deploy recipe-grocery`, add a `TODOIST_API_TOKEN` secret, and
then run
[`supabase/grocery.sql`](supabase/grocery.sql) with your own values.

## Adding a family member

The owner can do this from any recipe's share section. To do it by hand, run this, then send them
`https://YOUR-SITE/#/join/<token>`:

```sql
with t as (select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') as token),
ins as (
  insert into public.recipe_invites (token_hash, email)
  select encode(sha256(convert_to(token, 'UTF8')), 'hex'), 'their-email-in-lowercase' from t
)
select token from t;
```

They choose their own password. Public sign-up stays off. Delete their row in `public.recipe_members`
to take access away.

## Development

```
node --test test/parse.test.ts
node test/serve.mjs
```

`web/vendor/supabase.js` is [supabase-js](https://github.com/supabase/supabase-js) 2.121.0 (MIT),
served locally so the site loads no third-party scripts.
