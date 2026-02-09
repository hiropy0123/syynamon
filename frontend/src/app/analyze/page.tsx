"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AudioUploader } from "@/components/audio/AudioUploader";
import { ProgressTracker } from "@/components/analysis/ProgressTracker";
import { useAppStore } from "@/stores/app-store";
import { useAudioAnalysis } from "@/hooks/useAudioAnalysis";
import { Settings, Music } from "lucide-react";

/** 解析ページ */
export default function AnalyzePage() {
  const router = useRouter();
  const { analysisSettings, updateSettings } = useAppStore();
  const { startAnalysis, isSubmitting, error } = useAudioAnalysis();

  const [jobId, setJobId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  /** ファイル選択後に解析開始 */
  const handleFileSelected = useCallback(
    async (file: File) => {
      setSelectedFile(file);
      const id = await startAnalysis(file);
      if (id) {
        setJobId(id);
      }
    },
    [startAnalysis]
  );

  /** 解析完了時 */
  const handleComplete = useCallback(
    (completedJobId: string) => {
      router.push(`/result/${completedJobId}`);
    },
    [router]
  );

  /** 解析エラー時 */
  const handleError = useCallback((errorMsg: string) => {
    console.error("解析エラー:", errorMsg);
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold mb-2">音声解析</h1>
        <p className="text-muted-foreground">
          音声ファイルをアップロードしてコード進行を解析します
        </p>
      </div>

      {/* 解析前: アップロード画面 */}
      {!jobId && (
        <>
          <AudioUploader onFileSelected={handleFileSelected} />

          {/* 解析設定 */}
          <div className="mt-8">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Settings className="w-4 h-4" />
              解析設定
            </button>

            {showSettings && (
              <div className="mt-4 p-6 border border-border rounded-xl space-y-4">
                {/* コードタイプ */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    コードタイプ
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["Major/Minor", "7th", "dim/aug", "sus"].map((type) => (
                      <button
                        key={type}
                        onClick={() => {
                          const types = analysisSettings.chordTypes.includes(type)
                            ? analysisSettings.chordTypes.filter((t) => t !== type)
                            : [...analysisSettings.chordTypes, type];
                          updateSettings({ chordTypes: types });
                        }}
                        className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                          analysisSettings.chordTypes.includes(type)
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border hover:bg-muted"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 確信度しきい値 */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    確信度しきい値: {analysisSettings.confidenceThreshold.toFixed(2)}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={analysisSettings.confidenceThreshold}
                    onChange={(e) =>
                      updateSettings({
                        confidenceThreshold: parseFloat(e.target.value),
                      })
                    }
                    className="w-full"
                  />
                </div>

                {/* 歌詞文字起こし */}
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">歌詞文字起こし</label>
                  <button
                    onClick={() =>
                      updateSettings({
                        enableLyrics: !analysisSettings.enableLyrics,
                      })
                    }
                    className={`w-12 h-6 rounded-full transition-colors ${
                      analysisSettings.enableLyrics
                        ? "bg-primary"
                        : "bg-muted-foreground/30"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full transition-transform shadow ${
                        analysisSettings.enableLyrics
                          ? "translate-x-6.5"
                          : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {/* LLM 補正 */}
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">LLM コード補正</label>
                  <button
                    onClick={() =>
                      updateSettings({
                        enableLLMCorrection: !analysisSettings.enableLLMCorrection,
                      })
                    }
                    className={`w-12 h-6 rounded-full transition-colors ${
                      analysisSettings.enableLLMCorrection
                        ? "bg-primary"
                        : "bg-muted-foreground/30"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 bg-white rounded-full transition-transform shadow ${
                        analysisSettings.enableLLMCorrection
                          ? "translate-x-6.5"
                          : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {/* LLM プロバイダー */}
                {analysisSettings.enableLLMCorrection && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      LLM プロバイダー
                    </label>
                    <div className="flex gap-2">
                      {(["claude", "gemini"] as const).map((provider) => (
                        <button
                          key={provider}
                          onClick={() => updateSettings({ llmProvider: provider })}
                          className={`px-4 py-1.5 text-sm rounded-lg border transition-colors capitalize ${
                            analysisSettings.llmProvider === provider
                              ? "bg-primary text-primary-foreground border-primary"
                              : "border-border hover:bg-muted"
                          }`}
                        >
                          {provider}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {isSubmitting && (
            <div className="mt-6 text-center text-muted-foreground">
              <Music className="w-6 h-6 animate-spin mx-auto mb-2" />
              アップロード中...
            </div>
          )}

          {error && (
            <div className="mt-6 p-4 bg-destructive/10 text-destructive rounded-lg text-sm">
              {error}
            </div>
          )}
        </>
      )}

      {/* 解析中: 進捗表示 */}
      {jobId && (
        <div className="mt-8">
          {selectedFile && (
            <div className="mb-6 p-4 bg-muted rounded-lg flex items-center gap-3">
              <Music className="w-5 h-5 text-primary" />
              <div>
                <p className="font-medium text-sm">{selectedFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                </p>
              </div>
            </div>
          )}
          <ProgressTracker
            jobId={jobId}
            onComplete={handleComplete}
            onError={handleError}
          />
        </div>
      )}
    </div>
  );
}
