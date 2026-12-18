import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { GoldSilverSnapshot } from "./types.js";

// 数据就存在项目里的 data 文件夹，不用数据库。
export const DATA_DIR = "data";
export const HISTORY_FILE = path.join(DATA_DIR, "prices.json");
export const LATEST_FILE = path.join(DATA_DIR, "latest.json");

/**
 * 读取历史价格。
 * 第一次运行还没有文件时，返回空数组。
 */
export async function readPriceHistory(): Promise<GoldSilverSnapshot[]> {
  try {
    const content = await readFile(HISTORY_FILE, "utf8");
    const parsed: unknown = JSON.parse(content);

    if (!Array.isArray(parsed)) {
      throw new Error(`${HISTORY_FILE} 格式不对：应该是一个数组`);
    }

    return parsed as GoldSilverSnapshot[];
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return [];
    }
    throw error;
  }
}

/**
 * 把一次爬取结果追加到 data/prices.json，
 * 同时把最新一次结果写到 data/latest.json。
 *
 * 同一个小时内重复运行不重复保存，避免手动测试产生重复时间点。
 * 返回 true 表示这次真的新增了，false 表示这个小时已经存过。
 */
export async function savePriceSnapshot(
  snapshot: GoldSilverSnapshot,
): Promise<boolean> {
  const history = await readPriceHistory();
  const snapshotHour = snapshot.fetchedAt.slice(0, 13);
  const alreadySaved = history.some(
    (item) => item.fetchedAt.slice(0, 13) === snapshotHour,
  );

  if (alreadySaved) return false;

  history.push(snapshot);
  history.sort((a, b) => a.fetchedAt.localeCompare(b.fetchedAt));

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    HISTORY_FILE,
    `${JSON.stringify(history, null, 2)}\n`,
    "utf8",
  );
  await writeFile(
    LATEST_FILE,
    `${JSON.stringify(snapshot, null, 2)}\n`,
    "utf8",
  );

  return true;
}
