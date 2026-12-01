/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState, useEffect } from 'react';
import { Save, CheckCircle, Printer, Store, Lock, Receipt, RefreshCw, Wifi, WifiOff, AlertCircle, Monitor, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { BRAND } from '../lib/branding';

// Defined at module scope (not inside SettingsPage) so they keep a stable
// component identity across re-renders. When these were declared inside
// the SettingsPage function body, every keystroke triggered a re-render
// that created brand-new Section/Field function references, causing React
// to unmount and remount their DOM subtree — including whichever <input>
// you were typing in — which is what caused the focus-loss bug.
const Section = ({ icon: Icon, title, children }) => (
  <div className="bg-dark-800 border border-dark-600 rounded-2xl p-5 space-y-4">
    <div className="flex items-center gap-2 pb-3 border-b border-dark-600">
      <Icon size={16} className="text-brand-400" />
      <h3 className="font-display font-700 text-sm">{title}</h3>
    </div>
    {children}
  </div>
);

const Field = ({ label, children }) => (
  <div>
    <label className="text-xs text-dark-400 mb-1.5 block">{label}</label>
    {children}
  </div>
);

export default function SettingsPage({ config, setConfig }) {
  const [form, setForm]         = useState(JSON.parse(JSON.stringify(config)));
  const [saved, setSaved]       = useState(false);
  const [saving, setSaving]     = useState(false);
  const [printers, setPrinters] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting]   = useState(false);

  const update = (path, value) => {
    const parts = path.split('.');
    setForm(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      let obj = next;
      for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
      obj[parts[parts.length - 1]] = value;
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    await api.saveConfig(form);
    setConfig(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    setSaving(false);
  };

  const scanPrinters = async () => {
    setScanning(true);
    setTestResult(null);
    const list = await api.getPrinters();
    setPrinters(list);
    setScanning(false);
  };

  const testPrinter = async () => {
    setTesting(true);
    setTestResult(null);
    const html = `
      <div class="center bold big">${BRAND.name}</div>
      <div class="center sm">${BRAND.website}</div>
      <div class="line"></div>
      <div class="center">** Printer Test **</div>
      <div class="center sm">${BRAND.product} v${BRAND.version}</div>
      <div class="center sm">Printer Connected OK!</div>
      <div class="line"></div>
      <div class="center sm">${new Date().toLocaleString()}</div>
    `;
    const result = await api.printReceipt({ html, printerName: form.printer.name });
    setTestResult(result);
    setTesting(false);
  };

  const inp = "w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500 transition-colors";

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-6 py-4 border-b border-dark-600 flex items-center justify-between">
        <div>
          <h1 className="font-display font-700 text-xl">Settings</h1>
          <p className="text-dark-400 text-xs mt-0.5">Shop config, printer setup, and credentials</p>
        </div>
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-600 rounded-xl transition-colors">
          {saved   ? <><CheckCircle size={14} /> Saved!</>
          : saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          :           <><Save size={14} /> Save Changes</>}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Shop Info */}
        <Section icon={Store} title="Shop Information">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Shop Name">
              <input className={inp} value={form.shop.name} onChange={e => update('shop.name', e.target.value)} />
            </Field>
            <Field label="Tagline">
              <input className={inp} value={form.shop.tagline} onChange={e => update('shop.tagline', e.target.value)} />
            </Field>
            <Field label="Address">
              <input className={inp} value={form.shop.address} onChange={e => update('shop.address', e.target.value)} />
            </Field>
            <Field label="Phone">
              <input className={inp} value={form.shop.phone} onChange={e => update('shop.phone', e.target.value)} />
            </Field>
          </div>
          <Field label="Receipt Footer Message">
            <input className={inp} value={form.shop.footer} onChange={e => update('shop.footer', e.target.value)} />
          </Field>
        </Section>

        {/* Currency & Tax */}
        <Section icon={Receipt} title="Currency & Tax">
          <div className="grid grid-cols-3 gap-4">
            <Field label="Currency Symbol">
              <input className={inp} value={form.currency} onChange={e => update('currency', e.target.value)} />
            </Field>
            <Field label="Tax">
              <select className={inp} value={form.tax.enabled ? '1' : '0'} onChange={e => update('tax.enabled', e.target.value === '1')}>
                <option value="0">No Tax</option>
                <option value="1">Enable Tax</option>
              </select>
            </Field>
            <Field label="Tax Rate (%)">
              <input type="number" className={inp} disabled={!form.tax.enabled}
                value={form.tax.rate} onChange={e => update('tax.rate', parseFloat(e.target.value) || 0)} />
            </Field>
          </div>
        </Section>

        {/* Printer */}
        <Section icon={Printer} title="Thermal Printer Setup">
          <div className="space-y-3">
            {/* Printer enabled toggle */}
            <div className="flex items-center gap-3">
              <button onClick={() => update('printer.enabled', !form.printer.enabled)}
                className={`relative w-11 h-6 rounded-full transition-colors ${form.printer.enabled ? 'bg-brand-500' : 'bg-dark-500'}`}>
                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${form.printer.enabled ? 'translate-x-5' : ''}`} />
              </button>
              <span className="text-sm text-dark-300">
                {form.printer.enabled ? 'Thermal Printer Enabled' : 'Thermal Printer Disabled'}
              </span>
            </div>

            {/* Auto-print on checkout toggle */}
            <div className="flex items-center gap-3">
              <button onClick={() => update('printer.autoPrint', !(form.printer.autoPrint !== false))}
                className={`relative w-11 h-6 rounded-full transition-colors ${form.printer.autoPrint !== false ? 'bg-brand-500' : 'bg-dark-500'}`}>
                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${form.printer.autoPrint !== false ? 'translate-x-5' : ''}`} />
              </button>
              <div>
                <span className="text-sm text-dark-300">Auto-print on checkout</span>
                <p className="text-xs text-dark-500">Silently prints receipt when you tap Checkout (requires printer enabled)</p>
              </div>
            </div>

            {/* Show preview dialog toggle */}
            <div className="flex items-center gap-3">
              <button onClick={() => update('printer.showPreview', !(form.printer.showPreview !== false))}
                className={`relative w-11 h-6 rounded-full transition-colors ${form.printer.showPreview !== false ? 'bg-brand-500' : 'bg-dark-500'}`}>
                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${form.printer.showPreview !== false ? 'translate-x-5' : ''}`} />
              </button>
              <div>
                <span className="text-sm text-dark-300">Show receipt preview dialog</span>
                <p className="text-xs text-dark-500">Opens the receipt modal after every checkout</p>
              </div>
            </div>
          </div>

          {form.printer.enabled && (
            <div className="space-y-4">
              <div className="bg-dark-700 rounded-xl p-4 border border-dark-600">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-600 text-white">Step 1 — Detect Printers</p>
                    <p className="text-xs text-dark-400 mt-0.5">Make sure printer is ON, USB connected, and driver is installed</p>
                  </div>
                  <button onClick={scanPrinters} disabled={scanning}
                    className="flex items-center gap-2 px-4 py-2 bg-dark-600 hover:bg-dark-500 text-white text-xs font-600 rounded-xl transition-colors">
                    <RefreshCw size={13} className={scanning ? 'animate-spin' : ''} />
                    {scanning ? 'Scanning...' : 'Scan Printers'}
                  </button>
                </div>
                {printers.length > 0 && (
                  <div className="space-y-2 mt-2">
                    <p className="text-xs text-dark-400">{printers.length} printer(s) found — select yours:</p>
                    {printers.map((p, i) => {
                      const isSelected = form.printer.name === p.name;
                      return (
                        <button key={i} onClick={() => { update('printer.name', p.name); setTestResult(null); }}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all
                            ${isSelected ? 'border-brand-500/50 bg-brand-500/10 text-brand-400' : 'border-dark-500 bg-dark-600 text-dark-300 hover:text-white hover:border-dark-400'}`}>
                          <Monitor size={14} />
                          <div className="flex-1">
                            <div className="text-xs font-600">{p.name}</div>
                            {p.isDefault && <div className="text-xs text-dark-400">System Default</div>}
                          </div>
                          {isSelected && <CheckCircle size={14} className="text-brand-400" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                {printers.length === 0 && !scanning && (
                  <p className="text-xs text-dark-500 italic mt-2">Click "Scan Printers" to list all printers installed on this Windows PC</p>
                )}
              </div>

              <div className="bg-dark-700 rounded-xl p-4 border border-dark-600">
                <p className="text-sm font-600 text-white mb-3">Step 2 — Selected Printer</p>
                <Field label="Printer Name">
                  <input className={inp} value={form.printer.name || ''}
                    onChange={e => update('printer.name', e.target.value)}
                    placeholder="Select from list above or type exact printer name" />
                </Field>
                <p className="text-xs text-dark-500 mt-2">Must match exactly as shown in Windows → Settings → Printers & Scanners</p>
              </div>

              <div className="bg-dark-700 rounded-xl p-4 border border-dark-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-600 text-white">Step 3 — Test Print</p>
                    <p className="text-xs text-dark-400 mt-0.5">Prints a test receipt to confirm</p>
                  </div>
                  <button onClick={testPrinter} disabled={testing || !form.printer.name}
                    className="flex items-center gap-2 px-4 py-2 bg-brand-500/20 hover:bg-brand-500/30 text-brand-400 text-xs font-600 rounded-xl border border-brand-500/30 transition-colors disabled:opacity-40">
                    <Printer size={13} />
                    {testing ? 'Printing...' : 'Test Print'}
                  </button>
                </div>
                {testResult && (
                  <div className={`mt-3 flex items-center gap-2 text-sm px-3 py-2 rounded-xl
                    ${testResult.success ? 'bg-green-500/15 border border-green-500/30 text-green-400' : 'bg-red-500/15 border border-red-500/30 text-red-400'}`}>
                    {testResult.success ? <Wifi size={14} /> : <WifiOff size={14} />}
                    {testResult.success ? 'Printer OK! Test receipt printed.' : `Error: ${testResult.error}`}
                  </div>
                )}
              </div>

              <div className="flex items-start gap-3 p-3 bg-dark-700 rounded-xl border border-dark-600">
                <AlertCircle size={14} className="text-brand-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-dark-400 leading-relaxed">
                  This POS uses Windows' built-in print system. No extra USB drivers or Zadig needed.
                  Install your printer via Windows → Settings → Printers & Scanners → Add a printer.
                </p>
              </div>
            </div>
          )}
        </Section>

        {/* Login */}
        <Section icon={Lock} title="Login Credentials">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Username">
              <input className={inp} value={form.auth.username} onChange={e => update('auth.username', e.target.value)} />
            </Field>
            <Field label="Password">
              <input type="password" className={inp} value={form.auth.password} onChange={e => update('auth.password', e.target.value)} />
            </Field>
          </div>
          <div className="flex items-center gap-2 text-xs text-dark-400 mt-1">
            <AlertCircle size={12} />
            Changes take effect on next login
          </div>
        </Section>

        <div className="text-center text-xs text-dark-500 pb-4">
          {BRAND.name} — {BRAND.product} {BRAND.edition} v{BRAND.version} · Windows
        </div>
      </div>

    </div>
  );
}
