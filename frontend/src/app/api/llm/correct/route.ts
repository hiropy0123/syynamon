/** POST /api/llm/correct - LLM によるコード進行の異名同音正規化 + 理論補正 */

import { NextRequest, NextResponse } from "next/server";
import {
  correctEnharmonics,
  correctChordProgression,
} from "@/lib/llm/claude";
import { correctChordProgressionGemini } from "@/lib/llm/gemini";
import type { LLMCorrectionRequest } from "@/types/api";

export async function POST(request: NextRequest) {
  try {
    const body: LLMCorrectionRequest = await request.json();
    const { chords, metadata, provider = "claude" } = body;

    if (!chords || !metadata) {
      return NextResponse.json(
        { error: "chords と metadata は必須です" },
        { status: 400 }
      );
    }

    let enharmonicResult: unknown = undefined;
    let correctionResult: unknown;
    let providerUsed: string = provider;

    if (provider === "claude") {
      try {
        // Step 1: 異名同音の正規化
        enharmonicResult = await correctEnharmonics(chords, metadata);

        // Step 2: コード進行の理論補正
        correctionResult = await correctChordProgression(chords, metadata);

        providerUsed = "claude";
      } catch (claudeError) {
        console.warn(
          "[llm/correct] Claude API エラー、Gemini にフォールバック:",
          claudeError
        );

        // Claude 失敗時は Gemini にフォールバック
        try {
          correctionResult = await correctChordProgressionGemini(
            chords,
            metadata
          );
          providerUsed = "gemini";
        } catch (geminiError) {
          console.error("[llm/correct] Gemini フォールバックも失敗:", geminiError);
          return NextResponse.json(
            {
              error: "LLM 補正に失敗しました（Claude / Gemini 両方失敗）",
              detail: {
                claude:
                  claudeError instanceof Error
                    ? claudeError.message
                    : String(claudeError),
                gemini:
                  geminiError instanceof Error
                    ? geminiError.message
                    : String(geminiError),
              },
            },
            { status: 502 }
          );
        }
      }
    } else {
      // Gemini が明示的に指定された場合
      try {
        correctionResult = await correctChordProgressionGemini(
          chords,
          metadata
        );
        providerUsed = "gemini";
      } catch (geminiError) {
        console.error("[llm/correct] Gemini API エラー:", geminiError);
        return NextResponse.json(
          {
            error: "Gemini による補正に失敗しました",
            detail:
              geminiError instanceof Error
                ? geminiError.message
                : String(geminiError),
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({
      enharmonic: enharmonicResult,
      correction: correctionResult,
      provider_used: providerUsed,
    });
  } catch (error) {
    console.error("[llm/correct] リクエスト処理エラー:", error);
    return NextResponse.json(
      {
        error: "LLM 補正リクエストの処理に失敗しました",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
