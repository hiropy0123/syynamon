/** Gemini API によるコード補正（Claude のフォールバック） */

import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import type { ChordSegment } from "@/types/chord";
import type { AnalysisMetadata } from "@/types/analysis";
import { CHORD_CORRECTION_PROMPT } from "./prompts";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const MODEL = process.env.LLM_GEMINI_MODEL || "gemini-2.5-pro";

/** Gemini でコード進行を補正する */
export async function correctChordProgressionGemini(
  chords: ChordSegment[],
  metadata: AnalysisMetadata
) {
  const model = genAI.getGenerativeModel({ model: MODEL });

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `${CHORD_CORRECTION_PROMPT}

キー: ${metadata.key} ${metadata.scale}
BPM: ${metadata.bpm}
拍子: ${metadata.time_signature}

コード進行:
${chords.map((c, i) => `${i}: [${c.start_time.toFixed(2)}s - ${c.end_time.toFixed(2)}s] ${c.chord} (確信度: ${c.confidence.toFixed(2)})`).join("\n")}`,
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          analysis_summary: { type: SchemaType.STRING },
          corrections: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                position: { type: SchemaType.INTEGER },
                original_chord: { type: SchemaType.STRING },
                suggested_chord: { type: SchemaType.STRING },
                confidence: { type: SchemaType.NUMBER },
                reasoning: { type: SchemaType.STRING },
                music_theory_rule: { type: SchemaType.STRING },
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
          overall_progression_quality: { type: SchemaType.NUMBER },
        },
        required: [
          "analysis_summary",
          "corrections",
          "overall_progression_quality",
        ],
      },
    },
  });

  return JSON.parse(result.response.text());
}
