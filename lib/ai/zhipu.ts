// ────────────────────────────────────────────────────────────
//  Lexicon — Zhipu AI server adapter
//  Server-side only. Reads ZHIPU_API_KEY / ZHIPU_BASE_URL from env.
// ────────────────────────────────────────────────────────────

const DEFAULT_BASE_URL = "https://open.bigmodel.cn/api/paas/v4";

export interface ZhipuMessage {
  role: "system" | "user" | "assistant" | "tool";
  content:
    | string
    | Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      >;
}

export interface ZhipuChatOptions {
  model: string;
  messages: ZhipuMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
}

export class ZhipuError extends Error {
  status: number;
  code?: string;
  retryable: boolean;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryable = status >= 500 || status === 429;
  }
}

export function isZhipuConfigured(): boolean {
  return !!process.env.ZHIPU_API_KEY;
}

export async function zhipuChat(opts: ZhipuChatOptions): Promise<string> {
  const apiKey = process.env.ZHIPU_API_KEY;
  if (!apiKey) {
    throw new ZhipuError(503, "AI not configured (ZHIPU_API_KEY missing)", "unconfigured");
  }
  const baseUrl = (process.env.ZHIPU_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 4000,
      stream: false,
    }),
    signal: opts.signal,
  });

  if (!res.ok) {
    let errMsg = `Zhipu API ${res.status}`;
    let errCode: string | undefined;
    try {
      const j = await res.json();
      errMsg = j?.error?.message || j?.message || errMsg;
      errCode = j?.error?.code || String(j?.error?.code || "");
    } catch {
      try {
        errMsg = (await res.text()) || errMsg;
      } catch {}
    }
    throw new ZhipuError(res.status, errMsg, errCode);
  }

  const json = await res.json();
  const content = json?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new ZhipuError(502, "Empty content from Zhipu", "empty_content");
  }
  return content;
}

// TTS (text-to-speech) — returns raw audio bytes
// Uses external TTS API (OpenAI-compatible format)
export async function zhipuTTS(opts: {
  text: string;
  voice?: string;
  signal?: AbortSignal;
}): Promise<ArrayBuffer> {
  const ttsApiUrl = process.env.TTS_API_URL;
  const ttsApiKey = process.env.TTS_API_KEY;
  const ttsModel = process.env.TTS_MODEL || "mimo-v2.5-tts-voicedesign";

  if (!ttsApiUrl || !ttsApiKey) {
    throw new ZhipuError(503, "TTS not configured (TTS_API_URL or TTS_API_KEY missing)", "unconfigured");
  }

  const res = await fetch(ttsApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ttsApiKey}`,
    },
    body: JSON.stringify({
      model: ttsModel,
      messages: [
        { role: "user", content: opts.text.slice(0, 1024) }
      ],
      stream: false,
    }),
    signal: opts.signal,
  });

  if (!res.ok) {
    let errMsg = `TTS API ${res.status}`;
    try {
      const j = await res.json();
      errMsg = j?.error?.message || j?.message || errMsg;
    } catch {}
    throw new ZhipuError(res.status, errMsg);
  }

  // Handle OpenAI-compatible TTS response
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("audio/")) {
    return await res.arrayBuffer();
  }

  // JSON response: mimo TTS returns { choices: [{ message: { audio: { data: "base64..." } } }] }
  const json = await res.json();

  // mimo TTS format: choices[0].message.audio.data
  const audioData = json?.choices?.[0]?.message?.audio?.data;
  if (typeof audioData === "string" && audioData.length > 0) {
    // Use Buffer.from for Node.js compatibility (atob is Edge Runtime only)
    const bytes = Buffer.from(audioData, "base64");
    return bytes.buffer;
  }

  // fallback: json.audio (direct format)
  if (json.audio) {
    const bytes = Buffer.from(json.audio, "base64");
    return bytes.buffer;
  }

  throw new ZhipuError(502, "Unexpected TTS response format", "invalid_response");
}
