import Link from "next/link";
import { ArrowRight, AudioLines, Mic2, Sparkles } from "lucide-react";

const features = [
  {
    no: "01",
    icon: AudioLines,
    title: "コード認識",
    body: "essentia HPCP + librosa chroma_cqt のデュアルパイプラインで高精度なコード検出を実現",
  },
  {
    no: "02",
    icon: Mic2,
    title: "歌詞同期",
    body: "Demucs ボーカル分離 + faster-whisper でワードレベルの歌詞タイムスタンプを生成",
  },
  {
    no: "03",
    icon: Sparkles,
    title: "LLM 補正",
    body: "Claude / Gemini API による音楽理論ベースのコード進行補正と楽曲構造推定",
  },
] as const;

/** ヒーロー背景の静的波形装飾(決定的な擬似波形。SSR セーフ) */
function HeroWaveform() {
  const bars = Array.from({ length: 96 }, (_, i) => {
    const h = 16 + 72 * Math.abs(Math.sin(i * 0.35) * Math.sin(i * 0.11) );
    return { x: i * 12.5 + 6, h };
  });

  return (
    <svg
      className="pointer-events-none absolute inset-x-0 top-10 h-56 w-full text-accent opacity-10"
      viewBox="0 0 1200 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {bars.map((bar) => (
        <line
          key={bar.x}
          x1={bar.x}
          x2={bar.x}
          y1={100 - bar.h / 2}
          y2={100 + bar.h / 2}
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

/** ランディングページ */
export default function HomePage() {
  return (
    <div className="relative overflow-hidden px-4 py-24">
      <HeroWaveform />

      {/* ヒーローセクション */}
      <div className="relative mx-auto max-w-3xl text-center">
        <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.24em] text-accent">
          AI-Powered Chord Analyzer
        </p>
        <h1 className="mb-6 text-5xl font-semibold tracking-tight text-ink sm:text-6xl">
          Syynamon
        </h1>
        <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-ink-secondary">
          音声ファイルからコード進行と歌詞を自動解析。
          <br />
          LLM による音楽理論ベースの補正で高精度な結果を実現。
        </p>

        <Link
          href="/analyze"
          className="inline-flex h-12 items-center gap-2 rounded-md bg-accent px-6 text-base font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-hover"
        >
          解析を始める
          <ArrowRight className="h-5 w-5" />
        </Link>
      </div>

      {/* 特徴セクション */}
      <div className="relative mx-auto mt-24 grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.no}
            className="rounded-lg border border-hairline bg-surface p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <feature.icon className="h-6 w-6 text-accent" />
              <span className="font-mono text-xs text-ink-muted">
                {feature.no}
              </span>
            </div>
            <h3 className="mb-2 text-base font-semibold text-ink">
              {feature.title}
            </h3>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {feature.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
