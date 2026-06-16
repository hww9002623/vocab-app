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
      className={clsx(
        "flip-3d cursor-pointer select-none",
        flipped && "flipped card-glow",
        className
      )}
      style={{ minHeight: "320px" }}
    >
      <div className="flip-3d-inner" style={{ minHeight: "320px" }}>
        {/* 正面 */}
        <div className="flip-3d-face flex flex-col items-center justify-center rounded-2xl border border-rule/20 bg-paper p-8 md:p-10 transition-shadow duration-300 hover:shadow-lg">
          {onPlayAudio ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlayAudio();
              }}
              className="mb-4 text-ink-muted hover:text-clay transition-colors"
              aria-label="播放发音"
            >
              <Volume2 size={20} />
            </button>
          ) : null}
          <h2 className="font-serif text-3xl md:text-4xl font-light text-center break-all max-w-full px-4">
            {word.text}
          </h2>
          {word.phonetic ? (
            <span className="mt-3 font-mono text-sm text-ink-muted text-center">{word.phonetic}</span>
          ) : null}
          {word.pos && word.pos.length > 0 ? (
            <span className="mt-2 text-xs text-ink-muted text-center">{word.pos.join(" / ")}</span>
          ) : null}
          <span className="mt-auto pt-6 text-xs text-ink-muted opacity-50">点击翻面</span>
        </div>
        {/* 反面 */}
        <div className="flip-3d-face flip-3d-back flex flex-col items-center justify-center rounded-2xl border border-rule/20 bg-ink p-8 md:p-10 text-paper">
          <h2 className="font-serif text-3xl md:text-4xl font-light text-center break-all max-w-full px-4">
            {word.text}
          </h2>
          {word.phonetic ? (
            <span className="mt-3 font-mono text-sm text-paper/60 text-center">{word.phonetic}</span>
          ) : null}
          <p className="text-lg text-paper/90 mt-4 text-center break-words max-w-full px-4 leading-relaxed">{word.definition}</p>
          {word.example ? (
            <p className="mt-4 text-sm italic text-paper/60 max-w-xs text-center break-words px-4 leading-relaxed">
              &ldquo;{word.example}&rdquo;
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
