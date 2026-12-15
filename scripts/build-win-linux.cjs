// Builds the Windows NSIS installer on Linux without Wine (used when GitHub Actions is unavailable).
// - Exe icon + version info are written with resedit (pure JS) instead of rcedit.exe.
// - The NSIS uninstaller is extracted with electron-builder's pure-JS reader instead of running it under Wine.
// Usage: npx vite build && node scripts/build-win-linux.cjs
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));
const cfg = pkg.build;

require('app-builder-lib/out/util/macosVersion').isMacOsCatalina = () => true;
const builder = require('electron-builder');

async function setExeResources(ctx) {
  const ResEdit = await require('resedit/cjs').load();
  const exe = path.join(ctx.appOutDir, `${cfg.productName}.exe`);
  const pe = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(pe);

  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(root, cfg.win.icon)));
  const group = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries)[0];
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, ico.icons.map((i) => i.data));

  const [a, b, c] = pkg.version.split('.').map(Number);
  const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
  vi.setFileVersion(a, b, c, 0, 1033);
  vi.setProductVersion(a, b, c, 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    FileDescription: cfg.productName,
    ProductName: cfg.productName,
    CompanyName: pkg.author.name,
    LegalCopyright: cfg.copyright,
    InternalName: cfg.productName,
    OriginalFilename: '',
  });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(pe);
  fs.writeFileSync(exe, Buffer.from(pe.generate()));
}

builder
  .build({
    projectDir: root,
    win: ['nsis'],
    publish: 'never',
    config: { ...cfg, win: { ...cfg.win, signAndEditExecutable: false }, afterPack: setExeResources },
  })
  .then((files) => console.log(files.join('\n')))
  .catch((e) => { console.error(e); process.exit(1); });
