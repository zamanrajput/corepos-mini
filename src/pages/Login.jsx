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
import { Coffee, Lock, User, AlertCircle } from 'lucide-react';
import TitleBar from '../components/TitleBar';

export default function Login({ onLogin, config }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [shake, setShake]       = useState(false);

  const handleSubmit = async () => {
    if (!username || !password) { setError('Enter username and password'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 300));
    const ok = onLogin(username, password);
    if (!ok) {
      setError('Invalid credentials');
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
    setLoading(false);
  };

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

        <div className="relative z-10 text-center">
          <div className="w-20 h-20 bg-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-6 pulse-orange">
            <Coffee size={40} className="text-white" />
          </div>
          <h1 className="font-display text-4xl font-800 text-white mb-2">{config.shop.name}</h1>
          <p className="text-dark-300 text-lg">{config.shop.tagline}</p>
          <div className="mt-8 text-dark-400 text-sm">{config.shop.address}</div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="w-1/2 flex flex-col items-center justify-center px-16">
        <div className={`w-full max-w-sm transition-all duration-150 ${shake ? 'translate-x-2' : ''}`}>
          <h2 className="font-display text-3xl font-700 mb-1">Welcome back</h2>
          <p className="text-dark-300 mb-8 text-sm">Sign in to access the POS system</p>

          <div className="space-y-4">
            <div className="relative">
              <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-300" />
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={e => { setUsername(e.target.value); setError(''); }}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-11 pr-4 py-3 text-white placeholder-dark-300 focus:outline-none focus:border-brand-500 transition-colors"
              />
            </div>

            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-300" />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                className="w-full bg-dark-700 border border-dark-500 rounded-xl pl-11 pr-4 py-3 text-white placeholder-dark-300 focus:outline-none focus:border-brand-500 transition-colors"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-400 text-sm">
                <AlertCircle size={14} />
                {error}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-brand-500 hover:bg-brand-600 active:bg-brand-700 text-white font-600 py-3 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Sign In'}
            </button>
          </div>

          <p className="text-dark-400 text-xs mt-8 text-center">{BRAND.powered} · {BRAND.website} · v{BRAND.version}</p>
        </div>
      </div>
    </div>
  );
}
