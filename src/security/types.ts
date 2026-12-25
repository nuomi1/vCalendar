import { inferInstrumentType, inferMarket } from "@nuomi1/utils/finance/security-code";
import { withComputedProperty } from "@nuomi1/utils/object/with-computed-property";
import { z } from "zod";

/** IPO 记录（股票/债券/REITs 发行信息） */
export const IPORecordSchema = z
  .object({
    /** 证券代码 */
    code: z.string(),
    /** 发行日（申购日） */
    issuanceDate: z.date(),
    /** 发行价（元） */
    issuancePrice: z.number().nullable(),
    /** 上市日 */
    listingDate: z.date().nullable(),
    /** 证券名称 */
    name: z.string(),
    /** 公布日（中签结果公布日） */
    publicationDate: z.date().nullable(),
  })
  .superRefine((record, ctx) => {
    try {
      inferMarket(record.code);
      inferInstrumentType(record.code);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error instanceof Error ? error.message : String(error),
        path: ["code"],
      });
    }
  })
  .transform((record) =>
    withComputedProperty(record, "id", (r) => `${r.code}.${inferMarket(r.code)}`),
  );

/** IPO 记录输入类型（解析前） */
export type IPORecordInput = z.input<typeof IPORecordSchema>;

/** IPO 记录输出类型（解析后，包含派生 id） */
export type IPORecord = z.infer<typeof IPORecordSchema>;

/** 按流校验重复 id 的 IPO 记录数组 */
const IPORecordListSchema = z.array(IPORecordSchema).superRefine((records, ctx) => {
  const seen = new Set<string>();
  for (const [index, record] of records.entries()) {
    if (seen.has(record.id)) {
      ctx.addIssue({
        code: "custom",
        message: `ID 重复：${record.id}`,
        path: [index, "id"],
      });
    }
    seen.add(record.id);
  }
});

/** 输入数据容器 */
export const InputDataSchema = z.object({
  /** 债券 IPO 记录 */
  bonds: IPORecordListSchema,
  /** REITs IPO 记录 */
  reits: IPORecordListSchema,
  /** 股票 IPO 记录 */
  stocks: IPORecordListSchema,
});

/** 输入数据输入类型（解析前） */
export type InputDataInput = z.input<typeof InputDataSchema>;

/** 输入数据输出类型（解析后） */
export type InputData = z.infer<typeof InputDataSchema>;

/** 股票 IPO 原始数据（东方财富 RPTA_APP_IPOAPPLY） */
export interface StockIPOData {
  /** 申购日期 */
  APPLY_DATE: string;
  /** 中签号公布日 */
  BALLOT_NUM_DATE: string;
  /** 发行价格 */
  ISSUE_PRICE: number | null;
  /** 上市日期 */
  LISTING_DATE: string | null;
  /** 股票代码 */
  SECURITY_CODE: string;
  /** 股票简称 */
  SECURITY_NAME: string;
}

/** 可转债 IPO 原始数据（东方财富 RPT_BOND_CB_LIST） */
export interface BondIPOData {
  /** 中签号发布日 */
  BOND_START_DATE: string;
  /** 上市时间 */
  LISTING_DATE: string | null;
  /** 发行价格 */
  ISSUE_PRICE: number;
  /** 申购日期 */
  PUBLIC_START_DATE: string;
  /** 债券代码 */
  SECURITY_CODE: string;
  /** 债券简称 */
  SECURITY_NAME_ABBR: string;
}

/** REITs IPO 原始数据（东方财富 RPT_CUSTOM_REITS_APPLY_LIST_MARKET） */
export interface REITsIPOData {
  /** 上市日 */
  LISTING_DATE: string | null;
  /** 发行结果公告日期 */
  RESULT_NOTICE_DATE: string | null;
  /** 认购价格(元/份) */
  SALE_PRICE: number | null;
  /** 代码 */
  SECURITY_CODE: string;
  /** 简称 */
  SECURITY_NAME_ABBR: string;
  /** 发售起始日 */
  SUBSCRIBE_START_DATE: string;
}
