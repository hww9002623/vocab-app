"use client";

import { useCallback, useMemo, useState } from "react";
import { useWordStore, useSessionStore, useReadingStore, useAIConfigStore } from "@/lib/store";
import { useToast } from "@/components/ui";
import { generateReadingPassage, generateQuestions } from "@/lib/ai";
import { storage } from "@/lib/storage";

function uid(): string {
  try { return crypto.randomUUID(); } catch { return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }
}
import type {
  ReadingDifficulty,
  ReadingPassage,
  QuestionSet,
  Question as DBQuestion,
} from "@/types";
import type { QuestionItem } from "./QuestionView";

export type View = "list" | "reading" | "questions" | "result";

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+/g) ?? [];
}

function computeWrongWordIds(
  passage: ReadingPassage,
  questions: QuestionItem[],
  answers: Record<number, string>,
  knownWordIds: Set<string>,
): string[] {
  const ids = new Set<string>();
  const passageTokens = new Set(tokenize(passage.content));

  questions.forEach((q, i) => {
    if (answers[i] === q.answer) return;
    // 1. 错题题干 / 正确答案 / 解析里出现的、已在词库的单词
    const blob = `${q.stem} ${q.answer} ${q.explanation} ${(q.options ?? []).join(" ")}`;
    for (const token of tokenize(blob)) {
      if (knownWordIds.has(token)) ids.add(token);
    }
    // 2. 兜底：如果错题文本里没匹配上任何已学词（比如全中文题干），
    //    则从文章中取最长的 3 个已学词，确保至少能复习到"和错题相关"的词
    const matchedFromQuestion = [...ids].length > 0;
    if (!matchedFromQuestion) {
      const candidates = [...passageTokens]
        .filter((t) => knownWordIds.has(t))
        .sort((a, b) => b.length - a.length)
        .slice(0, 3);
      candidates.forEach((c) => ids.add(c));
    }
  });

  return [...ids];
}

/**
 * useReadingSession — 阅读训练会话的业务 hook。
 *
 * 抽离 page.tsx 的全部异步流程：生成文章 / 重看历史文章 / 提交答题
 * 并写入错题本。view + state + 操作函数集中在这里，page.tsx 只做渲染。
 */
export function useReadingSession() {
  const words = useWordStore((s) => s.words);
  const states = useWordStore((s) => s.wordStates);
  const addToErrorBook = useWordStore((s) => s.addToErrorBook);
  const readings = useReadingStore((s) => s.readings);
  const addReading = useReadingStore((s) => s.addReading);
  const preferredDifficulty = useReadingStore((s) => s.preferredDifficulty);
  const setPreferredDifficulty = useReadingStore((s) => s.setPreferredDifficulty);
  const addReadingSession = useSessionStore((s) => s.addReadingSession);
  const aiConfig = useAIConfigStore((s) => s.aiConfig);
  const toast = useToast();

  const [view, setView] = useState<View>("list");
  const [difficulty, setDifficultyState] = useState<ReadingDifficulty>(preferredDifficulty);

  const setDifficulty = useCallback((d: ReadingDifficulty) => {
    setDifficultyState(d);
    setPreferredDifficulty(d);
  }, [setPreferredDifficulty]);
  const [generating, setGenerating] = useState(false);
  const [streamText, setStreamText] = useState("");
  const [passage, setPassage] = useState<ReadingPassage | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [wrongWordIds, setWrongWordIds] = useState<string[]>([]);

  const aiEnabled = aiConfig?.enabled ?? true;

  const learnedWords = useMemo(
    () =>
      Object.values(words)
        .filter((w) => {
          const s = states[w.id];
          return (
            s &&
            (s.status === "learning" || s.status === "review" || s.status === "mastered")
          );
        })
        .map((w) => ({ word: w.text, definition: w.definition })),
    [words, states],
  );

  const generate = useCallback(async () => {
    if (!aiEnabled) {
      toast.show({ type: "info", message: "AI 已关闭，请到设置中启用。" });
      return;
    }
    if (learnedWords.length < 5) {
      toast.show({ type: "info", message: "至少学习 5 个词才能生成文章。" });
      return;
    }

    setGenerating(true);
    setView("reading");
    setStreamText("");
    setAnswers({});
    setWrongWordIds([]);

    try {
      const shuffled = [...learnedWords].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, Math.min(30, shuffled.length));
      const result = await generateReadingPassage(
        selected,
        difficulty,
        aiConfig!,
        (text) => setStreamText(text),
      );

      const newPassage: ReadingPassage = {
        id: uid(),
        title: result.title,
        content: result.content,
        translation: result.translation,
        difficulty,
        wordCount: result.content.split(/\s+/).filter(Boolean).length,
        vocabularyUsed: selected.map((w) => w.word),
        newWords: [],
        createdAt: Date.now(),
      };
      setPassage(newPassage);
      await addReading(newPassage);

      const qs = await generateQuestions(result.content, aiConfig!);
      setQuestions(qs);

      const dbQuestions: DBQuestion[] = qs.map((q, i) => ({
        id: `${newPassage.id}-${i}`,
        type: (q.type as DBQuestion["type"]) ?? "detail",
        stem: q.stem,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        score: 1,
      }));
      const set: QuestionSet = { passageId: newPassage.id, questions: dbQuestions };
      await storage.readings.saveQuestionSet(newPassage.id, set);

      setView("questions");
    } catch (err) {
      console.error("生成失败", err);
      toast.show({ type: "error", message: "生成失败，请重试。" });
      setStreamText("");
      setView("list");
    } finally {
      setGenerating(false);
    }
  }, [aiEnabled, aiConfig, difficulty, learnedWords, addReading, toast]);

  const selectReading = useCallback(
    async (id: string) => {
      const target = readings.find((r) => r.id === id);
      if (!target) return;
      setPassage(target);
      setAnswers({});
      setWrongWordIds([]);
      const saved = await storage.readings.getQuestionSet(id);
      if (saved && saved.questions.length > 0) {
        setQuestions(
          saved.questions.map((q) => ({
            type: q.type,
            stem: q.stem,
            options: q.options,
            answer: q.answer,
            explanation: q.explanation,
          })),
        );
      } else {
        toast.show({ type: "info", message: "这篇文章没有保存题目，仅查看正文。" });
        setQuestions([]);
      }
      setView("questions");
    },
    [readings, toast],
  );

  const setAnswer = useCallback((index: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [index]: value }));
  }, []);

  const submit = useCallback(async () => {
    if (!passage) return;
    const knownIds = new Set(Object.keys(states));
    const wrong = computeWrongWordIds(passage, questions, answers, knownIds);
    setWrongWordIds(wrong);

    const correct = questions.filter((q, i) => answers[i] === q.answer).length;
    addReadingSession({
      id: crypto.randomUUID(),
      passageId: passage.id,
      startedAt: Date.now(),
      answers: Object.fromEntries(
        Object.entries(answers).map(([k, v]) => [String(k), v]),
      ),
      score: correct,
      totalScore: questions.length,
      duration: 0,
      wrongWordIds: wrong,
    });

    for (const id of wrong) {
      try {
        await addToErrorBook(id);
      } catch (err) {
        console.error("写入错题本失败", id, err);
      }
    }

    if (wrong.length > 0) {
      toast.show({
        type: "info",
        message: `已加入 ${wrong.length} 个词到错题本。`,
      });
    }
    setView("result");
  }, [passage, questions, answers, states, addReadingSession, addToErrorBook, toast]);

  const backToList = useCallback(() => {
    setView("list");
    setPassage(null);
    setQuestions([]);
    setAnswers({});
    setWrongWordIds([]);
    setStreamText("");
  }, []);

  return {
    view,
    difficulty,
    setDifficulty,
    generating,
    streamText,
    passage,
    questions,
    answers,
    wrongWordIds,
    readings,
    learnedCount: learnedWords.length,
    generate,
    selectReading,
    setAnswer,
    submit,
    backToList,
  };
}
