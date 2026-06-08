"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Volume2 } from "lucide-react";
import type { Word, AIConfig } from "@/types";
import type { SM2Score } from "@/components/ui";
import { Flashcard, ScoreButtons } from "@/components/ui";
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

export function FlashcardMode({ word, aiConfig, onScore, onAdvance, onExit }: FlashcardModeProps) {
  const [flipped, setFlipped] = useState(false);
  const [reveal, setReveal] = useState(false);
  const tts = useTTS(aiConfig);

  useEffect(() => {
    setFlipped(false);
    setReveal(false);
  }, [word?.id]);

  const playAudio = useCallback(() => {
    if (word) void tts.speak(word.text);
  }, [word, tts]);

  if (!word) return null;

  const handleScore = (s: SM2Score) => {
    onScore(s);
    setReveal(true);
  };

  return (
    <div className="reveal" aria-live="polite">
      <div className="mb-6 flex items-center justify-between text-xs text-ink-muted">
        <button type="button" onClick={onExit} aria-label="退出学习" className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-3 hover:text-ink">
          <ArrowLeft size={12} /> 退出
        </button>
        <button type="button" onClick={playAudio} aria-label="播放发音" className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-3 hover:text-clay">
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
          <ScoreButtons onScore={handleScore} className="reveal" />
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
      `}</style>
    </div>
  );
}
