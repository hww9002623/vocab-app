"use client";

import { useCallback, useRef, useEffect } from "react";
import { speak, stopSpeaking, playAITTS } from "@/lib/tts";
import type { AIConfig } from "@/types";

/**
 * useTTS — 智能 TTS 钩子。
 *
 * - 若传入 aiConfig 且 enabled & apiKey：调用 AI TTS（playAITTS）
 * - 否则：调用浏览器 SpeechSynthesis
 *
 * 内部用 ref 锁避免重复播放；组件卸载时自动停止。
 */
export function useTTS(aiConfig?: AIConfig | null) {
  const lockedRef = useRef(false);

  const speakText = useCallback(
    async (text: string) => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      try {
        // 服务端代理模式：只要有 aiConfig 且 enabled 就走 AI TTS
        if (aiConfig?.enabled) {
          await playAITTS(text, aiConfig);
        } else {
          await speak(text);
        }
      } finally {
        lockedRef.current = false;
      }
    },
    [aiConfig],
  );

  const stop = useCallback(() => {
    stopSpeaking();
    lockedRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
      lockedRef.current = false;
    };
  }, []);

  return { speak: speakText, stop };
}
