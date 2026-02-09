import { StyleSheet, Switch, TouchableOpacity, ScrollView } from "react-native";

import { Text, View } from "@/components/Themed";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { useSettingsStore } from "@/stores/useSettingsStore";

export default function SettingsScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const colors = Colors[colorScheme];
  const settings = useSettingsStore();

  const languageLabels: Record<string, string> = {
    auto: "自動検出",
    ja: "日本語",
    en: "English",
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* 解析設定 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        解析設定
      </Text>
      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.label, { color: colors.text }]}>
          コードタイプフィルター
        </Text>
        <SettingRow
          label="Major / Minor"
          value={settings.chordFilters.majorMinor}
          onToggle={(v) => settings.setChordFilter("majorMinor", v)}
          colors={colors}
        />
        <SettingRow
          label="7th"
          value={settings.chordFilters.seventh}
          onToggle={(v) => settings.setChordFilter("seventh", v)}
          colors={colors}
        />
        <SettingRow
          label="dim / aug"
          value={settings.chordFilters.dimAug}
          onToggle={(v) => settings.setChordFilter("dimAug", v)}
          colors={colors}
        />
        <SettingRow
          label="sus"
          value={settings.chordFilters.sus}
          onToggle={(v) => settings.setChordFilter("sus", v)}
          colors={colors}
        />
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>
            信頼度しきい値
          </Text>
          <Text style={[styles.value, { color: colors.primary }]}>
            {settings.confidenceThreshold.toFixed(1)}
          </Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <SettingRow
          label="歌詞文字起こし"
          value={settings.enableLyrics}
          onToggle={settings.setEnableLyrics}
          colors={colors}
        />
        <SettingRow
          label="ボーカル分離"
          value={settings.useVocalSeparation}
          onToggle={settings.setUseVocalSeparation}
          colors={colors}
        />
        <SettingRow
          label="LLM 補正"
          value={settings.enableLlmCorrection}
          onToggle={settings.setEnableLlmCorrection}
          colors={colors}
        />
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.label, { color: colors.text, marginBottom: 8 }]}>
          言語
        </Text>
        <View style={styles.languageRow}>
          {(["auto", "ja", "en"] as const).map((lang) => (
            <TouchableOpacity
              key={lang}
              style={[
                styles.languageButton,
                settings.lyricsLanguage === lang && {
                  backgroundColor: colors.primary,
                },
              ]}
              onPress={() => settings.setLyricsLanguage(lang)}
            >
              <Text
                style={{
                  color:
                    settings.lyricsLanguage === lang
                      ? "#fff"
                      : colors.textSecondary,
                  fontSize: 13,
                  fontWeight: "600",
                }}
              >
                {languageLabels[lang]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* アプリ情報 */}
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
        アプリ情報
      </Text>
      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>
            バージョン
          </Text>
          <Text style={[styles.value, { color: colors.textSecondary }]}>
            0.1.0
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

function SettingRow({
  label,
  value,
  onToggle,
  colors,
}: {
  label: string;
  value: boolean;
  onToggle: (value: boolean) => void;
  colors: { text: string; textSecondary: string; border: string; primary: string };
}) {
  return (
    <View style={[settingRowStyles.row, { backgroundColor: "transparent" }]}>
      <Text style={[settingRowStyles.label, { color: colors.text }]}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.border, true: colors.primary }}
      />
    </View>
  );
}

const settingRowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
  },
  label: { fontSize: 15 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 8 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 4,
  },
  section: {
    borderRadius: 12,
    padding: 16,
    gap: 4,
  },
  label: { fontSize: 15, fontWeight: "500" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  value: { fontSize: 15, fontWeight: "600" },
  languageRow: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "transparent",
  },
  languageButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
});
