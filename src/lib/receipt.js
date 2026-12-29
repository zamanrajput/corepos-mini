/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { BRAND } from './branding';

export function buildReceiptHTML({ invoiceNo, items, subtotal, tax, total, config, customerName, customerPhone, dueAmount, cashReceived, changeDue, at, reprint, prevBalance }) {
  const cur = config.currency;
  const now = (at ? new Date(at) : new Date()).toLocaleString('en-PK', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

  const customerRow = customerName ? `
    <div class="row sm"><span>Customer:</span><span class="bold">${customerName}${customerPhone ? ` (${customerPhone})` : ''}</span></div>
  ` : '';

  const balanceDueRow = dueAmount > 0 ? `
    <div class="line"></div>
    <div class="row bold"><span>UDHAAR / BALANCE DUE</span><span>${cur}${dueAmount.toLocaleString()}</span></div>
  ` : '';

  const cashRows = cashReceived > 0 ? `
    <div class="row sm"><span>Cash received</span><span>${cur}${cashReceived.toLocaleString()}</span></div>
    <div class="row sm"><span>Change</span><span class="bold">${cur}${(changeDue || 0).toLocaleString()}</span></div>
  ` : '';

  const itemRows = items.map(item => `
    <div class="bold">${item.name}</div>
    <div class="row sm">
      <span>${item.qty} x ${cur}${item.price.toLocaleString()}</span>
      <span class="bold">${cur}${(item.price * item.qty).toLocaleString()}</span>
    </div>
  `).join('');

  // Khata customers: show old balance and the running total after this bill.
  const prev = Number(prevBalance) || 0;
  const khataRows = customerName && prevBalance != null && (prev !== 0 || dueAmount > 0) ? `
    <div class="row sm"><span>Previous balance</span><span>${cur}${prev.toLocaleString()}</span></div>
    <div class="row bold"><span>TOTAL KHATA BALANCE</span><span>${cur}${(Math.round((prev + (dueAmount || 0)) * 100) / 100).toLocaleString()}</span></div>
  ` : '';

  const qtyCount = items.reduce((a, i) => a + (Number(i.qty) || 0), 0);
  const countRow = items.length ? `<div class="row sm"><span>Items: ${items.length}</span><span>Qty: ${qtyCount.toLocaleString()}</span></div>` : '';

  const taxRow = tax > 0 ? `
    <div class="row"><span>Tax (${config.tax?.rate}%)</span><span>${cur}${tax.toLocaleString()}</span></div>
  ` : '';

  return `
    <div class="center bold big">${config.shop.name}</div>
    ${config.shop.tagline ? `<div class="center sm">${config.shop.tagline}</div>` : ''}
    <div class="center sm">${config.shop.address}</div>
    <div class="center sm">${config.shop.phone}</div>
    <div class="line"></div>
    ${reprint ? '<div class="center bold">** DUPLICATE COPY **</div>' : ''}
    <div class="row"><span>Invoice:</span><span class="bold">${invoiceNo}</span></div>
    <div class="row sm"><span>Date:</span><span>${now}</span></div>
    ${customerRow}
    <div class="line"></div>
    ${itemRows}
    <div class="line"></div>
    ${countRow}
    <div class="row"><span>Subtotal</span><span>${cur}${subtotal.toLocaleString()}</span></div>
    ${taxRow}
    <div class="line"></div>
    <div class="row bold big"><span>TOTAL</span><span>${cur}${total.toLocaleString()}</span></div>
    ${cashRows}
    ${balanceDueRow}
    ${khataRows}
    <div class="line"></div>
    <div class="center sm" style="margin-top:4px">${config.shop.footer}</div>
    <div class="line" style="margin-top:6px"></div>
    <div class="brand">${BRAND.powered}</div>
    <div class="brand">${BRAND.website}</div>
    <br/><br/>
  `;
}
