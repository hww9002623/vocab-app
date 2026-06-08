"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui";
import { useToast } from "@/components/ui";
import { useWordStore } from "@/lib/store";
import { storage } from "@/lib/storage";
import type { Word, WordTier, WordSource } from "@/types";

type ImportFormat = "csv" | "json";

const TIER_SET: ReadonlySet<WordTier> = new Set<WordTier>(["tier1", "tier2", "tier3", "custom"]);
const SOURCE_SET: ReadonlySet<WordSource> = new Set<WordSource>(["builtin", "ai-extracted", "manual"]);

function normalizeId(text: string): string {
  return text.trim().toLowerCase();
}

function asTier(v: unknown, fallback: WordTier = "custom"): WordTier {
  return typeof v === "string" && TIER_SET.has(v as WordTier) ? (v as WordTier) : fallback;
}

function asSource(v: unknown, fallback: WordSource = "manual"): WordSource {
  return typeof v === "string" && SOURCE_SET.has(v as WordSource) ? (v as WordSource) : fallback;
}

function asStringArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === "string");
  if (typeof v === "string" && v.length > 0) return v.split(/[\/,]/).map((s) => s.trim()).filter(Boolean);
  return [];
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuote) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuote = false;
        }
      } else {
        cur += ch;
      }
    } else {
      if (ch === ",") {
        out.push(cur);
        cur = "";
      } else if (ch === '"') {
        inQuote = true;
      } else {
        cur += ch;
      }
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function wordFromRow(headers: string[], row: string[]): Word | null {
  const get = (key: string): string => {
    const idx = headers.indexOf(key);
    return idx >= 0 ? (row[idx] ?? "") : "";
  };
  const text = get("text");
  if (!text) return null;
  const id = get("id") || normalizeId(text);
  const tier = asTier(get("tier"));
  const source = asSource(get("source"));
  const createdAtRaw = Number(get("createdAt"));
  const createdAt = Number.isFinite(createdAtRaw) && createdAtRaw > 0 ? createdAtRaw : Date.now();
  return {
    id,
    text,
    phonetic: get("phonetic") || undefined,
    pos: asStringArray(get("pos") || get("partOfSpeech")),
    definition: get("definition") || "（无释义）",
    example: get("example") || undefined,
    exampleCn: get("exampleCn") || undefined,
    tags: asStringArray(get("tags")) as Word["tags"],
    source,
    tier,
    createdAt,
  };
}

function parseCsv(text: string): Word[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const out: Word[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    const w = wordFromRow(headers, row);
    if (w) out.push(w);
  }
  return out;
}

function isWordArray(v: unknown): v is Word[] {
  return Array.isArray(v) && v.every((x) => x && typeof x === "object" && typeof (x as Word).text === "string");
}

function parseJson(text: string): Word[] {
  const data = JSON.parse(text);
  if (Array.isArray(data)) return isWordArray(data) ? data : [];
  if (data && Array.isArray((data as { words?: unknown }).words)) {
    const arr = (data as { words: unknown[] }).words;
    return isWordArray(arr) ? arr : [];
  }
  return [];
}

function detectFormat(filename: string): ImportFormat {
  return filename.toLowerCase().endsWith(".json") ? "json" : "csv";
}

export function LibraryImportButton() {
  const addWords = useWordStore((s) => s.addWords);
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onPick = () => fileRef.current?.click();

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const fmt = detectFormat(file.name);
      const words = fmt === "json" ? parseJson(text) : parseCsv(text);
      if (words.length === 0) {
        toast.show({ type: "error", message: "未解析到任何单词，请检查文件格式。" });
        return;
      }
      await storage.words.upsert(words);
      await addWords(words);
      toast.show({ type: "success", message: `已导入 ${words.length} 个单词。` });
    } catch (err) {
      console.error(err);
      toast.show({ type: "error", message: "格式错误：文件无法解析。" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.json,application/json,text/csv"
        onChange={onFile}
        className="hidden"
        aria-hidden
      />
      <Button
        variant="outline"
        size="sm"
        onClick={onPick}
        loading={busy}
        leftIcon={<Upload size={14} strokeWidth={1.5} />}
      >
        导入
      </Button>
    </>
  );
}
