/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Layout from './components/Layout';
import Setup from './pages/Setup';
import { api } from './lib/api';

export default function App() {
  const [config, setConfig] = useState(null);
  const [authed, setAuthed] = useState(false);

  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    (async () => {
      const cfg = await api.getConfig();
      if (cfg.setupComplete !== true) {
        // Existing installs (already have sales or a customised shop name) skip setup.
        const sales = await api.getSales(1).catch(() => []);
        const existing = (sales && sales.length > 0) || (cfg.shop?.name && cfg.shop.name !== 'Cafe & Play Area');
        if (existing) {
          const done = { ...cfg, setupComplete: true };
          await api.saveConfig(done);
          setConfig(done);
          return;
        }
        setNeedsSetup(true);
      }
      setConfig(cfg);
    })();
  }, []);

  const handleSetupComplete = async ({ name, phone, address, currency, username, password }) => {
    const next = {
      ...config,
      shop: { ...config.shop, name, phone, address },
      currency,
      auth: { username, password },
      setupComplete: true,
    };
    await api.saveConfig(next);
    setConfig(next);
    setNeedsSetup(false);
    setAuthed(true);
  };

  const handleLogin = (username, password) => {
    if (!config) return false;
    if (username === config.auth.username && password === config.auth.password) {
      setAuthed(true);
      return true;
    }
    return false;
  };

  if (!config) return (
    <div className="h-screen flex items-center justify-center bg-dark-900">
      <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (needsSetup) return <Setup config={config} onComplete={handleSetupComplete} />;

  if (!authed) return <Login onLogin={handleLogin} config={config} />;

  return <Layout config={config} setConfig={setConfig} onLogout={() => setAuthed(false)} />;
}
