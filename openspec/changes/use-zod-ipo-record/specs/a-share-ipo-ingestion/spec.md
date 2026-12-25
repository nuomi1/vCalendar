## MODIFIED Requirements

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

## ADDED Requirements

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
