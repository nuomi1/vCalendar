import { defineCommand } from "@nuomi1/utils/citty";
import { runMain } from "citty";
import { z } from "zod";

import { InputDataSchema } from "@/src/security/types";
import type { IPORecord, InputDataInput } from "@/src/security/types";
import {
  createICS,
  createJSON,
  fetchBondIPO,
  fetchREITsIPO,
  fetchStockIPO,
} from "@/src/security/utils";

/**
 * 将 IPO 记录导出为 ICS 日历文件。
 *
 * @param records - IPO 记录数组
 * @param filename - 输出文件路径
 * @param category - 证券类型标识（股票/可转债/REITs）
 */
async function exportICS(records: IPORecord[], filename: string, category: string): Promise<void> {
  const ics = createICS(records, category);
  await Bun.file(filename).write(ics);
}

/**
 * 将 IPO 记录导出为格式化 JSON 文件。
 *
 * @param records - IPO 记录数组
 * @param filename - 输出文件路径
 */
async function exportJSON(records: IPORecord[], filename: string): Promise<void> {
  const json = createJSON(records);
  await Bun.file(filename).write(json);
}

/**
 * 生成 A 股 IPO 日历文件（ICS + JSON）。 同时输出股票、债券、REITs 三个类别的日历。
 *
 * @example
 *   await generateCalendar(
 *   { stocks: [...], bonds: [...], reits: [...] }
 *   );
 *
 * @param data - 包含 stocks、bonds、reits 数组的输入数据
 */
async function generateCalendar(data: InputDataInput): Promise<void> {
  const { stocks, bonds, reits } = InputDataSchema.parse(data);

  const fullDir = ".";

  await exportICS(stocks, `${fullDir}/zh_CN.stocks.ics`, "股票");
  await exportICS(bonds, `${fullDir}/zh_CN.bonds.ics`, "可转债");
  await exportICS(reits, `${fullDir}/zh_CN.reits.ics`, "REITs");

  await exportJSON(stocks, `${fullDir}/zh_CN.stocks.json`);
  await exportJSON(bonds, `${fullDir}/zh_CN.bonds.json`);
  await exportJSON(reits, `${fullDir}/zh_CN.reits.json`);

  console.log("Export complete: 6 files generated");
}

const main = defineCommand({
  args: z.object({}),
  meta: {
    description: "A-Share IPO Calendar Generator",
    name: "vcalendar",
  },
  async run() {
    const stocks = await fetchStockIPO();
    const bonds = await fetchBondIPO();
    const reits = await fetchREITsIPO();

    const data: InputDataInput = {
      bonds,
      reits,
      stocks,
    };

    await generateCalendar(data);
  },
});

await runMain(main);
