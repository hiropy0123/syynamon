"use client";

import { useCallback } from "react";
import { useAtomValue } from "jotai";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import {
  playbackTimeAtom,
  isPlayingAtom,
} from "@/stores/atoms/playback-atoms";
import { cn, formatTime } from "@/lib/utils";
import type WaveSurfer from "wavesurfer.js";

interface PlaybackControlsProps {
  wavesurfer?: WaveSurfer | null;
  duration: number;
}

export default function PlaybackControls({
  wavesurfer,
  duration,
}: PlaybackControlsProps) {
  const playbackTime = useAtomValue(playbackTimeAtom);
  const isPlaying = useAtomValue(isPlayingAtom);

  const handlePlayPause = useCallback(() => {
    wavesurfer?.playPause();
  }, [wavesurfer]);

  const handleSkipBack = useCallback(() => {
    if (!wavesurfer) return;
    const newTime = Math.max(0, wavesurfer.getCurrentTime() - 5);
    wavesurfer.seekTo(newTime / wavesurfer.getDuration());
  }, [wavesurfer]);

  const handleSkipForward = useCallback(() => {
    if (!wavesurfer) return;
    const dur = wavesurfer.getDuration();
    const newTime = Math.min(dur, wavesurfer.getCurrentTime() + 5);
    wavesurfer.seekTo(newTime / dur);
  }, [wavesurfer]);

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!wavesurfer) return;
      const time = Number(e.target.value);
      const dur = wavesurfer.getDuration();
      if (dur > 0) {
        wavesurfer.seekTo(time / dur);
      }
    },
    [wavesurfer],
  );

  const progress = duration > 0 ? (playbackTime / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
      {/* 再生コントロールボタン */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSkipBack}
          disabled={!wavesurfer}
          className={cn(
            "rounded-md p-2 transition-colors",
            "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            "dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          aria-label="5 seconds back"
        >
          <SkipBack className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handlePlayPause}
          disabled={!wavesurfer}
          className={cn(
            "rounded-full p-2.5 transition-colors",
            "bg-indigo-600 text-white hover:bg-indigo-700",
            "dark:bg-indigo-500 dark:hover:bg-indigo-600",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5" />
          ) : (
            <Play className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={handleSkipForward}
          disabled={!wavesurfer}
          className={cn(
            "rounded-md p-2 transition-colors",
            "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            "dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          aria-label="5 seconds forward"
        >
          <SkipForward className="h-4 w-4" />
        </button>
      </div>

      {/* 現在時間 / 全体時間 */}
      <div className="flex min-w-[100px] items-center gap-1.5 text-sm tabular-nums">
        <span className="font-medium text-slate-900 dark:text-slate-100">
          {formatTime(playbackTime)}
        </span>
        <span className="text-slate-400 dark:text-slate-500">/</span>
        <span className="text-slate-500 dark:text-slate-400">
          {formatTime(duration)}
        </span>
      </div>

      {/* シークスライダー */}
      <div className="relative flex flex-1 items-center">
        <input
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={playbackTime}
          onChange={handleSeek}
          disabled={!wavesurfer}
          className={cn(
            "h-1.5 w-full cursor-pointer appearance-none rounded-full",
            "bg-slate-200 dark:bg-slate-700",
            "[&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5",
            "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:bg-indigo-600 dark:[&::-webkit-slider-thumb]:bg-indigo-400",
            "[&::-webkit-slider-thumb]:shadow-sm",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          style={{
            background: `linear-gradient(to right, #6366f1 ${progress}%, #e2e8f0 ${progress}%)`,
          }}
          aria-label="Seek position"
        />
      </div>
    </div>
  );
}
