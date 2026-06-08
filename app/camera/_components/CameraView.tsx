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

      {/* Preview area */}
      {preview ? (
        <div className="mb-4">
          <img
            src={preview}
            alt="拍摄预览"
            className="w-full border border-rule/40"
          />
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-rule/40 bg-paper-deep/30 cursor-pointer active:bg-paper-deep/50 transition-colors"
          onClick={triggerCamera}
        >
          <Camera size={48} strokeWidth={1} className="text-ink-muted mb-4" />
          <p className="text-sm text-ink-muted">点击调用相机拍照</p>
          <p className="text-xs text-ink-muted mt-2">支持拍照或从相册选择</p>
        </div>
      )}

      <div className="mt-4 flex gap-3">
        <Button onClick={triggerCamera} leftIcon={<Camera size={16} strokeWidth={1.5} />}>
          {preview ? "重新拍摄" : "拍照"}
        </Button>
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
      </div>
    </div>
  );
}
