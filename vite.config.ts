import { fmt, lint } from "@nuomi1/config";
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    ...fmt,
    ignorePatterns: [...fmt.ignorePatterns, "zh_CN.*.json", "zh_CN.*.ics"],
  },
  lint: {
    ...lint,
    ignorePatterns: [...lint.ignorePatterns, "src"],
  },
  staged: {
    "*": "vp check --fix",
  },
});
