// Cash tendered helpers (pure). Suggests likely notes and works out change.

// Likely amounts a customer hands over: total rounded up to 100/500/1000/5000.
export function suggestCash(total, max = 4) {
  const t = Number(total) || 0;
  if (t <= 0) return [];
  const out = [];
  for (const step of [100, 500, 1000, 5000]) {
    const v = Math.ceil(t / step) * step;
    if (v > t && !out.includes(v)) out.push(v);
  }
  return out.slice(0, max);
}

// Returns { change, short } for a cash amount vs total. Empty input -> null.
export function cashChange(total, received) {
  if (received === '' || received == null) return null;
  const r = Number(received);
  if (!Number.isFinite(r) || r < 0) return null;
  const diff = Math.round((r - (Number(total) || 0)) * 100) / 100;
  return diff >= 0 ? { change: diff, short: 0 } : { change: 0, short: -diff };
}
