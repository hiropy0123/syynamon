/** POST /api/analyze - 音声ファイルをバックエンドに転送して解析ジョブを開始 */

import { NextRequest, NextResponse } from "next/server";

const BACKEND_API_URL = process.env.BACKEND_API_URL;

export async function POST(request: NextRequest) {
  if (!BACKEND_API_URL) {
    return NextResponse.json(
      { error: "BACKEND_API_URL が設定されていません" },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "音声ファイルが含まれていません" },
        { status: 400 }
      );
    }

    // バックエンドに FormData をそのまま転送
    const backendFormData = new FormData();
    backendFormData.append("file", file);

    // オプションが含まれていれば転送
    const options = formData.get("options");
    if (options) {
      backendFormData.append("options", options);
    }

    const response = await fetch(`${BACKEND_API_URL}/api/analyze`, {
      method: "POST",
      body: backendFormData,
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
    console.error("[analyze] 解析リクエスト転送エラー:", error);
    return NextResponse.json(
      {
        error: "解析リクエストの処理に失敗しました",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
