import { savePriceSnapshot } from "./storage.js";
import type {
  ExchangeRateResponse,
  GoldSilverSnapshot,
  MetalPriceResponse,
} from "./types.js";

// 黄金、白银都按金衡盎司报价：1金衡盎司 = 31.1034768克
const GRAMS_PER_TROY_OUNCE = 31.1034768;

// 国内金价估算用的上海升水：0.7%。这不是上金所官方挂牌价。
const SHANGHAI_GOLD_PREMIUM = 1.007;

const GOLD_API_URL = "https://api.gold-api.com/price/XAU";
const SILVER_API_URL = "https://api.gold-api.com/price/XAG";
const EXCHANGE_RATE_API_URL = "https://open.er-api.com/v6/latest/USD";

/**
 * 请求一个 JSON 接口，并检查返回状态。
 */
async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "user-agent": "gold-silver-price-tracker/1.0",
      accept: "application/json",
    },
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`请求失败：${url}，HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

/**
 * 检查一个价格是不是正常数字。
 */
function assertPositiveNumber(value: number | undefined, name: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} 数据不正常：${value}`);
  }
  return value;
}

/**
 * 把国际价格换算成人民币/克。
 * 公式：美元/金衡盎司 × 美元兑人民币汇率 ÷ 31.1034768
 */
function convertToCnyPerGram(
  usdPerTroyOunce: number,
  usdCnyRate: number,
): number {
  return (usdPerTroyOunce * usdCnyRate) / GRAMS_PER_TROY_OUNCE;
}

/**
 * 同时爬黄金、白银和美元兑人民币汇率，并算好人民币/克。
 */
async function fetchGoldSilverPrices(): Promise<GoldSilverSnapshot> {
  const [gold, silver, exchangeRate] = await Promise.all([
    fetchJson<MetalPriceResponse>(GOLD_API_URL),
    fetchJson<MetalPriceResponse>(SILVER_API_URL),
    fetchJson<ExchangeRateResponse>(EXCHANGE_RATE_API_URL),
  ]);

  const goldUsdPerOunce = assertPositiveNumber(gold.price, "黄金价格");
  const silverUsdPerOunce = assertPositiveNumber(silver.price, "白银价格");
  const usdCnyRate = assertPositiveNumber(
    exchangeRate.rates?.CNY,
    "美元兑人民币汇率",
  );

  const goldCnyPerGram = convertToCnyPerGram(goldUsdPerOunce, usdCnyRate);
  const goldChinaCnyPerGram = goldCnyPerGram * SHANGHAI_GOLD_PREMIUM;
  const silverCnyPerGram = convertToCnyPerGram(
    silverUsdPerOunce,
    usdCnyRate,
  );

  return {
    fetchedAt: new Date().toISOString(),
    gold: {
      symbol: "XAU",
      usdPerOunce: goldUsdPerOunce,
      cnyPerGram: goldCnyPerGram,
      chinaCnyPerGram: goldChinaCnyPerGram,
      sourceUpdatedAt: gold.updatedAt || null,
    },
    silver: {
      symbol: "XAG",
      usdPerOunce: silverUsdPerOunce,
      cnyPerGram: silverCnyPerGram,
      sourceUpdatedAt: silver.updatedAt || null,
    },
    usdCnyRate,
    exchangeRateUpdatedAt: exchangeRate.time_last_update_utc || null,
  };
}

/**
 * 把算好的价格打印到日志里，方便在 GitHub Actions 里查看。
 */
function printSnapshot(snapshot: GoldSilverSnapshot): void {
  console.log(`爬取时间：${snapshot.fetchedAt}`);
  console.log(`汇率：1美元 = ${snapshot.usdCnyRate.toFixed(6)}人民币`);
  console.log(
    `黄金：${snapshot.gold.usdPerOunce.toFixed(2)}美元/盎司，国际换算 ${snapshot.gold.cnyPerGram.toFixed(2)}元/克，国内估算 ${snapshot.gold.chinaCnyPerGram.toFixed(2)}元/克`,
  );
  console.log(
    `白银：${snapshot.silver.usdPerOunce.toFixed(4)}美元/盎司，国际换算 ${snapshot.silver.cnyPerGram.toFixed(4)}元/克`,
  );
}

/**
 * 主流程：爬金银价和汇率 -> 换算人民币/克 -> 保存到 data 文件夹。
 * 加 --dry-run 时只爬取和计算，不写文件，方便测试。
 */
async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const snapshot = await fetchGoldSilverPrices();
  printSnapshot(snapshot);

  if (dryRun) {
    console.log("测试模式：没有写入 data 文件夹");
    return;
  }

  const saved = await savePriceSnapshot(snapshot);
  console.log(
    saved
      ? "保存成功：已写入 data/prices.json 和 data/latest.json"
      : "这个小时已经保存过，本次不重复保存",
  );
}

// 直接运行这个文件时执行主流程
main().catch((error: unknown) => {
  console.error(
    "运行失败：",
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
});
