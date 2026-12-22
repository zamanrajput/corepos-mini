// Hold / recall bills (pure helpers). Lets the cashier park a cart and serve the next customer.
export const MAX_HELD = 9;
export const HELD_KEY = 'corepos.heldBills';

export function holdBill(list, cart, customer = null, now = Date.now()) {
  if (!cart.length) return list;
  const bill = { id: now, at: now, cart: cart.map(i => ({ ...i })), customer: customer ? { ...customer } : null };
  return [...list, bill].slice(-MAX_HELD);
}

// Returns { bill, rest }. Quantities are clamped to current stock; items no longer sold are dropped.
export function recallBill(list, id, items = []) {
  const bill = list.find(b => b.id === id) || null;
  const rest = list.filter(b => b.id !== id);
  if (!bill) return { bill: null, rest };
  const byId = new Map(items.map(i => [i.id, i]));
  const cart = bill.cart
    .map(c => {
      const live = byId.get(c.id);
      if (!live) return items.length ? null : c;
      const qty = Math.min(c.qty, live.stock);
      return qty > 0 ? { ...c, stock: live.stock, qty } : null;
    })
    .filter(Boolean);
  return { bill: { ...bill, cart }, rest };
}

export const billTotal = (bill) => bill.cart.reduce((a, i) => a + i.price * i.qty, 0);

export function loadHeld(storage) {
  try { const v = JSON.parse(storage?.getItem(HELD_KEY) || '[]'); return Array.isArray(v) ? v : []; }
  catch { return []; }
}
export function saveHeld(storage, list) {
  try { storage?.setItem(HELD_KEY, JSON.stringify(list)); } catch { /* storage full or unavailable */ }
}
