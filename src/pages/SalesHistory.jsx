/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState, useEffect, useMemo } from 'react';
import { BarChart3, TrendingUp, ShoppingBag, Calendar, ChevronDown, ChevronRight, User, ClipboardCopy, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { filterSales } from '../lib/salesfilter';
import { daySummary, daySummaryText, parseSaleDate, weekTrend, monthSummary, monthSummaryText } from '../lib/daysummary';

export default function SalesHistory({ config, onOpenCustomer }) {
  const [sales, setSales]     = useState([]);
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    Promise.all([api.getSales(100), api.getStats()]).then(([s, st]) => {
      setSales(s);
      setStats(st);
      setLoading(false);
    });
  }, []);

  const cur = config.currency;
  const today = useMemo(() => daySummary(sales), [sales]);
  const [weekSales, setWeekSales] = useState([]);
  useEffect(() => { api.getSales(3000).then(setWeekSales).catch(() => {}); }, []);
  const week = useMemo(() => weekTrend(weekSales), [weekSales]);
  const weekTotal = week.reduce((a, d) => a + d.total, 0);
  const [query, setQuery] = useState('');
  const [creditOnly, setCreditOnly] = useState(false);
  const searching = !!query.trim() || creditOnly;
  // While searching, look through the wider history (up to 3000 sales), else the latest 100.
  const shown = useMemo(
    () => searching ? filterSales(weekSales.length ? weekSales : sales, query, { creditOnly }).slice(0, 300) : sales,
    [searching, weekSales, sales, query, creditOnly]
  );
  const [copied, setCopied] = useState('');
  const copySummary = async () => {
    // Fetch a wider window so busy days are fully counted.
    const all = await api.getSales(2000).catch(() => sales);
    const sum = daySummary(all);
    if (!sum.orders) setCopied('No sales today');
    else {
      const text = daySummaryText(sum, { shopName: config.shop?.name || 'our shop', currency: cur });
      try { await navigator.clipboard.writeText(text); setCopied('Copied!'); }
      catch { setCopied('Copy failed'); }
    }
    setTimeout(() => setCopied(''), 2000);
  };

  const [mCopied, setMCopied] = useState('');
  const copyMonth = async () => {
    const all = await api.getSales(5000).catch(() => sales);
    const sum = monthSummary(all);
    if (!sum.orders) setMCopied('No sales this month');
    else {
      const text = monthSummaryText(sum, { shopName: config.shop?.name || 'our shop', currency: cur });
      try { await navigator.clipboard.writeText(text); setMCopied('Copied!'); }
      catch { setMCopied('Copy failed'); }
    }
    setTimeout(() => setMCopied(''), 2000);
  };

  const fmt = (dt) => parseSaleDate(dt).toLocaleString('en-PK', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-6 py-4 border-b border-dark-600 flex items-center justify-between">
        <div>
          <h1 className="font-display font-700 text-xl">Sales History</h1>
          <p className="text-dark-400 text-xs mt-0.5">Transaction records</p>
        </div>
        <div className="flex items-center gap-2">
        <button
          onClick={copyMonth}
          title="Copy this month's summary (month to date) to share on WhatsApp"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-dark-800 border border-dark-600 text-xs text-white hover:border-brand-500 transition-colors"
        >
          <Calendar size={14} /> {mCopied || 'Copy month summary'}
        </button>
        <button
          onClick={copySummary}
          title="Copy today's closing summary to share on WhatsApp"
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-dark-800 border border-dark-600 text-xs text-white hover:border-brand-500 transition-colors"
        >
          <ClipboardCopy size={14} /> {copied || 'Copy day summary'}
        </button>
        </div>
      </div>

      {/* Stats row */}
      {stats && (
        <div className="px-6 py-4 grid grid-cols-4 gap-3 border-b border-dark-600">
          {[
            { label: "Today's Sales",   value: `${cur}${stats.todaySales.total.toLocaleString()}`,  sub: `${stats.todaySales.count} orders` },
            { label: 'Total Revenue',   value: `${cur}${stats.totalSales.total.toLocaleString()}`,  sub: 'All time' },
            { label: 'Total Orders',    value: sales.length,                                         sub: 'All time' },
            { label: 'Avg Order Value', value: sales.length ? `${cur}${Math.round(stats.totalSales.total / sales.length).toLocaleString()}` : `${cur}0`, sub: 'Per order' },
          ].map(s => (
            <div key={s.label} className="bg-dark-800 rounded-xl p-4 border border-dark-600">
              <div className="font-mono font-700 text-lg text-brand-400">{s.value}</div>
              <div className="text-white text-xs font-500 mt-0.5">{s.label}</div>
              <div className="text-dark-400 text-xs">{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Today's top items */}
      {today.top.length > 0 && (
        <div className="px-6 py-3 border-b border-dark-600 flex items-center gap-2 flex-wrap text-xs">
          <span className="text-dark-400 flex items-center gap-1"><TrendingUp size={12} /> Top today:</span>
          {today.top.map(t => (
            <span key={t.name} className="px-2 py-1 rounded-full bg-brand-500/15 text-brand-400 font-600">
              {t.name} ×{t.qty}
            </span>
          ))}
          {today.credit > 0 && (
            <span className="ml-auto text-yellow-400">On credit today: {cur}{today.credit.toLocaleString()}</span>
          )}
        </div>
      )}

      {/* Last 7 days trend */}
      {weekTotal > 0 && (
        <div className="px-6 py-3 border-b border-dark-600">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-dark-400 flex items-center gap-1"><BarChart3 size={12} /> Last 7 days</span>
            <span className="text-dark-300">Total <span className="font-mono text-brand-400">{cur}{weekTotal.toLocaleString()}</span></span>
          </div>
          <div className="flex items-end gap-2 h-16">
            {week.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full"
                title={`${d.date.toLocaleDateString('en-PK', { weekday: 'short', day: '2-digit', month: 'short' })}: ${cur}${d.total.toLocaleString()} (${d.orders} orders)`}>
                <div className={`w-full rounded-t ${d.isBest ? 'bg-brand-400' : 'bg-brand-500/40'}`} style={{ height: `${Math.max(d.pct, d.total > 0 ? 4 : 1)}%` }} />
                <span className={`text-[10px] mt-1 ${i === week.length - 1 ? 'text-white font-600' : 'text-dark-400'}`}>
                  {i === week.length - 1 ? 'Today' : d.date.toLocaleDateString('en-PK', { weekday: 'short' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="px-6 py-3 border-b border-dark-600 flex items-center gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
          <input value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search invoice, customer or item..."
            className="w-full bg-dark-800 border border-dark-600 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder-dark-400 focus:outline-none focus:border-brand-500" />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-dark-400 hover:text-white">
              <X size={13} />
            </button>
          )}
        </div>
        <button onClick={() => setCreditOnly(v => !v)}
          className={`px-3 py-2 rounded-xl text-xs font-600 border transition-colors ${creditOnly ? 'bg-yellow-500/15 border-yellow-500/40 text-yellow-400' : 'bg-dark-800 border-dark-600 text-dark-300 hover:text-white'}`}>
          Credit only
        </button>
        {searching && <span className="text-xs text-dark-400 whitespace-nowrap">{shown.length} found</span>}
      </div>

      {/* Sales list */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-dark-400">
            <ShoppingBag size={32} className="mb-2 opacity-30" />
            <p className="text-sm">{searching ? 'No matching sales' : 'No sales yet'}</p>
          </div>
        ) : (
          <div className="divide-y divide-dark-700">
            {shown.map(sale => {
              const items = JSON.parse(sale.items_json);
              const isOpen = expanded === sale.id;
              return (
                <div key={sale.id} className="hover:bg-dark-800/50 transition-colors">
                  <button
                    onClick={() => setExpanded(isOpen ? null : sale.id)}
                    className="w-full flex items-center px-6 py-4 text-left gap-4"
                  >
                    <div className="w-8 h-8 bg-brand-500/15 rounded-xl flex items-center justify-center flex-shrink-0">
                      <ShoppingBag size={14} className="text-brand-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-600 text-white text-sm">{sale.invoice_no}</span>
                        <span className="text-xs text-dark-400">{items.length} item{items.length !== 1 ? 's' : ''}</span>
                        {sale.payment_status === 'credit' && (
                          <span className="text-xs px-1.5 py-0.5 rounded-full bg-yellow-500/15 text-yellow-400 font-600">Credit</span>
                        )}
                        {sale.payment_status === 'partial' && (
                          <span className="text-xs px-1.5 py-0.5 rounded-full bg-yellow-500/15 text-yellow-400 font-600">Partial</span>
                        )}
                      </div>
                      <div className="text-xs text-dark-400 mt-0.5 flex items-center gap-3">
                        <span className="flex items-center gap-1"><Calendar size={11} /> {fmt(sale.created_at)}</span>
                        {sale.customer_id ? (
                          <span
                            role="button"
                            onClick={(e) => { e.stopPropagation(); onOpenCustomer?.(sale.customer_id); }}
                            className="flex items-center gap-1 text-brand-400 hover:text-brand-300 transition-colors"
                          >
                            <User size={11} /> {sale.customer_name || 'Customer'}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-dark-500"><User size={11} /> Walk-in</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-700 text-brand-400">{cur}{sale.total.toLocaleString()}</div>
                      {sale.tax > 0 && <div className="text-xs text-dark-400">+tax {cur}{sale.tax}</div>}
                    </div>
                    {isOpen ? <ChevronDown size={14} className="text-dark-400" /> : <ChevronRight size={14} className="text-dark-400" />}
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-4 animate-in">
                      <div className="bg-dark-800 rounded-xl border border-dark-600 overflow-hidden">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-dark-600 text-dark-400">
                              <th className="text-left px-4 py-2">Item</th>
                              <th className="text-right px-4 py-2">Qty</th>
                              <th className="text-right px-4 py-2">Price</th>
                              <th className="text-right px-4 py-2">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {items.map((item, i) => (
                              <tr key={i} className="border-b border-dark-700 last:border-0">
                                <td className="px-4 py-2 text-white">{item.name}</td>
                                <td className="px-4 py-2 text-right text-dark-300">{item.qty}</td>
                                <td className="px-4 py-2 text-right font-mono text-dark-300">{cur}{item.price.toLocaleString()}</td>
                                <td className="px-4 py-2 text-right font-mono text-brand-400">{cur}{(item.price * item.qty).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
