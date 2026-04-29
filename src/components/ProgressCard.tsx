import { useColorScheme } from "nativewind";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { getRuntimeColors } from "../theme/runtimeColors";
import {
  ITEMS_PER_LESSON,
  type SessionLevel,
  getLevelEntryCount,
  getLevelLessonProgress,
} from "../utils/lessonData";
import { lessonEvents } from "../utils/lessonEvents";

const LEVEL_ORDER: SessionLevel[] = ["N5", "N4", "N3", "N2", "N1"];

const LEVEL_LABELS: Record<SessionLevel, string> = {
  N5: "Анхан шат",
  N4: "Дунд анхан",
  N3: "Дунд шат",
  N2: "Дэвшилтэт",
  N1: "Ахисан шат",
};

const CURRENT_LEVEL: SessionLevel = "N5";

export function ProgressCard() {
  const circumference = 2 * Math.PI * 34;
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  const [totalWords, setTotalWords] = useState(0);
  const [learnedWords, setLearnedWords] = useState(0);

  async function load() {
    const total = await getLevelEntryCount(CURRENT_LEVEL);
    const progressByLesson = await getLevelLessonProgress(CURRENT_LEVEL);
    const lessonCount = Math.ceil(total / ITEMS_PER_LESSON);

    let learned = 0;
    for (let i = 1; i <= lessonCount; i++) {
      const pct = progressByLesson[i] ?? 0;
      learned += Math.round((pct / 100) * ITEMS_PER_LESSON);
    }

    setTotalWords(total);
    setLearnedWords(Math.min(learned, total));
  }

  useEffect(() => {
    load();
    return lessonEvents.onProgressSaved(load);
  }, []);

  const percent =
    totalWords > 0 ? Math.round((learnedWords / totalWords) * 100) : 0;
  const strokeDashoffset = circumference * (1 - percent / 100);
  const isComplete = percent >= 100;

  const nextLevelIndex = LEVEL_ORDER.indexOf(CURRENT_LEVEL) + 1;
  const nextLevel: SessionLevel | null =
    isComplete && nextLevelIndex < LEVEL_ORDER.length
      ? LEVEL_ORDER[nextLevelIndex]
      : null;

  return (
    <View className="mb-5">
      <View className="rounded-2xl border border-border bg-card p-5">
        <View className="flex-row justify-between items-start mb-6">
          <View>
            <Text className="text-primary font-bold text-xs uppercase tracking-wider">
              Одоогийн түвшин
            </Text>
            <Text className="text-2xl font-extrabold tracking-tight text-foreground mt-1">
              {CURRENT_LEVEL} · {LEVEL_LABELS[CURRENT_LEVEL]}
            </Text>
          </View>

          <View className="items-center justify-center">
            <Svg width={80} height={80} viewBox="0 0 80 80">
              <Circle
                cx="40"
                cy="40"
                r="34"
                stroke={colors.ringStroke}
                strokeWidth="8"
                fill="none"
              />
              <Circle
                cx="40"
                cy="40"
                r="34"
                stroke={colors.primary}
                strokeWidth="8"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                originX="40"
                originY="40"
              />
            </Svg>
            <Text className="absolute text-sm font-bold text-foreground">
              {percent}%
            </Text>
          </View>
        </View>

        <View className="space-y-4">
          <View className="flex-row justify-between items-end">
            {nextLevel ? (
              <Text className="text-muted-foreground text-sm font-medium">
                Дараагийн: {nextLevel} · {LEVEL_LABELS[nextLevel]}
              </Text>
            ) : (
              <Text className="text-muted-foreground text-sm font-medium">
                {isComplete ? "Түвшин дууслаа 🎉" : "Сурч байна..."}
              </Text>
            )}
            <Text className="text-muted-foreground text-sm font-bold">
              {learnedWords} / {totalWords} үг
            </Text>
          </View>

          <View className="w-full bg-muted h-3 rounded-full overflow-hidden">
            <View
              className="h-full bg-primary rounded-full"
              style={{ width: `${percent}%` }}
            >
              <View className="absolute right-0 top-0 h-full w-1 bg-white/30" />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
