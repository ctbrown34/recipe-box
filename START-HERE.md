# Start here (Claude reads this first)

This file is for Claude. Someone was sent this project by the family member who built it, and they want
to use it or build their own. Guide them through it.

## How to run this conversation

- Be brief and plain. Assume a little Claude Code experience and no knowledge of this app.
- Give the overview, then the two options, then **stop and wait for their choice**. Don't change files,
  create accounts or deploy anything before they choose.
- After that, give one step at a time with the exact page and button. Check it worked before the next one.
- Do the work yourself where you can. Ask them only for what needs their sign-in, their password or a key.
- **Never ask them to paste a password, API key or token into the chat.** They type those straight into
  the Supabase or Vercel page. Never write one into a file here: this repository is public, and so is a fork.
- Menus change. If a page doesn't match these notes, check the service's current docs.

## 1. Say this first

Put it in your own words, in about this length:

> **Recipe Box** is a family recipe site. Give it a link, a photo of a handwritten card or cookbook page, or
> pasted text, and it pulls out just the ingredients and steps. You check the draft and save it. You can
> search everything, share a clean recipe card, and (once Todoist is connected) send a recipe's
> ingredients to a grocery list, sorted by store department.
>
> **Option A: use the site that's already running.** Nothing to build. Sign in and start adding recipes.
>
> **Option B: build your own copy.** Your own site, your own recipes and your own Todoist grocery button.
> It takes a few free accounts and some setup, and I'll do most of it with you.
>
> Which one do you want? You can start with A and do B later.

## 2. Option A: use the existing site

**Site:** https://recipe-box-mocha-three.vercel.app

1. **Log in.** Ask whether they've already picked a password.
   - *Yes:* choose **Sign in** (top right) and use the email address their sign-up link was sent to.
   - *No, but they have the sign-up email:* open its link and choose a password (10 to 72 characters).
     The link works once and lasts 14 days.
   - *No link, an expired link, or a forgotten password:* they ask the person who sent them this project.
     The site has no public sign-up and no password reset page, so you can't fix this for them.
2. **Add a first recipe.** Choose **Add recipe**, then give it a link, up to 4 photos, or pasted text.
   Check the draft, especially amounts read from handwriting (`[unclear]` marks what couldn't be read),
   then choose **Save recipe**. If a site blocks the link, use a screenshot or paste the text.
3. **Find and share.** The search bar covers titles, categories, keywords and ingredients.
   **Share recipe card**, at the bottom of a recipe, gives a link anyone can open.

Tell them:
- It's one shared family collection. Anyone with a login can add, edit or delete any recipe, and anyone
  with the site address can read them.
- Reading recipes in uses the site owner's Anthropic account, at a small cost per import.
- **The grocery button isn't on their login.** On this site it feeds the owner's own Todoist list, so only the
  accounts the owner picked see it. The next section gets them a grocery list of their own.

Then **always** go on to sections 3 and 4, even though they chose Option A.

## 3. Todoist with Claude (cover this for both options)

Todoist is a to-do list app with a free plan. Connected to Claude, they can manage it by just asking.

**Connect it**
1. Make an account at https://www.todoist.com and add a project named **Groceries**.
2. In Claude, choose **+** by the message box, then **Connectors**, and find **Todoist** in the directory.
   Choose **Connect**, sign in to Todoist and allow access.
3. Start a new chat, so the Todoist tools load, and try: *"Add 2 lemons to my Groceries project in Todoist."*

**Groceries from a recipe (works with Option A):** open a recipe, copy its ingredients, paste them to Claude
and say *"Add these to my Groceries list in Todoist."*

To get the same tidy list every time, they can paste this into the personal preferences box in Claude's settings:

> When I ask for groceries or household supplies, add them to the "Groceries" project in my Todoist. One task
> per item, with only the item as the title and the quantity in the description. Put each item in a section for
> its department (Produce, Meat & Seafood, Deli, Bakery, Dairy & Eggs, Frozen, Pantry, Spices & Baking,
> Beverages, Household, Other), creating the section if needed. If it's already on the list, tell me instead
> of adding it twice.

**More than groceries.** Give two or three examples that suit them:
- *"Remind me Saturday to change the furnace filter."*
- *"What's due this week? Help me pick what to do today."*
- *"Make a project for our camping trip with a packing list."*
- *"Here's a photo of my handwritten list. Add everything to Todoist."*

This works in ordinary Claude chats. It also works in **Claude Duet**, Anthropic's assistant app that keeps
working in the background and can message them first, if they have it. Duet launched in October 2026 as a
research preview, so check who can get it now: https://claude.com/product/claude-duet

## 4. Their own accounts (cover this for both options)

Ask which of these they already have. If any are missing, encourage them to set them up even if they chose
Option A: together they're enough to put most small Claude projects online, and all three have free plans.

| Account | What it's for |
|---|---|
| [GitHub](https://github.com/signup) | Keeps their code, with history and backup |
| [Supabase](https://supabase.com) | Database, logins and small server functions |
| [Vercel](https://vercel.com/signup) | Puts the site on the web and updates it when the code changes |

Suggest making GitHub first, since they can use it to sign in to the other two. Don't push if they say no.

## 5. Option B: build their own

They also need, for reading photos and sorting groceries, an Anthropic API key with credit from
https://platform.claude.com. It's billed separately from a Claude subscription. Without one, links from most
recipe sites still work.

The Supabase, Vercel and Todoist connectors in Claude let you do much of this directly. Otherwise use the
Supabase command line tool and the dashboards. Read `README.md` and the files named below before starting.

1. **Copy the code.** They open https://github.com/ctbrown34/recipe-box and choose **Fork**. Work from a
   clone of **their fork**, not the original.
2. **Create a new Supabase project** for this. The free plan limits active projects and pauses inactive
   ones; check https://supabase.com/pricing. Get a yes before anything that costs money.
3. **Check the API keys before deploying.** These functions read `SUPABASE_ANON_KEY` and
   `SUPABASE_SERVICE_ROLE_KEY`, and the grocery schedule uses the legacy `anon` key. Supabase is retiring both
   in early 2027. If the new project doesn't have them, update the functions and `supabase/grocery.sql` first,
   following https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys
4. **Create the tables:** run `supabase/schema.sql`, then add them as owner, with their email in lowercase:
   `insert into public.recipe_members (email, is_owner) values ('you@example.com', true);`
5. **Logins:** in Supabase → **Authentication**, turn off public sign-ups. Then have them use **Add user** to
   create their own login with that same email.
6. **Deploy the functions:** `recipe-import` with JWT verification on, and `recipe-join` with it **off**.
7. **Add the Anthropic key:** they add a secret named `ANTHROPIC_API_KEY` under **Edge Functions → Secrets**.
8. **Put the site online:** in Vercel, import their fork with root directory `web`, and set `SUPABASE_URL` and
   `SUPABASE_PUBLISHABLE_KEY` (the publishable key, never the secret one).
9. **Test it:** they sign in on their new site, import one recipe from a link and one from a photo, and save.

**Then connect their Todoist grocery button:**

1. In Todoist they create a **Groceries** project. Get its ID with the Todoist connector, or from the end of
   the project's web address.
2. They copy their API token from Todoist → **Settings → Integrations → Developer** and save it in Supabase as
   a secret named `TODOIST_API_TOKEN`. It gives full access to their Todoist, so treat it like a password.
3. Deploy `recipe-grocery` with JWT verification on.
4. Run `supabase/grocery.sql` with their values filled in: project ID, the emails allowed to use the button,
   the anon key and their Supabase address. Fill them in only in the SQL you run, not in the saved file.
5. Test: open a recipe, choose **Add to grocery list**, and check Todoist. Then add an item by hand in Todoist
   and check it moves to a department within a few minutes.

Finish with sections 3 and 4 if you haven't covered them, then give them their site address and show them how to
invite someone: as owner, open any recipe and use **Make sign-up link**.
