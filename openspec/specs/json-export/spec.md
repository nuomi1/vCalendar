# json-export Specification

## Purpose

定义将 IPO 标的记录导出为规范 JSON 文件的规则。JSON 输出使用 canonical-json 库（符合 RFC 8785），按键字母顺序排序并使用 2 空格缩进，同时包含存储字段（name、code、日期、价格）和派生字段（market、instrumentType）。

## Requirements

### Requirement: 使用 canonical-json 库进行序列化

系统 MUST 使用 `canonical-json` 库进行 JSON 序列化，该库提供符合 RFC 8785（JSON Canonicalization Scheme）的确定性输出。

#### Scenario: 库的使用

- **WHEN** 需要 JSON 序列化
- **THEN** 使用 `canonical-json` 库并设置 `space: 2` 实现 2 空格缩进

#### Scenario: RFC 8785 合规

- **WHEN** 生成 JSON 文件
- **THEN** 输出符合 RFC 8785，键按 UTF-16 代码单元顺序排序

### Requirement: 导出按键字母顺序排序的 JSON

系统 MUST 导出所有键按字母顺序排序的 JSON（由 canonical-json 处理）。

#### Scenario: 键顺序

- **WHEN** 生成 JSON 文件
- **THEN** 所有对象键按字母顺序出现

#### Scenario: 嵌套对象顺序

- **WHEN** 存在嵌套对象
- **THEN** 每个对象的键各自按字母顺序排序

### Requirement: 使用 2 空格缩进

系统 MUST 使用恰好 2 个空格作为 JSON 缩进（内部固定，不可配置）。

#### Scenario: 缩进检查

- **WHEN** 序列化 JSON 文件
- **THEN** 每个缩进层级恰好使用 2 个空格

#### Scenario: 内部配置

- **WHEN** 调用 JSON 序列化函数
- **THEN** 缩进固定为 2 个空格，不接受缩进参数

### Requirement: 按标的导出 JSON 文件

系统 MUST 使用名称 `zh_CN.stocks.json`、`zh_CN.bonds.json` 和 `zh_CN.reits.json` 导出 JSON 文件。

#### Scenario: 完整 JSON 导出执行

- **WHEN** 导出任务运行时三种标的类型均有可用记录
- **THEN** 系统生成三个 JSON 文件：`zh_CN.stocks.json`、`zh_CN.bonds.json`、`zh_CN.reits.json`

#### Scenario: 某种标的无数据

- **WHEN** 某种标的类型没有记录
- **THEN** JSON 导出为空数组 `[]`

### Requirement: 为每种标的导出有效的 JSON 结构

系统 MUST 为每种标的类型导出 JSON 数组。

#### Scenario: 包含事件的完整导出

- **WHEN** 导出运行时存在可用记录
- **THEN** JSON 包含事件对象数组

#### Scenario: 空标的 JSON

- **WHEN** 某种标的类型没有记录
- **THEN** JSON 导出为空数组 `[]`

### Requirement: 保留事件数据映射

系统 MUST 将每条输入记录映射为字段名一致的 JSON 对象。

#### 输入/输出类型映射

输入记录（来自 `a-share-ipo-ingestion`）使用 `Date | null` 类型。导出为 JSON 时，日期字段通过 `formatDate()` 转换为 `string | null`。

#### Scenario: 模型字段（存储）

- **WHEN** 记录导出为 JSON
- **THEN** JSON 对象包含模型字段：
  - `name`：string - 证券简称
  - `code`：string - 证券代码
  - `issuanceDate`：string | null - 发行日（通过 formatDate() 将 Date 转为 string）
  - `issuancePrice`：number | null - 发行价（通过 roundPrice() 取整）
  - `publicationDate`：string | null - 公布日（通过 formatDate() 将 Date | null 转为 string | null）
  - `listingDate`：string | null - 上市日（通过 formatDate() 将 Date | null 转为 string | null）

#### Scenario: 派生字段（计算）

- **WHEN** 记录导出为 JSON
- **THEN** JSON 对象包含派生字段：
  - `market`：string - 市场（调用 `@nuomi1/utils/finance/security-code` 的 `inferMarket(code)`）
  - `instrumentType`：string - 标的类型（调用 `@nuomi1/utils/finance/security-code` 的 `inferInstrumentType(code)`）

#### Scenario: 缺失可选字段

- **WHEN** 输入中缺少可选字段
- **THEN** JSON 字段值为 `null`
