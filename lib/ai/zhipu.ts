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

  // 转换消息格式：user content 转为数组格式
  const messages = opts.messages.map((m) => {
    if (m.role === "user" && typeof m.content === "string") {
      return { ...m, content: [{ type: "text", text: m.content }] };
    }
    return m;
  });

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      model: opts.model,
      messages,
      temperature: opts.temperature ?? 0.7,
      max_completion_tokens: opts.maxTokens ?? 4000,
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

/**
 * Stream chat completion — returns a ReadableStream of text chunks.
 * Used for long-form content (passages) to show progressive output.
 */
export async function zhipuChatStream(
  opts: ZhipuChatOptions
): Promise<ReadableStream<Uint8Array>> {
  const apiKey = process.env.ZHIPU_API_KEY;
  if (!apiKey) {
    throw new ZhipuError(503, "AI not configured (ZHIPU_API_KEY missing)", "unconfigured");
  }
  const baseUrl = (process.env.ZHIPU_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

  console.log("[AI] 发送流式请求:", opts.model);

  // 转换消息格式：user content 转为数组格式
  const messages = opts.messages.map((m) => {
    if (m.role === "user" && typeof m.content === "string") {
      return { ...m, content: [{ type: "text", text: m.content }] };
    }
    return m;
  });

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      model: opts.model,
      messages,
      temperature: opts.temperature ?? 0.7,
      max_completion_tokens: opts.maxTokens ?? 4000,
      stream: true,
    }),
    signal: opts.signal,
  });

  console.log("[AI] 响应状态:", res.status);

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

  if (!res.body) {
    throw new ZhipuError(502, "No response body from Zhipu", "no_body");
  }

  // Transform SSE stream to plain text chunks
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;
        const data = trimmed.slice(6);
        if (data === "[DONE]") continue;

        try {
          const json = JSON.parse(data);
          const content = json?.choices?.[0]?.delta?.content;
          if (typeof content === "string" && content.length > 0) {
            controller.enqueue(new TextEncoder().encode(content));
          }
        } catch {
          // ignore parse errors in SSE stream
        }
      }
    },
    cancel() {
      reader.cancel();
    },
  });
}

// TTS (text-to-speech) — returns raw audio bytes
// Uses MiMo TTS API (Xiaomi)
export async function mimoTTS(opts: {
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

  // 重试机制：最多尝试3次
  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[TTS] ▶ 发送: text="${opts.text}" model=${ttsModel} attempt=${attempt}/${maxRetries}`);
      const result = await fetchTTSOnce(ttsApiUrl, ttsApiKey, ttsModel, opts);
      return result;
    } catch (e: any) {
      lastError = e;
      // 只对可重试的错误进行重试
      if (e instanceof ZhipuError && (e.code === "null_audio" || e.retryable)) {
        console.warn(`[TTS] ⚠ attempt ${attempt} failed, retrying...`);
        continue;
      }
      throw e;
    }
  }

  throw lastError || new ZhipuError(502, "TTS failed after retries", "max_retries");
}

async function fetchTTSOnce(
  ttsApiUrl: string,
  ttsApiKey: string,
  ttsModel: string,
  opts: { text: string; voice?: string; signal?: AbortSignal }
): Promise<ArrayBuffer> {
  const res = await fetch(ttsApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": ttsApiKey,
    },
    body: JSON.stringify({
      model: ttsModel,
      messages: [
        { role: "user", content: "You are a dictionary pronunciation engine. Pronounce the given word in standard American English, slowly and clearly. Only say the word, nothing else:" },
        { role: "assistant", content: opts.text.slice(0, 1024) }
      ],
      audio: { format: "wav", optimize_text_preview: true },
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
    console.error(`[TTS] ✗ API错误: ${res.status} ${errMsg}`);
    throw new ZhipuError(res.status, errMsg);
  }

  // Handle OpenAI-compatible TTS response
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("audio/")) {
    const buf = await res.arrayBuffer();
    console.log(`[TTS] ✓ 音频流: ${buf.byteLength} bytes`);
    return buf;
  }

  // JSON response: mimo TTS returns { choices: [{ message: { audio: { data: "base64..." } } }] }
  const json = await res.json();

  // mimo TTS format: choices[0].message.audio.data
  const audio = json?.choices?.[0]?.message?.audio;
  if (audio === null || audio === undefined) {
    console.error(`[TTS] ✗ audio为null，API未返回音频`);
    throw new ZhipuError(502, "TTS API returned null audio", "null_audio");
  }
  const audioData = audio?.data;
  if (typeof audioData === "string" && audioData.length > 0) {
    console.log(`[TTS] ✓ audio.data: ${audioData.length} chars`);
    const bytes = Buffer.from(audioData, "base64");
    return bytes.buffer;
  }

  // fallback: json.audio (direct format)
  if (json.audio) {
    console.log(`[TTS] ✓ json.audio: ${String(json.audio).length} chars`);
    const bytes = Buffer.from(json.audio, "base64");
    return bytes.buffer;
  }

  console.error(`[TTS] ✗ 未知响应格式:`, JSON.stringify(json).slice(0, 500));
  throw new ZhipuError(502, "Unexpected TTS response format", "invalid_response");
}
