# Build guide (Windows)

## 1. Node.js v20 LTS

Must be v20 — v22+ is not compatible with Electron 30. Install from https://nodejs.org (v20.x), then check `node -v`.

If PowerShell blocks scripts, run once:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

## 2. Install and run

```powershell
npm install
npm run electron:dev
```

Log in with `admin` / `1234`.

## 3. Build the installer

```powershell
npm run electron:build
```

Output: `release\Core POS Mini Setup <version>.exe` (per-user NSIS installer, no admin needed).
GitHub Actions does the same on every push to `main` and attaches the installer to the release `v<version>`.

## Printer setup

The app prints through the Windows print queue — no drivers, Zadig or native modules.
Add the thermal printer in Windows (Settings → Printers & scanners), then in the app: Settings → Thermal Printer Setup → Scan Printers → select → Test Print.

## Common errors

| Problem | Fix |
|---|---|
| `Cannot find module 'debug'` on install | Wrong Node version — install Node v20, delete `node_modules`, run `npm cache clean --force`, `npm install` |
| `EBUSY: resource busy or locked` | Delete `node_modules` and run `npm install` again |
| Blank white screen | `npm run build`, then `npm run electron:build` |
| NSIS / icon not found | Make sure `public/icon.ico` exists |

## Data locations (after install)

| File | Location |
|---|---|
| Settings and login | `%APPDATA%\Cafe POS\config.json` |
| Database | `%APPDATA%\Cafe POS\cafe_pos.db` |
| Error log | `%APPDATA%\Cafe POS\logs\error.log` |

Use the in-app Backup page to export a backup regularly.

---

Core POS Mini is licensed under CPAL-1.0 — keep the "Powered by CoreLogic Solutions" attribution (see `NOTICE`).
