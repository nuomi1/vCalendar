import { writeFile } from "node:fs/promises";
import { join } from "node:path";

import { InputDataSchema } from "@/src/security/types";
import type { IPORecord, InputDataInput } from "@/src/security/types";
import { createICS, createJSON } from "@/src/security/utils";

/**
 * 将 IPO 记录导出为 ICS 日历文件。
 *
 * @param records - IPO 记录数组
 * @param filename - 输出文件路径
 * @param category - 证券类型标识（股票/可转债/REITs）
 */
export async function exportICS(
  records: IPORecord[],
  filename: string,
  category: string,
): Promise<void> {
  const ics = createICS(records, category);
  await writeFile(filename, ics);
}

/**
 * 将 IPO 记录导出为格式化 JSON 文件。
 *
 * @param records - IPO 记录数组
 * @param filename - 输出文件路径
 */
export async function exportJSON(records: IPORecord[], filename: string): Promise<void> {
  const json = createJSON(records);
  await writeFile(filename, json);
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
 * @param outputDir - 输出目录，默认为当前工作目录
 */
export async function generateCalendar(data: InputDataInput, outputDir = "."): Promise<void> {
  const { stocks, bonds, reits } = InputDataSchema.parse(data);

  await exportICS(stocks, join(outputDir, "zh_CN.stocks.ics"), "股票");
  await exportICS(bonds, join(outputDir, "zh_CN.bonds.ics"), "可转债");
  await exportICS(reits, join(outputDir, "zh_CN.reits.ics"), "REITs");

  await exportJSON(stocks, join(outputDir, "zh_CN.stocks.json"));
  await exportJSON(bonds, join(outputDir, "zh_CN.bonds.json"));
  await exportJSON(reits, join(outputDir, "zh_CN.reits.json"));

  console.log("Export complete: 6 files generated");
}
