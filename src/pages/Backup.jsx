/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { useState } from 'react';
import { Archive, Download, Upload, AlertTriangle, CheckCircle, ShieldAlert, GitMerge, RotateCcw } from 'lucide-react';
import { api } from '../lib/api';

export default function Backup() {
  const [busy, setBusy]   = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleExport = async () => {
    setBusy(true);
    try {
      const res = await api.exportBackup();
      if (res.canceled) { setBusy(false); return; }
      if (res.success) showToast('Backup saved successfully');
      else showToast(res.error || 'Backup failed', 'error');
    } catch (e) {
      showToast(e.message || 'Backup failed', 'error');
    }
    setBusy(false);
  };

  const handleImport = async (mode) => {
    const warning = mode === 'replace'
      ? 'This will REPLACE all current data (items, sales, customers, ledger, settings) with the backup file, and restart the app. This cannot be undone. Continue?'
      : 'This will ADD data from the backup into your current data. Matching customers/items (by name) will be linked automatically; sales and ledger history will be added as new records. Continue?';
    if (!confirm(warning)) return;

    setBusy(true);
    try {
      const res = await api.importBackup(mode);
      if (res.canceled) { setBusy(false); return; }
      if (res.success) {
        if (res.restarting) {
          showToast('Restore complete — restarting app...');
        } else {
          showToast('Backup merged successfully — refresh pages to see new data');
        }
      } else {
        showToast(res.error || 'Restore failed', 'error');
      }
    } catch (e) {
      showToast(e.message || 'Restore failed', 'error');
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {toast && (
        <div className={`fixed top-10 right-4 z-40 flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-500 shadow-xl animate-in
          ${toast.type === 'error' ? 'bg-red-500/20 border border-red-500/30 text-red-300'
          : 'bg-green-500/20 border border-green-500/30 text-green-300'}`}>
          {toast.type === 'error' ? <AlertTriangle size={14} /> : <CheckCircle size={14} />}
          {toast.msg}
        </div>
      )}

      <div className="px-6 py-4 border-b border-dark-600">
        <h1 className="font-display font-700 text-xl">Backup &amp; Restore</h1>
        <p className="text-dark-400 text-xs mt-0.5">Export or restore everything — items, sales, customers, ledger &amp; settings</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-2xl">
        {/* Export */}
        <div className="bg-dark-800 rounded-2xl border border-dark-600 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-brand-500/15 rounded-xl flex items-center justify-center flex-shrink-0">
              <Download size={17} className="text-brand-400" />
            </div>
            <div>
              <h2 className="font-600 text-white text-sm">Export Backup</h2>
              <p className="text-dark-400 text-xs">Downloads a single file with everything — items, sales, customers, ledger, and settings</p>
            </div>
          </div>
          <button onClick={handleExport} disabled={busy}
            className="mt-3 flex items-center gap-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-sm font-600 px-4 py-2.5 rounded-xl transition-colors">
            <Download size={15} /> Download Backup
          </button>
        </div>

        {/* Restore */}
        <div className="bg-dark-800 rounded-2xl border border-dark-600 p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-brand-500/15 rounded-xl flex items-center justify-center flex-shrink-0">
              <Upload size={17} className="text-brand-400" />
            </div>
            <div>
              <h2 className="font-600 text-white text-sm">Restore from Backup</h2>
              <p className="text-dark-400 text-xs">Choose a backup file to bring data back in</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-dark-600 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1.5 text-yellow-400">
                <GitMerge size={14} />
                <span className="text-xs font-600">Merge</span>
              </div>
              <p className="text-dark-400 text-xs mb-3 leading-relaxed">
                Adds backup data into what you already have. Safe — nothing existing is deleted. Good for combining data from another device.
              </p>
              <button onClick={() => handleImport('merge')} disabled={busy}
                className="w-full text-xs font-600 bg-dark-700 hover:bg-dark-600 disabled:opacity-50 text-white px-3 py-2 rounded-lg transition-colors">
                Select File to Merge
              </button>
            </div>

            <div className="border border-red-500/30 rounded-xl p-4 bg-red-500/5">
              <div className="flex items-center gap-2 mb-1.5 text-red-400">
                <ShieldAlert size={14} />
                <span className="text-xs font-600">Full Restore</span>
              </div>
              <p className="text-dark-400 text-xs mb-3 leading-relaxed">
                Replaces everything currently on this PC with the backup. Use this to restore after reinstalling, or move data to a new PC.
              </p>
              <button onClick={() => handleImport('replace')} disabled={busy}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-600 bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 disabled:opacity-50 text-red-300 px-3 py-2 rounded-lg transition-colors">
                <RotateCcw size={12} /> Select File to Restore
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 text-dark-500 text-xs px-1">
          <Archive size={13} className="mt-0.5 flex-shrink-0" />
          <p>Tip: keep a fresh backup on a USB drive or cloud folder (Google Drive/WhatsApp to yourself) every week — this is the only way to recover data if the PC is lost or reformatted.</p>
        </div>
      </div>
    </div>
  );
}
