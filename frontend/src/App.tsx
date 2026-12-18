import { useEffect, useMemo, useState } from "react";
import PriceChart from "./PriceChart";
import type { TrendData, TrendPoint } from "../../src/types";

type Metal = "gold" | "silver";
type RangeDays = 0 | 1 | 7 | 30 | 90;

const RANGE_OPTIONS: { label: string; value: RangeDays }[] = [
  { label: "24小时", value: 1 },
  { label: "7天", value: 7 },
  { label: "30天", value: 30 },
  { label: "90天", value: 90 },
  { label: "全部", value: 0 },
];

/**
 * 把数字格式化成带千分位的小数。
 */
function formatNumber(value: number, digits: number): string {
  return value.toLocaleString("zh-CN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * 把 UTC 时间格式化成北京时间的月/日 时:分。
 */
function formatTime(value: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

/**
 * Apple 风格分段控件：灰底胶囊，选中项是白色小卡片。
 */
function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="segmented" role="tablist" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          className={option.value === value ? "segmented-item active" : "segmented-item"}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * 顶部价格卡片。
 */
function PriceCard({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: "gold" | "silver" | "blue";
}) {
  return (
    <section className="price-card">
      <div className="price-label">
        {accent ? <span className={`price-dot ${accent}`} /> : null}
        {label}
      </div>
      <div className="price-value">
        {value}
        {unit ? <span className="price-unit">{unit}</span> : null}
      </div>
    </section>
  );
}


/**
 * 计算全部时间的统计：最高、最低、平均、首次、最新和至今涨跌。
 */
function calculateAllTimeStats(points: TrendPoint[]) {
  if (points.length === 0) return null;

  const values = points.map((point) => point.value);
  const highPoint = points.reduce((best, point) =>
    point.value > best.value ? point : best,
  );
  const lowPoint = points.reduce((best, point) =>
    point.value < best.value ? point : best,
  );
  const firstPoint = points[0];
  const latestPoint = points.at(-1);
  if (!firstPoint || !latestPoint) return null;

  return {
    count: points.length,
    highPoint,
    lowPoint,
    firstPoint,
    latestPoint,
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
    changePercent:
      firstPoint.value === 0
        ? 0
        : ((latestPoint.value - firstPoint.value) / firstPoint.value) * 100,
  };
}

/**
 * 全部时间统计卡片：跟随当前选中的黄金/白银切换。
 */
function AllTimeStats({
  metal,
  points,
}: {
  metal: Metal;
  points: TrendPoint[];
}) {
  const stats = calculateAllTimeStats(points);
  const digits = metal === "gold" ? 2 : 4;
  const metalName = metal === "gold" ? "黄金" : "白银";

  return (
    <section className="chart-card all-time-card">
      <div className="chart-header">
        <div>
          <h2>{metalName}全部时间统计</h2>
          <p className="chart-subtitle">
            {stats
              ? `从 ${formatTime(stats.firstPoint.time)} 开始，共记录 ${stats.count} 次`
              : "还没有记录"}
          </p>
        </div>
        {stats ? (
          <div className={stats.changePercent >= 0 ? "change up" : "change down"}>
            至今 {stats.changePercent >= 0 ? "▲" : "▼"}{" "}
            {formatNumber(Math.abs(stats.changePercent), 2)}%
          </div>
        ) : null}
      </div>

      {stats ? (
        <div className="all-time-grid">
          <div className="all-time-item">
            <span>历史最高</span>
            <strong>{formatNumber(stats.highPoint.value, digits)} 元/克</strong>
            <small>{formatTime(stats.highPoint.time)}</small>
          </div>
          <div className="all-time-item">
            <span>历史最低</span>
            <strong>{formatNumber(stats.lowPoint.value, digits)} 元/克</strong>
            <small>{formatTime(stats.lowPoint.time)}</small>
          </div>
          <div className="all-time-item">
            <span>历史平均</span>
            <strong>{formatNumber(stats.average, digits)} 元/克</strong>
            <small>全部记录平均值</small>
          </div>
          <div className="all-time-item">
            <span>首次记录</span>
            <strong>{formatNumber(stats.firstPoint.value, digits)} 元/克</strong>
            <small>{formatTime(stats.firstPoint.time)}</small>
          </div>
          <div className="all-time-item">
            <span>最新价格</span>
            <strong>{formatNumber(stats.latestPoint.value, digits)} 元/克</strong>
            <small>{formatTime(stats.latestPoint.time)}</small>
          </div>
          <div className="all-time-item">
            <span>最高最低差</span>
            <strong>
              {formatNumber(stats.highPoint.value - stats.lowPoint.value, digits)} 元/克
            </strong>
            <small>历史波动范围</small>
          </div>
        </div>
      ) : (
        <div className="empty-state">还没有数据，等第一次爬取后就会统计。</div>
      )}
    </section>
  );
}

/**
 * 黄金白银趋势页主组件。
 * 数据来自同目录的 data.json，由 GitHub Actions 每2小时生成。
 */
export default function App() {
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [error, setError] = useState<string>("");
  const [metal, setMetal] = useState<Metal>("gold");
  const [rangeDays, setRangeDays] = useState<RangeDays>(7);

  useEffect(() => {
    /**
     * 读取趋势数据；加时间戳避免浏览器拿旧缓存。
     */
    async function loadTrendData(): Promise<void> {
      try {
        const response = await fetch(`data.json?t=${Date.now()}`);
        if (!response.ok) throw new Error("读取趋势数据失败");
        setTrendData((await response.json()) as TrendData);
      } catch (loadError: unknown) {
        setError(
          loadError instanceof Error ? loadError.message : "读取趋势数据失败",
        );
      }
    }

    void loadTrendData();
  }, []);

  const visiblePoints = useMemo<TrendPoint[]>(() => {
    const points = trendData?.series[metal] ?? [];
    if (rangeDays === 0) return points;
    const startTime = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
    return points.filter(
      (point) => new Date(point.time).getTime() >= startTime,
    );
  }, [trendData, metal, rangeDays]);

  const stats = useMemo(() => {
    if (visiblePoints.length === 0) return null;
    const values = visiblePoints.map((point) => point.value);
    const first = values[0] ?? 0;
    const last = values.at(-1) ?? 0;
    return {
      high: Math.max(...values),
      low: Math.min(...values),
      changePercent: first === 0 ? 0 : ((last - first) / first) * 100,
    };
  }, [visiblePoints]);

  const latest = trendData?.latest;
  const digits = metal === "gold" ? 2 : 4;

  return (
    <div className="page">
      <header className="nav">
        <div className="nav-inner">
          <span className="nav-title">黄金白银</span>
          <span className="nav-subtitle">每2小时自动更新</span>
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <p className="eyebrow">价格趋势</p>
          <h1>黄金白银价格趋势</h1>
          <p className="hero-subtitle">
            {error
              ? error
              : latest
                ? `最后爬取：${formatTime(latest.fetchedAt)}（北京时间）`
                : "正在读取数据…"}
          </p>
        </section>

        <div className="price-grid">
          <PriceCard
            label="黄金国内估算"
            accent="gold"
            value={latest ? formatNumber(latest.gold.chinaCnyPerGram, 2) : "-"}
            unit="元/克"
          />
          <PriceCard
            label="黄金国际换算"
            accent="gold"
            value={latest ? formatNumber(latest.gold.cnyPerGram, 2) : "-"}
            unit="元/克"
          />
          <PriceCard
            label="白银国际换算"
            accent="silver"
            value={latest ? formatNumber(latest.silver.cnyPerGram, 4) : "-"}
            unit="元/克"
          />
          <PriceCard
            label="美元兑人民币"
            accent="blue"
            value={latest ? formatNumber(latest.usdCnyRate, 4) : "-"}
          />
        </div>

        <section className="chart-card">
          <div className="chart-header">
            <div>
              <h2>{metal === "gold" ? "黄金趋势" : "白银趋势"}</h2>
              <p className="chart-subtitle">
                {metal === "gold"
                  ? "国内估算价，人民币/克"
                  : "国际换算价，人民币/克"}
              </p>
            </div>
            {stats ? (
              <div
                className={
                  stats.changePercent >= 0 ? "change up" : "change down"
                }
              >
                {stats.changePercent >= 0 ? "▲" : "▼"}{" "}
                {formatNumber(Math.abs(stats.changePercent), 2)}%
              </div>
            ) : null}
          </div>

          <div className="controls">
            <SegmentedControl
              ariaLabel="选择品种"
              value={metal}
              onChange={setMetal}
              options={[
                { label: "黄金", value: "gold" },
                { label: "白银", value: "silver" },
              ]}
            />
            <SegmentedControl
              ariaLabel="选择时间范围"
              value={rangeDays}
              onChange={setRangeDays}
              options={RANGE_OPTIONS}
            />
          </div>

          <div className="chart-wrap">
            {visiblePoints.length > 0 ? (
              <PriceChart metal={metal} points={visiblePoints} />
            ) : (
              <div className="empty-state">
                这个时间范围内还没有数据，等下一次爬取后就会出现。
              </div>
            )}
          </div>

          {stats ? (
            <div className="stats-row">
              <div>
                <span>最高</span>
                <strong>
                  {formatNumber(stats.high, digits)} 元/克
                </strong>
              </div>
              <div>
                <span>最低</span>
                <strong>
                  {formatNumber(stats.low, digits)} 元/克
                </strong>
              </div>
              <div>
                <span>数据点</span>
                <strong>{visiblePoints.length} 个</strong>
              </div>
            </div>
          ) : null}
        </section>

        <AllTimeStats
          metal={metal}
          points={trendData?.series[metal] ?? []}
        />

        <footer className="footer">
          <p>
            换算公式：美元/金衡盎司 × 美元兑人民币汇率 ÷ 31.1034768。
            黄金国内估算再乘 1.007（0.7% 上海升水估算），不是上金所官方挂牌价。
          </p>
          <p>
            价格来源：
            <a href="https://gold-api.com/" target="_blank" rel="noreferrer">
              Gold API
            </a>
            ；汇率来源：
            <a
              href="https://www.exchangerate-api.com/"
              target="_blank"
              rel="noreferrer"
            >
              ExchangeRate-API
            </a>
            。价格只作参考，不构成投资建议。
          </p>
        </footer>
      </main>
    </div>
  );
}
