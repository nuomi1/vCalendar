# Design

## Context

动机见 `proposal.md` - Why。当前实现的状态：

- `src/security/types.ts` 用 TypeScript interface 定义 `IPORecord` 与 `InputData`，没有任何运行时校验。
- `src/security/index.ts` 用 `validateIssuanceDate`、`checkDuplicateUID`、`processRecords` 三个手写函数完成发行日与重复 UID 校验，其中 `processRecords` 只是循环调用 `validateIssuanceDate`。
- `src/security/utils.ts` 导出 `getUID`，被 `checkDuplicateUID` 与 `createICS` 调用。
- 项目已在 `src/security/index.ts` 使用 `zod`；`@nuomi1/utils` 提供 `finance/security-code` 的 `inferMarket` / `inferInstrumentType`（内部校验 6 位数字与已知前缀并抛出英文错误）以及 `object/with-computed-property` 的 `withComputedProperty`（返回浅拷贝并通过 getter 定义非枚举派生属性，不参与 JSON 序列化）。
- 规格约定 `stocks`、`bonds`、`reits` 三个流彼此独立，重复标识只要求在同一流内拒绝。

## Goals / Non-Goals

**Goals:**

- 用 zod schema 作为 `IPORecord` / `InputData` 类型与运行时校验的单一来源。
- 解析记录时通过 `withComputedProperty` 派生只读非枚举 `id`（`<code>.<market>`），替代 `getUID`。
- 将发行日、证券代码、同流重复 `id` 的校验全部放进 zod schema。
- 删除 `validateIssuanceDate`、`checkDuplicateUID`、`processRecords`、`getUID` 及其对应测试。
- 保持导出结果（ICS UID 值、JSON 内容、文件命名）不变。

**Non-Goals:**

- 不改动东方财富 API 查询、原始数据类型（`StockIPOData` 等）、日期解析、格式化、JSON/ICS 序列化逻辑。
- 不改变流之间的独立性（同一 `id` 出现在不同数组仍允许）。
- 不新增依赖，不升级 `zod` 或 `@nuomi1/utils`。

## Decisions

### 1. 在 `types.ts` 定义 zod schema 并派生输入/输出类型

```typescript
export const IPORecordSchema = z
  .object({
    name: z.string(),
    code: z.string(),
    issuanceDate: z.date(),
    issuancePrice: z.number().nullable(),
    publicationDate: z.date().nullable(),
    listingDate: z.date().nullable(),
  })
  .superRefine(/* 发行日与证券代码校验 */)
  .transform((record) =>
    withComputedProperty(record, "id", (r) => `${r.code}.${inferMarket(r.code)}`),
  );

export type IPORecordInput = z.input<typeof IPORecordSchema>;
export type IPORecord = z.infer<typeof IPORecordSchema>;
```

- 输出类型 `IPORecord` 包含 `readonly id: string`；输入类型 `IPORecordInput` 是解析前的普通字段对象。
- `InputDataSchema` 组合三个按流校验的数组 schema，并同样导出 `InputDataInput`（`z.input`）与 `InputData`（`z.infer`）。
- `convert*IPO` / `fetch*IPO` 返回 `IPORecordInput`，`generateCalendar` 接收 `InputDataInput` 并在入口解析得到带 `id` 的 `InputData`；`formatSummary`、`formatDescription`、`createJSON`、`createICS` 接收 `IPORecord`。
- 原始 API 响应类型保持 interface 不变，因为它们是外部接口形状，不在本次请求范围。

- 备选：只把 `IPORecord` 改成 schema，`InputData` 保留 interface。缺点是无法用 `InputDataSchema.parse` 一次性校验三个流，重复 `id` 的数组级校验无处安放。
- 备选：不区分输入/输出类型，让 `IPORecord` 不含 `id` 并在使用处内联拼接。已被否决：`id` 应由 schema 单一来源派生，并通过 `withComputedProperty` 以非枚举属性提供。

### 2. 校验规则全部放在 schema 内

- **字段类型**：`name` 为非空字符串，价格与日期字段使用 `nullable()`，`issuanceDate` 为必填 `Date`。
- **发行日有效性**：`issuanceDate` 除了 `z.date()` 外，通过 `superRefine` 拒绝 Invalid Date，issue 路径为 `issuanceDate`，消息保留 `发行日缺失：<code>`；字段缺失时由 zod 类型校验失败。
- **证券代码**：`code` 通过 `superRefine` 调用上游 `inferMarket` / `inferInstrumentType`（try/catch 转化为 zod issue），复用上游的 6 位数字与已知前缀校验及其错误文案 `Invalid security code` / `Unknown security code`，不重复实现规则表。校验在 `.transform()` 之前执行，保证 `id` getter 调用 `inferMarket` 时不会因非法代码失败。
- **重复 `id`**：定义数组级 schema（`z.array(IPORecordSchema).superRefine(...)`），解析后的记录直接读取派生 `record.id` 检查同一数组内重复，重复时添加 issue，消息为 `ID 重复：<id>`。`InputDataSchema` 的每个数组字段独立应用该 schema，天然保持流间独立。

- 备选：代码只校验 `^\d{6}$` 正则，前缀留给导出时 `inferMarket` 抛错。缺点是非法的已知前缀代码会在解析通过后到导出阶段才失败，校验职责重新分散。
- 备选：重复校验直接比较 `code`。缺点是与派生 `id` 语义脱节，错误消息需再次拼接标识。

### 3. 在 `generateCalendar` 入口用 `InputDataSchema.parse` 校验

`generateCalendar(data: InputDataInput)` 开头执行 `const parsed = InputDataSchema.parse(data)`，后续导出使用 `parsed` 的三个数组；原来 `processRecords` 的三次调用与 `exportICS` 中的 `checkDuplicateUID` 一并删除。这样所有输入在任何文件写入前完成校验，且流独立与重复检查集中在一处。

- 备选：在 `main` 中解析。缺点是与导出入口分离，直接调用 `generateCalendar` 时缺少校验保证。
- 备选：在每个 `fetch*IPO` 中解析。缺点是不能在抓取阶段完成跨记录的重复 `id` 校验，且转换函数需提前产出带 `id` 的输出类型。

### 4. 移除 `getUID`，由 schema 通过 `withComputedProperty` 派生 `id`

`IPORecordSchema` 的 `.transform()` 调用 `withComputedProperty(record, "id", (r) => \`${r.code}.${inferMarket(r.code)}\`)`；`createICS`直接传入`id: record.id`，重复校验直接读取 `record.id`。`id`是不可枚举 getter，因此不会被`JSON.stringify`或对象展开序列化，现有`createJSON`显式字段映射与 JSON 输出保持不变。删除`utils.ts`的`getUID`导出与测试文件中的`getUID` 测试用例，`createICS`的`UID:` 输出测试保持不变。

- 备选：在 `createICS` 与数组校验中内联拼接 `${code}.${inferMarket(code)}`。缺点是指纹逻辑分散在两处，且与用户要求的 `withComputedProperty` 方案不符。
- 备选：通过 `withComputedProperty` 同时派生 `market` / `instrumentType`。缺点超出本次请求，现有 `formatSummary` / `createJSON` 逻辑无需改动。

### 5. 测试夹具通过 schema 构造

由于输出类型 `IPORecord` 带有 `readonly id`，测试中不能再用普通对象字面量直接标注 `IPORecord`。在 `index.test.ts` 中新增测试 helper（内部调用 `IPORecordSchema.parse`）或用 `IPORecordSchema.parse` 构造夹具，自动获得 `id` 并顺带覆盖字段校验；把原先使用 3 位代码 `"001"` 的夹具改为合法 6 位代码。删除伪造 `as unknown as IPORecord` 的抛错测试，替换为对 `IPORecordSchema` / `InputDataSchema.parse` 的真实断言。

### 6. 错误语义随 zod 统一

输入校验失败统一抛出 `ZodError`（包含 issue 路径与消息），重复 `id` 从导出阶段提前到输入解析阶段失败。规格已按此更新；CLI 层不额外 catch 或翻译，保持 zod 原始报错。

## Risks / Trade-offs

- [错误类型由 `Error` 变为 `ZodError`，中文文案部分被 zod issue 结构包裹，CLI 报错格式变化] → 在 proposal 中标记 **BREAKING**；规格只要求抛出异常，未约束错误类型。
- [`id` 为非枚举属性，对象展开或 `JSON.stringify` 会丢失] → 这是预期行为（不进入 JSON 导出）；需要 `id` 的代码直接读取 `record.id`，解析后的 `InputData` 才流入导出函数。
- [`id` getter 内部调用 `inferMarket`，若绕过 schema 手工构造对象并读取 `id` 可能抛错] → 运行时入口统一经过 `InputDataSchema.parse`；测试夹具同样通过 schema 构造。
- [证券代码在 schema 中通过 try/catch 调用上游函数，catch 后错误文本透传] → 使用 zod issue message 透传上游 message，保持与现有错误文案一致；若上游调整文案，本地无需改动。
- [字段缺失（`issuanceDate: undefined`）与 Invalid Date 的 issue 消息不同] → 两者均使解析失败且 issue 路径包含 `issuanceDate`；测试覆盖缺少字段与无效日期两种场景。

## Migration Plan

1. 在 `src/security/types.ts` 新增 `IPORecordSchema`（含校验与 `withComputedProperty` 派生 `id` 的 transform）、按流校验重复 `id` 的数组 schema 与 `InputDataSchema`，导出 `IPORecordInput` / `IPORecord`、`InputDataInput` / `InputData`。
2. 在 `src/security/utils.ts` 删除 `getUID`，转换函数与 `fetch*IPO` 返回 `IPORecordInput`，`createICS` 使用 `record.id`。
3. 修改 `src/security/index.ts`：删除 `validateIssuanceDate`、`checkDuplicateUID`、`processRecords` 与 `getUID` 导入，`generateCalendar(data: InputDataInput)` 改用 `InputDataSchema.parse`，`exportICS` 移除重复检查。
4. 更新 `src/security/index.test.ts`：删除 `getUID` 测试，夹具经 schema 解析构造并修正 6 位代码，新增 schema 校验测试（发行日缺失/无效、非法代码、同流重复 `id`、跨流重复 `id` 允许）。
5. 直接编辑 `openspec/specs/a-share-ipo-ingestion/spec.md` 的 `## 输入模型` 说明，注明记录与输入容器由 zod schema 定义、类型由 `z.infer` / `z.input` 推导、解析时校验并派生非枚举 `id`。
6. 实施完成后运行 `vp check`、`vp test` 与 `openspec validate use-zod-ipo-record --strict`，再归档 change。

回滚策略：所有改动集中在单个 change；如需回滚，恢复 `src/security/` 下四个文件与 `openspec/specs/` 的上一提交即可。
