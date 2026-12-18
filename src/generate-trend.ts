import { mkdir, writeFile } from "node:fs/promises";
import { readPriceHistory } from "./storage.js";
import type { TrendData, TrendPoint } from "./types.js";

/**
 * 从 data/prices.json 读取全部时间的金银价格。
 * 黄金和白银分开成两条趋势，React 页面上可以切换查看。
 */
async function loadTrendData(): Promise<Omit<TrendData, "generatedAt">> {
  const history = await readPriceHistory();
  const recent = history;

  const gold: TrendPoint[] = recent.map((item) => ({
    time: item.fetchedAt,
    value: item.gold.chinaCnyPerGram,
  }));
  const silver: TrendPoint[] = recent.map((item) => ({
    time: item.fetchedAt,
    value: item.silver.cnyPerGram,
  }));
  const latest = history.at(-1) ?? null;

  return { series: { gold, silver }, latest };
}

/**
 * 把趋势数据写到 frontend/public/data.json，构建时 Vite 会把它复制到 site/data.json。
 * 页面本身是 React 构建的，运行时读取这个 data.json 画图。
 */
async function writeTrendData(
  trendData: Omit<TrendData, "generatedAt">,
): Promise<void> {
  await mkdir("frontend/public", { recursive: true });
  await writeFile(
    "frontend/public/data.json",
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        latest: trendData.latest,
        series: trendData.series,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
}

/**
 * 主流程：读取 data 文件夹 -> 生成 React 页面要用的 data.json。
 */
async function main(): Promise<void> {
  const trendData = await loadTrendData();
  await writeTrendData(trendData);
  console.log(
    `趋势数据生成成功：黄金 ${trendData.series.gold.length} 个时间点，白银 ${trendData.series.silver.length} 个时间点`,
  );
}

// 直接运行这个文件时执行主流程
main().catch((error: unknown) => {
  console.error(
    "生成趋势数据失败：",
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
});
