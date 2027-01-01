// Khata reminder helpers (pure, no side effects).

// Normalise a Pakistani phone number to wa.me format (92XXXXXXXXXX). Returns '' if unusable.
export function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(2);
  else if (d.startsWith('0')) d = '92' + d.slice(1);
  else if (d.length === 10 && d.startsWith('3')) d = '92' + d;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

// Ledger entries can arrive newest-first (Electron) or oldest-first; normalise to oldest-first.
export function oldestFirst(entries = []) {
  return [...entries].sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
}

// Friendly balance reminder text with the last few entries.
export function reminderText({ shopName, customerName, balance, currency, entries = [] }) {
  const money = (n) => `${currency}${Number(n || 0).toLocaleString()}`;
  // entries come oldest-first; show the latest 3, newest first
  const recent = oldestFirst(entries).slice(-3).reverse().map(e => {
    const d = new Date(e.created_at).toLocaleDateString('en-PK', { day: '2-digit', month: 'short' });
    const paid = e.credit > 0;
    const label = e.invoice_no ? `Bill ${e.invoice_no}` : (e.note || (paid ? 'Payment' : 'Credit'));
    return `- ${d}: ${paid ? 'Paid' : 'Bill'} ${money(paid ? e.credit : e.debit)} (${label})`;
  });
  return [
    `Assalam o Alaikum ${customerName},`,
    `This is a friendly reminder from ${shopName}. Your pending balance is ${money(balance)}.`,
    ...(recent.length ? ['', 'Recent entries:', ...recent] : []),
    '',
    'Please clear it at your convenience. Thank you!',
  ].join('\n');
}

// Full khata statement with running balance (entries oldest-first, as the ledger returns them).
export function statementText({ shopName, customerName, currency, entries = [], balance, now = new Date() }) {
  const money = (n) => `${currency}${Number(n || 0).toLocaleString()}`;
  const day = (s) => {
    const str = String(s || '');
    const d = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(str) ? new Date(str.replace(' ', 'T') + 'Z') : new Date(str);
    return d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  let run = 0;
  const lines = oldestFirst(entries).map(e => {
    run = Math.round((run + (Number(e.debit) || 0) - (Number(e.credit) || 0)) * 100) / 100;
    const paid = (Number(e.credit) || 0) > 0;
    const label = e.invoice_no ? `Bill ${e.invoice_no}` : (e.note || (paid ? 'Payment' : 'Credit'));
    const amt = paid ? `-${money(e.credit)}` : `+${money(e.debit)}`;
    return `${day(e.created_at)}  ${label}  ${amt}  = ${money(run)}`;
  });
  const closing = balance ?? run;
  return [
    `Account statement - ${shopName}`,
    `Customer: ${customerName}`,
    `Date: ${now.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}`,
    '',
    ...(lines.length ? lines : ['No entries yet.']),
    '',
    closing > 0 ? `Balance due: ${money(closing)}` : closing < 0 ? `Advance with shop: ${money(-closing)}` : 'Account clear. Thank you!',
  ].join('\n');
}

// Owner's collection list: every customer with a balance, biggest first, with total.
export function udhaarListText({ shopName, currency, customers = [], now = new Date() }) {
  const money = (n) => `${currency}${Number(n || 0).toLocaleString()}`;
  const list = customers.filter(c => c.balance > 0).sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
  if (!list.length) return '';
  const total = Math.round(list.reduce((a, c) => a + c.balance, 0) * 100) / 100;
  const d = now.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  return [
    `Udhaar list - ${shopName} (${d})`,
    '',
    ...list.map((c, n) => `${n + 1}. ${c.name}${c.phone ? ` (${c.phone})` : ''} - ${money(c.balance)}`),
    '',
    `Total outstanding: ${money(total)} from ${list.length} customer${list.length !== 1 ? 's' : ''}`,
  ].join('\n');
}

// Thank-you text after a khata payment is received, with the new balance.
export function paymentThanksText({ shopName, customerName, currency, amount, balance, now = new Date() }) {
  const money = (n) => `${currency}${Number(n || 0).toLocaleString()}`;
  const d = now.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  const left = Number(balance) || 0;
  return [
    `Assalam o Alaikum ${customerName},`,
    `We have received your payment of ${money(amount)} on ${d}. Thank you!`,
    left > 0 ? `Remaining balance: ${money(left)}` : left < 0 ? `Advance with us: ${money(-left)}` : 'Your account is now clear.',
    '',
    `- ${shopName}`,
  ].join('\n');
}

// "Paid today" / "Last paid 12 days ago" / "No payment yet", with a stale flag after `staleDays`.
export function lastPaidInfo(lastPaymentAt, now = new Date(), staleDays = 30) {
  if (!lastPaymentAt) return { label: 'No payment yet', days: null, stale: true };
  const str = String(lastPaymentAt);
  const d = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(str) ? new Date(str.replace(' ', 'T') + 'Z') : new Date(str);
  if (isNaN(d)) return { label: 'No payment yet', days: null, stale: true };
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.max(0, Math.round((b - a) / 86400000));
  const label = days === 0 ? 'Paid today' : days === 1 ? 'Last paid yesterday' : `Last paid ${days} days ago`;
  return { label, days, stale: days > staleDays };
}
