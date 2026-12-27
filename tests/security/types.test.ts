import { describe, expect, test } from "vite-plus/test";

import { IPORecordSchema, InputDataSchema } from "@/src/security/types";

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
