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
    <div className="flex items-center gap-4 rounded-lg border border-hairline bg-surface px-4 py-3">
      {/* 再生コントロールボタン */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSkipBack}
          disabled={!wavesurfer}
          className={cn(
            "rounded-md p-2 transition-colors",
            "text-ink-secondary hover:bg-raised hover:text-ink",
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
            "bg-accent text-accent-ink hover:bg-accent-hover",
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
            "text-ink-secondary hover:bg-raised hover:text-ink",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          aria-label="5 seconds forward"
        >
          <SkipForward className="h-4 w-4" />
        </button>
      </div>

      {/* 現在時間 / 全体時間 */}
      <div className="flex min-w-[100px] items-center gap-1.5 text-sm font-mono tabular-nums">
        <span className="font-medium text-ink">
          {formatTime(playbackTime)}
        </span>
        <span className="text-ink-muted">/</span>
        <span className="text-ink-muted">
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
            "bg-raised",
            "[&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5",
            "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:bg-accent",
            "disabled:cursor-not-allowed disabled:opacity-40",
          )}
          style={{
            background: `linear-gradient(to right, var(--accent) ${progress}%, var(--border-hairline) ${progress}%)`,
          }}
          aria-label="Seek position"
        />
      </div>
    </div>
  );
}
