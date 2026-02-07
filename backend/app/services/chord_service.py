"""コード認識エンジンサービス。

2段階のコード認識アーキテクチャ:
  Stage 1: 2系統パイプライン（essentia HPCP + librosa chroma_cqt）のアンサンブルで基本コードを推定
  Stage 2: 残差クロマベクトル解析でテンションコードを階層的に検出

テンション検出は音楽理論ルールによる妥当性フィルタリングを行い、誤検出を抑制する。
"""

import logging
from dataclasses import dataclass

import essentia.standard as es
import librosa
import numpy as np
from numpy.typing import NDArray

from app.utils.chord_templates import (
    CHORD_TEMPLATES,
    TENSION_INTERVALS,
    TENSION_TO_BASE,
    get_template_matrix,
    get_tension_template_matrix,
)
from app.utils.music_theory import (
    extract_chord_root_and_type,
    is_tension_valid,
    normalize_chord_name,
    note_to_index,
)

logger = logging.getLogger(__name__)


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
    # essentia は 44100Hz 前提
    if sr != 44100:
        y = librosa.resample(y, orig_sr=sr, target_sr=44100)
        sr = 44100

    # フレーム単位の HPCP 算出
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

    # 全フレームの HPCP を計算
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
    # CQT クロマグラム算出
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

        # L2 正規化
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


# --- Stage 2: 階層的テンション検出 ---

# テンション検出に必要な最低確信度閾値
_TENSION_CONFIDENCE_THRESHOLD = 0.15

# テンションコードが基本コードを上回るために必要な類似度差分
_TENSION_SIMILARITY_MARGIN = 0.03


def _detect_tension(
    chroma: NDArray[np.float64],
    base_chord: str,
    base_confidence: float,
    key: str = "",
    scale: str = "major",
) -> tuple[str, float]:
    """基本コードの残差クロマからテンション音を検出する。

    Stage 1 で確定した基本コードの構成音をクロマベクトルから除去し、
    残差に含まれるテンション音を検出してテンションコードを推定する。

    Args:
        chroma: 12次元クロマベクトル（L2 正規化済み）
        base_chord: Stage 1 で検出された基本コード名（例: "C7", "Am"）
        base_confidence: Stage 1 での確信度
        key: 検出されたキー（テンション妥当性判定に使用）
        scale: スケール

    Returns:
        (最終コード名, 確信度) のタプル。テンションが検出されない場合は基本コードを返す。
    """
    if base_chord == "N" or base_confidence < _TENSION_CONFIDENCE_THRESHOLD:
        return base_chord, base_confidence

    normalized = normalize_chord_name(base_chord)
    root, base_type = extract_chord_root_and_type(normalized)

    if not root:
        return base_chord, base_confidence

    # 基本コードのテンプレートを取得
    base_template = CHORD_TEMPLATES.get(normalized)
    if base_template is None:
        return base_chord, base_confidence

    # 残差クロマ: 基本コードの構成音を除去した残りの信号
    base_mask = (base_template > 0).astype(np.float64)
    residual = chroma.copy()
    residual[base_mask > 0] *= 0.3  # 完全除去ではなく減衰（倍音の影響を考慮）

    # テンションテンプレートとの類似度を計算
    tension_names, tension_matrix = get_tension_template_matrix()

    # 基本コードと同じルート音のテンションのみ評価
    best_tension: str | None = None
    best_tension_score = 0.0

    for t_name, t_template in zip(tension_names, tension_matrix):
        t_root, t_type = extract_chord_root_and_type(t_name)

        # ルート音が一致するテンションのみ
        if t_root != root:
            continue

        # このテンションの基本コードタイプが一致するか
        expected_base = TENSION_TO_BASE.get(t_type)
        if expected_base is not None and expected_base != base_type:
            continue

        # テンション音のインデックスを取得
        tension_intervals = TENSION_INTERVALS.get(t_type, [])
        if not tension_intervals:
            continue

        # テンション音が残差クロマに十分な強度で存在するか確認
        root_idx = note_to_index(root)
        tension_energy = 0.0
        for interval in tension_intervals:
            pitch_idx = (root_idx + interval) % 12
            tension_energy += chroma[pitch_idx]

        avg_tension_energy = tension_energy / len(tension_intervals)

        if avg_tension_energy < _TENSION_CONFIDENCE_THRESHOLD:
            continue

        # テンションテンプレートとの全体類似度
        chroma_norm = np.linalg.norm(chroma)
        if chroma_norm > 0:
            normalized_chroma = chroma / chroma_norm
        else:
            continue

        similarity = float(np.dot(t_template, normalized_chroma))

        # 基本コードとの類似度
        base_similarity = float(np.dot(base_template, normalized_chroma))

        # テンションが基本コードを上回るマージンがあるか
        if similarity < base_similarity + _TENSION_SIMILARITY_MARGIN:
            continue

        # 音楽理論的妥当性スコア
        validity = is_tension_valid(t_type, base_type, root, key, scale) if key else 0.5

        # 総合スコア = テンプレート類似度 × テンション音エネルギー × 妥当性
        score = similarity * avg_tension_energy * validity

        if score > best_tension_score:
            best_tension_score = score
            best_tension = t_name

    if best_tension is not None and best_tension_score > 0:
        # テンション検出成功: 確信度は基本コードの確信度にテンションスコアを加味
        tension_confidence = base_confidence * 0.85  # テンション検出のペナルティ
        return best_tension, tension_confidence

    return base_chord, base_confidence


def _apply_tension_detection(
    chroma: NDArray[np.float64],
    sr: int,
    hop_length: int,
    beats: list[float],
    base_results: list[tuple[str, float]],
    key: str = "",
    scale: str = "major",
) -> list[tuple[str, float]]:
    """全ビート区間に対してテンション検出を適用する。

    Args:
        chroma: クロマグラム（shape: [12, n_frames]）
        sr: サンプリングレート
        hop_length: ホップ長
        beats: ビート位置（秒）のリスト
        base_results: Stage 1 の基本コード結果
        key: 検出キー
        scale: スケール

    Returns:
        テンション検出適用後の (コード名, 確信度) のリスト
    """
    frame_times = librosa.frames_to_time(
        np.arange(chroma.shape[1]),
        sr=sr,
        hop_length=hop_length,
    )

    results: list[tuple[str, float]] = []
    for i, (base_chord, base_conf) in enumerate(base_results):
        if i >= len(beats) - 1:
            break

        start = beats[i]
        end = beats[i + 1]

        # この区間のクロマフレームを取得
        mask = (frame_times >= start) & (frame_times < end)
        segment_chroma = chroma[:, mask]

        if segment_chroma.shape[1] == 0:
            results.append((base_chord, base_conf))
            continue

        # 区間の平均クロマベクトル
        mean_chroma = np.mean(segment_chroma, axis=1)

        # テンション検出
        final_chord, final_conf = _detect_tension(
            mean_chroma,
            base_chord,
            base_conf,
            key,
            scale,
        )
        results.append((final_chord, final_conf))

    return results


# --- アンサンブル ---


def _chords_match(chord_a: str, chord_b: str) -> bool:
    """2つのコード名が実質的に同じか判定する。

    完全一致、またはルート音が同じでタイプが類似する場合に True を返す。

    Args:
        chord_a: コード名A
        chord_b: コード名B

    Returns:
        マッチすれば True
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


def _ensemble_results_2way(
    essentia_results: list[tuple[str, float]],
    librosa_results: list[tuple[str, float]],
) -> list[tuple[str, float]]:
    """2系統の結果をアンサンブルで統合する（フォールバック用）。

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

        if e_chord == "N" and l_chord == "N":
            results.append(("N", 0.0))
        elif e_chord == "N":
            results.append((l_chord, l_conf * 0.7))
        elif l_chord == "N":
            results.append((e_chord, e_conf * 0.7))
        elif _chords_match(e_chord, l_chord):
            avg_conf = (e_conf + l_conf) / 2.0
            boosted = min(1.0, avg_conf * 1.2)
            results.append((e_chord, boosted))
        else:
            if e_conf >= l_conf:
                results.append((e_chord, e_conf * 0.8))
            else:
                results.append((l_chord, l_conf * 0.8))

    return results


def analyze_chords(
    y: NDArray[np.float32],
    sr: int,
    beats: list[float],
    key: str = "",
    scale: str = "major",
    detect_tensions: bool = True,
) -> list[ChordSegment]:
    """多段階パイプラインでコード進行を解析する。

    Stage 1: 2系統パイプライン（essentia + librosa）のアンサンブルで基本コードを推定
    Stage 2: 残差クロマベクトル解析 + 音楽理論フィルタでテンションコードを検出

    Args:
        y: 音声波形データ（モノラル）
        sr: サンプリングレート
        beats: ビート位置（秒）のリスト
        key: 検出キー（テンション妥当性判定に使用、空文字で無効）
        scale: スケール（"major" / "minor"）
        detect_tensions: テンション検出を有効にするか

    Returns:
        コードセグメントのリスト
    """
    if len(beats) < 2:
        return []

    # --- Stage 1: 基本コード推定 ---
    essentia_results = _analyze_essentia(y, sr, beats)
    librosa_results = _analyze_librosa(y, sr, beats)

    # アンサンブル
    logger.info("2系統アンサンブル（essentia + librosa）で統合")
    ensemble = _ensemble_results_2way(essentia_results, librosa_results)

    # --- Stage 2: テンション検出 ---
    if detect_tensions:
        hop_length = 512
        chroma = librosa.feature.chroma_cqt(
            y=y,
            sr=sr,
            hop_length=hop_length,
            n_chroma=12,
        )
        ensemble = _apply_tension_detection(
            chroma,
            sr,
            hop_length,
            beats,
            ensemble,
            key,
            scale,
        )

    # ChordSegment に変換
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
