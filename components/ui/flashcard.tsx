"use client";

import { Volume2 } from "lucide-react";
import { clsx } from "clsx";
import type { Word } from "@/types";

interface FlashcardProps {
  word: Word;
  flipped: boolean;
  onFlip: () => void;
  onPlayAudio?: () => void;
  className?: string;
}

/**
 * Flashcard — 3D 翻转闪卡，复用 globals.css 内的 .flip-3d 工具类。
 *
 * 正面：单词 + 音标 + 词性 + 喇叭按钮
 * 反面：单词 + 中文释义 + 例句
 */
export function Flashcard({ word, flipped, onFlip, onPlayAudio, className }: FlashcardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onFlip}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onFlip();
        }
      }}
      className={clsx("flip-3d cursor-pointer select-none", flipped && "flipped", className)}
      style={{ minHeight: "280px" }}
    >
      <div className="flip-3d-inner">
        {/* 正面 */}
        <div className="flip-3d-face flex flex-col items-center justify-center border border-rule/20 bg-paper-soft p-12">
          {onPlayAudio ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlayAudio();
              }}
              className="mb-6 text-ink-muted hover:text-clay transition-colors"
              aria-label="播放发音"
            >
              <Volume2 size={20} />
            </button>
          ) : null}
          <h2 className="font-serif text-4xl font-light">{word.text}</h2>
          {word.phonetic ? (
            <span className="mt-3 font-mono text-sm text-ink-muted">{word.phonetic}</span>
          ) : null}
          {word.pos && word.pos.length > 0 ? (
            <span className="mt-2 text-xs text-ink-muted">{word.pos.join(" / ")}</span>
          ) : null}
          <span className="mt-8 text-xs text-ink-muted opacity-50">点击翻面</span>
        </div>
        {/* 反面 */}
        <div className="flip-3d-face flip-3d-back flex flex-col items-center justify-center border border-rule/20 bg-paper-deep p-12">
          <h2 className="font-serif text-2xl mb-4">{word.text}</h2>
          <p className="text-lg text-ink-soft mb-2">{word.definition}</p>
          {word.example ? (
            <p className="mt-4 text-sm italic text-ink-muted max-w-sm text-center">
              &ldquo;{word.example}&rdquo;
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
