"use client";

import { useCallback, useMemo, useState } from "react";
import { useWordStore, useAIConfigStore } from "@/lib/store";
import { useHydration } from "@/lib/hooks";
import { sm2, getStatusFromState } from "@/lib/sm2";
import { EmptyState, Button, ConfirmModal } from "@/components/ui";
import type { SM2Score } from "@/components/ui";
import { ReviewCard } from "./_components/ReviewCard";
import { ReviewStart, type ReviewSource } from "./_components/ReviewStart";
import { BookOpen } from "lucide-react";
import type { Word } from "@/types";

const SESSION_LIMIT = 30;

export default function ReviewPage() {
  useHydration();
  const words = useWordStore((s) => s.words);
  const states = useWordStore((s) => s.wordStates);
  const updateState = useWordStore((s) => s.updateState);
  const aiConfig = useAIConfigStore((s) => s.aiConfig);

  const [source, setSource] = useState<ReviewSource>("due");
  const [queue, setQueue] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const dueWordIds = useMemo(() => {
    const now = Date.now();
    return Object.values(states)
      .filter((s) => s.nextReview <= now && s.status !== "new")
      .sort((a, b) => a.nextReview - b.nextReview)
      .map((s) => s.wordId);
  }, [states]);

  const errorWordIds = useMemo(
    () => Object.values(states).filter((s) => s.inErrorBook).map((s) => s.wordId),
    [states],
  );

  const candidateIds = source === "due" ? dueWordIds : errorWordIds;
  const currentWord: Word | undefined = queue[idx] ? words[queue[idx]] : undefined;

  const startSession = useCallback((ids: string[]) => {
    setQueue(ids.slice(0, SESSION_LIMIT));
    setIdx(0);
    setDone(false);
    setStarted(true);
  }, []);

  const handleScore = useCallback(
    (word: Word, score: SM2Score) => {
      const cur = states[word.id];
      if (!cur) return;
      const result = sm2({ ...cur, quality: score });
      const newStatus = getStatusFromState(result.repetitions, result.lapses);
      void updateState(word.id, {
        ...result,
        status: newStatus,
        lastReviewed: Date.now(),
        history: [...cur.history, { date: Date.now(), mode: "flashcard", score }],
      });
    },
    [states, updateState],
  );

  const advance = useCallback(() => {
    if (idx < queue.length - 1) {
      setIdx((i) => i + 1);
    } else {
      setDone(true);
    }
  }, [idx, queue.length]);

  const doExit = useCallback(() => {
    setQueue([]);
    setIdx(0);
    setDone(false);
    setStarted(false);
    setExitConfirmOpen(false);
  }, []);

  const exit = useCallback(() => {
    if (idx > 0) {
      setExitConfirmOpen(true);
    } else {
      doExit();
    }
  }, [idx, doExit]);

  if (started && queue.length === 0) {
    return (
      <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
        <EmptyState
          icon={BookOpen}
          title="全部完成。"
          hint="目前没有需要复习的单词。"
          action={
            <Button variant="ghost" onClick={exit}>
              返回
            </Button>
          }
        />
      </div>
    );
  }

  if (done) {
    return (
      <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
        <div className="py-20 text-center reveal">
          <p className="font-serif text-2xl text-ink-soft">复习完成。</p>
          <p className="mt-3 text-sm text-ink-muted">你复习了 {queue.length} 个单词。</p>
          <Button variant="ghost" onClick={exit} className="mt-8">
            返回
          </Button>
        </div>
      </div>
    );
  }

  if (!started) {
    return (
      <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
        <ReviewStart
          source={source}
          onSourceChange={setSource}
          count={candidateIds.length}
          onStart={() => startSession(candidateIds)}
        />
      </div>
    );
  }

  if (!currentWord) return null;

  return (
    <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
      <ConfirmModal
        open={exitConfirmOpen}
        title="退出复习"
        description={`已复习 ${idx} 个单词，进度不会丢失。确定退出？`}
        confirmLabel="退出"
        cancelLabel="继续复习"
        onConfirm={doExit}
        onCancel={() => setExitConfirmOpen(false)}
      />

      <div className="mb-8 flex items-center justify-between reveal">
        <button type="button" onClick={exit} aria-label="退出复习" className="min-h-[44px] min-w-[44px] px-3 text-xs text-ink-muted hover:text-ink">
          退出
        </button>
        <span className="smallcaps">
          {idx + 1} / {queue.length}
        </span>
        <span className="text-xs text-ink-muted">{candidateIds.length} 个待复习</span>
      </div>
      <div className="h-px bg-rule/20 mb-12">
        <div
          className="h-px bg-clay transition-all duration-700"
          style={{ width: `${((idx + 1) / queue.length) * 100}%` }}
        />
      </div>

      <div className="mx-auto max-w-lg">
        <ReviewCard
          word={currentWord}
          aiConfig={aiConfig}
          onScore={(score) => handleScore(currentWord, score)}
          onAdvance={advance}
          onExit={exit}
        />
      </div>
    </div>
  );
}
