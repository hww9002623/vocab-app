"use client";

import { Camera, Upload, Clipboard } from "lucide-react";
import { Pill, type PillOption } from "@/components/ui";

export type CameraMode = "camera" | "upload" | "paste";

interface CameraTabsProps {
  value: CameraMode;
  onChange: (_next: CameraMode) => void;
}

const OPTIONS: PillOption<CameraMode>[] = [
  { value: "camera", label: "拍摄", icon: <Camera size={12} strokeWidth={1.5} /> },
  { value: "upload", label: "上传", icon: <Upload size={12} strokeWidth={1.5} /> },
  { value: "paste", label: "粘贴", icon: <Clipboard size={12} strokeWidth={1.5} /> },
];

/**
 * CameraTabs — 3 种图片输入方式切换。
 */
export function CameraTabs({ value, onChange }: CameraTabsProps) {
  return <Pill<CameraMode> options={OPTIONS} value={value} onChange={onChange} />;
}
