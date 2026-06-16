// ────────────────────────────────────────────────────────────
//  Lexicon — Client-side AI fetch wrapper
//  Calls /api/ai/* with timeout, exponential-backoff retry, normalized errors.
// ────────────────────────────────────────────────────────────

export class AIError extends Error {
  code: string;
  status: number;
  retryable: boolean;
  constructor(code: string, message: string, status: number, retryable: boolean) {
    super(message);
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

export interface AIFetchOptions {
  timeoutMs?: number;
  retry?: number;
  signal?: AbortSignal;
}

function getToken(): string {
  // NEXT_PUBLIC_ is inlined at build time. Safe to expose — this is the
  // friendship token, not the AI provider key. Real ZHIPU_API_KEY stays server-side.
  return process.env.NEXT_PUBLIC_AI_PROXY_TOKEN || "";
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function aiFetch<T>(
  path: string,
  body: unknown,
  opts: AIFetchOptions = {}
): Promise<T> {
  const timeoutMs = opts.timeoutMs ?? 60000; // 图片识别需要更长时间
  const maxRetry = opts.retry ?? 2;
  const token = getToken();

  let lastErr: AIError | null = null;

  for (let attempt = 0; attempt <= maxRetry; attempt++) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    if (opts.signal) {
      if (opts.signal.aborted) {
        clearTimeout(timer);
        throw new AIError("aborted", "Aborted by caller", 0, false);
      }
      opts.signal.addEventListener("abort", () => ac.abort(), { once: true });
    }

    try {
      const res = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-ai-proxy-token": token } : {}),
        },
        body: JSON.stringify(body),
        signal: ac.signal,
      });

      // Try to parse JSON; tolerate empty
      let json: any = null;
      try {
        json = await res.json();
      } catch {
        // body not JSON; leave null
      }

      if (!res.ok) {
        const code = json?.code || `http_${res.status}`;
        const message =
          json?.error || json?.message || `Request failed with status ${res.status}`;
        const retryable = res.status >= 500 || res.status === 429;
        const err = new AIError(code, message, res.status, retryable);
        if (!retryable || attempt >= maxRetry) throw err;
        lastErr = err;
        await sleep(300 * Math.pow(2, attempt));
        continue;
      }

      return json as T;
    } catch (e: any) {
      if (e instanceof AIError) {
        if (!e.retryable || attempt >= maxRetry) throw e;
        lastErr = e;
      } else if (e?.name === "AbortError") {
        const err = new AIError(
          opts.signal?.aborted ? "aborted" : "timeout",
          opts.signal?.aborted ? "Aborted" : "Request timed out",
          0,
          true
        );
        if (attempt >= maxRetry) throw err;
        lastErr = err;
      } else {
        const err = new AIError(
          "network",
          e?.message || "Network error",
          0,
          true
        );
        if (attempt >= maxRetry) throw err;
        lastErr = err;
      }
      await sleep(300 * Math.pow(2, attempt));
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastErr ?? new AIError("unknown", "Unknown error", 0, false);
}

/**
 * Stream fetch — returns a ReadableStream for SSE responses.
 * Used for long-form content (passages) to show progressive output.
 */
export async function aiFetchStream(
  path: string,
  body: unknown,
  opts: AIFetchOptions = {}
): Promise<ReadableStream<Uint8Array>> {
  const timeoutMs = opts.timeoutMs ?? 60000;
  const token = getToken();

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  if (opts.signal) {
    if (opts.signal.aborted) {
      clearTimeout(timer);
      throw new AIError("aborted", "Aborted by caller", 0, false);
    }
    opts.signal.addEventListener("abort", () => ac.abort(), { once: true });
  }

  try {
    const res = await fetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "x-ai-proxy-token": token } : {}),
      },
      body: JSON.stringify({ ...(body as Record<string, unknown>), stream: true }),
      signal: ac.signal,
    });

    if (!res.ok) {
      let json: any = null;
      try {
        json = await res.json();
      } catch {}
      const code = json?.code || `http_${res.status}`;
      const message =
        json?.error || json?.message || `Request failed with status ${res.status}`;
      throw new AIError(code, message, res.status, res.status >= 500 || res.status === 429);
    }

    if (!res.body) {
      throw new AIError("no_body", "No response body", 0, false);
    }

    return res.body;
  } catch (e: any) {
    if (e instanceof AIError) throw e;
    if (e?.name === "AbortError") {
      throw new AIError(
        opts.signal?.aborted ? "aborted" : "timeout",
        opts.signal?.aborted ? "Aborted" : "Request timed out",
        0,
        true
      );
    }
    throw new AIError("network", e?.message || "Network error", 0, true);
  } finally {
    clearTimeout(timer);
  }
}
