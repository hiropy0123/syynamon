/** GET /api/status/[jobId] - WebSocket → SSE ブリッジで進捗をストリーミング */

import { NextRequest } from "next/server";

const BACKEND_API_URL = process.env.BACKEND_API_URL;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  if (!BACKEND_API_URL) {
    return new Response(
      `data: ${JSON.stringify({ error: "BACKEND_API_URL が設定されていません" })}\n\n`,
      {
        status: 500,
        headers: { "Content-Type": "text/event-stream" },
      }
    );
  }

  // HTTP URL を WebSocket URL に変換
  const wsUrl = BACKEND_API_URL.replace(/^http/, "ws");

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      let ws: WebSocket | null = null;

      /** SSE フォーマットでデータを送信 */
      function sendSSE(data: string) {
        try {
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        } catch {
          // ストリームが既にクローズされている場合は無視
        }
      }

      try {
        ws = new WebSocket(`${wsUrl}/ws/progress/${jobId}`);

        ws.onopen = () => {
          sendSSE(
            JSON.stringify({
              status: "queued",
              progress: 0,
              current_step: "接続完了",
            })
          );
        };

        ws.onmessage = (event) => {
          // バックエンドからの進捗メッセージをそのまま SSE として転送
          sendSSE(typeof event.data === "string" ? event.data : JSON.stringify(event.data));

          // 完了またはエラーならストリームを閉じる
          try {
            const parsed = JSON.parse(event.data);
            if (parsed.status === "completed" || parsed.status === "failed") {
              ws?.close();
              controller.close();
            }
          } catch {
            // JSON パース失敗は無視（そのまま転送済み）
          }
        };

        ws.onerror = () => {
          sendSSE(
            JSON.stringify({
              status: "failed",
              progress: 0,
              current_step: "WebSocket 接続エラー",
              error: "バックエンドへの接続に失敗しました",
            })
          );
          controller.close();
        };

        ws.onclose = () => {
          try {
            controller.close();
          } catch {
            // 既にクローズ済みの場合は無視
          }
        };
      } catch (error) {
        sendSSE(
          JSON.stringify({
            status: "failed",
            progress: 0,
            current_step: "接続エラー",
            error: error instanceof Error ? error.message : String(error),
          })
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
