// POST /api/ai/questions
// Body: { passage: string }
// Returns: { questions: Array<{ type, stem, options, answer, explanation }> }

import type { NextRequest } from "next/server";
import { z } from "zod";
import { zhipuChat, isZhipuConfigured } from "@/lib/ai/zhipu";
import { GENERATE_QUESTIONS_PROMPT } from "@/lib/ai/prompts";
import { checkAuth } from "@/lib/api-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  passage: z.string().min(20).max(8000),
});

const QuestionSchema = z.object({
  type: z.enum(["main-idea", "detail", "vocab", "cloze", "translation"]),
  stem: z.string().min(3),
  options: z.array(z.string().min(1)).length(4).optional(),
  answer: z.string().min(1),
  explanation: z.string(),
});

const ResponseSchema = z.object({
  questions: z.array(QuestionSchema).min(1).max(20),
});

export async function POST(req: NextRequest) {
  if (!isZhipuConfigured()) {
    return Response.json({ error: "AI not configured" }, { status: 503 });
  }
  if (!checkAuth(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 45000);

  try {
    const raw = await req.json();
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { passage } = parsed.data;

    const content = await zhipuChat({
      model: "glm-4.5-air",
      messages: [
        { role: "system", content: GENERATE_QUESTIONS_PROMPT },
        { role: "user", content: `文章:\n${passage}\n\n请生成题目:` },
      ],
      temperature: 0.5,
      maxTokens: 2500,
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
