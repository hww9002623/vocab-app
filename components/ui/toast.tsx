"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { clsx } from "clsx";

export type ToastType = "success" | "error" | "info";

export interface ToastInput {
  type?: ToastType;
  message: string;
  duration?: number;
}

interface ToastItem extends Required<Omit<ToastInput, "message">> {
  id: string;
  message: string;
}

interface ToastContextValue {
  show: (t: ToastInput) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TYPE_STYLES: Record<ToastType, string> = {
  success: "border-mastered/40 text-mastered",
  error: "border-clay/50 text-clay",
  info: "border-ink/30 text-ink",
};

const DEFAULT_DURATION = 3200;

/**
 * ToastProvider — 在 app/layout.tsx 顶层挂一次。
 * 子树用 useToast().show({...}) 触发通知。
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setItems((arr) => arr.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const show = useCallback(
    (t: ToastInput) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const item: ToastItem = {
        id,
        type: t.type ?? "info",
        message: t.message,
        duration: t.duration ?? DEFAULT_DURATION,
      };
      setItems((arr) => [...arr, item]);
      const timer = setTimeout(() => dismiss(id), item.duration);
      timersRef.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current.clear();
    };
  }, []);

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 flex-col items-center gap-2"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            onClick={() => dismiss(t.id)}
            className={clsx(
              "pointer-events-auto cursor-pointer border bg-paper-soft px-4 py-2 text-sm shadow-md reveal",
              TYPE_STYLES[t.type],
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * useToast — 在 ToastProvider 子树里调用，弹出通知。
 * 用法： const toast = useToast(); toast.show({type:"success", message:"已保存"});
 */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast 必须在 <ToastProvider> 子树里使用。");
  }
  return ctx;
}
