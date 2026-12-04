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
