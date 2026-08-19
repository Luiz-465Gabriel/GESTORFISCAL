import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const eslintConfig = existsSync("./node_modules/eslint-config-next")
  ? [...compat.extends("next/core-web-vitals", "next/typescript")]
  : [];

export default eslintConfig;
