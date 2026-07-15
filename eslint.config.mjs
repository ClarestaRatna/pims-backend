import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";
import pluginPrettier from "eslint-plugin-prettier";
import ConfigPrettier from "eslint-config-prettier";

export default defineConfig([
  ConfigPrettier,
  {
    files: ["**/*.{js,mjs,cjs}"],
    plugins: { prettier: pluginPrettier },
    // extends: ["js/recommended"],
    languageOptions: { globals: globals.node },
    rules: { "prettier/prettier": "error" },
  },
  { files: ["**/*.js"], languageOptions: { sourceType: "commonjs" } },
]);
