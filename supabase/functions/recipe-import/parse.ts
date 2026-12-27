// Pure helpers: read the schema.org "Recipe" data most recipe sites embed, and tidy text.

export type Recipe = { title: string; ingredients: string[]; instructions: string[] };

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", deg: "°",
  frac12: "½", frac14: "¼", frac34: "¾", frac13: "⅓", frac23: "⅔", frac18: "⅛",
  ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…",
  eacute: "é", egrave: "è", ntilde: "ñ", times: "×",
};

export function decode(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z0-9]+);/gi, (m, e: string) => {
    if (e[0] !== "#") return NAMED[e.toLowerCase()] ?? m;
    const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
  });
}

export function clean(s: unknown): string {
  if (typeof s !== "string") return "";
  return decode(decode(s).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

// Instructions come as one string, a list of strings, HowToStep objects, or HowToSection groups.
function steps(node: unknown): string[] {
  if (!node) return [];
  if (typeof node === "string") {
    return node.split(/\r?\n|<\/(?:p|li)>|<br\s*\/?>/i).map(clean).filter(Boolean);
  }
  if (Array.isArray(node)) return node.flatMap(steps);
  const o = node as Record<string, unknown>;
  if (o.itemListElement) {
    const heading = clean(o.name);
    const inner = steps(o.itemListElement);
    return heading && inner.length ? [`${heading.replace(/:$/, "")}:`, ...inner] : inner;
  }
  if (o.item) return steps(o.item);
  const text = clean(o.text) || clean(o.name);
  return text ? [text] : [];
}

function findRecipe(node: unknown, depth = 0): Record<string, unknown> | null {
  if (!node || typeof node !== "object" || depth > 8) return null;
  const o = node as Record<string, unknown>;
  const type = ([] as unknown[]).concat(o["@type"] ?? []);
  if (type.includes("Recipe")) return o;
  for (const v of Object.values(o)) {
    const hit = findRecipe(v, depth + 1);
    if (hit) return hit;
  }
  return null;
}

export function fromJsonLd(html: string): Recipe | null {
  const blocks = html.matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, raw] of blocks) {
    let data: unknown;
    try {
      // Some sites put raw line breaks inside strings, which JSON doesn't allow.
      data = JSON.parse(raw.replace(/[\u0000-\u001f]+/g, " ").trim());
    } catch {
      continue;
    }
    const r = findRecipe(data);
    if (!r) continue;
    const ingredients = ([] as unknown[]).concat(r.recipeIngredient ?? r.ingredients ?? []).map(clean).filter(Boolean);
    const instructions = steps(r.recipeInstructions);
    if (ingredients.length && instructions.length) {
      return { title: clean(r.name) || "Untitled recipe", ingredients, instructions };
    }
  }
  return null;
}

export function pageText(html: string): string {
  return decode(
    html
      .replace(/<(script|style|noscript|svg|nav|footer|header)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|li|h[1-6]|div|tr)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]*>/g, " "),
  ).replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}

// Only ordinary public web addresses may be fetched.
export function publicUrl(input: string): URL | null {
  let u: URL;
  try {
    u = new URL(input);
  } catch {
    return null;
  }
  const h = u.hostname.toLowerCase();
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.username || u.password || (u.port && u.port !== "80" && u.port !== "443")) return null;
  if (h.startsWith("[") || /^\d+(\.\d+){3}$/.test(h)) return null; // no raw IP addresses
  if (!h.includes(".") || /\.(local|localhost|internal|lan|home)$/.test(h)) return null;
  return u;
}
