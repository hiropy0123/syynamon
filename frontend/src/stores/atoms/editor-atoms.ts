/** 編集状態の Jotai アトム */

import { atom } from "jotai";
import { chordsAtom, editHistoryAtom } from "./analysis-atoms";

/** 現在選択中のコードセグメントのインデックス */
export const selectedChordIndexAtom = atom<number | null>(null);

/** コード編集モードが有効か */
export const isEditModeAtom = atom(false);

/** コード編集の書き込みアトム */
export const updateChordAtom = atom(
  null,
  (get, set, update: { index: number; newChord: string }) => {
    const chords = [...get(chordsAtom)];
    const oldChord = chords[update.index];

    // 編集履歴に記録
    const history = get(editHistoryAtom);
    set(editHistoryAtom, [
      ...history,
      {
        type: "chord_edit" as const,
        index: update.index,
        before: oldChord.chord,
        after: update.newChord,
      },
    ]);

    // コード更新
    chords[update.index] = { ...oldChord, chord: update.newChord };
    set(chordsAtom, chords);
  }
);
