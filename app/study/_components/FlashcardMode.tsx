"use client";

import { memo, useCallback, useEffect, useState } from "react";
import { ArrowLeft, Volume2 } from "lucide-react";
import type { Word, AIConfig } from "@/types";
import type { SM2Score } from "@/components/ui";
import { Flashcard, ScoreButtons, useToast } from "@/components/ui";
import { useTTS } from "@/lib/hooks";

/* eslint-disable no-unused-vars */
const ADVANCE_MS = 800;

type ScoreHandler = (_score: SM2Score) => void;

interface FlashcardModeProps {
  word: Word | undefined;
  aiConfig: AIConfig | null;
  onScore: ScoreHandler;
  onAdvance: () => void;
  onExit: () => void;
}

export const FlashcardMode = memo(function FlashcardMode({ word, aiConfig, onScore, onAdvance, onExit }: FlashcardModeProps) {
  const [flipped, setFlipped] = useState(false);
  const [reveal, setReveal] = useState(false);
  const tts = useTTS();
  const toast = useToast();

  useEffect(() => {
    setFlipped(false);
    setReveal(false);
    tts.stop();
  }, [word?.id]);

  const playAudio = useCallback(async () => {
    if (!word) return;
    const ok = await tts.speak(word.text);
    if (!ok) {
      toast.show({ type: "error", message: "发音服务不可用，请检查 AI 配置。" });
    }
  }, [word?.text, tts, toast]);

  if (!word) return null;

  const handleScore = (s: SM2Score) => {
    onScore(s);
    setReveal(true);
  };

  return (
    <div className="fade-in" aria-live="polite">
      <div className="mb-6 flex items-center justify-between text-xs text-ink-muted">
        <button type="button" onClick={onExit} aria-label="退出学习" className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-3 hover:text-ink ripple-effect">
          <ArrowLeft size={12} /> 退出
        </button>
        <button type="button" onClick={playAudio} aria-label="播放发音" className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-3 hover:text-clay ripple-effect">
          <Volume2 size={14} /> 听发音
        </button>
      </div>

      <Flashcard word={word} flipped={flipped} onFlip={() => setFlipped((f) => !f)} onPlayAudio={playAudio} />

      <div className="mt-6">
        {!flipped ? (
          <div className="flex justify-center text-xs text-ink-muted opacity-60">
            点击卡片翻面
          </div>
        ) : reveal ? (
          <div
            key="reveal"
            className="auto-advance flex justify-center py-3"
            onAnimationEnd={() => onAdvance()}
          >
            <span className="text-sm font-medium text-clay">下一题 →</span>
          </div>
        ) : (
          <div className="score-area">
            <p className="text-center text-xs text-ink-muted mb-3">你还记得这个单词吗？</p>
            <ScoreButtons onScore={handleScore} />
          </div>
        )}
      </div>

      <style>{`
        @keyframes study-auto-advance {
          from { opacity: 1; }
          to { opacity: 1; }
        }
        .auto-advance {
          animation: study-auto-advance ${ADVANCE_MS}ms linear;
        }
        @keyframes score-slide-up {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .score-area {
          animation: score-slide-up 400ms var(--ease-quiet) both;
        }
      `}</style>
    </div>
  );
});
