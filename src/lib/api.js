/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

const isElectron = typeof window !== 'undefined' && !!window.api;

let mockItems = [
  { id: 1, name: 'Espresso',       category: 'Drinks',  price: 250, stock: 100, unit: 'cup',    active: 1 },
  { id: 2, name: 'Cappuccino',     category: 'Drinks',  price: 350, stock: 80,  unit: 'cup',    active: 1 },
  { id: 3, name: 'Cold Coffee',    category: 'Drinks',  price: 400, stock: 60,  unit: 'cup',    active: 1 },
  { id: 4, name: 'Mineral Water',  category: 'Drinks',  price: 80,  stock: 200, unit: 'bottle', active: 1 },
  { id: 5, name: 'Cheese Burger',  category: 'Food',    price: 550, stock: 30,  unit: 'pcs',    active: 1 },
  { id: 6, name: 'Club Sandwich',  category: 'Food',    price: 450, stock: 25,  unit: 'pcs',    active: 1 },
  { id: 7, name: 'French Fries',   category: 'Food',    price: 300, stock: 50,  unit: 'plate',  active: 1 },
  { id: 8, name: 'Chocolate Cake', category: 'Dessert', price: 350, stock: 20,  unit: 'slice',  active: 1 },
  { id: 9, name: 'Play Token',     category: 'Play',    price: 100, stock: 500, unit: 'token',  active: 1 },
  { id:10, name: 'Kids Play Pass', category: 'Play',    price: 300, stock: 200, unit: 'pass',   active: 1 },
];
let mockSales = [], mockStockLog = [];
let mockCustomers = [];
let mockLedger = []; // { id, customer_id, type, ref_sale_id, debit, credit, note, created_at, invoice_no }
let mockCustomerId = 1, mockLedgerId = 1;

function mockBalance(customerId) {
  return mockLedger
    .filter(e => e.customer_id === customerId)
    .reduce((a, e) => a + e.debit - e.credit, 0);
}
let mockConfig = {
  shop: { name: 'Cafe & Play Area', tagline: 'Good Food. Good Times.', address: '123 Main St, Lahore', phone: '0300-0000000', footer: 'Thank you! Come again :)' },
  auth: { username: 'admin', password: '1234' },
  printer: { enabled: false, name: '' },
  currency: 'Rs.',
  tax: { enabled: false, rate: 0 },
};
let mockIdCounter = 11, mockSaleCounter = 1;

const mock = {
  getConfig:    async () => ({ ...mockConfig }),
  saveConfig:   async (cfg) => { mockConfig = cfg; return true; },
  getItems:     async () => mockItems.filter(i => i.active),
  getAllItems:   async () => [...mockItems],
  addItem:      async (item) => { const id = mockIdCounter++; mockItems.push({ ...item, id, active: 1 }); return id; },
  updateItem:   async (item) => { const idx = mockItems.findIndex(i => i.id === item.id); if (idx > -1) mockItems[idx] = { ...mockItems[idx], ...item }; return true; },
  updateStock:  async ({ id, change, reason }) => {
    const idx = mockItems.findIndex(i => i.id === id);
    if (idx > -1) { mockItems[idx].stock = Math.max(0, mockItems[idx].stock + change); mockStockLog.unshift({ id: Date.now(), item_id: id, change, reason, item_name: mockItems[idx].name, created_at: new Date().toISOString() }); return mockItems[idx].stock; }
  },
  deleteItem:   async (id) => { const idx = mockItems.findIndex(i => i.id === id); if (idx > -1) mockItems[idx].active = 0; return true; },
  purgeItem:    async (id) => { mockItems = mockItems.filter(i => i.id !== id); return true; },
  createSale:   async (sale) => {
    const invoiceNo = `INV-2026-${String(mockSaleCounter++).padStart(4,'0')}`;
    sale.items.forEach(i => { const idx = mockItems.findIndex(m => m.id === i.id); if (idx > -1) mockItems[idx].stock = Math.max(0, mockItems[idx].stock - i.qty); });

    const customerId    = sale.customerId || null;
    const paymentStatus = customerId ? (sale.paymentStatus || 'paid') : 'paid';
    const paidAmount    = paymentStatus === 'paid' ? sale.total : Math.max(0, Math.min(sale.paidAmount || 0, sale.total));
    const dueAmount     = Math.round((sale.total - paidAmount) * 100) / 100;

    if (customerId && dueAmount > 0) {
      const cust = mockCustomers.find(c => c.id === customerId);
      const creditLimit = cust ? cust.credit_limit : 0;
      const currentBalance = mockBalance(customerId);
      if (creditLimit > 0 && (currentBalance + dueAmount) > creditLimit) {
        throw new Error('Credit limit reached, please adjust');
      }
    }

    const saleId = Date.now();
    const customerName = customerId ? (mockCustomers.find(c => c.id === customerId)?.name) : null;
    mockSales.unshift({ id: saleId, invoice_no: invoiceNo, items_json: JSON.stringify(sale.items), subtotal: sale.subtotal, tax: sale.tax||0, total: sale.total, customer_id: customerId, customer_name: customerName, payment_status: paymentStatus, paid_amount: paidAmount, created_at: new Date().toISOString() });

    if (customerId) {
      mockLedger.push({ id: mockLedgerId++, customer_id: customerId, type: 'sale', ref_sale_id: saleId, invoice_no: invoiceNo, debit: sale.total, credit: 0, note: `Sale ${invoiceNo}`, created_at: new Date().toISOString() });
      if (paidAmount > 0) {
        mockLedger.push({ id: mockLedgerId++, customer_id: customerId, type: 'payment', ref_sale_id: saleId, invoice_no: invoiceNo, debit: 0, credit: paidAmount, note: `Payment at sale ${invoiceNo}`, created_at: new Date().toISOString() });
      }
    }

    return { invoiceNo, dueAmount, paymentStatus };
  },
  getSales:     async (limit = 50) => mockSales.slice(0, limit),
  getCustomers:      async () => mockCustomers.filter(c => c.active).map(c => ({ ...c, balance: mockBalance(c.id) })),
  searchCustomers:   async (q) => mockCustomers.filter(c => c.active && (c.name.toLowerCase().includes((q||'').toLowerCase()) || (c.phone||'').includes(q||''))).slice(0,20).map(c => ({ ...c, balance: mockBalance(c.id) })),
  addCustomer:       async (c) => { const id = mockCustomerId++; mockCustomers.push({ id, name: c.name, contact_person: c.contact_person||'', phone: c.phone||'', address: c.address||'', credit_limit: c.credit_limit||0, active: 1, created_at: new Date().toISOString() }); return id; },
  updateCustomer:    async (c) => { const idx = mockCustomers.findIndex(x => x.id === c.id); if (idx > -1) mockCustomers[idx] = { ...mockCustomers[idx], ...c }; return true; },
  getCustomerLedger: async (id) => {
    const customer = mockCustomers.find(c => c.id === id);
    if (!customer) return null;
    const entries = mockLedger.filter(e => e.customer_id === id).sort((a,b) => a.id - b.id);
    let running = 0;
    const withRunning = entries.map(e => { running += (e.debit - e.credit); return { ...e, running_balance: running }; });
    return { customer, entries: withRunning.slice().reverse(), balance: running };
  },
  recordPayment:     async ({ customerId, amount, note }) => {
    if (!customerId || !amount || amount <= 0) throw new Error('Invalid payment amount');
    mockLedger.push({ id: mockLedgerId++, customer_id: customerId, type: 'payment', ref_sale_id: null, debit: 0, credit: amount, note: note || 'Payment received', created_at: new Date().toISOString() });
    return true;
  },
  getCreditReport:   async () => {
    const rows = mockCustomers.filter(c => c.active).map(c => ({ ...c, balance: mockBalance(c.id) })).filter(c => c.balance > 0)
      .map(c => ({ ...c, last_payment_at: mockLedger.filter(e => e.customer_id === c.id && e.credit > 0).map(e => e.created_at).sort().pop() || null }));
    return { customers: rows, totalOutstanding: rows.reduce((a,c) => a+c.balance, 0) };
  },
  exportBackup: async () => {
    const backup = {
      app: 'Core POS Mini', poweredBy: 'Powered by CoreLogic Solutions · www.corelogicsolutions.pk', version: 'dev', exportedAt: new Date().toISOString(),
      config: mockConfig,
      mockData: { mockItems, mockSales, mockCustomers, mockLedger, mockStockLog },
    };
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `CafePOS-Backup-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    return { success: true, path: a.download };
  },
  importBackup: async (mode) => {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = 'application/json';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return resolve({ success: false, canceled: true });
        try {
          const text = await file.text();
          const backup = JSON.parse(text);
          const d = backup.mockData;
          if (!d) throw new Error('Invalid backup file');
          if (mode === 'replace') {
            mockItems = d.mockItems || []; mockSales = d.mockSales || [];
            mockCustomers = d.mockCustomers || []; mockLedger = d.mockLedger || [];
            mockStockLog = d.mockStockLog || [];
            if (backup.config) mockConfig = backup.config;
          } else {
            // simplified dev-mode merge: dedupe items/customers by name, append rest
            (d.mockCustomers || []).forEach(c => {
              if (!mockCustomers.find(x => x.name.toLowerCase() === c.name.toLowerCase())) {
                mockCustomers.push({ ...c, id: mockCustomerId++ });
              }
            });
            (d.mockItems || []).forEach(it => {
              if (!mockItems.find(x => x.name.toLowerCase() === it.name.toLowerCase())) {
                mockItems.push({ ...it, id: mockIdCounter++ });
              }
            });
            mockSales = [...(d.mockSales || []), ...mockSales];
          }
          resolve({ success: true });
        } catch (e) {
          resolve({ success: false, error: e.message });
        }
      };
      input.click();
    });
  },
  getStockLog:  async () => mockStockLog.slice(0, 100),
  getStats:     async () => ({
    todaySales: { total: mockSales.reduce((a,s) => a+s.total,0), count: mockSales.length },
    totalSales: { total: mockSales.reduce((a,s) => a+s.total,0) },
    lowStock:   { count: mockItems.filter(i => i.active && i.stock<=5).length },
    itemsCount: { count: mockItems.filter(i => i.active).length },
  }),
  getPrinters:         async () => [],
  printReceipt:        async () => ({ success: true }),
  minimize: () => {}, maximize: () => {}, close: () => {},
};

export const api = isElectron ? window.api : mock;
