import axios from "axios";

// TODO: 環境変数から取得（EAS Build の env で設定）
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  headers: {
    Accept: "application/json",
  },
});

/** アップロード用（タイムアウト延長） */
export const uploadClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120_000,
  headers: {
    Accept: "application/json",
  },
});
