import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  PAGE_BOTTOM_PADDING,
  PAGE_HORIZONTAL_PADDING,
} from "../../theme/layoutMetrics";
import { getRuntimeColors } from "../../theme/runtimeColors";
import {
  getSessionCards,
  type SessionCard,
  type SessionLevel,
} from "../../utils/lessonData";

const SESSION_SIZE = 20;
const STAGE_PAIR_COUNT = 10;

type MatchTile = {
  tileId: string;
  pairId: number;
  text: string;
  revealed: boolean;
  removed: boolean;
  justMatched: boolean;
};

type Params = {
  lesson?: string;
  level?: SessionLevel;
  mode?: "flashcard" | "learn" | "game" | "quiz";
};

type GameTileProps = {
  tile: MatchTile;
  isDark: boolean;
  onPress: () => void;
};

function GameTile({ tile, isDark, onPress }: GameTileProps) {
  const rotateY = useSharedValue(tile.revealed ? 180 : 0);

  useEffect(() => {
    rotateY.value = withTiming(tile.revealed ? 180 : 0, { duration: 220 });
  }, [rotateY, tile.revealed]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${rotateY.value}deg` }],
    opacity: interpolate(rotateY.value, [0, 90, 180], [1, 0, 0], "clamp"),
    backfaceVisibility: "hidden" as const,
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${rotateY.value - 180}deg` }],
    opacity: interpolate(rotateY.value, [0, 90, 180], [0, 0, 1], "clamp"),
    backfaceVisibility: "hidden" as const,
  }));

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
          borderColor: tile.justMatched
            ? "#22c55e"
            : tile.revealed
              ? isDark
                ? "rgba(0,217,224,0.58)"
                : "rgba(0,140,150,0.45)"
              : "rgba(128,128,128,0.25)",
        },
      ]}
    >
      <Animated.View style={[styles.cardFace, frontStyle]}>
        <Text className="text-lg font-bold text-foreground">?</Text>
      </Animated.View>
      <Animated.View style={[styles.cardFace, backStyle]}>
        <Text className="text-center text-xs font-semibold text-muted-foreground">
          {tile.text}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function GameSessionScreen() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  const params = useLocalSearchParams<Params>();
  const lesson = params.lesson ?? "1";
  const level = params.level ?? "N5";
  const lessonNumber = Number.parseInt(lesson, 10) || 1;

  const [sourceCards, setSourceCards] = useState<SessionCard[]>([]);
  const [stageIndex, setStageIndex] = useState(0);
  const [tiles, setTiles] = useState<MatchTile[]>([]);
  const [selectedTileIds, setSelectedTileIds] = useState<string[]>([]);
  const [isCheckingPair, setIsCheckingPair] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [foundCards, setFoundCards] = useState<SessionCard[]>([]);
  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalPairs = Math.min(SESSION_SIZE, sourceCards.length);
  const totalStages = Math.max(1, Math.ceil(totalPairs / STAGE_PAIR_COUNT));

  const shuffleArray = <T,>(items: T[]): T[] => {
    const copy = [...items];

    for (let index = copy.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      const temp = copy[index];
      copy[index] = copy[randomIndex];
      copy[randomIndex] = temp;
    }

    return copy;
  };

  const buildStageTiles = (cards: SessionCard[]) => {
    const nextTiles: MatchTile[] = cards.flatMap((card) => {
      const frontText = card.kanji || card.kana;
      const meaningText = card.meaning;

      return [
        {
          tileId: `${card.id}-kanji`,
          pairId: card.id,
          text: frontText,
          revealed: false,
          removed: false,
          justMatched: false,
        },
        {
          tileId: `${card.id}-meaning`,
          pairId: card.id,
          text: meaningText,
          revealed: false,
          removed: false,
          justMatched: false,
        },
      ];
    });

    setTiles(shuffleArray(nextTiles));
    setSelectedTileIds([]);
    setIsCheckingPair(false);
  };

  useEffect(() => {
    let isMounted = true;
    setCompleted(false);
    setStageIndex(0);
    setTiles([]);
    setSelectedTileIds([]);
    setIsCheckingPair(false);
    setFoundCards([]);

    getSessionCards(level, lessonNumber)
      .then((rows) => {
        if (isMounted) {
          setSourceCards(rows.slice(0, SESSION_SIZE));
        }
      })
      .catch(() => {
        if (isMounted) {
          setSourceCards([]);
        }
      });

    return () => {
      isMounted = false;
      if (checkTimerRef.current) {
        clearTimeout(checkTimerRef.current);
      }
    };
  }, [level, lessonNumber]);

  useEffect(() => {
    const start = stageIndex * STAGE_PAIR_COUNT;
    const end = start + STAGE_PAIR_COUNT;
    const stageCards = sourceCards.slice(start, end);

    if (stageCards.length === 0) {
      setTiles([]);
      return;
    }

    buildStageTiles(stageCards);
  }, [sourceCards, stageIndex]);

  const stageMatchedPairs = useMemo(
    () =>
      new Set(tiles.filter((tile) => tile.removed).map((tile) => tile.pairId))
        .size,
    [tiles],
  );

  const stageProgressPercent =
    tiles.length === 0
      ? 0
      : Math.round((stageMatchedPairs / (tiles.length / 2)) * 100);

  const overallMatchedPairs = stageIndex * STAGE_PAIR_COUNT + stageMatchedPairs;
  const overallProgressPercent =
    totalPairs === 0 ? 0 : Math.round((overallMatchedPairs / totalPairs) * 100);

  useEffect(() => {
    if (tiles.length === 0 || isCheckingPair) {
      return;
    }

    const pairCount = tiles.length / 2;
    if (stageMatchedPairs !== pairCount) {
      return;
    }

    const hasNextStage = stageIndex + 1 < totalStages;
    if (hasNextStage) {
      setStageIndex((prev) => prev + 1);
      return;
    }

    setCompleted(true);
  }, [isCheckingPair, stageIndex, stageMatchedPairs, tiles, totalStages]);

  const handleTilePress = (tileId: string) => {
    if (isCheckingPair || completed) {
      return;
    }

    const tapped = tiles.find((tile) => tile.tileId === tileId);
    if (!tapped || tapped.revealed || tapped.removed) {
      return;
    }

    const currentSelection = selectedTileIds;
    const nextSelection = [...currentSelection, tileId];

    setTiles((prev) =>
      prev.map((tile) =>
        tile.tileId === tileId ? { ...tile, revealed: true } : tile,
      ),
    );
    setSelectedTileIds(nextSelection);

    if (nextSelection.length < 2) {
      return;
    }

    setIsCheckingPair(true);

    const [firstId, secondId] = nextSelection;
    const firstTile = tiles.find((tile) => tile.tileId === firstId);
    const secondTile = tiles.find((tile) => tile.tileId === secondId);
    const isMatch =
      !!firstTile && !!secondTile && firstTile.pairId === secondTile.pairId;

    if (isMatch && firstTile) {
      const matchedCard = sourceCards.find(
        (card) => card.id === firstTile.pairId,
      );
      if (matchedCard) {
        setFoundCards((prev) => {
          if (prev.some((card) => card.id === matchedCard.id)) {
            return prev;
          }
          return [...prev, matchedCard];
        });
      }
    }

    if (checkTimerRef.current) {
      clearTimeout(checkTimerRef.current);
    }

    if (isMatch) {
      setTiles((prev) =>
        prev.map((tile) => {
          if (tile.tileId !== firstId && tile.tileId !== secondId) {
            return tile;
          }
          return { ...tile, justMatched: true };
        }),
      );
    }

    checkTimerRef.current = setTimeout(() => {
      setTiles((prev) =>
        prev.map((tile) => {
          if (tile.tileId !== firstId && tile.tileId !== secondId) {
            return tile;
          }

          if (isMatch) {
            return {
              ...tile,
              removed: true,
              revealed: false,
              justMatched: false,
            };
          }

          return { ...tile, revealed: false, justMatched: false };
        }),
      );
      setSelectedTileIds([]);
      setIsCheckingPair(false);
    }, 420);
  };

  return (
    <View className="flex-1 bg-background">
      <View
        style={{
          flex: 1,
          paddingTop: top + 10,
          paddingHorizontal: PAGE_HORIZONTAL_PADDING,
          paddingBottom: PAGE_BOTTOM_PADDING + 24,
        }}
      >
        <View className="mb-5 flex-row items-center justify-between">
          <Pressable
            style={{
              width: 40,
              height: 40,
              alignItems: "flex-start",
              justifyContent: "center",
            }}
            onPress={() => router.back()}
          >
            <MaterialIcons
              name="arrow-back-ios"
              size={22}
              color={colors.iconMuted}
            />
          </Pressable>

          <Text className="text-sm font-semibold uppercase tracking-[1px] text-foreground">
            {level} · Set {lesson} · Game
          </Text>

          <View style={{ width: 40, height: 40 }} />
        </View>

        <View className="mb-4">
          <Text className="text-center text-sm font-semibold text-foreground">
            Stage {Math.min(stageIndex + 1, totalStages)} / {totalStages} · 10
            Хос
          </Text>
          <View className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <View
              className="h-full rounded-full"
              style={{
                width: `${stageProgressPercent}%` as `${number}%`,
                backgroundColor: colors.accent,
              }}
            />
          </View>
          <Text className="mt-2 text-center text-xs font-semibold text-muted-foreground">
            Нийт гүйцэтгэл: {overallProgressPercent}%
          </Text>
        </View>

        {sourceCards.length === 0 ? (
          <View className="flex-1 items-center justify-center rounded-[32px] border border-border bg-card px-8 py-10">
            <Text className="text-center text-base font-semibold text-muted-foreground">
              Энэ lesson-д game үүсгэх хангалттай карт алга байна.
            </Text>
          </View>
        ) : completed ? (
          <View className="flex-1 items-center justify-center rounded-[32px] border border-border bg-card px-8 py-10">
            <Text className="text-center text-2xl font-bold text-foreground">
              Баяр хүргэе
            </Text>
            <Text className="mt-2 text-center text-sm text-muted-foreground">
              2 үе шатны match game-ийг амжилттай дуусгалаа.
            </Text>
            <Pressable
              className="mt-6 h-11 items-center justify-center rounded-xl px-6"
              style={{ backgroundColor: colors.accent }}
              onPress={() => router.back()}
            >
              <Text className="text-sm font-bold" style={{ color: "#021218" }}>
                Дуусгах
              </Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.grid}>
              {tiles.map((tile) => {
                if (tile.removed) {
                  return (
                    <View key={tile.tileId} style={styles.gridCell}>
                      <View style={[styles.card, styles.removedCard]} />
                    </View>
                  );
                }

                return (
                  <View key={tile.tileId} style={styles.gridCell}>
                    <GameTile
                      tile={tile}
                      isDark={colorScheme === "dark"}
                      onPress={() => handleTilePress(tile.tileId)}
                    />
                  </View>
                );
              })}
            </View>

            <View className="mt-4 rounded-2xl border border-border bg-card p-3">
              <Text className="text-sm font-semibold text-foreground">
                Олсон үгнүүд
              </Text>
              {foundCards.length === 0 ? (
                <Text className="mt-2 text-xs text-muted-foreground">
                  Одоогоор match хийгдээгүй байна.
                </Text>
              ) : (
                <View style={styles.foundList}>
                  {foundCards.map((card) => (
                    <View key={`found-${card.id}`} style={styles.foundChip}>
                      <Text className="text-xs font-semibold text-foreground">
                        {card.kanji || card.kana}
                      </Text>
                      <Text className="text-[10px] text-muted-foreground">
                        {card.meaning}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 8,
  },
  gridCell: {
    width: "20%",
    paddingHorizontal: 3,
    marginBottom: 8,
  },
  card: {
    aspectRatio: 4 / 5,
    borderRadius: 16,
    borderWidth: 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  cardFace: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  removedCard: {
    borderWidth: 0,
    backgroundColor: "transparent",
  },
  foundList: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  foundChip: {
    borderWidth: 1,
    borderColor: "rgba(128,128,128,0.28)",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
});
