# Design

## Context

动机见 proposal.md。现状约束：

- `src/security/index.ts` 顶层 `await runMain(main)` 在导入时即启动 CLI，任何测试都无法直接导入该文件验证导出流程。
- `generateCalendar` 硬编码输出目录为 `"."`，文件写入依赖 Bun 运行时全局 `Bun.file`；项目测试通过 `vp test` 在 Node 运行时执行，没有 `Bun` 全局。
- `src/security/utils.ts` 负责格式化、序列化与 API 抓取，不含写文件与流程编排。

## Goals / Non-Goals

**Goals:**

- 让导出与生成逻辑位于无副作用的独立模块，可被测试直接导入。
- 在临时目录真实写入并验证 `exportICS`、`exportJSON`、`generateCalendar` 的产物。
- 保持 CLI 入口、默认输出位置（当前工作目录）与产物内容完全不变。

**Non-Goals:**

- 不拆分 `utils.ts`（格式化、ICS/JSON 生成、东方财富抓取仍留在原文件）。
- 不新增 CLI 参数或改变 `vcalendar` 命令行为。
- 不修复既有的测试时区依赖问题。

## Decisions

### Decision 1: 新建 `src/security/generate.ts` 承载导出与生成逻辑

**备选方案：**

- 方案 A：新建 `generate.ts` 迁入 `exportICS`、`exportJSON`、`generateCalendar`（本次选择）
- 方案 B：并入 `utils.ts`，会使其混入文件写入与流程编排，职责膨胀
- 方案 C：新建 `export.ts`，但用户明确不接受 `export` 作为文件名

**选择理由：** 三个函数共同构成"生成并写出 6 个文件"的单一职责，`generate.ts` 与核心函数 `generateCalendar` 同名，且与现有 `types.ts`/`utils.ts` 的命名风格一致。三个函数均使用 `export` 导出，供 `index.ts` 与测试导入。

### Decision 2: `generateCalendar` 增加可选 `outputDir` 参数

```typescript
async function generateCalendar(data: InputDataInput, outputDir = "."): Promise<void>
```

路径使用 `node:path` 的 `join(outputDir, "zh_CN.<stream>.<ext>")` 拼接。默认值 `"."` 保证 `main` 与现有 CLI 行为不变，测试可传入 `mkdtemp` 得到的临时目录，避免污染仓库根目录或依赖 `process.chdir`。

### Decision 3: 使用 `node:fs/promises` 的 `writeFile` 替代 `Bun.file`

**备选方案：**

- 方案 A：`writeFile`（本次选择）
- 方案 B：保留 `Bun.file`，测试中 `vi.stubGlobal("Bun", ...)` 模拟

**选择理由：** `node:fs/promises` 在 Bun 与 Node 运行时均原生可用，CLI 在 Bun 下行为不变，测试在 Node 下无需 mock。`writeFile` 写入字符串默认 UTF-8，与现有 `Bun.file(...).write(string)` 产物一致。

### Decision 4: 测试按源文件一一拆分

- `tests/security/types.test.ts`：`IPORecordSchema` / `InputDataSchema` 校验用例（原「输入 schema 校验」）。
- `tests/security/utils.test.ts`：`formatDate`、`formatSummary`、`formatDescription`、`createJSON`、`createICS` 相关用例。
- `tests/security/generate.test.ts`：使用 `mkdtemp(join(tmpdir(), "vcalendar-"))` 创建临时目录，`try/finally` 清理；验证 `exportICS` 写入的 ICS 含预期事件、`exportJSON` 写入的 JSON 为预期内容、`generateCalendar` 在目标目录生成 `zh_CN.{stocks,bonds,reits}.{ics,json}` 共 6 个文件且文件与对应流一致。原仅做字符串正则的「导出 - 文件命名」用例由真实写入断言替代。

## Risks / Trade-offs

- [输出目录不存在时 `writeFile` 失败] → 与现有 `Bun.file` 写入当前目录的行为一致（目录必须已存在）；测试使用已创建的临时目录，不额外引入 `mkdir` 逻辑。
- [`console.log` 在 `generateCalendar` 内输出] → 保持现状，不在本次范围调整日志方式。
- [`node:fs/promises` 在 Bun 下表现差异] → Bun 原生实现 Node 兼容 API，且 CI 入口仍以 `bun run src/security/index.ts` 验证端到端产物。
