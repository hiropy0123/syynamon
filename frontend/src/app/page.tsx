import Link from "next/link";
import { Music, Mic, Sparkles, ArrowRight } from "lucide-react";

/** ランディングページ */
export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-20">
      {/* ヒーローセクション */}
      <div className="text-center max-w-3xl mx-auto">
        <h1 className="text-5xl font-bold tracking-tight mb-6">
          <span className="text-primary">Syynamon</span>
        </h1>
        <p className="text-xl text-muted-foreground mb-4">
          AI-Powered Chord Analyzer
        </p>
        <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
          音声ファイルからコード進行と歌詞を自動解析。
          <br />
          LLM による音楽理論ベースの補正で高精度な結果を実現。
        </p>

        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-xl text-lg font-semibold hover:opacity-90 transition-opacity"
        >
          解析を始める
          <ArrowRight className="w-5 h-5" />
        </Link>
      </div>

      {/* 特徴セクション */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 max-w-4xl mx-auto">
        <div className="flex flex-col items-center text-center p-6 rounded-xl border border-border">
          <Music className="w-10 h-10 text-primary mb-4" />
          <h3 className="text-lg font-semibold mb-2">コード認識</h3>
          <p className="text-sm text-muted-foreground">
            essentia HPCP + librosa chroma_cqt のデュアルパイプラインで
            高精度なコード検出を実現
          </p>
        </div>

        <div className="flex flex-col items-center text-center p-6 rounded-xl border border-border">
          <Mic className="w-10 h-10 text-primary mb-4" />
          <h3 className="text-lg font-semibold mb-2">歌詞同期</h3>
          <p className="text-sm text-muted-foreground">
            Demucs ボーカル分離 + faster-whisper で
            ワードレベルの歌詞タイムスタンプを生成
          </p>
        </div>

        <div className="flex flex-col items-center text-center p-6 rounded-xl border border-border">
          <Sparkles className="w-10 h-10 text-primary mb-4" />
          <h3 className="text-lg font-semibold mb-2">LLM 補正</h3>
          <p className="text-sm text-muted-foreground">
            Claude / Gemini API による音楽理論ベースの
            コード進行補正と楽曲構造推定
          </p>
        </div>
      </div>
    </div>
  );
}
