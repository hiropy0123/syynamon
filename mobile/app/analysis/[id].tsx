import { useEffect, useState, useMemo } from "react";
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import * as Haptics from "expo-haptics";

import { Text, View } from "@/components/Themed";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { getChordColorKey } from "@/constants/music";
import { getFullAnalysis, toggleFavorite } from "@/db/queries";
import { formatTime } from "@/utils/formatTime";
import type { AnalysisResult, ChordSegment } from "@/types";

export default function AnalysisDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme() ?? "light";
  const colors = Colors[colorScheme];
  const db = useSQLiteContext();

  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [activeTab, setActiveTab] = useState<"chords" | "lyrics" | "sync">(
    "chords"
  );

  useEffect(() => {
    if (!id) return;
    getFullAnalysis(db, id).then((data) => {
      setResult(data);
      setLoading(false);
    });
  }, [db, id]);

  const handleToggleFavorite = async () => {
    if (!id) return;
    const newValue = await toggleFavorite(db, id);
    setIsFavorite(newValue);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!result) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: colors.textSecondary }}>
          解析結果が見つかりません
        </Text>
      </View>
    );
  }

  const { metadata, chords, confidence } = result;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* メタ情報 */}
      <View style={[styles.metaCard, { backgroundColor: colors.surface }]}>
        <View style={styles.metaHeader}>
          <View style={{ flex: 1, backgroundColor: "transparent" }}>
            <Text
              style={[styles.filename, { color: colors.text }]}
              numberOfLines={1}
            >
              {metadata.filename}
            </Text>
            <Text style={[styles.duration, { color: colors.textSecondary }]}>
              {formatTime(metadata.duration_seconds)}
            </Text>
          </View>
          <TouchableOpacity onPress={handleToggleFavorite}>
            <FontAwesome
              name={isFavorite ? "star" : "star-o"}
              size={24}
              color={isFavorite ? colors.warning : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.metaGrid}>
          <MetaBadge label="Key" value={`${metadata.key} ${metadata.scale}`} colors={colors} />
          <MetaBadge label="BPM" value={String(Math.round(metadata.bpm))} colors={colors} />
          <MetaBadge
            label="Chords"
            value={String(chords.length)}
            colors={colors}
          />
          <MetaBadge
            label="Confidence"
            value={`${Math.round(confidence.overall * 100)}%`}
            colors={colors}
          />
        </View>
      </View>

      {/* タブ切替 */}
      <View style={styles.tabRow}>
        {(
          [
            { key: "chords", label: "コード進行", icon: "music" },
            { key: "lyrics", label: "歌詞", icon: "microphone" },
            { key: "sync", label: "同期", icon: "link" },
          ] as const
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && { backgroundColor: colors.primary },
            ]}
            onPress={() => setActiveTab(tab.key)}
          >
            <FontAwesome
              name={tab.icon}
              size={14}
              color={activeTab === tab.key ? "#fff" : colors.textSecondary}
            />
            <Text
              style={{
                color: activeTab === tab.key ? "#fff" : colors.textSecondary,
                fontSize: 13,
                fontWeight: "600",
              }}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* コード進行タブ */}
      {activeTab === "chords" && (
        <ChordProgressionView chords={chords} colors={colors} />
      )}

      {/* 歌詞タブ */}
      {activeTab === "lyrics" && (
        <LyricsView result={result} colors={colors} />
      )}

      {/* 同期タブ */}
      {activeTab === "sync" && (
        <SyncView result={result} colors={colors} />
      )}
    </ScrollView>
  );
}

/** メタ情報バッジ */
function MetaBadge({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: (typeof Colors)["light"];
}) {
  return (
    <View style={[metaBadgeStyles.container, { backgroundColor: colors.surfaceAlt }]}>
      <Text style={[metaBadgeStyles.label, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text style={[metaBadgeStyles.value, { color: colors.text }]}>
        {value}
      </Text>
    </View>
  );
}

const metaBadgeStyles = StyleSheet.create({
  container: { borderRadius: 8, padding: 10, flex: 1, alignItems: "center" },
  label: { fontSize: 11, fontWeight: "500" },
  value: { fontSize: 16, fontWeight: "700", marginTop: 2 },
});

/** コード進行表示 */
function ChordProgressionView({
  chords,
  colors,
}: {
  chords: ChordSegment[];
  colors: (typeof Colors)["light"];
}) {
  return (
    <View style={chordStyles.container}>
      {/* コードタイムライン（横並び） */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={chordStyles.timeline}>
          {chords.map((chord, i) => {
            const colorKey = getChordColorKey(chord.chord);
            const chordColor = colors.chord[colorKey];
            return (
              <View
                key={i}
                style={[
                  chordStyles.chordBlock,
                  {
                    backgroundColor: chordColor + "20",
                    borderColor: chordColor,
                  },
                ]}
              >
                <Text style={[chordStyles.chordName, { color: chordColor }]}>
                  {chord.chord}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* コード一覧テーブル */}
      <View style={chordStyles.table}>
        <View
          style={[chordStyles.tableHeader, { borderBottomColor: colors.border }]}
        >
          <Text style={[chordStyles.headerCell, { color: colors.textSecondary, flex: 1 }]}>
            Time
          </Text>
          <Text style={[chordStyles.headerCell, { color: colors.textSecondary, flex: 1 }]}>
            Chord
          </Text>
          <Text style={[chordStyles.headerCell, { color: colors.textSecondary, flex: 1 }]}>
            Confidence
          </Text>
        </View>
        {chords.map((chord, i) => {
          const colorKey = getChordColorKey(chord.chord);
          const chordColor = colors.chord[colorKey];
          return (
            <View
              key={i}
              style={[chordStyles.tableRow, { borderBottomColor: colors.border }]}
            >
              <Text style={[chordStyles.cell, { color: colors.textSecondary, flex: 1 }]}>
                {formatTime(chord.start_time)}
              </Text>
              <Text style={[chordStyles.cell, { color: chordColor, fontWeight: "600", flex: 1 }]}>
                {chord.chord}
              </Text>
              <View style={[chordStyles.confidenceBar, { flex: 1, backgroundColor: "transparent" }]}>
                <View
                  style={[
                    chordStyles.confidenceFill,
                    {
                      backgroundColor: chordColor,
                      width: `${chord.confidence * 100}%`,
                    },
                  ]}
                />
                <Text style={[chordStyles.confidenceText, { color: colors.textSecondary }]}>
                  {Math.round(chord.confidence * 100)}%
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const chordStyles = StyleSheet.create({
  container: { gap: 16 },
  timeline: { flexDirection: "row", gap: 4, paddingVertical: 8 },
  chordBlock: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 48,
    alignItems: "center",
  },
  chordName: { fontSize: 14, fontWeight: "700" },
  table: { gap: 0 },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 8,
    borderBottomWidth: 1,
    backgroundColor: "transparent",
  },
  headerCell: { fontSize: 12, fontWeight: "600" },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    backgroundColor: "transparent",
  },
  cell: { fontSize: 14 },
  confidenceBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  confidenceFill: { height: 4, borderRadius: 2 },
  confidenceText: { fontSize: 12 },
});

/** 歌詞表示 */
function LyricsView({
  result,
  colors,
}: {
  result: AnalysisResult;
  colors: (typeof Colors)["light"];
}) {
  if (!result.lyrics || result.lyrics.length === 0) {
    return (
      <View style={lyricsStyles.empty}>
        <FontAwesome name="microphone-slash" size={32} color={colors.textSecondary} />
        <Text style={{ color: colors.textSecondary, marginTop: 12 }}>
          歌詞データがありません
        </Text>
      </View>
    );
  }

  return (
    <View style={lyricsStyles.container}>
      {result.lyrics.map((seg, i) => (
        <View key={i} style={lyricsStyles.segment}>
          <Text style={[lyricsStyles.timestamp, { color: colors.primary }]}>
            {formatTime(seg.start_time)}
          </Text>
          <Text style={[lyricsStyles.text, { color: colors.text }]}>
            {seg.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const lyricsStyles = StyleSheet.create({
  container: { gap: 12 },
  empty: { alignItems: "center", paddingTop: 40 },
  segment: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  timestamp: { fontSize: 12, fontWeight: "600", width: 40, paddingTop: 2 },
  text: { fontSize: 15, flex: 1, lineHeight: 22 },
});

/** コード+歌詞同期表示 */
function SyncView({
  result,
  colors,
}: {
  result: AnalysisResult;
  colors: (typeof Colors)["light"];
}) {
  /** 各歌詞セグメントの時間帯に該当するコードを探す */
  const syncedData = useMemo(() => {
    if (!result.lyrics) return [];

    return result.lyrics.map((seg) => {
      const matchingChords = result.chords.filter(
        (c) => c.start_time < seg.end_time && c.end_time > seg.start_time
      );
      return { lyric: seg, chords: matchingChords };
    });
  }, [result]);

  if (syncedData.length === 0) {
    return (
      <View style={syncStyles.empty}>
        <FontAwesome name="chain-broken" size={32} color={colors.textSecondary} />
        <Text style={{ color: colors.textSecondary, marginTop: 12 }}>
          同期データがありません
        </Text>
      </View>
    );
  }

  return (
    <View style={syncStyles.container}>
      {syncedData.map((item, i) => (
        <View
          key={i}
          style={[syncStyles.row, { borderBottomColor: colors.border }]}
        >
          <Text style={[syncStyles.time, { color: colors.textSecondary }]}>
            {formatTime(item.lyric.start_time)}
          </Text>
          <View style={syncStyles.chordsCol}>
            {item.chords.map((c, j) => {
              const colorKey = getChordColorKey(c.chord);
              return (
                <Text
                  key={j}
                  style={[syncStyles.chordText, { color: colors.chord[colorKey] }]}
                >
                  {c.chord}
                </Text>
              );
            })}
          </View>
          <Text
            style={[syncStyles.lyricText, { color: colors.text }]}
            numberOfLines={2}
          >
            {item.lyric.text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const syncStyles = StyleSheet.create({
  container: { gap: 0 },
  empty: { alignItems: "center", paddingTop: 40 },
  row: {
    flexDirection: "row",
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
    alignItems: "flex-start",
    backgroundColor: "transparent",
  },
  time: { fontSize: 11, width: 36, paddingTop: 2 },
  chordsCol: {
    width: 60,
    gap: 2,
    backgroundColor: "transparent",
  },
  chordText: { fontSize: 13, fontWeight: "700" },
  lyricText: { fontSize: 14, flex: 1, lineHeight: 20 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16 },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  metaCard: { borderRadius: 16, padding: 16, gap: 16 },
  metaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  filename: { fontSize: 18, fontWeight: "700" },
  duration: { fontSize: 13, marginTop: 2 },
  metaGrid: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "transparent",
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "transparent",
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
});
