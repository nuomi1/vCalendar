import { inferInstrumentType, inferMarket } from "@nuomi1/utils/finance/security-code";
import { stringify } from "@nuomi1/utils/json/canonical-json";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { ICalCalendar } from "ical-generator";
import * as math from "mathjs";
import { ofetch } from "ofetch";

import type { BondIPOData, IPORecord, REITsIPOData, StockIPOData } from "./types";

dayjs.extend(utc);

/** 价格小数位数 */
const FRACTION_DIGITS = 2;

/**
 * 格式化日期为 YYYY-MM-DD 字符串。
 *
 * @param date - Date 对象
 * @returns 格式化后的日期字符串
 */
export function formatDate(date: Date): string {
  return dayjs(date).format("YYYY-MM-DD");
}

/**
 * 解析日期字符串为 Date 对象。
 *
 * @param dateStr - 日期字符串
 * @returns Date 对象
 */
function parseDate(dateStr: string): Date {
  return dayjs(dateStr).toDate();
}

/**
 * 获取动态日期过滤起始日期：上二周的第一天（周日为第一天）。
 *
 * @returns 格式为 YYYY-MM-DD
 */
function getDateFilterStart(): string {
  return dayjs().subtract(2, "week").startOf("week").format("YYYY-MM-DD");
}

/**
 * 生成日历事件的摘要标题。
 *
 * @param record - IPO 记录
 * @returns 格式化的摘要，如【科】海光信息 688865.SH
 */
export function formatSummary(record: IPORecord): string {
  const name = record.name;
  const code = record.code;
  const market = inferMarket(code);
  const instrumentType = inferInstrumentType(code);
  return `【${instrumentType}】${name} ${code}.${market}`;
}

/**
 * 将价格四舍五入到两位小数。
 *
 * @param price - 待处理的价格
 * @returns 四舍五入后的价格
 */
export function roundPrice(price: number): number {
  return math.round(price, FRACTION_DIGITS);
}

/**
 * 生成日历事件的详细描述。
 *
 * @param record - IPO 记录
 * @returns 多行描述字符串，包含发行价、公布日、上市日
 */
export function formatDescription(record: IPORecord): string {
  const price =
    record.issuancePrice != null
      ? `${roundPrice(record.issuancePrice).toFixed(FRACTION_DIGITS)} 元`
      : "--";
  const pubDate = record.publicationDate ? formatDate(record.publicationDate) : "--";
  const listDate = record.listingDate ? formatDate(record.listingDate) : "--";
  return `发行价：${price}\n公布日：${pubDate}\n上市日：${listDate}`;
}

/**
 * 将 IPO 记录数组序列化为格式化的 JSON 字符串。 使用 canonical-json 库输出 RFC 8785 兼容的确定性 JSON。 输出字段按字母排序，包含推断的市场和证券类型。
 *
 * @param records - IPO 记录数组
 * @returns 格式化的 JSON 字符串（2 空格缩进）
 */
export function createJSON(records: IPORecord[]): string {
  const mapped = records.map((r) => {
    const obj: Record<string, unknown> = {
      code: r.code,
      instrumentType: inferInstrumentType(r.code),
      issuanceDate: formatDate(r.issuanceDate),
      issuancePrice: r.issuancePrice != null ? roundPrice(r.issuancePrice) : null,
      listingDate: r.listingDate ? formatDate(r.listingDate) : null,
      market: inferMarket(r.code),
      name: r.name,
      publicationDate: r.publicationDate ? formatDate(r.publicationDate) : null,
    };
    return obj;
  });
  return stringify(mapped);
}

/**
 * 将 IPO 记录数组序列化为 ICS 日历字符串。 使用 ical-generator 库生成 RFC 5545 兼容的日历。 事件时间固定为 09:30-10:00（非全天事件）。
 *
 * @param records - IPO 记录数组
 * @param category - 证券类型标识（股票/可转债/REITs），用于日历名称
 * @returns ICS 格式的日历字符串
 */
export function createICS(records: IPORecord[], category: string): string {
  const calendar = new ICalCalendar();
  calendar.name(`新股申购 - ${category}`);

  for (const record of records) {
    const id = getUID(record);
    const start = dayjs(record.issuanceDate).hour(9).minute(30).second(0);
    const end = dayjs(record.issuanceDate).hour(10).minute(0).second(0);
    const stamp = dayjs(record.issuanceDate).utc().hour(0).minute(0).second(0);
    const summary = formatSummary(record);
    const description = formatDescription(record);

    calendar.createEvent({
      description: description,
      end: end,
      floating: true,
      id: id,
      stamp: stamp,
      start: start,
      summary: summary,
    });
  }

  return calendar.toString();
}

/**
 * 生成唯一标识符（证券代码+市场）。
 *
 * @param record - IPO 记录
 * @returns 唯一标识符，如 '600000.SH'
 */
export function getUID(record: IPORecord): string {
  const code = record.code;
  const market = inferMarket(code);
  return `${code}.${market}`;
}

// ============================================================================
// 东方财富 API 配置
// ============================================================================

/** IPO API 查询配置 */
interface IPOQueryConfig {
  reportName: string;
  columns: string;
  filterField: string;
  sortColumns: string;
  sortTypes: string;
  /** REITs 专用字段，可选 */
  quoteColumns?: string;
}

/** 股票 IPO API 配置 */
const STOCK_IPO_CONFIG: IPOQueryConfig = {
  columns: "APPLY_DATE,BALLOT_NUM_DATE,ISSUE_PRICE,LISTING_DATE,SECURITY_CODE,SECURITY_NAME",
  filterField: "APPLY_DATE",
  reportName: "RPTA_APP_IPOAPPLY",
  sortColumns: "APPLY_DATE,SECURITY_CODE",
  sortTypes: "-1,-1",
};

/** 可转债 IPO API 配置 */
const BOND_IPO_CONFIG: IPOQueryConfig = {
  columns:
    "BOND_START_DATE,LISTING_DATE,ISSUE_PRICE,PUBLIC_START_DATE,SECURITY_CODE,SECURITY_NAME_ABBR",
  filterField: "PUBLIC_START_DATE",
  reportName: "RPT_BOND_CB_LIST",
  sortColumns: "PUBLIC_START_DATE,SECURITY_CODE",
  sortTypes: "-1,-1",
};

/** REITs IPO API 配置 */
const REITS_IPO_CONFIG: IPOQueryConfig = {
  columns:
    "LISTING_DATE,RESULT_NOTICE_DATE,SALE_PRICE,SECURITY_CODE,SECURITY_NAME_ABBR,SUBSCRIBE_START_DATE",
  filterField: "SUBSCRIBE_START_DATE",
  quoteColumns:
    "NEW_DISCOUNT_RATIO~09~SECURITY_CODE,NEW_CHANGE_RATE~09~SECURITY_CODE,NEW_DIVIDEND_RATE_TTM~09~SECURITY_CODE",
  reportName: "RPT_CUSTOM_REITS_APPLY_LIST_MARKET",
  sortColumns: "SUBSCRIBE_START_DATE,SECURITY_CODE",
  sortTypes: "-1,-1",
};

/** 复用的 ofetch 实例 */
const eastMoneyAPI = ofetch.create({
  baseURL: "https://datacenter-web.eastmoney.com/api",
  responseType: "json",
});

/**
 * 构建东方财富 API 查询参数
 *
 * @param config - IPO 类型特定的配置
 * @returns 完整的 query 对象
 */
function buildIPOQuery(config: IPOQueryConfig): Record<string, unknown> {
  const startDate = getDateFilterStart();
  const query: Record<string, unknown> = {
    client: "WEB",
    columns: config.columns,
    filter: `(${config.filterField}>='${startDate}')`,
    pageNumber: 1,
    pageSize: 50,
    reportName: config.reportName,
    sortColumns: config.sortColumns,
    sortTypes: config.sortTypes,
    source: "WEB",
  };
  if (config.quoteColumns) {
    query.quoteColumns = config.quoteColumns;
  }
  return query;
}

// ============================================================================
// 数据转换函数
// ============================================================================

/**
 * 将股票 IPO 原始数据转换为 IPORecord。
 *
 * @param data - 股票 IPO 原始数据
 * @returns IPORecord
 */
function convertStockIPO(data: StockIPOData): IPORecord {
  return {
    code: data.SECURITY_CODE,
    issuanceDate: parseDate(data.APPLY_DATE),
    issuancePrice: data.ISSUE_PRICE,
    listingDate: data.LISTING_DATE ? parseDate(data.LISTING_DATE) : null,
    name: data.SECURITY_NAME,
    publicationDate: parseDate(data.BALLOT_NUM_DATE),
  };
}

/**
 * 将可转债 IPO 原始数据转换为 IPORecord。
 *
 * @param data - 可转债 IPO 原始数据
 * @returns IPORecord
 */
function convertBondIPO(data: BondIPOData): IPORecord {
  return {
    code: data.SECURITY_CODE,
    issuanceDate: parseDate(data.PUBLIC_START_DATE),
    issuancePrice: data.ISSUE_PRICE,
    listingDate: data.LISTING_DATE ? parseDate(data.LISTING_DATE) : null,
    name: data.SECURITY_NAME_ABBR,
    publicationDate: parseDate(data.BOND_START_DATE),
  };
}

/**
 * 将 REITs IPO 原始数据转换为 IPORecord。
 *
 * @param data - REITs IPO 原始数据
 * @returns IPORecord
 */
function convertREITsIPO(data: REITsIPOData): IPORecord {
  return {
    code: data.SECURITY_CODE,
    issuanceDate: parseDate(data.SUBSCRIBE_START_DATE),
    issuancePrice: data.SALE_PRICE,
    listingDate: data.LISTING_DATE ? parseDate(data.LISTING_DATE) : null,
    name: data.SECURITY_NAME_ABBR,
    publicationDate: data.RESULT_NOTICE_DATE ? parseDate(data.RESULT_NOTICE_DATE) : null,
  };
}

// ============================================================================
// API 获取函数
// ============================================================================

interface EastMoneyResponse<T> {
  result: {
    data: T[];
  } | null;
}

/**
 * 从东方财富获取股票 IPO 数据。
 *
 * @returns IPORecord 数组
 */
export async function fetchStockIPO(): Promise<IPORecord[]> {
  const json = await eastMoneyAPI<EastMoneyResponse<StockIPOData>>("/data/v1/get", {
    query: buildIPOQuery(STOCK_IPO_CONFIG),
  });
  return json.result?.data.map(convertStockIPO) || [];
}

/**
 * 从东方财富获取可转债 IPO 数据。
 *
 * @returns IPORecord 数组
 */
export async function fetchBondIPO(): Promise<IPORecord[]> {
  const json = await eastMoneyAPI<EastMoneyResponse<BondIPOData>>("/data/v1/get", {
    query: buildIPOQuery(BOND_IPO_CONFIG),
  });
  return json.result?.data.map(convertBondIPO) || [];
}

/**
 * 从东方财富获取 REITs IPO 数据。
 *
 * @returns IPORecord 数组
 */
export async function fetchREITsIPO(): Promise<IPORecord[]> {
  const json = await eastMoneyAPI<EastMoneyResponse<REITsIPOData>>("/data/v1/get", {
    query: buildIPOQuery(REITS_IPO_CONFIG),
  });
  return json.result?.data.map(convertREITsIPO) || [];
}
