# 黄金白银价格定时爬取与趋势页（TypeScript 版）

这个项目优先使用 TypeScript 实现，数据直接存放在项目文件夹里，不用数据库：

- 爬虫：`src/crawl.ts`
- 数据读写：`src/storage.ts`
- 趋势数据生成：`src/generate-trend.ts`
- 类型定义：`src/types.ts`
- 访问页面：`frontend/src/App.tsx`（React + TypeScript）
- 页面样式：`frontend/src/styles.css`（Apple design 风格）
- 趋势图：Chart.js 图表库
- 历史数据：`data/prices.json`
- 最新数据：`data/latest.json`

运行时用 `tsx` 直接执行 TypeScript。GitHub Actions 每 2 小时运行一次，爬完后会自动把 `data` 文件夹提交回仓库，所以数据会一直保存在 GitHub 仓库里。

## 每2小时做什么

1. 爬国际黄金价格（XAU，美元/金衡盎司）。
2. 爬国际白银价格（XAG，美元/金衡盎司）。
3. 爬美元兑人民币汇率。
4. 把黄金、白银换算成人民币/克。
5. 把当前时间和价格追加到 `data/prices.json`，最新一次写入 `data/latest.json`。
6. 把 `data` 文件夹提交回 GitHub 仓库。
7. 用 React + Chart.js 构建趋势图页面，并发布到 GitHub Pages。

页面使用 Apple design 风格：素灰底、白圆角卡片、毛玻璃顶栏和 iOS 分段控件。顶部显示黄金国内估算、黄金国际换算、白银国际换算和汇率；趋势图可以切换黄金/白银，以及 24 小时、7 天、30 天、90 天、全部范围。页面下方还有全部时间统计：历史最高、历史最低、历史平均、首次记录、最新价格、最高最低差和至今涨跌。

## 数据文件长什么样

`data/prices.json` 是一个数组，每次爬取追加一条：

```json
[
  {
    "fetchedAt": "2026-12-18T11:57:00.000Z",
    "gold": {
      "symbol": "XAU",
      "usdPerOunce": 3648.27,
      "cnyPerGram": 787.4,
      "chinaCnyPerGram": 792.91,
      "sourceUpdatedAt": "..."
    },
    "silver": {
      "symbol": "XAG",
      "usdPerOunce": 42.5325,
      "cnyPerGram": 9.1797,
      "sourceUpdatedAt": "..."
    },
    "usdCnyRate": 6.713024,
    "exchangeRateUpdatedAt": "..."
  }
]
```

`fetchedAt` 是爬取时间（UTC）。页面上会换算成北京时间显示。

## 换算公式

黄金和白银都按金衡盎司报价：

```text
1金衡盎司 = 31.1034768克

人民币/克 = 美元/金衡盎司 × 美元兑人民币汇率 ÷ 31.1034768

黄金国内估算 = 黄金国际换算 × 1.007
```

最后的 `1.007` 是 0.7% 上海升水估算。黄金国内估算不是上金所官方挂牌价，只能当参考。

白银只做国际换算，不加升水。

## 数据来源

- 黄金、白银价格来自 [Gold API](https://gold-api.com/)，实时价接口不用 Key，单位是美元/金衡盎司。
- 美元兑人民币汇率来自 [ExchangeRate-API](https://www.exchangerate-api.com/) 的免费开放接口，汇率每天更新一次。

## 部署步骤

不用注册数据库，也不用填任何 Secret。

### 第一步：创建 GitHub 公开仓库

GitHub 免费账号使用 GitHub Pages 时，仓库需要是 **Public**，趋势页和 `data` 文件夹里的数据都是公开的。

把这个项目里的全部文件上传到仓库根目录，注意不要漏了：

- `.github/workflows/crawl.yml`
- `data/prices.json`
- `data/latest.json`

### 第二步：打开 GitHub Pages

进入仓库：

`Settings` → `Pages` → `Build and deployment` → `Source`

选择 **GitHub Actions**。

### 第三步：手动测试一次

1. 打开仓库顶部的 **Actions**。
2. 选择 **每2小时爬黄金白银价格**。
3. 点击 **Run workflow**。
4. 等任务变成绿色对勾。
5. 回到仓库打开 `data/prices.json`，应该能看到第一条金银价格。
6. 打开 `deploy` 任务里的网址，就能看到金银趋势页。

之后会按北京时间大约 **00:17、02:17、04:17……** 自动运行。GitHub 忙的时候可能晚几分钟。

## 本地测试

只测试爬取和换算，不写文件：

```bash
npm install
npm run typecheck
npm run crawl:test
```

真正爬一次并写入 `data` 文件夹，再构建 React 趋势页：

```bash
npm run crawl
npm run build:site
```

构建好的页面在 `site/index.html`。

本地开发页面：

```bash
npm run dev
```

## 注意

- 价格只作参考，不构成投资建议。
- 汇率接口每天更新一次，所以 2 小时内汇率通常不变，金银价格会变。
- 同一个小时内手动重复运行，不会重复保存；每 2 小时正常运行会留下一个时间点。
- 仓库是公开的，`data` 文件夹里的数据任何人都能看。
