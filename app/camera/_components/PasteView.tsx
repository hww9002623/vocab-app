"use client";

import { useCallback } from "react";
import { Clipboard } from "lucide-react";
import { Button } from "@/components/ui";

interface PasteViewProps {
  onPaste: (_base64: string, _dataUrl: string) => void;
  onError: (_message: string) => void;
}

/**
 * PasteView — 从剪贴板读取图片（navigator.clipboard.read）。
 *
 * 失败时通过 onError 上报，由父组件用 Toast 展示。
 */
export function PasteView({ onPaste, onError }: PasteViewProps) {
  const handleClick = useCallback(async () => {
    try {
      if (!navigator.clipboard?.read) {
        onError("当前浏览器不支持读取剪贴板。");
        return;
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        for (const type of item.types) {
          if (type.startsWith("image/")) {
            const blob = await item.getType(type);
            const reader = new FileReader();
            reader.onload = (ev) => {
              const dataUrl = ev.target?.result as string;
              const base64 = dataUrl.split(",")[1] ?? "";
              onPaste(base64, dataUrl);
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
      }
      onError("剪贴板里没有图片。");
    } catch (err) {
      console.error("粘贴失败", err);
      onError("粘贴失败，请检查剪贴板权限。");
    }
  }, [onPaste, onError]);

  return (
    <div className="reveal">
      <p className="text-sm text-ink-soft mb-4">
        先用截图工具复制图片到剪贴板，再点击下方按钮粘贴识别。
      </p>
      <Button
        onClick={handleClick}
        leftIcon={<Clipboard size={16} strokeWidth={1.5} />}
      >
        从剪贴板粘贴
      </Button>
    </div>
  );
}
