import { fmt, lint } from "@nuomi1/config";
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    ...fmt,
    ignorePatterns: [...fmt.ignorePatterns, "zh_CN.*.json", "zh_CN.*.ics"],
  },
  lint,
  resolve: {
    alias: {
      "@": import.meta.dirname,
    },
  },
  staged: {
    "*": "vp check --fix",
  },
});
