# vcalendar

A-Share IPO Calendar Generator - fetches IPO data from EastMoney API and generates ICS/JSON calendar files.

## Features

- **API Integration**: Fetches IPO subscription data from EastMoney API (stocks, bonds, REITs)
- **Automatic Market Inference**: Derives market (SH/SZ/BJ) and instrument type from security code prefix
- **Calendar Export**: Generates `zh_CN.{stocks,bonds,reits}.ics` files (09:30-10:00 non-all-day events)
- **JSON Export**: Generates `zh_CN.{stocks,bonds,reits}.json` files with RFC 8785 canonical JSON

## Install

```bash
bun install
```

## Run

```bash
bun run src/security/index.ts
```

> 输出文件（`zh_CN.*.ics` / `zh_CN.*.json`）始终写入当前工作目录，
> 因此请在仓库根目录执行上述命令。

## Tests

```bash
bun test
```
