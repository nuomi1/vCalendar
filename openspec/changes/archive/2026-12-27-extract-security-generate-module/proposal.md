# Proposal

## Why

`src/security/index.ts` 同时承担 CLI 入口（`main`/`runMain`）、数据抓取编排与文件写出，顶层 `await runMain(main)` 使模块导入即执行 CLI，导出与生成流程无法被测试单独导入覆盖。现有 `tests/security/index.test.ts` 实际只测了 `utils.ts` 与 `types.ts`。

## What Changes

- 新增 `src/security/generate.ts`，迁入 `exportICS`、`exportJSON`、`generateCalendar` 并导出以便测试。
- `generateCalendar` 增加可选参数 `outputDir = "."`，默认输出位置与现有行为不变。
- 文件写入从 `Bun.file(...).write(...)` 改为 `node:fs/promises` 的 `writeFile`（Bun 与 Node 均可用），便于在 `vp test`（Node 运行时）下测试。
- `src/security/index.ts` 仅保留 `main` 与 `await runMain(main)`。
- 测试按模块拆分：`tests/security/types.test.ts`、`tests/security/utils.test.ts`、`tests/security/generate.test.ts`；新增基于临时目录的真实写入测试，覆盖 `exportICS`、`exportJSON` 与 `generateCalendar` 的 6 个文件命名与内容。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

无（纯内部重构与测试调整，CLI 行为与导出产物不变；`skip_specs: true`）。

## Impact

- 文件：`src/security/index.ts`、新增 `src/security/generate.ts`、`tests/security/*`
- API：`generate.ts` 导出 `exportICS`、`exportJSON`、`generateCalendar`；项目入口 `package.json` 的 `module`、CI 与 README 仍指向 `src/security/index.ts`，入口不变
- 依赖：无新增依赖，仅改用 Node 内置 `node:fs/promises`
- 规格：无需变更（导出文件名、格式与内容规则保持不变）
