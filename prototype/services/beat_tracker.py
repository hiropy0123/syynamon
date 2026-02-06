"""ビート検出モジュール。

essentia RhythmExtractor2013 を使用してビート位置とBPMを検出する。
"""

from dataclasses import dataclass

import essentia.standard as es
import numpy as np
from numpy.typing import NDArray


@dataclass
class BeatInfo:
    """ビート情報を格納するデータクラス。"""

    bpm: float  # テンポ（BPM）
    beats: list[float]  # ビート位置（秒）のリスト
    beat_intervals: list[float]  # ビート間隔（秒）のリスト
    confidence: float  # ビート検出の信頼度


def detect_beats(
    y: NDArray[np.float32],
    sr: int = 44100,
) -> BeatInfo:
    """音声データからビート位置とBPMを検出する。

    essentia の RhythmExtractor2013 を使用する。

    Args:
        y: 音声波形データ（モノラル）
        sr: サンプリングレート

    Returns:
        ビート情報
    """
    # essentia は44100Hz前提。異なるSRの場合はリサンプリング
    if sr != 44100:
        import librosa

        y = librosa.resample(y, orig_sr=sr, target_sr=44100)

    # RhythmExtractor2013 でビート検出
    rhythm_extractor = es.RhythmExtractor2013(method="multifeature")
    bpm, beats, beats_confidence, _, beats_intervals = rhythm_extractor(y)

    # ビート位置をリストに変換
    beat_times = beats.tolist() if len(beats) > 0 else []

    # ビート間隔を計算
    if len(beat_times) > 1:
        intervals = [
            beat_times[i + 1] - beat_times[i] for i in range(len(beat_times) - 1)
        ]
    else:
        intervals = []

    # 信頼度（ビート検出の一貫性から算出）
    if len(intervals) > 0:
        interval_std = np.std(intervals)
        interval_mean = np.mean(intervals)
        # 変動係数が小さいほど信頼度が高い
        cv = interval_std / interval_mean if interval_mean > 0 else 1.0
        confidence = max(0.0, min(1.0, 1.0 - cv))
    else:
        confidence = 0.0

    return BeatInfo(
        bpm=float(bpm),
        beats=beat_times,
        beat_intervals=intervals,
        confidence=confidence,
    )
