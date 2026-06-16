"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Volume2, X } from "lucide-react";
import type { Word, AIConfig } from "@/types";
import type { SM2Score } from "@/components/ui";
import { useTTS } from "@/lib/hooks";

/* eslint-disable no-unused-vars */
const ADVANCE_MS = 800;
const OPTION_COUNT = 4;

type ScoreHandler = (_score: SM2Score) => void;

interface QuizModeProps {
  word: Word | undefined;
  pool: Word[];
  aiConfig: AIConfig | null;
  onScore: ScoreHandler;
  onAdvance: () => void;
  onExit: () => void;
}

function buildOptions(word: Word, pool: Word[]): string[] {
  const distractors = pool
    .filter((w) => w.id !== word.id && w.definition !== word.definition)
    .map((w) => w.definition);
  const shuffled = [...distractors].sort(() => Math.random() - 0.5);
  return [word.definition, ...shuffled.slice(0, OPTION_COUNT - 1)].sort(
    () => Math.random() - 0.5,
  );
}

export const QuizMode = memo(function QuizMode({ word, pool, aiConfig, onScore, onAdvance, onExit }: QuizModeProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const tts = useTTS();

  const options = useMemo(() => (word ? buildOptions(word, pool) : []), [word, pool]);

  useEffect(() => {
    setSelected(null);
    setReveal(false);
    tts.stop();
  }, [word?.id]);

  const playAudio = useCallback(() => {
    if (word) void tts.speak(word.text);
  }, [word?.text, tts]);

  if (!word) return null;

  const isCorrect = selected === word.definition;
  const handlePick = (opt: string) => {
    if (reveal) return;
    setSelected(opt);
    setReveal(true);
    const score = (opt === word.definition ? 4 : 1) as SM2Score;
    onScore(score);
  };

  return (
    <div className="reveal" aria-live="polite">
      <div className="mb-6 flex items-center justify-between text-xs text-ink-muted">
        <button type="button" onClick={onExit} aria-label="退出测验" className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-3 hover:text-ink">
          <ArrowLeft size={12} /> 退出
        </button>
        <span>看英文，选释义</span>
        <button type="button" onClick={playAudio} aria-label="播放发音" className="flex min-h-[44px] min-w-[44px] items-center justify-center px-3 hover:text-clay">
          <Volume2 size={14} />
        </button>
      </div>

      <div className="mb-10 text-center">
        <h2 className="font-serif text-4xl font-light">{word.text}</h2>
        {word.phonetic && (
          <span className="mt-3 block font-mono text-sm text-ink-muted">{word.phonetic}</span>
        )}
      </div>

      {reveal ? (
        <div
          key="reveal"
          className="auto-advance text-center"
          onAnimationEnd={() => onAdvance()}
        >
          {isCorrect ? (
            <Check size={48} className="mx-auto text-mastered mb-4" />
          ) : (
            <X size={48} className="mx-auto text-clay mb-4" />
          )}
          <p className="font-serif text-xl">{word.definition}</p>
        </div>
      ) : (
        <div className="space-y-2 max-w-md mx-auto">
          {options.map((opt, i) => (
            <button
              type="button"
              key={`${word.id}-${i}`}
              onClick={() => handlePick(opt)}
              className="w-full border border-rule/25 p-3 text-left text-sm transition-colors hover:border-ink/30"
            >
              <span className="ordinal mr-3 text-xs">{String.fromCharCode(65 + i)}.</span>
              {opt}
            </button>
          ))}
        </div>
      )}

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
});
