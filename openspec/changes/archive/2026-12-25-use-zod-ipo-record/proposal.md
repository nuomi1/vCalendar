# Proposal

## Why

当前 `IPORecord` 只有 TypeScript 接口定义，运行时约束分散在 `src/security/index.ts` 的 `validateIssuanceDate`、`checkDuplicateUID`、`processRecords` 手写检查以及 `src/security/utils.ts` 的 `getUID` 辅助函数中，类型与校验规则容易漂移。项目已使用 zod 作为输入校验的单一来源，改为用 zod schema 定义 `IPORecord` 并承担全部输入校验，可以删掉这些分散的手写校验函数，让非法数据在进入导出流程前统一失败。

## What Changes

- 在 `src/security/types.ts` 中用 zod schema 定义 `IPORecord`（`IPORecordSchema` / `InputDataSchema`），通过 `z.infer` 导出 `IPORecord`、`InputData` 类型，通过 `z.input` 导出原始输入类型 `IPORecordInput`、`InputDataInput`；解析时通过 `withComputedProperty` 为记录派生只读非枚举 `id` 属性（`<code>.<market>`，不参与 JSON 序列化）。
- 将以下校验迁入 zod schema，在 `schema.parse` 时执行：
  - 发行日存在且为有效 `Date`（替代 `validateIssuanceDate` / `processRecords`）。
  - 证券代码通过 `@nuomi1/utils/finance/security-code` 校验为合法的 6 位可识别代码。
  - 同一条标的数组（`stocks`、`bonds`、`reits` 各自独立）内不存在重复 `id`（替代 `checkDuplicateUID`）。
- 移除 `src/security/index.ts` 中的 `validateIssuanceDate`、`checkDuplicateUID`、`processRecords`，改为在生成日历时用 `InputDataSchema.parse` 校验输入；`exportICS` 不再单独做重复 `id` 检查。
- 移除 `src/security/utils.ts` 中的 `getUID`，`createICS` 直接使用记录派生的 `id` 属性；删除对应的 `getUID` 单元测试，新增 zod 校验测试。
- **BREAKING**：输入校验失败统一抛出 `ZodError`（含字段路径与 issue 列表），不再是带中文文案的普通 `Error`；重复 `id` 校验从导出阶段提前到输入解析阶段。
- 更新 `a-share-ipo-ingestion`、`ics-calendar-export` 规格，说明标的记录由 zod schema 定义与校验、重复 `id` 与发行日校验由 zod 承担。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `a-share-ipo-ingestion`: 输入模型改为 zod schema 定义，类型由 `z.infer` / `z.input` 推导，解析时通过 `withComputedProperty` 派生 `id`；发行日与证券代码校验由 schema 解析承担。
- `ics-calendar-export`: 发行日校验与同一导出流内重复 `id` 校验迁移至 zod 输入 schema，行为保持不变。

## Impact

- 代码：`src/security/types.ts`、`src/security/utils.ts`、`src/security/index.ts`、`src/security/index.test.ts`
- 依赖：无新增；继续使用 `zod@^4.6.7`、`@nuomi1/utils/finance/security-code` 与 `@nuomi1/utils/object/with-computed-property`
- 规格：`openspec/specs/a-share-ipo-ingestion/spec.md`、`openspec/specs/ics-calendar-export/spec.md`
- 运行时：输入校验错误类型与文案变为 zod issue 格式；重复 `id` 在输入解析时即失败，不再等到导出 ICS 阶段
