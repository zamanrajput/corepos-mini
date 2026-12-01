# Core POS Mini

A free, offline point-of-sale app for Windows — built for small cafes, play areas, food stalls and retail shops. No internet needed, no technical knowledge to run it.

By [CoreLogic Solutions](https://www.corelogicsolutions.pk) · Free Edition · v2.0.0

## Features

- Fast POS screen with categories, search and live cart
- Stock management and inventory with low-stock alerts
- Sales history with itemised invoices
- Customer ledger (khata / credit) and balance tracking
- 80 mm thermal receipt printing through the Windows print queue — no drivers or native modules
- Backup and restore of the whole database and settings
- Local SQLite database (sql.js) — your data stays on your PC

## Download

Get the latest Windows installer from the [Releases](../../releases) page.

## Build from source

Requires Node.js **v20 LTS** (v22+ is not compatible with Electron 30) on Windows 10/11 x64.

```powershell
npm install
npm run electron:dev      # run in development
npm run electron:build    # build the NSIS installer into release/
```

See [BUILD.md](BUILD.md) for details. Pushing to `main` also builds the installer on GitHub Actions and publishes it to Releases.

## First run, login and password reset

On first launch the app asks for your business name, phone, address, currency and a username and password. If you skip the login fields it offers the default `admin` / `1234`, which you can change in **Settings → Login Credentials**.
If the password is forgotten, close the app, delete `%APPDATA%\Cafe POS\config.json` and start it again. Settings return to defaults (`admin` / `1234`); your sales, stock and customers are kept.

## License and branding

Core POS Mini is open source under the [Common Public Attribution License 1.0](LICENSE) (CPAL-1.0).

CPAL requires that the attribution in `LICENSE` (Exhibit B) — **"Powered by CoreLogic Solutions"**, the copyright notice and the URL https://www.corelogicsolutions.pk — keeps being displayed in the app's user interface when you distribute or run a modified version, and that the license notice stays in every source file. Do not remove the branding from the login screen, About page, title bar, sidebar, receipts or installer. See [NOTICE](NOTICE).

## Support

- Website: https://www.corelogicsolutions.pk
- Email: contact@corelogicsolutions.pk
- WhatsApp: 03077045417 (Mon–Sat, 10 AM – 8 PM PKT)
