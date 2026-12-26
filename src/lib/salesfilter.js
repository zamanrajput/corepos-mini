// Sales History search (pure). Matches invoice no, customer name or any item name.
export function filterSales(sales, query = '', { creditOnly = false } = {}) {
  const q = query.trim().toLowerCase();
  return sales.filter(s => {
    if (creditOnly && !(s.payment_status === 'credit' || s.payment_status === 'partial')) return false;
    if (!q) return true;
    if (String(s.invoice_no || '').toLowerCase().includes(q)) return true;
    if (String(s.customer_name || '').toLowerCase().includes(q)) return true;
    let items = [];
    try { items = JSON.parse(s.items_json || '[]'); } catch { /* ignore bad row */ }
    return items.some(i => String(i.name || '').toLowerCase().includes(q));
  });
}
