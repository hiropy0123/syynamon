/** LLM 構造化出力スキーマ定義 */

export const enharmonicCorrectionSchema = {
  name: "enharmonic_correction",
  schema: {
    type: "object" as const,
    properties: {
      key: { type: "string" as const, description: "正規化後のキー表記" },
      corrections: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            position: { type: "integer" as const, description: "コードのインデックス" },
            original: { type: "string" as const, description: "元のコード名" },
            corrected: { type: "string" as const, description: "正規化後のコード名" },
            reason: { type: "string" as const, description: "変更理由" },
          },
          required: ["position", "original", "corrected", "reason"],
        },
      },
    },
    required: ["key", "corrections"],
  },
};

export const chordCorrectionSchema = {
  name: "chord_correction",
  schema: {
    type: "object" as const,
    properties: {
      analysis_summary: {
        type: "string" as const,
        description: "コード進行全体の分析サマリー",
      },
      corrections: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            position: { type: "integer" as const },
            original_chord: { type: "string" as const },
            suggested_chord: { type: "string" as const },
            confidence: { type: "number" as const },
            reasoning: { type: "string" as const },
            music_theory_rule: {
              type: "string" as const,
              enum: [
                "diatonic_substitution",
                "secondary_dominant_correction",
                "passing_chord_correction",
                "enharmonic_respelling",
                "voice_leading_correction",
                "common_progression_pattern",
                "tension_resolution",
                "other",
              ],
            },
            alternatives: {
              type: "array" as const,
              items: { type: "string" as const },
              description: "他の候補コード（確信度降順）",
            },
          },
          required: [
            "position",
            "original_chord",
            "suggested_chord",
            "confidence",
            "reasoning",
            "music_theory_rule",
          ],
        },
      },
      overall_progression_quality: {
        type: "number" as const,
        description: "進行全体の音楽理論的妥当性スコア",
      },
    },
    required: [
      "analysis_summary",
      "corrections",
      "overall_progression_quality",
    ],
  },
};

export const structureSegmentationSchema = {
  name: "structure_segmentation",
  schema: {
    type: "object" as const,
    properties: {
      segments: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            label: {
              type: "string" as const,
              enum: [
                "Intro",
                "Verse",
                "Pre-Chorus",
                "Chorus",
                "Post-Chorus",
                "Bridge",
                "Interlude",
                "Solo",
                "Outro",
                "Other",
              ],
            },
            section_number: {
              type: "integer" as const,
              description: "同一セクションの通し番号",
            },
            start_time: { type: "number" as const },
            end_time: { type: "number" as const },
            chord_pattern: {
              type: "string" as const,
              description: "代表的コード進行パターン",
            },
            confidence: { type: "number" as const },
          },
          required: [
            "label",
            "section_number",
            "start_time",
            "end_time",
            "confidence",
          ],
        },
      },
      form_summary: {
        type: "string" as const,
        description: "楽曲形式の要約",
      },
    },
    required: ["segments", "form_summary"],
  },
};
