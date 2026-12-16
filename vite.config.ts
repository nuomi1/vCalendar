import { lint, fmt } from "@nuomi1/config";
import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt,
  lint: {
    ...lint,
    ignorePatterns: ["src"],
  },
  staged: {
    "*": "vp check --fix",
  },
});
