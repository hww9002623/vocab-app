"use client";

import { useCallback, useMemo, useState } from "react";
import { useWordStore, useSessionStore, useAIConfigStore, freshState } from "@/lib/store";
import { useHydration } from "@/lib/hooks";
import { sm2, getStatusFromState } from "@/lib/sm2";
import { ConfirmModal } from "@/components/ui";
import type { SM2Score } from "@/components/ui";
import type { StudyMode, Word } from "@/types";
import { ModeSelector } from "./_components/ModeSelector";
import { FlashcardMode } from "./_components/FlashcardMode";
import { QuizMode } from "./_components/QuizMode";
import { DictationMode } from "./_components/DictationMode";

const BATCH_SIZE = 10; // 每次学习 10 个单词

function uid(): string {
  try { return crypto.randomUUID(); } catch { return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }
}

export default function StudyPage() {
  useHydration();
  const words = useWordStore((s) => s.words);
  const states = useWordStore((s) => s.wordStates);
  const updateState = useWordStore((s) => s.updateState);
  const addToErrorBook = useWordStore((s) => s.addToErrorBook);
  const aiConfig = useAIConfigStore((s) => s.aiConfig);
  const addSession = useSessionStore((s) => s.addSession);

  const [mode, setMode] = useState<StudyMode | null>(null);
  const [queue, setQueue] = useState<Word[]>([]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [sessionId, setSessionId] = useState("");
  const [startTime, setStartTime] = useState(0);
  const [batchOffset, setBatchOffset] = useState(0); // 当前批次偏移量
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  // 按顺序排列的待学习单词（从前往后）
  const studyWords = useMemo(() => {
    return Object.values(words)
      .filter((w) => {
        const s = states[w.id];
        if (!s) return true;
        return s.addedToLibrary && s.status !== "mastered";
      })
      .sort((a, b) => a.createdAt - b.createdAt); // 按添加时间排序
  }, [words, states]);

  // 开始新一轮学习（自动取下一批 10 个）
  const startNextBatch = useCallback(
    (m: StudyMode) => {
      const batch = studyWords.slice(batchOffset, batchOffset + BATCH_SIZE);
      if (batch.length === 0) return; // 没有更多单词

      setMode(m);
      setQueue(batch);
      setIdx(0);
      setCorrect(0);
      setSessionId(uid());
      setStartTime(Date.now());
    },
    [studyWords, batchOffset],
  );

  // 首次选择模式
  const startSession = useCallback(
    (m: StudyMode) => {
      setBatchOffset(0);
      const batch = studyWords.slice(0, BATCH_SIZE);
      setMode(m);
      setQueue(batch);
      setIdx(0);
      setCorrect(0);
      setSessionId(uid());
      setStartTime(Date.now());
    },
    [studyWords],
  );

  const handleScore = useCallback(
    (word: Word, score: SM2Score) => {
      const cur = states[word.id] || freshState(word.id);
      const result = sm2({ ...cur, quality: score });
      const newStatus = getStatusFromState(result.repetitions, result.lapses);
      updateState(word.id, {
        ...result,
        status: newStatus,
        lastReviewed: Date.now(),
        history: [...cur.history, { date: Date.now(), mode: mode!, score }],
      });
      if (score < 3) {
        void addToErrorBook(word.id);
      }
      if (score >= 3) setCorrect((c) => c + 1);
    },
    [states, mode, updateState, addToErrorBook],
  );

  // 完成当前批次后自动进入下一批
  const advance = useCallback(() => {
    if (idx < queue.length - 1) {
      setIdx((i) => i + 1);
    } else {
      // 当前批次完成
      void addSession({
        id: sessionId,
        startedAt: startTime,
        endedAt: Date.now(),
        mode: mode!,
        wordsStudied: queue.length,
        correct,
        duration: Math.round((Date.now() - startTime) / 1000),
      });

      // 移动到下一批
      const newOffset = batchOffset + BATCH_SIZE;
      if (newOffset < studyWords.length) {
        setBatchOffset(newOffset);
        // 自动开始下一批
        const nextBatch = studyWords.slice(newOffset, newOffset + BATCH_SIZE);
        setQueue(nextBatch);
        setIdx(0);
        setCorrect(0);
        setSessionId(uid());
        setStartTime(Date.now());
      } else {
        // 所有单词学完
        setMode(null);
        setBatchOffset(0);
      }
    }
  }, [idx, queue.length, mode, sessionId, startTime, correct, addSession, batchOffset, studyWords]);

  const doExit = useCallback(() => {
    setMode(null);
    setBatchOffset(0);
    setExitConfirmOpen(false);
  }, []);

  const exit = useCallback(() => {
    if (idx > 0) {
      setExitConfirmOpen(true);
    } else {
      doExit();
    }
  }, [idx, doExit]);

  if (!mode) {
    const remaining = studyWords.length;
    return (
      <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
        <ModeSelector
          wordCount={remaining}
          onSelect={startSession}
        />
      </div>
    );
  }

  const currentWord = queue[idx];
  const globalIdx = batchOffset + idx;

  return (
    <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
      <ConfirmModal
        open={exitConfirmOpen}
        title="退出学习"
        description={`已学习 ${idx} 个单词，当前批次的进度不会保存。确定退出？`}
        confirmLabel="退出"
        cancelLabel="继续学习"
        onConfirm={doExit}
        onCancel={() => setExitConfirmOpen(false)}
      />
      <div className="mb-12 reveal">
        <div className="flex items-center justify-between mb-3">
          <button type="button" onClick={exit} aria-label="退出学习" className="min-h-[44px] min-w-[44px] px-3 text-xs text-ink-muted hover:text-ink">
            退出
          </button>
          <span className="smallcaps">
            {globalIdx + 1} / {studyWords.length}
          </span>
          <span className="text-xs text-ink-muted">{correct} 正确</span>
        </div>
        <div className="h-px bg-rule/20">
          <div
            className="h-px bg-clay transition-all duration-700"
            style={{ width: `${((globalIdx + 1) / studyWords.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="mx-auto max-w-lg">
        {mode === "flashcard" && currentWord && (
          <FlashcardMode
            word={currentWord}
            aiConfig={aiConfig}
            onScore={(score) => handleScore(currentWord, score)}
            onAdvance={advance}
            onExit={exit}
          />
        )}
        {mode === "quiz" && currentWord && (
          <QuizMode
            word={currentWord}
            pool={Object.values(words)}
            aiConfig={aiConfig}
            onScore={(score) => handleScore(currentWord, score)}
            onAdvance={advance}
            onExit={exit}
          />
        )}
        {mode === "dictation" && currentWord && (
          <DictationMode
            word={currentWord}
            aiConfig={aiConfig}
            onScore={(score) => handleScore(currentWord, score)}
            onAdvance={advance}
            onExit={exit}
          />
        )}
      </div>
    </div>
  );
}
