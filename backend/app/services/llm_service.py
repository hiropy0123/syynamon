"""LLM コード進行検証・修正サービス。

Anthropic Claude API を使用して、AI 検出コード進行の
音楽理論的妥当性を検証し、低確信度セグメントの修正を行う。
また、楽曲構造（Intro/Verse/Chorus/Bridge/Outro）の推定も行う。
"""

import json
import logging
from dataclasses import dataclass, field

from app.config import get_settings

logger = logging.getLogger(__name__)


@dataclass
class CorrectionDetail:
    """個別のコード修正詳細。"""

    index: int  # コード配列内のインデックス
    original_chord: str
    corrected_chord: str
    start_time: float
    reason: str


@dataclass
class StructureSegment:
    """楽曲構造セグメント。"""

    label: str  # "Intro", "Verse", "Chorus", "Bridge", "Outro"
    start_time: float
    end_time: float


@dataclass
class LLMCorrectionResult:
    """LLM 補正結果。"""

    corrected_chords: list[dict]  # ChordSegment の辞書表現リスト
    structure: list[StructureSegment]
    corrections_count: int
    corrections_detail: list[CorrectionDetail] = field(default_factory=list)


def _build_correction_prompt(
    chords: list[dict],
    key: str,
    scale: str,
    bpm: float,
    lyrics_text: str | None = None,
    confidence_threshold: float = 0.6,
) -> str:
    """LLM 補正用のプロンプトを構築する。

    Args:
        chords: コードセグメントの辞書リスト
        key: 検出キー
        scale: スケール
        bpm: テンポ
        lyrics_text: 歌詞テキスト（任意）
        confidence_threshold: 修正対象とする確信度閾値

    Returns:
        Claude API に送信するプロンプト文字列
    """
    # コード進行を簡潔にフォーマット
    chord_lines = []
    for i, c in enumerate(chords):
        marker = " ★" if c.get("confidence", 1.0) < confidence_threshold else ""
        chord_lines.append(
            f"  [{i}] {c['start_time']:.1f}s - {c['end_time']:.1f}s: "
            f"{c['chord']} (conf: {c.get('confidence', 0):.2f}){marker}"
        )
    chord_text = "\n".join(chord_lines)

    lyrics_section = ""
    if lyrics_text:
        lyrics_section = f"""
## 歌詞（参考）
{lyrics_text}
"""

    return f"""あなたは音楽理論と和声分析の専門家です。AIが検出したコード進行を検証・修正してください。

## 楽曲情報
- キー: {key} {scale}
- テンポ: {bpm:.1f} BPM

## AI検出コード進行
★マークは確信度が{confidence_threshold}以下のコードです。
{chord_text}
{lyrics_section}
## タスク
1. 音楽理論的に不自然なコード遷移を特定し、修正案を提示してください
2. ★マークの低確信度コードに代替候補を提案してください
3. 異名同音の統一（キー {key} {scale} に基づくフラット/シャープ表記）
4. 楽曲構造のセグメント推定（Intro/Verse/Chorus/Bridge/Outro）

## 重要な制約
- 高確信度（{confidence_threshold}以上）のコードは基本的に変更しないでください
- 修正は音楽理論的に根拠のあるもののみ行ってください
- 推測でコードを変更しないでください

## 出力形式（JSON のみ、説明文不要）
{{
  "corrections": [
    {{"index": 0, "original": "Cdim", "corrected": "C", "reason": "理由"}},
  ],
  "structure": [
    {{"label": "Intro", "start_time": 0.0, "end_time": 8.5}},
    {{"label": "Verse", "start_time": 8.5, "end_time": 32.0}}
  ]
}}

修正が不要な場合は corrections を空配列にしてください。"""


async def correct_chord_progression(
    chords: list[dict],
    key: str,
    scale: str,
    bpm: float,
    lyrics_text: str | None = None,
    confidence_threshold: float | None = None,
) -> LLMCorrectionResult:
    """Claude API でコード進行を検証・修正する。

    確信度が閾値以下のセグメントのみ修正対象とする。
    楽曲構造（Intro/Verse/Chorus/Bridge/Outro）も推定する。

    Args:
        chords: ChordSegment の辞書表現リスト
        key: 検出キー
        scale: スケール
        bpm: テンポ
        lyrics_text: 歌詞テキスト（任意）
        confidence_threshold: 修正対象確信度閾値（None で設定値使用）

    Returns:
        LLM 補正結果
    """
    settings = get_settings()

    if not settings.anthropic_api_key:
        logger.warning("Anthropic API キーが設定されていません。LLM 補正をスキップします。")
        return LLMCorrectionResult(
            corrected_chords=chords,
            structure=[],
            corrections_count=0,
        )

    if confidence_threshold is None:
        confidence_threshold = settings.llm_correction_confidence_threshold

    prompt = _build_correction_prompt(
        chords, key, scale, bpm, lyrics_text, confidence_threshold
    )

    try:
        import anthropic

        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)

        message = await client.messages.create(
            model=settings.anthropic_model,
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )

        # レスポンスから JSON を抽出
        response_text = message.content[0].text
        result = _parse_llm_response(response_text, chords)
        return result

    except Exception:
        logger.exception("LLM 補正中にエラーが発生しました")
        return LLMCorrectionResult(
            corrected_chords=chords,
            structure=[],
            corrections_count=0,
        )


def _parse_llm_response(
    response_text: str,
    original_chords: list[dict],
) -> LLMCorrectionResult:
    """LLM レスポンスを解析して補正結果を構築する。

    Args:
        response_text: Claude API からのレスポンステキスト
        original_chords: 元のコードリスト

    Returns:
        解析済みの LLM 補正結果
    """
    # JSON ブロックを抽出
    json_text = response_text
    if "```json" in response_text:
        json_text = response_text.split("```json")[1].split("```")[0]
    elif "```" in response_text:
        json_text = response_text.split("```")[1].split("```")[0]

    try:
        data = json.loads(json_text.strip())
    except json.JSONDecodeError:
        logger.warning("LLM レスポンスの JSON パースに失敗しました")
        return LLMCorrectionResult(
            corrected_chords=original_chords,
            structure=[],
            corrections_count=0,
        )

    # コード修正を適用
    corrected = [c.copy() for c in original_chords]
    corrections_detail: list[CorrectionDetail] = []

    for correction in data.get("corrections", []):
        idx = correction.get("index")
        if idx is not None and 0 <= idx < len(corrected):
            original = corrected[idx]["chord"]
            new_chord = correction.get("corrected", original)
            corrected[idx]["chord"] = new_chord

            corrections_detail.append(
                CorrectionDetail(
                    index=idx,
                    original_chord=original,
                    corrected_chord=new_chord,
                    start_time=corrected[idx].get("start_time", 0.0),
                    reason=correction.get("reason", ""),
                )
            )

    # 楽曲構造を解析
    structure: list[StructureSegment] = []
    for seg in data.get("structure", []):
        structure.append(
            StructureSegment(
                label=seg.get("label", "Unknown"),
                start_time=seg.get("start_time", 0.0),
                end_time=seg.get("end_time", 0.0),
            )
        )

    return LLMCorrectionResult(
        corrected_chords=corrected,
        structure=structure,
        corrections_count=len(corrections_detail),
        corrections_detail=corrections_detail,
    )
