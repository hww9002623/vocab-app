"use client";

import { memo, useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Volume2, X } from "lucide-react";
import type { Word, AIConfig } from "@/types";
import type { SM2Score } from "@/components/ui";
import { useTTS } from "@/lib/hooks";
import { Button } from "@/components/ui";

/* eslint-disable no-unused-vars */
const ADVANCE_MS = 1000;

type ScoreHandler = (_score: SM2Score) => void;

interface DictationModeProps {
  word: Word | undefined;
  aiConfig: AIConfig | null;
  onScore: ScoreHandler;
  onAdvance: () => void;
  onExit: () => void;
}

export const DictationMode = memo(function DictationMode({ word, aiConfig, onScore, onAdvance, onExit }: DictationModeProps) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const tts = useTTS();

  useEffect(() => {
    setInput("");
    setResult(null);
    tts.stop();
  }, [word?.id]);

  const playAudio = useCallback(() => {
    if (word) void tts.speak(word.text);
  }, [word?.text, tts]);

  if (!word) return null;

  const submit = () => {
    if (!input.trim() || result) return;
    const isCorrect = input.trim().toLowerCase() === word.text.toLowerCase();
    setResult(isCorrect ? "correct" : "wrong");
    onScore((isCorrect ? 4 : 1) as SM2Score);
  };

  return (
    <div className="reveal" aria-live="polite">
      <div className="mb-6 flex items-center justify-between text-xs text-ink-muted">
        <button type="button" onClick={onExit} aria-label="退出听写" className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-3 hover:text-ink">
          <ArrowLeft size={12} /> 退出
        </button>
        <span>听写</span>
        <span />
      </div>

      {result === null ? (
        <>
          <div className="mb-10 text-center">
            <button type="button" onClick={playAudio} className="mb-4 text-ink-muted hover:text-clay transition-colors">
              <Volume2 size={32} />
            </button>
            <p className="text-sm text-ink-muted">听发音，拼写出单词</p>
          </div>
          <div className="max-w-md mx-auto space-y-4">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
              placeholder="在这里输入单词..."
              className="w-full border border-rule/30 bg-paper-soft p-4 font-serif text-center text-2xl outline-none transition-colors focus:border-ink/40"
              autoFocus
            />
            <Button variant="ink" onClick={submit} disabled={!input.trim()} className="w-full">
              提交
            </Button>
          </div>
        </>
      ) : (
        <div
          key="reveal"
          className="auto-advance text-center"
          onAnimationEnd={() => onAdvance()}
        >
          {result === "correct" ? (
            <Check size={48} className="mx-auto text-mastered mb-4" />
          ) : (
            <div>
              <X size={48} className="mx-auto text-clay mb-4" />
              <p className="text-sm text-ink-muted">正确拼写：</p>
            </div>
          )}
          <p className="font-serif text-2xl mt-2">{word.text}</p>
          <p className="text-sm text-ink-soft mt-2">{word.definition}</p>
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
