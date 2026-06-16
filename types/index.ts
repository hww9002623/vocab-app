// ────────────────────────────────────────────────────────────
// Lexicon — Core Types
// ────────────────────────────────────────────────────────────

export type WordStatus = "new" | "learning" | "review" | "mastered";
export type StudyMode = "flashcard" | "quiz" | "dictation";
export type WordTier = "tier1" | "tier2" | "tier3" | "custom";
export type WordTag = WordTier | "高频" | "重点" | "拓展";
export type WordSource = "builtin" | "ai-extracted" | "manual";

export interface Word {
  id: string;            // normalized lowercase
  text: string;
  phonetic?: string;
  pos?: string[];        // ['v.', 'n.']
  definition: string;    // 中文释义
  example?: string;
  exampleCn?: string;
  tags: WordTag[];
  source: WordSource;
  tier: WordTier;
  createdAt: number;
  listId?: string;       // word list this word belongs to (undefined = builtin)
}

export interface WordListMeta {
  id: string;            // e.g. "list_1718000000000"
  name: string;          // user-visible label, e.g. "拍照识别 6/11"
  createdAt: number;
}

export interface WordState {
  wordId: string;
  status: WordStatus;
  ease: number;          // SM-2 ease factor (default 2.5)
  interval: number;      // days
  repetitions: number;
  lapses: number;
  nextReview: number;    // timestamp
  lastReviewed?: number;
  history: ReviewEvent[];
  addedToLibrary: boolean;
  inErrorBook: boolean;
}

export interface ReviewEvent {
  date: number;
  mode: StudyMode;
  score: number;         // 0-5 for SM-2
}

export interface StudySession {
  id: string;
  startedAt: number;
  endedAt?: number;
  mode: StudyMode;
  wordsStudied: number;
  correct: number;
  duration: number;
}

export interface AIConfig {
  baseUrl: string;
  apiKey: string;
  imageModel: string;
  chatModel: string;
  ttsModel: string;
  ttsVoice: string;
  enabled: boolean;
}

export type ReadingDifficulty = "easy" | "medium" | "hard";
export type QuestionType =
  | "main-idea"
  | "detail"
  | "vocab"
  | "cloze"
  | "translation";

export interface ReadingPassage {
  id: string;
  title: string;
  content: string;
  translation: string;
  difficulty: ReadingDifficulty;
  wordCount: number;
  vocabularyUsed: string[];
  newWords: { word: string; definition: string }[];
  createdAt: number;
}

export interface Question {
  id: string;
  type: QuestionType;
  stem: string;
  options?: string[];
  answer: string;
  explanation: string;
  score: number;
  clozeIndex?: number;
}

export interface QuestionSet {
  passageId: string;
  questions: Question[];
}

export interface ReadingSession {
  id: string;
  passageId: string;
  startedAt: number;
  endedAt?: number;
  answers: Record<string, string>;
  score: number;
  totalScore: number;
  duration: number;
  wrongWordIds: string[];
}

export interface ExtractedWord {
  word: string;
  phonetic?: string;
  pos?: string;
  definition: string;
}
