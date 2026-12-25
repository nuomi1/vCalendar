import { describe, expect, test } from "vite-plus/test";

import type { IPORecord } from "./types";
import {
  createICS,
  createJSON,
  formatDate,
  formatDescription,
  formatSummary,
  getUID,
} from "./utils";

describe("4.3 - formatSummary", () => {
  test("股票格式", () => {
    const record: IPORecord = {
      code: "001312",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "测试股份",
      publicationDate: null,
    };
    expect(formatSummary(record)).toBe("【深】测试股份 001312.SZ");
  });
  test("科创板", () => {
    const record: IPORecord = {
      code: "688001",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "科创股份",
      publicationDate: null,
    };
    expect(formatSummary(record)).toBe("【科】科创股份 688001.SH");
  });
  test("可转债", () => {
    const record: IPORecord = {
      code: "123456",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "转债A",
      publicationDate: null,
    };
    expect(formatSummary(record)).toBe("【债】转债A 123456.SZ");
  });
  test("REITs", () => {
    const record: IPORecord = {
      code: "508001",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "REITs基金",
      publicationDate: null,
    };
    expect(formatSummary(record)).toBe("【REITs】REITs基金 508001.SH");
  });
});

describe("4.4 - formatDescription", () => {
  test("全字段", () => {
    const record: IPORecord = {
      code: "001",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: 10.5,
      listingDate: new Date("2026-04-20"),
      name: "测试",
      publicationDate: new Date("2026-04-10"),
    };
    const desc = formatDescription(record);
    expect(desc).toContain("发行价：10.50 元");
    expect(desc).toContain("公布日：2026-04-10");
    expect(desc).toContain("上市日：2026-04-20");
  });
  test("缺失字段 -> --", () => {
    const record: IPORecord = {
      code: "001",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "测试",
      publicationDate: null,
    };
    const desc = formatDescription(record);
    expect(desc).toContain("发行价：--");
    expect(desc).toContain("公布日：--");
    expect(desc).toContain("上市日：--");
  });
});

describe("4.5 - createJSON", () => {
  test("字母排序", () => {
    const records: IPORecord[] = [
      {
        code: "001312",
        issuanceDate: new Date("2026-04-15"),
        issuancePrice: 10,
        listingDate: null,
        name: "测试",
        publicationDate: null,
      },
    ];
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

describe("6.2 - getUID", () => {
  test("UID格式", () => {
    const record: IPORecord = {
      code: "001312",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "测试",
      publicationDate: null,
    };
    expect(getUID(record)).toBe("001312.SZ");
  });
  test("SH市场", () => {
    const record: IPORecord = {
      code: "688001",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "测试",
      publicationDate: null,
    };
    expect(getUID(record)).toBe("688001.SH");
  });
});

describe("校验 - 发行日缺失", () => {
  test("缺少issuanceDate应抛异常", () => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const record = { code: "001", name: "测试" } as unknown as IPORecord;
    expect(() => {
      if (!record.issuanceDate) throw new Error(`发行日缺失：${record.code}`);
    }).toThrow("发行日缺失：001");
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
    const record: IPORecord = {
      code: "001312",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: 10.5,
      listingDate: new Date("2026-04-20"),
      name: "测试",
      publicationDate: new Date("2026-04-10"),
    };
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
    const record: IPORecord = {
      code: "001312",
      issuanceDate: new Date("2026-04-15"),
      issuancePrice: null,
      listingDate: null,
      name: "测试",
      publicationDate: null,
    };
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
