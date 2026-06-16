// POST /api/ai/extract
// Body: { image?: string, text?: string }  (image = base64 string without dataURL prefix)
// Returns: { words: ExtractedWord[] }

import type { NextRequest } from "next/server";
import { z } from "zod";
import { zhipuChat, isZhipuConfigured } from "@/lib/ai/zhipu";
import {
  EXTRACT_WORDS_FROM_IMAGE_PROMPT,
  EXTRACT_WORDS_FROM_TEXT_PROMPT,
} from "@/lib/ai/prompts";
import { checkAuth } from "@/lib/api-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z
  .object({
    image: z.string().min(1).optional(),
    text: z.string().min(1).optional(),
  })
  .refine((b) => !!(b.image || b.text), {
    message: "Either image or text is required",
  });

const ResponseSchema = z.object({
  words: z.array(
    z.object({
      word: z.string(),
      phonetic: z.string().optional(),
      pos: z.string().optional(),
      definition: z.string(),
    })
  ),
});

export async function POST(req: NextRequest) {
  if (!isZhipuConfigured()) {
    return Response.json({ error: "AI not configured" }, { status: 503 });
  }
  if (!checkAuth(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 60000); // 图片识别需要更长时间

  try {
    const raw = await req.json();
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { image, text } = parsed.data;
    const isImage = !!image;

    const model = "mimo-v2.5";
    const systemPrompt = isImage
      ? EXTRACT_WORDS_FROM_IMAGE_PROMPT
      : EXTRACT_WORDS_FROM_TEXT_PROMPT;

    const userContent = isImage
      ? [
          { type: "text" as const, text: "请提取图片中所有英文单词:" },
          {
            type: "image_url" as const,
            image_url: { url: `data:image/jpeg;base64,${image}` },
          },
        ]
      : text!;

    const content = await zhipuChat({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      temperature: 0.1, // 降低温度，提高响应速度
      maxTokens: 4000, // 增加 token 数量以容纳完整响应
      signal: ac.signal,
    });

    // Strip markdown fences if present
    const cleaned = content
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();

    let words: unknown = [];
    try {
      const json = JSON.parse(cleaned);
      words = json.words ?? [];
    } catch {
      return Response.json(
        { error: "AI returned non-JSON", raw: cleaned.slice(0, 500) },
        { status: 500 }
      );
    }

    const validated = ResponseSchema.safeParse({ words });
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
