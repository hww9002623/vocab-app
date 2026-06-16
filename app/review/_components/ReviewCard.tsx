"use client";

import { memo, useCallback, useEffect, useState } from "react";
import { ArrowLeft, Volume2 } from "lucide-react";
import { Flashcard, ScoreButtons } from "@/components/ui";
import type { SM2Score } from "@/components/ui";
import { useTTS } from "@/lib/hooks";
import type { AIConfig, Word } from "@/types";

/* eslint-disable no-unused-vars */
const ADVANCE_MS = 300;

type ScoreHandler = (_score: SM2Score) => void;

interface ReviewCardProps {
  word: Word;
  aiConfig: AIConfig | null;
  onScore: ScoreHandler;
  onAdvance: () => void;
  onExit: () => void;
}

export const ReviewCard = memo(function ReviewCard({ word, aiConfig, onScore, onAdvance, onExit }: ReviewCardProps) {
  const [flipped, setFlipped] = useState(false);
  const [reveal, setReveal] = useState(false);
  const tts = useTTS();

  useEffect(() => {
    setFlipped(false);
    setReveal(false);
    tts.stop();
  }, [word.id]);

  const playAudio = useCallback(() => {
    void tts.speak(word.text);
  }, [word.text, tts]);

  const handleScore = (s: SM2Score) => {
    onScore(s);
    setReveal(true);
  };

  return (
    <div className="fade-in">
      <div className="mb-6 flex items-center justify-between text-xs text-ink-muted">
        <button type="button" onClick={onExit} className="flex items-center gap-1 hover:text-ink ripple-effect min-h-[44px] min-w-[44px] px-3">
          <ArrowLeft size={12} /> 退出
        </button>
        <button type="button" onClick={playAudio} className="flex items-center gap-1 hover:text-clay ripple-effect min-h-[44px] min-w-[44px] px-3">
          <Volume2 size={14} /> 听发音
        </button>
      </div>

      <Flashcard word={word} flipped={flipped} onFlip={() => setFlipped((f) => !f)} onPlayAudio={playAudio} />

      <div className="mt-8">
        {!flipped ? (
          <div className="flex justify-center text-xs text-ink-muted opacity-60">
            点击卡片翻面
          </div>
        ) : reveal ? (
          <div
            key="reveal"
            className="auto-advance flex justify-center"
            onAnimationEnd={() => onAdvance()}
          >
            <span className="text-xs text-ink-muted">下一题…</span>
          </div>
        ) : (
          <ScoreButtons onScore={handleScore} className="bounce-in" />
        )}
      </div>

      <style>{`
        @keyframes review-auto-advance {
          from { opacity: 1; }
          to { opacity: 1; }
        }
        .auto-advance {
          animation: review-auto-advance ${ADVANCE_MS}ms linear;
        }
      `}</style>
    </div>
  );
});
