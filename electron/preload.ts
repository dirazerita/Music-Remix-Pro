import { contextBridge, ipcRenderer, webUtils } from 'electron';
const call = async (ch: string, ...a: unknown[]) => { const r = await ipcRenderer.invoke(ch, ...a); if (r.err !== undefined) throw new Error(r.err); return r.ok; };
const IZIN = new Set(['app:tutup', 'app:buka', 'proxy:p', 'ws:p', 'ws:jp', 'eks:p', 'lis:ubah']);
contextBridge.exposeInMainWorld('api', { call, on: (ch: string, f: (...a: any[]) => void) => { if (!IZIN.has(ch)) return () => {}; const g = (_e: unknown, ...a: any[]) => f(...a); ipcRenderer.on(ch, g); return () => ipcRenderer.removeListener(ch, g); }, pathOf: (f: File) => webUtils.getPathForFile(f) });
