"""ボーカル分離モジュール。

torchaudio 内蔵の Hybrid Demucs モデルを使用して、
音声ファイルからボーカルトラックを分離する。

楽器とボーカルを分離することで、後段の音声認識（Whisper）の
精度を大幅に向上させる（WER 47% → 28%）。
"""

from dataclasses import dataclass

import numpy as np
import torch
import torchaudio
from numpy.typing import NDArray

# Demucs モデルのサンプリングレート（固定）
DEMUCS_SR: int = 44100

# チャンク処理のデフォルト設定
DEFAULT_SEGMENT_SECONDS: float = 10.0
DEFAULT_OVERLAP: float = 0.25


@dataclass
class SeparationResult:
    """ボーカル分離結果を格納するデータクラス。"""

    vocals: NDArray[np.float32]  # ボーカル波形（モノラル）
    accompaniment: NDArray[np.float32]  # 伴奏波形（モノラル）
    sr: int  # サンプリングレート


def _get_device() -> torch.device:
    """利用可能な最適デバイスを返す。

    注意: Apple Silicon の MPS は Demucs では CPU より遅い場合があるため、
    CPU を優先する。CUDA が利用可能な場合のみ GPU を使用。

    Returns:
        使用するデバイス
    """
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


def _load_model(device: torch.device) -> tuple[torch.nn.Module, int, list[str]]:
    """Demucs モデルをロードする。

    torchaudio にバンドルされた HDEMUCS_HIGH_MUSDB_PLUS を使用。
    htdemucs モデル相当で、追加パッケージ不要。

    Args:
        device: 推論に使用するデバイス

    Returns:
        (モデル, サンプリングレート, ソース名リスト) のタプル
    """
    bundle = torchaudio.pipelines.HDEMUCS_HIGH_MUSDB_PLUS
    model = bundle.get_model()
    model.to(device)
    model.eval()

    return model, bundle.sample_rate, model.sources


def separate_vocals(
    y: NDArray[np.float32],
    sr: int,
    segment_seconds: float = DEFAULT_SEGMENT_SECONDS,
    overlap: float = DEFAULT_OVERLAP,
) -> SeparationResult:
    """音声からボーカルを分離する。

    Hybrid Demucs モデルで4ステム（drums, bass, other, vocals）に分離し、
    ボーカルトラックと伴奏（drums + bass + other）トラックを返す。

    長い音声はチャンク処理で分割し、メモリ使用量を抑制する。

    Args:
        y: 入力波形（モノラル、float32）
        sr: 入力のサンプリングレート
        segment_seconds: チャンク処理の1セグメント長（秒）
        overlap: チャンク間のオーバーラップ率（0.0-1.0）

    Returns:
        ボーカルと伴奏の分離結果
    """
    device = _get_device()
    model, model_sr, sources = _load_model(device)

    # モノラル → ステレオ（Demucs はステレオ入力を期待）
    waveform = torch.from_numpy(y).float()
    if waveform.dim() == 1:
        waveform = waveform.unsqueeze(0).repeat(2, 1)  # (2, samples)

    # リサンプリング（必要な場合）
    if sr != model_sr:
        waveform = torchaudio.functional.resample(waveform, sr, model_sr)

    # 正規化
    ref = waveform.mean(0)
    ref_mean = ref.mean()
    ref_std = ref.std()
    if ref_std > 0:
        waveform = (waveform - ref_mean) / ref_std
    else:
        waveform = waveform - ref_mean

    # チャンク処理で分離
    separated = _separate_chunked(
        model, waveform, device, model_sr, segment_seconds, overlap
    )

    # 逆正規化
    if ref_std > 0:
        separated = separated * ref_std + ref_mean
    else:
        separated = separated + ref_mean

    # ソースの辞書を構築
    source_dict = dict(zip(sources, separated))

    # ボーカル抽出（ステレオ → モノラル）
    vocals = source_dict["vocals"].cpu().numpy()
    vocals_mono = vocals.mean(axis=0).astype(np.float32)

    # 伴奏 = drums + bass + other
    accompaniment = source_dict["drums"] + source_dict["bass"] + source_dict["other"]
    accompaniment_mono = accompaniment.cpu().numpy().mean(axis=0).astype(np.float32)

    # 元のサンプリングレートにリサンプリング（必要な場合）
    if sr != model_sr:
        vocals_tensor = torch.from_numpy(vocals_mono).unsqueeze(0)
        vocals_resampled = torchaudio.functional.resample(vocals_tensor, model_sr, sr)
        vocals_mono = vocals_resampled.squeeze(0).numpy()

        accompaniment_tensor = torch.from_numpy(accompaniment_mono).unsqueeze(0)
        accompaniment_resampled = torchaudio.functional.resample(
            accompaniment_tensor, model_sr, sr
        )
        accompaniment_mono = accompaniment_resampled.squeeze(0).numpy()

    return SeparationResult(
        vocals=vocals_mono,
        accompaniment=accompaniment_mono,
        sr=sr,
    )


def _separate_chunked(
    model: torch.nn.Module,
    waveform: torch.Tensor,
    device: torch.device,
    sr: int,
    segment_seconds: float,
    overlap: float,
) -> torch.Tensor:
    """長い音声をチャンクに分割して分離する。

    オーバーラップ領域はクロスフェードで滑らかに接合する。

    Args:
        model: Demucs モデル
        waveform: 入力波形テンソル (2, samples)
        device: 推論デバイス
        sr: サンプリングレート
        segment_seconds: セグメント長（秒）
        overlap: オーバーラップ率

    Returns:
        分離されたソーステンソル (sources, 2, samples)
    """
    num_samples = waveform.shape[-1]
    segment_samples = int(segment_seconds * sr)
    overlap_samples = int(segment_samples * overlap)
    stride = segment_samples - overlap_samples

    # 短い音声はチャンク不要
    if num_samples <= segment_samples:
        with torch.no_grad():
            result = model(waveform.unsqueeze(0).to(device))
        return result.squeeze(0).cpu()

    # チャンク処理
    num_sources = 4  # drums, bass, other, vocals
    output = torch.zeros(num_sources, 2, num_samples)
    weight = torch.zeros(num_samples)

    # フェードカーブ（線形）
    fade_in = torch.linspace(0.0, 1.0, overlap_samples)
    fade_out = torch.linspace(1.0, 0.0, overlap_samples)

    offset = 0
    while offset < num_samples:
        end = min(offset + segment_samples, num_samples)
        chunk = waveform[:, offset:end]

        # パディング（最終チャンクが短い場合）
        if chunk.shape[-1] < segment_samples:
            pad_size = segment_samples - chunk.shape[-1]
            chunk = torch.nn.functional.pad(chunk, (0, pad_size))

        with torch.no_grad():
            separated_chunk = model(chunk.unsqueeze(0).to(device))
        separated_chunk = separated_chunk.squeeze(0).cpu()

        # 実際のチャンク長に切り詰め
        actual_len = end - offset
        separated_chunk = separated_chunk[:, :, :actual_len]

        # 重みの計算（オーバーラップ領域はフェード）
        chunk_weight = torch.ones(actual_len)
        if offset > 0 and overlap_samples > 0:
            fade_len = min(overlap_samples, actual_len)
            chunk_weight[:fade_len] = fade_in[:fade_len]
        if end < num_samples and overlap_samples > 0:
            fade_len = min(overlap_samples, actual_len)
            chunk_weight[-fade_len:] = fade_out[-fade_len:]

        # 加重加算
        for s in range(num_sources):
            output[s, :, offset:end] += separated_chunk[s] * chunk_weight

        weight[offset:end] += chunk_weight
        offset += stride

    # 重み正規化
    weight = weight.clamp(min=1e-8)
    for s in range(num_sources):
        output[s] /= weight

    return output
