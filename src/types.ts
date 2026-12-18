/**
 * Gold API 返回的黄金或白银价格。
 * price 的单位是美元/金衡盎司。
 */
export interface MetalPriceResponse {
  name?: string;
  price: number;
  symbol?: string;
  updatedAt?: string;
}

/**
 * ExchangeRate-API 返回的汇率数据。
 * 这里只用 rates.CNY，也就是1美元能换多少人民币。
 */
export interface ExchangeRateResponse {
  result?: string;
  base_code?: string;
  rates?: {
    CNY?: number;
    [currency: string]: number | undefined;
  };
  time_last_update_utc?: string;
}

/**
 * 黄金价格：国际美元价、人民币/克换算价、国内估算价。
 */
export interface GoldPrice {
  symbol: "XAU";
  usdPerOunce: number;
  cnyPerGram: number;
  chinaCnyPerGram: number;
  sourceUpdatedAt: string | null;
}

/**
 * 白银价格：国际美元价、人民币/克换算价。
 */
export interface SilverPrice {
  symbol: "XAG";
  usdPerOunce: number;
  cnyPerGram: number;
  sourceUpdatedAt: string | null;
}

/**
 * 一次爬取得到的完整金银价格快照。
 */
export interface GoldSilverSnapshot {
  fetchedAt: string;
  gold: GoldPrice;
  silver: SilverPrice;
  usdCnyRate: number;
  exchangeRateUpdatedAt: string | null;
}

/**
 * 趋势图上的一个时间点。
 */
export interface TrendPoint {
  time: string;
  value: number;
}

/**
 * 趋势页需要的全部数据。
 */
export interface TrendData {
  generatedAt: string;
  latest: GoldSilverSnapshot | null;
  series: {
    gold: TrendPoint[];
    silver: TrendPoint[];
  };
}
