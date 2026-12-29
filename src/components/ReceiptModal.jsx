/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { Printer, X } from 'lucide-react';
import { api } from '../lib/api';
import { buildReceiptHTML } from '../lib/receipt';
import { BRAND } from '../lib/branding';

export default function ReceiptModal({ invoiceNo, items, subtotal, tax, total, config, onClose, customerName, customerPhone, dueAmount, cashReceived, changeDue, at, reprint, prevBalance }) {
  const html = buildReceiptHTML({ invoiceNo, items, subtotal, tax, total, config, customerName, customerPhone, dueAmount, cashReceived, changeDue, at, reprint, prevBalance });
  const cur  = config.currency;
  const now  = new Date().toLocaleString('en-PK', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const handlePrint = async () => {
    if (config.printer?.enabled && config.printer?.name) {
      await api.printReceipt({ html, printerName: config.printer.name });
    } else {
      const win = window.open('', '_blank', 'width=340,height=620');
      win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8">
        <style>
          * { margin:0; padding:0; box-sizing:border-box; }
          body { font-family:'Courier New',monospace; font-size:11px; width:72mm; padding:4mm 3mm 4mm 6mm; color:#000; }
          .center { text-align:center; } .right { text-align:right; }
          .bold { font-weight:bold; } .big { font-size:14px; } .sm { font-size:9px; color:#333; }
          .line { border-top:1px dashed #000; margin:4px 0; }
          .row  { display:flex; justify-content:space-between; margin:2px 0; }
          .brand { font-size:9px; color:#555; text-align:center; margin-top:2px; }
          @page { margin:0; size:80mm auto; }
        </style>
      </head><body onload="window.print();window.close();">${html}</body></html>`);
      win.document.close();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center">
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-80 animate-in flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-dark-600 flex-shrink-0">
          <h3 className="font-display font-700">Receipt</h3>
          <button onClick={onClose} className="text-dark-400 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Receipt preview */}
        <div className="px-5 py-4 overflow-y-auto">
          <div className="bg-white rounded-xl p-4 font-mono text-xs text-black shadow-inner">
            <div className="text-center font-bold text-sm">{config.shop.name}</div>
            {config.shop.tagline && <div className="text-center text-xs text-gray-500">{config.shop.tagline}</div>}
            <div className="text-center text-xs text-gray-500">{config.shop.address}</div>
            <div className="text-center text-xs text-gray-500">{config.shop.phone}</div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="flex justify-between"><span>Invoice:</span><span className="font-bold">{invoiceNo}</span></div>
            <div className="flex justify-between text-xs text-gray-500"><span>Date:</span><span>{now}</span></div>
            {customerName && <div className="flex justify-between text-xs"><span>Customer:</span><span className="font-bold">{customerName}{customerPhone ? ` (${customerPhone})` : ''}</span></div>}

            <div className="border-t border-dashed border-gray-400 my-2" />

            {items.map((item, i) => (
              <div key={i} className="mb-1">
                <div className="font-bold">{item.name}</div>
                <div className="flex justify-between text-xs">
                  <span>{item.qty} x {cur}{item.price.toLocaleString()}</span>
                  <span className="font-bold">{cur}{(item.price * item.qty).toLocaleString()}</span>
                </div>
              </div>
            ))}

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="flex justify-between text-xs"><span>Subtotal</span><span>{cur}{subtotal.toLocaleString()}</span></div>
            {tax > 0 && <div className="flex justify-between text-xs"><span>Tax ({config.tax?.rate}%)</span><span>{cur}{tax.toLocaleString()}</span></div>}

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="flex justify-between font-bold text-sm">
              <span>TOTAL</span>
              <span>{cur}{total.toLocaleString()}</span>
            </div>

            {dueAmount > 0 && (
              <>
                <div className="border-t border-dashed border-gray-400 my-2" />
                <div className="flex justify-between font-bold text-sm text-red-600">
                  <span>UDHAAR / BALANCE DUE</span>
                  <span>{cur}{dueAmount.toLocaleString()}</span>
                </div>
              </>
            )}

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="text-center text-xs text-gray-500">{config.shop.footer}</div>

            <div className="border-t border-dashed border-gray-400 mt-3 mb-1" />
            <div className="text-center text-gray-400" style={{fontSize:'9px'}}>{BRAND.powered}</div>
            <div className="text-center text-gray-400" style={{fontSize:'9px'}}>{BRAND.website}</div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-5 pb-5 flex gap-3 flex-shrink-0">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-dark-500 text-dark-300 hover:text-white text-sm transition-colors">
            Close
          </button>
          <button onClick={handlePrint}
            className="flex-1 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-600 flex items-center justify-center gap-2 transition-colors">
            <Printer size={14} /> Print
          </button>
        </div>
      </div>
    </div>
  );
}
