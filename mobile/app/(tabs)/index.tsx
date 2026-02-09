import { useCallback, useEffect } from "react";
import {
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useRouter } from "expo-router";

import { Text, View } from "@/components/Themed";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { useAnalysis, useJobStatusPolling } from "@/features/analysis/useAnalysis";
import { useAnalysisHistory } from "@/features/analysis/useAnalysisHistory";
import { useAnalysisStore } from "@/stores/useAnalysisStore";
import { formatTime, formatRelativeTime } from "@/utils/formatTime";
import type { AudioFile } from "@/types";

export default function HomeScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const colors = Colors[colorScheme];
  const router = useRouter();

  const { startAnalysis, fetchAndSaveResult } = useAnalysis();
  const { activeJobId, uploadProgress, error } = useAnalysisStore();
  const store = useAnalysisStore();
  const { items: recentItems, refresh } = useAnalysisHistory();

  // ジョブステータスのポーリング
  const { data: jobStatus } = useJobStatusPolling(activeJobId);

  // 解析完了時に結果を取得・保存・遷移
  useEffect(() => {
    if (jobStatus?.status === "completed" && activeJobId) {
      fetchAndSaveResult(activeJobId).then((result) => {
        if (result) {
          store.reset();
          refresh();
          router.push(`/analysis/${result.id}`);
        }
      });
    }
    if (jobStatus?.status === "failed") {
      store.setError(jobStatus.error_message ?? "解析に失敗しました");
      store.setActiveJobId(null);
    }
    if (jobStatus?.progress) {
      store.setAnalysisProgress(jobStatus.progress);
    }
  }, [jobStatus]);

  /** ファイル選択 */
  const pickFile = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["audio/mpeg", "audio/wav", "audio/x-wav"],
        copyToCacheDirectory: true,
      });

      if (result.canceled || result.assets.length === 0) return;

      const asset = result.assets[0];
      const file: AudioFile = {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? "audio/mpeg",
        size: asset.size ?? 0,
      };

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await startAnalysis(file);
    } catch {
      Alert.alert("エラー", "ファイルの選択に失敗しました");
    }
  }, [startAnalysis]);

  const isProcessing = !!activeJobId;
  const progressPercent =
    store.analysisProgress?.percent ?? (uploadProgress < 100 ? uploadProgress : 0);
  const progressMessage =
    store.analysisProgress?.message ??
    (uploadProgress < 100 ? "アップロード中..." : "待機中...");

  return (
    <View style={styles.container}>
      {/* ファイル選択エリア */}
      <View style={[styles.pickerArea, { backgroundColor: colors.surface }]}>
        {isProcessing ? (
          <View style={styles.progressContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              {progressMessage}
            </Text>
            <View
              style={[styles.progressBar, { backgroundColor: colors.border }]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.primary,
                    width: `${progressPercent}%`,
                  },
                ]}
              />
            </View>
          </View>
        ) : (
          <TouchableOpacity onPress={pickFile} style={styles.pickerButton}>
            <FontAwesome name="music" size={40} color={colors.primary} />
            <Text style={[styles.pickerTitle, { color: colors.text }]}>
              音声ファイルを選択
            </Text>
            <Text style={[styles.pickerSubtitle, { color: colors.textSecondary }]}>
              MP3 / WAV（最大10分）
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* エラー表示 */}
      {error && (
        <View style={[styles.errorBanner, { backgroundColor: colors.error + "20" }]}>
          <Text style={{ color: colors.error }}>{error}</Text>
        </View>
      )}

      {/* 最近の解析 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        最近の解析
      </Text>
      <FlatList
        data={recentItems.slice(0, 5)}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.recentItem, { backgroundColor: colors.surface }]}
            onPress={() => router.push(`/analysis/${item.id}`)}
          >
            <View style={[styles.recentIcon, { backgroundColor: colors.primaryLight + "30" }]}>
              <FontAwesome name="music" size={18} color={colors.primary} />
            </View>
            <View style={styles.recentInfo}>
              <Text style={{ color: colors.text }} numberOfLines={1}>
                {item.file_name}
              </Text>
              <Text style={[styles.recentMeta, { color: colors.textSecondary }]}>
                {item.key} {item.scale} | {Math.round(item.bpm)} BPM |{" "}
                {formatTime(item.duration)}
              </Text>
            </View>
            <Text style={[styles.recentTime, { color: colors.textSecondary }]}>
              {formatRelativeTime(item.created_at)}
            </Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            まだ解析結果がありません
          </Text>
        }
        style={styles.recentList}
        contentContainerStyle={recentItems.length === 0 && styles.emptyContainer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  pickerArea: {
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 180,
    marginBottom: 24,
  },
  pickerButton: { alignItems: "center", gap: 12 },
  pickerTitle: { fontSize: 18, fontWeight: "600" },
  pickerSubtitle: { fontSize: 13 },
  progressContainer: { alignItems: "center", gap: 12, width: "100%" },
  progressText: { fontSize: 14 },
  progressBar: { height: 6, borderRadius: 3, width: "100%" },
  progressFill: { height: 6, borderRadius: 3 },
  errorBanner: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
  },
  recentList: { flex: 1 },
  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  recentIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  recentInfo: { flex: 1, gap: 2 },
  recentMeta: { fontSize: 12 },
  recentTime: { fontSize: 11 },
  emptyText: { textAlign: "center", fontSize: 14, marginTop: 32 },
  emptyContainer: { flex: 1, justifyContent: "center" },
});
