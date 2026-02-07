"""LLM サービスのテスト。"""

import json
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.services.llm_service import (
    LLMCorrectionResult,
    _build_correction_prompt,
    _parse_llm_response,
    correct_chord_progression,
)


class TestBuildCorrectionPrompt:
    """プロンプト構築のテスト。"""

    def test_basic_prompt(self):
        chords = [
            {"chord": "C", "start_time": 0.0, "end_time": 2.0, "confidence": 0.9},
            {"chord": "Am", "start_time": 2.0, "end_time": 4.0, "confidence": 0.4},
        ]
        prompt = _build_correction_prompt(chords, "C", "major", 120.0)

        assert "C major" in prompt
        assert "120.0 BPM" in prompt
        assert "★" in prompt  # 低確信度マーカー

    def test_with_lyrics(self):
        chords = [
            {"chord": "C", "start_time": 0.0, "end_time": 2.0, "confidence": 0.9},
        ]
        prompt = _build_correction_prompt(
            chords, "C", "major", 120.0, lyrics_text="テスト歌詞"
        )
        assert "テスト歌詞" in prompt


class TestParseLLMResponse:
    """LLM レスポンス解析のテスト。"""

    def test_valid_response(self):
        original = [
            {"chord": "Cdim", "start_time": 0.0, "end_time": 2.0, "confidence": 0.3},
            {"chord": "Am", "start_time": 2.0, "end_time": 4.0, "confidence": 0.9},
        ]
        response = json.dumps({
            "corrections": [
                {"index": 0, "original": "Cdim", "corrected": "C", "reason": "テスト"}
            ],
            "structure": [
                {"label": "Verse", "start_time": 0.0, "end_time": 4.0}
            ],
        })

        result = _parse_llm_response(response, original)

        assert result.corrections_count == 1
        assert result.corrected_chords[0]["chord"] == "C"
        assert result.corrected_chords[1]["chord"] == "Am"
        assert len(result.structure) == 1
        assert result.structure[0].label == "Verse"

    def test_invalid_json(self):
        original = [{"chord": "C", "start_time": 0.0, "end_time": 2.0, "confidence": 0.9}]
        result = _parse_llm_response("invalid json", original)

        assert result.corrections_count == 0
        assert result.corrected_chords == original

    def test_no_corrections(self):
        original = [{"chord": "C", "start_time": 0.0, "end_time": 2.0, "confidence": 0.9}]
        response = json.dumps({"corrections": [], "structure": []})

        result = _parse_llm_response(response, original)
        assert result.corrections_count == 0

    def test_json_in_code_block(self):
        original = [
            {"chord": "C", "start_time": 0.0, "end_time": 2.0, "confidence": 0.3},
        ]
        response = '```json\n{"corrections": [{"index": 0, "original": "C", "corrected": "Cm", "reason": "マイナー"}], "structure": []}\n```'

        result = _parse_llm_response(response, original)
        assert result.corrections_count == 1
        assert result.corrected_chords[0]["chord"] == "Cm"


class TestCorrectChordProgression:
    """Claude API 補正のテスト。"""

    @pytest.mark.asyncio
    async def test_no_api_key(self):
        """API キーが設定されていない場合はスキップ。"""
        chords = [{"chord": "C", "start_time": 0.0, "end_time": 2.0, "confidence": 0.9}]

        with patch("app.services.llm_service.get_settings") as mock_settings:
            mock_settings.return_value = MagicMock(
                anthropic_api_key="",
                llm_correction_confidence_threshold=0.6,
            )
            result = await correct_chord_progression(chords, "C", "major", 120.0)

        assert result.corrections_count == 0
        assert result.corrected_chords == chords
