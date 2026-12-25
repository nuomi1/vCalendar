## MODIFIED Requirements

### Requirement: Preserve event data mapping

The system MUST map each input record to a JSON object with consistent field names.

#### Input/Output Type Mapping

Input records (from `a-share-ipo-ingestion`) use `Date | null` types. When exported to JSON, date fields are converted to `string | null` via `formatDate()`.

#### Scenario: Model fields (stored)

- **WHEN** a record is exported to JSON
- **THEN** the JSON object contains model fields:
  - `name`: string - 证券简称
  - `code`: string - 证券代码
  - `issuanceDate`: string | null - 发行日 (Date → string via formatDate())
  - `issuancePrice`: number | null - 发行价（round via roundPrice()）
  - `publicationDate`: string | null - 公布日 (Date | null → string | null via formatDate())
  - `listingDate`: string | null - 上市日 (Date | null → string | null via formatDate())

#### Scenario: Derived fields (computed)

- **WHEN** a record is exported to JSON
- **THEN** the JSON object contains derived fields:
  - `market`: string - 市场 (calls `inferMarket(code)` from `@nuomi1/utils/finance/security-code`)
  - `instrumentType`: string - 标的类型 (calls `inferInstrumentType(code)` from `@nuomi1/utils/finance/security-code`)

#### Scenario: Missing optional fields

- **WHEN** optional fields are missing in input
- **THEN** the JSON field value is `null`
