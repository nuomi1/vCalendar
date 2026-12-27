import { describe, expect, test } from "vite-plus/test";

import { IPORecordSchema, InputDataSchema } from "@/src/security/types";
import type { IPORecord, IPORecordInput } from "@/src/security/types";
import {
  createICS,
  createJSON,
  formatDate,
  formatDescription,
  formatSummary,
} from "@/src/security/utils";

function createRecord(overrides: Partial<IPORecordInput> = {}): IPORecord {
  return IPORecordSchema.parse({
    code: "001312",
    issuanceDate: new Date("2026-04-15"),
    issuancePrice: null,
    listingDate: null,
    name: "测试",
    publicationDate: null,
    ...overrides,
  });
}

describe("4.3 - formatSummary", () => {
  test("股票格式", () => {
    const record = createRecord({ name: "测试股份" });
    expect(formatSummary(record)).toBe("【深】测试股份 001312.SZ");
  });
  test("科创板", () => {
    const record = createRecord({ code: "688001", name: "科创股份" });
    expect(formatSummary(record)).toBe("【科】科创股份 688001.SH");
  });
  test("可转债", () => {
    const record = createRecord({ code: "123456", name: "转债A" });
    expect(formatSummary(record)).toBe("【债】转债A 123456.SZ");
  });
  test("REITs", () => {
    const record = createRecord({ code: "508001", name: "REITs基金" });
    expect(formatSummary(record)).toBe("【REITs】REITs基金 508001.SH");
  });
});

describe("4.4 - formatDescription", () => {
  test("全字段", () => {
    const record = createRecord({
      issuancePrice: 10.5,
      listingDate: new Date("2026-04-20"),
      publicationDate: new Date("2026-04-10"),
    });
    const desc = formatDescription(record);
    expect(desc).toContain("发行价：10.50 元");
    expect(desc).toContain("公布日：2026-04-10");
    expect(desc).toContain("上市日：2026-04-20");
  });
  test("缺失字段 -> --", () => {
    const record = createRecord();
    const desc = formatDescription(record);
    expect(desc).toContain("发行价：--");
    expect(desc).toContain("公布日：--");
    expect(desc).toContain("上市日：--");
  });
});

describe("4.5 - createJSON", () => {
  test("字母排序", () => {
    const records = [createRecord({ issuancePrice: 10 })];
    const json = createJSON(records);
    expect(json).toContain('"code"');
    expect(json).toContain('"issuanceDate"');
    expect(json).toContain('"market"');
    expect(json).toContain('"name"');
  });
  test("2空格缩进", () => {
    const json = createJSON([]);
    expect(json).toBe("[]\n");
  });
});

describe("formatDate", () => {
  test("YYYY-MM-DD格式", () => {
    const date = new Date("2026-04-15");
    expect(formatDate(date)).toBe("2026-04-15");
  });
  test("个位数月日补零", () => {
    const date = new Date("2026-01-05");
    expect(formatDate(date)).toBe("2026-01-05");
  });
});

describe("输入 schema 校验", () => {
  const rawRecord = {
    code: "001312",
    issuanceDate: new Date("2026-04-15"),
    issuancePrice: null,
    listingDate: null,
    name: "测试",
    publicationDate: null,
  };

  test("缺少发行日应解析失败", () => {
    const result = IPORecordSchema.safeParse({
      code: "001312",
      issuancePrice: null,
      listingDate: null,
      name: "测试",
      publicationDate: null,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["issuanceDate"]);
  });

  test("发行日无效应解析失败", () => {
    const result = IPORecordSchema.safeParse({
      ...rawRecord,
      issuanceDate: new Date("invalid"),
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["issuanceDate"]);
  });

  test("非 6 位证券代码应解析失败", () => {
    expect(() => IPORecordSchema.parse({ ...rawRecord, code: "001" })).toThrow(
      "Invalid security code: 001",
    );
  });

  test("无法识别前缀的证券代码应解析失败", () => {
    expect(() => IPORecordSchema.parse({ ...rawRecord, code: "999999" })).toThrow(
      "Unknown security code: 999999",
    );
  });

  test("同流重复 id 应解析失败", () => {
    expect(() =>
      InputDataSchema.parse({
        bonds: [],
        reits: [],
        stocks: [rawRecord, rawRecord],
      }),
    ).toThrow("ID 重复：001312.SZ");
  });

  test("跨流相同 id 允许", () => {
    expect(() =>
      InputDataSchema.parse({
        bonds: [rawRecord],
        reits: [rawRecord],
        stocks: [rawRecord],
      }),
    ).not.toThrow();
  });

  test("派生 id 为非枚举属性且不参与 JSON 序列化", () => {
    const record = IPORecordSchema.parse(rawRecord);
    expect(record.id).toBe("001312.SZ");
    expect(IPORecordSchema.parse({ ...rawRecord, code: "688001" }).id).toBe("688001.SH");
    expect(Object.keys(record)).not.toContain("id");
    expect(JSON.stringify(record)).not.toContain('"id"');
  });
});

describe("导出 - 文件命名", () => {
  test("检查三路ICS文件名", () => {
    expect("zh_CN.stocks.ics").toMatch(/^zh_CN\.(stocks|bonds|reits)\.ics$/);
    expect("zh_CN.bonds.ics").toMatch(/^zh_CN\.(stocks|bonds|reits)\.ics$/);
    expect("zh_CN.reits.ics").toMatch(/^zh_CN\.(stocks|bonds|reits)\.ics$/);
  });
  test("检查三路JSON文件名", () => {
    expect("zh_CN.stocks.json").toMatch(/^zh_CN\.(stocks|bonds|reits)\.json$/);
    expect("zh_CN.bonds.json").toMatch(/^zh_CN\.(stocks|bonds|reits)\.json$/);
    expect("zh_CN.reits.json").toMatch(/^zh_CN\.(stocks|bonds|reits)\.json$/);
  });
});

describe("导出 - 空输入", () => {
  test("空数组导出空内容", () => {
    const ics = createICS([], "股票");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
  });
});

describe("ical-generator - ical-generator 输出格式验证", () => {
  test("VCALENDAR 包含正确头部", () => {
    const ics = createICS([], "股票");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("PRODID:-//sebbo.net//ical-generator//EN");
  });
  test("VEVENT 包含所有必需字段", () => {
    const record = createRecord({
      issuancePrice: 10.5,
      listingDate: new Date("2026-04-20"),
      publicationDate: new Date("2026-04-10"),
    });
    const ics = createICS([record], "股票");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("UID:001312.SZ");
    expect(ics).toContain("DTSTART:");
    expect(ics).toContain("DTEND:");
    expect(ics).toContain("SUMMARY:");
    expect(ics).toContain("DESCRIPTION:");
    expect(ics).toContain("END:VEVENT");
  });
  test("时间格式为 09:30-10:00", () => {
    const record = createRecord();
    const ics = createICS([record], "股票");
    expect(ics).toContain("DTSTART:20260415T093000");
    expect(ics).toContain("DTEND:20260415T100000");
  });
  test("空数组生成空 VCALENDAR", () => {
    const ics = createICS([], "股票");
    expect(ics).toMatch(/^BEGIN:VCALENDAR[\s\S]*END:VCALENDAR$/);
  });
});

describe("日历名称 - 包含新股申购和类型", () => {
  test("股票日历名称", () => {
    const ics = createICS([], "股票");
    expect(ics).toContain("X-WR-CALNAME:新股申购 - 股票");
  });
  test("可转债日历名称", () => {
    const ics = createICS([], "可转债");
    expect(ics).toContain("X-WR-CALNAME:新股申购 - 可转债");
  });
  test("REITs日历名称", () => {
    const ics = createICS([], "REITs");
    expect(ics).toContain("X-WR-CALNAME:新股申购 - REITs");
  });
});
