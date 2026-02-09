/** 歌詞関連の型定義 */

/** 単語セグメント */
export interface WordSegment {
  word: string;
  start_time: number;
  end_time: number;
  confidence: number;
}

/** 歌詞セグメント */
export interface LyricSegment {
  text: string;
  start_time: number;
  end_time: number;
  confidence: number;
  language: string;
  words: WordSegment[];
}

/** 文字起こし結果 */
export interface TranscriptionResult {
  segments: LyricSegment[];
  language: string;
  language_probability: number;
  duration: number;
  text: string;
}
