/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getConfig:     ()      => ipcRenderer.invoke('get-config'),
  saveConfig:    (cfg)   => ipcRenderer.invoke('save-config', cfg),
  getItems:      ()      => ipcRenderer.invoke('get-items'),
  getAllItems:    ()      => ipcRenderer.invoke('get-all-items'),
  addItem:       (item)  => ipcRenderer.invoke('add-item', item),
  updateItem:    (item)  => ipcRenderer.invoke('update-item', item),
  updateStock:   (data)  => ipcRenderer.invoke('update-stock', data),
  deleteItem:    (id)    => ipcRenderer.invoke('delete-item', id),
  purgeItem:     (id)    => ipcRenderer.invoke('purge-item', id),
  createSale:    (sale)  => ipcRenderer.invoke('create-sale', sale),
  getSales:      (limit) => ipcRenderer.invoke('get-sales', limit),
  getStockLog:   ()      => ipcRenderer.invoke('get-stock-log'),
  getStats:      ()      => ipcRenderer.invoke('get-stats'),
  getCustomers:      ()          => ipcRenderer.invoke('get-customers'),
  searchCustomers:   (q)         => ipcRenderer.invoke('search-customers', q),
  addCustomer:       (c)         => ipcRenderer.invoke('add-customer', c),
  updateCustomer:    (c)         => ipcRenderer.invoke('update-customer', c),
  getCustomerLedger: (id)        => ipcRenderer.invoke('get-customer-ledger', id),
  recordPayment:     (data)      => ipcRenderer.invoke('record-payment', data),
  getCreditReport:   ()          => ipcRenderer.invoke('get-credit-report'),
  exportBackup:      ()          => ipcRenderer.invoke('export-backup'),
  importBackup:      (mode)      => ipcRenderer.invoke('import-backup', { mode }),
  getPrinters:   ()      => ipcRenderer.invoke('get-printers'),
  printReceipt:  (data)  => ipcRenderer.invoke('print-receipt', data),
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close:    () => ipcRenderer.send('window-close'),
});
