// ────────────────────────────────────────────────────────────
//  TTSManager — 纯 AI TTS，无浏览器 SpeechSynthesis
//  单例模式，统一管理：缓存 / 播放 / 取消 / 并发控制
// ────────────────────────────────────────────────────────────

export class TTSManager {
  private static instance: TTSManager | null = null;

  static getInstance(): TTSManager {
    if (!TTSManager.instance) TTSManager.instance = new TTSManager();
    return TTSManager.instance;
  }

  // ── 内部状态 ──────────────────────────────────────────────
  #audio: HTMLAudioElement | null = null;
  #abortCtrl: AbortController | null = null;
  #generation = 0;
  #cache = new Map<string, string>();

  // ── 公开 API ──────────────────────────────────────────────

  /** 停止当前播放，取消进行中的请求 */
  stop(): void {
    if (this.#abortCtrl) {
      this.#abortCtrl.abort();
      this.#abortCtrl = null;
    }
    if (this.#audio) {
      try {
        this.#audio.pause();
        this.#audio.currentTime = 0;
      } catch {
        // ignore
      }
      this.#audio = null;
    }
  }

  /**
   * 播放单词发音。
   * 再次调用自动取消上一次。返回 true=播放成功，false=服务不可用。
   */
  async speak(text: string): Promise<boolean> {
    if (typeof window === "undefined") return false;

    // 1. 取消旧的
    this.stop();

    // 2. 并发标记
    const gen = ++this.#generation;
    const ac = new AbortController();
    this.#abortCtrl = ac;

    console.log(`[TTS] speak("${text}") gen=${gen}`);

    // 3. 查缓存
    let url = this.#cache.get(text) ?? null;

    if (url) {
      console.log(`[TTS] 缓存命中: "${text}"`);
    }

    // 4. 缓存未命中 → 请求服务端
    if (!url) {
      url = await this.#fetchAudio(text, ac.signal);

      // 被更新的 speak() 抢占，静默退出
      if (gen !== this.#generation) {
        console.log(`[TTS] gen=${gen} 被抢占，退出`);
        return true;
      }

      if (url) {
        this.#cache.set(text, url);
        console.log(`[TTS] 已缓存: "${text}"`);
      }
    }

    // fetch 完成，清除 abort 引用
    if (this.#abortCtrl === ac) this.#abortCtrl = null;

    if (!url) {
      console.warn(`[TTS] 无音频URL: "${text}"`);
      return false;
    }

    // 5. 播放前再次检查generation，防止被抢占后仍播放
    if (gen !== this.#generation) {
      console.log(`[TTS] gen=${gen} 播放前被抢占，退出`);
      return true;
    }

    // 6. 播放
    console.log(`[TTS] 开始播放: "${text}" gen=${gen}`);
    const result = await this.#play(url, gen);
    console.log(`[TTS] 播放结束: "${text}" gen=${gen} success=${result}`);
    return result;
  }

  // ── 内部方法 ──────────────────────────────────────────────

  /** 请求服务端 TTS，返回 data URL 或 null */
  async #fetchAudio(text: string, signal?: AbortSignal): Promise<string | null> {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30_000);

      // 如果外部 abort，同步取消内部超时控制器
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timer);
          return null;
        }
        signal.addEventListener("abort", () => ctrl.abort(), { once: true });
      }

      console.log(`[TTS] 请求服务端: "${text}"`);
      const res = await fetch("/api/ai/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.NEXT_PUBLIC_AI_PROXY_TOKEN
            ? { "x-ai-proxy-token": process.env.NEXT_PUBLIC_AI_PROXY_TOKEN }
            : {}),
        },
        body: JSON.stringify({ text }),
        signal: ctrl.signal,
      });

      clearTimeout(timer);

      if (!res.ok) {
        console.warn(`[TTS] 服务端错误: ${res.status}`);
        return null;
      }

      const data: { audioUrl?: string; error?: string } = await res.json();
      if (!data?.audioUrl) {
        console.warn(`[TTS] 服务端返回无audioUrl:`, data);
        return null;
      }

      console.log(`[TTS] 服务端返回音频: "${text}" (${data.audioUrl.length} chars)`);
      return data.audioUrl;
    } catch (e: any) {
      if (e?.name === "AbortError") {
        console.log(`[TTS] fetch被取消: "${text}"`);
      } else {
        console.warn(`[TTS] fetch失败: "${text}"`, e);
      }
      return null;
    }
  }

  /** 播放 Audio，等待结束/错误，返回是否成功 */
  #play(url: string, gen: number): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      // 播放前再次检查generation
      if (gen !== this.#generation) {
        console.log(`[TTS] #play gen=${gen} 被抢占，跳过`);
        resolve(true);
        return;
      }

      const audio = new Audio(url);
      this.#audio = audio;

      const cleanup = () => {
        if (this.#audio === audio) this.#audio = null;
      };

      // 定期检查generation，被抢占时自动停止
      const checkInterval = setInterval(() => {
        if (gen !== this.#generation) {
          console.log(`[TTS] #play gen=${gen} 播放中被抢占，停止`);
          clearInterval(checkInterval);
          cleanup();
          try {
            audio.pause();
            audio.currentTime = 0;
          } catch {}
          resolve(true);
        }
      }, 100);

      audio.onended = () => {
        clearInterval(checkInterval);
        cleanup();
        resolve(true);
      };
      audio.onerror = () => {
        clearInterval(checkInterval);
        cleanup();
        resolve(false);
      };
      audio.play().catch(() => {
        clearInterval(checkInterval);
        cleanup();
        resolve(false);
      });
    });
  }
}
