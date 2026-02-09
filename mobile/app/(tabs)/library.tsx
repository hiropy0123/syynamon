import { useState, useCallback } from "react";
import {
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useRouter } from "expo-router";

import { Text, View } from "@/components/Themed";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { useAnalysisHistory } from "@/features/analysis/useAnalysisHistory";
import { formatTime } from "@/utils/formatTime";

export default function LibraryScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const colors = Colors[colorScheme];
  const router = useRouter();

  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const { items, loading, refresh, remove, toggleFavorite } =
    useAnalysisHistory(favoritesOnly);

  const handleDelete = useCallback(
    (id: string, name: string) => {
      Alert.alert("削除", `「${name}」を削除しますか？`, [
        { text: "キャンセル", style: "cancel" },
        {
          text: "削除",
          style: "destructive",
          onPress: () => remove(id),
        },
      ]);
    },
    [remove]
  );

  return (
    <View style={styles.container}>
      {/* フィルタータブ */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[
            styles.filterTab,
            !favoritesOnly && {
              backgroundColor: colors.primary,
            },
          ]}
          onPress={() => setFavoritesOnly(false)}
        >
          <Text
            style={{
              color: !favoritesOnly ? "#fff" : colors.textSecondary,
              fontWeight: "600",
              fontSize: 13,
            }}
          >
            全て
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterTab,
            favoritesOnly && {
              backgroundColor: colors.primary,
            },
          ]}
          onPress={() => setFavoritesOnly(true)}
        >
          <Text
            style={{
              color: favoritesOnly ? "#fff" : colors.textSecondary,
              fontWeight: "600",
              fontSize: 13,
            }}
          >
            お気に入り
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refresh} />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, { backgroundColor: colors.surface }]}
            onPress={() => router.push(`/analysis/${item.id}`)}
            onLongPress={() => handleDelete(item.id, item.file_name)}
          >
            <View style={styles.cardHeader}>
              <Text
                style={[styles.cardTitle, { color: colors.text }]}
                numberOfLines={1}
              >
                {item.file_name}
              </Text>
              <TouchableOpacity onPress={() => toggleFavorite(item.id)}>
                <FontAwesome
                  name={item.is_favorite ? "star" : "star-o"}
                  size={20}
                  color={item.is_favorite ? colors.warning : colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
            <View style={styles.cardMeta}>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {item.key} {item.scale}
              </Text>
              <Text style={[styles.metaDot, { color: colors.border }]}>|</Text>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {Math.round(item.bpm)} BPM
              </Text>
              <Text style={[styles.metaDot, { color: colors.border }]}>|</Text>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {item.chord_count} chords
              </Text>
              <Text style={[styles.metaDot, { color: colors.border }]}>|</Text>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {formatTime(item.duration)}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <FontAwesome
              name="book"
              size={48}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {favoritesOnly
                ? "お気に入りがありません"
                : "解析結果がありません"}
            </Text>
          </View>
        }
        contentContainerStyle={items.length === 0 && styles.emptyListContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  filterRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  cardTitle: { fontSize: 16, fontWeight: "600", flex: 1, marginRight: 8 },
  cardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "transparent",
  },
  metaText: { fontSize: 12 },
  metaDot: { fontSize: 12 },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingTop: 80,
  },
  emptyText: { fontSize: 15, textAlign: "center" },
  emptyListContent: { flex: 1 },
});
