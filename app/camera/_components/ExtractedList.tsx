"use client";

import { useCallback, useState } from "react";
import { Check, Plus, GraduationCap, Copy } from "lucide-react";
import type { ExtractedWord, Word } from "@/types";
import { Button, useToast } from "@/components/ui";

interface ExtractedListProps {
  words: ExtractedWord[];
  existingWords: Record<string, Word>;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  onStudyNow?: () => void;
}

function normalizeId(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

/**
 * ExtractedList — AI 识别结果列表 + 确认入库 / 清除 / 立即学习 / 一键复制。
 */
export function ExtractedList({
  words,
  existingWords,
  onConfirm,
  onCancel,
  onStudyNow,
}: ExtractedListProps) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const text = words.map((w) => `${w.word}  ${w.definition}`).join("\n");
    let ok = false;
    try {
      // HTTPS / localhost 下用 Clipboard API
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // HTTP fallback: 临时 textarea + execCommand
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.cssText = "position:fixed;left:-9999px;top:-9999px";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {}
    }
    if (ok) {
      setCopied(true);
      toast.show({ type: "success", message: "已复制到剪贴板" });
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.show({ type: "error", message: "复制失败，请长按文字手动选择" });
    }
  }, [words, toast]);

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center justify-between gap-3 bounce-in">
        <h2 className="font-serif text-xl shrink-0">识别出 {words.length} 个单词</h2>
        <div className="flex gap-2 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleCopy}
            leftIcon={copied ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}
            className="ripple-effect"
          >
            {copied ? "已复制" : "复制"}
          </Button>
          <Button
            size="sm"
            onClick={onConfirm}
            leftIcon={<Plus size={14} strokeWidth={1.5} />}
            className="ripple-effect"
          >
            全部加入词库
          </Button>
        </div>
      </div>
      <ul className="space-y-2">
        {words.map((w, i) => {
          const id = normalizeId(w.word);
          const exists = !!existingWords[id];
          return (
            <li
              key={`${id}-${i}`}
              className="stagger-item flex items-baseline gap-4 border-b border-rule/15 py-2"
            >
              <span className="font-serif text-sm italic text-ink-soft w-8 select-none">
                {i + 1}.
              </span>
              <div className="flex-1 min-w-0">
                <span className="font-serif text-base select-text">{w.word}</span>
                {w.phonetic ? (
                  <span className="ml-2 text-xs text-ink-muted font-mono select-text">{w.phonetic}</span>
                ) : null}
                {w.pos ? (
                  <span className="ml-2 text-xs text-ink-soft select-text">{w.pos}</span>
                ) : null}
                <span className="ml-3 text-sm text-ink-soft select-text">{w.definition}</span>
              </div>
              {exists ? (
                <Check size={14} strokeWidth={1.5} className="text-mastered bounce-in shrink-0" aria-label="已在词库" />
              ) : (
                <Plus size={14} strokeWidth={1.5} className="text-ink-soft shrink-0" aria-label="新词" />
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex gap-3 bounce-in" style={{ animationDelay: `${Math.min(words.length * 50, 500)}ms` }}>
        {onStudyNow ? (
          <Button
            size="sm"
            onClick={onStudyNow}
            leftIcon={<GraduationCap size={14} strokeWidth={1.5} />}
            className="ripple-effect"
          >
            立即学习
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" onClick={onCancel} className="ripple-effect">
          清除
        </Button>
      </div>
    </div>
  );
}
