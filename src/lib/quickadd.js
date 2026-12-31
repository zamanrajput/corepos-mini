// Quick-add helper (pure). Picks the item Enter should add from a search box.
// Exact (case-insensitive) name match wins; otherwise the first in-stock result.
export function pickQuickAdd(filtered, search) {
  const q = search.trim().toLowerCase();
  if (!q) return null;
  const inStock = filtered.filter(i => i.stock > 0);
  return inStock.find(i => i.name.toLowerCase() === q) || inStock[0] || null;
}

// "3*chai", "3x chai" or "3 chai" -> { qty: 3, term: 'chai' }. Plain text -> qty 1.
// A bare number ("500") stays a search term, so items with digits in the name still work.
export function parseQtySearch(input) {
  const s = String(input || '');
  const m = s.match(/^\s*(\d{1,4})\s*(?:[*xX×]\s*|\s+)(\S.*)$/);
  if (!m) return { qty: 1, term: s };
  const qty = parseInt(m[1], 10);
  return qty > 0 ? { qty, term: m[2] } : { qty: 1, term: s };
}
