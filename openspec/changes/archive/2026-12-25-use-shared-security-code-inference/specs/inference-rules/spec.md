## REMOVED Requirements

### Requirement: Complete Security Code Inference Rules

**Reason**: 证券代码前缀规则表与市场/证券类型推断已迁入 `@nuomi1/utils/finance/security-code`，本仓库不再维护该规则表。

**Migration**: 改为调用 `@nuomi1/utils/finance/security-code` 的 `inferMarket(code)` 与 `inferInstrumentType(code)`，并保证传入的证券代码为 6 位数字。

### Requirement: Unknown Code Handling

**Reason**: 无法识别证券代码的异常契约已由 `@nuomi1/utils/finance/security-code` 实现并测试。

**Migration**: 使用 `@nuomi1/utils/finance/security-code` 的异常行为（未识别代码抛出 `Unknown security code`，非 6 位代码抛出 `Invalid security code`），不再依赖本地中文错误文案。

### Requirement: Function Signature Change

**Reason**: 本地 `inferMarket` / `inferInstrumentType` 函数将被删除，函数签名由 `@nuomi1/utils/finance/security-code` 定义。

**Migration**: 直接导入 `inferMarket(code)` 与 `inferInstrumentType(code)`（均为单参数）。

### Requirement: Call Sites Update

**Reason**: 本地推断函数删除后，调用点只需改为导入共享实现，无需再维护本仓库的调用点规格。

**Migration**: 本仓库导出逻辑继续调用单参数的 `inferMarket(code)` / `inferInstrumentType(code)`，来源改为 `@nuomi1/utils/finance/security-code`。

### Requirement: Error Handling

**Reason**: 错误处理策略随共享实现迁移，`@nuomi1/utils/finance/security-code` 在无法匹配时抛出异常。

**Migration**: 不再本地处理默认回退值；非法证券代码异常由 `@nuomi1/utils/finance/security-code` 抛出并在导出流程中向上传播。
