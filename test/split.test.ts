import { test } from "node:test";
import assert from "node:assert/strict";
import { toTasks, unsorted } from "../supabase/functions/recipe-grocery/split.ts";

test("title is the ingredient, description the quantity, with a department", () => {
  const parts = [
    { item: "Whole milk", quantity: "1 cup", department: "Dairy & Eggs" },
    { item: "Salt", quantity: "", department: "Not a department" },
  ];
  assert.deepEqual(toTasks(["1 cup whole milk", "Salt"], parts), [
    { content: "Whole milk", description: "1 cup", department: "Dairy & Eggs" },
    { content: "Salt" },
  ]);
});

test("keeps full lines when the split is missing or doesn't line up", () => {
  const lines = ["1 cup milk", "2 eggs"];
  const full = [{ content: "1 cup milk" }, { content: "2 eggs" }];
  assert.deepEqual(toTasks(lines, null), full);
  assert.deepEqual(toTasks(lines, [{ item: "Milk", quantity: "1 cup" }]), full);
});

test("only open top-level items without a section need sorting", () => {
  const tasks = [{ id: 1 }, { id: 2, section_id: "s" }, { id: 3, parent_id: "p" }, { id: 4, checked: true }];
  assert.deepEqual(unsorted(tasks as { id: number; section_id?: string }[]).map((t) => t.id), [1]);
});
