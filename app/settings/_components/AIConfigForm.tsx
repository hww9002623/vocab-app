"use client";

import { useCallback } from "react";

interface AIConfigFormProps {
  enabled: boolean;
  onChange: (_enabled: boolean) => void;
}

/**
 * AIConfigForm — 精简版 AI 配置。
 *
 * 服务端代理（/api/ai/*）持有真正的 ZHIPU 凭据，客户端不再需要
 * 配置 baseUrl / 密钥 / model。这里只保留全局开关，允许用户彻底
 * 禁用 AI（关闭后所有 AI 调用按钮会变灰）。
 */
export function AIConfigForm({ enabled, onChange }: AIConfigFormProps) {
  const toggle = useCallback(() => onChange(!enabled), [enabled, onChange]);

  return (
    <section className="reveal reveal-1">
      <div className="smallcaps mb-4">AI 配置</div>
      <p className="text-sm text-ink-soft mb-5">
        AI 服务（拍照识词 / 阅读生成 / TTS）由部署方在服务端配置，客户端无需填写密钥。
        若你希望完全关闭 AI 相关功能，可在下方禁用。
      </p>

      <div
        className="flex items-center justify-between border border-rule/20 bg-paper-soft p-4 cursor-pointer active:bg-paper-deep transition-colors rounded-lg"
        onClick={toggle}
      >
        <div>
          <div className="font-serif text-base">AI 功能</div>
          <p className="mt-1 text-xs text-ink-soft">
            {enabled ? "AI 已启用，可使用拍照识词与阅读训练。" : "AI 已关闭，相关功能不可用。"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="切换 AI 启用状态"
          onClick={(e) => e.stopPropagation()}
          className={
            "relative inline-flex h-7 w-12 items-center rounded-full transition-colors " +
            (enabled ? "bg-clay" : "bg-rule/30")
          }
        >
          <span
            aria-hidden="true"
            className={
              "inline-block h-5 w-5 transform rounded-full bg-paper shadow-sm transition-transform " +
              (enabled ? "translate-x-6" : "translate-x-1")
            }
          />
        </button>
      </div>

      <p className="mt-3 text-xs text-ink-soft">
        如遇 AI 调用失败，请联系部署方检查服务端配置。
      </p>
    </section>
  );
}
