"""コード認識エンジンモジュール。

2系統の並列パイプライン（essentia HPCP + librosa chroma_cqt）を実行し、
アンサンブル投票でコード進行を推定する。
"""

from dataclasses import dataclass

import essentia.standard as es
import librosa
import numpy as np
from numpy.typing import NDArray

from utils.chord_templates import get_template_matrix


@dataclass
class ChordSegment:
    """コードセグメントを格納するデータクラス。"""

    chord: str  # コード名（例: "C", "Am7", "F#dim"）
    start_time: float  # 開始時刻（秒）
    end_time: float  # 終了時刻（秒）
    confidence: float  # 確信度（0.0-1.0）


@dataclass
class AnalysisResult:
    """解析結果を格納するデータクラス。"""

    key: str  # キー名（例: "C", "Am"）
    scale: str  # スケール（"major" / "minor"）
    bpm: float  # テンポ
    beats: list[float]  # ビート位置（秒）
    chords: list[ChordSegment]  # コード進行


# --- Pipeline A: essentia ChordsDetection ---


def _analyze_essentia(
    y: NDArray[np.float32],
    sr: int,
    beats: list[float],
) -> list[tuple[str, float]]:
    """essentia パイプラインでビート区間ごとのコードを推定する。

    MonoLoader → FrameCutter → Windowing → Spectrum → SpectralPeaks → HPCP → ChordsDetection

    Args:
        y: 音声波形データ
        sr: サンプリングレート
        beats: ビート位置（秒）のリスト

    Returns:
        (コード名, 確信度) のリスト（ビート区間ごと）
    """
    # essentia は44100Hz前提
    if sr != 44100:
        y = librosa.resample(y, orig_sr=sr, target_sr=44100)
        sr = 44100

    # フレーム単位のHPCP算出
    frame_size = 4096
    hop_size = 2048

    windowing = es.Windowing(type="blackmanharris62")
    spectrum = es.Spectrum()
    spectral_peaks = es.SpectralPeaks(
        orderBy="magnitude",
        magnitudeThreshold=0.00001,
        maxPeaks=60,
    )
    hpcp = es.HPCP(
        size=12,
        referenceFrequency=440.0,
        harmonics=8,
        bandPreset=True,
        minFrequency=40.0,
        maxFrequency=5000.0,
    )
    chords_detection = es.ChordsDetection(hopSize=hop_size, sampleRate=sr)

    # 全フレームのHPCPを計算
    hpcp_frames = []
    for frame in es.FrameGenerator(y, frameSize=frame_size, hopSize=hop_size):
        windowed = windowing(frame)
        spec = spectrum(windowed)
        freqs, mags = spectral_peaks(spec)
        hpcp_frame = hpcp(freqs, mags)
        hpcp_frames.append(hpcp_frame)

    if not hpcp_frames:
        return [("N", 0.0)] * max(1, len(beats) - 1)

    hpcp_array = np.array(hpcp_frames)

    # ChordsDetection で全フレームのコードを推定
    chords, strength = chords_detection(hpcp_array)

    # フレームインデックス計算用
    frame_times = np.arange(len(chords)) * hop_size / sr

    # ビート区間ごとにコードを投票で決定
    results: list[tuple[str, float]] = []
    for i in range(len(beats) - 1):
        start = beats[i]
        end = beats[i + 1]

        # この区間に含まれるフレームを取得
        mask = (frame_times >= start) & (frame_times < end)
        segment_chords = [c for c, m in zip(chords, mask) if m]
        segment_strength = [s for s, m in zip(strength, mask) if m]

        if not segment_chords:
            results.append(("N", 0.0))
            continue

        # 多数決でコードを決定
        chord_votes: dict[str, float] = {}
        for c, s in zip(segment_chords, segment_strength):
            chord_votes[c] = chord_votes.get(c, 0.0) + s

        best_chord = max(chord_votes, key=chord_votes.get)  # type: ignore[arg-type]
        total_strength = sum(segment_strength)
        avg_confidence = chord_votes[best_chord] / total_strength if total_strength > 0 else 0.0

        results.append((best_chord, avg_confidence))

    return results


# --- Pipeline B: librosa chroma_cqt + テンプレートマッチング ---


def _analyze_librosa(
    y: NDArray[np.float32],
    sr: int,
    beats: list[float],
) -> list[tuple[str, float]]:
    """librosa パイプラインでビート区間ごとのコードを推定する。

    chroma_cqt → テンプレートとのコサイン類似度 → ビート区間投票

    Args:
        y: 音声波形データ
        sr: サンプリングレート
        beats: ビート位置（秒）のリスト

    Returns:
        (コード名, 確信度) のリスト（ビート区間ごと）
    """
    # CQTクロマグラム算出
    hop_length = 512
    chroma = librosa.feature.chroma_cqt(
        y=y,
        sr=sr,
        hop_length=hop_length,
        n_chroma=12,
    )

    # テンプレート行列取得
    chord_names, template_matrix = get_template_matrix()

    # フレーム時刻
    frame_times = librosa.frames_to_time(
        np.arange(chroma.shape[1]),
        sr=sr,
        hop_length=hop_length,
    )

    # ビート区間ごとにコードを推定
    results: list[tuple[str, float]] = []
    for i in range(len(beats) - 1):
        start = beats[i]
        end = beats[i + 1]

        # この区間のフレームを取得
        mask = (frame_times >= start) & (frame_times < end)
        segment_chroma = chroma[:, mask]

        if segment_chroma.shape[1] == 0:
            results.append(("N", 0.0))
            continue

        # 区間の平均クロマベクトル
        mean_chroma = np.mean(segment_chroma, axis=1)

        # L2正規化
        norm = np.linalg.norm(mean_chroma)
        if norm > 0:
            mean_chroma = mean_chroma / norm

        # テンプレートとのコサイン類似度を計算
        similarities = template_matrix @ mean_chroma

        best_idx = int(np.argmax(similarities))
        best_chord = chord_names[best_idx]
        confidence = float(similarities[best_idx])

        results.append((best_chord, confidence))

    return results


# --- アンサンブル ---


def _ensemble_results(
    essentia_results: list[tuple[str, float]],
    librosa_results: list[tuple[str, float]],
) -> list[tuple[str, float]]:
    """2系統の結果をアンサンブルで統合する。

    - 両方一致 → 採用（確信度 高）
    - 不一致 → 確信度の高い方を採用（確信度 中〜低）

    Args:
        essentia_results: essentia パイプラインの結果
        librosa_results: librosa パイプラインの結果

    Returns:
        統合された (コード名, 確信度) のリスト
    """
    results: list[tuple[str, float]] = []
    n = min(len(essentia_results), len(librosa_results))

    for i in range(n):
        e_chord, e_conf = essentia_results[i]
        l_chord, l_conf = librosa_results[i]

        # essentia の "N" / 無効コードの処理
        if e_chord == "N" and l_chord == "N":
            results.append(("N", 0.0))
        elif e_chord == "N":
            results.append((l_chord, l_conf * 0.7))
        elif l_chord == "N":
            results.append((e_chord, e_conf * 0.7))
        elif _chords_match(e_chord, l_chord):
            # 両方一致 → 高確信度
            avg_conf = (e_conf + l_conf) / 2.0
            boosted = min(1.0, avg_conf * 1.2)
            results.append((e_chord, boosted))
        else:
            # 不一致 → 確信度の高い方を採用
            if e_conf >= l_conf:
                results.append((e_chord, e_conf * 0.8))
            else:
                results.append((l_chord, l_conf * 0.8))

    return results


def _chords_match(chord_a: str, chord_b: str) -> bool:
    """2つのコード名が実質的に同じか判定する。

    完全一致、またはルート音が同じでタイプが類似する場合にTrueを返す。

    Args:
        chord_a: コード名A
        chord_b: コード名B

    Returns:
        マッチすればTrue
    """
    if chord_a == chord_b:
        return True

    # ルート音の抽出
    def extract_root(chord: str) -> str:
        if len(chord) > 1 and chord[1] in ("#", "b"):
            return chord[:2]
        return chord[0] if chord else ""

    # ルート音が一致すれば類似とみなす
    return extract_root(chord_a) == extract_root(chord_b)


def analyze_chords(
    y: NDArray[np.float32],
    sr: int,
    beats: list[float],
) -> list[ChordSegment]:
    """2系統パイプライン + アンサンブルでコード進行を解析する。

    Args:
        y: 音声波形データ（モノラル）
        sr: サンプリングレート
        beats: ビート位置（秒）のリスト

    Returns:
        コードセグメントのリスト
    """
    if len(beats) < 2:
        return []

    # 2系統の解析を実行
    essentia_results = _analyze_essentia(y, sr, beats)
    librosa_results = _analyze_librosa(y, sr, beats)

    # アンサンブル
    ensemble = _ensemble_results(essentia_results, librosa_results)

    # ChordSegmentに変換
    segments: list[ChordSegment] = []
    for i, (chord, confidence) in enumerate(ensemble):
        if i < len(beats) - 1:
            segments.append(
                ChordSegment(
                    chord=chord,
                    start_time=beats[i],
                    end_time=beats[i + 1],
                    confidence=confidence,
                )
            )

    # 連続する同一コードをマージ
    return _merge_segments(segments)


def _merge_segments(segments: list[ChordSegment]) -> list[ChordSegment]:
    """連続する同一コードのセグメントをマージする。

    Args:
        segments: コードセグメントのリスト

    Returns:
        マージ後のコードセグメントのリスト
    """
    if not segments:
        return []

    merged: list[ChordSegment] = [segments[0]]

    for seg in segments[1:]:
        if seg.chord == merged[-1].chord:
            # 同一コード → マージ（確信度は加重平均）
            prev = merged[-1]
            prev_duration = prev.end_time - prev.start_time
            seg_duration = seg.end_time - seg.start_time
            total_duration = prev_duration + seg_duration

            avg_confidence = (
                prev.confidence * prev_duration + seg.confidence * seg_duration
            ) / total_duration

            merged[-1] = ChordSegment(
                chord=prev.chord,
                start_time=prev.start_time,
                end_time=seg.end_time,
                confidence=avg_confidence,
            )
        else:
            merged.append(seg)

    return merged
