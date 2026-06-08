"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useWordStore, useAIConfigStore } from "@/lib/store";
import { useToast } from "@/components/ui";
import { extractWordsFromImage } from "@/lib/ai";
import type { ExtractedWord, Word } from "@/types";
import type { CameraMode } from "./CameraTabs";

function normalizeId(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, "");
}

/**
 * useCameraSession — camera 页业务 hook。
 *
 * 包含输入方式（mode）、预览图、AI 识别结果、loading 状态，以及
 * processImage / addToLibrary / reset / studyNow 四个核心操作。
 */
export function useCameraSession() {
  const addWords = useWordStore((s) => s.addWords);
  const words = useWordStore((s) => s.words);
  const aiConfig = useAIConfigStore((s) => s.aiConfig);
  const toast = useToast();
  const router = useRouter();
  const [mode, setMode] = useState<CameraMode>("camera");
  const [preview, setPreview] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedWord[]>([]);
  const [loading, setLoading] = useState(false);

  const aiEnabled = aiConfig?.enabled ?? true;

  const handleImage = useCallback(
    async (base64: string, dataUrl: string) => {
      setPreview(dataUrl);
      if (!aiEnabled) {
        toast.show({ type: "info", message: "AI 已关闭，请到设置中启用。" });
        return;
      }
      setLoading(true);
      try {
        const result = await extractWordsFromImage(base64, aiConfig!);
        setExtracted(result);
        if (result.length === 0) {
          toast.show({ type: "info", message: "未识别到单词，换一张试试。" });
        } else {
          toast.show({ type: "success", message: `识别到 ${result.length} 个单词` });
        }
      } catch (err) {
        console.error("识别失败", err);
        const errorMsg = err instanceof Error ? err.message : "识别失败";
        toast.show({ type: "error", message: `${errorMsg}，请重试。` });
      } finally {
        setLoading(false);
      }
    },
    [aiEnabled, aiConfig, toast],
  );

  const confirm = useCallback(async () => {
    const newWords: Word[] = extracted.map((e) => ({
      id: normalizeId(e.word),
      text: e.word,
      pos: e.pos ? [e.pos] : [],
      definition: e.definition,
      tier: "custom" as const,
      tags: ["custom" as const],
      source: "ai-extracted" as const,
      createdAt: Date.now(),
    }));
    await addWords(newWords);
    setExtracted([]);
    setPreview(null);
    toast.show({
      type: "success",
      message: `已加入 ${newWords.length} 个单词。`,
    });
  }, [extracted, addWords, toast]);

  const studyNow = useCallback(async () => {
    // First confirm words to library, then navigate to study
    const newWords: Word[] = extracted.map((e) => ({
      id: normalizeId(e.word),
      text: e.word,
      pos: e.pos ? [e.pos] : [],
      definition: e.definition,
      tier: "custom" as const,
      tags: ["custom" as const],
      source: "ai-extracted" as const,
      createdAt: Date.now(),
    }));
    await addWords(newWords);
    setExtracted([]);
    setPreview(null);
    router.push("/study");
  }, [extracted, addWords, router]);

  const clear = useCallback(() => {
    setExtracted([]);
    setPreview(null);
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
