/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LISTENING_TOTAL, PASSAGE_GRAMMAR_TOTAL, READING_TOTAL } from './practiceCounts';

const load = (f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/data', f), 'utf8')) as { l: number }[];
const byLevel = (rows: { l: number }[]) => ({ 5: rows.filter((r) => r.l === 5).length, 4: rows.filter((r) => r.l === 4).length, 3: rows.filter((r) => r.l === 3).length });

describe('practice totals match the built data', () => {
  it('reading', () => expect(byLevel(load('reading.json'))).toEqual(READING_TOTAL));
  it('listening', () => expect(byLevel(load('listening.json'))).toEqual(LISTENING_TOTAL));
  it('passage grammar', () => expect(byLevel(load('bunsho.json'))).toEqual(PASSAGE_GRAMMAR_TOTAL));
});
