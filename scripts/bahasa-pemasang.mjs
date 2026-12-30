// Pemasang bawaan electron-builder belum punya semua kalimat dalam bahasa Indonesia. Kalimatnya ditambahkan ke berkas pesan sebelum merakit.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const N = '${PRODUCT_NAME}';
const ID = {
  chooseInstallationOptions: 'Pilih cara memasang', chooseUninstallationOptions: 'Pilih yang akan dihapus', whichInstallationShouldBeRemoved: 'Pemasangan mana yang akan dihapus?',
  whoShouldThisApplicationBeInstalledFor: 'Aplikasi ini dipasang untuk siapa?', selectUserMode: 'Pilih apakah aplikasi ini untuk kamu saja atau untuk semua pengguna komputer ini',
  whichInstallationRemove: 'Aplikasi ini terpasang untuk semua pengguna dan juga untuk kamu sendiri.\\nMana yang ingin kamu hapus?',
  freshInstallForAll: 'Dipasang untuk semua pengguna. (perlu izin admin)', freshInstallForCurrent: 'Dipasang untuk pengguna ini saja.', onlyForMe: 'Hanya untuk &saya', forAll: 'Siapa pun yang memakai komputer ini (semua &pengguna)',
  loginWithAdminAccount: 'Masuk dulu dengan akun admin untuk melanjutkan.', perUserInstallExists: 'Sudah terpasang untuk pengguna ini.', perUserInstall: 'Terpasang untuk pengguna ini.', perMachineInstallExists: 'Sudah terpasang untuk semua pengguna.', perMachineInstall: 'Terpasang untuk semua pengguna.',
  reinstallUpgrade: 'Akan dipasang ulang atau diperbarui.', uninstall: 'Akan dihapus.',
  win7Required: 'Perlu Windows 10 atau yang lebih baru', x64WinRequired: 'Perlu Windows 64-bit', appRunning: `${N} sedang terbuka.\\nKlik OK untuk menutupnya.\\nKalau tidak tertutup, tutup sendiri aplikasinya.`,
  appCannotBeClosed: `${N} tidak bisa ditutup.\\nTutup sendiri aplikasinya, lalu klik Coba Lagi.`, installing: 'Sedang memasang, tunggu sebentar...', areYouSureToUninstall: `Yakin ingin menghapus ${N}?`,
  decompressionFailed: 'Berkas gagal dibuka. Jalankan lagi pemasangnya.', uninstallFailed: 'Berkas versi lama gagal dihapus. Jalankan lagi pemasangnya.', appClosing: `Menutup ${N}...`,
};
export const bahasaPemasang = () => {
  const d = path.join(path.dirname(createRequire(import.meta.url).resolve('app-builder-lib/package.json')), 'templates/nsis'), sisa = new Set(Object.keys(ID));
  for (const f of ['messages.yml', 'assistedMessages.yml']) {
    const p = path.join(d, f); let k = ''; const o = [];
    for (const l of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
      const a = /^(\w+):/.exec(l); if (a) k = a[1]; if (/^\s+id:/.test(l) && ID[k]) continue; o.push(l);
      if (/^\s+en:/.test(l) && ID[k]) { o.push(`${/^\s+/.exec(l)[0]}id: "${ID[k]}"`); sisa.delete(k); }
    }
    fs.writeFileSync(p, o.join('\n'));
  }
  if (sisa.size) throw new Error('Kalimat pemasang tidak ditemukan: ' + [...sisa].join(', '));
};
