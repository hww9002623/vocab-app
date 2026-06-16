// POST /api/ai/tts
// Body: { text: string }
// Returns: { audioUrl: string }  (base64 data URL)

import type { NextRequest } from "next/server";
import { z } from "zod";
import { mimoTTS, isZhipuConfigured, ZhipuError } from "@/lib/ai/zhipu";
import { checkAuth } from "@/lib/api-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  text: z.string().min(1).max(1024),
  voice: z.string().optional(),
});

function arrayBufferToBase64(buf: ArrayBuffer): string {
  return Buffer.from(buf).toString("base64");
}

export async function POST(req: NextRequest) {
  if (!isZhipuConfigured()) {
    return Response.json({ error: "AI not configured" }, { status: 503 });
  }
  if (!checkAuth(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 30000);

  try {
    const raw = await req.json();
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { text, voice } = parsed.data;

    console.log(`[TTS] ▶ 请求发音: "${text}"`);

    const audio = await mimoTTS({ text, voice, signal: ac.signal });
    const base64 = arrayBufferToBase64(audio);
    const audioUrl = `data:audio/wav;base64,${base64}`;

    console.log(`[TTS] ✓ 返回音频: "${text}" (${base64.length} chars)`);

    return Response.json({ audioUrl });
  } catch (e: any) {
    if (e?.name === "AbortError") {
      return Response.json({ error: "Timeout" }, { status: 504 });
    }
    const detail = e instanceof ZhipuError ? e.message : e?.message || "Unknown";
    console.warn("[TTS] ✗ 错误:", detail);
    return Response.json({ error: "TTS failed", detail }, { status: 503 });
  } finally {
    clearTimeout(timer);
  }
}
