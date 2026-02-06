"""音声読み込み・前処理モジュール。

mp3/wavファイルの読み込み、サンプリングレート正規化、
モノラル変換、長さ制限を行う。
"""

from dataclasses import dataclass
from pathlib import Path

import librosa
import numpy as np
from numpy.typing import NDArray

# デフォルト設定
DEFAULT_SR: int = 44100
MAX_DURATION: float = 600.0  # 最大10分
SUPPORTED_FORMATS: set[str] = {".mp3", ".wav"}


@dataclass
class AudioData:
    """音声データを格納するデータクラス。"""

    y: NDArray[np.float32]  # 波形データ（モノラル）
    sr: int  # サンプリングレート
    duration: float  # 秒数
    filename: str  # ファイル名


def load_audio(
    file_path: str | Path,
    sr: int = DEFAULT_SR,
    max_duration: float = MAX_DURATION,
) -> AudioData:
    """音声ファイルを読み込み前処理する。

    Args:
        file_path: 音声ファイルのパス
        sr: 目標サンプリングレート（デフォルト: 44100Hz）
        max_duration: 最大秒数（デフォルト: 600秒=10分）

    Returns:
        前処理済みの音声データ

    Raises:
        FileNotFoundError: ファイルが存在しない場合
        ValueError: 非対応フォーマットまたは読み込みエラーの場合
    """
    file_path = Path(file_path)

    if not file_path.exists():
        raise FileNotFoundError(f"ファイルが見つかりません: {file_path}")

    if file_path.suffix.lower() not in SUPPORTED_FORMATS:
        raise ValueError(
            f"非対応フォーマット: {file_path.suffix} "
            f"(対応形式: {', '.join(SUPPORTED_FORMATS)})"
        )

    # librosaで読み込み（自動的にモノラル変換 + リサンプリング）
    y, loaded_sr = librosa.load(
        str(file_path),
        sr=sr,
        mono=True,
        duration=max_duration,
    )

    duration = librosa.get_duration(y=y, sr=loaded_sr)

    return AudioData(
        y=y,
        sr=loaded_sr,
        duration=duration,
        filename=file_path.name,
    )


def load_audio_from_bytes(
    audio_bytes: bytes,
    filename: str,
    sr: int = DEFAULT_SR,
    max_duration: float = MAX_DURATION,
) -> AudioData:
    """バイトデータから音声を読み込む（Streamlitアップロード用）。

    Args:
        audio_bytes: 音声ファイルのバイトデータ
        filename: ファイル名
        sr: 目標サンプリングレート
        max_duration: 最大秒数

    Returns:
        前処理済みの音声データ

    Raises:
        ValueError: 読み込みエラーの場合
    """
    import io
    import soundfile as sf

    suffix = Path(filename).suffix.lower()
    if suffix not in SUPPORTED_FORMATS:
        raise ValueError(
            f"非対応フォーマット: {suffix} "
            f"(対応形式: {', '.join(SUPPORTED_FORMATS)})"
        )

    # soundfileでバイトデータを読み込み
    audio_io = io.BytesIO(audio_bytes)
    y, original_sr = sf.read(audio_io, dtype="float32")

    # ステレオ → モノラル変換
    if y.ndim > 1:
        y = np.mean(y, axis=1)

    # リサンプリング
    if original_sr != sr:
        y = librosa.resample(y, orig_sr=original_sr, target_sr=sr)

    # 長さ制限
    max_samples = int(max_duration * sr)
    if len(y) > max_samples:
        y = y[:max_samples]

    duration = librosa.get_duration(y=y, sr=sr)

    return AudioData(
        y=y,
        sr=sr,
        duration=duration,
        filename=filename,
    )
