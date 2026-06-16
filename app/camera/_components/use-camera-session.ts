"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useWordStore, useAIConfigStore, useCameraStore } from "@/lib/store";
import { useToast } from "@/components/ui";
import type { CameraMode } from "./CameraTabs";

/**
 * useCameraSession — camera 页业务 hook。
 *
 * 状态存储在 Zustand useCameraStore 中，切页面不丢失。
 * 本 hook 仅负责订阅状态 + 附加 toast 提示。
 */
export function useCameraSession() {
  const words = useWordStore((s) => s.words);
  const aiConfig = useAIConfigStore((s) => s.aiConfig);
  const toast = useToast();
  const router = useRouter();

  const mode = useCameraStore((s) => s.mode);
  const preview = useCameraStore((s) => s.preview);
  const extracted = useCameraStore((s) => s.extracted);
  const loading = useCameraStore((s) => s.loading);
  const error = useCameraStore((s) => s.error);

  const aiEnabled = aiConfig?.enabled ?? true;

  const handleImage = useCallback(
    async (base64: string, dataUrl: string) => {
      if (!aiEnabled) {
        useCameraStore.getState().setMode("camera");
        toast.show({ type: "info", message: "AI 已关闭，请到设置中启用。" });
        return;
      }
      await useCameraStore.getState().handleImage(base64, dataUrl, aiConfig!);

      // Read results after the request completes
      const { extracted: result, error: err } = useCameraStore.getState();
      if (err) {
        toast.show({ type: "error", message: `${err}，请重试。` });
      } else if (result.length === 0) {
        toast.show({ type: "info", message: "未识别到单词，换一张试试。" });
      } else {
        toast.show({ type: "success", message: `识别到 ${result.length} 个单词` });
      }
    },
    [aiEnabled, aiConfig, toast],
  );

  const setMode = useCallback((m: CameraMode) => {
    useCameraStore.getState().setMode(m);
  }, []);

  const confirm = useCallback(async () => {
    const count = await useCameraStore.getState().confirm();
    toast.show({
      type: "success",
      message: `已加入 ${count} 个单词。`,
    });
  }, [toast]);

  const studyNow = useCallback(async () => {
    await useCameraStore.getState().studyNow();
    router.push("/study");
  }, [router]);

  const clear = useCallback(() => {
    useCameraStore.getState().clear();
  }, []);

  return {
    mode,
    setMode,
    preview,
    extracted,
    loading,
    words,
    handleImage,
    confirm,
    clear,
    studyNow,
    toast,
  };
}
