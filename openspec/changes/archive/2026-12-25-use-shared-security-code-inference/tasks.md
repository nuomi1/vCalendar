# Tasks

## 1. 切换到共享证券代码推断

- [x] 1.1 在 `src/security/utils.ts` 中改为从 `@nuomi1/utils/finance/security-code` 导入 `inferMarket` 与 `inferInstrumentType`，删除 `CODE_PREFIX_RULES`、`CodePrefixRule` 及本地同名函数，验证 `vp check` 无类型与规范错误
- [x] 1.2 删除 `src/security/types.ts` 中的 `Market`、`InstrumentType` 类型，验证 `vp check` 通过且无残留引用

## 2. 更新测试

- [x] 2.1 删除 `src/security/index.test.ts` 中 `inferMarket`、`inferInstrumentType` 两组测试，保留 `formatSummary`、`getUID`、`createJSON` 对推断结果的集成覆盖，验证 `vp test` 通过
- [x] 2.2 将 `createJSON` 测试夹具中的 `code: "001"` 改为 6 位有效代码（如 `"001312"`），验证该测试通过且不再因非 6 位代码抛错

## 3. 同步规格文档

- [x] 3.1 直接编辑 `openspec/specs/a-share-ipo-ingestion/spec.md` 的 Input Model Note，使其引用 `@nuomi1/utils/finance/security-code`（替换已退役的 `inference-rules` 模块），验证该文件不再出现 `inference-rules`
- [x] 3.2 归档前清理 `openspec/specs/inference-rules/spec.md` 中 `## Data Sources`、`## Data Structure` 章节及需求块内散落在场景之后的说明，确认该文件只保留 `## Purpose` 与规范需求块，供 `retire_capabilities` 检查通过

## 4. 集成验证

- [x] 4.1 运行 `vp check` 与 `vp test`，确认格式、lint、类型检查与全部测试通过
- [x] 4.2 运行 `openspec validate use-shared-security-code-inference --strict`，确认 change 的规格与任务通过校验

## Workflow follow-up

- 归档 change（`openspec archive use-shared-security-code-inference`），确认 `a-share-ipo-ingestion`、`json-export`、`ics-calendar-export` 的 delta 已合并，且 `openspec/specs/inference-rules/spec.md` 已删除（`openspec list --specs` 不再包含 `inference-rules`）。
