/** POST /api/llm/structure - LLM による楽曲構造推定 */

import { NextRequest, NextResponse } from "next/server";
import { detectStructure } from "@/lib/llm/claude";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { chords, metadata, duration } = body;

    if (!chords || !metadata || duration == null) {
      return NextResponse.json(
        { error: "chords, metadata, duration は必須です" },
        { status: 400 }
      );
    }

    if (typeof duration !== "number" || duration <= 0) {
      return NextResponse.json(
        { error: "duration は正の数値である必要があります" },
        { status: 400 }
      );
    }

    const result = await detectStructure(chords, metadata, duration);

    return NextResponse.json(result);
  } catch (error) {
    console.error("[llm/structure] 構造推定エラー:", error);
    return NextResponse.json(
      {
        error: "楽曲構造の推定に失敗しました",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
