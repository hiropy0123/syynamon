import { create } from "zustand";
import { MMKV } from "react-native-mmkv";

const storage = new MMKV({ id: "syynamon-settings" });

interface SettingsState {
  /** コードタイプフィルター */
  chordFilters: {
    majorMinor: boolean;
    seventh: boolean;
    dimAug: boolean;
    sus: boolean;
  };
  /** 信頼度しきい値 */
  confidenceThreshold: number;
  /** 歌詞文字起こし有効 */
  enableLyrics: boolean;
  /** 歌詞言語 */
  lyricsLanguage: "auto" | "ja" | "en";
  /** ボーカル分離有効 */
  useVocalSeparation: boolean;
  /** LLM 補正有効 */
  enableLlmCorrection: boolean;
  /** ダークモード（null = システム設定に従う） */
  darkMode: boolean | null;

  setChordFilter: (
    key: keyof SettingsState["chordFilters"],
    value: boolean
  ) => void;
  setConfidenceThreshold: (value: number) => void;
  setEnableLyrics: (value: boolean) => void;
  setLyricsLanguage: (value: "auto" | "ja" | "en") => void;
  setUseVocalSeparation: (value: boolean) => void;
  setEnableLlmCorrection: (value: boolean) => void;
  setDarkMode: (value: boolean | null) => void;
}

/** MMKV から値を復元する */
function loadFromStorage<T>(key: string, fallback: T): T {
  const raw = storage.getString(key);
  if (raw === undefined) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** MMKV に保存する */
function saveToStorage(key: string, value: unknown): void {
  storage.set(key, JSON.stringify(value));
}

export const useSettingsStore = create<SettingsState>((set) => ({
  chordFilters: loadFromStorage("chordFilters", {
    majorMinor: true,
    seventh: true,
    dimAug: false,
    sus: false,
  }),
  confidenceThreshold: loadFromStorage("confidenceThreshold", 0.3),
  enableLyrics: loadFromStorage("enableLyrics", true),
  lyricsLanguage: loadFromStorage("lyricsLanguage", "auto"),
  useVocalSeparation: loadFromStorage("useVocalSeparation", true),
  enableLlmCorrection: loadFromStorage("enableLlmCorrection", true),
  darkMode: loadFromStorage("darkMode", null),

  setChordFilter: (key, value) =>
    set((state) => {
      const next = { ...state.chordFilters, [key]: value };
      saveToStorage("chordFilters", next);
      return { chordFilters: next };
    }),
  setConfidenceThreshold: (value) => {
    saveToStorage("confidenceThreshold", value);
    set({ confidenceThreshold: value });
  },
  setEnableLyrics: (value) => {
    saveToStorage("enableLyrics", value);
    set({ enableLyrics: value });
  },
  setLyricsLanguage: (value) => {
    saveToStorage("lyricsLanguage", value);
    set({ lyricsLanguage: value });
  },
  setUseVocalSeparation: (value) => {
    saveToStorage("useVocalSeparation", value);
    set({ useVocalSeparation: value });
  },
  setEnableLlmCorrection: (value) => {
    saveToStorage("enableLlmCorrection", value);
    set({ enableLlmCorrection: value });
  },
  setDarkMode: (value) => {
    saveToStorage("darkMode", value);
    set({ darkMode: value });
  },
}));
