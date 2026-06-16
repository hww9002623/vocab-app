"use client";

import { useCallback, useEffect } from "react";
import { TTSManager } from "@/lib/tts";

export interface TTSHook {
  /** 播放发音。再次调用自动取消上一次。返回 true=成功，false=不可用。 */
  speak: (text: string) => Promise<boolean>;
  /** 停止当前播放 */
  stop: () => void;
}

/**
 * useTTS — TTS React Hook
 *
 * 每次调用 speak() 会自动取消前一次播放。
 * 组件卸载时自动停止。
 */
export function useTTS(): TTSHook {
  const tts = TTSManager.getInstance();

  const speak = useCallback(
    (text: string) => tts.speak(text),
    [tts],
  );

  const stop = useCallback(() => {
    tts.stop();
  }, [tts]);

  // 组件卸载时停止播放
  useEffect(() => {
    return () => {
      tts.stop();
    };
  }, [tts]);

  return { speak, stop };
}
