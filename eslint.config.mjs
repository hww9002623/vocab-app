import nextPlugin from "eslint-config-next";
import prettierConfig from "eslint-config-prettier";

const nextConfig = nextPlugin;

const reactCompilerRules = {
  // 启用关键的 React Compiler 规则
  "react-hooks/purity": "warn",
  "react-hooks/set-state-in-effect": "warn",
  "react-hooks/immutability": "warn",
  "react-hooks/preserve-manual-memoization": "warn",
  "react-hooks/refs": "warn",
  "react-hooks/set-state-in-render": "warn",
  "react-hooks/preserve-deps": "error",
  "react-hooks/use-memo": "warn",
  // 保留关闭的规则（可能产生误报或与项目不兼容）
  "react-hooks/error-boundaries": "off",
  "react-hooks/static-components": "off",
  "react-hooks/component-hook-factories": "off",
  "react-hooks/incompatible-library": "off",
  "react-hooks/globals": "off",
  "react-hooks/unsupported-syntax": "off",
  "react-hooks/config": "off",
  "react-hooks/gating": "off",
  "react-hooks/error-boundaries-no-continue": "off",
  "react-hooks/set-state-in-ref-callback": "off",
};

/** @type {import("eslint").Linter.Config[]} */
const config = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "out/**",
      "build/**",
      "coverage/**",
      "*.log",
      ".DS_Store",
    ],
  },
  ...nextConfig,
  prettierConfig,
  {
    rules: {
      "no-unused-vars": "warn",
      "react-hooks/exhaustive-deps": "warn",
      ...reactCompilerRules,
    },
  },
  {
    files: ["lib/**/*.ts", "lib/**/*.tsx"],
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
  {
    ignores: ["docs/**"],
  },
];

export default config;
