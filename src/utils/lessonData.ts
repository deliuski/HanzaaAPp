import AsyncStorage from "@react-native-async-storage/async-storage";
import { getVocabularyDb } from "./vocabularyDb";

export type SessionLevel = "N5" | "N4" | "N3" | "N2" | "N1";

export type LevelEntry = {
  id: number;
  level: SessionLevel;
  english: string;
  mongolian: string;
  word: string;
  reading: string;
  grammar?: string;
  extra_readings?: string[];
};

export type LessonStatus = "done" | "active" | "locked";

export type LessonItem = {
  lesson: number;
  progress: number;
  status: LessonStatus;
  percent: number;
};

type StoredLessonProgress = Record<string, number>;

export type SessionCard = {
  id: number;
  kanji: string;
  kana: string;
  meaning: string;
};

export type QuizQuestion = {
  id: number;
  prompt: string;
  choices: string[];
  answer: string;
};

export const ITEMS_PER_LESSON = 20;

type VocabularyRow = {
  id: number;
  kanji: string | null;
  hiragana: string | null;
  mongolian: string | null;
  options: string | null;
};

const LESSON_PROGRESS_STORAGE_KEY = "lesson-progress:v1";

function getSafeLessonNumber(lessonNumber: number): number {
  return Math.max(1, lessonNumber);
}

function getLessonOffset(lessonNumber: number): number {
  return (getSafeLessonNumber(lessonNumber) - 1) * ITEMS_PER_LESSON;
}

function normalizeWord(value: string | null | undefined): string {
  return value?.trim() ?? "";
}

function getAnswerWord(row: Pick<VocabularyRow, "kanji" | "hiragana">): string {
  const kanji = normalizeWord(row.kanji);
  if (kanji.length > 0) {
    return kanji;
  }

  return normalizeWord(row.hiragana);
}

function uniqueNonEmpty(items: string[]): string[] {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const temp = copy[index];
    copy[index] = copy[randomIndex];
    copy[randomIndex] = temp;
  }

  return copy;
}

export async function getLevelEntryCount(level: SessionLevel): Promise<number> {
  const db = await getVocabularyDb();
  const result = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM vocabulary WHERE level = ?",
    [level],
  );

  return result?.count ?? 0;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(value)));
}

function toLessonProgressKey(
  level: SessionLevel,
  lessonNumber: number,
): string {
  return `${level}:${getSafeLessonNumber(lessonNumber)}`;
}

async function readStoredLessonProgress(): Promise<StoredLessonProgress> {
  const raw = await AsyncStorage.getItem(LESSON_PROGRESS_STORAGE_KEY);
  if (!raw) {
    return {};
  }

  try {
    const parsed = JSON.parse(raw) as StoredLessonProgress;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveLessonProgress(
  level: SessionLevel,
  lessonNumber: number,
  percent: number,
): Promise<void> {
  const store = await readStoredLessonProgress();
  const key = toLessonProgressKey(level, lessonNumber);
  store[key] = clampPercent(percent);
  await AsyncStorage.setItem(
    LESSON_PROGRESS_STORAGE_KEY,
    JSON.stringify(store),
  );
}

export async function getLevelLessonProgress(
  level: SessionLevel,
): Promise<Record<number, number>> {
  const store = await readStoredLessonProgress();
  const prefix = `${level}:`;
  const result: Record<number, number> = {};

  for (const [key, value] of Object.entries(store)) {
    if (!key.startsWith(prefix)) {
      continue;
    }

    const lessonPart = key.slice(prefix.length);
    const lessonNumber = Number.parseInt(lessonPart, 10);
    if (!Number.isFinite(lessonNumber) || lessonNumber <= 0) {
      continue;
    }

    result[lessonNumber] = clampPercent(value);
  }

  return result;
}

export function buildLessons(
  totalItems: number,
  lessonPercentByNumber: Record<number, number> = {},
): LessonItem[] {
  const lessonCount = Math.ceil(totalItems / ITEMS_PER_LESSON);

  return Array.from({ length: lessonCount }, (_, index) => {
    const lesson = index + 1;
    const percent = clampPercent(lessonPercentByNumber[lesson] ?? 0);
    const progress = percent / 100;

    return {
      lesson,
      status: percent >= 100 ? "done" : "active",
      progress,
      percent,
    };
  });
}

export async function getSessionCards(
  level: SessionLevel,
  lessonNumber: number,
): Promise<SessionCard[]> {
  const db = await getVocabularyDb();
  const lessonRows = await db.getAllAsync<VocabularyRow>(
    `SELECT id, kanji, hiragana, mongolian
     FROM vocabulary
     WHERE level = ?
     ORDER BY id
     LIMIT ? OFFSET ?`,
    [level, ITEMS_PER_LESSON, getLessonOffset(lessonNumber)],
  );

  return lessonRows.map((row) => ({
    id: row.id,
    kanji: getAnswerWord(row),
    kana: normalizeWord(row.hiragana),
    meaning: normalizeWord(row.mongolian),
  }));
}

export async function getQuizQuestions(
  level: SessionLevel,
  lessonNumber: number,
): Promise<QuizQuestion[]> {
  const db = await getVocabularyDb();
  const lessonRows = await db.getAllAsync<VocabularyRow>(
    `SELECT id, kanji, hiragana, mongolian, options
     FROM vocabulary
     WHERE level = ?
     ORDER BY id
     LIMIT ? OFFSET ?`,
    [level, ITEMS_PER_LESSON, getLessonOffset(lessonNumber)],
  );

  const hiraganaPool = uniqueNonEmpty(
    lessonRows.map((row) => normalizeWord(row.hiragana)),
  );
  const mongolianPool = uniqueNonEmpty(
    lessonRows.map((row) => normalizeWord(row.mongolian)),
  );

  const quizQuestions = lessonRows.map((row) => {
    const kanji = normalizeWord(row.kanji);
    const hiragana = normalizeWord(row.hiragana);
    const mongolian = normalizeWord(row.mongolian);
    const hasKanji = kanji.length > 0;

    const prompt = hasKanji ? kanji : hiragana;
    const answer = hasKanji ? hiragana : mongolian;
    const optionPool = hasKanji ? hiraganaPool : mongolianPool;

    let choices = [answer];
    const distractors = shuffleArray(
      optionPool.filter((candidate) => candidate !== answer),
    );

    choices = uniqueNonEmpty([...choices, ...distractors]).slice(0, 4);

    return {
      id: row.id,
      prompt,
      choices: shuffleArray(choices),
      answer,
    };
  });

  return shuffleArray(quizQuestions);
}
