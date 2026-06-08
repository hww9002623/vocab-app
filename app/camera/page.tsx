"use client";

import { Loader2 } from "lucide-react";
import { useHydration } from "@/lib/hooks";
import { EmptyState } from "@/components/ui";
import { CameraTabs } from "./_components/CameraTabs";
import { CameraView } from "./_components/CameraView";
import { UploadView } from "./_components/UploadView";
import { PasteView } from "./_components/PasteView";
import { ExtractedList } from "./_components/ExtractedList";
import { useCameraSession } from "./_components/use-camera-session";

export default function CameraPage() {
  useHydration();
  const s = useCameraSession();
  const showInputs = !s.preview && !s.loading && s.extracted.length === 0;

  return (
    <div className="px-6 py-12 md:px-16 md:py-20 lg:px-24">
      <header className="mb-12 reveal">
        <div className="smallcaps mb-4">拍照提取</div>
        <h1 className="font-serif text-3xl font-light">从页面中提取单词</h1>
        <p className="mt-3 max-w-md text-sm text-ink-soft">
          拍摄、上传或粘贴课本页面，AI 会识别其中所有英文单词并添加到你的学习库中。
        </p>
      </header>

      {showInputs ? (
        <div className="max-w-2xl space-y-6 reveal reveal-1">
          <CameraTabs value={s.mode} onChange={s.setMode} />
          {s.mode === "camera" ? (
            <CameraView active onCapture={s.handleImage} onCancel={() => s.setMode("upload")} />
          ) : s.mode === "upload" ? (
            <UploadView onFile={s.handleImage} />
          ) : (
            <PasteView
              onPaste={s.handleImage}
              onError={(message) => s.toast.show({ type: "error", message })}
            />
          )}
        </div>
      ) : null}

      {s.loading ? (
        <div className="flex flex-col items-center gap-4 py-20 reveal">
          <Loader2 size={32} strokeWidth={1.5} className="animate-spin text-clay" />
          <p className="text-sm text-ink-soft">AI 正在识别页面内容...</p>
        </div>
      ) : null}

      {!s.loading && s.extracted.length > 0 ? (
        <ExtractedList
          words={s.extracted}
          existingWords={s.words}
          onConfirm={s.confirm}
          onCancel={s.clear}
          onStudyNow={s.studyNow}
        />
      ) : null}

      {!s.loading && s.preview && s.extracted.length === 0 ? (
        <EmptyState
          title="未识别到单词"
          hint="换一张更清晰的图片再试一次。"
          action={
            <button type="button" onClick={s.clear} className="btn-ghost text-xs">
              重新尝试
            </button>
          }
        />
      ) : null}
    </div>
  );
}
