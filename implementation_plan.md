# 42club 多頁形象官網 — 技術實作規劃書 (`implementation_plan.md`)

> **依據文件**：[PRD.md](file:///c:/Users/Hi/Desktop/42-club/PRD.md)（v1.0）  
> **模式聲明**：本文件為 **Planning Mode（規劃階段）** 產出，**僅進行架構與規格藍圖規劃，未執行任何 HTML / CSS / JS 程式碼異動**。

---

## 1. 專案多頁檔案目錄結構樹

本專案嚴格遵守純原生靜態網站規範，**絕不包含 `package.json`、`node_modules/`、`vite.config.*`、`tailwind.config.*` 或任何前端框架設定檔**。

```text
42-club/
├── index.html          # 首頁（247withus！主視覺、6 成員快覽、入會 3 步驟、紅線公約、正向討論預覽）
├── team.html           # 專業團隊（理念導言、站長 1 位 + 秩序管理員 3 位圓形小卡、申訴承諾）
├── services.html       # 服務項目與互動 Demo（5 大服務、Demo A 契合配對、Demo B 極端言論即時警示）
├── contact.html        # 聯絡與入會註冊（階段 A 隨機 3 題驗證 + 冷卻/24h 鎖定、階段 B 個人檔案、檢舉表單、FAQ）
├── style.css           # 全站共用樣式表（:root 色票變數、Flexbox / Grid、3 階 RWD 斷點）
├── script.js           # 全站共用原生 JS（漢堡選單開合、圖片防破圖降級、各頁互動模組）
├── PRD.md              # 產品需求規格書
└── img/                # 【待對齊確認】專屬圖片素材資料夾（現行工作區為 images/，詳見第 5 節提問 #1）
    ├── tws-group.jpg
    ├── team-founder.png
    ├── team-mod-1.png
    ├── team-mod-2.png
    ├── team-mod-3.png
    ├── member-shinyu.png
    ├── member-dohoon.png
    ├── member-youngjae.png
    ├── member-hanjin.png
    ├── member-jihoon.png
    └── member-kyungmin.png
```

### 架構合規檢核
- **無框架／無編譯工具**：不建立 `package.json`，不引入 Vue、React、Next.js、Vite、Tailwind CSS、Bootstrap 或 jQuery。
- **全站相對路徑**：四個頁面皆位於根目錄，統一引用 `href="style.css"` 與 `src="script.js" defer`，禁止出現 `/` 開頭之根絕對路徑或寫死網域。

---

## 2. 全站色彩計畫、`:root` CSS 變數與 RWD 斷點規劃

### 2.1 明亮淺色系色彩計畫與 `:root` 變數表
依最新色彩指定，全站採「**整體網頁 `#ADD8E6` ＋ 部分框體 `#F0FFFF` ＋ 16px 大圓角應援小卡風**」：

| CSS 變數名稱 | HEX 色碼 | 語意角色與套用範圍 |
| :--- | :--- | :--- |
| `--color-primary` | `#38BDF8` | **主色（蘇打天藍）**：主 CTA 漸層起點、Focus 光環、Active 亮點 |
| `--color-secondary` | `#1D4ED8` | **輔助色（深海應援藍）**：重點標題強調、次要按鈕邊框文字、Hover 狀態 |
| `--color-surface` | `#ADD8E6` | **整體網頁背景色（粉嫩晴空藍）**：`<body>` 全站基底背景色 |
| `--color-hero-bg` | `#F0FFFF` | **Hero 上緣漸層亮色**：與 `#ADD8E6` 自然漸層融合 |
| `--color-footer-bg` | `rgba(240, 255, 255, 0.55)` | **頁尾柔和冰藍底**：`<footer>` 與交錯區塊底色 |
| `--color-card-bg` | `#F0FFFF` | **框體與應援小卡底色（冰晶淺青白）**：卡片、公約列、FAQ 與展示框底色 |
| `--color-text` | `#0F172A` | **主要內文與標題**：高對比深海藍黑文字 |
| `--color-text-muted` | `#334155` | **次要說明文字**：副標題、摘要、頁尾文字 |
| `--color-border` | `rgba(15, 23, 42, 0.14)` | **細邊框色**：卡片、導覽列底線、表單輸入框邊框 |
| `--color-danger` | `#DC2626` | **違規警示紅**：極端言論紅框警示、禁言一天罰則、答題錯誤標示 |
| `--color-success` | `#16A34A` | **安全／通過綠**：友善發言提示、知識驗證通過提示 |

```css
:root {
  --color-primary: #38BDF8;
  --color-secondary: #1D4ED8;
  --color-surface: #ADD8E6;
  --color-hero-bg: #F0FFFF;
  --color-footer-bg: rgba(240, 255, 255, 0.55);
  --color-card-bg: #F0FFFF;
  --color-text: #0F172A;
  --color-text-muted: #334155;
  --color-border: rgba(15, 23, 42, 0.14);
  --color-primary-soft: #F0FFFF;
  --color-danger: #DC2626;
  --color-danger-bg: #FEF2F2;
  --color-success: #16A34A;
  --color-success-bg: #F0FDF4;
  --radius-card: 16px;
  --radius-input: 12px;
  --radius-pill: 9999px;
  --container-max: 1200px;
}
```

### 2.2 字體搭配與排版系統
- **字體家族**：`"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif`
- **標題與數值**：`clamp()` 響應式字級（Hero `2rem ~ 3.1rem`、區塊標題 `1.6rem ~ 2.25rem`），倒數計時器與 `0 / 300` 字數統計採 `font-variant-numeric: tabular-nums`。

### 2.3 Flexbox / Grid 與 RWD 媒體查詢斷點規劃

| 裝置級距 | Media Query 條件 | 排版與互動規則 |
| :--- | :--- | :--- |
| **桌機版（多欄）** | 預設樣式（`>= 1025px`） | `.container` 設 `max-width: 1200px` 置中；Hero 採 `1.15fr 0.85fr` 雙欄 Grid；`.grid--6`（6 成員快覽）、`.grid--4`（4 位團隊卡）、`.grid--3`（3 步驟／討論卡）、`.grid--2`（雙欄表單）依區塊展開。 |
| **平板版（雙欄）** | `@media (max-width: 1024px)` | Hero 轉為單欄垂直排列；`.grid--3`、`.grid--4` 與 `.footer-grid` 收斂為 `repeat(2, minmax(0, 1fr))`；`.grid--6` 收斂為 `repeat(3, minmax(0, 1fr))`。 |
| **手機版（單欄）** | `@media (max-width: 768px)` | 全站所有 `.grid--2 / --3 / --4 / --6`、`.footer-grid` 與 `.form-inline-row` 全面改為 **`1fr` 單欄堆疊**；CTA 按鈕與連結輸入列改全寬；頂部導覽列隱藏橫向清單並顯示 `.nav-toggle` 漢堡鈕，點擊展開全寬垂直選單（`.nav-links.is-open`）。 |

---

## 3. 四分頁區塊拆解、跨頁導航與 `script.js` 架構規劃

### 3.1 跨頁導覽列 (Navbar) 相對路徑與 Active 規範
四個頁面共用同一組語意化 `<header class="site-header">` ＋ `<nav aria-label="主要導覽">`：

```html
<header class="site-header">
  <div class="container nav-bar">
    <a href="index.html" class="brand-logo">...</a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="primary-nav" aria-label="開啟導覽選單">...</button>
    <nav aria-label="主要導覽">
      <ul id="primary-nav" class="nav-links">
        <li><a href="index.html">首頁</a></li>
        <li><a href="services.html">服務項目</a></li>
        <li><a href="team.html">專業團隊</a></li>
        <li><a href="contact.html">聯絡方式</a></li>
      </ul>
    </nav>
  </div>
</header>
```

- **Active 狀態規範**：依所在頁面為對應 `<a>` 加上 `class="active"` 與 `aria-current="page"`（僅限當前頁面單一項目）。

### 3.2 四頁 `<main>` 內之 `<section>` 區塊階層拆解

#### Page 1：`index.html`（首頁）
1. `<section class="hero">`：明亮粉藍背景，包含 `TWS × 42 ONLY` 徽章、`247withus！` 主標語、核心訴求簡述、Primary CTA（`contact.html`）＋ Secondary CTA（`services.html`）、三大保障標籤，以及 `<aside class="hero__visual-card">` 團體照展示框。
2. `<section id="about-tws" class="section section--alt">`（認識 TWS 團體介紹）：`.grid--3` 介紹團名含義（Twenty Four Seven With Us）、專屬 Boyhood Pop 曲風與出道背景（2024.01.22《Sparkling Blue》/ PLEDIS / 粉絲名 42），協助吸引非粉認識團體。
3. `<section id="members-intro" class="section">`（6 位成員簡介與應援小卡）：以 `.grid--3` 展示申惟、金道勳、崔英宰、韓振、韓志薫、李炅潣圓形照片、國籍與擔當徽章及魅力簡介，按鈕攜帶 `?member=<key>#matcher-demo` 導向 `services.html`。
4. `<section class="section section--alt">`（入會 3 步驟導覽）：`.grid--3` 呈現 Step 01（知識驗證與公約）→ Step 02（建立 42 小卡）→ Step 03（配對同好與純淨交流）。
5. `<section class="section">`（社群紅線公約懶人包）：條列四大禁止行為（跨團拉踩、人身攻擊、惡意黑稱造謠、洗版廣告）＋ `.penalty-banner` 警示「違規帳號可能面臨禁言一天以上處置」。
6. `<section class="section section--alt">`（精選正向討論預覽）：`.grid--3` 呈現 3 張模擬正向討論卡片，底部附 CTA 前往 `services.html`。

#### Page 2：`team.html`（專業團隊）
1. `<section class="page-banner">`：團隊理念導言（創辦人同為 42，嚴選有禮貌守規章粉絲共同巡邏）。
2. `<section class="section">`（核心管理團隊 `.grid--4`）：4 張 `.team-card`（創辦人兼站長 `최고영재` ＋ 審核管理員 `이신유` ＋ 秩序巡邏員 `今天也是金道勳` ＋ 公約與申訴員 `yun.`），含圓形頭像、職稱與本命徽章、給新 42 的話、負責職務、每日巡邏時段。
3. `<section class="section section--alt">`（秩序承諾與申訴引導）：說明公平執法與申訴機制，導向 `contact.html#contact-report` 與 `contact.html`。

#### Page 3：`services.html`（服務項目與互動 Demo）
1. `<section class="page-banner">`：頁面導言（五大核心功能與可操作原型預覽）。
2. `<section class="section">`（五大核心服務 `.grid--3`）：純淨發文區、主題聊天室、個人應援主頁、同好契合推薦、極端言論保護網 ＋ 入會引導卡。
3. `<section id="matcher-demo" class="section section--alt">`（互動 Demo A — 42 契合夥伴配對模擬器）：本命下拉選單 ＋ 物料複選標籤，依分數排序輸出 3 張推薦小卡（含推薦物料外連）。
4. `<section id="moderation-demo" class="section">`（互動 Demo B — 極端言論即時檢測警示器）：快捷測試按鈕（正向／違規範例）＋ `<textarea>` 即時偵測，命中違禁詞時顯示 `#DC2626` 紅框警示與「禁言一天」提醒並停用送出鈕；安全內容可模擬送出至下方對話串。

#### Page 4：`contact.html`（聯絡方式與入會註冊）
1. `<section class="page-banner">`：說明「階段 A 驗證 → 階段 B 建檔」與聯繫／FAQ 功能。
2. `<section class="section">`（入會註冊雙欄 `.grid--2`）：
   - **左側階段 A（粉絲知識隨機驗證）**：由 50 題架構題庫隨機抽 3 題，提供 3 次改錯機會；錯滿 3 次進 10 分鐘冷卻（`localStorage` 紀錄），當日重試達 2 次上限鎖定 24 小時並顯示即時倒數；附純前端示範防護說明。
   - **右側階段 B（個人應援檔案表單）**：通過階段 A 後解鎖；含暱稱、IG/FB/Threads 帳號、本命、入坑原因、喜好物料複選 ＋ 動態新增安全物料分享連結（`http://`/`https://` 檢核）、期望收穫、300 字內自介（含 `0 / 300` 計數器）、必讀公約同意勾選，送出後產出模擬回執小卡。
3. `<section id="contact-report" class="section section--alt">`（一般聯繫與違規檢舉表單）：支援切換「一般聯繫 / 違規檢舉 / 禁言申訴」並顯示回報確認回饋。
4. `<section id="faq" class="section">`（常見問題 FAQ 手風琴）：5 題高頻問答，點擊切換 `aria-expanded` 與面板顯示。

### 3.3 外部共用 `script.js` 選單開合與模組化腳本架構

```text
script.js (IIFE + DOMContentLoaded 統一入口)
├── [全站基礎] initMobileNav()
│   ├── 監聽 .nav-toggle 點擊：切換 #primary-nav.is-open 並同步 aria-expanded 與 aria-label
│   ├── 監聽 #primary-nav a 點擊：手機版跳轉或錨點滑動後自動收合選單
│   └── 監聽 Escape 鍵：關閉已開啟的手機選單並將焦點移回漢堡按鈕
├── [全站基礎] initImageFallbacks()
│   └── 偵測圖片載入失敗或 naturalWidth === 0，自動加上 .is-fallback 顯示漸層 SVG 佔位
└── [分頁預留互動架構（依 DOM 元素是否存在條件啟動）]
    ├── initMatcherDemo()           // services.html (#matcher-form)
    ├── initModerationDemo()        // services.html (#moderation-form)
    ├── initQuizAndRegistration()   // contact.html (#quiz-form & #register-form)
    ├── initReportForm()            // contact.html (#report-form)
    └── initFaqAccordion()          // contact.html (.faq-trigger)
```

---

## 4. 網站專屬圖片素材清單（檔名、畫面描述、長寬比）

> **備註**：所有圖檔須配置 CSS 蘇打藍漸層底與 SVG／縮寫佔位降級機制；下表同時涵蓋首頁與團隊頁全部 11 項圖像位置。

| 編號 | 建議檔名 | 顯示頁面與位置 | 畫面內容與風格描述 | 長寬比 / 建議尺寸 |
| :--- | :--- | :--- | :--- | :--- |
| 01 | `tws-group.jpg` | `index.html` Hero 右側視覺框 | TWS 六位成員團體清爽校園／青春少年感合照，明亮自然光與蘇打藍白系穿搭，呈現活力與親切氛圍 | `16:9`（`1200×675`） |
| 02 | `team-founder.png` | `team.html` 創辦人小卡 | 創辦人 `최고영재` 代表性圓形頭像（明亮微笑少年感應援插畫或可愛應援物攝影，蘇打藍主色調） | `1:1` 正圓（`400×400`） |
| 03 | `team-mod-1.png` | `team.html` 審核管理員小卡 | 審核管理員 `이신유` 代表性圓形頭像（清新藍白氣泡風格角色／應援手燈或徽章插畫） | `1:1` 正圓（`400×400`） |
| 04 | `team-mod-2.png` | `team.html` 秩序巡邏員小卡 | 秩序巡邏員 `今天也是金道勳` 代表性圓形頭像（海鹽檸檬與晴空元素之秩序巡邏徽章插畫） | `1:1` 正圓（`400×400`） |
| 05 | `team-mod-3.png` | `team.html` 公約申訴員小卡 | 公約與申訴員 `yun.` 代表性圓形頭像（柔和雲朵筆記本與守護盾牌意象之清爽插畫） | `1:1` 正圓（`400×400`） |
| 06 | `member-shinyu.png` | `index.html` 成員快覽 | TWS 隊長 申惟 (SHINYU) 個人特寫圓形應援照，乾淨明亮背景突出五官與隊長穩重氣質 | `1:1` 正圓（`400×400`） |
| 07 | `member-dohoon.png` | `index.html` 成員快覽 | TWS 成員 金道勳 (DOHOON) 個人特寫圓形應援照，清爽舞台或日常造型呈現中心位魅力 | `1:1` 正圓（`400×400`） |
| 08 | `member-youngjae.png` | `index.html` 成員快覽 | TWS 主唱 崔英宰 (YOUNGJAE) 個人特寫圓形應援照，溫暖微笑展現清亮主唱親和力 | `1:1` 正圓（`400×400`） |
| 09 | `member-hanjin.png` | `index.html` 成員快覽 | TWS 成員 韓振 (HANJIN) 個人特寫圓形應援照，柔和光影突顯清秀少年感 | `1:1` 正圓（`400×400`） |
| 10 | `member-jihoon.png` | `index.html` 成員快覽 | TWS 主舞 韓志薫 (JIHOON) 個人特寫圓形應援照，活潑開朗神情搭配淺藍白背景 | `1:1` 正圓（`400×400`） |
| 11 | `member-kyungmin.png` | `index.html` 成員快覽 | TWS 忙內 李炅潣 (KYUNGMIN) 個人特寫圓形應援照，充滿朝氣的可愛笑容與青春氛圍 | `1:1` 正圓（`400×400`） |

---

## 5. 待確認規格差異與未定義細節提問 (Open Questions)

在核對 [PRD.md](file:///c:/Users/Hi/Desktop/42-club/PRD.md)、現行工作區狀態與本輪規劃要求後，發現以下 **5 項規格尚未完全對齊或待定義**，請於確認後再決定後續執行動作：

1. **圖片資料夾名稱不一致（`img/` vs `images/`）**
   - [PRD.md](file:///c:/Users/Hi/Desktop/42-club/PRD.md#L106) 與現行工作區使用的是 **`images/`**（裡面已有你上傳的 11 張圖檔與 `README.txt`），但本輪指令第 1 點指定目錄為 **`img/`**。
   - **提問**：是否要將現有 `images/` 資料夾與 HTML 內的 `src="images/..."`、以及 `PRD.md` 統一重命名改為 `img/`？還是繼續沿用 `images/`？
2. **圖片素材來源確認（保留你上傳的照片 vs AI 重新生成專屬圖片）**
   - 本輪指令第 4 點提到「網站所需生成的專屬圖片素材清單」，但目前工作區資料夾內已放入你自備的 11 張真實照片（`tws-group.jpg` 與 10 張 `.png`）。
   - **提問**：這份圖片清單是作為規劃紀錄並**保留你已上傳的照片**，還是希望針對團隊頭像（或全站圖片）另外使用圖像生成工具製作全新插畫來替換？
3. **團隊成員新名稱尚未同步回寫至 `PRD.md`**
   - 你已將團隊名稱改為 `최고영재`、`이신유`、`今天也是金道勳`、`yun.`（並已更新至 HTML），但 [PRD.md](file:///c:/Users/Hi/Desktop/42-club/PRD.md#L141-L149) 第 4.2 節目前僅寫角色數量與欄位規範，尚未明文鎖定這 4 位管理員的指定暱稱、本命配置與巡邏時段。
   - **提問**：是否需要把這 4 位最終定案名稱與各自巡邏時段同步補入 `PRD.md`？
4. **知識驗證 50 題庫的正式題目與 `services.html` 違禁詞清單範圍**
   - 目前 [PRD.md](file:///c:/Users/Hi/Desktop/42-club/PRD.md#L175) 規劃「50 題架構＋官方確認範例題，冷門細節由業主補齊」，現行 `script.js` 內含 10 題可抽取題目＋第 11～50 題待填佔位；`services.html` 極端言論偵測目前預設 11 個示範違禁詞。
   - **提問**：正式驗收時，第 11～50 題是否維持由你自行補齊（或需不需要現在提供題目列表讓我填入），以及是否有特定飯圈黑稱／敏感詞希望加進違禁詞庫？
5. **與現行工作區 Phase 2 檔案之執行關係**
   - 目前專案資料夾內已存在先前建置的 4 個 HTML、`style.css` 與 `script.js`；若你確認本計畫書，是否只需針對本輪定案的差異處（例如 `img/` 路徑統一或 `PRD.md` 同步）做最終調整即可，還是希望依計畫書重新檢視／重構特定區塊？
