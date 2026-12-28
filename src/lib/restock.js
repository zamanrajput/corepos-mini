// Restock list helper (pure). Builds shareable text of low / out-of-stock items.
export const LOW_STOCK_LIMIT = 5;

export function restockItems(items, limit = LOW_STOCK_LIMIT) {
  return items
    .filter(i => i.active && i.stock <= limit)
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name));
}

export function restockText(items, shopName, limit = LOW_STOCK_LIMIT) {
  const list = restockItems(items, limit);
  if (!list.length) return '';
  const d = new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  return [
    `Restock list - ${shopName} (${d})`,
    '',
    ...list.map((i, n) => `${n + 1}. ${i.name} - ${i.stock === 0 ? 'OUT' : `${i.stock} left`}${i.unit ? ` (${i.unit})` : ''}`),
  ].join('\n');
}

// Slow movers: active items with stock on hand that have not sold in the last `days` days.
// Returns a Set of item ids. Sale rows carry items_json; created_at may be SQLite UTC ("YYYY-MM-DD HH:MM:SS").
export function slowMoverIds(items, sales, days = 30, now = new Date()) {
  const cutoff = now.getTime() - days * 86400000;
  const soldIds = new Set(), soldNames = new Set();
  let oldest = Infinity;
  for (const s of sales) {
    const str = String(s.created_at || '');
    const t = (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(str) ? new Date(str.replace(' ', 'T') + 'Z') : new Date(str)).getTime();
    if (t < oldest) oldest = t;
    if (!(t >= cutoff)) continue;
    let list = [];
    try { list = JSON.parse(s.items_json || '[]'); } catch { /* skip bad row */ }
    for (const i of list) { if (i.id != null) soldIds.add(i.id); if (i.name) soldNames.add(i.name); }
  }
  // Not enough history yet (new shop): don't flag anything.
  if (!(oldest < cutoff)) return new Set();
  return new Set(items.filter(i => i.active && i.stock > 0 && !soldIds.has(i.id) && !soldNames.has(i.name)).map(i => i.id));
}
