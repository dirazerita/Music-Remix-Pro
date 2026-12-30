import type { Tpl } from '../kit'; import { POP } from './pop'; import { ROCK } from './rock'; import { RNB } from './rnb';
export const ALL = [...POP, ...ROCK, ...RNB]; export const TPL: Record<string, Tpl> = Object.fromEntries(ALL.map((t) => [t.id, t])); export const BY = { pop: POP, rock: ROCK, rnb: RNB };
