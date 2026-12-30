// recipe-grocery: add one recipe's ingredients to a Todoist grocery list.
// POST {"recipe_id": 1} as a signed-in member. Allowed: the owner, and members
// whose email is a collaborator on the list. Needs the TODOIST_API_TOKEN secret;
// the list's project id is in public.recipe_settings ('grocery_project_id').
import { createClient } from "npm:@supabase/supabase-js@2";

const TODOIST = "https://api.todoist.com/api/v1";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  // Acts as the caller, so row-level security applies.
  const url = Deno.env.get("SUPABASE_URL")!;
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
  const { data: member } = await caller.from("recipe_members").select("email,is_owner").maybeSingle();
  if (!member) return json({ error: "Sign in with a recipe login first." }, 403);

  const { recipe_id } = await req.json().catch(() => ({}));
  if (!Number.isInteger(recipe_id)) return json({ error: "Which recipe?" }, 400);
  const { data: recipe } = await caller.from("recipes").select("title,ingredients").eq("id", recipe_id).maybeSingle();
  if (!recipe) return json({ error: "That recipe isn't here any more." }, 404);

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: setting } = await admin.from("recipe_settings").select("value").eq("key", "grocery_project_id").maybeSingle();
  const token = Deno.env.get("TODOIST_API_TOKEN");
  if (!token || !setting) return json({ error: "The grocery list isn't connected yet." }, 503);
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  if (!member.is_owner) {
    let allowed = false;
    let cursor: string | null = null;
    do {
      const res: Response = await fetch(
        `${TODOIST}/projects/${setting.value}/collaborators?limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
        { headers },
      );
      if (!res.ok) return json({ error: "Couldn't reach Todoist." }, 502);
      const page = await res.json();
      allowed = page.results.some((c: { email: string }) => c.email.toLowerCase() === member.email);
      cursor = page.next_cursor;
    } while (!allowed && cursor);
    if (!allowed) return json({ error: "Your login isn't on the shared grocery list." }, 403);
  }

  // Lines ending in ":" are section headings, not things to buy.
  const items = recipe.ingredients.filter((i: string) => !i.trim().endsWith(":"));
  let added = 0;
  for (const content of items) {
    const res = await fetch(`${TODOIST}/tasks`, {
      method: "POST",
      headers,
      body: JSON.stringify({ content, description: recipe.title, project_id: setting.value }),
    });
    if (!res.ok) {
      console.error("todoist", res.status);
      const why = res.status === 401 || res.status === 403 ? "Todoist rejected the token." : "Todoist stopped responding.";
      return json({ error: `${why} Added ${added} of ${items.length}.` }, 502);
    }
    added++;
  }
  return json({ added });
});
