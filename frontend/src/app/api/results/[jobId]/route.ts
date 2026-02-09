/** GET /api/results/[jobId] - バックエンドから解析結果を取得してプロキシ */

import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL = process.env.BACKEND_API_URL;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  if (!BACKEND_API_URL) {
    return NextResponse.json(
      { error: "BACKEND_API_URL が設定されていません" },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(`${BACKEND_API_URL}/api/results/${jobId}`, {
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      return NextResponse.json(
        { error: `バックエンドエラー: ${response.status}`, detail: errorBody },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[results] 結果取得エラー:", error);
    return NextResponse.json(
      {
        error: "解析結果の取得に失敗しました",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
