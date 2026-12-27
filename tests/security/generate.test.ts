import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, test } from "vite-plus/test";

import { exportICS, exportJSON, generateCalendar } from "@/src/security/generate";
import { IPORecordSchema } from "@/src/security/types";
import type { IPORecord, IPORecordInput } from "@/src/security/types";
import { createICS, createJSON } from "@/src/security/utils";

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

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "vcalendar-"));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
}

describe("exportICS", () => {
  test("写入 ICS 文件内容与 createICS 一致", async () => {
    const record = createRecord({ issuancePrice: 10.5, name: "测试股份" });
    await withTempDir(async (dir) => {
      const filename = join(dir, "zh_CN.stocks.ics");
      await exportICS([record], filename, "股票");
      expect(await readFile(filename, "utf8")).toBe(createICS([record], "股票"));
    });
  });
});

describe("exportJSON", () => {
  test("写入 JSON 文件内容与 createJSON 一致", async () => {
    const record = createRecord({ issuancePrice: 10.5, name: "测试股份" });
    await withTempDir(async (dir) => {
      const filename = join(dir, "zh_CN.stocks.json");
      await exportJSON([record], filename);
      expect(await readFile(filename, "utf8")).toBe(createJSON([record]));
    });
  });
});

describe("generateCalendar", () => {
  test("三路导出生成 6 个文件且内容与对应流一致", async () => {
    const stock = createRecord({ issuancePrice: 10.5, name: "测试股份" });
    const bond = createRecord({ code: "123456", name: "转债A" });
    await withTempDir(async (dir) => {
      await generateCalendar({ bonds: [bond], reits: [], stocks: [stock] }, dir);

      const files = await readdir(dir);
      expect(files.toSorted()).toEqual(
        [
          "zh_CN.stocks.ics",
          "zh_CN.bonds.ics",
          "zh_CN.reits.ics",
          "zh_CN.stocks.json",
          "zh_CN.bonds.json",
          "zh_CN.reits.json",
        ].toSorted(),
      );

      expect(await readFile(join(dir, "zh_CN.stocks.ics"), "utf8")).toBe(
        createICS([stock], "股票"),
      );
      expect(await readFile(join(dir, "zh_CN.bonds.ics"), "utf8")).toBe(
        createICS([bond], "可转债"),
      );
      expect(await readFile(join(dir, "zh_CN.reits.ics"), "utf8")).toBe(createICS([], "REITs"));
      expect(await readFile(join(dir, "zh_CN.stocks.json"), "utf8")).toBe(createJSON([stock]));
      expect(await readFile(join(dir, "zh_CN.bonds.json"), "utf8")).toBe(createJSON([bond]));
      expect(await readFile(join(dir, "zh_CN.reits.json"), "utf8")).toBe(createJSON([]));
    });
  });
});
