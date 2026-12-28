/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState, useEffect, useMemo } from 'react';
import { Search, AlertTriangle, TrendingDown, Package, RefreshCw, ClipboardCopy } from 'lucide-react';
import { restockText, slowMoverIds } from '../lib/restock';
import { api } from '../lib/api';

export default function Inventory({ config }) {
  const [items, setItems]   = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [sales, setSales]     = useState([]);
  useEffect(() => { api.getSales(3000).then(setSales).catch(() => {}); }, []);
  const slowIds = useMemo(() => slowMoverIds(items, sales, 30), [items, sales]);

  const load = () => { setLoading(true); api.getAllItems().then(d => { setItems(d); setLoading(false); }); };
  useEffect(() => { load(); }, []);

  const cur = config.currency;
  const [copied, setCopied] = useState('');
  const copyRestock = async () => {
    const text = restockText(items, config.shop?.name || 'our shop');
    if (!text) { setCopied('Nothing to restock'); }
    else {
      try { await navigator.clipboard.writeText(text); setCopied('Copied!'); }
      catch { setCopied('Copy failed'); }
    }
    setTimeout(() => setCopied(''), 2000);
  };

  const filtered = useMemo(() => items.filter(i => {
    const matchSearch = i.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all'      ? true
                      : filter === 'low'      ? i.stock <= 5 && i.active
                      : filter === 'out'      ? i.stock === 0
                      : filter === 'inactive' ? !i.active
                      : filter === 'slow'     ? slowIds.has(i.id)
                      : true;
    return matchSearch && matchFilter;
  }), [items, search, filter, slowIds]);

  const stats = useMemo(() => ({
    total:    items.filter(i => i.active).length,
    low:      items.filter(i => i.active && i.stock <= 5 && i.stock > 0).length,
    out:      items.filter(i => i.active && i.stock === 0).length,
    value:    items.filter(i => i.active).reduce((a, i) => a + i.price * i.stock, 0),
  }), [items]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-dark-600 flex items-center justify-between">
        <div>
          <h1 className="font-display font-700 text-xl">Inventory</h1>
          <p className="text-dark-400 text-xs mt-0.5">Real-time stock overview</p>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={copyRestock} title="Copy low / out-of-stock items as text to send to your supplier"
            className="flex items-center gap-2 text-sm text-dark-300 hover:text-white transition-colors">
            <ClipboardCopy size={14} /> {copied || 'Copy restock list'}
          </button>
          <button onClick={load} className="flex items-center gap-2 text-sm text-dark-300 hover:text-white transition-colors">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="px-6 py-4 grid grid-cols-4 gap-3 border-b border-dark-600">
        {[
          { label: 'Total Items',   value: stats.total,                      color: 'text-white' },
          { label: 'Low Stock',     value: stats.low,                        color: 'text-yellow-400', icon: <TrendingDown size={13} /> },
          { label: 'Out of Stock',  value: stats.out,                        color: 'text-red-400',    icon: <AlertTriangle size={13} /> },
          { label: 'Stock Value',   value: `${cur}${stats.value.toLocaleString()}`, color: 'text-brand-400' },
        ].map(s => (
          <div key={s.label} className="bg-dark-800 rounded-xl p-3 border border-dark-600">
            <div className={`font-mono font-700 text-lg ${s.color} flex items-center gap-1.5`}>
              {s.icon}{s.value}
            </div>
            <div className="text-dark-400 text-xs mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="px-6 py-3 flex items-center gap-3 border-b border-dark-600">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-300" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-dark-300 focus:outline-none focus:border-brand-500"
          />
        </div>
        {['all','low','out','inactive','slow'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-600 capitalize transition-all
              ${filter === f ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'text-dark-400 hover:text-white'}`}>
            {f === 'all' ? 'All Items' : f === 'low' ? '⚠ Low Stock' : f === 'out' ? '✕ Out of Stock' : f === 'slow' ? `Not sold 30 days (${slowIds.size})` : 'Inactive'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-dark-800 border-b border-dark-600">
              <tr className="text-dark-400 text-xs uppercase tracking-wide">
                <th className="text-left px-6 py-3">Item</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-right px-4 py-3">Price</th>
                <th className="text-right px-4 py-3">Stock</th>
                <th className="text-right px-4 py-3">Unit</th>
                <th className="text-right px-4 py-3">Value</th>
                <th className="text-center px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => {
                const stockStatus = !item.active ? 'inactive'
                  : item.stock === 0 ? 'out'
                  : item.stock <= 5  ? 'low'
                  : 'ok';
                return (
                  <tr key={item.id} className="border-b border-dark-700 hover:bg-dark-800/50 transition-colors">
                    <td className="px-6 py-3 font-500 text-white">
                      {item.name}
                      {slowIds.has(item.id) && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full bg-dark-600 text-dark-300" title="No sales in the last 30 days">slow</span>}
                    </td>
                    <td className="px-4 py-3 text-dark-300">{item.category}</td>
                    <td className="px-4 py-3 text-right font-mono text-brand-400">{cur}{item.price.toLocaleString()}</td>
                    <td className={`px-4 py-3 text-right font-mono font-700
                      ${stockStatus === 'out' ? 'text-red-400' : stockStatus === 'low' ? 'text-yellow-400' : 'text-white'}`}>
                      {item.stock}
                    </td>
                    <td className="px-4 py-3 text-right text-dark-400">{item.unit}</td>
                    <td className="px-4 py-3 text-right font-mono text-dark-300">
                      {cur}{(item.price * item.stock).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-600
                        ${stockStatus === 'ok'       ? 'bg-green-500/15 text-green-400'
                        : stockStatus === 'low'     ? 'bg-yellow-500/15 text-yellow-400'
                        : stockStatus === 'out'     ? 'bg-red-500/15 text-red-400'
                        : 'bg-dark-600 text-dark-400'}`}>
                        {stockStatus === 'ok' ? 'In Stock' : stockStatus === 'low' ? 'Low' : stockStatus === 'out' ? 'Out' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
