// ────────────────────────────────────────────────────────────
//  Lexicon — TTS facade
//  speak() always uses browser SpeechSynthesis.
//  aiTTS/playAITTS proxy through /api/ai/tts (server-side Zhipu GLM-TTS).
//  stopSpeaking() halts both.
//
//  Public signatures preserved:
//    - speak(text, lang?, rate?)          // lang/rate optional, ignored server-side
//    - stopSpeaking()
//    - aiTTS(text, _config) -> audioUrl | null
//    - playAITTS(text, _config)
// ────────────────────────────────────────────────────────────

import { aiFetch } from "./ai/client";
import type { AIConfig } from "@/types";

let utterance: SpeechSynthesisUtterance | null = null;
let currentAudio: HTMLAudioElement | null = null;

export function speak(
  text: string,
  lang = "en-US",
  rate = 0.9
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve();
      return;
    }
    stopSpeaking();
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export function stopSpeaking() {
  if (typeof window === "undefined") return;
  window.speechSynthesis.cancel();
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {}
    currentAudio = null;
  }
}

// Server-side AI TTS. Returns a data:audio/wav;base64,... URL or null if
// the server returns an error / "not supported" payload.
export async function aiTTS(
  text: string,
  _config: AIConfig
): Promise<string | null> {
  try {
    const data = await aiFetch<{ audioUrl?: string; error?: string }>(
      "/api/ai/tts",
      { text }
    );
    if (data?.audioUrl) return data.audioUrl;
    return null;
  } catch (e) {
    console.error("aiTTS failed", e);
    return null;
  }
}

export async function playAITTS(
  text: string,
  _config: AIConfig
): Promise<void> {
  if (typeof window === "undefined") return;
  stopSpeaking();
  const url = await aiTTS(text, _config);
  if (!url) {
    // graceful degradation: fall back to browser TTS
    await speak(text);
    return;
  }
  const audio = new Audio(url);
  currentAudio = audio;
  await new Promise<void>((resolve) => {
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.play().catch(() => resolve());
  });
}
