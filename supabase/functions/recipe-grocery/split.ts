export type Part = { item: string; quantity: string };
export type Task = { content: string; description?: string };

// One grocery task per ingredient line: the ingredient as the title, the amount underneath.
// If the split doesn't line up with the lines, keep each full line as the title.
export function toTasks(lines: string[], parts: unknown): Task[] {
  const ok = Array.isArray(parts) && parts.length === lines.length;
  return lines.map((line, i) => {
    const part = ok ? (parts as Part[])[i] : undefined;
    const item = typeof part?.item === "string" ? part.item.trim() : "";
    if (!item) return { content: line };
    const quantity = typeof part?.quantity === "string" ? part.quantity.trim() : "";
    return quantity ? { content: item, description: quantity } : { content: item };
  });
}
