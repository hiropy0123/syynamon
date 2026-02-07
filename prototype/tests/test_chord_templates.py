"""chord_templates モジュールのテスト。"""

import numpy as np

from utils.chord_templates import (
    CHORD_TEMPLATES,
    CHORD_TYPE_TEMPLATES,
    NOTE_NAMES,
    TENSION_CHORD_TYPE_TEMPLATES,
    TENSION_INTERVALS,
    TENSION_TEMPLATES,
    TENSION_TO_BASE,
    get_chord_names,
    get_template_matrix,
    get_tension_chord_names,
    get_tension_template_matrix,
)


class TestChordTemplates:
    """基本コードテンプレートのテスト。"""

    def test_note_names_count(self) -> None:
        """12音が定義されていること。"""
        assert len(NOTE_NAMES) == 12

    def test_chord_type_count(self) -> None:
        """13種類の基本コードタイプが定義されていること。"""
        assert len(CHORD_TYPE_TEMPLATES) == 13

    def test_template_count(self) -> None:
        """12音 × 13タイプ = 156テンプレートが生成されること。"""
        assert len(CHORD_TEMPLATES) == 156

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

    def test_m7b5_template(self) -> None:
        """Cm7b5（ハーフディミニッシュ）のテンプレートが正しいこと。"""
        cm7b5 = CHORD_TEMPLATES["Cm7b5"]
        # C-Eb-Gb-Bb = インデックス 0, 3, 6, 10
        assert cm7b5[0] > 0   # C
        assert cm7b5[3] > 0   # Eb
        assert cm7b5[6] > 0   # Gb
        assert cm7b5[10] > 0  # Bb

    def test_dim7_template(self) -> None:
        """Cdim7のテンプレートが正しいこと。"""
        cdim7 = CHORD_TEMPLATES["Cdim7"]
        # C-Eb-Gb-A = インデックス 0, 3, 6, 9
        assert cdim7[0] > 0  # C
        assert cdim7[3] > 0  # Eb
        assert cdim7[6] > 0  # Gb
        assert cdim7[9] > 0  # A (Bbb)

    def test_6th_template(self) -> None:
        """C6のテンプレートが正しいこと。"""
        c6 = CHORD_TEMPLATES["C6"]
        # C-E-G-A = インデックス 0, 4, 7, 9
        assert c6[0] > 0  # C
        assert c6[4] > 0  # E
        assert c6[7] > 0  # G
        assert c6[9] > 0  # A

    def test_get_chord_names(self) -> None:
        """基本コード名リストが156個返ること。"""
        names = get_chord_names()
        assert len(names) == 156
        assert "C" in names
        assert "Am" in names
        assert "F#dim" in names
        assert "Cm7b5" in names
        assert "Bdim7" in names

    def test_get_template_matrix_shape(self) -> None:
        """テンプレート行列の形状が (156, 12) であること。"""
        names, matrix = get_template_matrix()
        assert len(names) == 156
        assert matrix.shape == (156, 12)

    def test_cosine_similarity_self_match(self) -> None:
        """自分自身との類似度が最大であること。"""
        names, matrix = get_template_matrix()
        # Cメジャーのテンプレートを使って類似度計算
        c_idx = names.index("C")
        similarities = matrix @ matrix[c_idx]
        best_idx = int(np.argmax(similarities))
        assert names[best_idx] == "C"


class TestTensionTemplates:
    """テンションコードテンプレートのテスト。"""

    def test_tension_type_count(self) -> None:
        """13種類のテンションコードタイプが定義されていること。"""
        assert len(TENSION_CHORD_TYPE_TEMPLATES) == 13

    def test_tension_template_count(self) -> None:
        """12音 × 13タイプ = 156テンションテンプレートが生成されること。"""
        assert len(TENSION_TEMPLATES) == 156

    def test_tension_templates_are_normalized(self) -> None:
        """全テンションテンプレートがL2正規化されていること。"""
        for name, template in TENSION_TEMPLATES.items():
            norm = np.linalg.norm(template)
            assert abs(norm - 1.0) < 1e-6, f"{name} の正規化が不正: {norm}"

    def test_c_add9_template(self) -> None:
        """Cadd9のテンプレートが正しいこと（C-E-G + D）。"""
        cadd9 = TENSION_TEMPLATES["Cadd9"]
        # C=0, D=2, E=4, G=7 が非ゼロ
        assert cadd9[0] > 0  # C
        assert cadd9[2] > 0  # D (9th)
        assert cadd9[4] > 0  # E
        assert cadd9[7] > 0  # G

    def test_c9_template(self) -> None:
        """C9のテンプレートが正しいこと（C-E-G-Bb + D）。"""
        c9 = TENSION_TEMPLATES["C9"]
        assert c9[0] > 0   # C
        assert c9[2] > 0   # D (9th)
        assert c9[4] > 0   # E
        assert c9[7] > 0   # G
        assert c9[10] > 0  # Bb (7th)

    def test_c7b9_template(self) -> None:
        """C7b9のテンプレートが正しいこと（C-E-G-Bb + Db）。"""
        c7b9 = TENSION_TEMPLATES["C7b9"]
        assert c7b9[0] > 0   # C
        assert c7b9[1] > 0   # Db (b9th)
        assert c7b9[4] > 0   # E
        assert c7b9[7] > 0   # G
        assert c7b9[10] > 0  # Bb (7th)

    def test_tension_to_base_mapping(self) -> None:
        """テンション→基本コードマッピングが正しいこと。"""
        assert TENSION_TO_BASE["9"] == "7"
        assert TENSION_TO_BASE["m9"] == "m7"
        assert TENSION_TO_BASE["M9"] == "M7"
        assert TENSION_TO_BASE["add9"] == ""
        assert TENSION_TO_BASE["7b9"] == "7"
        assert TENSION_TO_BASE["13"] == "7"

    def test_tension_intervals(self) -> None:
        """テンション音程定義が正しいこと。"""
        assert TENSION_INTERVALS["add9"] == [2]    # M2 = 9th
        assert TENSION_INTERVALS["7b9"] == [1]     # m2 = b9th
        assert TENSION_INTERVALS["7#9"] == [3]     # A2 = #9th
        assert 5 in TENSION_INTERVALS["11"]        # P4 = 11th

    def test_get_tension_chord_names(self) -> None:
        """テンションコード名リストが156個返ること。"""
        names = get_tension_chord_names()
        assert len(names) == 156
        assert "Cadd9" in names
        assert "G9" in names
        assert "D7b9" in names

    def test_get_tension_template_matrix_shape(self) -> None:
        """テンションテンプレート行列の形状が (156, 12) であること。"""
        names, matrix = get_tension_template_matrix()
        assert len(names) == 156
        assert matrix.shape == (156, 12)
