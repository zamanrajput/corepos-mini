/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs   = require('fs');

// ── Crash-safe startup: log + show a dialog instead of silently dying ──
// This must be set up BEFORE anything else runs, so we catch errors that
// happen during config load, DB init, or window creation too.
// Keep data in the original "Cafe POS" folder so existing installs keep their
// settings and database after the product rename.
app.setPath('userData', path.join(app.getPath('appData'), 'Cafe POS'));

const LOG_DIR  = path.join(app.getPath('userData'), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'error.log');
// Marker file written on every launch, deleted once the window actually
// shows. If it's still present on the NEXT launch, the previous run
// crashed before painting a window — so we auto-retry that run with
// hardware acceleration disabled (fixes the #1 cause of "installs but
// no window ever appears" on Windows: bad GPU driver / render process
// crashing before first paint).
const SAFE_MODE_FLAG = path.join(app.getPath('userData'), '.last-launch-incomplete');

function logError(context, err) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const line = `[${new Date().toISOString()}] ${context}: ${err && err.stack ? err.stack : err}\n`;
    fs.appendFileSync(LOG_FILE, line);
  } catch {
    // Last resort — if we can't even write the log, there's nothing more we can do.
  }
}

function showCrashDialog(context, err) {
  logError(context, err);
  const message = err && err.message ? err.message : String(err);
  try {
    dialog.showErrorBox(
      'Core POS Mini — Failed to start',
      `${context}\n\n${message}\n\nA detailed log has been saved at:\n${LOG_FILE}\n\nPlease share this file with CoreLogic Solutions support (WhatsApp: 03077045417) so we can fix it.`
    );
  } catch {
    // If even the dialog fails, we still have the log file on disk.
  }
}

process.on('uncaughtException', (err) => {
  showCrashDialog('Unexpected error', err);
  app.exit(1);
});
process.on('unhandledRejection', (reason) => {
  showCrashDialog('Unexpected error (async)', reason instanceof Error ? reason : new Error(String(reason)));
});

// If the previous launch never got as far as showing a window, retry
// this launch in "safe mode" (no GPU acceleration). Covers the common
// Windows 11 fresh-install case where certain Intel/AMD driver stacks
// crash Electron's GPU process before the first paint, with no visible
// error and no crash dump.
let safeMode = false;
try {
  if (fs.existsSync(SAFE_MODE_FLAG)) {
    safeMode = true;
    app.disableHardwareAcceleration();
  }
  fs.mkdirSync(path.dirname(SAFE_MODE_FLAG), { recursive: true });
  fs.writeFileSync(SAFE_MODE_FLAG, new Date().toISOString());
} catch (e) {
  logError('Safe-mode flag setup', e);
}

const BRAND = require('./branding');

let win;
let db;
let SQL;

const CONFIG_PATH = path.join(app.getPath('userData'), 'config.json');
const DB_PATH     = path.join(app.getPath('userData'), 'cafe_pos.db');

// ── Config ────────────────────────────────────────────────────
function initConfig() {
  // In packaged builds, config.json is delivered via "extraResources" to
  // resources/config.json — it is NOT inside app.asar (electron-builder
  // drops it from the asar because it's also listed in "files", to avoid
  // packaging the same file twice). Looking for it inside asar (the old
  // path) silently threw ENOENT on any machine with no pre-existing
  // %APPDATA% config — i.e. every genuinely fresh install/PC.
  const def = app.isPackaged
    ? path.join(process.resourcesPath, 'config.json')
    : path.join(__dirname, '..', 'config.json');

  if (!fs.existsSync(CONFIG_PATH)) {
    if (!fs.existsSync(def)) {
      throw new Error(`Default config.json not found at:\n${def}\n\nThe installed app is missing files (reinstall may be needed).`);
    }
    fs.copyFileSync(def, CONFIG_PATH);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
}

// ── DB (sql.js — zero native deps) ───────────────────────────
async function initDB() {
  const initSqlJs = require('sql.js');

  // In packaged builds the .wasm is extracted outside app.asar via asarUnpack.
  // We must point locateFile to that path — asar cannot serve binary files.
  const wasmPath = app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
    : path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');

  if (app.isPackaged && !fs.existsSync(wasmPath)) {
    throw new Error(`sql.js WASM file not found at expected path:\n${wasmPath}\n\nThe installed app is missing files (antivirus may have removed one, or the install was incomplete).`);
  }

  SQL = await initSqlJs({ locateFile: () => wasmPath });

  if (fs.existsSync(DB_PATH)) {
    db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS items (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      category   TEXT    DEFAULT 'General',
      price      REAL    NOT NULL,
      stock      INTEGER DEFAULT 0,
      unit       TEXT    DEFAULT 'pcs',
      active     INTEGER DEFAULT 1,
      created_at TEXT    DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sales (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no TEXT    UNIQUE,
      items_json TEXT    NOT NULL,
      subtotal   REAL    NOT NULL,
      tax        REAL    DEFAULT 0,
      total      REAL    NOT NULL,
      created_at TEXT    DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS stock_log (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id    INTEGER,
      change     INTEGER NOT NULL,
      reason     TEXT,
      created_at TEXT    DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS customers (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      name           TEXT    NOT NULL,
      contact_person TEXT    DEFAULT '',
      phone          TEXT    DEFAULT '',
      address        TEXT    DEFAULT '',
      credit_limit   REAL    DEFAULT 0,
      active         INTEGER DEFAULT 1,
      created_at     TEXT    DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS ledger_entries (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      type        TEXT    NOT NULL,
      ref_sale_id INTEGER,
      debit       REAL    DEFAULT 0,
      credit      REAL    DEFAULT 0,
      note        TEXT,
      created_at  TEXT    DEFAULT (datetime('now'))
    );
  `);

  // Upgrade path for existing installs — sales table predates the ledger
  // feature, so these columns may not exist yet. ALTER TABLE ADD COLUMN
  // has no "IF NOT EXISTS" in SQLite, so guard each with try/catch.
  const salesUpgrades = [
    `ALTER TABLE sales ADD COLUMN customer_id INTEGER`,
    `ALTER TABLE sales ADD COLUMN payment_status TEXT DEFAULT 'paid'`,
    `ALTER TABLE sales ADD COLUMN paid_amount REAL DEFAULT 0`,
  ];
  salesUpgrades.forEach(sql => { try { db.run(sql); } catch { /* column already exists */ } });

  const [{ values }] = db.exec('SELECT COUNT(*) FROM items');
  if (values[0][0] === 0) {
    const rows = [
      ['Espresso','Drinks',250,100,'cup'],
      ['Cappuccino','Drinks',350,100,'cup'],
      ['Cold Coffee','Drinks',400,100,'cup'],
      ['Green Tea','Drinks',200,50,'cup'],
      ['Mineral Water','Drinks',80,200,'bottle'],
      ['Cheese Burger','Food',550,30,'pcs'],
      ['Club Sandwich','Food',450,30,'pcs'],
      ['French Fries','Food',300,50,'plate'],
      ['Chicken Nuggets','Food',500,40,'plate'],
      ['Chocolate Cake','Dessert',350,20,'slice'],
      ['Play Token','Play',100,500,'token'],
      ['Kids Play Pass','Play',300,200,'pass'],
    ];
    rows.forEach(r => db.run(
      'INSERT INTO items (name,category,price,stock,unit) VALUES (?,?,?,?,?)', r
    ));
  }
  saveDB();
}

function saveDB() {
  fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
}

function query(sql, params = []) {
  const res = db.exec(sql, params);
  if (!res.length) return [];
  const { columns, values } = res[0];
  return values.map(row => Object.fromEntries(columns.map((c, i) => [c, row[i]])));
}

function run(sql, params = []) {
  db.run(sql, params);
  saveDB();
}

function queryOn(database, sql, params = []) {
  const res = database.exec(sql, params);
  if (!res.length) return [];
  const { columns, values } = res[0];
  return values.map(row => Object.fromEntries(columns.map((c, i) => [c, row[i]])));
}

// Merges an imported backup DB into the live DB, remapping IDs so foreign
// keys (item_id, customer_id, ref_sale_id) stay correct. Customers are
// deduped by name+phone, items by name — everything else (sales, stock log,
// ledger entries) is always inserted as new rows since they're history.
// Uses db.run() directly (not the run() wrapper) to avoid a disk save on
// every single row; caller does one saveDB() after this returns.
function mergeDatabase(importedDb) {
  const itemIdMap = {};
  const customerIdMap = {};
  const saleIdMap = {};

  const importedCustomers = queryOn(importedDb, 'SELECT * FROM customers');
  importedCustomers.forEach(c => {
    const existing = query(
      'SELECT id FROM customers WHERE LOWER(name)=LOWER(?) AND IFNULL(phone,"")=IFNULL(?,"")',
      [c.name, c.phone || '']
    )[0];
    if (existing) {
      customerIdMap[c.id] = existing.id;
    } else {
      db.run('INSERT INTO customers (name,contact_person,phone,address,credit_limit,active) VALUES (?,?,?,?,?,?)',
        [c.name, c.contact_person || '', c.phone || '', c.address || '', c.credit_limit || 0, c.active ?? 1]);
      customerIdMap[c.id] = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
    }
  });

  const importedItems = queryOn(importedDb, 'SELECT * FROM items');
  importedItems.forEach(it => {
    const existing = query('SELECT id FROM items WHERE LOWER(name)=LOWER(?)', [it.name])[0];
    if (existing) {
      itemIdMap[it.id] = existing.id;
    } else {
      db.run('INSERT INTO items (name,category,price,stock,unit,active) VALUES (?,?,?,?,?,?)',
        [it.name, it.category, it.price, it.stock, it.unit, it.active ?? 1]);
      itemIdMap[it.id] = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
    }
  });

  const importedSales = queryOn(importedDb, 'SELECT * FROM sales ORDER BY id ASC');
  importedSales.forEach(s => {
    let items;
    try { items = JSON.parse(s.items_json); } catch { items = []; }
    const remappedItems = items.map(i => ({ ...i, id: itemIdMap[i.id] ?? i.id }));
    const newCustomerId = s.customer_id ? (customerIdMap[s.customer_id] ?? null) : null;

    let invoiceNo = s.invoice_no;
    if (query('SELECT id FROM sales WHERE invoice_no=?', [invoiceNo])[0]) {
      invoiceNo = `${invoiceNo}-IMP${Date.now() % 100000}`;
    }

    db.run(
      `INSERT INTO sales (invoice_no,items_json,subtotal,tax,total,customer_id,payment_status,paid_amount,created_at)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [invoiceNo, JSON.stringify(remappedItems), s.subtotal, s.tax || 0, s.total, newCustomerId, s.payment_status || 'paid', s.paid_amount || 0, s.created_at]
    );
    saleIdMap[s.id] = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
  });

  const importedStockLog = queryOn(importedDb, 'SELECT * FROM stock_log');
  importedStockLog.forEach(sl => {
    const newItemId = itemIdMap[sl.item_id] ?? sl.item_id;
    db.run('INSERT INTO stock_log (item_id,change,reason,created_at) VALUES (?,?,?,?)',
      [newItemId, sl.change, sl.reason, sl.created_at]);
  });

  const importedLedger = queryOn(importedDb, 'SELECT * FROM ledger_entries');
  importedLedger.forEach(le => {
    const newCustomerId = customerIdMap[le.customer_id] ?? le.customer_id;
    const newRefSaleId = le.ref_sale_id ? (saleIdMap[le.ref_sale_id] ?? null) : null;
    db.run('INSERT INTO ledger_entries (customer_id,type,ref_sale_id,debit,credit,note,created_at) VALUES (?,?,?,?,?,?,?)',
      [newCustomerId, le.type, newRefSaleId, le.debit || 0, le.credit || 0, le.note, le.created_at]);
  });
}

// ── Window ────────────────────────────────────────────────────
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800,
    minWidth: 1100, minHeight: 700,
    frame: false,
    title: `${BRAND.product} — ${BRAND.powered}`,
    show: false,
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Window only becomes visible once it has actually painted a frame.
  win.once('ready-to-show', () => {
    win.show();
    // Launch made it to a visible window — clear the crash-loop marker.
    try { fs.unlinkSync(SAFE_MODE_FLAG); } catch {}
  });

  // Safety net: on some GPU/driver combos 'ready-to-show' never fires.
  // Force the window visible after a few seconds rather than leaving
  // the user staring at nothing forever.
  setTimeout(() => {
    if (win && !win.isDestroyed() && !win.isVisible()) {
      win.show();
      try { fs.unlinkSync(SAFE_MODE_FLAG); } catch {}
    }
  }, 6000);

  win.webContents.on('render-process-gone', (_event, details) => {
    showCrashDialog('Display process crashed', new Error(`reason: ${details.reason}, exitCode: ${details.exitCode}`));
  });
  // Open external https links (e.g. WhatsApp reminders) in the default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) require('electron').shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('unresponsive', () => {
    logError('Window unresponsive', new Error('Renderer became unresponsive'));
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(async () => {
  // v2.0.0-free: licensing removed — drop any leftover license file from older installs.
  try { fs.unlinkSync(path.join(app.getPath('userData'), 'license.dat')); } catch {}

  try {
    if (safeMode) logError('Startup', new Error('Previous launch did not complete — starting in safe mode (hardware acceleration disabled).'));
    initConfig();
  } catch (e) {
    showCrashDialog('Failed to load configuration', e);
    app.exit(1);
    return;
  }

  try {
    await initDB();
  } catch (e) {
    showCrashDialog('Failed to start local database', e);
    app.exit(1);
    return;
  }

  try {
    createWindow();
  } catch (e) {
    showCrashDialog('Failed to open application window', e);
    app.exit(1);
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── IPC: Config ───────────────────────────────────────────────
ipcMain.handle('get-config', () =>
  JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'))
);
ipcMain.handle('save-config', (_, cfg) => {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2));
  return true;
});

// ── IPC: Items ────────────────────────────────────────────────
ipcMain.handle('get-items', () =>
  query('SELECT * FROM items WHERE active=1 ORDER BY category, name')
);
ipcMain.handle('get-all-items', () =>
  query('SELECT * FROM items ORDER BY category, name')
);
ipcMain.handle('add-item', (_, item) => {
  run('INSERT INTO items (name,category,price,stock,unit) VALUES (?,?,?,?,?)',
    [item.name, item.category, item.price, item.stock, item.unit]);
  const [{ values }] = db.exec('SELECT last_insert_rowid()');
  return values[0][0];
});
ipcMain.handle('update-item', (_, item) => {
  run('UPDATE items SET name=?,category=?,price=?,unit=?,active=? WHERE id=?',
    [item.name, item.category, item.price, item.unit, item.active, item.id]);
  return true;
});
ipcMain.handle('update-stock', (_, { id, change, reason }) => {
  run('UPDATE items SET stock = MAX(0, stock + ?) WHERE id=?', [change, id]);
  run('INSERT INTO stock_log (item_id,change,reason) VALUES (?,?,?)', [id, change, reason]);
  const rows = query('SELECT stock FROM items WHERE id=?', [id]);
  return rows[0]?.stock ?? 0;
});
ipcMain.handle('delete-item', (_, id) => {
  run('UPDATE items SET active=0 WHERE id=?', [id]);
  return true;
});
ipcMain.handle('purge-item', (_, id) => {
  // Hard delete — only ever called on an already-inactive item from the UI.
  // Does not touch stock_log or sales history rows referencing this item_id;
  // those keep the historical record even after the item itself is gone.
  run('DELETE FROM items WHERE id=?', [id]);
  return true;
});

// ── IPC: Sales ────────────────────────────────────────────────
function getCustomerBalance(customerId) {
  const row = query(
    'SELECT COALESCE(SUM(debit),0)-COALESCE(SUM(credit),0) as balance FROM ledger_entries WHERE customer_id=?',
    [customerId]
  )[0];
  return row ? row.balance : 0;
}

ipcMain.handle('create-sale', (_, sale) => {
  const last = query('SELECT invoice_no FROM sales ORDER BY id DESC LIMIT 1');
  let num = 1;
  if (last.length) {
    const parts = last[0].invoice_no.split('-');
    num = parseInt(parts[parts.length - 1]) + 1;
  }
  const invoiceNo = `INV-${new Date().getFullYear()}-${String(num).padStart(4,'0')}`;

  const customerId     = sale.customerId || null;
  const paymentStatus  = customerId ? (sale.paymentStatus || 'paid') : 'paid';
  const paidAmount     = paymentStatus === 'paid' ? sale.total : Math.max(0, Math.min(sale.paidAmount || 0, sale.total));
  const dueAmount      = Math.round((sale.total - paidAmount) * 100) / 100;

  // Server-side credit limit check — never trust the UI check alone.
  if (customerId && dueAmount > 0) {
    const cust = query('SELECT credit_limit FROM customers WHERE id=?', [customerId])[0];
    const creditLimit = cust ? cust.credit_limit : 0;
    const currentBalance = getCustomerBalance(customerId);
    if (creditLimit > 0 && (currentBalance + dueAmount) > creditLimit) {
      throw new Error('Credit limit reached, please adjust');
    }
  }

  sale.items.forEach(i => {
    run('UPDATE items SET stock = MAX(0, stock - ?) WHERE id=?', [i.qty, i.id]);
    run('INSERT INTO stock_log (item_id,change,reason) VALUES (?,?,?)', [i.id, -i.qty, `Sale ${invoiceNo}`]);
  });
  run('INSERT INTO sales (invoice_no,items_json,subtotal,tax,total,customer_id,payment_status,paid_amount) VALUES (?,?,?,?,?,?,?,?)',
    [invoiceNo, JSON.stringify(sale.items), sale.subtotal, sale.tax || 0, sale.total, customerId, paymentStatus, paidAmount]);

  if (customerId) {
    const [{ values }] = db.exec('SELECT last_insert_rowid()');
    const saleId = values[0][0];
    run('INSERT INTO ledger_entries (customer_id,type,ref_sale_id,debit,credit,note) VALUES (?,?,?,?,?,?)',
      [customerId, 'sale', saleId, sale.total, 0, `Sale ${invoiceNo}`]);
    if (paidAmount > 0) {
      run('INSERT INTO ledger_entries (customer_id,type,ref_sale_id,debit,credit,note) VALUES (?,?,?,?,?,?)',
        [customerId, 'payment', saleId, 0, paidAmount, `Payment at sale ${invoiceNo}`]);
    }
  }

  return { invoiceNo, dueAmount, paymentStatus };
});
ipcMain.handle('get-sales', (_, limit = 100) =>
  query(`SELECT s.*, c.name as customer_name FROM sales s
         LEFT JOIN customers c ON s.customer_id = c.id
         ORDER BY s.id DESC LIMIT ?`, [limit])
);

// ── IPC: Customers & Ledger ────────────────────────────────────
ipcMain.handle('get-customers', () => {
  const customers = query('SELECT * FROM customers WHERE active=1 ORDER BY name');
  return customers.map(c => ({ ...c, balance: getCustomerBalance(c.id) }));
});
ipcMain.handle('search-customers', (_, q) => {
  const like = `%${q || ''}%`;
  const customers = query(
    'SELECT * FROM customers WHERE active=1 AND (name LIKE ? OR phone LIKE ?) ORDER BY name LIMIT 20',
    [like, like]
  );
  return customers.map(c => ({ ...c, balance: getCustomerBalance(c.id) }));
});
ipcMain.handle('add-customer', (_, c) => {
  run('INSERT INTO customers (name,contact_person,phone,address,credit_limit) VALUES (?,?,?,?,?)',
    [c.name, c.contact_person || '', c.phone || '', c.address || '', c.credit_limit || 0]);
  const [{ values }] = db.exec('SELECT last_insert_rowid()');
  return values[0][0];
});
ipcMain.handle('update-customer', (_, c) => {
  run('UPDATE customers SET name=?,contact_person=?,phone=?,address=?,credit_limit=? WHERE id=?',
    [c.name, c.contact_person || '', c.phone || '', c.address || '', c.credit_limit || 0, c.id]);
  return true;
});
ipcMain.handle('get-customer-ledger', (_, customerId) => {
  const customer = query('SELECT * FROM customers WHERE id=?', [customerId])[0];
  if (!customer) return null;
  const entries = query(
    `SELECT le.*, s.invoice_no FROM ledger_entries le
     LEFT JOIN sales s ON le.ref_sale_id = s.id
     WHERE le.customer_id=? ORDER BY le.id ASC`, [customerId]
  );
  let running = 0;
  const withRunning = entries.map(e => {
    running += (e.debit - e.credit);
    return { ...e, running_balance: running };
  });
  return { customer, entries: withRunning.slice().reverse(), balance: running };
});
ipcMain.handle('record-payment', (_, { customerId, amount, note }) => {
  if (!customerId || !amount || amount <= 0) throw new Error('Invalid payment amount');
  run('INSERT INTO ledger_entries (customer_id,type,debit,credit,note) VALUES (?,?,?,?,?)',
    [customerId, 'payment', 0, amount, note || 'Payment received']);
  return true;
});
ipcMain.handle('get-credit-report', () => {
  const customers = query('SELECT * FROM customers WHERE active=1 ORDER BY name');
  const withBalance = customers.map(c => ({ ...c, balance: getCustomerBalance(c.id) }));
  const rows = withBalance.filter(c => c.balance > 0).map(c => ({
    ...c,
    // Read-only lookup for "last paid N days ago" on the credit tab (no schema change).
    last_payment_at: (query('SELECT MAX(created_at) as t FROM ledger_entries WHERE customer_id=? AND credit>0', [c.id])[0] || {}).t || null,
  }));
  const totalOutstanding = rows.reduce((a, c) => a + c.balance, 0);
  return { customers: rows, totalOutstanding };
});
ipcMain.handle('get-stock-log', () =>
  query(`SELECT sl.*, i.name as item_name FROM stock_log sl
         LEFT JOIN items i ON sl.item_id=i.id ORDER BY sl.id DESC LIMIT 100`)
);

// ── IPC: Stats ────────────────────────────────────────────────
ipcMain.handle('get-stats', () => {
  const today = new Date().toISOString().split('T')[0];
  return {
    todaySales: query('SELECT COALESCE(SUM(total),0) as total, COUNT(*) as count FROM sales WHERE date(created_at)=?', [today])[0],
    totalSales: query('SELECT COALESCE(SUM(total),0) as total FROM sales')[0],
    lowStock:   query('SELECT COUNT(*) as count FROM items WHERE stock<=5 AND active=1')[0],
    itemsCount: query('SELECT COUNT(*) as count FROM items WHERE active=1')[0],
  };
});

// ── IPC: Printers ─────────────────────────────────────────────
ipcMain.handle('get-printers', async () => {
  try {
    const printers = await win.webContents.getPrintersAsync();
    return printers.map(p => ({
      name: p.name,
      isDefault: p.isDefault,
      status: p.status,
    }));
  } catch (e) {
    return [];
  }
});

// ── IPC: Print receipt ────────────────────────────────────────
ipcMain.handle('print-receipt', async (_, { html, printerName }) => {
  return new Promise((resolve) => {
    const printWin = new BrowserWindow({
      show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true },
    });

    const receiptHTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: 'Courier New', monospace; font-size: 11px; width: 72mm; padding: 4mm 3mm 4mm 6mm; color: #000; }
  .center { text-align:center; }
  .right  { text-align:right; }
  .bold   { font-weight:bold; }
  .big    { font-size:14px; }
  .sm     { font-size:9px; color:#333; }
  .line   { border-top:1px dashed #000; margin:4px 0; }
  .row    { display:flex; justify-content:space-between; margin:2px 0; }
  .brand  { font-size:9px; color:#555; text-align:center; margin-top:3px; }
  @page   { margin:0; size:80mm auto; }
</style>
</head>
<body>${html}${html.includes(BRAND.powered) ? '' : `<div class="line"></div><div class="brand">${BRAND.powered}</div><div class="brand">${BRAND.website}</div>`}</body>
</html>`;

    printWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(receiptHTML));

    printWin.webContents.once('did-finish-load', () => {
      const options = {
        silent: true,
        printBackground: false,
        margins: { marginType: 'none' },
        pageSize: { width: 80000, height: 297000 },
      };
      if (printerName) options.deviceName = printerName;

      printWin.webContents.print(options, (success, reason) => {
        printWin.close();
        if (success) resolve({ success: true });
        else resolve({ success: false, error: reason });
      });
    });
  });
});

// ── IPC: Window controls ──────────────────────────────────────
ipcMain.on('window-minimize', () => win.minimize());
ipcMain.on('window-maximize', () => win.isMaximized() ? win.unmaximize() : win.maximize());
ipcMain.on('window-close',    () => win.close());

// ── IPC: Backup / Restore ───────────────────────────────────────
// A backup file is the entire sql.js DB (base64) + config.json bundled into
// one JSON file — guarantees every table (items, sales, customers, ledger,
// stock log) is included with zero risk of forgetting one as the schema grows.
ipcMain.handle('export-backup', async () => {
  try {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Save Backup',
      defaultPath: `CafePOS-Backup-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'Core POS Mini Backup', extensions: ['json'] }],
    });
    if (canceled || !filePath) return { success: false, canceled: true };

    const dbBase64 = Buffer.from(db.export()).toString('base64');
    const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));

    const backup = {
      app: BRAND.product,
      poweredBy: `${BRAND.powered} · ${BRAND.website}`,
      edition: BRAND.edition,
      version: app.getVersion(),
      exportedAt: new Date().toISOString(),
      config,
      dbBase64,
    };

    fs.writeFileSync(filePath, JSON.stringify(backup));
    return { success: true, path: filePath };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('import-backup', async (_, { mode }) => {
  try {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Select Backup File',
      filters: [{ name: 'Core POS Mini Backup', extensions: ['json'] }],
      properties: ['openFile'],
    });
    if (canceled || !filePaths.length) return { success: false, canceled: true };

    const raw = fs.readFileSync(filePaths[0], 'utf-8');
    const backup = JSON.parse(raw);
    if (!backup.dbBase64) throw new Error('Invalid backup file — missing database');

    const importedBytes = Buffer.from(backup.dbBase64, 'base64');

    if (mode === 'replace') {
      // Full restore — replace DB + config on disk, then relaunch so every
      // in-memory reference (db, config) is reloaded cleanly from scratch.
      fs.writeFileSync(DB_PATH, importedBytes);
      if (backup.config) fs.writeFileSync(CONFIG_PATH, JSON.stringify(backup.config, null, 2));
      app.relaunch();
      app.exit(0);
      return { success: true, restarting: true };
    }

    if (mode === 'merge') {
      const importedDb = new SQL.Database(importedBytes);
      try {
        mergeDatabase(importedDb);
      } finally {
        importedDb.close();
      }
      saveDB();
      return { success: true };
    }

    return { success: false, error: 'Unknown import mode' };
  } catch (e) {
    return { success: false, error: e.message };
  }
});
