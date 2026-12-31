/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import { suggestCash, cashChange } from '../lib/cashchange';
import { pickQuickAdd, parseQtySearch } from '../lib/quickadd';
import { holdBill, recallBill, billTotal, loadHeld, saveHeld, MAX_HELD } from '../lib/holdbills';
import { Search, Plus, Minus, Trash2, Printer, CheckCircle, AlertTriangle, X, Tag, User, UserPlus, PauseCircle, RotateCcw } from 'lucide-react';
import { api } from '../lib/api';
import { buildReceiptHTML } from '../lib/receipt';
import ReceiptModal from '../components/ReceiptModal';
import CustomerFormModal from '../components/CustomerFormModal';

// Editable quantity box — lets the cashier type a number directly (e.g. 400)
// instead of only clicking +/- one at a time. Defined at module scope (not
// inside POS) so it doesn't remount on every parent render.
function QtyInput({ id, qty, stock, onCommit }) {
  const [text, setText] = useState(String(qty));

  useEffect(() => { setText(String(qty)); }, [qty]);

  const commit = () => {
    const parsed = parseInt(text, 10);
    onCommit(id, isNaN(parsed) ? 1 : parsed);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={text}
      onChange={e => setText(e.target.value.replace(/[^0-9]/g, ''))}
      onFocus={e => e.target.select()}
      onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      className="font-mono text-sm w-12 text-center bg-dark-800 border border-dark-500 rounded-lg py-0.5 focus:outline-none focus:border-brand-500 transition-colors"
    />
  );
}

export default function POS({ config }) {
  const [items, setItems]       = useState([]);
  const [cart, setCart]         = useState([]);
  const [search, setSearch]     = useState('');
  const [category, setCat]      = useState('All');
  const [loading, setLoading]   = useState(true);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast]       = useState(null);
  const [receipt, setReceipt]   = useState(null); // { invoiceNo, items, subtotal, tax, total }

  // ── Customer / credit ledger ──
  const [customer, setCustomer]           = useState(null); // null = Walk-in
  const [custQuery, setCustQuery]         = useState('');
  const [custResults, setCustResults]     = useState([]);
  const [custDropdownOpen, setCustDropdownOpen] = useState(false);
  const [showAddCustomer, setShowAddCustomer]   = useState(false);
  const [paymentMode, setPaymentMode]     = useState('paid'); // paid | partial | credit
  const [partialAmount, setPartialAmount] = useState('');
  const [cashGiven, setCashGiven]         = useState(''); // cash handed over, for change
  const [held, setHeld]                   = useState(() => loadHeld(window.localStorage)); // parked bills
  useEffect(() => { saveHeld(window.localStorage, held); }, [held]);
  // Last completed sale, kept so the cashier can reprint it (F9) — survives restarts.
  const [lastReceipt, setLastReceipt] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem('corepos.lastReceipt') || 'null'); } catch { return null; }
  });
  const reprintLast = () => {
    if (!lastReceipt) { showToast('No receipt to reprint yet', 'warn'); return; }
    setReceipt({ ...lastReceipt, reprint: true });
  };
  const reprintRef = useRef(reprintLast);
  reprintRef.current = reprintLast;

  useEffect(() => { api.getItems().then(d => { setItems(d); setLoading(false); }); }, []);

  // F2 focuses the item search from anywhere on the POS screen
  const searchRef = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select(); }
      if (e.key === 'F8') { e.preventDefault(); holdRef.current?.(); } // F8 = hold bill
      if (e.key === 'F9') { e.preventDefault(); reprintRef.current?.(); } // F9 = reprint last receipt
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!custQuery.trim()) { setCustResults([]); return; }
    const t = setTimeout(() => {
      api.searchCustomers(custQuery).then(setCustResults);
    }, 200);
    return () => clearTimeout(t);
  }, [custQuery]);

  const categories = useMemo(() => ['All', ...new Set(items.map(i => i.category))], [items]);

  // "3*chai" / "3 chai" adds 3 on Enter; the grid filters by the item part only.
  const qtySearch = useMemo(() => parseQtySearch(search), [search]);
  const filtered = useMemo(() => items.filter(i => {
    const matchCat  = category === 'All' || i.category === category;
    const matchSrch = i.name.toLowerCase().includes(qtySearch.term.trim().toLowerCase());
    return matchCat && matchSrch;
  }), [items, qtySearch, category]);

  const addToCart = (item, n = 1) => {
    if (item.stock <= 0) { showToast('Out of stock!', 'error'); return; }
    setCart(prev => {
      const ex = prev.find(c => c.id === item.id);
      const have = ex ? ex.qty : 0;
      if (have >= item.stock) { showToast('Max stock reached', 'error'); return prev; }
      const want = have + n;
      const qty = Math.min(want, item.stock);
      if (qty < want) showToast(`Only ${item.stock} in stock`, 'warn');
      if (ex) return prev.map(c => c.id === item.id ? { ...c, qty } : c);
      return [...prev, { ...item, qty }];
    });
  };

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(c => c.id === id ? { ...c, qty: Math.max(1, c.qty + delta) } : c)
      .filter(c => c.qty > 0));
  };

  const setQty = (id, rawQty) => {
    setCart(prev => prev.map(c => {
      if (c.id !== id) return c;
      let q = Math.max(1, rawQty);
      if (c.stock && q > c.stock) {
        showToast(`Only ${c.stock} in stock`, 'error');
        q = c.stock;
      }
      return { ...c, qty: q };
    }));
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(c => c.id !== id));

  const subtotal = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const taxRate  = config.tax?.enabled ? config.tax.rate / 100 : 0;
  const tax      = Math.round(subtotal * taxRate);
  const total    = subtotal + tax;

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const isCredit    = !!customer && paymentMode !== 'paid';
  const paidNow     = paymentMode === 'paid' ? total : (paymentMode === 'partial' ? Number(partialAmount) || 0 : 0);
  const dueNow      = Math.max(0, Math.round((total - paidNow) * 100) / 100);
  // Cash/change helper only for fully-paid sales (walk-in or paid in full).
  const cashMode    = cart.length > 0 && paymentMode === 'paid';
  const cashInfo    = cashMode ? cashChange(total, cashGiven) : null;
  const projectedBalance = customer ? (customer.balance || 0) + (isCredit ? dueNow : 0) : 0;
  const overLimit = !!customer && customer.credit_limit > 0 && isCredit && projectedBalance > customer.credit_limit;

  const selectCustomer = (c) => {
    setCustomer(c);
    setCustQuery('');
    setCustResults([]);
    setCustDropdownOpen(false);
    setPaymentMode('paid');
    setPartialAmount('');
  };

  const clearCustomer = () => {
    setCustomer(null);
    setPaymentMode('paid');
    setPartialAmount('');
  };

  // Park the current cart (and customer) so the next customer can be served.
  const holdCurrent = () => {
    if (!cart.length) return;
    if (held.length >= MAX_HELD) { showToast(`Max ${MAX_HELD} held bills — recall one first`, 'warn'); return; }
    setHeld(h => holdBill(h, cart, customer));
    setCart([]); setCashGiven(''); clearCustomer();
    showToast('Bill on hold', 'success');
  };
  const holdRef = useRef(holdCurrent);
  holdRef.current = holdCurrent;

  // Bring a held bill back. If a cart is open, it is parked in its place (swap).
  const recallHeld = (id) => {
    let base = held;
    if (cart.length) base = holdBill(base, cart, customer);
    const { bill, rest } = recallBill(base, id, items);
    if (!bill) return;
    setHeld(rest);
    setCart(bill.cart); setCashGiven('');
    if (bill.customer) selectCustomer(bill.customer); else clearCustomer();
    if (!bill.cart.length) showToast('Held items are out of stock now', 'warn');
  };
  const discardHeld = (id) => setHeld(h => h.filter(b => b.id !== id));

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (overLimit) { showToast('Credit limit reached, please adjust', 'error'); return; }
    if (paymentMode === 'partial' && (!partialAmount || Number(partialAmount) <= 0)) {
      showToast('Enter a valid amount received', 'error'); return;
    }
    if (cashInfo && cashInfo.short > 0) {
      showToast(`Cash is short by ${config.currency}${cashInfo.short.toLocaleString()}`, 'error'); return;
    }
    setProcessing(true);
    try {
      // Fresh khata balance before this sale (the picked customer object may be stale, e.g. a recalled held bill).
      const prevBalance = customer
        ? await api.getCustomerLedger(customer.id).then(d => d?.balance ?? (customer.balance || 0)).catch(() => customer.balance || 0)
        : null;
      const result = await api.createSale({
        items: cart, subtotal, tax, total,
        customerId: customer?.id || null,
        paymentStatus: customer ? paymentMode : 'paid',
        paidAmount: paidNow,
      });
      const invoiceNo  = result.invoiceNo || result; // backward-compatible
      const dueAmount  = result.dueAmount || 0;

      const autoPrint   = config.printer?.autoPrint  !== false; // default true
      const showPreview = config.printer?.showPreview !== false; // default true

      const receiptData = { invoiceNo, items: [...cart], subtotal, tax, total, customerName: customer?.name, customerPhone: customer?.phone, dueAmount,
        cashReceived: cashInfo ? Number(cashGiven) : null, changeDue: cashInfo ? cashInfo.change : null, at: Date.now(),
        prevBalance };
      setLastReceipt(receiptData);
      try { window.localStorage.setItem('corepos.lastReceipt', JSON.stringify(receiptData)); } catch { /* ignore */ }

      // Auto-print if printer enabled AND autoPrint is on
      if (config.printer?.enabled && autoPrint) {
        const html = buildReceiptHTML({ ...receiptData, config });
        const printResult = await api.printReceipt({ html, printerName: config.printer.name });
        if (!printResult.success) showToast(`Printer error: ${printResult.error}`, 'warn');
      }

      // Show receipt preview modal only if showPreview is on
      if (showPreview) {
        setReceipt(receiptData);
      } else {
        showToast(`Sale complete — ${invoiceNo}`, 'success');
      }

      // Refresh stock
      const updated = await api.getItems();
      setItems(updated);
      setCart([]);
      setCashGiven('');
      clearCustomer();
    } catch (e) {
      showToast('Sale failed: ' + e.message, 'error');
    }
    setProcessing(false);
  };

  const cur = config.currency;

  return (
    <div className="flex h-full overflow-hidden">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-10 right-4 z-40 flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-500 shadow-xl animate-in
          ${toast.type === 'error' ? 'bg-red-500/20 border border-red-500/30 text-red-300'
          : toast.type === 'warn'  ? 'bg-yellow-500/20 border border-yellow-500/30 text-yellow-300'
          : 'bg-green-500/20 border border-green-500/30 text-green-300'}`}>
          {toast.type === 'error' ? <AlertTriangle size={14} /> : <CheckCircle size={14} />}
          {toast.msg}
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <ReceiptModal
          {...receipt}
          config={config}
          onClose={() => setReceipt(null)}
        />
      )}

      {/* Items Grid */}
      <div className="flex-1 flex flex-col overflow-hidden border-r border-dark-600">
        <div className="p-4 border-b border-dark-600 space-y-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-300" />
            <input
              ref={searchRef}
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') setSearch('');
                if (e.key === 'Enter') {
                  // Exact full-name match (e.g. an item called "2 Litre Coke") wins over the qty prefix.
                  const full = items.find(i => i.stock > 0 && i.name.toLowerCase() === search.trim().toLowerCase());
                  const hit = full || pickQuickAdd(filtered, qtySearch.term);
                  if (hit) { addToCart(hit, full ? 1 : qtySearch.qty); setSearch(''); }
                  else if (search.trim()) showToast('No in-stock match', 'error');
                }
              }}
              placeholder="Search items... (F2, Enter to add, 3*chai adds 3)"
              className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-dark-300 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map(cat => (
              <button key={cat} onClick={() => setCat(cat)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs font-600 transition-all
                  ${category === cat ? 'bg-brand-500 text-white' : 'bg-dark-700 text-dark-300 hover:text-white hover:bg-dark-600'}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {filtered.map(item => (
                <button key={item.id} onClick={() => addToCart(item)} disabled={item.stock <= 0}
                  className={`p-4 rounded-xl border text-left transition-all duration-150 group relative
                    ${item.stock <= 0
                      ? 'bg-dark-800 border-dark-600 opacity-50 cursor-not-allowed'
                      : 'bg-dark-800 border-dark-600 hover:border-brand-500/50 hover:bg-dark-700 active:scale-95'}`}>
                  {item.stock <= 5 && item.stock > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 bg-yellow-500 rounded-full" />
                  )}
                  <div className="text-xs font-600 text-brand-400 mb-1 uppercase tracking-wide">{item.category}</div>
                  <div className="font-600 text-white text-sm leading-tight mb-2">{item.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-brand-400 font-600 text-sm">{cur}{item.price.toLocaleString()}</span>
                    <span className="text-xs text-dark-400">{item.stock} {item.unit}</span>
                  </div>
                  <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                    <span className="bg-brand-500 text-white text-xs px-2 py-0.5 rounded-full">+ Add</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cart */}
      <div className="w-80 flex flex-col bg-dark-800">
        <div className="p-4 border-b border-dark-600 flex items-center justify-between">
          <h2 className="font-display font-700 text-lg">Order</h2>
          {cart.length === 0 && lastReceipt && (
            <button onClick={reprintLast} title={`Reprint ${lastReceipt.invoiceNo} (F9)`}
              className="text-xs text-dark-300 hover:text-white flex items-center gap-1 transition-colors">
              <RotateCcw size={12} /> Reprint last
            </button>
          )}
          {cart.length > 0 && (
            <div className="flex items-center gap-3">
              <button onClick={holdCurrent} title="Park this bill and serve the next customer (F8)"
                className="text-xs text-dark-300 hover:text-yellow-400 flex items-center gap-1 transition-colors">
                <PauseCircle size={12} /> Hold
              </button>
              <button onClick={() => setCart([])} className="text-xs text-dark-400 hover:text-red-400 flex items-center gap-1 transition-colors">
                <X size={12} /> Clear
              </button>
            </div>
          )}
        </div>

        {held.length > 0 && (
          <div className="px-4 py-2 border-b border-dark-600 flex gap-1.5 flex-wrap">
            {held.map((b, n) => (
              <div key={b.id} className="flex items-center rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-xs">
                <button onClick={() => recallHeld(b.id)} title="Recall this bill"
                  className="pl-2 pr-1 py-1 text-yellow-300 hover:text-yellow-200">
                  #{n + 1} {b.customer?.name || 'Walk-in'} · {cur}{billTotal(b).toLocaleString()}
                </button>
                <button onClick={() => discardHeld(b.id)} title="Discard" className="pr-1.5 text-dark-400 hover:text-red-400">
                  <X size={11} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Customer picker */}
        <div className="px-4 pt-3 pb-1 border-b border-dark-600 relative">
          {!customer ? (
            <div className="relative">
              <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-300" />
              <input
                value={custQuery}
                onChange={e => { setCustQuery(e.target.value); setCustDropdownOpen(true); }}
                onFocus={() => setCustDropdownOpen(true)}
                placeholder="Walk-in — search customer..."
                className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-8 pr-4 py-2 text-xs text-white placeholder-dark-300 focus:outline-none focus:border-brand-500 transition-colors"
              />
              {custDropdownOpen && custQuery.trim() && (
                <div className="absolute left-0 right-0 mt-1 bg-dark-700 border border-dark-500 rounded-xl overflow-hidden z-20 max-h-52 overflow-y-auto shadow-xl">
                  {custResults.map(c => (
                    <button key={c.id} onClick={() => selectCustomer(c)}
                      className="w-full text-left px-3 py-2 hover:bg-dark-600 transition-colors flex items-center justify-between">
                      <div>
                        <div className="text-xs font-500 text-white">{c.name}</div>
                        {c.phone && <div className="text-xs text-dark-400">{c.phone}</div>}
                      </div>
                      {c.balance > 0 && <span className="text-xs font-mono text-yellow-400">{cur}{c.balance.toLocaleString()}</span>}
                    </button>
                  ))}
                  <button onClick={() => { setShowAddCustomer(true); setCustDropdownOpen(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-dark-600 transition-colors flex items-center gap-2 text-brand-400 text-xs font-600 border-t border-dark-600">
                    <UserPlus size={12} /> Add "{custQuery}" as new customer
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-dark-700 rounded-xl px-3 py-2 flex items-center justify-between mb-2">
              <div>
                <div className="text-xs font-600 text-white flex items-center gap-1.5">
                  <User size={12} className="text-brand-400" /> {customer.name}
                </div>
                {customer.credit_limit > 0 && (
                  <div className="text-xs text-dark-400 mt-0.5">
                    Balance: {cur}{(customer.balance || 0).toLocaleString()} / Limit: {cur}{customer.credit_limit.toLocaleString()}
                  </div>
                )}
              </div>
              <button onClick={clearCustomer} className="text-dark-400 hover:text-red-400 transition-colors">
                <X size={13} />
              </button>
            </div>
          )}

          {customer && (
            <div className="pb-2">
              <div className="flex gap-1.5">
                {['paid','partial','credit'].map(mode => (
                  <button key={mode} onClick={() => setPaymentMode(mode)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-600 capitalize transition-colors
                      ${paymentMode === mode ? 'bg-brand-500 text-white' : 'bg-dark-700 text-dark-300 hover:text-white'}`}>
                    {mode === 'paid' ? 'Paid' : mode === 'partial' ? 'Partial' : 'Credit'}
                  </button>
                ))}
              </div>
              {paymentMode === 'partial' && (
                <input type="number" min="0" value={partialAmount}
                  onChange={e => setPartialAmount(e.target.value)}
                  placeholder="Amount received now"
                  className="w-full mt-2 bg-dark-700 border border-dark-500 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-brand-500" />
              )}
              {overLimit && (
                <div className="mt-2 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-2.5 py-1.5">
                  Credit limit reached, please adjust
                </div>
              )}
            </div>
          )}
        </div>

        {showAddCustomer && (
          <CustomerFormModal
            onClose={() => setShowAddCustomer(false)}
            onSaved={(c) => { selectCustomer(c); setShowAddCustomer(false); }}
          />
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-dark-400">
              <Tag size={32} className="mb-2 opacity-30" />
              <p className="text-sm">Tap items to add</p>
            </div>
          ) : cart.map(item => (
            <div key={item.id} className="bg-dark-700 rounded-xl p-3 animate-in">
              <div className="flex items-start justify-between mb-2">
                <div className="text-sm font-500 text-white leading-tight flex-1 pr-2">{item.name}</div>
                <button onClick={() => removeFromCart(item.id)} className="text-dark-400 hover:text-red-400 transition-colors">
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQty(item.id, -1)} className="w-6 h-6 rounded-lg bg-dark-600 hover:bg-dark-500 flex items-center justify-center transition-colors">
                    <Minus size={11} />
                  </button>
                  <QtyInput id={item.id} qty={item.qty} stock={item.stock} onCommit={setQty} />
                  <button onClick={() => updateQty(item.id, 1)} className="w-6 h-6 rounded-lg bg-dark-600 hover:bg-dark-500 flex items-center justify-center transition-colors">
                    <Plus size={11} />
                  </button>
                </div>
                <span className="font-mono text-brand-400 font-600 text-sm">{cur}{(item.price * item.qty).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-dark-600 space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-dark-300">
              <span>Subtotal</span>
              <span className="font-mono">{cur}{subtotal.toLocaleString()}</span>
            </div>
            {tax > 0 && (
              <div className="flex justify-between text-dark-300">
                <span>Tax ({config.tax.rate}%)</span>
                <span className="font-mono">{cur}{tax.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-700 text-white text-base pt-1 border-t border-dark-600">
              <span className="font-display">Total</span>
              <span className="font-mono text-brand-400">{cur}{total.toLocaleString()}</span>
            </div>
            {cashMode && (
              <div className="pt-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-dark-300 text-xs whitespace-nowrap">Cash received</span>
                  <input type="number" min="0" value={cashGiven}
                    onChange={e => setCashGiven(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleCheckout(); }}
                    placeholder="optional"
                    className="flex-1 min-w-0 bg-dark-700 border border-dark-600 rounded-lg px-2 py-1 text-right font-mono text-sm text-white focus:outline-none focus:border-brand-500" />
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {suggestCash(total).map(v => (
                    <button key={v} onClick={() => setCashGiven(String(v))}
                      className="px-2 py-0.5 rounded-lg bg-dark-700 hover:bg-dark-600 text-xs font-mono text-dark-200 transition-colors">
                      {cur}{v.toLocaleString()}
                    </button>
                  ))}
                </div>
                {cashInfo && (cashInfo.short > 0
                  ? <div className="flex justify-between text-red-400 text-xs"><span>Short by</span><span className="font-mono">{cur}{cashInfo.short.toLocaleString()}</span></div>
                  : <div className="flex justify-between text-green-400 font-700"><span>Change to return</span><span className="font-mono">{cur}{cashInfo.change.toLocaleString()}</span></div>
                )}
              </div>
            )}
            {customer && dueNow > 0 && (
              <div className="flex justify-between text-yellow-400 text-xs">
                <span>Balance Due (Udhaar)</span>
                <span className="font-mono">{cur}{dueNow.toLocaleString()}</span>
              </div>
            )}
          </div>

          <button onClick={handleCheckout}
            disabled={cart.length === 0 || processing || overLimit || (cashInfo && cashInfo.short > 0) || (paymentMode === 'partial' && (!partialAmount || Number(partialAmount) <= 0))}
            className="w-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-700 py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2">
            {processing
              ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <><Printer size={17} /> Checkout & Print</>
            }
          </button>
        </div>
      </div>
    </div>
  );
}
