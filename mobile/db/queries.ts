import type { SQLiteDatabase } from "expo-sqlite";
import type { AnalysisResult, ChordSegment, LyricSegment } from "@/types";

/** ローカル DB 用の解析サマリー行 */
export interface AnalysisSummary {
  id: string;
  file_name: string;
  key: string;
  scale: string;
  bpm: number;
  duration: number;
  is_favorite: boolean;
  created_at: string;
  chord_count: number;
}

/** 解析結果を SQLite に保存する */
export async function saveAnalysis(
  db: SQLiteDatabase,
  result: AnalysisResult
): Promise<void> {
  await db.withTransactionAsync(async () => {
    // メインレコード
    await db.runAsync(
      `INSERT OR REPLACE INTO analyses
        (id, file_name, key, scale, bpm, duration, time_signature, confidence_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      result.id,
      result.metadata.filename,
      result.metadata.key,
      result.metadata.scale,
      result.metadata.bpm,
      result.metadata.duration_seconds,
      result.metadata.time_signature,
      JSON.stringify(result.confidence),
      result.created_at
    );

    // 既存の子データを削除してから挿入
    for (const table of [
      "chord_segments",
      "lyric_segments",
      "beats",
      "structure_segments",
    ]) {
      await db.runAsync(`DELETE FROM ${table} WHERE analysis_id = ?`, result.id);
    }

    // コードセグメント
    for (const chord of result.chords) {
      await db.runAsync(
        `INSERT INTO chord_segments (analysis_id, chord, start_time, end_time, confidence)
         VALUES (?, ?, ?, ?, ?)`,
        result.id,
        chord.chord,
        chord.start_time,
        chord.end_time,
        chord.confidence
      );
    }

    // ビート
    for (const beat of result.beats) {
      await db.runAsync(
        `INSERT INTO beats (analysis_id, time) VALUES (?, ?)`,
        result.id,
        beat
      );
    }

    // 歌詞セグメント
    if (result.lyrics) {
      for (const seg of result.lyrics) {
        await db.runAsync(
          `INSERT INTO lyric_segments (analysis_id, text, start_time, end_time, confidence, language, words_json)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          result.id,
          seg.text,
          seg.start_time,
          seg.end_time,
          seg.confidence,
          seg.language,
          JSON.stringify(seg.words)
        );
      }
    }

    // 楽曲構造
    if (result.structure) {
      for (const seg of result.structure) {
        await db.runAsync(
          `INSERT INTO structure_segments (analysis_id, label, start_time, end_time)
           VALUES (?, ?, ?, ?)`,
          result.id,
          seg.label,
          seg.start_time,
          seg.end_time
        );
      }
    }
  });
}

/** 解析履歴一覧を取得する */
export async function getAnalysisList(
  db: SQLiteDatabase,
  options: { limit?: number; offset?: number; favoritesOnly?: boolean } = {}
): Promise<AnalysisSummary[]> {
  const { limit = 50, offset = 0, favoritesOnly = false } = options;
  const whereClause = favoritesOnly ? "WHERE a.is_favorite = 1" : "";

  const rows = await db.getAllAsync<
    Omit<AnalysisSummary, "is_favorite"> & { is_favorite: number }
  >(
    `SELECT a.id, a.file_name, a.key, a.scale, a.bpm, a.duration,
            a.is_favorite, a.created_at,
            COUNT(c.id) as chord_count
     FROM analyses a
     LEFT JOIN chord_segments c ON c.analysis_id = a.id
     ${whereClause}
     GROUP BY a.id
     ORDER BY a.created_at DESC
     LIMIT ? OFFSET ?`,
    limit,
    offset
  );

  return rows.map((r) => ({
    ...r,
    is_favorite: r.is_favorite === 1,
  }));
}

/** 解析結果をフルで取得する（オフライン用） */
export async function getFullAnalysis(
  db: SQLiteDatabase,
  analysisId: string
): Promise<AnalysisResult | null> {
  const analysis = await db.getFirstAsync<{
    id: string;
    file_name: string;
    key: string;
    scale: string;
    bpm: number;
    duration: number;
    time_signature: string;
    confidence_json: string;
    created_at: string;
  }>(`SELECT * FROM analyses WHERE id = ?`, analysisId);

  if (!analysis) return null;

  const chords = await db.getAllAsync<ChordSegment>(
    `SELECT chord, start_time, end_time, confidence
     FROM chord_segments WHERE analysis_id = ? ORDER BY start_time`,
    analysisId
  );

  const beats = await db.getAllAsync<{ time: number }>(
    `SELECT time FROM beats WHERE analysis_id = ? ORDER BY time`,
    analysisId
  );

  const lyricsRaw = await db.getAllAsync<{
    text: string;
    start_time: number;
    end_time: number;
    confidence: number;
    language: string;
    words_json: string | null;
  }>(
    `SELECT text, start_time, end_time, confidence, language, words_json
     FROM lyric_segments WHERE analysis_id = ? ORDER BY start_time`,
    analysisId
  );

  const structureRaw = await db.getAllAsync<{
    label: string;
    start_time: number;
    end_time: number;
  }>(
    `SELECT label, start_time, end_time
     FROM structure_segments WHERE analysis_id = ? ORDER BY start_time`,
    analysisId
  );

  const lyrics: LyricSegment[] | null =
    lyricsRaw.length > 0
      ? lyricsRaw.map((r) => ({
          ...r,
          words: r.words_json ? JSON.parse(r.words_json) : [],
        }))
      : null;

  return {
    id: analysis.id,
    status: "completed",
    created_at: analysis.created_at,
    metadata: {
      filename: analysis.file_name,
      duration_seconds: analysis.duration,
      sample_rate: 44100,
      key: analysis.key,
      scale: analysis.scale as "major" | "minor",
      bpm: analysis.bpm,
      time_signature: analysis.time_signature,
    },
    chords,
    beats: beats.map((b) => b.time),
    downbeats: [],
    lyrics,
    structure: structureRaw.length > 0 ? structureRaw : null,
    confidence: analysis.confidence_json
      ? JSON.parse(analysis.confidence_json)
      : { overall: 0, chord_accuracy: 0, beat_accuracy: 0, key_confidence: 0 },
  };
}

/** お気に入りトグル */
export async function toggleFavorite(
  db: SQLiteDatabase,
  analysisId: string
): Promise<boolean> {
  const row = await db.getFirstAsync<{ is_favorite: number }>(
    `SELECT is_favorite FROM analyses WHERE id = ?`,
    analysisId
  );
  if (!row) return false;

  const newValue = row.is_favorite === 1 ? 0 : 1;
  await db.runAsync(
    `UPDATE analyses SET is_favorite = ?, updated_at = datetime('now') WHERE id = ?`,
    newValue,
    analysisId
  );
  return newValue === 1;
}

/** 解析結果を削除する */
export async function deleteAnalysis(
  db: SQLiteDatabase,
  analysisId: string
): Promise<void> {
  await db.runAsync(`DELETE FROM analyses WHERE id = ?`, analysisId);
}
