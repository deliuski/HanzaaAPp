import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useColorScheme } from "nativewind";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
    PAGE_BOTTOM_PADDING,
    PAGE_HORIZONTAL_PADDING,
} from "../../theme/layoutMetrics";
import { getRuntimeColors } from "../../theme/runtimeColors";
import { vibrateSelection } from "../../utils/haptics";
import {
    getQuizQuestions,
    saveLessonProgress,
    type QuizQuestion,
    type SessionLevel,
} from "../../utils/lessonData";
import { lessonEvents } from "../../utils/lessonEvents";

type QuizPhase = "quiz" | "summary";

export default function QuizSessionScreen() {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { colorScheme } = useColorScheme();
  const colors = getRuntimeColors(colorScheme === "dark");

  const params = useLocalSearchParams<{
    lesson?: string;
    mode?: "flashcard" | "learn" | "game" | "quiz";
    level?: SessionLevel;
  }>();

  const lesson = params.lesson ?? "1";
  const level = params.level ?? "N5";
  const lessonNumber = Number.parseInt(lesson, 10) || 1;
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  const [phase, setPhase] = useState<QuizPhase>("quiz");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let isMounted = true;

    setQuestionIndex(0);
    setSelectedChoice(null);
    setCorrectCount(0);
    setWrongCount(0);
    setPhase("quiz");

    getQuizQuestions(level, lessonNumber)
      .then((questions) => {
        if (isMounted) {
          setQuizQuestions(questions);
        }
      })
      .catch(() => {
        if (isMounted) {
          setQuizQuestions([]);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [level, lessonNumber]);

  const question =
    quizQuestions[questionIndex % Math.max(quizQuestions.length, 1)];
  const progressCurrent = questionIndex + 1;
  const progressPercent = Math.round(
    (progressCurrent / Math.max(quizQuestions.length, 1)) * 100,
  );
  const cardSize = Math.min(width - (PAGE_HORIZONTAL_PADDING + 10) * 2, 340);
  const totalQuestions = quizQuestions.length;
  const accuracyPercent =
    totalQuestions === 0
      ? 0
      : Math.round((correctCount / totalQuestions) * 100);

  const isAnswerCorrect = selectedChoice === question?.answer;

  const handleChoicePress = (choice: string) => {
    if (selectedChoice || !question) {
      return;
    }

    const isWrongAnswer = choice !== question.answer;
    if (isWrongAnswer) {
      vibrateSelection();
      setWrongCount((prev) => prev + 1);
    } else {
      setCorrectCount((prev) => prev + 1);
    }

    setSelectedChoice(choice);

    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
    }

    nextTimerRef.current = setTimeout(() => {
      if (questionIndex >= quizQuestions.length - 1) {
        setPhase("summary");
        setSelectedChoice(null);
        return;
      }

      setQuestionIndex((prev) => prev + 1);
      setSelectedChoice(null);
    }, 520); //timer between questions
  };

  useEffect(() => {
    if (phase !== "summary" || totalQuestions === 0) {
      return;
    }

    saveLessonProgress(level, lessonNumber, accuracyPercent)
      .then(() => lessonEvents.emitProgressSaved())
      .catch(() => {
        // Ignore persistence errors; quiz flow should continue.
      });
  }, [accuracyPercent, lessonNumber, level, phase, totalQuestions]);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current) {
        clearTimeout(nextTimerRef.current);
      }
    };
  }, []);

  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-1"
        style={{
          paddingTop: top + 16,
          paddingHorizontal: PAGE_HORIZONTAL_PADDING + 10,
          paddingBottom: PAGE_BOTTOM_PADDING + 24,
        }}
      >
        <View className="mb-5 flex-row items-center justify-between">
          <Pressable
            className="h-10 w-10 items-start justify-center"
            onPress={() => router.back()}
          >
            <MaterialIcons
              name="arrow-back-ios"
              size={22}
              color={colors.iconMuted}
            />
          </Pressable>

          <Text className="text-sm font-semibold uppercase tracking-[1px] text-foreground">
            {level} · Set {lesson} · Quiz
          </Text>

          <View className="h-10 w-10" />
        </View>

        {phase === "quiz" ? (
          <View className="mb-8 w-full items-center">
            <View className="h-3 w-full overflow-hidden rounded-full bg-muted">
              <View
                className="h-full rounded-full"
                style={{
                  width: `${progressPercent}%` as `${number}%`,
                  backgroundColor: colors.accent,
                }}
              />
            </View>
            <Text className="mt-3 text-xs font-semibold uppercase tracking-[2px] text-muted-foreground">
              {progressCurrent} / {quizQuestions.length}
            </Text>
          </View>
        ) : null}

        {phase === "summary" ? (
          <View className="flex-1 items-center justify-center">
            <View className="w-full rounded-[32px] border border-border bg-card p-5">
              <Text className="text-center text-2xl font-bold text-foreground">
                Quiz Дууслаа
              </Text>
              <Text className="mt-2 text-center text-sm text-muted-foreground">
                {level} · Set {lesson} дүн
              </Text>

              <View className="mt-5 w-full">
                <View className="h-3 w-full overflow-hidden rounded-full bg-muted">
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${accuracyPercent}%` as `${number}%`,
                      backgroundColor:
                        accuracyPercent >= 100 ? "#22c55e" : colors.accent,
                    }}
                  />
                </View>
                <Text className="mt-2 text-center text-xs font-semibold uppercase tracking-[1px] text-muted-foreground">
                  Гүйцэтгэл: {accuracyPercent}%
                </Text>
              </View>

              <View className="mt-5 flex-row gap-3">
                <View className="flex-1 rounded-2xl border border-border bg-background p-3">
                  <Text className="text-xs text-muted-foreground">Зөв</Text>
                  <Text className="mt-1 text-xl font-bold text-foreground">
                    {correctCount}
                  </Text>
                </View>
                <View className="flex-1 rounded-2xl border border-border bg-background p-3">
                  <Text className="text-xs text-muted-foreground">Алдсан</Text>
                  <Text className="mt-1 text-xl font-bold text-foreground">
                    {wrongCount}
                  </Text>
                </View>
                <View className="flex-1 rounded-2xl border border-border bg-background p-3">
                  <Text className="text-xs text-muted-foreground">Хувь</Text>
                  <Text className="mt-1 text-xl font-bold text-foreground">
                    {accuracyPercent}%
                  </Text>
                </View>
              </View>

              <View className="mt-6 gap-3">
                <Pressable
                  className="h-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: colors.accent }}
                  onPress={() => router.back()}
                >
                  <Text
                    className="text-sm font-bold"
                    style={{ color: "#021218" }}
                  >
                    Дуусгах
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : question ? (
          <>
            <View className="mb-6 items-center justify-center">
              <View
                className="items-center justify-center overflow-hidden rounded-[40px] border border-border bg-card px-6"
                style={{ width: cardSize, height: cardSize }}
              >
                <Text className="text-center text-2xl font-bold leading-8 text-foreground">
                  {question.prompt}
                </Text>
              </View>
            </View>

            <View style={{ gap: 12 }}>
              {question.choices.map((choice) => {
                const isSelected = selectedChoice === choice;
                const selectedWrong = isSelected && !isAnswerCorrect;

                return (
                  <Pressable
                    key={choice}
                    onPress={() => handleChoicePress(choice)}
                    className="h-[54px] w-full flex-row items-center justify-between rounded-2xl border-2 px-8"
                    style={{
                      backgroundColor: isSelected
                        ? colors.altPrimary
                        : colorScheme === "dark"
                          ? "rgba(255,255,255,0.02)"
                          : "rgba(15,23,42,0.03)",
                      borderColor: isSelected
                        ? selectedWrong
                          ? "rgba(239,68,68,0.35)"
                          : colors.primary
                        : "transparent",
                    }}
                  >
                    <Text className="text-xl font-bold text-foreground">
                      {choice}
                    </Text>

                    {isSelected ? (
                      <MaterialIcons
                        name={selectedWrong ? "cancel" : "check-circle"}
                        size={24}
                        color={selectedWrong ? "#ef4444" : colors.primary}
                      />
                    ) : (
                      <View className="h-6 w-6 rounded-full border-2 border-border" />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <View className="flex-1 items-center justify-center rounded-[40px] border border-border bg-card px-8">
            <Text className="text-center text-base font-semibold text-muted-foreground">
              Энэ lesson-д quiz үүсгэх хангалттай data алга байна.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
