// ESLint for a Vite + React + TypeScript app, plus the Node build scripts.
// (Replaces a Next.js config left over from a template, which crashed ESLint
// before it could lint anything.)
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      "public/**",
      "Race Files/**",
      "tools/race-scraper/**",
      "cluster-worksheets/**",
    ],
  },
  // The app.
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["src/**/*.{ts,tsx}", "vite.config.ts", "tailwind.config.ts"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  // Shared data modules: imported by both the app and the Node pipeline.
  {
    extends: [js.configs.recommended],
    files: ["src/**/*.{js,mjs}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser, ...globals.node },
    },
  },
  // Build and conversion scripts (Node).
  {
    extends: [js.configs.recommended],
    files: ["scripts/**/*.{js,mjs,cjs}", "*.{js,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.node,
    },
    rules: {
      // `_`-prefixed names and rest siblings ({ dropped: _x, ...kept }) are
      // the scripts' idiom for "deliberately unused".
      "no-unused-vars": ["error", {
        argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true,
      }],
    },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
  },
  {
    extends: [...tseslint.configs.recommended],
    files: ["scripts/**/*.ts"],
    languageOptions: { globals: globals.node },
  },
);
