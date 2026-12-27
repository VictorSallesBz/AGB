import eslint from "@electron-toolkit/eslint-config"
import eslintConfigPrettier from "@electron-toolkit/eslint-config-prettier"
import eslintPluginReact from "eslint-plugin-react"
import eslintPluginReactHooks from "eslint-plugin-react-hooks"
import tseslint from "typescript-eslint"

export default [
  { ignores: ["**/node_modules", "**/dist", "**/out", "**/.vscode", "docs/**"] },
  eslint,
  ...tseslint.configs.recommended,
  eslintPluginReact.configs.flat.recommended,
  eslintPluginReact.configs.flat["jsx-runtime"],
  { settings: { react: { version: "detect" } } },
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": eslintPluginReactHooks },
    rules: {
      ...eslintPluginReactHooks.configs.recommended.rules,
      // Checked by TypeScript
      "react/prop-types": "off",
      "react/no-unescaped-entities": "off",
      // Pages load their data from the main process when they open
      "react-hooks/set-state-in-effect": "off",
      // Data read from PowerShell, JSON files and caught errors has no known type
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  eslintConfigPrettier,
]
