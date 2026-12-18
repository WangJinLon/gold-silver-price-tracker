import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type ScriptableContext,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { TrendPoint } from "../../src/types";

// Chart.js 需要先注册要用到的部件，趋势图才画得出来。
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
);

type Metal = "gold" | "silver";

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
 * 用 Chart.js 画黄金/白银价格趋势线。
 * 线条下面带渐变填充，悬停时显示时间和价格。
 */
export default function PriceChart({
  metal,
  points,
}: {
  metal: Metal;
  points: TrendPoint[];
}) {
  const digits = metal === "gold" ? 2 : 4;
  const lineColor = metal === "gold" ? "#ff9500" : "#8e8e93";
  const metalName = metal === "gold" ? "黄金" : "白银";

  const data: ChartData<"line"> = {
    labels: points.map((point) => formatTime(point.time)),
    datasets: [
      {
        label: `${metalName}价格（元/克）`,
        data: points.map((point) => point.value),
        borderColor: lineColor,
        borderWidth: 3,
        tension: 0.35,
        fill: true,
        pointRadius: points.length <= 24 ? 3.5 : 0,
        pointHoverRadius: 5,
        pointBackgroundColor: lineColor,
        pointHoverBackgroundColor: lineColor,
        pointHoverBorderColor: "#ffffff",
        pointHoverBorderWidth: 2,
        backgroundColor: (context: ScriptableContext<"line">) => {
          const { ctx, chartArea } = context.chart;
          if (!chartArea) return "rgba(255, 149, 0, 0.12)";

          const gradient = ctx.createLinearGradient(
            0,
            chartArea.top,
            0,
            chartArea.bottom,
          );
          gradient.addColorStop(
            0,
            metal === "gold"
              ? "rgba(255, 149, 0, 0.28)"
              : "rgba(142, 142, 147, 0.28)",
          );
          gradient.addColorStop(
            1,
            metal === "gold"
              ? "rgba(255, 149, 0, 0.02)"
              : "rgba(142, 142, 147, 0.02)",
          );
          return gradient;
        },
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "rgba(255, 255, 255, 0.94)",
        titleColor: "#86868b",
        bodyColor: "#1d1d1f",
        borderColor: "rgba(0, 0, 0, 0.06)",
        borderWidth: 1,
        cornerRadius: 14,
        padding: 12,
        displayColors: false,
        titleFont: {
          family:
            "-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif",
          size: 12,
        },
        bodyFont: {
          family:
            "-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif",
          size: 16,
          weight: "bold",
        },
        callbacks: {
          label: (context) =>
            `${formatNumber(context.parsed.y ?? 0, digits)} 元/克`,
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: "#86868b",
          font: {
            family:
              "-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif",
            size: 12,
          },
          maxTicksLimit: 6,
          maxRotation: 0,
        },
      },
      y: {
        grace: "8%",
        grid: {
          color: "#e5e5ea",
        },
        border: {
          display: false,
          dash: [3, 6],
        },
        ticks: {
          color: "#86868b",
          font: {
            family:
              "-apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif",
            size: 12,
          },
          callback: (value) => formatNumber(Number(value), digits),
        },
      },
    },
  };

  return <Line data={data} options={options} />;
}
