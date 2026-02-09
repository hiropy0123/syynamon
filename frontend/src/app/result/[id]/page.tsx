"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { useSetAtom, useAtomValue } from "jotai";
import {
  chordsAtom,
  lyricsAtom,
  structureAtom,
  metadataAtom,
  beatsAtom,
  audioUrlAtom,
  llmCorrectionsAtom,
} from "@/stores/atoms/analysis-atoms";
import { playbackTimeAtom } from "@/stores/atoms/playback-atoms";
import {
  selectedChordIndexAtom,
  updateChordAtom,
} from "@/stores/atoms/editor-atoms";
import { fetchResults, requestLLMCorrection, requestStructureDetection } from "@/lib/api-client";
import { AnalysisMetrics } from "@/components/analysis/AnalysisMetrics";
import WaveformViewer from "@/components/audio/WaveformViewer";
import ChordTimeline from "@/components/chord/ChordTimeline";
import ChordEditor from "@/components/chord/ChordEditor";
import ChordSuggestions from "@/components/chord/ChordSuggestions";
import { LyricsSync } from "@/components/lyrics/LyricsSync";
import { LyricsChordOverlay } from "@/components/lyrics/LyricsChordOverlay";
import { StructureMap } from "@/components/analysis/StructureMap";
import { ExportDialog } from "@/components/export/ExportDialog";
import { getDiatonicChords } from "@/lib/music-theory";
import type { AnalysisResult } from "@/types/analysis";
import type { ChordSegment } from "@/types/chord";
import { Download, Sparkles, Loader2 } from "lucide-react";

/** 解析結果ページ */
export default function ResultPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;

  // Jotai atoms
  const setChords = useSetAtom(chordsAtom);
  const setLyrics = useSetAtom(lyricsAtom);
  const setStructure = useSetAtom(structureAtom);
  const setMetadata = useSetAtom(metadataAtom);
  const setBeats = useSetAtom(beatsAtom);
  const setAudioUrl = useSetAtom(audioUrlAtom);
  const setLLMCorrections = useSetAtom(llmCorrectionsAtom);

  const chords = useAtomValue(chordsAtom);
  const lyrics = useAtomValue(lyricsAtom);
  const structure = useAtomValue(structureAtom);
  const metadata = useAtomValue(metadataAtom);
  const beats = useAtomValue(beatsAtom);
  const audioUrl = useAtomValue(audioUrlAtom);
  const llmCorrections = useAtomValue(llmCorrectionsAtom);
  const currentTime = useAtomValue(playbackTimeAtom);
  const selectedChordIndex = useAtomValue(selectedChordIndexAtom);

  const setSelectedChordIndex = useSetAtom(selectedChordIndexAtom);
  const updateChord = useSetAtom(updateChordAtom);

  // Local state
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"chords" | "lyrics" | "sync" | "structure">("chords");
  const [showExport, setShowExport] = useState(false);
  const [llmLoading, setLLMLoading] = useState(false);

  // 解析結果の取得
  useEffect(() => {
    if (!jobId) return;

    async function load() {
      try {
        const data = await fetchResults(jobId);
        setResult(data);
        setChords(data.chords);
        setBeats(data.beats);
        setMetadata(data.metadata);
        if (data.lyrics) setLyrics(data.lyrics);
        if (data.structure) setStructure(data.structure);
        // TODO: 実際の音声 URL をバックエンドから取得
        setAudioUrl(`/api/audio/${jobId}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "結果の読み込みに失敗しました");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [jobId, setChords, setBeats, setMetadata, setLyrics, setStructure, setAudioUrl]);

  // LLM 補正
  const handleLLMCorrection = useCallback(async () => {
    if (!metadata || chords.length === 0) return;
    setLLMLoading(true);
    try {
      const correctionResult = await requestLLMCorrection(chords, metadata);
      if (correctionResult.correction?.corrections) {
        setLLMCorrections(
          correctionResult.correction.corrections.map((c) => ({
            ...c,
            applied: false,
          }))
        );
      }

      // 楽曲構造推定も実行
      const structureResult = await requestStructureDetection(
        chords,
        metadata,
        metadata.duration_seconds
      );
      if (structureResult.segments) {
        setStructure(structureResult.segments);
      }
    } catch (err) {
      console.error("LLM 補正エラー:", err);
    } finally {
      setLLMLoading(false);
    }
  }, [chords, metadata, setLLMCorrections, setStructure]);

  // コード修正適用
  const handleApplyCorrection = useCallback(
    (index: number, newChord: string) => {
      updateChord({ index, newChord });
      setLLMCorrections((prev) =>
        prev.map((c) =>
          c.position === index ? { ...c, applied: true } : c
        )
      );
    },
    [updateChord, setLLMCorrections]
  );

  const handleDismissCorrection = useCallback(
    (index: number) => {
      setLLMCorrections((prev) => prev.filter((c) => c.position !== index));
    },
    [setLLMCorrections]
  );

  // 再生位置変更
  const handleTimeUpdate = useCallback(() => {
    // WaveformViewer 内で Jotai atom を直接更新
  }, []);

  // コードクリック
  const handleChordClick = useCallback(
    (index: number) => {
      setSelectedChordIndex(index);
    },
    [setSelectedChordIndex]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !result || !metadata) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="p-6 bg-destructive/10 text-destructive rounded-xl">
          {error || "結果が見つかりません"}
        </div>
      </div>
    );
  }

  const diatonic = getDiatonicChords(metadata.key, metadata.scale);
  const selectedChord = selectedChordIndex !== null ? chords[selectedChordIndex] : null;
  const hasLyrics = lyrics.length > 0;

  const tabs = [
    { id: "chords" as const, label: "コード進行" },
    ...(hasLyrics ? [{ id: "lyrics" as const, label: "歌詞" }] : []),
    ...(hasLyrics ? [{ id: "sync" as const, label: "コード + 歌詞" }] : []),
    { id: "structure" as const, label: "楽曲構造" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* ヘッダー: ファイル名 + アクション */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{metadata.filename}</h1>
          <p className="text-sm text-muted-foreground">
            解析完了
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleLLMCorrection}
            disabled={llmLoading}
            className="flex items-center gap-2 px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
          >
            {llmLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            LLM 補正
          </button>
          <button
            onClick={() => setShowExport(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
          >
            <Download className="w-4 h-4" />
            エクスポート
          </button>
        </div>
      </div>

      {/* メトリクス */}
      <AnalysisMetrics
        metadata={metadata}
        chordCount={chords.length}
        beatCount={beats.length}
      />

      {/* ダイアトニックコード */}
      <div className="mt-4 p-3 bg-muted rounded-lg text-sm">
        <span className="font-medium">ダイアトニック: </span>
        <span className="text-muted-foreground">{diatonic.join(" - ")}</span>
      </div>

      {/* 波形ビューアー */}
      {audioUrl && (
        <div className="mt-6">
          <WaveformViewer
            audioUrl={audioUrl}
            chords={chords}
            beats={beats}
            onTimeUpdate={handleTimeUpdate}
            onChordClick={handleChordClick}
          />
        </div>
      )}

      {/* 楽曲構造マップ */}
      {structure.length > 0 && (
        <div className="mt-4">
          <StructureMap
            structure={structure}
            duration={metadata.duration_seconds}
            currentTime={currentTime}
            onSectionClick={() => {}}
          />
        </div>
      )}

      {/* タブ */}
      <div className="mt-8 border-b border-border">
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* タブコンテンツ */}
      <div className="mt-6">
        {/* コード進行タブ */}
        {activeTab === "chords" && (
          <div className="space-y-6">
            <ChordTimeline
              chords={chords}
              keyInfo={{ key: metadata.key, scale: metadata.scale }}
              currentTime={currentTime}
              onChordClick={handleChordClick}
            />

            {/* LLM 補正提案 */}
            {llmCorrections.length > 0 && (
              <ChordSuggestions
                corrections={llmCorrections.filter((c) => !c.applied)}
                onApply={handleApplyCorrection}
                onDismiss={handleDismissCorrection}
              />
            )}
          </div>
        )}

        {/* 歌詞タブ */}
        {activeTab === "lyrics" && hasLyrics && (
          <LyricsSync
            lyrics={lyrics}
            chords={chords}
            currentTime={currentTime}
            onSegmentClick={() => {}}
          />
        )}

        {/* コード + 歌詞同期タブ */}
        {activeTab === "sync" && hasLyrics && (
          <LyricsChordOverlay lyrics={lyrics} chords={chords} />
        )}

        {/* 楽曲構造タブ */}
        {activeTab === "structure" && (
          <div>
            {structure.length > 0 ? (
              <div className="space-y-3">
                {structure.map((seg, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-3 rounded-lg border border-border"
                  >
                    <span className="font-medium text-sm w-32">
                      {seg.label} {seg.section_number}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {seg.start_time.toFixed(1)}s - {seg.end_time.toFixed(1)}s
                    </span>
                    {seg.chord_pattern && (
                      <span className="text-sm text-muted-foreground">
                        {seg.chord_pattern}
                      </span>
                    )}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {(seg.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>楽曲構造が未推定です。</p>
                <button
                  onClick={handleLLMCorrection}
                  disabled={llmLoading}
                  className="mt-4 px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90"
                >
                  LLM で構造推定
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* コード編集ポップオーバー */}
      {selectedChord && selectedChordIndex !== null && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
          <ChordEditor
            chord={selectedChord}
            keyInfo={{ key: metadata.key, scale: metadata.scale }}
            onUpdate={(newChord: string) => {
              updateChord({ index: selectedChordIndex, newChord });
              setSelectedChordIndex(null);
            }}
            onClose={() => setSelectedChordIndex(null)}
          />
        </div>
      )}

      {/* エクスポートダイアログ */}
      <ExportDialog
        chords={chords}
        lyrics={hasLyrics ? lyrics : undefined}
        metadata={metadata}
        isOpen={showExport}
        onClose={() => setShowExport(false)}
      />
    </div>
  );
}
