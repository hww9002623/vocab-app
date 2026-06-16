// POST /api/ai/passage
// Body: { words: Array<{word, definition}>, difficulty: "easy"|"medium"|"hard", stream?: boolean }
// Returns (non-stream): { title, content, translation }
// Returns (stream): SSE stream of text chunks, final chunk is JSON { title, content, translation }

import type { NextRequest } from "next/server";
import { z } from "zod";
import { zhipuChat, zhipuChatStream, isZhipuConfigured } from "@/lib/ai/zhipu";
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
  stream: z.boolean().optional().default(false),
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
    const { words, difficulty, stream } = parsed.data;

    const wordList = words
      .map((w) => `${w.word} — ${w.definition}`)
      .join("\n");

    const systemPrompt = GENERATE_PASSAGE_PROMPT;
    const userContent = `用户词汇:\n${wordList}\n\n难度: ${difficulty}\n\n请生成文章:`;

    // ── Streaming mode ─────────────────────────────────────────
    if (stream) {
      console.log("[passage] 流式模式启动, words:", words.length, "difficulty:", difficulty);
      const body = await zhipuChatStream({
        model: "mimo-v2.5",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        temperature: 0.7,
        maxTokens: 3000,
        signal: ac.signal,
      });

      // Wrap the stream to accumulate content and emit SSE events
      let accumulated = "";
      const reader = body.getReader();
      const decoder = new TextDecoder();

      const sseStream = new ReadableStream({
        async pull(controller) {
          const { done, value } = await reader.read();
          if (done) {
            // Parse the accumulated JSON and send final event
            try {
              const cleaned = accumulated
                .replace(/```json\s*/gi, "")
                .replace(/```\s*/g, "")
                .trim();
              const parsed = JSON.parse(cleaned);
              const validated = ResponseSchema.safeParse(parsed);
              if (validated.success) {
                controller.enqueue(
                  new TextEncoder().encode(`data: ${JSON.stringify({ done: true, ...validated.data })}\n\n`)
                );
              } else {
                controller.enqueue(
                  new TextEncoder().encode(`data: ${JSON.stringify({ done: true, error: "Invalid AI response" })}\n\n`)
                );
              }
            } catch {
              controller.enqueue(
                new TextEncoder().encode(`data: ${JSON.stringify({ done: true, error: "AI returned non-JSON" })}\n\n`)
              );
            }
            controller.close();
            return;
          }

          const chunk = decoder.decode(value, { stream: true });
          accumulated += chunk;
          // Send each chunk as an SSE event
          controller.enqueue(
            new TextEncoder().encode(`data: ${JSON.stringify({ chunk })}\n\n`)
          );
        },
        cancel() {
          reader.cancel();
        },
      });

      return new Response(sseStream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // ── Non-streaming mode (original) ──────────────────────────
    const content = await zhipuChat({
      model: "mimo-v2.5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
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
