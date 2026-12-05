// Quick-add helper (pure). Picks the item Enter should add from a search box.
// Exact (case-insensitive) name match wins; otherwise the first in-stock result.
export function pickQuickAdd(filtered, search) {
  const q = search.trim().toLowerCase();
  if (!q) return null;
  const inStock = filtered.filter(i => i.stock > 0);
  return inStock.find(i => i.name.toLowerCase() === q) || inStock[0] || null;
}
