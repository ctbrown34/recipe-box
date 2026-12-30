// Store departments, in the order their sections are created.
export const DEPARTMENTS = [
  "Produce", "Meat & Seafood", "Deli", "Bakery", "Dairy & Eggs", "Frozen",
  "Pantry", "Spices & Baking", "Beverages", "Household", "Other",
];

export type Part = { item: string; quantity: string; department: string };
export type Task = { content: string; description?: string; department?: string };

// One grocery task per ingredient line: the ingredient as the title, the amount underneath.
// If the split doesn't line up with the lines, keep each full line as the title.
export function toTasks(lines: string[], parts: unknown): Task[] {
  const ok = Array.isArray(parts) && parts.length === lines.length;
  return lines.map((line, i) => {
    const part = ok ? (parts as Part[])[i] : undefined;
    const item = typeof part?.item === "string" ? part.item.trim() : "";
    if (!item) return { content: line };
    const task: Task = { content: item };
    const quantity = typeof part?.quantity === "string" ? part.quantity.trim() : "";
    if (quantity) task.description = quantity;
    if (DEPARTMENTS.includes(part!.department)) task.department = part!.department;
    return task;
  });
}

// Open top-level items that aren't in any section yet.
export function unsorted<T extends { section_id?: string | null; parent_id?: string | null; checked?: boolean }>(tasks: T[]) {
  return tasks.filter((t) => !t.section_id && !t.parent_id && !t.checked);
}
