// Membuat installer Windows: Setup (NSIS) dan Portable.
import fs from 'node:fs'; import path from 'node:path'; import { build, Platform, Arch } from 'electron-builder'; import { UUID } from 'builder-util-runtime'; import { bahasaPemasang } from './bahasa-pemasang.mjs';
const akar = path.resolve(import.meta.dirname, '..'); const c = JSON.parse(fs.readFileSync(path.join(akar, 'app.config.json'), 'utf8')), pk = JSON.parse(fs.readFileSync(path.join(akar, 'package.json'), 'utf8'));
if (!c.vibetool.produk) console.warn('PERINGATAN: vibetool.produk di app.config.json masih kosong, jadi kunci produk VibeTool lain ikut diterima.'); for (const f of ['ffmpeg.exe', 'ffprobe.exe', 'whisper-cli.exe']) if (!fs.existsSync(path.join(akar, 'resources/bin/win', f))) throw new Error(f + ' belum ada. Jalankan: npm run biner:win');
for (const d of fs.readdirSync(akar)) if (/^kunci-|RAHASIA/i.test(d)) throw new Error('Ada berkas kunci rahasia di folder proyek: ' + d + '. Pindahkan dulu ke luar.');
bahasaPemasang(); const dir = process.argv.includes('--folder'); const nama = c.namaBerkas.replace(/\s+/g, '-');
await build({ targets: dir ? Platform.WINDOWS.createTarget('dir', Arch.x64) : Platform.WINDOWS.createTarget(['nsis', 'portable'], Arch.x64), publish: 'never', config: {
  appId: c.appId, productName: c.nama, copyright: c.brand, directories: { output: 'rilis', buildResources: 'build' }, asar: true, compression: 'normal', npmRebuild: false,
  files: ['dist/**/*', 'dist-electron/**/*', 'app.config.json', 'package.json', 'build/icon.png', '!**/*.map', '!**/node_modules/**'], extraResources: [{ from: 'resources/bin/win', to: 'bin' }], extraFiles: [{ from: 'public/LISENSI-PIHAK-KETIGA.txt', to: 'LISENSI-PIHAK-KETIGA.txt' }],
  electronLanguages: ['id', 'en-US'], electronFuses: { runAsNode: false, enableNodeOptionsEnvironmentVariable: false, enableNodeCliInspectArguments: false, onlyLoadAppFromAsar: true, enableEmbeddedAsarIntegrityValidation: true, grantFileProtocolExtraPrivileges: false },
  fileAssociations: [{ ext: [c.ekstensiProyek, ...c.lama.ekstensi], name: 'Proyek ' + c.nama, description: 'Proyek ' + c.nama, role: 'Editor' }],
  win: { icon: 'build/icon.ico', executableName: c.namaBerkas, legalTrademarks: c.brand },
  // guid tetap memakai id pertama supaya Setup baru menggantikan versi bernama lama, bukan terpasang berdampingan.
  nsis: { guid: UUID.v5(c.idLisensi, UUID.parse('50e065bc-3134-11e6-9bab-38c9862bdaf3')), oneClick: false, perMachine: false, allowElevation: true, allowToChangeInstallationDirectory: true, createDesktopShortcut: true, shortcutName: c.nama, installerLanguages: ['id_ID'], language: '1057', multiLanguageInstaller: true, license: 'build/syarat.txt', artifactName: `${nama}-Setup-${pk.version}.\${ext}`, deleteAppDataOnUninstall: false },
  // unpackDirName: true memberi folder sendiri untuk tiap salinan. Dengan folder bersama, membuka Portable dua kali menghapus berkas salinan yang sedang berjalan.
  portable: { unpackDirName: true, splashImage: 'build/portable.bmp', artifactName: `${nama}-Portable-${pk.version}.\${ext}` },
} });
