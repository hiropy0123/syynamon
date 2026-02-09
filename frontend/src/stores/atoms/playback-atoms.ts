/** 再生状態の Jotai アトム */

import { atom } from "jotai";
import { chordsAtom, lyricsAtom } from "./analysis-atoms";

/** 現在の再生位置（秒） */
export const playbackTimeAtom = atom(0);

/** 再生中かどうか */
export const isPlayingAtom = atom(false);

/** 現在再生位置のコード（派生アトム） */
export const currentChordAtom = atom((get) => {
  const time = get(playbackTimeAtom);
  const chords = get(chordsAtom);
  return (
    chords.find((c) => c.start_time <= time && time < c.end_time) ?? null
  );
});

/** 現在再生位置の歌詞セグメント（派生アトム） */
export const currentLyricAtom = atom((get) => {
  const time = get(playbackTimeAtom);
  const lyrics = get(lyricsAtom);
  return (
    lyrics.find((l) => l.start_time <= time && time < l.end_time) ?? null
  );
});
