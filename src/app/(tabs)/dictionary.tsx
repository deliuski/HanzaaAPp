import { MaterialIcons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "nativewind";
import { getRuntimeColors } from "../../theme/runtimeColors";
import {
  getStickyBlockHeight,
  PAGE_BOTTOM_PADDING,
  PAGE_HORIZONTAL_PADDING,
  STICKY_BOTTOM_GAP,
  STICKY_CONTENT_GAP,
} from "../../theme/layoutMetrics";

type DictionaryItem = {
  id: string;
  kana: string;
  kanji: string;
  meaning: string;
};

const ITEMS: DictionaryItem[] = [
  {
    id: "1",
    kana: "にほんしゅ",
    kanji: "日本酒",
    meaning: "саке (будааны архи)",
  },
  {
    id: "2",
    kana: "にほんじん",
    kanji: "日本人,ニッポン人",
    meaning: "Япон хүн",
  },
  { id: "3", kana: "にほんご", kanji: "日本語", meaning: "Япон хэл" },
  { id: "4", kana: "にほん", kanji: "日本", meaning: "Япон" },
  { id: "5", kana: "にほんかい", kanji: "日本海", meaning: "Япон тэнгис" },
  { id: "6", kana: "にほんちゃ", kanji: "日本茶", meaning: "Япон ногоон цай" },
  { id: "7", kana: "にほんまい", kanji: "日本米", meaning: "Япон будаа" },
];

const DictionaryScreen = () => {
  const { top } = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");
  const stickyBlockHeight = getStickyBlockHeight(top);
  const [query, setQuery] = useState("にほ");

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return ITEMS;
    }

    return ITEMS.filter(({ kana, kanji, meaning }) => {
      return (
        kana.toLowerCase().includes(normalized) ||
        kanji.toLowerCase().includes(normalized) ||
        meaning.toLowerCase().includes(normalized)
      );
    });
  }, [query]);

  return (
    <View className="flex-1 bg-background">
      <View
        className="absolute left-0 right-0 bg-background"
        style={{
          top: 0,
          height: stickyBlockHeight,
          justifyContent: "flex-end",
          paddingHorizontal: PAGE_HORIZONTAL_PADDING,
          paddingBottom: STICKY_BOTTOM_GAP,
          zIndex: 30,
          elevation: 12,
        }}
      >
        <View className="flex-row items-center rounded-2xl border border-border bg-card px-4 py-2.5">
          <MaterialIcons name="search" size={18} color={colors.iconMuted} />

          <TextInput
            value={query}
            onChangeText={setQuery}
            className="ml-3 flex-1 text-sm text-foreground"
            allowFontScaling={false}
            placeholder="Үг хайх"
            placeholderTextColor={colors.iconMuted}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {query.length > 0 ? (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <MaterialIcons name="cancel" size={20} color={colors.iconMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingTop: stickyBlockHeight + STICKY_CONTENT_GAP,
          paddingHorizontal: PAGE_HORIZONTAL_PADDING,
          paddingBottom: PAGE_BOTTOM_PADDING,
        }}
      >
        <View className="gap-5">
          {filteredItems.map((item) => (
            <View key={item.id}>
              <View className="mb-1 flex-row items-baseline gap-2">
                <Text
                  allowFontScaling={false}
                  className="text-xl font-bold text-foreground"
                >
                  {item.kana}
                </Text>
                <Text
                  allowFontScaling={false}
                  className="text-lg font-semibold"
                  style={{ color: colors.kanji }}
                >
                  [{item.kanji}]
                </Text>
              </View>

              <Text
                allowFontScaling={false}
                className="text-base leading-6 text-muted-foreground"
              >
                {item.meaning}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default DictionaryScreen;
