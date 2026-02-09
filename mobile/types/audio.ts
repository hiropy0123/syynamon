/** 選択された音声ファイル情報 */
export interface AudioFile {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}

/** 再生状態 */
export interface PlaybackState {
  isPlaying: boolean;
  position: number;
  duration: number;
  isBuffering: boolean;
}
