"use client";

import { useCallback, useState } from "react";
import { useAIConfigStore, useStatsStore } from "@/lib/store";
import { useHydration } from "@/lib/hooks";
import { useToast, ConfirmModal } from "@/components/ui";
import type { AIConfig } from "@/types";
import { AIConfigForm } from "./_components/AIConfigForm";
import { DataManagement } from "./_components/DataManagement";

const FALLBACK_AI_CONFIG: AIConfig = Object.freeze({
  baseUrl: "",
  visionModel: "",
  textModel: "",
  ttsModel: "",
  ttsVoice: "",
  enabled: true,
} as AIConfig);

export default function SettingsPage() {
  useHydration();
  const aiConfig = useAIConfigStore((s) => s.aiConfig);
  const setAIConfig = useAIConfigStore((s) => s.setAIConfig);
  const reset = useStatsStore((s) => s.reset);
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const enabled = aiConfig?.enabled ?? true;

  const handleEnabledChange = useCallback(
    async (next: boolean) => {
      const base = aiConfig ?? FALLBACK_AI_CONFIG;
      await setAIConfig({ ...base, enabled: next });
      toast.show({
        type: "success",
        message: next ? "AI 功能已启用。" : "AI 功能已关闭。",
      });
    },
    [aiConfig, setAIConfig, toast],
  );

  const handleExport = useCallback(async () => {
    try {
      const data = await (await import("@/lib/db")).db.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `词脉备份-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.show({ type: "success", message: "数据已导出。" });
    } catch (err) {
      console.error("导出失败", err);
      toast.show({ type: "error", message: "导出失败，请重试。" });
    }
  }, [toast]);

  const handleImport = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        await (await import("@/lib/db")).db.importAll(data);
        toast.show({ type: "success", message: "导入成功，即将刷新。" });
        setTimeout(() => window.location.reload(), 600);
      } catch (err) {
        console.error("导入失败", err);
        toast.show({ type: "error", message: "导入失败，请检查文件格式。" });
      }
    };
    input.click();
  }, [toast]);

  const requestReset = useCallback(() => setConfirmOpen(true), []);
  const cancelReset = useCallback(() => setConfirmOpen(false), []);
  const confirmReset = useCallback(async () => {
    setConfirmOpen(false);
    try {
      await reset();
      toast.show({ type: "success", message: "数据已清空，即将刷新。" });
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      console.error("重置失败", err);
      toast.show({ type: "error", message: "重置失败，请重试。" });
    }
  }, [reset, toast]);

  return (
    <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
      <header className="mb-12 reveal">
        <div className="smallcaps mb-4">设置</div>
        <h1 className="font-serif text-3xl font-light">配置</h1>
      </header>

      <div className="max-w-lg space-y-10">
        <AIConfigForm enabled={enabled} onChange={handleEnabledChange} />

        <DataManagement
          onExport={handleExport}
          onImport={handleImport}
          onReset={requestReset}
        />

        <section className="border-t border-rule/20 pt-8 reveal reveal-3">
          <div className="smallcaps mb-4">关于</div>
          <div className="text-sm text-ink-soft space-y-1">
            <p>
              <span className="font-serif">词脉</span> — 深圳职高英语词汇助手
            </p>
            <p>拍照提取单词、间隔重复背诵、AI 阅读训练，安静地掌握每一个词。</p>
            <p className="mt-2">基于 Next.js + Tailwind CSS + SM-2 间隔重复算法构建。</p>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="清空所有数据"
        description="这将删除所有学习记录、词库自定义、阅读历史和错题本。此操作不可撤销。"
        confirmLabel="清空"
        cancelLabel="取消"
        destructive
        onConfirm={confirmReset}
        onCancel={cancelReset}
      />
    </div>
  );
}
