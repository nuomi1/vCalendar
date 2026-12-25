# Proposal

## Why

`@nuomi1/utils` 0.0.8 已提供 `finance/security-code`，其前缀规则表与本仓库完全一致。本仓库仍保留重复的规则表、`inferMarket` / `inferInstrumentType` 函数以及 `Market` / `InstrumentType` 类型，导致两地维护、行为分叉（本地缺少 6 位代码校验且使用中文错误文案）。同时 `inference-rules` 能力规格把上游逻辑写成本项目契约，需要随迁移一并退役，避免规格继续描述已经不存在的本地实现。

## What Changes

- 删除 `src/security/utils.ts` 中的 `CODE_PREFIX_RULES`、`CodePrefixRule`、`inferMarket`、`inferInstrumentType`，改为从 `@nuomi1/utils/finance/security-code` 导入同名函数。
- 删除 `src/security/types.ts` 中与上游重复的 `Market`、`InstrumentType` 类型。
- **BREAKING**：证券代码改为由上游函数校验，必须是 6 位数字；非法代码抛出英文错误 `Invalid security code: <code>` 或 `Unknown security code: <code>`，不再抛出本地中文 `无法识别的证券代码: <code>`。
- 删除本地 `inferMarket` / `inferInstrumentType` 单元测试（规则表与异常契约由上游包负责）；将 `createJSON` 测试里使用 3 位代码 `"001"` 的夹具改为 6 位代码。
- 退役 `inference-rules` 能力规格：通过 delta spec 移除全部 5 条需求，并在 change 的 `.openspec.yaml` 声明 `retire_capabilities: true`，归档时删除 `openspec/specs/inference-rules/spec.md`。
- 将 `a-share-ipo-ingestion`、`json-export`、`ics-calendar-export` 中对 `inference-rules` 模块的引用改为 `@nuomi1/utils/finance/security-code`，并在 `a-share-ipo-ingestion` 中新增证券代码必须为 6 位数字的约束。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `inference-rules`: 退役该能力，移除全部 5 条需求。
- `a-share-ipo-ingestion`: 市场与证券类型推断的依赖从本地 `inference-rules` 改为 `@nuomi1/utils/finance/security-code`，并明确证券代码 6 位数字约束。
- `json-export`: 派生字段 `market` / `instrumentType` 的推断来源改为 `@nuomi1/utils/finance/security-code`。
- `ics-calendar-export`: SUMMARY 中市场与证券类型的推断来源改为 `@nuomi1/utils/finance/security-code`。

## Impact

- 代码：`src/security/utils.ts`、`src/security/types.ts`、`src/security/index.test.ts`
- 依赖：无新增；继续使用 `@nuomi1/utils@^0.0.8`，使用其 `finance/security-code` 导出
- 规格：退役 `openspec/specs/inference-rules/`，修改 `a-share-ipo-ingestion`、`json-export`、`ics-calendar-export`
- 运行时：非法证券代码的校验更严格（必须 6 位数字），错误文案由中文变为英文，影响 CLI 报错输出
