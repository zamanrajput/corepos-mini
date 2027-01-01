/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState, useEffect } from 'react';
import {
  Users, Search, UserPlus, ArrowLeft, Phone, MapPin, Wallet,
  TrendingUp, TrendingDown, Receipt, AlertCircle, Edit2, ChevronRight, MessageCircle, ClipboardCopy
} from 'lucide-react';
import { api } from '../lib/api';
import CustomerFormModal from '../components/CustomerFormModal';
import { waNumber, reminderText, statementText, udhaarListText, paymentThanksText, lastPaidInfo } from '../lib/reminder';

export default function Ledger({ config, navRequest }) {
  const [tab, setTab]           = useState('all'); // all | credit
  const [customers, setCustomers] = useState([]);
  const [creditReport, setCreditReport] = useState(null);
  const [search, setSearch]     = useState('');
  const [loading, setLoading]   = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [showAdd, setShowAdd]   = useState(false);
  const [consumedTs, setConsumedTs] = useState(null);
  const [listMsg, setListMsg]   = useState('');
  const copyUdhaarList = async () => {
    const text = udhaarListText({ shopName: config.shop?.name || 'our shop', currency: config.currency, customers: creditReport?.customers || [] });
    if (!text) setListMsg('No balances');
    else {
      try { await navigator.clipboard.writeText(text); setListMsg('Copied!'); }
      catch { setListMsg('Copy failed'); }
    }
    setTimeout(() => setListMsg(''), 2000);
  };

  const cur = config.currency;

  const loadList = () => {
    setLoading(true);
    Promise.all([api.getCustomers(), api.getCreditReport()]).then(([cs, cr]) => {
      setCustomers(cs);
      setCreditReport(cr);
      setLoading(false);
    });
  };

  useEffect(() => { loadList(); }, []);

  // Jump straight into a customer's detail when navigated here from elsewhere
  // (e.g. Sales History row click). Re-fires whenever a fresh navRequest arrives.
  useEffect(() => {
    if (navRequest && navRequest.ts !== consumedTs) {
      setActiveId(navRequest.customerId);
      setConsumedTs(navRequest.ts);
    }
  }, [navRequest]);

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search)
  );

  const listForTab = tab === 'credit' ? (creditReport?.customers || []) : filtered;

  if (activeId) {
    return (
      <CustomerDetail
        customerId={activeId}
        config={config}
        onBack={() => { setActiveId(null); loadList(); }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-6 py-4 border-b border-dark-600 flex items-center justify-between">
        <div>
          <h1 className="font-display font-700 text-xl">Ledger</h1>
          <p className="text-dark-400 text-xs mt-0.5">Customer accounts &amp; credit</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white text-xs font-600 px-3 py-2 rounded-xl transition-colors">
          <UserPlus size={14} /> Add Customer
        </button>
      </div>

      {/* Tabs */}
      <div className="px-6 pt-4 flex gap-2">
        <button onClick={() => setTab('all')}
          className={`px-4 py-1.5 rounded-full text-xs font-600 transition-all
            ${tab === 'all' ? 'bg-brand-500 text-white' : 'bg-dark-700 text-dark-300 hover:text-white'}`}>
          All Customers
        </button>
        <button onClick={() => setTab('credit')}
          className={`px-4 py-1.5 rounded-full text-xs font-600 transition-all flex items-center gap-1.5
            ${tab === 'credit' ? 'bg-brand-500 text-white' : 'bg-dark-700 text-dark-300 hover:text-white'}`}>
          <AlertCircle size={12} /> Credit Report
        </button>
      </div>

      {tab === 'credit' && creditReport && (
        <div className="px-6 pt-4">
          <div className="bg-dark-800 rounded-xl p-4 border border-dark-600 inline-flex flex-col">
            <div className="font-mono font-700 text-lg text-yellow-400">{cur}{creditReport.totalOutstanding.toLocaleString()}</div>
            <div className="text-white text-xs font-500 mt-0.5">Total Outstanding</div>
            <div className="text-dark-400 text-xs">{creditReport.customers.length} customer{creditReport.customers.length !== 1 ? 's' : ''} with balance</div>
          </div>
          <button onClick={copyUdhaarList} title="Copy all balances, biggest first, for collection rounds"
            className="ml-3 align-top inline-flex items-center gap-1.5 text-xs text-dark-300 hover:text-white px-3 py-2 rounded-xl bg-dark-800 border border-dark-600 hover:border-brand-500 transition-colors">
            <ClipboardCopy size={13} /> {listMsg || 'Copy Udhaar List'}
          </button>
        </div>
      )}

      {tab === 'all' && (
        <div className="px-6 pt-4">
          <div className="relative max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-300" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name or phone..."
              className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-8 pr-4 py-2 text-sm text-white placeholder-dark-300 focus:outline-none focus:border-brand-500 transition-colors"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : listForTab.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-dark-400">
            <Users size={32} className="mb-2 opacity-30" />
            <p className="text-sm">{tab === 'credit' ? 'No outstanding credit' : 'No customers yet'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {listForTab.map(c => (
              <button key={c.id} onClick={() => setActiveId(c.id)}
                className="w-full flex items-center justify-between bg-dark-800 hover:bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 transition-colors text-left">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-brand-500/15 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Users size={15} className="text-brand-400" />
                  </div>
                  <div>
                    <div className="text-sm font-600 text-white">{c.name}</div>
                    {c.phone && <div className="text-xs text-dark-400">{c.phone}</div>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className={`font-mono font-700 text-sm ${c.balance > 0 ? 'text-yellow-400' : 'text-dark-400'}`}>
                      {cur}{(c.balance || 0).toLocaleString()}
                    </div>
                    {tab === 'credit' ? (() => {
                      const lp = lastPaidInfo(c.last_payment_at);
                      return <div className={`text-xs ${lp.stale ? 'text-red-400' : 'text-dark-400'}`} title={lp.stale ? 'No payment in over 30 days' : ''}>{lp.label}</div>;
                    })() : (
                      <div className="text-xs text-dark-400">
                        {c.credit_limit > 0 ? `Limit ${cur}${c.credit_limit.toLocaleString()}` : 'No limit set'}
                      </div>
                    )}
                  </div>
                  <ChevronRight size={14} className="text-dark-400" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <CustomerFormModal
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); loadList(); }}
        />
      )}
    </div>
  );
}

function CustomerDetail({ customerId, config, onBack }) {
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [showPay, setShowPay]   = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote]     = useState('');
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [stmtMsg, setStmtMsg]     = useState('');
  const [justPaid, setJustPaid]   = useState(null); // amount of the payment just recorded

  const cur = config.currency;

  const load = () => {
    setLoading(true);
    api.getCustomerLedger(customerId).then(d => { setData(d); setLoading(false); });
  };

  useEffect(() => { load(); setJustPaid(null); }, [customerId]);

  const fmt = (dt) => new Date(dt).toLocaleString('en-PK', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const handleRecordPayment = async () => {
    if (!payAmount || Number(payAmount) <= 0) { setError('Enter a valid amount'); return; }
    setSaving(true);
    setError('');
    try {
      await api.recordPayment({ customerId, amount: Number(payAmount), note: payNote });
      setJustPaid(Number(payAmount));
      setShowPay(false);
      setPayAmount('');
      setPayNote('');
      load();
    } catch (e) {
      setError(e.message || 'Failed to record payment');
    }
    setSaving(false);
  };

  // Opens WhatsApp with a thank-you + new balance (text also copied). Uses the reloaded balance.
  const sendThanks = () => {
    const text = paymentThanksText({
      shopName: config.shop?.name || 'our shop', customerName: data.customer.name,
      currency: cur, amount: justPaid, balance: data.balance,
    });
    try { navigator.clipboard?.writeText(text); } catch { /* ignore */ }
    window.open(`https://wa.me/${waNumber(data.customer.phone)}?text=${encodeURIComponent(text)}`, '_blank');
    setJustPaid(null);
  };

  const sendReminder = () => {
    const text = reminderText({
      shopName: config.shop?.name || 'our shop', customerName: data.customer.name,
      balance: data.balance, currency: cur, entries: data.entries,
    });
    try { navigator.clipboard?.writeText(text); } catch { /* ignore */ }
    const num = waNumber(data.customer.phone);
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const copyStatement = async () => {
    const text = statementText({
      shopName: config.shop?.name || 'our shop', customerName: data.customer.name,
      currency: cur, entries: data.entries, balance: data.balance,
    });
    try { await navigator.clipboard.writeText(text); setStmtMsg('Copied!'); }
    catch { setStmtMsg('Copy failed'); }
    setTimeout(() => setStmtMsg(''), 2000);
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { customer, entries, balance } = data;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-6 py-4 border-b border-dark-600 flex items-center gap-3">
        <button onClick={onBack} className="text-dark-400 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <h1 className="font-display font-700 text-lg">{customer.name}</h1>
          <div className="flex items-center gap-3 text-xs text-dark-400 mt-0.5">
            {customer.contact_person && <span>{customer.contact_person}</span>}
            {customer.phone && <span className="flex items-center gap-1"><Phone size={11} /> {customer.phone}</span>}
            {customer.address && <span className="flex items-center gap-1"><MapPin size={11} /> {customer.address}</span>}
          </div>
        </div>
        <button onClick={() => setShowEdit(true)}
          className="flex items-center gap-1.5 text-xs text-dark-300 hover:text-white px-3 py-2 rounded-xl hover:bg-dark-700 transition-colors">
          <Edit2 size={13} /> Edit
        </button>
        <button onClick={copyStatement} title="Copy full statement with running balance (paste in WhatsApp)"
          className="flex items-center gap-1.5 text-xs text-dark-300 hover:text-white px-3 py-2 rounded-xl hover:bg-dark-700 transition-colors">
          <ClipboardCopy size={13} /> {stmtMsg || 'Copy Statement'}
        </button>
        {balance > 0 && (
          <button onClick={sendReminder} title="Open WhatsApp with a balance reminder (text is also copied)"
            className="flex items-center gap-1.5 text-xs text-green-400 hover:text-green-300 px-3 py-2 rounded-xl hover:bg-dark-700 transition-colors">
            <MessageCircle size={13} /> WhatsApp Reminder
          </button>
        )}
        <button onClick={() => setShowPay(true)}
          className="flex items-center gap-1.5 bg-brand-500 hover:bg-brand-600 text-white text-xs font-600 px-3 py-2 rounded-xl transition-colors">
          <Wallet size={14} /> Receive Payment
        </button>
      </div>

      {justPaid > 0 && (
        <div className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-green-500/10 border border-green-500/30 flex items-center gap-3 text-xs">
          <span className="text-green-400 flex-1">Payment of {cur}{justPaid.toLocaleString()} recorded. New balance {cur}{balance.toLocaleString()}.</span>
          <button onClick={sendThanks} className="flex items-center gap-1.5 text-green-300 hover:text-green-200 font-600">
            <MessageCircle size={13} /> Send thank-you on WhatsApp
          </button>
          <button onClick={() => setJustPaid(null)} className="text-dark-400 hover:text-white">Dismiss</button>
        </div>
      )}

      {/* Stats */}
      <div className="px-6 py-4 grid grid-cols-2 gap-3 border-b border-dark-600">
        <div className="bg-dark-800 rounded-xl p-4 border border-dark-600">
          <div className={`font-mono font-700 text-lg ${balance > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
            {cur}{balance.toLocaleString()}
          </div>
          <div className="text-white text-xs font-500 mt-0.5">Current Balance</div>
        </div>
        <div className="bg-dark-800 rounded-xl p-4 border border-dark-600">
          <div className="font-mono font-700 text-lg text-brand-400">
            {customer.credit_limit > 0 ? `${cur}${customer.credit_limit.toLocaleString()}` : '—'}
          </div>
          <div className="text-white text-xs font-500 mt-0.5">Credit Limit</div>
        </div>
      </div>

      {/* Statement */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-6 pt-4 pb-2 flex items-center gap-2 text-dark-300 text-xs font-600 uppercase tracking-wide">
          <Receipt size={13} /> Statement
        </div>
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-dark-400">
            <Receipt size={32} className="mb-2 opacity-30" />
            <p className="text-sm">No transactions yet</p>
          </div>
        ) : (
          <div className="divide-y divide-dark-700 px-6">
            {entries.map(e => (
              <div key={e.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0
                    ${e.type === 'payment' ? 'bg-green-500/15' : 'bg-yellow-500/15'}`}>
                    {e.type === 'payment'
                      ? <TrendingDown size={14} className="text-green-400" />
                      : <TrendingUp size={14} className="text-yellow-400" />}
                  </div>
                  <div>
                    <div className="text-sm font-500 text-white">
                      {e.type === 'sale' ? `Sale ${e.invoice_no || ''}` : e.type === 'payment' ? 'Payment Received' : 'Adjustment'}
                    </div>
                    <div className="text-xs text-dark-400">{fmt(e.created_at)}{e.note ? ` · ${e.note}` : ''}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-mono font-600 text-sm ${e.debit > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
                    {e.debit > 0 ? `+${cur}${e.debit.toLocaleString()}` : `-${cur}${e.credit.toLocaleString()}`}
                  </div>
                  <div className="text-xs text-dark-400 font-mono">Bal: {cur}{e.running_balance.toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Receive payment modal */}
      {showPay && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-dark-800 border border-dark-600 rounded-2xl w-full max-w-sm animate-in">
            <div className="px-5 py-4 border-b border-dark-600">
              <h3 className="font-display font-700 text-white text-sm">Receive Payment</h3>
              <p className="text-xs text-dark-400 mt-0.5">from {customer.name}</p>
            </div>
            <div className="p-5 space-y-3">
              {error && <div className="bg-red-500/15 border border-red-500/30 text-red-300 text-xs rounded-lg px-3 py-2">{error}</div>}
              <div>
                <label className="block text-xs text-dark-300 mb-1">Amount ({cur})</label>
                <input type="number" min="0" autoFocus value={payAmount} onChange={e => setPayAmount(e.target.value)}
                  className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500" />
              </div>
              <div>
                <label className="block text-xs text-dark-300 mb-1">Note (optional)</label>
                <input value={payNote} onChange={e => setPayNote(e.target.value)}
                  className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500" />
              </div>
            </div>
            <div className="flex items-center gap-2 px-5 py-4 border-t border-dark-600">
              <button onClick={() => setShowPay(false)} className="flex-1 py-2.5 rounded-xl text-sm font-500 text-dark-300 hover:text-white hover:bg-dark-700 transition-colors">
                Cancel
              </button>
              <button onClick={handleRecordPayment} disabled={saving}
                className="flex-1 py-2.5 rounded-xl text-sm font-700 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white transition-colors">
                {saving ? 'Saving...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEdit && (
        <CustomerFormModal
          customer={customer}
          onClose={() => setShowEdit(false)}
          onSaved={() => { setShowEdit(false); load(); }}
        />
      )}
    </div>
  );
}
