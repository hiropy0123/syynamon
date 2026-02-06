"""chord_templates モジュールのテスト。"""

import numpy as np

from utils.chord_templates import (
    CHORD_TEMPLATES,
    CHORD_TYPE_TEMPLATES,
    NOTE_NAMES,
    get_chord_names,
    get_template_matrix,
)


class TestChordTemplates:
    """コードテンプレートのテスト。"""

    def test_note_names_count(self) -> None:
        """12音が定義されていること。"""
        assert len(NOTE_NAMES) == 12

    def test_chord_type_count(self) -> None:
        """9種類のコードタイプが定義されていること。"""
        assert len(CHORD_TYPE_TEMPLATES) == 9

    def test_template_count(self) -> None:
        """12音 × 9タイプ = 108テンプレートが生成されること。"""
        assert len(CHORD_TEMPLATES) == 108

    def test_templates_are_normalized(self) -> None:
        """全テンプレートがL2正規化されていること。"""
        for name, template in CHORD_TEMPLATES.items():
            norm = np.linalg.norm(template)
            assert abs(norm - 1.0) < 1e-6, f"{name} の正規化が不正: {norm}"

    def test_c_major_template(self) -> None:
        """Cメジャーのテンプレートが正しいこと。"""
        c_major = CHORD_TEMPLATES["C"]
        # C, E, G の位置（インデックス 0, 4, 7）が非ゼロ
        assert c_major[0] > 0  # C
        assert c_major[4] > 0  # E
        assert c_major[7] > 0  # G

    def test_a_minor_template(self) -> None:
        """Aマイナーのテンプレートが正しいこと。"""
        a_minor = CHORD_TEMPLATES["Am"]
        # A, C, E の位置（インデックス 9, 0, 4）が非ゼロ
        assert a_minor[9] > 0  # A
        assert a_minor[0] > 0  # C
        assert a_minor[4] > 0  # E

    def test_get_chord_names(self) -> None:
        """コード名リストが108個返ること。"""
        names = get_chord_names()
        assert len(names) == 108
        assert "C" in names
        assert "Am" in names
        assert "F#dim" in names

    def test_get_template_matrix_shape(self) -> None:
        """テンプレート行列の形状が (108, 12) であること。"""
        names, matrix = get_template_matrix()
        assert len(names) == 108
        assert matrix.shape == (108, 12)

    def test_cosine_similarity_self_match(self) -> None:
        """自分自身との類似度が最大であること。"""
        names, matrix = get_template_matrix()
        # Cメジャーのテンプレートを使って類似度計算
        c_idx = names.index("C")
        similarities = matrix @ matrix[c_idx]
        best_idx = int(np.argmax(similarities))
        assert names[best_idx] == "C"
