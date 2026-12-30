declare module "*.css"; interface Window { api: { call: (ch: string, ...a: any[]) => Promise<any>; on: (ch: string, f: (...a: any[]) => void) => () => void; pathOf: (f: File) => string } }
