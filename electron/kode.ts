import crypto from 'node:crypto';
// Kode pendek diubah menjadi pasangan kunci lewat scrypt. Aplikasi hanya menyimpan garam dan kunci publiknya, jadi kodenya sendiri tidak tertulis di mana pun.
const N = 2 ** 17, AWAL = Buffer.from('302e020100300506032b657004220420', 'hex');
export const rapi = (t: string) => t.normalize('NFKC').trim().toUpperCase();
export function turunkan(teks: string, garam: string): Promise<{ kunci: crypto.KeyObject; publik: string }> {
  return new Promise((ok, no) => crypto.scrypt(rapi(teks), Buffer.from(garam, 'base64'), 32, { N, r: 8, p: 2, maxmem: 300 * 2 ** 20 }, (e, b) => {
    if (e) { no(e); return; } const kunci = crypto.createPrivateKey({ key: Buffer.concat([AWAL, b]), format: 'der', type: 'pkcs8' });
    ok({ kunci, publik: crypto.createPublicKey(kunci).export({ format: 'der', type: 'spki' }).subarray(12).toString('base64') });
  }));
}
