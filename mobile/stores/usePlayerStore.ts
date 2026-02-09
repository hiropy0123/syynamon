import { create } from "zustand";
import type { AudioFile } from "@/types";

interface PlayerState {
  /** 現在のオーディオファイル */
  currentFile: AudioFile | null;
  /** 再生中か */
  isPlaying: boolean;
  /** 現在位置（秒） */
  position: number;
  /** 総尺（秒） */
  duration: number;

  setCurrentFile: (file: AudioFile | null) => void;
  setIsPlaying: (playing: boolean) => void;
  setPosition: (position: number) => void;
  setDuration: (duration: number) => void;
  reset: () => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  currentFile: null,
  isPlaying: false,
  position: 0,
  duration: 0,

  setCurrentFile: (file) => set({ currentFile: file }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPosition: (position) => set({ position }),
  setDuration: (duration) => set({ duration }),
  reset: () =>
    set({ currentFile: null, isPlaying: false, position: 0, duration: 0 }),
}));
