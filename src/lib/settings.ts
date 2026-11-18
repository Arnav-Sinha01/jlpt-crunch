import { create } from 'zustand';
import { db } from '../db/db';

export interface Settings {
  examDate: string; // YYYY-MM-DD
  newCutoff: string; // last day to introduce new items
  dailyMinutes: number; // time budget for feasibility forecast
  typeReadings: boolean; // type the reading on vocab cards
  furigana: 'smart' | 'always' | 'hover' | 'never';
  jpFont: 'sans' | 'serif' | 'hand';
  theme: 'system' | 'dark' | 'light';
  ttsVoice: string; // voiceURI
  ttsRate: number;
  autoplayAudio: boolean;
  gateNewBehindReviews: boolean;
  batchSize: number; // new items per lesson batch
  levelFocus: 'foundation-first' | 'interleave';
  llmEndpoint: string;
  llmModel: string;
  focus: string[]; // areas the user wants first on Today (kana, vocab, kanji, grammar, reading, listening); empty = recommended order
  startHidden: boolean; // the "Start here" setup card on Today was dismissed
  game: boolean; // XP, levels, quests, trophies, combos
  gameSound: boolean; // per device
  gameVibrate: boolean; // per device
  gameFx: boolean; // confetti and animations, per device
}

export const DEFAULT_SETTINGS: Settings = {
  examDate: '2026-12-06',
  newCutoff: '2026-12-03',
  dailyMinutes: 360,
  typeReadings: true,
  furigana: 'smart',
  jpFont: 'sans',
  theme: 'system',
  ttsVoice: '',
  ttsRate: 1,
  autoplayAudio: true,
  gateNewBehindReviews: true,
  batchSize: 5,
  levelFocus: 'foundation-first',
  llmEndpoint: 'http://localhost:11434/v1',
  llmModel: '',
  focus: [],
  startHidden: false,
  game: true,
  gameSound: true,
  gameVibrate: true,
  gameFx: true,
};

interface SettingsState {
  s: Settings;
  loaded: boolean;
  load: () => Promise<void>;
  set: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
}

export const useSettings = create<SettingsState>((set, get) => ({
  s: DEFAULT_SETTINGS,
  loaded: false,
  async load() {
    const rows = await db.settings.toArray();
    const s = { ...DEFAULT_SETTINGS };
    for (const r of rows) if (r.key in s) (s as Record<string, unknown>)[r.key] = r.value;
    set({ s, loaded: true });
  },
  set(k, v) {
    set({ s: { ...get().s, [k]: v } });
    void db.settings.put({ key: k, value: v });
  },
}));

export const getSettings = () => useSettings.getState().s;
