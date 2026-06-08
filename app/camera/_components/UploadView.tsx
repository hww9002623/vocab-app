"use client";

import { useCallback, useRef } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui";

interface UploadViewProps {
  onFile: (_base64: string, _dataUrl: string) => void;
}

/**
 * UploadView — 文件选择 → FileReader → base64 → 上报。
 */
export function UploadView({ onFile }: UploadViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // 压缩图片后再上传，提升识别速度
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement("canvas");
        const MAX_SIZE = 1024;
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

        const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        const base64 = dataUrl.split(",")[1] ?? "";
        onFile(base64, dataUrl);
      };
      img.src = url;
    },
    [onFile],
  );

  return (
    <div className="reveal">
      <p className="text-sm text-ink-soft mb-4">
        选择课本页面或单词列表的图片，AI 会自动识别其中的英文单词。
      </p>
      <Button
        onClick={() => inputRef.current?.click()}
        leftIcon={<Upload size={16} strokeWidth={1.5} />}
      >
        选择图片
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleChange}
      />
    </div>
  );
}
