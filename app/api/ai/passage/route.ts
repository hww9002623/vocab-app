// POST /api/ai/passage
// Body: { words: Array<{word, definition}>, difficulty: "easy"|"medium"|"hard" }
// Returns: { title, content, translation }

import type { NextRequest } from "next/server";
import { z } from "zod";
import { zhipuChat, isZhipuConfigured } from "@/lib/ai/zhipu";
import { GENERATE_PASSAGE_PROMPT } from "@/lib/ai/prompts";
import { checkAuth } from "@/lib/api-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  words: z
    .array(
      z.object({
        word: z.string().min(1),
        definition: z.string().min(1),
      })
    )
    .min(1)
    .max(50),
  difficulty: z.enum(["easy", "medium", "hard"]),
});

const ResponseSchema = z.object({
  title: z.string(),
  content: z.string().min(20),
  translation: z.string(),
});

export async function POST(req: NextRequest) {
  if (!isZhipuConfigured()) {
    return Response.json({ error: "AI not configured" }, { status: 503 });
  }
  if (!checkAuth(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ac = new AbortController();
  // passage is long-form; allow up to 60s
  const timer = setTimeout(() => ac.abort(), 60000);

  try {
    const raw = await req.json();
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { words, difficulty } = parsed.data;

    const wordList = words
      .map((w) => `${w.word} — ${w.definition}`)
      .join("\n");

    const content = await zhipuChat({
      model: "glm-4.5-air",
      messages: [
        { role: "system", content: GENERATE_PASSAGE_PROMPT },
        {
          role: "user",
          content: `用户词汇:\n${wordList}\n\n难度: ${difficulty}\n\n请生成文章:`,
        },
      ],
      temperature: 0.7,
      maxTokens: 3000,
      signal: ac.signal,
    });

    const cleaned = content
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();

    let parsed2: unknown;
    try {
      parsed2 = JSON.parse(cleaned);
    } catch {
      return Response.json(
        { error: "AI returned non-JSON", raw: cleaned.slice(0, 500) },
        { status: 500 }
      );
    }

    const validated = ResponseSchema.safeParse(parsed2);
    if (!validated.success) {
      return Response.json(
        { error: "AI response failed schema validation", details: validated.error.flatten() },
        { status: 500 }
      );
    }

    return Response.json(validated.data);
  } catch (e: any) {
    if (e?.name === "AbortError") {
      return Response.json({ error: "Timeout" }, { status: 504 });
    }
    return Response.json(
      { error: "AI error", message: e?.message || "Unknown" },
      { status: 500 }
    );
  } finally {
    clearTimeout(timer);
  }
}
