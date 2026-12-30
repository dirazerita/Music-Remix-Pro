import { build } from 'esbuild';
const o = { bundle: true, platform: 'node', target: 'node22', format: 'cjs', minify: true, external: ['electron'], logLevel: 'info', loader: { '.json': 'json' } };
await build({ ...o, entryPoints: ['electron/main.ts'], outfile: 'dist-electron/main.cjs' });
await build({ ...o, entryPoints: ['electron/preload.ts'], outfile: 'dist-electron/preload.cjs' });
await build({ ...o, entryPoints: ['electron/analysis-worker.ts'], outfile: 'dist-electron/analysis-worker.cjs' });
