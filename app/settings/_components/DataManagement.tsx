"use client";

import { Download, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";

interface DataManagementProps {
  onExport: () => void | Promise<void>;
  onImport: () => void;
  onReset: () => void;
}

/**
 * DataManagement — 数据导入 / 导出 / 重置三连。
 *
 * 父组件负责弹窗确认与 toast 提示；这里只做按钮。
 */
export function DataManagement({ onExport, onImport, onReset }: DataManagementProps) {
  return (
    <section className="border-t border-rule/20 pt-8 reveal reveal-2">
      <div className="smallcaps mb-4">数据管理</div>
      <div className="space-y-3">
        <Button
          variant="ghost"
          onClick={onExport}
          leftIcon={<Download size={14} strokeWidth={1.5} />}
          className="w-full justify-start"
        >
          导出全部数据
        </Button>
        <Button
          variant="ghost"
          onClick={onImport}
          leftIcon={<Upload size={14} strokeWidth={1.5} />}
          className="w-full justify-start"
        >
          导入数据
        </Button>
        <Button
          variant="ghost"
          onClick={onReset}
          leftIcon={<Trash2 size={14} strokeWidth={1.5} />}
          className="w-full justify-start text-clay hover:!bg-clay hover:!text-paper hover:!border-clay"
        >
          清空所有数据
        </Button>
      </div>
    </section>
  );
}
