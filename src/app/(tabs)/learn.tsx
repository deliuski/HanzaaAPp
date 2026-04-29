import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import {
  getStickyBlockHeight,
  PAGE_BOTTOM_PADDING,
  PAGE_HORIZONTAL_PADDING,
  STICKY_BOTTOM_GAP,
  STICKY_CONTENT_GAP,
} from "../../theme/layoutMetrics";
import { getRuntimeColors } from "../../theme/runtimeColors";
import {
  buildLessons,
  getLevelLessonProgress,
  getLevelEntryCount,
  type LessonStatus,
  type SessionLevel,
} from "../../utils/lessonData";

type SessionMode = "flashcard" | "learn" | "game" | "quiz";

const RING_RADIUS = 45;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const LESSON_NODE_SIZE = 64;
const MODE_OPTIONS: {
  mode: SessionMode;
  title: string;
  subtitle: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  {
    mode: "flashcard",
    title: "Flashcard",
    subtitle: "Үгийг картын аргаар давтах",
    icon: "style",
  },
  {
    mode: "learn",
    title: "Learn",
    subtitle: "Тайлбартай алхамчилсан горим",
    icon: "school",
  },
  {
    mode: "game",
    title: "Game",
    subtitle: "Оноо цуглуулах тоглоомт горим",
    icon: "sports-esports",
  },
  {
    mode: "quiz",
    title: "Quiz",
    subtitle: "Сонголттой шалгалтын горим",
    icon: "quiz",
  },
];

const LEVEL_OPTIONS: SessionLevel[] = ["N5", "N4", "N3", "N2", "N1"];

const LearnScreen = () => {
  const [isListView, setIsListView] = useState(false);
  const [selectedMode, setSelectedMode] = useState<SessionMode>("flashcard");
  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<SessionLevel>("N5");
  const [isLevelMenuOpen, setIsLevelMenuOpen] = useState(false);
  const [levelItemCount, setLevelItemCount] = useState(0);
  const [lessonPercentByNumber, setLessonPercentByNumber] = useState<
    Record<number, number>
  >({});
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");
  const baseSelectorBlockHeight = getStickyBlockHeight(top);
  const selectorBlockHeight = baseSelectorBlockHeight;

  const loadLevelProgress = useCallback(async () => {
    try {
      const next = await getLevelLessonProgress(selectedLevel);
      setLessonPercentByNumber(next);
    } catch {
      setLessonPercentByNumber({});
    }
  }, [selectedLevel]);

  useEffect(() => {
    let isMounted = true;

    getLevelEntryCount(selectedLevel)
      .then((count) => {
        if (isMounted) {
          setLevelItemCount(count);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLevelItemCount(0);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedLevel]);

  useEffect(() => {
    void loadLevelProgress();
  }, [loadLevelProgress]);

  useFocusEffect(
    useCallback(() => {
      void loadLevelProgress();
    }, [loadLevelProgress]),
  );

  const lessonList = useMemo(
    () => buildLessons(levelItemCount, lessonPercentByNumber),
    [levelItemCount, lessonPercentByNumber],
  );

  const selectedModeOption =
    MODE_OPTIONS.find((option) => option.mode === selectedMode) ??
    MODE_OPTIONS[0];

  const handleLessonPress = (lessonNumber: number, status: LessonStatus) => {
    if (status === "locked") {
      return;
    }

    setIsModeMenuOpen(false);
    setIsLevelMenuOpen(false);

    const pathname =
      selectedMode === "quiz"
        ? "/session/quiz-session"
        : selectedMode === "game"
          ? "/session/game-session"
          : "/session/flashcard-session";

    router.push({
      pathname,
      params: {
        lesson: String(lessonNumber),
        mode: selectedMode,
        level: selectedLevel,
      },
    });
  };

  const renderLesson = (
    lessonNumber: number,
    status: LessonStatus,
    progress: number,
  ) => {
    const strokeWidth = status === "locked" ? 4 : 5;
    const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

    return (
      <Pressable
        key={lessonNumber}
        className="items-center"
        style={styles.lessonCell}
        onPress={() => handleLessonPress(lessonNumber, status)}
      >
        <View
          className={`relative items-center justify-center ${
            status === "locked"
              ? "opacity-85"
              : status === "active"
                ? "opacity-100"
                : "opacity-90"
          }`}
          style={styles.lessonNode}
        >
          <Svg style={styles.ring} viewBox="0 0 100 100">
            <Circle
              cx="50"
              cy="50"
              r={RING_RADIUS}
              stroke={
                status === "locked" ? colors.ringStrokeSoft : colors.ringStroke
              }
              strokeWidth={strokeWidth}
              fill="none"
            />

            {status !== "locked" ? (
              <Circle
                cx="50"
                cy="50"
                r={RING_RADIUS}
                stroke={colors.primary}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                rotation="-90"
                origin="50, 50"
              />
            ) : null}
          </Svg>

          <View className="h-12 w-12 items-center justify-center rounded-full bg-background">
            <Text
              className={`text-lg font-extrabold ${
                status === "locked" ? "text-muted-foreground" : "text-primary"
              }`}
            >
              {lessonNumber}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  const renderLessonRow = (
    lessonNumber: number,
    status: LessonStatus,
    percent: number,
  ) => {
    const barWidth = `${Math.max(0, Math.min(percent, 100))}%` as `${number}%`;
    const isCompleted = status === "done";
    const isActive = status === "active";

    return (
      <Pressable
        key={`row-${lessonNumber}`}
        className="mb-3 flex-row items-center rounded-2xl border border-border bg-card px-3 py-3"
        onPress={() => handleLessonPress(lessonNumber, status)}
      >
        <View
          className="mr-3 h-8 w-8 items-center justify-center rounded-lg"
          style={{
            backgroundColor:
              isCompleted || isActive ? colors.altPrimary : undefined,
          }}
        >
          <Text
            className={`text-[10px] font-bold ${isCompleted || isActive ? "text-primary" : "text-muted-foreground"}`}
          >
            {selectedLevel}
          </Text>
        </View>

        <View className="flex-1">
          <View className="mb-1 flex-row items-center justify-between">
            <Text
              className={`text-sm font-semibold ${status === "locked" ? "text-muted-foreground" : "text-foreground"}`}
            >
              Багц {lessonNumber}
            </Text>
            <Text
              className={`text-xs font-bold ${isCompleted || isActive ? "text-primary" : "text-muted-foreground"}`}
            >
              {percent}%
            </Text>
          </View>

          <View className="h-1 rounded-full bg-muted">
            <View
              className="h-1 rounded-full"
              style={{ width: barWidth, backgroundColor: colors.primary }}
            />
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View className="flex-1 bg-background">
      {isModeMenuOpen || isLevelMenuOpen ? (
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => {
            setIsModeMenuOpen(false);
            setIsLevelMenuOpen(false);
          }}
        />
      ) : null}

      <View
        className="absolute left-0 right-0 bg-background"
        style={{
          top: 0,
          height: selectorBlockHeight,
          overflow: "visible",
          justifyContent: "flex-end",
          paddingBottom: STICKY_BOTTOM_GAP,
          paddingHorizontal: PAGE_HORIZONTAL_PADDING,
          zIndex: 30,
          elevation: 12,
        }}
      >
        <View className="flex-row gap-2">
          <View style={styles.modeSelectorWrap}>
            <Pressable
              onPress={() => {
                setIsLevelMenuOpen(false);
                setIsModeMenuOpen((prev) => !prev);
              }}
              className="flex-row items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5"
              style={{
                borderColor: isModeMenuOpen ? colors.primary : undefined,
              }}
            >
              <View className="flex-row items-center gap-2">
                <MaterialIcons
                  name={selectedModeOption.icon}
                  size={16}
                  color={colors.primary}
                />
                <Text className="text-xs font-semibold tracking-tight text-foreground">
                  {selectedModeOption.title}
                </Text>
              </View>
              <MaterialIcons
                name="expand-more"
                size={16}
                color={colors.iconMuted}
              />
            </Pressable>

            {isModeMenuOpen ? (
              <View style={styles.dropdownAnchor}>
                <View className="rounded-2xl border border-border bg-card p-2">
                  {MODE_OPTIONS.map((option) => {
                    const isSelected = option.mode === selectedMode;

                    return (
                      <Pressable
                        key={option.mode}
                        onPress={() => {
                          setSelectedMode(option.mode);
                          setIsModeMenuOpen(false);
                        }}
                        className="flex-row items-center rounded-xl px-3 py-3"
                        style={{
                          backgroundColor: isSelected
                            ? colors.altPrimary
                            : undefined,
                        }}
                      >
                        <MaterialIcons
                          name={option.icon}
                          size={18}
                          color={isSelected ? colors.primary : colors.iconMuted}
                        />
                        <Text
                          className={`ml-3 text-sm font-semibold ${isSelected ? "text-primary" : "text-foreground"}`}
                        >
                          {option.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.levelSelectorWrap}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                setIsModeMenuOpen(false);
                setIsLevelMenuOpen((prev) => !prev);
              }}
              className="flex-row items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5"
              style={{
                borderColor: isLevelMenuOpen ? colors.primary : undefined,
              }}
            >
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="grade" size={15} color={colors.primary} />
                <Text className="text-xs font-semibold tracking-tight text-foreground">
                  {selectedLevel}
                </Text>
              </View>
              <MaterialIcons
                name="expand-more"
                size={16}
                color={colors.iconMuted}
              />
            </TouchableOpacity>

            {isLevelMenuOpen ? (
              <View style={styles.dropdownAnchor}>
                <View className="rounded-2xl border border-border bg-card p-2">
                  {LEVEL_OPTIONS.map((level) => {
                    const isSelected = level === selectedLevel;

                    return (
                      <Pressable
                        key={level}
                        onPress={() => {
                          setSelectedLevel(level);
                          setIsLevelMenuOpen(false);
                        }}
                        className="flex-row items-center rounded-xl px-3 py-3"
                        style={{
                          backgroundColor: isSelected
                            ? colors.altPrimary
                            : undefined,
                        }}
                      >
                        <MaterialIcons
                          name="grade"
                          size={18}
                          color={isSelected ? colors.primary : colors.iconMuted}
                        />
                        <Text
                          className={`ml-3 text-sm font-semibold ${isSelected ? "text-primary" : "text-foreground"}`}
                        >
                          {level}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={() => {
              setIsModeMenuOpen(false);
              setIsLevelMenuOpen(false);
              setIsListView((prev: boolean) => !prev);
            }}
            className="items-center justify-center rounded-xl border border-border bg-card p-2.5"
            style={{
              borderColor: isListView ? colors.primary : undefined,
            }}
          >
            <MaterialIcons
              name="view-list"
              size={18}
              color={isListView ? colors.primary : colors.iconMuted}
            />
          </Pressable>
        </View>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={80}
        contentContainerStyle={{
          paddingHorizontal: PAGE_HORIZONTAL_PADDING,
          paddingTop: selectorBlockHeight + STICKY_CONTENT_GAP,
          paddingBottom: PAGE_BOTTOM_PADDING,
        }}
        showsVerticalScrollIndicator={false}
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full">
          {isListView ? (
            <View className="mb-2">
              {lessonList.map(({ lesson, percent, status }) =>
                renderLessonRow(lesson, status, percent),
              )}
            </View>
          ) : (
            <View className="mb-2 flex-row flex-wrap" style={styles.lessonGrid}>
              {lessonList.map(({ lesson, progress, status }) =>
                renderLesson(lesson, status, progress),
              )}
            </View>
          )}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  menuBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
  },
  modeSelectorWrap: {
    flex: 7,
    position: "relative",
  },
  levelSelectorWrap: {
    flex: 3,
    position: "relative",
  },
  dropdownAnchor: {
    position: "absolute",
    top: 52,
    left: 0,
    right: 0,
    zIndex: 40,
    elevation: 16,
  },
  lessonGrid: {
    rowGap: 14,
  },
  lessonCell: {
    width: "20%",
    alignItems: "center",
  },
  lessonNode: {
    width: LESSON_NODE_SIZE,
    height: LESSON_NODE_SIZE,
  },
  ring: {
    position: "absolute",
    top: 0,
    left: 0,
    width: LESSON_NODE_SIZE,
    height: LESSON_NODE_SIZE,
  },
});

export default LearnScreen;
