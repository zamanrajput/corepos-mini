// Day closing summary helpers (pure). Builds today's totals and shareable text.

// SQLite datetime('now') is UTC without a zone ("YYYY-MM-DD HH:MM:SS"); treat it as UTC.
export function parseSaleDate(s) {
  const str = String(s || '');
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(str)) return new Date(str.replace(' ', 'T') + 'Z');
  return new Date(str);
}

const sameLocalDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function daySummary(sales, day = new Date(), topN = 5) {
  const list = sales.filter(s => sameLocalDay(parseSaleDate(s.created_at), day));
  let total = 0, collected = 0;
  const byItem = new Map();
  for (const s of list) {
    total += Number(s.total) || 0;
    collected += s.payment_status === 'paid' || !s.payment_status ? Number(s.total) || 0 : Number(s.paid_amount) || 0;
    let items = [];
    try { items = JSON.parse(s.items_json || '[]'); } catch { /* skip bad row */ }
    for (const i of items) {
      const key = i.name || 'Item';
      const row = byItem.get(key) || { name: key, qty: 0, amount: 0 };
      row.qty += Number(i.qty) || 0;
      row.amount += (Number(i.price) || 0) * (Number(i.qty) || 0);
      byItem.set(key, row);
    }
  }
  const round = (n) => Math.round(n * 100) / 100;
  const top = [...byItem.values()].sort((a, b) => b.qty - a.qty || b.amount - a.amount).slice(0, topN);
  return {
    orders: list.length,
    total: round(total),
    collected: round(collected),
    credit: round(total - collected),
    avg: list.length ? Math.round(total / list.length) : 0,
    top,
  };
}

export function daySummaryText(sum, { shopName, currency, day = new Date() }) {
  const money = (n) => `${currency}${Number(n || 0).toLocaleString()}`;
  const d = day.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  return [
    `Day summary - ${shopName} (${d})`,
    '',
    `Orders: ${sum.orders}`,
    `Total sales: ${money(sum.total)}`,
    `Cash collected: ${money(sum.collected)}`,
    ...(sum.credit > 0 ? [`On credit (khata): ${money(sum.credit)}`] : []),
    `Avg order: ${money(sum.avg)}`,
    ...(sum.top.length ? ['', 'Top items:', ...sum.top.map((t, n) => `${n + 1}. ${t.name} x${t.qty} - ${money(t.amount)}`)] : []),
  ].join('\n');
}

// Last N days (oldest first) with totals, for a quick trend strip.
export function weekTrend(sales, end = new Date(), days = 7) {
  const out = [];
  for (let k = days - 1; k >= 0; k--) {
    const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - k);
    const s = daySummary(sales, d, 0);
    out.push({ date: d, total: s.total, orders: s.orders });
  }
  const best = Math.max(0, ...out.map(o => o.total));
  return out.map(o => ({ ...o, pct: best ? Math.round((o.total / best) * 100) : 0, isBest: best > 0 && o.total === best }));
}

// Month-to-date summary (local calendar month of `day`): totals, best day, top items.
export function monthSummary(sales, day = new Date(), topN = 5) {
  const y = day.getFullYear(), m = day.getMonth();
  const list = sales.filter(s => { const d = parseSaleDate(s.created_at); return d.getFullYear() === y && d.getMonth() === m; });
  // Reuse the day logic by summarising the whole month as one "day" bucket.
  const sum = daySummary(list.map(s => ({ ...s, created_at: day.toISOString() })), day, topN);
  const perDay = new Map();
  for (const s of list) {
    const d = parseSaleDate(s.created_at).getDate();
    perDay.set(d, (perDay.get(d) || 0) + (Number(s.total) || 0));
  }
  let bestDay = null;
  for (const [d, t] of perDay) if (!bestDay || t > bestDay.total) bestDay = { date: new Date(y, m, d), total: Math.round(t * 100) / 100 };
  return { ...sum, activeDays: perDay.size, bestDay, dailyAvg: perDay.size ? Math.round(sum.total / perDay.size) : 0 };
}

export function monthSummaryText(sum, { shopName, currency, day = new Date() }) {
  const money = (n) => `${currency}${Number(n || 0).toLocaleString()}`;
  const label = day.toLocaleDateString('en-PK', { month: 'long', year: 'numeric' });
  return [
    `Monthly summary - ${shopName} (${label}, up to ${day.getDate()})`,
    '',
    `Orders: ${sum.orders}`,
    `Total sales: ${money(sum.total)}`,
    `Cash collected: ${money(sum.collected)}`,
    ...(sum.credit > 0 ? [`On credit (khata): ${money(sum.credit)}`] : []),
    `Avg order: ${money(sum.avg)}`,
    `Avg per selling day: ${money(sum.dailyAvg)} (${sum.activeDays} days)`,
    ...(sum.bestDay ? [`Best day: ${sum.bestDay.date.toLocaleDateString('en-PK', { day: '2-digit', month: 'short' })} - ${money(sum.bestDay.total)}`] : []),
    ...(sum.top.length ? ['', 'Top items:', ...sum.top.map((t, n) => `${n + 1}. ${t.name} x${t.qty} - ${money(t.amount)}`)] : []),
  ].join('\n');
}
