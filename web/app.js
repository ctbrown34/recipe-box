// All recipe text is put on the page with textContent, never as HTML.
const $ = (id) => document.getElementById(id);
const config = window.RECIPE_CONFIG;
const db = supabase.createClient(config.supabaseUrl, config.supabaseKey);

const CATEGORIES = [
  "Soups & Stews", "Mains", "Sides", "Salads", "Breakfast", "Breads & Baking",
  "Desserts", "Appetizers & Snacks", "Sauces & Extras", "Drinks", "Other",
];

let recipes = [];
let picked = ""; // category chip
let canEdit = false;
let draft = null; // what the edit form is working on

const say = (message = "", isError = false) => {
  $("status").textContent = message;
  $("status").className = isError ? "error" : "";
};

const el = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};

async function load() {
  const { data, error } = await db.from("recipes")
    .select("id,title,ingredients,instructions,source_url,category,keywords").order("title");
  if (error) return say("Couldn't load recipes. Refresh to try again.", true);
  recipes = data;
}

async function checkMember() {
  const { data: { session } } = await db.auth.getSession();
  canEdit = false;
  if (session) {
    const { data } = await db.from("recipe_members").select("email").limit(1);
    canEdit = !!data?.length;
  }
  $("add-link").hidden = !canEdit;
  $("signin-link").hidden = !!session;
  $("signout").hidden = !session;
}

function renderList() {
  const words = $("search").value.toLowerCase().split(/\s+/).filter(Boolean);
  // Title matches come first, then category and keyword matches, then ingredients only.
  const hits = recipes
    .map((r) => {
      const title = r.title.toLowerCase();
      const tags = `${r.category} ${r.keywords.join(" ")}`.toLowerCase();
      const all = `${title} ${tags} ${r.ingredients.join(" ").toLowerCase()}`;
      const score = words.reduce((n, w) => n + (title.includes(w) ? 10 : tags.includes(w) ? 1 : 0), 0);
      return { r, match: words.every((w) => all.includes(w)), score };
    })
    .filter((h) => h.match && (!picked || h.r.category === picked))
    .sort((a, b) => b.score - a.score || a.r.title.localeCompare(b.r.title))
    .map((h) => h.r);

  const used = CATEGORIES.filter((c) => recipes.some((r) => r.category === c));
  $("categories").replaceChildren(...["", ...used].map((c) => {
    const chip = el("button", c || "All");
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(c === picked));
    chip.onclick = () => {
      picked = c;
      renderList();
    };
    return chip;
  }));

  const listOf = (group) => {
    const list = el("ul");
    for (const r of group) {
      const item = el("li");
      const link = el("a", r.title);
      link.href = `#/r/${r.id}`;
      item.append(link);
      list.append(item);
    }
    return list;
  };
  // While searching, show the best matches first; otherwise group by category.
  $("results").replaceChildren(...(words.length
    ? [listOf(hits)]
    : used.flatMap((c) => {
      const group = hits.filter((r) => r.category === c);
      return group.length ? [el("h2", c), listOf(group)] : [];
    })));
  if (!hits.length) $("results").replaceChildren(el("p", recipes.length ? "No recipe matches that." : "No recipes yet."));
}

function renderRecipe(r) {
  $("r-title").textContent = r.title;
  $("r-ingredients").replaceChildren(...r.ingredients.map((i) => el("li", i)));
  // Lines ending in ":" are section headings; each section is its own numbered list.
  const parts = [];
  let list = null;
  for (const step of r.instructions) {
    if (step.endsWith(":")) {
      parts.push(el("h3", step.slice(0, -1)));
      list = null;
    } else {
      if (!list) parts.push(list = el("ol"));
      list.append(el("li", step));
    }
  }
  $("r-instructions").replaceChildren(...parts);
  $("r-actions").hidden = !canEdit;
  $("edit").onclick = () => openDraft(r);
  $("delete").onclick = async () => {
    if (!confirm(`Delete “${r.title}”? This can't be undone.`)) return;
    const { error } = await db.from("recipes").delete().eq("id", r.id);
    if (error) return say("Couldn't delete it.", true);
    await load();
    location.hash = "#/";
  };
}

function openDraft(recipe) {
  draft = recipe;
  $("e-title").value = recipe.title;
  $("e-ingredients").value = recipe.ingredients.join("\n");
  $("e-instructions").value = recipe.instructions.join("\n");
  $("e-category").value = CATEGORIES.includes(recipe.category) ? recipe.category : "Other";
  $("e-keywords").value = (recipe.keywords ?? []).join(", ");
  $("e-source").textContent = recipe.source_url ? `Source: ${recipe.source_url}` : "";
  if (location.hash === "#/edit") route();
  else location.hash = "#/edit";
}

function show(view) {
  for (const section of document.querySelectorAll("main > section")) section.hidden = section.id !== `view-${view}`;
  window.scrollTo(0, 0);
}

function route() {
  say();
  const [, page, id] = location.hash.split("/");
  if (page === "r") {
    const r = recipes.find((x) => String(x.id) === id);
    if (r) {
      renderRecipe(r);
      return show("recipe");
    }
    say("That recipe isn't here any more.", true);
  }
  if (page === "add" && canEdit) return show("add");
  if (page === "edit" && canEdit && draft) return show("edit");
  if (page === "signin") return show("signin");
  if (page === "join" && id) return show("join");
  renderList();
  show("list");
}

// Phone photos are large; shrink them so they upload quickly and stay under the limits.
async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error(`Couldn't open ${file.name}. Use a JPEG or PNG (or a screenshot).`);
  });
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = el("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { media_type: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.85).split(",")[1] };
}

function onSubmit(formId, work) {
  $(formId).addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.target.querySelector("button");
    button.disabled = true;
    try {
      await work();
    } catch (error) {
      say(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

async function importRecipe(body) {
  say("Reading the recipe… this can take a minute.");
  const { data, error } = await db.functions.invoke("recipe-import", { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? "Couldn't reach the recipe reader.");
  }
  openDraft(data);
}

onSubmit("f-url", () => importRecipe({ url: $("url").value }));
onSubmit("f-text", () => importRecipe({ text: $("text").value }));
onSubmit("f-photo", async () => {
  const files = [...$("photos").files];
  if (files.length > 4) throw new Error("Up to 4 photos per recipe.");
  say("Preparing photos…");
  await importRecipe({ images: await Promise.all(files.map(shrink)) });
});

onSubmit("f-save", async () => {
  const lines = (id) => $(id).value.split("\n").map((l) => l.trim()).filter(Boolean);
  const row = {
    title: $("e-title").value.trim(),
    ingredients: lines("e-ingredients"),
    instructions: lines("e-instructions"),
    source_url: draft.source_url ?? null,
    category: $("e-category").value,
    keywords: $("e-keywords").value.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean),
  };
  const query = draft.id ? db.from("recipes").update(row).eq("id", draft.id) : db.from("recipes").insert(row);
  const { data, error } = await query.select("id").single();
  if (error) throw new Error("Couldn't save. Check that the title and both lists are filled in.");
  draft = null;
  for (const id of ["f-url", "f-photo", "f-text"]) $(id).reset();
  await load();
  location.hash = `#/r/${data.id}`;
});

onSubmit("f-signin", async () => {
  const { error } = await db.auth.signInWithPassword({ email: $("email").value, password: $("password").value });
  if (error) throw new Error("That email and password didn't work.");
  $("f-signin").reset();
  await checkMember();
  location.hash = "#/";
  if (!canEdit) say("Signed in, but this login isn't on the recipe list yet.", true);
});

$("signout").addEventListener("click", async () => {
  await db.auth.signOut({ scope: "local" });
  await checkMember();
  location.hash = "#/";
  route();
});

onSubmit("f-join", async () => {
  const token = location.hash.split("/")[2];
  const password = $("j-password").value;
  const { data, error } = await db.functions.invoke("recipe-join", { body: { token, password } });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? "Couldn't set up the login. Try again.");
  }
  const signin = await db.auth.signInWithPassword({ email: data.email, password });
  $("f-join").reset();
  if (signin.error) {
    location.hash = "#/signin";
    return say("Your login is ready. Sign in with your email and new password.");
  }
  await checkMember();
  location.hash = "#/";
});

$("e-category").replaceChildren(...CATEGORIES.map((c) => el("option", c)));
$("search").addEventListener("input", () => {
  if (location.hash && location.hash !== "#/") location.hash = "#/";
  else renderList();
});
window.addEventListener("hashchange", route);

(async () => {
  await checkMember();
  await load();
  route();
})();
