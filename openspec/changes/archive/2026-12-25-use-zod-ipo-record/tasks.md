# Tasks

## 1. 用 zod schema 定义输入模型

- [x] 1.1 在 `src/security/types.ts` 中用 `IPORecordSchema` 定义记录，为 `issuanceDate` 增加有效日期校验、为 `code` 增加基于 `inferMarket` / `inferInstrumentType` 的校验，并通过 `.transform()` + `withComputedProperty` 派生只读非枚举 `id`（`<code>.<market>`），导出 `IPORecordInput`（`z.input`）与 `IPORecord`（`z.infer`），运行 `vp check` 确认类型检查通过
- [x] 1.2 在 `src/security/types.ts` 中定义按流校验重复 `id` 的数组 schema 与 `InputDataSchema`，导出 `InputDataInput`（`z.input`）与 `InputData`（`z.infer`），同一数组内重复 `id` 解析失败、不同数组之间相同 `id` 允许，运行 `vp check` 确认通过
- [x] 1.3 在 `src/security/index.test.ts` 中新增 schema 校验测试，覆盖发行日缺失、发行日无效、非法证券代码、同流重复 `id`、跨流相同 `id` 允许、派生 `id` 为非枚举属性（`JSON.stringify` 不含 `id`），运行 `vp test src/security/index.test.ts` 确认通过

## 2. 移除手写校验与 getUID

- [x] 2.1 在 `src/security/utils.ts` 中删除 `getUID`，转换函数与 `fetch*IPO` 返回 `IPORecordInput`，`createICS` 使用 `record.id`；删除 `src/security/index.test.ts` 中的 `getUID` 测试，运行 `vp test src/security/index.test.ts` 确认 `createICS` 的 `UID:` 输出测试通过
- [x] 2.2 在 `src/security/index.ts` 中删除 `validateIssuanceDate`、`checkDuplicateUID`、`processRecords` 及 `getUID` 导入，`generateCalendar(data: InputDataInput)` 改为使用 `InputDataSchema.parse(data)` 校验输入，`exportICS` 移除重复 `id` 检查，运行 `vp check` 确认无类型与 lint 错误且 `src/` 内不再引用这些函数
- [x] 2.3 在 `src/security/index.test.ts` 中新增基于 `IPORecordSchema.parse` 的测试夹具 helper 替换手工标注 `IPORecord` 的对象字面量，将原先伪造抛错的发行日校验测试改为对 schema 或 `InputDataSchema.parse` 的真实断言，并把夹具中的 3 位代码（如 `"001"`）改为合法 6 位证券代码，运行 `vp test` 确认全部通过

## 3. 同步规格文档

- [x] 3.1 直接编辑 `openspec/specs/a-share-ipo-ingestion/spec.md` 的 `## 输入模型` 说明，注明 `IPORecord` 与 `InputData` 由 zod schema 定义、类型由 `z.infer` / `z.input` 推导、解析输入时执行校验并通过 `withComputedProperty` 派生非枚举 `id`，确认该段落不再存在与实现不符的纯 interface 描述
- [x] 3.2 运行 `openspec validate use-zod-ipo-record --strict`，确认 change 的规格与任务校验通过

## 4. 集成验证

- [x] 4.1 运行 `vp check` 与 `vp test`，确认格式、lint、类型检查与全部测试通过
- [x] 4.2 检查 `src/` 中不再存在 `validateIssuanceDate`、`checkDuplicateUID`、`processRecords`、`getUID` 的引用，且 `createICS` 与重复 `id` 校验使用记录的派生 `id`，确认四个函数已完全移除

## Workflow follow-up

- 实施完成后归档 change（`openspec archive use-zod-ipo-record`），确认 `a-share-ipo-ingestion`、`ics-calendar-export` 的 delta 已合并到主规格，且 `openspec validate --specs` 通过。
