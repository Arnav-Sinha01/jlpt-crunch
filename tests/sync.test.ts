import { describe, expect, it } from 'vitest';
import { fingerprint, localChanges, mergeSettingValue, mergeTables, mergeTombs, SYNC_TABLES, type Row, type Snapshot, type Tables } from '../src/sync/merge';
import { decodeSnapshot, encodeSnapshot } from '../src/sync/gist';

const T = (over: Partial<Record<keyof Tables, Row[]>>): Tables => Object.fromEntries(SYNC_TABLES.map((t) => [t, over[t] ?? []])) as unknown as Tables;
const card = (id: string, mt: number, reps = 1) => ({ id, itemId: id, track: 'vocab', type: 'word', level: 5, due: 0, stability: 1, difficulty: 5, scheduled_days: 1, learning_steps: 0, reps, lapses: 0, state: 2, createdAt: 1, origin: 'learn', mt });

describe('merging two devices', () => {
  it('keeps rows from both sides and the newer version of shared rows', () => {
    const pc = T({ cards: [card('a', 100, 3), card('b', 50)] });
    const phone = T({ cards: [card('a', 200, 4), card('c', 70)] });
    const m = mergeTables(pc, phone, []);
    expect(m.cards.map((c) => c.id).sort()).toEqual(['a', 'b', 'c']);
    expect(m.cards.find((c) => c.id === 'a')!.reps).toBe(4);
  });

  it('matches reviews, notes and mistakes by content, not by local id', () => {
    const pc = T({ reviews: [{ id: 1, cardId: 'x#word', ts: 1000, rating: 3 }], notes: [{ id: 1, text: 'pc note', createdAt: 5, updatedAt: 5 }], mistakes: [{ id: 7, itemId: 'v1', ts: 9, kind: 'review' }] });
    const phone = T({ reviews: [{ id: 1, cardId: 'y#word', ts: 2000, rating: 1 }, { id: 2, cardId: 'x#word', ts: 1000, rating: 3 }], notes: [{ id: 1, text: 'phone note', createdAt: 6, updatedAt: 6 }], mistakes: [{ id: 7, itemId: 'v2', ts: 9, kind: 'review' }] });
    const m = mergeTables(pc, phone, []);
    expect(m.reviews).toHaveLength(2); // the shared review counted once, the other kept
    expect(m.notes.map((n) => n.text).sort()).toEqual(['pc note', 'phone note']);
    expect(m.mistakes).toHaveLength(2);
    expect(m.reviews.every((r) => !('id' in r))).toBe(true);
  });

  it('adds up study time per device instead of overwriting it', () => {
    const pc = T({ daily: [{ day: '2026-11-16', activeSec: 1800, by: { pc: 1800 } }] });
    const phone = T({ daily: [{ day: '2026-11-16', activeSec: 600, by: { ph: 600 } }] });
    const m = mergeTables(pc, phone, []);
    expect(m.daily[0].activeSec).toBe(2400);
    // syncing again with an older copy of one side doesn't lose or double time
    const again = mergeTables(m, T({ daily: [{ day: '2026-11-16', activeSec: 300, by: { ph: 300 } }] }), []);
    expect(again.daily[0].activeSec).toBe(2400);
  });

  it('keeps time logged before sync existed', () => {
    const pc = T({ daily: [{ day: 'd', activeSec: 900 }] });
    const phone = T({ daily: [{ day: 'd', activeSec: 900, by: { _: 900, ph: 100 } }] });
    expect(mergeTables(pc, phone, []).daily[0].activeSec).toBe(1000);
  });

  it('merges stats per entry and unions flag lists', () => {
    expect(mergeSettingValue({ 'yomi:3': [5, 10], 'hyouki:3': [1, 2] }, { 'yomi:3': [6, 12], 'iikae:3': [1, 1] }, false))
      .toEqual({ 'yomi:3': [6, 12], 'hyouki:3': [1, 2], 'iikae:3': [1, 1] });
    expect(mergeSettingValue(['a', 'b'], ['b', 'c'], true)).toEqual(['a', 'b', 'c']);
    expect(mergeSettingValue({ x: { ok: 1, n: 2, ts: 5 } }, { x: { ok: 2, n: 2, ts: 9 } }, false)).toEqual({ x: { ok: 2, n: 2, ts: 9 } });
    expect(mergeSettingValue('smart', 'never', true)).toBe('never');
    expect(mergeSettingValue('smart', 'never', false)).toBe('smart');
  });

  it('never syncs device-only settings', () => {
    const m = mergeTables(T({ settings: [{ key: 'ttsVoice', value: 'pc-voice', mt: 1 }, { key: 'furigana', value: 'smart', mt: 1 }] }), T({}), []);
    expect(m.settings.map((s) => s.key)).toEqual(['furigana']);
  });

  it('applies deletions made after the last change, and lets later edits win', () => {
    const tombs = mergeTombs([{ id: 'notes|n5', t: 'notes', k: 'n5', ts: 100 }], [{ id: 'cards|a', t: 'cards', k: 'a', ts: 150 }]);
    const pc = T({ notes: [{ id: 1, text: 'deleted on phone', createdAt: 5, updatedAt: 5, mt: 50 }], cards: [card('a', 200)] });
    const m = mergeTables(pc, T({}), tombs);
    expect(m.notes).toHaveLength(0);
    expect(m.cards).toHaveLength(1); // re-created after the deletion
  });

  it('tells this device exactly what to write and delete', () => {
    const local = T({ notes: [{ id: 3, text: 'old', createdAt: 5, updatedAt: 5, mt: 5 }, { id: 4, text: 'gone', createdAt: 6, updatedAt: 6, mt: 6 }] });
    const merged = T({ notes: [{ text: 'edited elsewhere', createdAt: 5, updatedAt: 9, mt: 9 }, { text: 'new', createdAt: 8, updatedAt: 8, mt: 8 }] });
    const ch = localChanges(local, merged);
    expect(ch.notes.put).toEqual([{ text: 'edited elsewhere', createdAt: 5, updatedAt: 9, mt: 9, id: 3 }, { text: 'new', createdAt: 8, updatedAt: 8, mt: 8 }]);
    expect(ch.notes.del.map((r) => r.id)).toEqual([4]);
  });

  it('fingerprints ignore order and local ids', () => {
    const a = T({ notes: [{ id: 1, text: 'x', createdAt: 1, mt: 1 }, { id: 2, text: 'y', createdAt: 2, mt: 2 }] });
    const b = T({ notes: [{ text: 'y', createdAt: 2, mt: 2 }, { text: 'x', createdAt: 1, mt: 1 }] });
    expect(fingerprint(a, [])).toBe(fingerprint(b, []));
    expect(fingerprint(a, [])).not.toBe(fingerprint(T({}), []));
  });

  it('is the same whichever device merges first', () => {
    const pc = T({ cards: [card('a', 100), card('b', 300)], daily: [{ day: 'd', activeSec: 5, by: { pc: 5 } }] });
    const ph = T({ cards: [card('a', 200), card('c', 1)], daily: [{ day: 'd', activeSec: 7, by: { ph: 7 } }] });
    expect(fingerprint(mergeTables(pc, ph, []), [])).toBe(fingerprint(mergeTables(ph, pc, []), []));
  });
});

describe('cloud copy encoding', () => {
  it('round-trips through gzip + base64 parts', async () => {
    const snap: Snapshot = { app: 'jlpt-crunch-sync', v: 1, at: 123, by: 'pc', tables: T({ cards: Array.from({ length: 3000 }, (_, i) => card('c' + i, i)), notes: [{ text: '日本語のメモ ✓', createdAt: 1, mt: 1 }] }), tombs: [] };
    const { files, parts } = await encodeSnapshot(snap, { pc: { name: 'PC', at: 123 } });
    expect(parts).toBeGreaterThanOrEqual(1);
    const back = await decodeSnapshot(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, { content: v!.content }])));
    expect(back!.snap.tables.cards).toHaveLength(3000);
    expect(back!.snap.tables.notes[0].text).toBe('日本語のメモ ✓');
    expect(back!.devices.pc.name).toBe('PC');
  });
});
