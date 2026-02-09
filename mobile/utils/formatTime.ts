/** 秒数を mm:ss 形式にフォーマットする */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/** 秒数を h:mm:ss 形式にフォーマットする（1時間以上の場合） */
export function formatTimeLong(seconds: number): string {
  if (seconds < 3600) return formatTime(seconds);
  const hours = Math.floor(seconds / 3600);
  const remainder = seconds % 3600;
  return `${hours}:${formatTime(remainder)}`;
}

/** ISO 日時文字列を相対時間（「2分前」等）にフォーマットする */
export function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const seconds = Math.floor(diff / 1000);

  if (seconds < 60) return "たった今";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}分前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}時間前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}日前`;
  const months = Math.floor(days / 30);
  return `${months}ヶ月前`;
}
