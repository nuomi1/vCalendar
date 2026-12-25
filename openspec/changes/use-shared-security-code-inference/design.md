# Design

## Context

动机见 `proposal.md`。当前的实现约束：

- `src/security/utils.ts` 内联了 33 条证券代码前缀规则以及 `inferMarket` / `inferInstrumentType`，`src/security/types.ts` 重复定义了 `Market` / `InstrumentType`。
- `@nuomi1/utils@^0.0.8` 已提供 `./finance/security-code`，导出同名的两个推断函数与两个类型，规则表一致；额外行为是先校验 `/^\d{6}$/`，错误信息为英文 `Invalid security code` / `Unknown security code`。
- 仓库已采用深导入 `@nuomi1/utils/*` 的模式（`citty/define-command`、`json/canonical-json`），且 CLI 是唯一入口（无库 API 消费方）。
- `openspec/specs/inference-rules/spec.md` 除 `## Purpose` 和需求外，还包含 `## Data Sources`、`## Data Structure` 两个章节；按 OpenSpec 的退役规则，主 spec 含有合并流程无法归类的章节时会拒绝自动退役。

## Goals / Non-Goals

**Goals:**

- 让 `@nuomi1/utils/finance/security-code` 成为市场与证券类型推断的唯一实现。
- 删除本仓库重复的规则表、函数、类型与对应单元测试，保留导出层集成测试。
- 退役 `inference-rules` 能力，并让其余三个能力规格指向共享包，代码与规格保持一致。

**Non-Goals:**

- 不修改抓取、数据转换、JSON/ICS 导出格式等其它逻辑。
- 不升级 `@nuomi1/utils` 版本（当前 `^0.0.8` 已包含所需导出）。
- 不处理其它已存在的规格漂移（例如 `json-export` 仍描述 `canonical-json` 库细节）。
- 不保留本地转出/重导出兼容层。

## Decisions

### 1. 直接深导入共享实现，不保留本地封装

在 `src/security/utils.ts` 从 `@nuomi1/utils/finance/security-code` 导入 `inferMarket` 与 `inferInstrumentType`，供 `formatSummary`、`createJSON`、`getUID` 使用。

- 备选：在 `utils.ts` 重新导出两个函数供测试使用。缺点是没有真实消费方（CLI 无库 API），只会延续耦合。

### 2. 删除 `types.ts` 中的 `Market` / `InstrumentType`

这两个类型仅被本地规则表、推断函数和测试使用；上游已导出相同联合类型，删除后不会留下重复定义。

- 备选：保留本地类型并用上游返回值赋值。缺点是多出两份等价定义，容易漂移。

### 3. 删除本地推断单元测试，保留集成覆盖

`inferMarket` / `inferInstrumentType` 的规则匹配与异常契约由上游包负责，本仓库删除这两组测试。`formatSummary`、`getUID`、`createJSON` 测试继续覆盖导出层的类型/市场拼接，只需把 `createJSON` 夹具中的 3 位代码 `"001"` 换成 6 位代码（如 `"001312"`）。

- 备选：保留本地推断测试并改为从共享包导入。缺点是与上游测试重复，且在上游调整规则时会无意义地失败。

### 4. 以退役方式处理 `inference-rules`

在 change 的 delta spec 中用 `REMOVED Requirements` 列出全部 5 条需求并附带 Reason/Migration；在 `.openspec.yaml` 声明 `retire_capabilities: true`，归档时删除主 spec。归档前先把主 spec 中不属于 `## Purpose`/需求的 `## Data Sources`、`## Data Structure` 章节以及需求块内散落在场景之后的说明清理掉（数据来源已在上游包和其文档中维护），使退役检查可以通过。

- 备选：把 `inference-rules` 收缩为一层薄集成契约。缺点是与“引用共享包 / 删除能力”的方向不符，仍保留只转述上游的能力。

### 5. 下游规格用 MODIFIED 改写引用，6 位约束用 ADDED

`a-share-ipo-ingestion`、`json-export`、`ics-calendar-export` 中相关需求整块复制后改写引用目标为 `@nuomi1/utils/finance/security-code`；`a-share-ipo-ingestion` 新增“Enforce six-digit security code format”需求描述上游校验带来的新可见行为。`a-share-ipo-ingestion` 中 `## Input Model` 的 Note 不属于需求块、归档不会携带，因此作为实施任务直接编辑主 spec。

### 6. 接受上游的校验与错误文案

直接透传上游异常（`Invalid security code: <code>` / `Unknown security code: <code>`），不包装回中文文案。

- 备选：本地 catch 后翻译为中文错误。缺点是需要维护异常映射，且偏离共享契约。

## Risks / Trade-offs

- [非 6 位代码现在会抛错（如旧测试夹具 `"001"`）] → 更新本地夹具；proposal 已标注 **BREAKING**，并新增 6 位约束场景。
- [非法代码错误文案从中文变为英文，影响 CLI 输出] → 已在 proposal 中说明；如需中文可后续在上游或 CLI 层统一处理，不在本次范围。
- [上游规则表更新或 API 变化导致行为变化] → 依赖 `^0.0.8` 版本范围；升级依赖时运行 `vp check` 与 `vp test`。
- [主 spec 含非 Purpose/需求章节会阻止 `retire_capabilities` 自动删除] → 在归档前清理 `inference-rules/spec.md` 的额外章节与散落说明，再执行归档；若仍被拦截，按归档提示处理或手动删除该 spec 文件。

## Migration Plan

1. 用 `@nuomi1/utils/finance/security-code` 替换 `src/security/utils.ts` 中的本地规则表与推断函数，并从 `types.ts` 删除重复类型。
2. 删除本地推断单元测试，修正 `createJSON` 测试夹具为 6 位代码，运行 `vp check`、`vp test` 验证。
3. 直接编辑 `openspec/specs/a-share-ipo-ingestion/spec.md` 的 Input Model Note，使其指向 `@nuomi1/utils/finance/security-code`。
4. 归档前清理 `openspec/specs/inference-rules/spec.md` 中 `## Data Sources`、`## Data Structure` 及需求块内散落说明，确保退役检查通过。
5. 实施完成后归档 change：`a-share-ipo-ingestion`、`json-export`、`ics-calendar-export` 应用 delta，`inference-rules` 因 `retire_capabilities: true` 被删除。

回滚策略：代码与规格变更都在单个 change 内；如需回滚，恢复 `src/security/utils.ts`、`src/security/types.ts`、`src/security/index.test.ts` 及 `openspec/specs/` 的上一提交即可。
