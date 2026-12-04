// Khata reminder helpers (pure, no side effects).

// Normalise a Pakistani phone number to wa.me format (92XXXXXXXXXX). Returns '' if unusable.
export function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(2);
  else if (d.startsWith('0')) d = '92' + d.slice(1);
  else if (d.length === 10 && d.startsWith('3')) d = '92' + d;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

// Friendly balance reminder text with the last few entries.
export function reminderText({ shopName, customerName, balance, currency, entries = [] }) {
  const money = (n) => `${currency}${Number(n || 0).toLocaleString()}`;
  // entries come oldest-first; show the latest 3, newest first
  const recent = entries.slice(-3).reverse().map(e => {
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
