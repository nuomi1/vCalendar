## MODIFIED Requirements

### Requirement: 拒绝同一导出流内的重复 UID

在 zod 输入 schema 解析输入时，当同一标的导出流中出现重复的派生 `id`（即事件 UID，格式 `securityCode.market`）时，系统 MUST 抛出校验异常并终止导出。

#### Scenario: stocks 流中的重复 UID

- **WHEN** 同一导出运行中两条股票记录产生相同的派生 `id`
- **THEN** zod 输入 schema 解析失败并抛出异常，导出终止

#### Scenario: 独立流之间的 UID 唯一性

- **WHEN** 股票流和债券流各自包含相同的派生 `id` 值
- **THEN** 每个流独立校验，互不冲突

### Requirement: 逐记录校验发行日存在

系统 MUST 在 zod 输入 schema 解析时逐条校验记录包含有效的发行日；发行日缺失或无效时 MUST 抛出校验异常，而不生成事件。

#### Scenario: 缺少发行日

- **WHEN** 记录不包含发行日
- **THEN** zod 输入 schema 解析失败并抛出异常，而不生成事件

#### Scenario: 发行日无效

- **WHEN** 记录的发行日不是有效日期
- **THEN** zod 输入 schema 解析失败并抛出异常，而不生成事件
