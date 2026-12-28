// recipe-join: turn a one-time sign-up link into a login.
// POST {"token": "...", "password": "..."}. No sign-in needed: the secret token is the permission.
// Public sign-up stays off; only a hash of each token is stored in public.recipe_invites.
// Deploy with verify_jwt off.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const BAD_LINK = "This sign-up link has been used or has expired. Ask for a new one.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const { token, password } = await req.json().catch(() => ({}));
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return json({ error: BAD_LINK }, 400);
  if (typeof password !== "string" || password.length < 10 || password.length > 72) {
    return json({ error: "Use a password of 10 to 72 characters." }, 400);
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");

  // Claim the link first so it can't be used twice at once.
  const { data: invite } = await admin.from("recipe_invites")
    .update({ used_at: new Date().toISOString() })
    .eq("token_hash", hash).is("used_at", null).gt("expires_at", new Date().toISOString())
    .select("email").maybeSingle();
  if (!invite) return json({ error: BAD_LINK }, 400);
  const release = () => admin.from("recipe_invites").update({ used_at: null }).eq("token_hash", hash);

  const member = await admin.from("recipe_members").upsert({ email: invite.email }, { onConflict: "email" });
  if (member.error) {
    await release();
    return json({ error: "Couldn't set up the login. Try again." }, 500);
  }
  const { error } = await admin.auth.admin.createUser({ email: invite.email, password, email_confirm: true });
  if (error) {
    // An existing login keeps its own password.
    if (error.code === "email_exists") return json({ error: "You already have a login. Use Sign in instead." }, 409);
    await release();
    return json({ error: error.code === "weak_password" ? "Pick a stronger password." : "Couldn't set up the login. Try again." }, 400);
  }
  return json({ email: invite.email });
});
