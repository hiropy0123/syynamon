"""リアルタイム進捗 WebSocket エンドポイント。

WS /ws/progress/{job_id} — 解析ジョブの進捗をリアルタイムで配信する。
"""

import asyncio

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.workers.progress import get_progress

router = APIRouter()


@router.websocket("/ws/progress/{job_id}")
async def websocket_progress(websocket: WebSocket, job_id: str) -> None:
    """解析ジョブの進捗をリアルタイムで配信する。

    0.5 秒ごとに Redis から進捗を取得し、変更があればクライアントに送信する。
    進捗が 100% に達するか、クライアントが切断するまで継続する。

    Args:
        websocket: WebSocket 接続
        job_id: ジョブ ID
    """
    await websocket.accept()
    last_step = None

    try:
        while True:
            progress = get_progress(job_id)

            if progress and progress.get("step") != last_step:
                await websocket.send_json(progress)
                last_step = progress["step"]

                # 完了通知後に終了
                if progress.get("percent") == 100:
                    break

            await asyncio.sleep(0.5)
    except WebSocketDisconnect:
        pass
