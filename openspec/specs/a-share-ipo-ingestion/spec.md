# a-share-ipo-ingestion Specification

## Purpose

定义 A 股新股申购日历生成所依赖的输入数据模型、标的数据结构与字段校验规则，包括股票、债券和 REITs 三类标的的输入约定，以及发行日必填、证券代码格式校验和市场与标的类型推断等约束。

## 输入模型

标的记录预先规范化为三个独立数组：`stocks`、`bonds` 和 `reits`。

### 标的记录字段

每条标的记录包含以下字段：

| 字段              | 类型           | 必填 | 说明     |
| ----------------- | -------------- | ---- | -------- |
| `name`            | string         | 是   | 证券简称 |
| `code`            | string         | 是   | 证券代码 |
| `issuanceDate`    | Date           | 是   | 发行日   |
| `issuancePrice`   | number \| null | 否   | 发行价   |
| `publicationDate` | Date \| null   | 否   | 公布日   |
| `listingDate`     | Date \| null   | 否   | 上市日   |

`IPORecord` 与 `InputData` 由 `src/security/types.ts` 中的 zod schema（`IPORecordSchema`、`InputDataSchema`）定义，类型由 `z.infer` / `z.input` 推导，分别对应解析后的输出类型与解析前的输入类型（`IPORecordInput`、`InputDataInput`）。解析输入时执行字段类型、发行日有效性、证券代码格式与同流重复 `id` 校验，并通过 `@nuomi1/utils/object/with-computed-property` 的 `withComputedProperty` 派生只读非枚举 `id`（`<code>.<market>`），该属性不参与 JSON 序列化。

**注意：** 模型中**不**存储 `market` 和 `instrumentType`。它们在导出时通过调用 `@nuomi1/utils/finance/security-code` 的 `inferMarket(code)` 和 `inferInstrumentType(code)` 派生。

## Requirements

### Requirement: 接收预规范化的标的数组

系统 MUST 接收已准备好的申购数据集，将其作为 `stocks`、`bonds` 和 `reits` 三个独立数组，并分别独立处理每个数组。

#### Scenario: 独立处理数组

- **WHEN** 输入包含 `stocks`、`bonds` 和 `reits` 数组
- **THEN** 每个数组都作为独立的导出流处理，不进行跨数组合并

#### Scenario: 空的标的数组

- **WHEN** 某个标的数组为空
- **THEN** 系统仍将该数组视为有效的输入流

### Requirement: 强制要求发行日字段

系统 MUST 要求每条输入记录都包含有效的发行日，并在 zod schema 解析输入时校验该字段。

#### Scenario: 存在发行日

- **WHEN** 记录包含有效的发行日
- **THEN** schema 解析成功并可以继续处理该记录

#### Scenario: 缺少发行日

- **WHEN** 记录没有发行日
- **THEN** schema 解析失败并抛出异常

#### Scenario: 发行日无效

- **WHEN** 记录的发行日不是有效日期（如 Invalid Date）
- **THEN** schema 解析失败并抛出异常

### Requirement: 引用市场与标的类型的推断规则

市场与标的类型的派生 MUST 遵循 `@nuomi1/utils/finance/security-code`。

#### Scenario: 推断市场

- **WHEN** 导出期间需要确定市场
- **THEN** 调用 `@nuomi1/utils/finance/security-code` 的 `inferMarket(code)`

#### Scenario: 推断标的类型

- **WHEN** 导出期间需要确定标的类型
- **THEN** 调用 `@nuomi1/utils/finance/security-code` 的 `inferInstrumentType(code)`

### Requirement: 强制要求六位证券代码格式

在派生市场或标的类型之前，系统 MUST 通过 zod schema 在解析输入时要求每条记录的 `code` 为 6 位数字字符串且匹配已知前缀；格式错误或无法识别的代码 MUST 导致解析失败并抛出错误。

#### Scenario: 有效的六位证券代码

- **WHEN** 记录的代码是匹配已知前缀的 6 位数字代码
- **THEN** schema 解析成功且市场与标的类型可派生

#### Scenario: 格式错误的证券代码

- **WHEN** 记录的代码不是恰好 6 位数字
- **THEN** schema 解析失败并抛出错误，且不导出该记录

#### Scenario: 无法识别的证券代码

- **WHEN** 记录的代码为 6 位数字但不匹配任何已知前缀
- **THEN** schema 解析失败并抛出错误，且不导出该记录

### Requirement: 复用 ofetch 实例

ofetch 实例 MUST 在所有 API 调用之间复用，以避免重复的配置开销。

#### 实现

```typescript
/** 复用的 ofetch 实例 避免每个 API 调用都重新创建实例 */
const eastMoneyAPI = ofetch.create({
  baseURL: "https://datacenter-web.eastmoney.com/api",
  responseType: "json",
});
```

### Requirement: 共享查询构建函数

SHOULD 使用一个公共函数构建 API 查询参数，仅标的特定字段发生变化。筛选起始日期 MUST 为查询日期前两周那一周的第一天（周日），并在所有标的类型间保持一致。

#### Scenario: 筛选窗口覆盖完整周范围

- **WHEN** 在一周内的任意时间点构建 API 查询
- **THEN** 生成的 `filter` 起始日期为查询日期前两周那一周的周日

#### 实现

```typescript
interface IPOQueryConfig {
  reportName: string;
  columns: string;
  filterField: string;
  sortColumns: string;
  sortTypes: string;
  /** REITs 专用字段，可选 */
  quoteColumns?: string;
}

/**
 * 构建东方财富 API 查询参数
 *
 * @param config - IPO 类型特定的配置
 * @returns 完整的 query 对象
 * @note startDate 由函数内部通过 getDateFilterStart() 动态获取，取上二周的第一天（周日）
 */
function buildIPOQuery(config: IPOQueryConfig): Record<string, unknown> {
  const startDate = getDateFilterStart();
  const query: Record<string, unknown> = {
    client: "WEB",
    columns: config.columns,
    filter: `(${config.filterField}>='${startDate}')`,
    pageNumber: 1,
    pageSize: 50,
    reportName: config.reportName,
    sortColumns: config.sortColumns,
    sortTypes: config.sortTypes,
    source: "WEB",
  };
  if (config.quoteColumns) {
    query.quoteColumns = config.quoteColumns;
  }
  return query;
}
```

### Requirement: 类型安全的 API 响应封装

API 响应 MUST 封装在类型安全的接口中。

#### 实现

```typescript
interface EastMoneyResponse<T> {
  result: {
    data: T[];
  };
}
```

### Requirement: 使用 zod schema 定义并校验输入模型

系统 MUST 使用 zod schema 定义标的记录与输入容器模型，并由 `z.infer` / `z.input` 派生 TypeScript 类型；解析记录时 MUST 通过 `withComputedProperty` 派生只读非枚举 `id` 属性（`<code>.<market>`），该属性不参与 JSON 序列化。

#### Scenario: 类型由 schema 派生

- **WHEN** 代码引用 `IPORecord`、`IPORecordInput`、`InputData` 或 `InputDataInput` 类型
- **THEN** 类型来自对应 zod schema 的 `z.infer` 或 `z.input` 推断结果，不单独维护重复的 interface 定义

#### Scenario: 解析合法输入

- **WHEN** 输入包含合法的 `stocks`、`bonds`、`reits` 数组
- **THEN** schema 解析成功并返回校验后的输入数据

#### Scenario: 派生 id 属性

- **WHEN** 一条记录通过 zod schema 解析
- **THEN** 解析结果包含只读非枚举的 `id` 属性，值为 `<code>.<market>`，且序列化为 JSON 时该属性不出现

#### Scenario: 解析非法输入

- **WHEN** 输入中存在字段缺失、类型错误或非法值
- **THEN** schema 解析抛出包含字段路径的校验错误，且不进入导出流程
