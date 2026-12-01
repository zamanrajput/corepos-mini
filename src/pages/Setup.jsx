/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { BRAND } from '../lib/branding';
import { useState } from 'react';
import { Coffee, Store, Phone, MapPin, User, Lock, AlertCircle, Banknote } from 'lucide-react';
import TitleBar from '../components/TitleBar';

const DEFAULT_USER = 'admin';
const DEFAULT_PASS = '1234';

const inputCls = 'w-full bg-dark-700 border border-dark-500 rounded-xl pl-11 pr-4 py-3 text-white placeholder-dark-300 focus:outline-none focus:border-brand-500 transition-colors';

function Field({ icon: Icon, children }) {
  return (
    <div className="relative">
      <Icon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-300" />
      {children}
    </div>
  );
}

// First-run setup: shown once, before login, on a fresh install.
export default function Setup({ config, onComplete }) {
  const [name, setName]         = useState('');
  const [phone, setPhone]       = useState('');
  const [address, setAddress]   = useState('');
  const [currency, setCurrency] = useState(config.currency || 'Rs.');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [error, setError]       = useState('');
  const [askDefaults, setAskDefaults] = useState(false);
  const [saving, setSaving]     = useState(false);

  const finish = async (user, pass) => {
    setSaving(true);
    await onComplete({
      name: name.trim(), phone: phone.trim(), address: address.trim(),
      currency: currency.trim() || 'Rs.',
      username: user, password: pass,
    });
    setSaving(false);
  };

  const handleSubmit = () => {
    setError('');
    if (!name.trim())  { setError('Enter your business name'); return; }
    if (!phone.trim()) { setError('Enter your business phone number'); return; }

    const hasUser = username.trim() !== '';
    const hasPass = password !== '';

    if (!hasUser && !hasPass) { setAskDefaults(true); return; }
    if (hasUser !== hasPass)  { setError('Enter both a username and a password, or leave both empty to use the defaults'); return; }
    if (password.length < 4)  { setError('Password must be at least 4 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }

    finish(username.trim(), password);
  };

  const onEnter = e => e.key === 'Enter' && handleSubmit();

  return (
    <div className="h-screen w-screen flex bg-dark-900 overflow-hidden select-none">
      <TitleBar />

      {/* Left panel */}
      <div className="w-1/2 flex flex-col items-center justify-center bg-dark-800 border-r border-dark-600 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'radial-gradient(circle at 2px 2px, #f97316 1px, transparent 0)',
          backgroundSize: '32px 32px'
        }} />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-brand-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-brand-800/10 rounded-full blur-3xl" />
        <div className="relative z-10 text-center px-10">
          <div className="w-20 h-20 bg-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-6 pulse-orange">
            <Coffee size={40} className="text-white" />
          </div>
          <h1 className="font-display text-4xl font-800 text-white mb-2">{BRAND.product}</h1>
          <p className="text-dark-300 text-lg">Let's set up your shop</p>
          <p className="mt-6 text-dark-400 text-sm leading-relaxed">
            This takes a minute. Your details appear on receipts and you can change them any time in Settings.
          </p>
        </div>
      </div>

      {/* Right panel - setup form */}
      <div className="w-1/2 flex flex-col items-center justify-center px-16 overflow-y-auto py-10">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-3xl font-700 mb-1">Welcome</h2>
          <p className="text-dark-300 mb-6 text-sm">Create your shop profile and login</p>

          <div className="space-y-3">
            <Field icon={Store}>
              <input autoFocus className={inputCls} placeholder="Business name *" value={name}
                onChange={e => { setName(e.target.value); setError(''); }} onKeyDown={onEnter} />
            </Field>
            <Field icon={Phone}>
              <input className={inputCls} placeholder="Phone number *" value={phone}
                onChange={e => { setPhone(e.target.value); setError(''); }} onKeyDown={onEnter} />
            </Field>
            <Field icon={MapPin}>
              <input className={inputCls} placeholder="Address (optional)" value={address}
                onChange={e => setAddress(e.target.value)} onKeyDown={onEnter} />
            </Field>
            <Field icon={Banknote}>
              <input className={inputCls} placeholder="Currency symbol" list="currency-list" value={currency}
                onChange={e => setCurrency(e.target.value)} onKeyDown={onEnter} />
              <datalist id="currency-list">
                {['Rs.', '$', '£', '€', 'AED', 'RM', 'SAR'].map(c => <option key={c} value={c} />)}
              </datalist>
            </Field>

            <div className="pt-2 border-t border-dark-600" />
            <p className="text-dark-400 text-xs">Login — leave empty to use the default ({DEFAULT_USER} / {DEFAULT_PASS})</p>

            <Field icon={User}>
              <input className={inputCls} placeholder="Username" value={username}
                onChange={e => { setUsername(e.target.value); setError(''); }} onKeyDown={onEnter} />
            </Field>
            <Field icon={Lock}>
              <input type="password" className={inputCls} placeholder="Password" value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }} onKeyDown={onEnter} />
            </Field>
            <Field icon={Lock}>
              <input type="password" className={inputCls} placeholder="Confirm password" value={confirm}
                onChange={e => { setConfirm(e.target.value); setError(''); }} onKeyDown={onEnter} />
            </Field>

            {error && (
              <div className="flex items-start gap-2 text-red-400 text-sm">
                <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                {error}
              </div>
            )}

            <button onClick={handleSubmit} disabled={saving}
              className="w-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white font-600 py-3 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
              {saving ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Finish setup'}
            </button>
          </div>

          <p className="text-dark-400 text-xs mt-6 text-center">{BRAND.powered} · {BRAND.website} · v{BRAND.version}</p>
        </div>
      </div>

      {/* Default-credentials prompt */}
      {askDefaults && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center">
          <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 w-[400px] space-y-4">
            <h3 className="font-display font-700 text-lg">No username or password entered</h3>
            <p className="text-sm text-dark-300 leading-relaxed">
              Use the default login <span className="font-mono text-white">{DEFAULT_USER}</span> /{' '}
              <span className="font-mono text-white">{DEFAULT_PASS}</span>? Anyone who knows the defaults can
              sign in, so change them later in Settings → Login Credentials.
            </p>
            <div className="flex gap-3 pt-1">
              <button onClick={() => setAskDefaults(false)}
                className="flex-1 py-2.5 rounded-xl border border-dark-500 text-dark-200 text-sm hover:text-white hover:border-dark-400 transition-colors">
                Set my own
              </button>
              <button onClick={() => { setAskDefaults(false); finish(DEFAULT_USER, DEFAULT_PASS); }}
                className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-600 transition-colors">
                Use defaults
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
