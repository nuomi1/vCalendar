# ipo-calendar-event-generation Specification

## Purpose

待定——由归档变更 a-share-ipo-subscription-calendar-generator 创建。归档后请更新 Purpose。

## Requirements

### Requirement: 每条记录生成一个发行事件

系统 MUST 为每条输入记录生成恰好一个日历事件，并以发行日作为事件日期。

#### Scenario: 有效的发行记录

- **WHEN** 记录包含发行日
- **THEN** 系统为该记录创建一个日历事件

#### Scenario: 缺少发行日

- **WHEN** 记录不包含发行日
- **THEN** 系统抛出异常，而不生成事件

### Requirement: 使用固定的非全天发行时间

系统 MUST 将事件时间设置为系统时区下 `09:30` 至 `10:00` 的固定非全天时间窗口。

#### Scenario: 分配事件时间

- **WHEN** 生成发行事件
- **THEN** `DTSTART` 设为发行日的 `09:30`，`DTEND` 设为发行日的 `10:00`

#### Scenario: 时区处理

- **WHEN** 生成事件时间戳
- **THEN** 时间戳使用系统时区（预期为 `Asia/Shanghai`）

### Requirement: 使用标的类型前缀填充 SUMMARY

系统 MUST 在 SUMMARY 中包含标的类型简称作为前缀。

#### Scenario: 股票事件

- **WHEN** 生成股票事件
- **THEN** SUMMARY 格式为 `【上/科/深/创/北】<name> <code>.<market>`

#### Scenario: 债券事件

- **WHEN** 生成债券事件
- **THEN** SUMMARY 格式为 `【债】<name> <code>.<market>`

#### Scenario: REITs 事件

- **WHEN** 生成 REITs 事件
- **THEN** SUMMARY 格式为 `【REITs】<name> <code>.<market>`

### Requirement: 使用回退占位符填充 DESCRIPTION

系统 MUST 在事件描述中包含发行价、公布日和上市日，并 MUST 将缺失的描述字段渲染为 `--`。

#### Scenario: 完整描述字段

- **WHEN** 发行价、公布日和上市日均存在
- **THEN** 事件描述包含全部实际值

#### Scenario: 部分描述字段

- **WHEN** 发行价、公布日或上市日缺失
- **THEN** 描述中缺失的字段渲染为 `--`

### Requirement: 按标的数组保持流分离

系统 MUST 根据输入数组保持股票、债券和 REITs 事件流分离。

#### Scenario: 混合整体输入

- **WHEN** 三个数组中均存在记录
- **THEN** 事件生成保持三个独立的输出流，不进行跨数组合并
