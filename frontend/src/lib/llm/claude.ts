/** Claude API によるコード補正 */

import Anthropic from "@anthropic-ai/sdk";
import type { ChordSegment } from "@/types/chord";
import type { AnalysisMetadata } from "@/types/analysis";
import {
  chordCorrectionSchema,
  enharmonicCorrectionSchema,
  structureSegmentationSchema,
} from "./schemas";
import {
  ENHARMONIC_PROMPT,
  CHORD_CORRECTION_PROMPT,
  STRUCTURE_PROMPT,
} from "./prompts";

const client = new Anthropic();
const MODEL = process.env.LLM_CLAUDE_MODEL || "claude-sonnet-4-5-20250929";

/** コード進行の異名同音を正規化する */
export async function correctEnharmonics(
  chords: ChordSegment[],
  metadata: AnalysisMetadata
) {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `${ENHARMONIC_PROMPT}

キー: ${metadata.key} ${metadata.scale}
BPM: ${metadata.bpm}

コード進行:
${chords.map((c, i) => `${i}: [${c.start_time.toFixed(2)}s] ${c.chord} (確信度: ${c.confidence.toFixed(2)})`).join("\n")}`,
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: enharmonicCorrectionSchema,
      },
    },
  });

  const block = response.content[0];
  return JSON.parse(block.type === "text" ? block.text : "{}");
}

/** コード進行をダイアトニック理論に基づいて補正する */
export async function correctChordProgression(
  chords: ChordSegment[],
  metadata: AnalysisMetadata
) {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `${CHORD_CORRECTION_PROMPT}

キー: ${metadata.key} ${metadata.scale}
BPM: ${metadata.bpm}
拍子: ${metadata.time_signature}

コード進行:
${chords.map((c, i) => `${i}: [${c.start_time.toFixed(2)}s - ${c.end_time.toFixed(2)}s] ${c.chord} (確信度: ${c.confidence.toFixed(2)})`).join("\n")}`,
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: chordCorrectionSchema,
      },
    },
  });

  const block = response.content[0];
  return JSON.parse(block.type === "text" ? block.text : "{}");
}

/** 楽曲構造を推定する */
export async function detectStructure(
  chords: ChordSegment[],
  metadata: AnalysisMetadata,
  duration: number
) {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `${STRUCTURE_PROMPT}

楽曲情報:
- キー: ${metadata.key} ${metadata.scale}
- BPM: ${metadata.bpm}
- 全体長: ${duration.toFixed(1)}秒

コード進行:
${chords.map((c, i) => `${i}: [${c.start_time.toFixed(2)}s - ${c.end_time.toFixed(2)}s] ${c.chord}`).join("\n")}`,
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: structureSegmentationSchema,
      },
    },
  });

  const block = response.content[0];
  return JSON.parse(block.type === "text" ? block.text : "{}");
}
