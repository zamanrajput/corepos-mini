/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Save, X, TrendingUp, TrendingDown, RefreshCw, PowerOff } from 'lucide-react';
import { api } from '../lib/api';

const CATEGORIES = [
  // Cafe / food stall
  'Drinks', 'Food', 'Dessert', 'Snacks', 'Bakery', 'Beverages', 'Play',
  // General / karyana store
  'Groceries', 'Dairy', 'Frozen Foods', 'Household', 'Cleaning Supplies',
  'Personal Care', 'Cosmetics & Beauty', 'Stationery', 'Electronics',
  'Mobile Accessories', 'Hardware', 'Toys', 'Clothing', 'Footwear',
  'Baby Care', 'Pet Supplies', 'Tobacco', 'Pharmacy',
  'Other',
];
const UNITS      = ['pcs', 'cup', 'plate', 'bottle', 'slice', 'token', 'pass', 'box', 'kg', 'g'];

const emptyForm = { name: '', category: 'Drinks', price: '', stock: '', unit: 'pcs' };

const SORTS = {
  name_asc:   { label: 'Name (A–Z)',       fn: (a, b) => a.name.localeCompare(b.name) },
  name_desc:  { label: 'Name (Z–A)',       fn: (a, b) => b.name.localeCompare(a.name) },
  price_asc:  { label: 'Price (Low–High)', fn: (a, b) => a.price - b.price },
  price_desc: { label: 'Price (High–Low)', fn: (a, b) => b.price - a.price },
  stock_asc:  { label: 'Stock (Low–High)', fn: (a, b) => a.stock - b.stock },
  stock_desc: { label: 'Stock (High–Low)', fn: (a, b) => b.stock - a.stock },
};

// Module-level (not inside StockManagement) so it keeps a stable component
// identity across re-renders — see SettingsPage.jsx's Section/Field for why
// that matters: defining a component inside a parent's function body causes
// React to remount it (and lose input focus) on every keystroke-driven
// re-render of the parent.
function CategoryAutocomplete({ value, onChange, suggestions }) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  // Tracks whether the user has actually typed since the field was
  // focused. Without this, opening the form with a pre-filled value
  // (e.g. "Drinks" as the default) immediately filters the suggestion
  // list against that existing text — so you'd only ever see the one
  // category already in the box instead of the full list to browse.
  const [hasTyped, setHasTyped] = useState(false);

  const filtered = hasTyped && value.trim()
    ? suggestions.filter(c => c.toLowerCase().includes(value.trim().toLowerCase()))
    : suggestions;
  const shown = filtered.slice(0, 8);

  const pick = (c) => { onChange(c); setOpen(false); setHasTyped(false); };

  return (
    <div className="relative">
      <input
        value={value}
        onChange={e => { onChange(e.target.value); setOpen(true); setHasTyped(true); setHighlight(0); }}
        onFocus={e => { setOpen(true); setHasTyped(false); e.target.select(); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={e => {
          if (!open || shown.length === 0) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(h + 1, shown.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(shown[highlight]); }
          else if (e.key === 'Escape') { setOpen(false); }
        }}
        placeholder="Type to search or add a category"
        className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
      />
      {open && shown.length > 0 && (
        <div className="absolute z-20 mt-1 w-full bg-dark-700 border border-dark-500 rounded-xl max-h-48 overflow-y-auto shadow-xl">
          {shown.map((c, i) => (
            <button key={c} type="button"
              onMouseDown={() => pick(c)}
              className={`w-full text-left px-4 py-2 text-sm transition-colors
                ${i === highlight ? 'bg-brand-500/20 text-white' : 'text-dark-200 hover:bg-dark-600 hover:text-white'}`}>
              {c}
            </button>
          ))}
        </div>
      )}
      {open && shown.length === 0 && hasTyped && value.trim() && (
        <div className="absolute z-20 mt-1 w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2 text-xs text-dark-400 shadow-xl">
          No match — "{value.trim()}" will be used as a new category
        </div>
      )}
    </div>
  );
}

// Dropdown checkbox multi-select for the category filter bar. Also module
// scope for the same stable-identity reason as CategoryAutocomplete above.
function CategoryMultiSelect({ options, selected, onChange }) {
  const [open, setOpen] = useState(false);

  const toggle = (c) => {
    onChange(selected.includes(c) ? selected.filter(s => s !== c) : [...selected, c]);
  };

  const label = selected.length === 0
    ? 'All Categories'
    : selected.length === 1
      ? selected[0]
      : `${selected.length} categories`;

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="bg-dark-800 border border-dark-600 rounded-xl px-3 py-2 text-xs text-dark-200 hover:border-dark-400 transition-colors flex items-center gap-2 whitespace-nowrap">
        {label}
        <span className="text-dark-500">▾</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute z-20 mt-1 w-56 bg-dark-800 border border-dark-600 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 border-b border-dark-600">
              <button type="button" onClick={() => onChange([])} className="text-xs text-brand-400 hover:text-brand-300">Clear</button>
              <button type="button" onClick={() => onChange(options)} className="text-xs text-brand-400 hover:text-brand-300">Select all</button>
            </div>
            <div className="max-h-64 overflow-y-auto">
              {options.map(c => (
                <label key={c} className="flex items-center gap-2 px-3 py-2 text-xs text-dark-200 hover:bg-dark-700 cursor-pointer">
                  <input type="checkbox" checked={selected.includes(c)} onChange={() => toggle(c)}
                    className="accent-brand-500" />
                  {c}
                </label>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function StockManagement({ config }) {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]       = useState(emptyForm);
  const [editId, setEditId]   = useState(null);
  const [stockModal, setStockModal] = useState(null); // { item, type: 'add'|'remove' }
  const [stockChange, setStockChange] = useState('');
  const [stockReason, setStockReason] = useState('');
  const [saving, setSaving]   = useState(false);
  const [toast, setToast]     = useState(null);

  // Filters — defaulting statusFilter to 'active' means deleted/deactivated
  // items no longer clutter the main list (previously they stayed visible,
  // just greyed out, regardless of this setting not existing at all).
  const [statusFilter, setStatusFilter]     = useState('active'); // active | inactive | all
  const [categoryFilter, setCategoryFilter] = useState([]); // [] = all categories
  const [search, setSearch]                 = useState('');
  const [sortBy, setSortBy]                 = useState('name_asc');

  const load = () => { setLoading(true); api.getAllItems().then(d => { setItems(d); setLoading(false); }); };
  useEffect(() => { load(); }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const openAdd = () => { setForm(emptyForm); setEditId(null); setShowForm(true); };

  const openEdit = (item) => {
    setForm({ name: item.name, category: item.category, price: item.price, stock: item.stock, unit: item.unit });
    setEditId(item.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.price) { showToast('Name and price required', 'error'); return; }
    setSaving(true);
    if (editId) {
      await api.updateItem({ ...form, id: editId, active: 1, price: parseFloat(form.price), stock: parseInt(form.stock) || 0 });
      showToast('Item updated');
    } else {
      await api.addItem({ ...form, price: parseFloat(form.price), stock: parseInt(form.stock) || 0 });
      showToast('Item added');
    }
    setShowForm(false);
    load();
    setSaving(false);
  };

  const handleDeactivate = async (id) => {
    if (!confirm('Deactivate this item? It will move to the Inactive list — use Restore to bring it back, or permanently delete it from there.')) return;
    await api.deleteItem(id);
    showToast('Item deactivated');
    load();
  };

  const handlePurge = async (id, name) => {
    if (!confirm(`Permanently delete "${name}"? This cannot be undone. Sales history referencing this item is kept, but the item itself will be gone for good.`)) return;
    await api.purgeItem(id);
    showToast('Item permanently deleted');
    load();
  };

  const handleStockAdjust = async () => {
    const n = parseInt(stockChange);
    if (!n || n <= 0) { showToast('Enter valid quantity', 'error'); return; }
    setSaving(true);
    const delta = stockModal.type === 'add' ? n : -n;
    await api.updateStock({ id: stockModal.item.id, change: delta, reason: stockReason || 'Manual adjustment' });
    showToast(`Stock ${stockModal.type === 'add' ? 'added' : 'removed'}: ${n} ${stockModal.item.unit}`);
    setStockModal(null);
    setStockChange('');
    setStockReason('');
    load();
    setSaving(false);
  };

  const cur = config.currency;

  const categoriesInUse = [...new Set(items.map(i => i.category))].sort();

  // Master list + any custom categories a store already typed in, so both
  // the Add form's autocomplete AND the filter bar always show every
  // category — not just ones some item currently happens to use.
  const allCategorySuggestions = [...new Set([...CATEGORIES, ...categoriesInUse])].sort();

  const visibleItems = items
    .filter(i => statusFilter === 'all' ? true : statusFilter === 'active' ? !!i.active : !i.active)
    .filter(i => categoryFilter.length === 0 ? true : categoryFilter.includes(i.category))
    .filter(i => search.trim() ? i.name.toLowerCase().includes(search.trim().toLowerCase()) : true)
    .sort(SORTS[sortBy].fn);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-10 right-4 z-50 px-4 py-3 rounded-xl text-sm font-500 shadow-xl animate-in
          ${toast.type === 'error' ? 'bg-red-500/20 border border-red-500/30 text-red-300' : 'bg-green-500/20 border border-green-500/30 text-green-300'}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="px-6 py-4 border-b border-dark-600 flex items-center justify-between">
        <div>
          <h1 className="font-display font-700 text-xl">Stock Management</h1>
          <p className="text-dark-400 text-xs mt-0.5">Add, edit, and adjust inventory</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="p-2 text-dark-400 hover:text-white transition-colors">
            <RefreshCw size={15} />
          </button>
          <button onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-600 rounded-xl transition-colors">
            <Plus size={15} /> Add Item
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="px-6 py-3 border-b border-dark-600 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 bg-dark-800 border border-dark-600 rounded-xl p-1">
          {['active', 'inactive', 'all'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-600 capitalize transition-colors
                ${statusFilter === s ? 'bg-brand-500 text-white' : 'text-dark-300 hover:text-white'}`}>
              {s}
            </button>
          ))}
        </div>

        <CategoryMultiSelect
          options={allCategorySuggestions}
          selected={categoryFilter}
          onChange={setCategoryFilter}
        />

        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="bg-dark-800 border border-dark-600 rounded-xl px-3 py-2 text-xs text-dark-200 focus:outline-none focus:border-brand-500">
          {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
        </select>

        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items..."
          className="flex-1 min-w-[140px] bg-dark-800 border border-dark-600 rounded-xl px-3 py-2 text-xs text-white placeholder-dark-400 focus:outline-none focus:border-brand-500" />

        <span className="text-xs text-dark-500 whitespace-nowrap">{visibleItems.length} item{visibleItems.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-dark-400 text-sm">
            No items match these filters.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-dark-800 border-b border-dark-600">
              <tr className="text-dark-400 text-xs uppercase tracking-wide">
                <th className="text-left px-6 py-3">Name</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-right px-4 py-3">Price</th>
                <th className="text-right px-4 py-3">Stock</th>
                <th className="text-right px-4 py-3">Unit</th>
                <th className="text-center px-4 py-3">Status</th>
                <th className="text-center px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map(item => (
                <tr key={item.id} className={`border-b border-dark-700 hover:bg-dark-800/50 transition-colors ${!item.active ? 'opacity-40' : ''}`}>
                  <td className="px-6 py-3 font-500 text-white">{item.name}</td>
                  <td className="px-4 py-3 text-dark-300">{item.category}</td>
                  <td className="px-4 py-3 text-right font-mono text-brand-400">{cur}{item.price.toLocaleString()}</td>
                  <td className={`px-4 py-3 text-right font-mono font-700
                    ${item.stock === 0 ? 'text-red-400' : item.stock <= 5 ? 'text-yellow-400' : 'text-white'}`}>
                    {item.stock}
                  </td>
                  <td className="px-4 py-3 text-right text-dark-400">{item.unit}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-600
                      ${item.active ? 'bg-green-500/15 text-green-400' : 'bg-dark-600 text-dark-400'}`}>
                      {item.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1">
                      {item.active ? <>
                        <button onClick={() => { setStockModal({ item, type: 'add' }); }}
                          className="p-1.5 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-400 transition-colors" title="Add stock">
                          <TrendingUp size={13} />
                        </button>
                        <button onClick={() => { setStockModal({ item, type: 'remove' }); }}
                          className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors" title="Remove stock">
                          <TrendingDown size={13} />
                        </button>
                        <button onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg bg-dark-600 hover:bg-dark-500 text-dark-300 hover:text-white transition-colors" title="Edit">
                          <Edit2 size={13} />
                        </button>
                        <button onClick={() => handleDeactivate(item.id)}
                          className="p-1.5 rounded-lg bg-dark-600 hover:bg-yellow-500/20 text-dark-300 hover:text-yellow-400 transition-colors" title="Deactivate">
                          <PowerOff size={13} />
                        </button>
                      </> : <>
                        <button onClick={async () => { await api.updateItem({ ...item, active: 1 }); showToast('Item restored'); load(); }}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-400 text-xs font-600 transition-colors" title="Restore">
                          <RefreshCw size={12} /> Restore
                        </button>
                        <button onClick={() => handlePurge(item.id, item.name)}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-600 transition-colors" title="Delete permanently">
                          <Trash2 size={12} /> Delete
                        </button>
                      </>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
          <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 w-96 animate-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-700 text-lg">{editId ? 'Edit Item' : 'Add New Item'}</h3>
              <button onClick={() => setShowForm(false)} className="text-dark-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Item Name *</label>
                <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500" placeholder="e.g. Latte" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-dark-400 mb-1 block">Category</label>
                  <CategoryAutocomplete
                    value={form.category}
                    onChange={c => setForm({...form, category: c})}
                    suggestions={allCategorySuggestions}
                  />
                </div>
                <div>
                  <label className="text-xs text-dark-400 mb-1 block">Unit</label>
                  <select value={form.unit} onChange={e => setForm({...form, unit: e.target.value})}
                    className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500">
                    {UNITS.map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-dark-400 mb-1 block">Price (PKR) *</label>
                  <input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})}
                    className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500" placeholder="0" />
                </div>
                <div>
                  <label className="text-xs text-dark-400 mb-1 block">Initial Stock</label>
                  <input type="number" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})}
                    className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500" placeholder="0" />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 rounded-xl border border-dark-500 text-dark-300 hover:text-white text-sm transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-600 transition-colors flex items-center justify-center gap-2">
                {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Save size={14} /> Save</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stock Adjust Modal */}
      {stockModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
          <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 w-80 animate-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-700">{stockModal.type === 'add' ? 'Add Stock' : 'Remove Stock'}</h3>
              <button onClick={() => setStockModal(null)} className="text-dark-400 hover:text-white"><X size={16} /></button>
            </div>
            <p className="text-sm text-dark-300 mb-4">{stockModal.item.name} — Current: <span className="text-white font-600">{stockModal.item.stock} {stockModal.item.unit}</span></p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Quantity</label>
                <input type="number" value={stockChange} onChange={e => setStockChange(e.target.value)} min="1"
                  className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500" placeholder="Enter quantity" />
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1 block">Reason (optional)</label>
                <input value={stockReason} onChange={e => setStockReason(e.target.value)}
                  className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500" placeholder="e.g. New delivery" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setStockModal(null)} className="flex-1 py-2.5 rounded-xl border border-dark-500 text-dark-300 text-sm">Cancel</button>
              <button onClick={handleStockAdjust} disabled={saving}
                className={`flex-1 py-2.5 rounded-xl text-white text-sm font-600 flex items-center justify-center gap-2 transition-colors
                  ${stockModal.type === 'add' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : stockModal.type === 'add' ? '+ Add' : '− Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
