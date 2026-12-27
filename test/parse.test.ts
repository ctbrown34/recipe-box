import { test } from "node:test";
import assert from "node:assert/strict";
import { fromJsonLd, pageText, publicUrl } from "../supabase/functions/recipe-import/parse.ts";

const page = (data: unknown) => `<html><script type="application/ld+json">${JSON.stringify(data)}</script></html>`;

test("reads ingredients and sectioned steps from a @graph", () => {
  const r = fromJsonLd(page({ "@graph": [{ "@type": "WebPage" }, {
    "@type": ["Recipe"], name: "Mac &amp; Cheese", recipeIngredient: ["1 &frac12; cups milk", "<b>2</b> eggs"],
    recipeInstructions: [{ "@type": "HowToSection", name: "Sauce", itemListElement: [{ "@type": "HowToStep", text: "Whisk." }] }],
  }] }));
  assert.deepEqual(r, { title: "Mac & Cheese", ingredients: ["1 ½ cups milk", "2 eggs"], instructions: ["Sauce:", "Whisk."] });
});

test("splits a single instruction string into steps", () => {
  const r = fromJsonLd(page({ "@type": "Recipe", name: "Toast", recipeIngredient: "bread", recipeInstructions: "Slice.\nToast." }));
  assert.deepEqual(r?.instructions, ["Slice.", "Toast."]);
});

test("returns null without a complete recipe", () => {
  assert.equal(fromJsonLd(page({ "@type": "Recipe", name: "x", recipeIngredient: ["a"] })), null);
  assert.equal(fromJsonLd("<p>no data</p>"), null);
});

test("page text drops scripts", () => {
  assert.equal(pageText("<script>x()</script><p>Flour</p><p>Eggs</p>"), "Flour\nEggs");
});

test("only public web links are fetched", () => {
  for (const bad of ["file:///etc/passwd", "http://localhost/x", "http://127.0.0.1/", "http://2130706433/", "http://[::1]/", "http://db.internal/", "nonsense"]) {
    assert.equal(publicUrl(bad), null, bad);
  }
  assert.ok(publicUrl("https://www.example.com/recipe"));
});
