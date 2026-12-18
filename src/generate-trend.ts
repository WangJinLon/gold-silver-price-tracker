import { mkdir, writeFile } from "node:fs/promises";
import { readPriceHistory } from "./storage.js";
import type { TrendData, TrendPoint } from "./types.js";

/**
 * 从 data/prices.json 读取最近90天的金银价格。
 * 黄金和白银分开成两条趋势，页面上可以切换查看。
 */
async function loadTrendData(): Promise<Omit<TrendData, "generatedAt">> {
  const history = await readPriceHistory();
  const startTime = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const recent = history.filter(
    (item) => new Date(item.fetchedAt).getTime() >= startTime,
  );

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
 * 生成金银趋势页的 HTML。
 * 页面读取同目录的 data.json，不依赖外部图表库。
 */
function renderIndexHtml(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>黄金白银价格趋势</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f5f5f7;color:#1d1d1f}
main{max-width:960px;margin:0 auto;padding:32px 20px 48px}h1{margin:0 0 8px;font-size:32px}.muted{color:#6e6e73}
.card{margin-top:24px;padding:24px;background:#fff;border:1px solid #e5e5ea;border-radius:20px}
.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px}.label{color:#6e6e73;font-size:14px}
.number{margin-top:4px;font-size:26px;font-weight:700}.unit{font-size:14px;color:#6e6e73;font-weight:400}
.buttons{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
button{border:1px solid #d2d2d7;border-radius:999px;background:#fff;padding:7px 14px;cursor:pointer}
button.active{background:#0071e3;border-color:#0071e3;color:#fff}canvas{display:block;width:100%;height:360px}
.sources{margin-top:16px;font-size:14px}.sources a{color:#0066cc;text-decoration:none}
@media(max-width:760px){.summary{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){main{padding:24px 14px 36px}.card{padding:18px 14px}canvas{height:280px}}
</style>
</head>
<body>
<main>
<h1>黄金白银价格趋势</h1>
<div class="muted" id="updatedAt">正在读取数据…</div>
<section class="card">
<div class="summary">
<div><div class="label">黄金国内估算</div><div class="number"><span id="goldChina">-</span> <span class="unit">元/克</span></div></div>
<div><div class="label">黄金国际换算</div><div class="number"><span id="goldConverted">-</span> <span class="unit">元/克</span></div></div>
<div><div class="label">白银国际换算</div><div class="number"><span id="silverConverted">-</span> <span class="unit">元/克</span></div></div>
<div><div class="label">美元兑人民币</div><div class="number" id="usdCny">-</div></div>
</div>
<div class="buttons">
<button data-metal="gold" class="active">黄金趋势</button>
<button data-metal="silver">白银趋势</button>
</div>
<div class="buttons">
<button data-days="1">24小时</button>
<button data-days="7" class="active">7天</button>
<button data-days="30">30天</button>
<button data-days="90">90天</button>
</div>
<canvas id="chart"></canvas>
<div class="muted" id="emptyText"></div>
<div class="muted sources">
换算公式：美元/金衡盎司 × 美元兑人民币汇率 ÷ 31.1034768。黄金国内估算再乘 1.007（0.7% 上海升水估算），不是上金所官方挂牌价。<br>
价格来源：<a href="https://gold-api.com/" target="_blank" rel="noreferrer">Gold API</a>；
汇率来源：<a href="https://www.exchangerate-api.com/" target="_blank" rel="noreferrer">ExchangeRate-API</a>
</div>
</section>
</main>
<script>
let trendData=null;let selectedMetal="gold";let selectedDays=7;
function formatNumber(value,digits){return Number(value).toLocaleString("zh-CN",{minimumFractionDigits:digits,maximumFractionDigits:digits});}
function formatTime(value){return new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(value));}
function getVisiblePoints(){
const points=(trendData&&trendData.series&&trendData.series[selectedMetal])||[];
const start=Date.now()-selectedDays*24*60*60*1000;
return points.filter(function(point){return new Date(point.time).getTime()>=start;});
}
function drawChart(points){
const canvas=document.querySelector("#chart");const rect=canvas.getBoundingClientRect();const ratio=window.devicePixelRatio||1;
canvas.width=rect.width*ratio;canvas.height=rect.height*ratio;const ctx=canvas.getContext("2d");ctx.scale(ratio,ratio);
ctx.clearRect(0,0,rect.width,rect.height);if(points.length===0)return;
const padding={top:20,right:20,bottom:42,left:66};const width=rect.width-padding.left-padding.right;
const height=rect.height-padding.top-padding.bottom;const values=points.map(function(point){return point.value;});
let min=Math.min.apply(null,values);let max=Math.max.apply(null,values);
if(min===max){min-=1;max+=1;}const rangePadding=(max-min)*0.1;min-=rangePadding;max+=rangePadding;
function x(index){return padding.left+(points.length===1?width/2:(index/(points.length-1))*width);}
function y(value){return padding.top+((max-value)/(max-min))*height;}
ctx.strokeStyle="#e5e5ea";ctx.fillStyle="#6e6e73";ctx.font="12px -apple-system,sans-serif";ctx.lineWidth=1;
for(let i=0;i<=4;i+=1){const value=min+((max-min)*i)/4;const lineY=y(value);ctx.beginPath();ctx.moveTo(padding.left,lineY);
ctx.lineTo(padding.left+width,lineY);ctx.stroke();ctx.textAlign="right";
ctx.fillText(formatNumber(value,selectedMetal==="gold"?2:4),padding.left-8,lineY+4);}
ctx.strokeStyle=selectedMetal==="gold"?"#b8860b":"#6e6e73";ctx.lineWidth=3;ctx.lineJoin="round";ctx.lineCap="round";ctx.beginPath();
points.forEach(function(point,index){if(index===0)ctx.moveTo(x(index),y(point.value));else ctx.lineTo(x(index),y(point.value));});
ctx.stroke();ctx.fillStyle=selectedMetal==="gold"?"#b8860b":"#6e6e73";
points.forEach(function(point,index){ctx.beginPath();ctx.arc(x(index),y(point.value),3.5,0,Math.PI*2);ctx.fill();});
ctx.fillStyle="#6e6e73";ctx.textAlign="left";ctx.fillText(formatTime(points[0].time),padding.left,rect.height-12);
ctx.textAlign="right";ctx.fillText(formatTime(points[points.length-1].time),padding.left+width,rect.height-12);
}
function render(){
const points=getVisiblePoints();
document.querySelector("#emptyText").textContent=points.length?"":"这个时间范围内还没有数据，等下一次爬取后就会出现。";
drawChart(points);
}
async function loadData(){
const response=await fetch("data.json?t="+Date.now());if(!response.ok)throw new Error("读取趋势数据失败");
trendData=await response.json();const latest=trendData.latest;
if(latest){
document.querySelector("#goldChina").textContent=formatNumber(latest.gold.chinaCnyPerGram,2);
document.querySelector("#goldConverted").textContent=formatNumber(latest.gold.cnyPerGram,2);
document.querySelector("#silverConverted").textContent=formatNumber(latest.silver.cnyPerGram,4);
document.querySelector("#usdCny").textContent=formatNumber(latest.usdCnyRate,4);
document.querySelector("#updatedAt").textContent="最后爬取："+formatTime(latest.fetchedAt)+"（北京时间）";
}else{
document.querySelector("#updatedAt").textContent="还没有爬到数据";
}
render();
}
document.querySelectorAll("button[data-metal]").forEach(function(button){
button.addEventListener("click",function(){selectedMetal=button.dataset.metal;
document.querySelectorAll("button[data-metal]").forEach(function(item){item.classList.toggle("active",item===button);});render();});
});
document.querySelectorAll("button[data-days]").forEach(function(button){
button.addEventListener("click",function(){selectedDays=Number(button.dataset.days);
document.querySelectorAll("button[data-days]").forEach(function(item){item.classList.toggle("active",item===button);});render();});
});
window.addEventListener("resize",render);
loadData().catch(function(error){document.querySelector("#updatedAt").textContent=error.message;});
</script>
</body>
</html>
`;
}

/**
 * 把趋势页和趋势数据写到 site 文件夹，交给 GitHub Pages 发布。
 */
async function writeTrendSite(
  trendData: Omit<TrendData, "generatedAt">,
): Promise<void> {
  await mkdir("site", { recursive: true });
  await writeFile("site/index.html", renderIndexHtml(), "utf8");
  await writeFile(
    "site/data.json",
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
 * 主流程：读取 data 文件夹 -> 生成趋势网页。
 */
async function main(): Promise<void> {
  const trendData = await loadTrendData();
  await writeTrendSite(trendData);
  console.log(
    `趋势页生成成功：黄金 ${trendData.series.gold.length} 个时间点，白银 ${trendData.series.silver.length} 个时间点`,
  );
}

// 直接运行这个文件时执行主流程
main().catch((error: unknown) => {
  console.error(
    "生成趋势页失败：",
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
});
