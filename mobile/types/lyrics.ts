/** 単語レベルのタイムスタンプ */
export interface WordSegment {
  word: string;
  start_time: number;
  end_time: number;
  confidence: number;
}

/** 歌詞セグメント（バックエンド LyricSegmentSchema と一致） */
export interface LyricSegment {
  text: string;
  start_time: number;
  end_time: number;
  confidence: number;
  language: string;
  words: WordSegment[];
}

/** 歌詞レスポンス（GET /api/lyrics/{job_id}） */
export interface LyricsResponse {
  job_id: string;
  segments: LyricSegment[];
  language: string;
  text: string;
}
