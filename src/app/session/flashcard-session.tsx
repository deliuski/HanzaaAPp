import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import {
  PAGE_BOTTOM_PADDING,
  PAGE_HORIZONTAL_PADDING,
} from "../../theme/layoutMetrics";
import { getRuntimeColors } from "../../theme/runtimeColors";
import { vibrateSelection } from "../../utils/haptics";
import {
  getSessionCards,
  saveLessonProgress,
  type SessionCard,
  type SessionLevel,
} from "../../utils/lessonData";
import { lessonEvents } from "../../utils/lessonEvents";

const SWIPE_THRESHOLD = 110;
const SESSION_SIZE = 20;

type SessionPhase = "main" | "summary" | "review" | "review-summary";

type WrongCardStat = {
  card: SessionCard;
  misses: number;
};

type AnswerRecord = {
  phase: "main" | "review";
  card: SessionCard;
  isKnown: boolean;
};

export default function FlashcardSessionScreen() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  const [cardIndex, setCardIndex] = useState(0);
  const [phase, setPhase] = useState<SessionPhase>("main");

  const [mainCards, setMainCards] = useState<SessionCard[]>([]);
  const [reviewCards, setReviewCards] = useState<SessionCard[]>([]);
  const [pendingReviewCards, setPendingReviewCards] = useState<SessionCard[]>(
    [],
  );
  const [answerHistory, setAnswerHistory] = useState<AnswerRecord[]>([]);

  const [mainCorrectCount, setMainCorrectCount] = useState(0);
  const [mainWrongCount, setMainWrongCount] = useState(0);
  const [reviewCorrectCount, setReviewCorrectCount] = useState(0);
  const [reviewWrongCount, setReviewWrongCount] = useState(0);

  const [wrongStats, setWrongStats] = useState<Record<string, WrongCardStat>>(
    {},
  );

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotateZ = useSharedValue(0);
  const flipAnim = useSharedValue(0);

  const params = useLocalSearchParams<{
    lesson?: string;
    mode?: "flashcard" | "learn" | "game" | "quiz";
    level?: SessionLevel;
  }>();

  const lesson = params.lesson ?? "1";
  const mode = params.mode ?? "flashcard";
  const level = params.level ?? "N5";
  const lessonNumber = Number.parseInt(lesson, 10) || 1;

  const activeCards = phase === "review" ? reviewCards : mainCards;
  const currentCard = activeCards[cardIndex];
  const currentCorrectCount =
    phase === "review" ? reviewCorrectCount : mainCorrectCount;
  const currentWrongCount =
    phase === "review" ? reviewWrongCount : mainWrongCount;

  const progressCurrent =
    activeCards.length === 0 ? 0 : Math.min(cardIndex + 1, activeCards.length);
  const progressPercent =
    activeCards.length === 0
      ? 0
      : Math.round((progressCurrent / activeCards.length) * 100);

  const phaseWrongEntries = useMemo(() => {
    const missesByCard = new Map<string, WrongCardStat>();
    for (const item of answerHistory) {
      if (item.isKnown) {
        continue;
      }
      const key = String(item.card.id);
      const existing = missesByCard.get(key);
      missesByCard.set(key, {
        card: item.card,
        misses: (existing?.misses ?? 0) + 1,
      });
    }
    return [...missesByCard.values()].sort((a, b) => b.misses - a.misses);
  }, [answerHistory]);

  const resetCardPosition = useCallback(() => {
    translateX.value = 0;
    translateY.value = 0;
    rotateZ.value = 0;
    flipAnim.value = 0;
  }, [flipAnim, rotateZ, translateX, translateY]);

  const addPendingReviewCard = useCallback((card: SessionCard) => {
    setPendingReviewCards((prev) => {
      if (prev.some((item) => item.id === card.id)) {
        return prev;
      }
      return [...prev, card];
    });
  }, []);

  const restartMainSession = useCallback(() => {
    setPhase("main");
    setCardIndex(0);
    setMainCorrectCount(0);
    setMainWrongCount(0);
    setReviewCorrectCount(0);
    setReviewWrongCount(0);
    setWrongStats({});
    setReviewCards([]);
    setPendingReviewCards([]);
    setAnswerHistory([]);
    resetCardPosition();
  }, [resetCardPosition]);

  const startReviewSession = useCallback(() => {
    const cardsToReview = [...pendingReviewCards];
    if (cardsToReview.length === 0) {
      return;
    }

    setReviewCards(cardsToReview);
    setPendingReviewCards([]);
    setPhase("review");
    setCardIndex(0);
    setReviewCorrectCount(0);
    setReviewWrongCount(0);
    setAnswerHistory([]);
    resetCardPosition();
  }, [pendingReviewCards, resetCardPosition]);

  useEffect(() => {
    let isMounted = true;

    setCardIndex(0);
    setPhase("main");
    setMainCorrectCount(0);
    setMainWrongCount(0);
    setReviewCorrectCount(0);
    setReviewWrongCount(0);
    setWrongStats({});
    setReviewCards([]);
    setPendingReviewCards([]);
    setAnswerHistory([]);

    getSessionCards(level, lessonNumber)
      .then((cards) => {
        if (isMounted) {
          setMainCards(cards.slice(0, SESSION_SIZE));
        }
      })
      .catch(() => {
        if (isMounted) {
          setMainCards([]);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [level, lessonNumber]);

  const advanceCard = useCallback(
    (isKnown: boolean) => {
      const activeCard = activeCards[cardIndex];
      if (!activeCard) {
        return;
      }

      const recordPhase: "main" | "review" =
        phase === "review" ? "review" : "main";
      setAnswerHistory((prev) => [
        ...prev,
        {
          phase: recordPhase,
          card: activeCard,
          isKnown,
        },
      ]);

      if (phase === "review") {
        if (isKnown) {
          setReviewCorrectCount((prev) => prev + 1);
        } else {
          vibrateSelection();
          setReviewWrongCount((prev) => prev + 1);
          addPendingReviewCard(activeCard);
        }
      } else {
        if (isKnown) {
          setMainCorrectCount((prev) => prev + 1);
        } else {
          vibrateSelection();
          setMainWrongCount((prev) => prev + 1);
          addPendingReviewCard(activeCard);
        }
      }

      if (!isKnown) {
        setWrongStats((prev) => {
          const key = String(activeCard.id);
          const existing = prev[key];
          return {
            ...prev,
            [key]: {
              card: activeCard,
              misses: (existing?.misses ?? 0) + 1,
            },
          };
        });
      }

      const isLastCard = cardIndex >= activeCards.length - 1;
      if (isLastCard) {
        setPhase(phase === "review" ? "review-summary" : "summary");
        resetCardPosition();
        return;
      }

      setCardIndex((prev) => prev + 1);
      resetCardPosition();
    },
    [activeCards, addPendingReviewCard, cardIndex, phase, resetCardPosition],
  );

  const goToPreviousCard = useCallback(() => {
    if (cardIndex <= 0) {
      return;
    }

    setAnswerHistory((prev) => {
      const last = prev[prev.length - 1];
      if (!last) {
        return prev;
      }

      const nextHistory = prev.slice(0, -1);

      if (last.phase === "review") {
        if (last.isKnown) {
          setReviewCorrectCount((count) => Math.max(0, count - 1));
        } else {
          setReviewWrongCount((count) => Math.max(0, count - 1));
        }
      } else {
        if (last.isKnown) {
          setMainCorrectCount((count) => Math.max(0, count - 1));
        } else {
          setMainWrongCount((count) => Math.max(0, count - 1));
        }
      }

      if (!last.isKnown) {
        setWrongStats((stats) => {
          const key = String(last.card.id);
          const existing = stats[key];
          if (!existing) {
            return stats;
          }
          if (existing.misses <= 1) {
            const { [key]: _removed, ...rest } = stats;
            return rest;
          }
          return {
            ...stats,
            [key]: {
              ...existing,
              misses: existing.misses - 1,
            },
          };
        });

        const stillWrongInCurrentPhase = nextHistory.some(
          (item) =>
            item.phase === last.phase &&
            !item.isKnown &&
            item.card.id === last.card.id,
        );

        if (!stillWrongInCurrentPhase) {
          setPendingReviewCards((cards) =>
            cards.filter((card) => card.id !== last.card.id),
          );
        }
      }

      return nextHistory;
    });

    setCardIndex((prev) => Math.max(0, prev - 1));
    resetCardPosition();
  }, [cardIndex, resetCardPosition]);

  const animateCardOut = useCallback(
    (direction: "left" | "right") => {
      const targetX = direction === "right" ? width : -width;
      translateX.value = withTiming(targetX, { duration: 180 }, (finished) => {
        if (finished) {
          runOnJS(advanceCard)(direction === "right");
        }
      });
      rotateZ.value = withTiming(direction === "right" ? 12 : -12, {
        duration: 180,
      });
    },
    [advanceCard, rotateZ, translateX, width],
  );

  const triggerSwipe = useCallback(
    (direction: "left" | "right") => {
      animateCardOut(direction);
    },
    [animateCardOut],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(10)
        .onUpdate((event) => {
          translateX.value = event.translationX * 1.4;
          translateY.value = event.translationY;
          rotateZ.value = event.translationX / 18;
        })
        .onEnd(() => {
          if (translateX.value > SWIPE_THRESHOLD) {
            runOnJS(triggerSwipe)("right");
            return;
          }
          if (translateX.value < -SWIPE_THRESHOLD) {
            runOnJS(triggerSwipe)("left");
            return;
          }
          translateX.value = withSpring(0, { damping: 16, stiffness: 180 });
          translateY.value = withSpring(0, { damping: 16, stiffness: 180 });
          rotateZ.value = withSpring(0, { damping: 16, stiffness: 180 });
        }),
    [rotateZ, translateX, translateY, triggerSwipe],
  );

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotateZ: `${rotateZ.value}deg` },
    ],
  }));

  const knowBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD],
      [0, 1],
      "clamp",
    ),
    transform: [
      {
        scale: interpolate(
          translateX.value,
          [0, SWIPE_THRESHOLD],
          [0.9, 1],
          "clamp",
        ),
      },
    ],
  }));

  const dontKnowBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      "clamp",
    ),
    transform: [
      {
        scale: interpolate(
          translateX.value,
          [-SWIPE_THRESHOLD, 0],
          [1, 0.9],
          "clamp",
        ),
      },
    ],
  }));

  const flipCard = useCallback(() => {
    flipAnim.value = withTiming(flipAnim.value > 90 ? 0 : 180, {
      duration: 380,
    });
  }, [flipAnim]);

  const tapGesture = useMemo(
    () =>
      Gesture.Tap()
        .maxDistance(8)
        .onEnd(() => {
          runOnJS(flipCard)();
        }),
    [flipCard],
  );

  const combinedGesture = useMemo(
    () => Gesture.Exclusive(panGesture, tapGesture),
    [panGesture, tapGesture],
  );

  const frontAnimStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${flipAnim.value}deg` }],
    backfaceVisibility: "hidden" as const,
    opacity: interpolate(flipAnim.value, [85, 95], [1, 0], "clamp"),
  }));

  const backAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { rotateY: `${flipAnim.value - 180}deg` },
    ],
    backfaceVisibility: "hidden" as const,
    opacity: interpolate(flipAnim.value, [85, 95], [0, 1], "clamp"),
  }));

  const isSummary = phase === "summary" || phase === "review-summary";
  const summaryIsMain = phase === "summary";
  const summaryTotalCards = mainCards.length;
  const summaryWrongCount = pendingReviewCards.length;
  const summaryCorrectCount = Math.max(
    0,
    summaryTotalCards - summaryWrongCount,
  );
  const summaryAccuracy =
    summaryTotalCards === 0
      ? 0
      : Math.round((summaryCorrectCount / summaryTotalCards) * 100);
  const summaryDescription = summaryIsMain
    ? `${summaryTotalCards} ханзын сет дээрх таны дүн`
    : `Нийт ${summaryTotalCards} ханзын шинэчилсэн дүн`;

  const summaryRingSize = 136;
  const summaryRingStroke = 10;
  const summaryRingRadius = (summaryRingSize - summaryRingStroke) / 2;
  const summaryRingCircumference = 2 * Math.PI * summaryRingRadius;
  const summaryRingOffset =
    summaryRingCircumference * (1 - summaryAccuracy / 100);

  const goToLearnTab = useCallback(() => {
    router.replace("/(tabs)/learn");
  }, [router]);

  useEffect(() => {
    if (!isSummary) {
      return;
    }

    saveLessonProgress(level, lessonNumber, summaryAccuracy)
      .then(() => lessonEvents.emitProgressSaved())
      .catch(() => {
        // Ignore persistence failures to avoid blocking session flow.
      });
  }, [isSummary, lessonNumber, level, summaryAccuracy]);

  return (
    <View className="flex-1 bg-background">
      <View
        style={{
          flex: 1,
          paddingTop: top + 10,
          paddingHorizontal: PAGE_HORIZONTAL_PADDING,
          paddingBottom: PAGE_BOTTOM_PADDING + 52,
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
            {level} · Set {lesson} · {mode}
          </Text>
          <View style={{ width: 40, height: 40 }} />
        </View>

        {isSummary ? (
          <View className="flex-1 justify-center">
            <View className="rounded-[28px] border border-border bg-card p-5">
              <Text className="text-center text-2xl font-bold text-foreground">
                {phase === "summary" ? "Үр дүн" : "Давталт"}
              </Text>
              <Text className="mt-2 text-center text-sm text-muted-foreground">
                {summaryDescription}
              </Text>

              <View style={styles.summaryRingSection}>
                <View style={styles.summaryRingWrap}>
                  <Svg width={summaryRingSize} height={summaryRingSize}>
                    <Circle
                      cx={summaryRingSize / 2}
                      cy={summaryRingSize / 2}
                      r={summaryRingRadius}
                      stroke={colors.ringStroke}
                      strokeWidth={summaryRingStroke}
                      fill="none"
                    />
                    <Circle
                      cx={summaryRingSize / 2}
                      cy={summaryRingSize / 2}
                      r={summaryRingRadius}
                      stroke={
                        summaryAccuracy === 100 ? "#22c55e" : colors.accent
                      }
                      strokeWidth={summaryRingStroke}
                      fill="none"
                      strokeDasharray={`${summaryRingCircumference} ${summaryRingCircumference}`}
                      strokeDashoffset={summaryRingOffset}
                      strokeLinecap="round"
                      transform={`rotate(-90 ${summaryRingSize / 2} ${summaryRingSize / 2})`}
                    />
                  </Svg>
                  <View style={styles.summaryRingCenter}>
                    <Text className="text-3xl font-bold text-foreground">
                      {summaryAccuracy}%
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                      Гүйцэтгэл
                    </Text>
                  </View>
                </View>
              </View>

              <View className="mt-5 flex-row gap-3">
                <View className="flex-1 rounded-2xl border border-border bg-background p-3">
                  <Text className="text-xs text-muted-foreground">Зөв</Text>
                  <Text className="mt-1 text-xl font-bold text-foreground">
                    {summaryCorrectCount}
                  </Text>
                </View>
                <View className="flex-1 rounded-2xl border border-border bg-background p-3">
                  <Text className="text-xs text-muted-foreground">Алдсан</Text>
                  <Text className="mt-1 text-xl font-bold text-foreground">
                    {summaryWrongCount}
                  </Text>
                </View>
                <View className="flex-1 rounded-2xl border border-border bg-background p-3">
                  <Text className="text-xs text-muted-foreground">Нийт</Text>
                  <Text className="mt-1 text-xl font-bold text-foreground">
                    {summaryTotalCards}
                  </Text>
                </View>
              </View>

              <Text className="mb-2 mt-5 text-sm font-semibold text-foreground">
                Юун дээр алдсан:
              </Text>
              {phaseWrongEntries.length === 0 ? (
                <Text className="text-sm text-muted-foreground">
                  Маш сайн. Алдаа гараагүй.
                </Text>
              ) : (
                <ScrollView style={{ maxHeight: 180 }}>
                  <View className="gap-2">
                    {phaseWrongEntries.map((entry) => (
                      <View
                        key={entry.card.id}
                        className="rounded-xl border border-border bg-background p-3"
                      >
                        <Text className="text-lg font-semibold text-foreground">
                          {entry.card.kanji}
                        </Text>
                        <Text className="text-sm text-muted-foreground">
                          {entry.card.kana} · {entry.card.meaning}
                        </Text>
                        <Text className="mt-1 text-xs font-semibold text-red-400">
                          Алдсан: {entry.misses} удаа
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}

              <View className="mt-6 gap-3">
                {summaryAccuracy === 100 ? (
                  <Pressable
                    className="h-12 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: "#22c55e" }}
                    onPress={goToLearnTab}
                  >
                    <Text style={styles.successButtonText}>Болсон</Text>
                  </Pressable>
                ) : null}

                <Pressable
                  className="h-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: colors.accent }}
                  onPress={restartMainSession}
                >
                  <Text style={styles.primaryButtonText}>Шинээр эхлэх</Text>
                </Pressable>

                <Pressable
                  className="h-12 items-center justify-center rounded-2xl border border-border"
                  style={{
                    opacity: pendingReviewCards.length === 0 ? 0.45 : 1,
                  }}
                  onPress={startReviewSession}
                  disabled={pendingReviewCards.length === 0}
                >
                  <Text className="text-sm font-semibold text-foreground">
                    Чадахгүйгээ сурах
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : (
          <>
            <View className="mb-8">
              <View className="mb-2 flex-row items-end justify-center">
                <Text className="text-xs font-bold text-primary">
                  {progressCurrent} / {activeCards.length} Words
                </Text>
              </View>
              <View className="h-3 w-full overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full"
                  style={{
                    width: `${progressPercent}%` as `${number}%`,
                    backgroundColor: colors.accent,
                  }}
                />
              </View>
            </View>

            <View className="flex-1 justify-center gap-8">
              <View className="self-center" style={{ width: "88%" }}>
                {!currentCard ? (
                  <View className="aspect-[4/5] items-center justify-center rounded-[32px] border border-border bg-card px-8 py-10">
                    <Text className="text-center text-base font-semibold text-muted-foreground">
                      Энэ lesson-д одоогоор харах үг алга байна.
                    </Text>
                  </View>
                ) : (
                  <>
                    <View
                      style={[
                        styles.sideCounter,
                        { left: -12 },
                        {
                          borderColor: "rgba(239,68,68,0.4)",
                          backgroundColor: "rgba(239,68,68,0.1)",
                        },
                      ]}
                    >
                      <Text style={styles.sideCounterValueWrong}>
                        {currentWrongCount}
                      </Text>
                      <View
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: "rgba(248,113,113,0.6)",
                        }}
                      />
                    </View>

                    <View
                      style={[
                        styles.sideCounter,
                        { right: -12 },
                        {
                          borderColor: "rgba(34,197,94,0.4)",
                          backgroundColor: "rgba(34,197,94,0.1)",
                        },
                      ]}
                    >
                      <Text style={styles.sideCounterValueRight}>
                        {currentCorrectCount}
                      </Text>
                      <View
                        style={{
                          width: 4,
                          height: 4,
                          borderRadius: 2,
                          backgroundColor: "rgba(74,222,128,0.6)",
                        }}
                      />
                    </View>

                    <GestureDetector gesture={combinedGesture}>
                      <Animated.View
                        key={currentCard.id}
                        style={[styles.cardShell, cardAnimatedStyle]}
                      >
                        <Animated.View
                          style={[
                            styles.cardFace,
                            {
                              backgroundColor:
                                colorScheme === "dark" ? "#1a1a1a" : "#ffffff",
                            },
                            frontAnimStyle,
                          ]}
                        >
                          <Text className="text-6xl font-light text-foreground">
                            {currentCard.kanji}
                          </Text>
                          <View className="mt-6 h-1 w-12 rounded-full bg-alt_primary" />
                          <Text className="mt-3 text-xs text-muted-foreground">
                            Дарж харах
                          </Text>
                        </Animated.View>

                        <Animated.View
                          style={[
                            styles.cardFace,
                            styles.cardBackFace,
                            {
                              backgroundColor:
                                colorScheme === "dark" ? "#1a1a1a" : "#ffffff",
                            },
                            backAnimStyle,
                          ]}
                        >
                          <Text className="text-2xl font-light text-muted-foreground">
                            {currentCard.kanji}
                          </Text>
                          <Text className="text-5xl font-bold text-foreground">
                            {currentCard.kana}
                          </Text>
                          <View className="h-1 w-12 rounded-full bg-alt_primary" />
                          <Text className="text-xl text-muted-foreground">
                            {currentCard.meaning}
                          </Text>
                        </Animated.View>

                        <Animated.View
                          style={[
                            styles.badge,
                            styles.badgeLeft,
                            dontKnowBadgeStyle,
                          ]}
                        >
                          <Text style={styles.badgeTextWrong}>Мэдэхгүй</Text>
                        </Animated.View>

                        <Animated.View
                          style={[
                            styles.badge,
                            styles.badgeRight,
                            knowBadgeStyle,
                          ]}
                        >
                          <Text style={styles.badgeTextRight}>Мэднэ</Text>
                        </Animated.View>
                      </Animated.View>
                    </GestureDetector>
                  </>
                )}
              </View>

              <View className="items-center gap-6">
                <View className="w-full flex-row justify-center gap-8">
                  <Pressable
                    className="h-14 w-14 items-center justify-center rounded-full border border-border bg-card"
                    onPress={goToPreviousCard}
                    disabled={cardIndex === 0}
                    style={{ opacity: cardIndex === 0 ? 0.45 : 1 }}
                  >
                    <MaterialIcons
                      name="arrow-back"
                      size={24}
                      color={colors.iconMuted}
                    />
                  </Pressable>
                  <Pressable
                    className="h-14 w-14 items-center justify-center rounded-full border border-border bg-card"
                    onPress={flipCard}
                  >
                    <MaterialIcons
                      name="play-circle"
                      size={24}
                      color={colors.iconMuted}
                    />
                  </Pressable>
                </View>
                <Text className="text-center text-xs text-muted-foreground">
                  Картaa зүүн тийш swipe хийвэл мэдэхгүй, баруун тийш swipe
                  хийвэл мэднэ гэж тэмдэглэнэ.
                </Text>
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryRingSection: {
    alignItems: "center",
    marginTop: 16,
  },
  summaryRingWrap: {
    width: 136,
    height: 136,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryRingCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  sideCounter: {
    position: "absolute",
    top: "50%",
    zIndex: 10,
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 12,
    transform: [{ translateY: -40 }],
  },
  sideCounterValueWrong: {
    fontSize: 18,
    fontWeight: "800",
    color: "#f87171",
  },
  sideCounterValueRight: {
    fontSize: 18,
    fontWeight: "800",
    color: "#4ade80",
  },
  cardShell: {
    aspectRatio: 4 / 5,
    borderRadius: 32,
  },
  cardFace: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(128,128,128,0.2)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  cardBackFace: {
    rowGap: 12,
  },
  badge: {
    position: "absolute",
    top: 20,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeLeft: {
    left: 20,
    borderColor: "rgba(239,68,68,0.4)",
    backgroundColor: "rgba(239,68,68,0.1)",
  },
  badgeRight: {
    right: 20,
    borderColor: "rgba(34,197,94,0.4)",
    backgroundColor: "rgba(34,197,94,0.1)",
  },
  badgeTextWrong: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#f87171",
    textTransform: "uppercase",
  },
  badgeTextRight: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#4ade80",
    textTransform: "uppercase",
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#021218",
  },
  successButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#03170a",
  },
});
