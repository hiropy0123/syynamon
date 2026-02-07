"""キー検出サービス。

essentia KeyExtractor を使用して楽曲のキーとスケールを検出する。
"""

from dataclasses import dataclass

import essentia.standard as es
import numpy as np
from numpy.typing import NDArray


@dataclass
class KeyInfo:
    """キー情報を格納するデータクラス。"""

    key: str  # キー名（例: "C", "A"）
    scale: str  # スケール（"major" / "minor"）
    strength: float  # 検出の確信度（0.0-1.0）


def detect_key(
    y: NDArray[np.float32],
    sr: int = 44100,
) -> KeyInfo:
    """音声データからキーとスケールを検出する。

    essentia の KeyExtractor を使用する。

    Args:
        y: 音声波形データ（モノラル）
        sr: サンプリングレート

    Returns:
        キー情報
    """
    # essentia は 44100Hz 前提
    if sr != 44100:
        import librosa

        y = librosa.resample(y, orig_sr=sr, target_sr=44100)

    key_extractor = es.KeyExtractor()
    key, scale, strength = key_extractor(y)

    return KeyInfo(
        key=str(key),
        scale=str(scale),
        strength=float(strength),
    )
