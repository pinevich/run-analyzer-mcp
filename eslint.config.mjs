import js from "@eslint/js";
import babel from "@babel/eslint-parser";
import { defineConfig } from "eslint/config";
import globals from "globals";

export default defineConfig(
  { ignores: ["dist/**", "lib/**", ".wrangler/**", "coverage/**", "site/**"] },
  {
    files: ["**/*.{js,mjs,ts}"],
    extends: [js.configs.recommended],
    rules: {
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-duplicate-imports": "error",
      "no-throw-literal": "error",
      "prefer-const": "error",
    },
  },
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    files: ["**/*.ts"],
    languageOptions: {
      parser: babel,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          babelrc: false,
          configFile: false,
          parserOpts: { plugins: ["typescript"] },
        },
      },
    },
    // tsc understands type-only references and checks unused declarations.
    rules: { "no-undef": "off", "no-unused-vars": "off" },
  },
  {
    files: ["src/**/*.ts"],
    ignores: ["src/key.ts", "src/stdio.ts", "src/cli/**"],
    rules: {
      "no-console": "error",
      "no-restricted-globals": ["error", "process", "Buffer", "require"],
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["node:*", "fs", "fs/*", "process", "**/key.ts", "**/stdio.ts", "**/stdio"],
          message: "Keep Node APIs and local credentials in the stdio entry point or key loader.",
        }],
      }],
    },
  },
);
