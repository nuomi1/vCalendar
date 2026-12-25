# ics-calendar-export Specification

## Purpose

定义根据 IPO 标的记录生成 ICS（iCalendar）文件的规则。ICS 文件使用 ical-generator 库，在发行日创建 09:30-10:00 的非全天事件，使用由证券代码和市场派生的稳定 UID，以及带标的类型前缀的 SUMMARY 字段。

## Requirements

### Requirement: 每条记录生成一个事件

系统 MUST 为每条输入记录生成恰好一个日历事件，并以发行日作为事件日期。

#### Scenario: 有效的发行记录

- **WHEN** 记录包含发行日
- **THEN** 系统为该记录创建一个日历事件

#### Scenario: 缺少发行日

- **WHEN** 记录不包含发行日
- **THEN** 系统抛出异常，而不生成事件

### Requirement: 将申购日历事件导出为 ICS

系统 MUST 将申购日历事件导出为符合标准的 ICS 负载，每个事件包含稳定的 UID、DTSTART、DTEND、SUMMARY 和 DESCRIPTION 字段。

#### Scenario: 存在可用事件的 ICS 导出请求

- **WHEN** 客户端请求导出包含发行记录的标的流
- **THEN** 系统返回的 ICS 文档中每条输入记录对应一个 VEVENT

#### Scenario: 无事件的 ICS 导出请求

- **WHEN** 客户端请求导出不包含任何记录的标的流
- **THEN** 系统返回不含 VEVENT 条目的有效 ICS 文档

### Requirement: 跨导出保持事件标识稳定

系统 MUST 将事件 UID 生成为 `securityCode.market`，并在多次导出之间保持稳定。

#### Scenario: 数据未变化时重复导出

- **WHEN** 同一记录被多次导出
- **THEN** 导出的 VEVENT 保持相同的 UID 值

#### Scenario: UID 市场格式

- **WHEN** 记录具有证券代码（市场从代码推断）
- **THEN** UID 严格格式化为 `<securityCode>.<market>`

### Requirement: 拒绝同一导出流内的重复 UID

在 zod 输入 schema 解析输入时，当同一标的导出流中出现重复的派生 `id`（即事件 UID，格式 `securityCode.market`）时，系统 MUST 抛出校验异常并终止导出。

#### Scenario: stocks 流中的重复 UID

- **WHEN** 同一导出运行中两条股票记录产生相同的派生 `id`
- **THEN** zod 输入 schema 解析失败并抛出异常，导出终止

#### Scenario: 独立流之间的 UID 唯一性

- **WHEN** 股票流和债券流各自包含相同的派生 `id` 值
- **THEN** 每个流独立校验，互不冲突

### Requirement: 使用固定的非全天事件时间

系统 MUST 将每个 VEVENT 导出为在发行日固定本地时间窗口 `09:30` 至 `10:00` 的非全天事件。

#### Scenario: VEVENT 时间

- **WHEN** 序列化一个 VEVENT
- **THEN** DTSTART/DTEND 表示系统时区下发行日的 `09:30` 和 `10:00`

### Requirement: 使用 ical-generator 编辑和序列化 ICS

系统 MUST 使用 `ical-generator` 创建、编辑和序列化 VCALENDAR/VEVENT 组件。

#### Scenario: 使用 ical-generator 创建日历

- **WHEN** 创建 VCALENDAR
- **THEN** 使用 `ical({ name: '...', prodId: '...' })` 实例化日历

### Requirement: 按标的类型设置日历名称

系统 MUST 根据标的类型将日历名称设置为 `新股申购 - 股票`、`新股申购 - 可转债` 或 `新股申购 - REITs`。

#### Scenario: 股票的日历名称

- **WHEN** 为股票记录创建日历
- **THEN** 日历名称为 `新股申购 - 股票`

#### Scenario: 债券的日历名称

- **WHEN** 为债券记录创建日历
- **THEN** 日历名称为 `新股申购 - 可转债`

#### Scenario: REITs 的日历名称

- **WHEN** 为 REITs 记录创建日历
- **THEN** 日历名称为 `新股申购 - REITs`

#### Scenario: 使用 createEvent() API 创建事件

- **WHEN** 创建 VEVENT 组件
- **THEN** 使用 `calendar.createEvent({ ... })` 并传入对象属性（uid、summary、description、start、end）

#### Scenario: 时间处理使用 JavaScript Date 对象

- **WHEN** 使用开始/结束时间创建事件
- **THEN** 直接使用 JavaScript `Date` 对象（例如 `new Date('2026-04-15T09:30:00')`）

### Requirement: 按标的导出 ICS 文件

系统 MUST 使用名称 `zh_CN.stocks.ics`、`zh_CN.bonds.ics` 和 `zh_CN.reits.ics` 导出 ICS 文件。

#### Scenario: 完整 ICS 导出执行

- **WHEN** 导出任务运行时三种标的类型均有可用事件
- **THEN** 系统生成三个 ICS 文件：`zh_CN.stocks.ics`、`zh_CN.bonds.ics`、`zh_CN.reits.ics`

#### Scenario: 某种标的无数据

- **WHEN** 某种标的类型在导出窗口内没有事件
- **THEN** 系统仍输出对应的 `zh_CN.<instrument>.ics` 文件，内容为有效的空文档

### Requirement: 保持各标的导出相互独立

系统 MUST 将 `stocks`、`bonds` 和 `reits` 作为三个独立数据集进行处理和导出。

#### Scenario: 独立生成导出

- **WHEN** 导出任务运行时提供了全部三个数组
- **THEN** 系统仅根据各自对应的数组生成每个 ICS 文件

### Requirement: 用占位符填充缺失的描述字段

系统 MUST 在 ICS 事件描述中将缺失的描述字段渲染为 `--`。

#### Scenario: 缺少上市日

- **WHEN** 输入记录中没有上市日
- **THEN** 描述包含上市日字段，其值为 `--`

#### Scenario: 缺少发行价

- **WHEN** 输入记录中没有发行价
- **THEN** 描述包含发行价字段，其值为 `--`

#### Scenario: 发行价格式化

- **WHEN** 输入记录中存在发行价
- **THEN** 描述显示恰好 2 位小数的价格（例如 `22.50 元`）

### Requirement: 格式化带标的类型前缀的 SUMMARY

系统 MUST 将 SUMMARY 格式化为 `【类型简称】名称 代码.市场`，其中市场和标的类型由 `@nuomi1/utils/finance/security-code` 派生。

#### Scenario: 股票摘要格式

- **WHEN** 生成股票事件
- **THEN** SUMMARY 以 `【上/科/深/创/北】` 开头，后跟名称、代码和市场
  - （市场来自 `inferMarket(code)`，标的类型来自 `inferInstrumentType(code)`）

#### Scenario: 债券摘要格式

- **WHEN** 生成债券事件
- **THEN** SUMMARY 以 `【债】` 开头，后跟名称、代码和市场

#### Scenario: REITs 摘要格式

- **WHEN** 生成 REITs 事件
- **THEN** SUMMARY 以 `【REITs】` 开头，后跟名称、代码和市场

### Requirement: 校验 ICS 输出

系统 MUST 通过字符串比较验证 ICS 输出符合预期格式。

#### Scenario: 输出字符串格式验证

- **WHEN** recordToICS 生成 ICS 内容
- **THEN** 输出字符串包含必需的 VCALENDAR/VEVENT 结构以及正确的字段值

#### Scenario: VCALENDAR 头部验证

- **WHEN** 生成 ICS
- **THEN** 输出包含 "BEGIN:VCALENDAR"、"VERSION:2.0" 和 "PRODID:-//A-Share IPO Calendar//EN"

#### Scenario: VEVENT 字段验证

- **WHEN** 从 IPORecord 生成 VEVENT
- **THEN** 输出包含 BEGIN:VEVENT、UID、DTSTART、DTEND、SUMMARY、DESCRIPTION、END:VEVENT

### Requirement: 逐记录校验发行日存在

系统 MUST 在 zod 输入 schema 解析时逐条校验记录包含有效的发行日；发行日缺失或无效时 MUST 抛出校验异常，而不生成事件。

#### Scenario: 缺少发行日

- **WHEN** 记录不包含发行日
- **THEN** zod 输入 schema 解析失败并抛出异常，而不生成事件

#### Scenario: 发行日无效

- **WHEN** 记录的发行日不是有效日期
- **THEN** zod 输入 schema 解析失败并抛出异常，而不生成事件
