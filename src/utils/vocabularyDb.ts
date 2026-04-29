import {
    importDatabaseFromAssetAsync,
    openDatabaseAsync,
    type SQLiteDatabase,
} from "expo-sqlite";

const DB_NAME = "jlpt_vocab.db";

let dbPromise: Promise<SQLiteDatabase> | null = null;

async function initVocabularyDb(): Promise<SQLiteDatabase> {
  await importDatabaseFromAssetAsync(DB_NAME, {
    assetId: require("../../assets/jlpt_vocab.db"),
    forceOverwrite: __DEV__,
  });

  return openDatabaseAsync(DB_NAME);
}

export async function getVocabularyDb(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = initVocabularyDb();
  }

  return dbPromise;
}
