"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useWavesurfer } from "@wavesurfer/react";
import RegionsPlugin, {
  type Region,
} from "wavesurfer.js/dist/plugins/regions.js";
import TimelinePlugin from "wavesurfer.js/dist/plugins/timeline.js";
import HoverPlugin from "wavesurfer.js/dist/plugins/hover.js";
import { useSetAtom } from "jotai";
import {
  playbackTimeAtom,
  isPlayingAtom,
} from "@/stores/atoms/playback-atoms";
import { getConfidenceRegionColor } from "@/lib/utils";
import type { ChordSegment } from "@/types/chord";

interface WaveformViewerProps {
  audioUrl: string;
  chords: ChordSegment[];
  beats: number[];
  onTimeUpdate: (time: number) => void;
  onChordClick: (index: number) => void;
}

export default function WaveformViewer({
  audioUrl,
  chords,
  beats,
  onTimeUpdate,
  onChordClick,
}: WaveformViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const regionsRef = useRef<RegionsPlugin | null>(null);
  const setPlaybackTime = useSetAtom(playbackTimeAtom);
  const setIsPlaying = useSetAtom(isPlayingAtom);

  /** プラグイン配列を useMemo で安定化 */
  const plugins = useMemo(() => {
    const regions = RegionsPlugin.create();
    regionsRef.current = regions;

    return [
      regions,
      TimelinePlugin.create({
        timeInterval: 1,
        primaryLabelInterval: 5,
        secondaryLabelInterval: 1,
        style: {
          fontSize: "11px",
          color: "#94a3b8",
        },
      }),
      HoverPlugin.create({
        lineColor: "#6366f1",
        lineWidth: 2,
        labelBackground: "#1e1b4b",
        labelColor: "#e0e7ff",
        labelSize: "12px",
      }),
    ];
  }, []);

  const { wavesurfer, isReady } = useWavesurfer({
    container: containerRef,
    url: audioUrl,
    waveColor: "#cbd5e1",
    progressColor: "#6366f1",
    cursorColor: "#818cf8",
    cursorWidth: 2,
    height: 128,
    barWidth: 2,
    barGap: 1,
    barRadius: 2,
    plugins,
  });

  /** 再生/一時停止の状態を Jotai に同期 */
  useEffect(() => {
    if (!wavesurfer) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleFinish = () => setIsPlaying(false);
    const handleTimeUpdate = (currentTime: number) => {
      setPlaybackTime(currentTime);
      onTimeUpdate(currentTime);
    };

    wavesurfer.on("play", handlePlay);
    wavesurfer.on("pause", handlePause);
    wavesurfer.on("finish", handleFinish);
    wavesurfer.on("timeupdate", handleTimeUpdate);

    return () => {
      wavesurfer.un("play", handlePlay);
      wavesurfer.un("pause", handlePause);
      wavesurfer.un("finish", handleFinish);
      wavesurfer.un("timeupdate", handleTimeUpdate);
    };
  }, [wavesurfer, setPlaybackTime, setIsPlaying, onTimeUpdate]);

  /** コードセグメントをリージョンとして描画 */
  useEffect(() => {
    const regions = regionsRef.current;
    if (!isReady || !regions) return;

    // 既存リージョンをクリア
    regions.clearRegions();

    chords.forEach((chord, index) => {
      regions.addRegion({
        id: `chord-${index}`,
        start: chord.start_time,
        end: chord.end_time,
        color: getConfidenceRegionColor(chord.confidence),
        content: chord.chord !== "N" ? chord.chord : "",
        drag: false,
        resize: false,
      });
    });
  }, [isReady, chords]);

  /** リージョンクリックのハンドラ */
  useEffect(() => {
    const regions = regionsRef.current;
    if (!regions) return;

    const handleRegionClick = (region: Region) => {
      const match = region.id.match(/^chord-(\d+)$/);
      if (match) {
        onChordClick(Number(match[1]));
      }
    };

    regions.on("region-clicked", handleRegionClick);

    return () => {
      regions.un("region-clicked", handleRegionClick);
    };
  }, [onChordClick]);

  /** ビート位置をマーカーとして描画 */
  useEffect(() => {
    const regions = regionsRef.current;
    if (!isReady || !regions || beats.length === 0) return;

    beats.forEach((beat, index) => {
      regions.addRegion({
        id: `beat-${index}`,
        start: beat,
        end: beat,
        color: "rgba(148, 163, 184, 0.5)",
        drag: false,
        resize: false,
      });
    });
  }, [isReady, beats]);

  /** スペースキーで再生/一時停止をトグル */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.code === "Space" && wavesurfer) {
        e.preventDefault();
        wavesurfer.playPause();
      }
    },
    [wavesurfer],
  );

  return (
    <div
      className="relative w-full rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="application"
      aria-label="Waveform viewer"
    >
      <div ref={containerRef} className="w-full" />

      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/80 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
            Loading waveform...
          </div>
        </div>
      )}
    </div>
  );
}
