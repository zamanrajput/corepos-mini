/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState } from 'react';
import { X, UserPlus } from 'lucide-react';
import { api } from '../lib/api';

// Reusable Add/Edit Customer modal.
// props:
//   customer   - existing customer to edit (omit for "add new")
//   onClose()  - called to dismiss without saving
//   onSaved(customer) - called with the saved/created customer record
export default function CustomerFormModal({ customer, onClose, onSaved }) {
  const isEdit = !!customer;
  const [form, setForm] = useState({
    name: customer?.name || '',
    contact_person: customer?.contact_person || '',
    phone: customer?.phone || '',
    address: customer?.address || '',
    credit_limit: customer?.credit_limit ?? 0,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim()) { setError('Customer/company name is required'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, credit_limit: Number(form.credit_limit) || 0 };
      if (isEdit) {
        await api.updateCustomer({ ...payload, id: customer.id });
        onSaved({ ...customer, ...payload });
      } else {
        const id = await api.addCustomer(payload);
        onSaved({ id, ...payload, active: 1, balance: 0 });
      }
    } catch (e) {
      setError(e.message || 'Failed to save customer');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-dark-800 border border-dark-600 rounded-2xl w-full max-w-md animate-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-600">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-brand-400" />
            <h3 className="font-display font-700 text-white text-sm">{isEdit ? 'Edit Customer' : 'Add Customer'}</h3>
          </div>
          <button onClick={onClose} className="text-dark-400 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {error && (
            <div className="bg-red-500/15 border border-red-500/30 text-red-300 text-xs rounded-lg px-3 py-2">{error}</div>
          )}
          <Field label="Customer / Company Name *">
            <input value={form.name} onChange={set('name')} autoFocus
              className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500" />
          </Field>
          <Field label="Contact Person">
            <input value={form.contact_person} onChange={set('contact_person')}
              className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500" />
          </Field>
          <Field label="Contact Number">
            <input value={form.phone} onChange={set('phone')}
              className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500" />
          </Field>
          <Field label="Address">
            <textarea value={form.address} onChange={set('address')} rows={2}
              className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500 resize-none" />
          </Field>
          <Field label="Credit Limit (Rs.)">
            <input type="number" min="0" value={form.credit_limit} onChange={set('credit_limit')}
              className="w-full bg-dark-700 border border-dark-500 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500 font-mono" />
          </Field>
        </div>

        <div className="flex items-center gap-2 px-5 py-4 border-t border-dark-600">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-500 text-dark-300 hover:text-white hover:bg-dark-700 transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2.5 rounded-xl text-sm font-700 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white transition-colors">
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Customer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs text-dark-300 mb-1">{label}</label>
      {children}
    </div>
  );
}
