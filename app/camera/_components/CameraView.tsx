"use client";

import { useCallback, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui";

interface CameraViewProps {
  active: boolean;
  onCapture: (_base64: string, _dataUrl: string) => void;
  onCancel: () => void;
}

/**
 * CameraView — 移动端兼容的拍照组件。
 *
 * 使用 <input type="file" capture="environment"> 调用系统相机，
 * 无需 HTTPS，兼容所有移动端浏览器。
 */
export function CameraView({ active, onCapture, onCancel }: CameraViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // 压缩图片后再上传，提升识别速度
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement("canvas");
        const MAX_SIZE = 1600; // 提升到 1600px，确保课本文字 OCR 识别率
        let { width, height } = img;

        if (width > MAX_SIZE || height > MAX_SIZE) {
          if (width > height) {
            height = Math.round((height / width) * MAX_SIZE);
            width = MAX_SIZE;
          } else {
            width = Math.round((width / height) * MAX_SIZE);
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, width, height);

        // 压缩为 JPEG，质量 0.7
        const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        const base64 = dataUrl.split(",")[1] ?? "";
        setPreview(dataUrl);
        onCapture(base64, dataUrl);
      };
      img.src = url;
    },
    [onCapture]
  );

  const triggerCamera = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  if (!active) return null;

  return (
    <div className="relative max-w-2xl reveal">
      {/* Hidden file input with capture attribute for mobile camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* 取景框区域 */}
      <div className="relative mb-6">
        {preview ? (
          /* 拍摄预览 */
          <div className="relative">
            <img
              src={preview}
              alt="拍摄预览"
              className="w-full rounded-2xl object-cover"
              style={{ maxHeight: "400px" }}
            />
            {/* 角落标记 */}
            <div className="pointer-events-none absolute inset-3">
              <span className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-clay" />
              <span className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-clay" />
              <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-clay" />
              <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-clay" />
            </div>
            {/* 已拍摄指示 */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-leaf/90 px-2.5 py-1 text-xs text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              已拍摄
            </div>
          </div>
        ) : (
          /* 取景框占位 */
          <div
            className="flex w-full items-center justify-center rounded-2xl bg-ink/[0.03] cursor-pointer active:bg-ink/[0.06] transition-colors"
            style={{ aspectRatio: "3/4", maxHeight: "400px" }}
            onClick={triggerCamera}
          >
            <div className="text-center text-ink-muted">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-ink/15">
                <Camera size={28} strokeWidth={1.5} className="text-ink/30" />
              </div>
              <p className="text-sm">将课本页面放入取景框内</p>
              <p className="text-xs text-ink-muted/60 mt-1.5">点击任意位置调用摄像头</p>
            </div>
          </div>
        )}

        {/* 引导线（始终显示） */}
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-ink/10" />
        {/* 角落标记（无预览时显示） */}
        {!preview && (
          <div className="pointer-events-none absolute inset-3">
            <span className="absolute top-0 left-0 h-6 w-6 border-t-2 border-l-2 border-clay" />
            <span className="absolute top-0 right-0 h-6 w-6 border-t-2 border-r-2 border-clay" />
            <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-clay" />
            <span className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-clay" />
          </div>
        )}
      </div>

      {/* 拍照按钮 */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={triggerCamera}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-clay text-white shadow-lg shadow-clay/30 transition-transform active:scale-90"
        >
          <Camera size={28} strokeWidth={1.5} />
        </button>
      </div>

      <div className="mt-4 flex justify-center gap-3">
        {preview && (
          <Button
            variant="ghost"
            onClick={() => {
              setPreview(null);
              onCancel();
            }}
            leftIcon={<X size={16} strokeWidth={1.5} />}
          >
            取消
          </Button>
        )}
      </div>
    </div>
  );
}
