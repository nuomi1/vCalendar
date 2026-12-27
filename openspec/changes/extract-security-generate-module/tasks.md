# Tasks

## 1. 提取生成模块

- [x] 1.1 新建 `src/security/generate.ts`，迁入 `exportICS`、`exportJSON`、`generateCalendar`：写文件改用 `node:fs/promises` 的 `writeFile`，路径改用 `node:path` 的 `join`，`generateCalendar` 增加可选参数 `outputDir = "."`，三个函数均导出；验证 `vp check` 通过
- [x] 1.2 精简 `src/security/index.ts` 仅保留 `main` 与 `await runMain(main)`，从 `@/src/security/generate` 导入 `generateCalendar`；验证 `vp check` 通过且文件中不再定义导出/生成函数

## 2. 测试拆分与新增

- [x] 2.1 将 `tests/security/index.test.ts` 拆分为 `tests/security/types.test.ts`（schema 校验用例）与 `tests/security/utils.test.ts`（格式化与 `createICS`/`createJSON` 用例）并删除旧文件；验证 `vp test` 现有用例全部通过
- [x] 2.2 新增 `tests/security/generate.test.ts`，使用 `mkdtemp(join(tmpdir(), "vcalendar-"))` 临时目录测试 `exportICS`、`exportJSON` 写入内容以及 `generateCalendar` 生成 `zh_CN.{stocks,bonds,reits}.{ics,json}` 共 6 个文件（`try/finally` 清理）；验证 `vp test` 通过且仓库根目录不产生 `zh_CN.*` 文件

## 3. 集成验证

- [x] 3.1 运行 `vp check` 与 `vp test` 全部通过
- [x] 3.2 运行 `bun run src/security/index.ts --help` 验证 CLI 入口与 `main` 命令定义仍正常加载且不写入文件

## Workflow follow-up

- 评审通过后归档该 change。
