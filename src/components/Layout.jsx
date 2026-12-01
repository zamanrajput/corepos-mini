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
import { ShoppingCart, Package, BarChart3, Settings, LogOut, Coffee, ClipboardList, ChevronRight, Info, BookUser, Archive } from 'lucide-react';
import POS from '../pages/POS';
import Inventory from '../pages/Inventory';
import StockManagement from '../pages/StockManagement';
import SalesHistory from '../pages/SalesHistory';
import Ledger from '../pages/Ledger';
import Backup from '../pages/Backup';
import SettingsPage from '../pages/SettingsPage';
import About from '../pages/About';
import TitleBar from './TitleBar';

const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { id: 'pos', label: 'Point of Sale', icon: ShoppingCart },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { id: 'inventory', label: 'Inventory',  icon: Package },
      { id: 'stock',     label: 'Stock Mgmt', icon: ClipboardList },
    ],
  },
  {
    label: 'Records',
    items: [
      { id: 'sales',  label: 'Sales History', icon: BarChart3 },
      { id: 'ledger', label: 'Ledger',        icon: BookUser },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings',        icon: Settings },
      { id: 'backup',   label: 'Backup',          icon: Archive },
    ],
  },
];

export default function Layout({ config, setConfig, onLogout }) {
  const [page, setPage] = useState('pos');
  // { customerId, ts } — set when another screen (e.g. Sales History) wants
  // to jump straight into a specific customer's ledger detail view.
  const [ledgerNav, setLedgerNav] = useState(null);

  const openCustomerLedger = (customerId) => {
    setLedgerNav({ customerId, ts: Date.now() });
    setPage('ledger');
  };

  const renderPage = () => {
    switch (page) {
      case 'pos':       return <POS config={config} />;
      case 'inventory': return <Inventory config={config} />;
      case 'stock':     return <StockManagement config={config} />;
      case 'sales':     return <SalesHistory config={config} onOpenCustomer={openCustomerLedger} />;
      case 'ledger':    return <Ledger config={config} navRequest={ledgerNav} />;
      case 'backup':    return <Backup />;
      case 'settings':  return <SettingsPage config={config} setConfig={setConfig} />;
      case 'about':     return <About />;
      default:          return <POS config={config} />;
    }
  };

  return (
    <div className="h-screen w-screen flex bg-dark-900 overflow-hidden">
      <TitleBar />

      {/* Sidebar */}
      <div className="w-56 flex-shrink-0 bg-dark-800 border-r border-dark-600 flex flex-col pt-8">
        {/* Logo */}
        <div className="px-5 pb-6 border-b border-dark-600">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-brand-500 rounded-xl flex items-center justify-center">
              <Coffee size={18} className="text-white" />
            </div>
            <div>
              <div className="font-display font-700 text-sm text-white leading-tight">{config.shop.name}</div>
              <div className="text-xs text-dark-300">POS System</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map(group => (
            <div key={group.label}>
              <div className="px-3 pb-1.5 text-[10px] font-700 text-dark-500 uppercase tracking-wider">
                {group.label}
              </div>
              <div className="space-y-1">
                {group.items.map(({ id, label, icon: Icon }) => {
                  const active = page === id;
                  return (
                    <button key={id} onClick={() => setPage(id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-500 transition-all duration-150 group
                        ${active
                          ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20'
                          : 'text-dark-300 hover:text-white hover:bg-dark-700'}`}>
                      <Icon size={17} className={active ? 'text-brand-400' : 'text-dark-400 group-hover:text-white'} />
                      <span className="flex-1 text-left">{label}</span>
                      {active && <ChevronRight size={14} className="text-brand-500" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom: About + Logout */}
        <div className="p-3 border-t border-dark-600 space-y-1">
          <div className="px-3 pb-2 text-center">
            <div className="text-[10px] text-dark-400 leading-tight">{BRAND.powered}</div>
            <div className="text-[9px] text-dark-500">{BRAND.website}</div>
          </div>
          <button onClick={() => setPage('about')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all group
              ${page === 'about'
                ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20'
                : 'text-dark-300 hover:text-white hover:bg-dark-700'}`}>
            <Info size={17} />
            <span>About</span>
          </button>
          <button onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-dark-300 hover:text-red-400 hover:bg-red-500/10 transition-all">
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden pt-7">
        {renderPage()}
      </div>
    </div>
  );
}
