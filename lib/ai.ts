// ────────────────────────────────────────────────────────────
//  Lexicon — Client-side AI facade
//  All calls go through /api/ai/* (server-side proxy).
//  The ZHIPU_API_KEY never leaves the server.
//
//  Public signatures are preserved for #4/#5 page callers:
//    - extractWordsFromImage(base64, _config)
//    - extractWordsFromText(text, _config)
//    - generateReadingPassage(words, difficulty, _config, onChunk?)
//    - generateQuestions(content, _config)
//    - chatCompletion(_config, messages, options?)
//
//  The `config` argument is currently ignored (server picks model).
//  Kept for backward compatibility with existing call sites.
// ────────────────────────────────────────────────────────────

import { aiFetch } from "./ai/client";
import type { AIConfig, ExtractedWord } from "@/types";

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content:
    | string
    | Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

// Used by #1 components that may still import this. Now just proxies to
// /api/ai/extract with a plain chat (text mode).
export async function chatCompletion(
  _config: AIConfig,
  messages: ChatMessage[],
  _options?: { stream?: boolean; onChunk?: (text: string) => void }
): Promise<string> {
  const userMsg = messages.find((m) => m.role === "user");
  let text = "";
  if (typeof userMsg?.content === "string") {
    text = userMsg.content;
  }
  // No dedicated chat endpoint; route through /api/ai/extract with text.
  const data = await aiFetch<{ words: ExtractedWord[] }>("/api/ai/extract", {
    text,
  });
  // Best-effort: serialize the words as a response string.
  return JSON.stringify({ words: data.words });
}

export async function extractWordsFromImage(
  base64: string,
  _config: AIConfig
): Promise<ExtractedWord[]> {
  try {
    const data = await aiFetch<{ words: ExtractedWord[] }>(
      "/api/ai/extract",
      { image: base64 }
    );
    return data.words ?? [];
  } catch (e) {
    console.error("extractWordsFromImage failed", e);
    return [];
  }
}

export async function extractWordsFromText(
  text: string,
  _config: AIConfig
): Promise<ExtractedWord[]> {
  try {
    const data = await aiFetch<{ words: ExtractedWord[] }>(
      "/api/ai/extract",
      { text }
    );
    return data.words ?? [];
  } catch (e) {
    console.error("extractWordsFromText failed", e);
    return [];
  }
}

export interface ReadingPassageResult {
  title: string;
  content: string;
  translation: string;
}

export async function generateReadingPassage(
  vocabulary: Array<{ word: string; definition: string }>,
  difficulty: string,
  _config: AIConfig,
  onChunk?: (text: string) => void
): Promise<ReadingPassageResult> {
  try {
    const data = await aiFetch<ReadingPassageResult>("/api/ai/passage", {
      words: vocabulary,
      difficulty,
    });
    // Server returns a single JSON; emulate streaming by emitting
    // a single chunk if a callback was provided. This preserves the
    // original streaming UX contract for page callers.
    if (onChunk) onChunk(data.content);
    return data;
  } catch (e) {
    console.error("generateReadingPassage failed", e);
    if (onChunk) onChunk("");
    return { title: "Reading", content: "", translation: "" };
  }
}

export interface Question {
  type: string;
  stem: string;
  options?: string[];
  answer: string;
  explanation: string;
}

export async function generateQuestions(
  content: string,
  _config: AIConfig
): Promise<Question[]> {
  try {
    const data = await aiFetch<{ questions: Question[] }>(
      "/api/ai/questions",
      { passage: content }
    );
    return data.questions ?? [];
  } catch (e) {
    console.error("generateQuestions failed", e);
    return [];
  }
}
