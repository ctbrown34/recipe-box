import { test } from "node:test";
import assert from "node:assert/strict";
import { toTasks } from "../supabase/functions/recipe-grocery/split.ts";

test("title is the ingredient, description the quantity", () => {
  assert.deepEqual(toTasks(["1 cup whole milk", "Salt"], [{ item: "Whole milk", quantity: "1 cup" }, { item: "Salt", quantity: "" }]), [
    { content: "Whole milk", description: "1 cup" },
    { content: "Salt" },
  ]);
});

test("keeps full lines when the split is missing or doesn't line up", () => {
  const lines = ["1 cup milk", "2 eggs"];
  const full = [{ content: "1 cup milk" }, { content: "2 eggs" }];
  assert.deepEqual(toTasks(lines, null), full);
  assert.deepEqual(toTasks(lines, [{ item: "Milk", quantity: "1 cup" }]), full);
});
