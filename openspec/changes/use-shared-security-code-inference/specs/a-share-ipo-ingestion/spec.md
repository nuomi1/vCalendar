## MODIFIED Requirements

### Requirement: Reference inference rules for market/instrument type

Market and instrument type derivation MUST be governed by `@nuomi1/utils/finance/security-code`.

#### Scenario: Market inference

- **WHEN** market is needed during export
- **THEN** call `inferMarket(code)` from `@nuomi1/utils/finance/security-code`

#### Scenario: Instrument type inference

- **WHEN** instrument type is needed during export
- **THEN** call `inferInstrumentType(code)` from `@nuomi1/utils/finance/security-code`

## ADDED Requirements

### Requirement: Enforce six-digit security code format

The system MUST require every record's `code` to be a 6-digit numeric string before deriving market or instrument type; malformed or unrecognized codes MUST cause the system to throw an error.

#### Scenario: Valid six-digit security code

- **WHEN** a record has a 6-digit numeric code matching a known prefix
- **THEN** market and instrument type derivation succeeds

#### Scenario: Malformed security code

- **WHEN** a record's code is not exactly 6 digits
- **THEN** the system throws an error and does not export that record

#### Scenario: Unrecognized security code

- **WHEN** a record's code has 6 digits but matches no known prefix
- **THEN** the system throws an error and does not export that record
