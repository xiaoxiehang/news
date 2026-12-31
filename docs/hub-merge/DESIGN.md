# `hub.xiaojj.pro` 四站大合并设计方案（第一阶段：架构、UI 样板与迁移规范）

> **阶段边界声明（Phase 1）**：本阶段仅交付**完整架构与交互设计方案 + 单文件真实可交互 UI 样板（[`hub-prototype.html`](./hub-prototype.html)）+ 桌面/移动端多状态实拍截图（[`screenshots/`](./screenshots/)）**，并推送至独立设计分支 `design/hub-merge-phase1`。**不改 `main` 分支、不触发生产部署、不改动任何现有线上服务与 DNS 子域名**；待验收通过后进入第二阶段代码实现。

---

## 一、信息架构（IA）：八大模块收拢、首屏清爽与渐进披露

### 1.1 核心痛点与收拢原则

合并后 `hub.xiaojj.pro` 需承载 **Hub 既有资源总览 4 页签**（`会浪费的` / `Google 额度` / `产品入口` / `运维与账号`）与 **新并入 4 个子站**（`1.xiaojj.pro` 三合一资讯、`price.xiaojj.pro` 六分类低价、`log.xiaojj.pro` 连接与订阅管理、`comfy.xiaojj.pro` 三模式生图入口）。

若将 8 个模块平铺在顶栏，将直接造成：
1. **首屏认知过载**：日常高频公开阅读（看早报、查好价）与低频高敏后台操作（改 Token 配额、跑 GPU 生图、查运维台账）混排，违反席克定律（Hick's Law）。
2. **移动端导航崩塌**：`375px–390px` 宽度下 8 个顶栏项必然折成双行或被迫长距离横滑，挤压首屏有效内容区。

因此，全站采用 **「五域一级导航 + 页内分段控件（Apple Segmented Control）+ 次要控件渐进披露」** 的两层架构：

```mermaid
flowchart TD
    Root["hub.xiaojj.pro 统一工作台（52px 顶栏 / 移动端底部五域拇指栏）"]

    Root --> D1["1. 总览 (#/hub/*)<br/>默认首屏"]
    Root --> D2["2. 资讯 (#/news/*)<br/>原 1.xiaojj.pro"]
    Root --> D3["3. 低价 (#/price/*)<br/>原 price.xiaojj.pro"]
    Root --> D4["4. 连接 🔒 (#/log/*)<br/>原 log.xiaojj.pro"]
    Root --> D5["5. 生图 🔒 (#/comfy/*)<br/>原 comfy.xiaojj.pro"]

    D1 --> D1A["会浪费的（主流程默认直出）<br/>↳ 渐进披露：>14天充裕周期项折叠"]
    D1 --> D1B["Google 额度（Ultra 20x $100赠金 + 免费机）<br/>↳ 渐进披露：12个月FIFO批次表按需展开"]
    D1 --> D1C["产品入口（已并入页内直达 + 独立外链分栏）"]
    D1 --> D1D["运维与账号（上游健康直出）<br/>↳ 渐进披露：敏感账号默认****脱敏，管理员按需显隐"]

    D2 --> D2A["早报（实时10源RSS + AI摘要）<br/>↳ 渐进披露：往期归档收纳至右侧/底部抽屉"]
    D2 --> D2B["股市（美股11板块 / 全球10股指）"]
    D2 --> D2C["GitHub（13分类胶囊横滑）<br/>↳ 渐进披露：创建时间筛选仅在『新星榜』显露"]

    D3 --> D3A["6-Tab 分段：全部 / Apple / Steam / Epic / Google Play / 其他<br/>↳ 渐进披露：Steam AppID 实时查价收纳至抽屉"]

    D4 --> Gate4{"双轨鉴权门"}
    Gate4 -->|"个人 Token 态"| D4User["流量与订阅 + 本人连接记录（严格行级隔离）"]
    Gate4 -->|"管理员会话态"| D4Admin["流量与订阅 + 全局连接记录 + 订阅管理（一人一Token）"]

    D5 --> Gate5{"访问鉴权门（管理员态 SSO 免二次输入）"}
    Gate5 -->|"验证通过"| D5Modes["三模式分段：文生图 / 图生图 / 工作流预设<br/>↳ 渐进披露：Steps / CFG / Sampler / Seed 默认折叠"]
```

### 1.2 首屏屏效预算与渐进披露规则

| 界面层级 | 桌面端 (`>= 769px`) | 移动端 (`<= 768px`) | 设计意图 |
| :--- | :--- | :--- | :--- |
| **一级全局导航** | 顶部粘性毛玻璃单行 `52px`（居中 5 项 + 右侧 `⌘K` 快捷跳转） | 顶部仅 `48px` 极简状态条；**5 项主导航全部下沉至底部 `58px + safe-area` 拇指热区** | 零折行、单手大拇指 100% 可达 |
| **营销题头 / 页面标题栏** | **0 px（彻底移除）** | **0 px（彻底移除）** | 功能页无巨幅 `<h1>` 横幅与装饰标语，仅保留 `.sr-only` 无障碍语义标题 |
| **页内二级分段与状态条** | `48px`（左侧 Segmented Control，右侧实时状态与核心动作） | `44px` 分段条 + 紧凑状态行 | 距离视口顶部 `< 116px` 直接进入核心业务列表，**首屏有效数据面积占比 > 82%** |
| **次要功能渐进披露** | 往期早报、Steam 单品查价、签发新 Token、订阅二维码统一收进按需呼出的侧栏抽屉；ComfyUI 采样高级参数、Google 赠金批次明细、远期不紧迫权益默认折叠 | 侧栏抽屉在移动端自动变形为 `72svh` 底部圆角半屏抽屉（Bottom Sheet） | 主流程一眼看清，低频参数绝不喧宾夺主 |

---

## 二、功能对等清单与数据接口架构（后端不搬家）

### 2.1 同源反向代理 + 原生前端整合 vs `iframe` 嵌入的架构取舍

> **架构决策**：四个子站的后端进程、数据库、GitHub Actions 定时管线与 GPU 推理节点**全部原地保留不搬家**；前端层**统一采用「Hub 原生视图整合 + `hub.xiaojj.pro/api/*` 同源反向代理」**，**不采用跨域 `iframe` 拼接**。

| 评估维度 | 方案 A：Hub 原生前端整合 + 同源反向代理（**推荐采用**） | 方案 B：`iframe` 嵌入原四站页面（不采用） |
| :--- | :--- | :--- |
| **子域名可删除性（硬指标）** | **完全满足**。浏览器仅访问 `hub.xiaojj.pro` 同源路径，验收后 `1` / `price` / `log` / `comfy` 四个子域名可直接从 DNS 删除，源站防火墙可锁死仅允许 Hub 网关 IP 回源。 | **无法彻底删域名或仍需配同源反代**。`iframe src` 在客户端渲染，若指向原域名则旧域名一删即挂；若指向同源路径仍需配置反代，且多套 HTML 壳无法复用鉴权。 |
| **安全与防裸奔能力** | **极高**。`comfy` 的“链接即权限” Capability URL 与 `GITHUB_TOKEN` 全部藏在 Hub 服务端反代层注入，浏览器 Network 面板与源码零暴露。 | **高危**。若 `iframe` 直接加载含权限路径的 URL，打开 DevTools 即可拷走裸奔链接。 |
| **Apple / iOS Safari 兼容性** | 同源一级 `HttpOnly; SameSite=Strict` Cookie，完全不受 Safari ITP 第三方 Cookie 拦截影响。 | 跨子域/嵌套 `iframe` 会话极易被 iOS/macOS Safari ITP 拦截导致反复掉登录。 |
| **UI 一致性与移动端体验** | 100% 统一苹果简约基线、`6vw / 24px` 边距、浅/深色同步、`⌘K` 全局直达、无双滚动条。 | 暗房黑金风（`1`/`price`）与后台管理风混杂，移动端双层滚动条 + `100vh` 底部遮挡体验割裂。 |

*补充兜底*：对于 `comfy`，日常 99% 生成场景走 Hub 原生「三模式轻量工作台」调取 `/api/comfy/*`；若管理员偶发需要调试底层完整节点连线图，可在工作台高级菜单提供「底层节点画布 ↗」入口，指向同源反代路径 `/_proxy/comfy/`，由网关层统一强制校验 `hub_admin_sid` 会话 Cookie，既免搬后端又绝不暴露公网子域名。

### 2.2 全量功能对等与接口映射清单

#### A. Hub 既有资源总览四页签（保留并升级）

| 既有页签 | 既有核心功能 | 合并后落位 | 数据源 / 接口接入方式 |
| :--- | :--- | :--- | :--- |
| **会浪费的** | 即将过期/重置的月度赠金、限免窗口、订阅余量、自动续费扣款预警 | `总览 → 会浪费的`（`#/hub/waste`，全站默认首屏） | Hub 既有配置源 + 联动 `/api/price/data/epic-free.json` 限免倒计时；已核销标记持久化至本地/服务端状态 |
| **Google 额度** | Ultra 20x 每月 \$100 云赠金领取核对、1 年滚动到期批次、GCP `e2-micro` 免费机与 Standard 200GB 流量水位、教程入口 | `总览 → Google 额度`（`#/hub/google`） | Hub 既有台账数据接口；保留 [`gcp-node.html`](../../gcp-node.html) 图文指南页内/新标签直达 |
| **产品入口** | `*.xiaojj.pro` 全家桶站点快捷导航 | `总览 → 产品入口`（`#/hub/products`） | 已并入的 4 站改为**页内路由直达**（零刷新切换）；`xiaojj.pro` / `video` / `tv` / `pic` / `img` / `moss` 保持独立外链卡片 |
| **运维与账号** | 节点在线状态、定时任务健康度、核心账号与结算绑定备注 | `总览 → 运维与账号`（`#/hub/ops`） | 公开健康探针走 `/api/hub/health`；账号敏感字段拆分至鉴权接口 `/api/hub/accounts`（未解锁默认 `****` 脱敏） |

#### B. `1.xiaojj.pro`（早报 / 股市 / GitHub 趋势）逐项对等

| 原站页面与功能点 | 合并后落位 | 接口映射（后端原地不动） | 关键边界与红线保障 |
| :--- | :--- | :--- | :--- |
| **AI 早报：实时 RSS 现查 + AI 选稿摘要**（原调 `mu-node` 实时接口，读秒计时，一键复制全文） | `资讯 → 早报`（`#/news/briefing`） | `GET /api/news/briefing-live` → 同源流式反代至 `https://mu-node.xiaomuhe.cn/api/briefing-live`（`Cache-Control: no-store`） | **防超时要点**：实测实时生成耗时 18–46 秒，反代层必须开启流式无缓冲透传并设 `proxy_read_timeout 90s`（或走 Edge Streaming Rewrite），**严禁套用 10s/30s 超时的普通 Serverless 函数**。失败直接展示 503 错误态与重试按钮，**绝不回退旧静态 `briefing.json`**。 |
| **AI 早报：往期早报归档浏览** | `资讯 → 早报 → [往期归档] 抽屉` | `GET /api/news/archive/index.json` 及 `briefing-YYYY-MM-DD.json` → 反代原 `news` 静态数据目录 | 收纳至按需抽屉，点击任意历史日期无缝渲染，支持一键切回「今日实时」。 |
| **全球股市：美股 11 大行业 ETF + 全球 10 大股指实时涨跌**（新浪 `hq.sinajs.cn` GBK 解析、红涨绿跌热力排序、部分标的缺失 `partial` 提示） | `资讯 → 股市`（`#/news/stock`） | `GET /api/stock/sectors` → 反代原 Vercel Serverless [`/api/sectors`](../../api/sectors.js) | 保持 `Cache-Control: no-store`；上游超时或解析为空时原样返回 **HTTP 503**，前端展示诚实失败态，**零历史收盘快照回退**；严格延续既有**红涨绿跌**视觉约定。 |
| **GitHub 趋势：新星榜 + 今日热榜 + 11 个垂直分类（共 13 Tabs）** | `资讯 → GitHub`（`#/news/github`） | `GET /api/github/trending?tab=<id>` → 反代原 [`/api/trending`](../../api/trending.js)（服务端持有 `GITHUB_TOKEN`） | 完整保留服务端 `CATEGORY_OVERRIDES` 分类纠偏表与 `CATEGORY_EXCLUDE` 内容黑名单；遇 GitHub 403/429 限流返回 **HTTP 503**，前端报错重试，**绝不回退 `data/github.json` 静态快照**。 |
| **GitHub 趋势：新星榜创建时间筛选（全部/7天/30天/90天）、无限滚动（200条封顶）、涨星 `+N` 徽章、夜间 AI 点评** | `资讯 → GitHub` 列表内聚展示 | 补充非阻塞拉取 `/api/github/stars-history.json` 与 `/api/github/insights.json` → 反代 `xiaoxiehang/news` 每日 Actions 产出的 JSON | 创建时间筛选仅在 `rising`（新星榜）激活时渐进显露；`daily-update.yml` 夜间质检管线留在原 GitHub 仓库无需迁移；补充 JSON 若加载失败不阻塞实时主列表渲染。 |

#### C. `price.xiaojj.pro`（6-Tab 低价雷达）逐项对等

| 原站功能点 | 合并后落位 | 接口映射（后端原地不动） | 关键边界与红线保障 |
| :--- | :--- | :--- | :--- |
| **五源好价聚合与 6-Tab 切换**（`全部` / `Apple` / `Steam` / `Epic` / `Google Play` / `其他`，带实时数量角标） | `低价`（`#/price/<cat>`） | `GET /api/price/data/{daily-picks,app-drops,deals,epic-free,play-drops}.json` → 反代原 `news` 静态数据层 | `price-watch.yml` 每日巡检与 Bark 推送原封不动保留在 `xiaoxiehang/news` 仓库；前端按全局折扣力度降序排列，分类 Tab 内保留全局 `#1–#3` Top 3 红标。 |
| **跨区价格对比与防塌陷媒体封面**（Apple 国/美/港区同卡展示、Steam 好评率与评价数、Epic 截止时间、破图自动兜底） | `低价` 双列紧凑横卡 + 即时关键词搜索 | 同上 | 保持图片加载失败 `onerror` 矢量占位兜底，严防缺图导致卡片高度参差不齐。 |
| **Steam 单品实时查价代理** | `低价 → [Steam 实时查价] 抽屉` | `GET /api/price/steam-price?appid=<id>` → 反代原 [`/api/steam-price`](../../api/steam-price.js) | 保留 `^\d{1,10}$` 参数白名单校验与 `s-maxage=300` 边缘短缓存。 |

#### D. `log.xiaojj.pro`（连接记录 / 一人一 Token 订阅管理）逐项对等

| 原站功能点 | 合并后落位 | 接口映射（后端原地不动） | 关键边界与红线保障 |
| :--- | :--- | :--- | :--- |
| **登录与权限校验**（管理员鉴权 + 单用户凭个人 Token 查自身状态） | `连接 🔒` 鉴权门（`#/log/*`） | `POST /api/auth/login`（管理员）<br/>`POST /api/log/session`（个人 Token） | 未登录访问 `/api/log/*` 一律返回 `401 Unauthorized`；个人 Token 仅通过 POST Body 提交换取 `HttpOnly` 会话，严禁出现在 URL Query。 |
| **用量与流量面板 + 专属订阅导入**（周期已用/配额、上下行分布、近 7/30 日趋势、在线设备数、Clash / Shadowrocket / Sing-box 一键复制与二维码） | `连接 → 流量与订阅`（`#/log/overview`） | `GET /api/log/me/usage`（个人会话）<br/>`GET /api/log/sub-link`（生成带签名订阅链接） | 界面默认展示脱敏标识 `sub_****9c4e`，仅在点击复制/扫码时写入剪贴板或渲染二维码，防录屏/旁窥泄密。 |
| **实时连接记录页**（时间、订阅标识、目标域名/端口、命中分流规则、出站节点、协议、上下行字节、延迟、搜索与暂停刷新） | `连接 → 连接记录`（`#/log/records`） | `GET /api/log/records?mode=&q=&cursor=` → 同源鉴权反代至 `log` 后端服务 | 个人 Token 会话由服务端强制注入 `WHERE token_id = session.token_id`，严防越权查看他人连接记录；管理员会话可查看全局并按用户筛选。 |
| **管理页：一人一 Token 订阅管理**（签发新 Token、设置流量上限与有效期、重置/轮换 Token 作废旧链、一键停用/启用） | `连接 → 订阅管理`（`#/log/tokens`，**仅管理员态渲染**） | `GET/POST /api/log/admin/tokens`<br/>`POST /api/log/admin/tokens/:id/{rotate,toggle,quota}` → 反代至 `log` 管理端接口 | Hub 反代层校验 `hub_admin_sid` 通过后，在服务端向内网 `log` 后端注入 `X-Log-Admin-Key`，前端零管理密钥。 |

#### E. `comfy.xiaojj.pro`（ComfyUI 生成入口三模式）逐项对等

| 原站功能点 | 合并后落位 | 接口映射（后端原地不动） | 关键边界与红线保障 |
| :--- | :--- | :--- | :--- |
| **私有权限防护**（原“链接即权限”，知道入口地址即可调用 GPU） | `生图 🔒` 访问鉴权门（`#/comfy/*`） | 复用 `hub_admin_sid`（管理员已解锁连接模块时 SSO 自动免密通行；未登录先过鉴权门） | **彻底终结“链接即权限”裸奔风险**：未认证状态下前端不加载任何工作流配置，`/api/comfy/*` 网关直接拦截返回 `401`。 |
| **模式一：文生图（Text-to-Image）**（正向/负向提示词、快捷风格词、画幅比例 `1:1 / 3:4 / 16:9 / 9:16`、Steps/CFG/Sampler/Seed 高级折叠参数） | `生图 → 文生图`（`#/comfy/txt2img`） | `POST /api/comfy/prompt`（服务端将精简表单参数填充进受管工作流模板并注入 `COMFY_CAPABILITY_TOKEN` 转发至 GPU 节点） | 前端只传业务参数与预设 ID，不暴露后端内网 IP 与原始 Capability URL。 |
| **模式二：图生图（Image-to-Image）**（参考底图上传、重绘幅度 Denoise `0.15–0.95` 滑杆、结构保持选项） | `生图 → 图生图`（`#/comfy/img2img`） | `POST /api/comfy/upload`（限制 `<= 15MB` 图像 MIME 并剥离元数据）+ `POST /api/comfy/prompt` | 上传临时文件仅绑定当前会话，禁止未授权枚举。 |
| **模式三：受管工作流预设（Workflow Presets）**（写实摄影 / 4× 超清放大 / ControlNet 线稿控制 / 白底商业棚拍）+ **实时采样进度、显存队列状态与历史画廊参数复用** | `生图 → 工作流预设`（`#/comfy/workflow`）及右侧画布舞台 | `WSS /api/comfy/ws`（鉴权 WebSocket 进度透传）<br/>`GET /api/comfy/history` & `/api/comfy/view?id=` | 生成结果图统一走同源 `/api/comfy/view` 流式代理输出，彻底阻断客户端与 GPU 源站直连。 |

---

## 三、UI 与交互设计规范（苹果式简约基线）

### 3.1 视觉系统与布局几何基线

1. **纯净色彩与明暗双主题**：
   - **浅色默认基线（Cupertino Daylight）**：画布 `#FBFBFD`、一级卡片表面 `#FFFFFF`、分段槽与次级填充 `#F2F2F7`、主墨色 `#1D1D1F`、次级正文 `#515154`、辅助说明 `#86868B`、1px 极细分割线 `rgba(0,0,0,0.08)`、唯一系统交互强调色 `#0071E3`（Apple System Blue）。
   - **深色基线（Obsidian Calm）**：画布 `#0B0B0D`、表面 `#151518`、分段槽 `#202025`、主文字 `#F5F5F7`、强调色 `#2997FF`。
   - **语义数据色克制使用**：除交互焦点蓝外，红（`#D70015`）与绿（`#248A3D`）仅用于股市涨跌（延续既有**红涨绿跌**认知）、`<24h` 临期预警、HTTP 503 故障与节点健康指示；严禁霓虹发光描边、严禁深底紫字、严禁渐变艺术字与装饰网格背景。
2. **全屏通栏栅格（拒绝窄盒局促感）**：
   - **桌面与平板端（`> 768px`）**：`width: 100%` 全屏通栏，左右内边距严格固定为 **`padding-inline: 6vw`**（在 `1440px` 视口下为 `86.4px`，在 `2560px` 大屏下自然呼吸舒展）。
   - **移动端（`<= 768px`）**：左右内边距严格固定为 **`padding-inline: 24px`**，全站 `overflow-x: clip`，杜绝任何横向撑破溢出。
3. **排版与数字对齐**：
   - 字体栈优先调用系统原生 `-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Noto Sans CJK SC"`，零外部字体阻塞首屏渲染。
   - 全部价格、折扣百分比、股指点位、涨跌幅、流量 GB、延迟 ms、倒计时与 Star 数强制启用 `font-family: var(--font-mono); font-variant-numeric: tabular-nums`，确保上下行小数点与数位垂直对齐。
4. **功能页零营销题头、零冗余标题栏**：
   - 切换任何一级域或二级分段，**绝不出现占满半屏的 Hero 横幅、口号副标题或重复当前 Tab 名字的大号标题栏**，顶栏之下直接就是分段切换器与第一条业务数据。

### 3.2 动效、四态闭环与无障碍人机工程

- **克制阻尼动效**：统一采用 Apple 阻尼曲线 `cubic-bezier(0.22, 1, 0.36, 1)`，过渡时长控制在 `150ms–200ms`；按钮点击具备 `scale(0.98)` 微触觉反馈；严格响应 `@media (prefers-reduced-motion: reduce)` 一键关闭全部动画与平滑滚动。
- **四态完备规范（样板右下角内置「状态验收切换器」可实时点击验证）**：
  1. **正常态（Normal）**：高信噪比列表/横卡，主次层级分明。
  2. **加载态（Loading）**：普通列表采用柔光骨架条（Shimmer Skeleton）；**AI 早报专属加载态**显示实时递增的已等待秒数（`已等待 N 秒`），消解 20–35 秒实时 LLM 选稿等待焦虑。
  3. **空状态（Empty）**：克制说明当前筛选无结果，并紧跟一键「清空/恢复默认筛选」动作按钮。
  4. **错误态（Error / 503）**：早报、股市、GitHub 趋势上游失败时明确告知 `HTTP 503` 原因，并声明**「遵循零静态回退原则，绝不展示旧快照充数」**，配主色「立即重试」按钮。
- **全键盘流与移动端单手拇指可达**：
  - **桌面键盘流**：`⌘K` / `Ctrl+K` 呼出全局命令跳转面板；非输入焦点下按数字键 `1`–`5` 秒切五大一级域；分段控件 `role="tablist"` 内支持 `←` / `→` 方向键循环切页；ComfyUI 支持 `⌘Enter` 直接提交生图；`Esc` 关闭任意抽屉与弹窗；全交互元素配备 `2px solid var(--accent)` 清晰 `:focus-visible` 焦点环。
  - **移动端拇指热区**：主导航固定于屏幕底端（每个触控热区高 `>= 48px`），配合 `env(safe-area-inset-bottom)` 避开 iOS 底部 Home Indicator；页内胶囊条支持惯性横滑且隐藏杂乱滚动条；侧栏抽屉自动转为单手易够达的底部半屏抽屉。

---

## 四、安全架构：防收录、鉴权门与零前端密钥

### 4.1 全站防搜索引擎收录（三层防线）

合并后 `hub.xiaojj.pro` 维持严格私有工作台属性，实施三层防爬防索引策略：
1. **根路径 `robots.txt`**：
   ```txt
   User-agent: *
   Disallow: /
   ```
2. **HTML 元标签**：主文档 `<head>` 固化 `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">`。
3. **网关全响应头注入 + Referrer 剥离**：
   - 在反向代理 / Middleware 层对**所有响应（含 HTML、JSON `/api/*`、代理图片）**统一注入响应头：`X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`。
   - 全站配置 `<meta name="referrer" content="no-referrer">` 及响应头 `Referrer-Policy: no-referrer`，确保从 Hub 点击跳转到 GitHub 仓库、新闻源站、Steam 商店等外部链接时，**绝不通过 HTTP `Referer` 头向第三方站点泄露 `hub.xiaojj.pro` 域名及内部路由路径**。

### 4.2 双层鉴权门（杜绝 `log` 后台与 `comfy` 裸奔）

```mermaid
sequenceDiagram
    participant U as 浏览器 (hub.xiaojj.pro)
    participant G as Hub 同源网关 / Edge Auth
    participant L as log 后端服务 (内网/白名单)
    participant C as ComfyUI GPU 节点 (内网/白名单)

    U->>G: POST /api/auth/login { passcode }
    Note over G: IP 限流 (5次/15min) + Argon2/scrypt 恒定时间比对
    G-->>U: Set-Cookie: hub_admin_sid=<HMAC签名令牌>; HttpOnly; Secure; SameSite=Strict

    U->>G: GET /api/log/admin/tokens (自动携带 HttpOnly Cookie)
    G->>G: 校验 hub_admin_sid 签名与过期时间
    G->>L: 服务端注入 Header: X-Log-Admin-Key: $LOG_ADMIN_SECRET
    L-->>G: 返回脱敏 Token 列表与配额
    G-->>U: 200 JSON (不含任何后端管理密钥)

    U->>G: POST /api/comfy/prompt { mode, prompt, ratio, presetId }
    G->>G: 校验 hub_admin_sid + 组装受管工作流模板
    G->>C: 转发至 $COMFY_UPSTREAM_URL (注入 $COMFY_CAPABILITY_TOKEN)
    C-->>G: 任务队列 prompt_id
    G-->>U: 200 { prompt_id } (前端全程不知晓源站地址与权限链接)
```

- **未认证零信任拦截**：未携带有效会话访问 `/api/log/*`、`/api/comfy/*`、`/api/hub/accounts` 时，网关层直接短路返回 `HTTP 401`，不触达上游 GPU 或日志后端；静态前端包中不包含任何私有工作流拓扑、内部节点 IP 或账号明文。
- **个人订阅态与管理员态权限隔离**：
  - 个人用户在 `连接` 模块输入自身订阅 Token（`POST /api/log/session`）仅签发受限 Cookie `hub_sub_sid`（作用域仅限 `/api/log/me/*`），服务端按该 Token 强制过滤数据，无法访问 `/api/log/admin/*` 与 `/api/comfy/*`。
  - 管理员口令解锁签发 `hub_admin_sid`（有效期 12 小时，支持顶栏一键主动销毁锁定），单次登录即可同时通行 `连接管理`、`ComfyUI 生图` 与 `运维台账脱敏查看`。

### 4.3 密钥不进前端（CI 静态扫描红线）

- 所有敏感凭据（`HUB_ADMIN_PASSWORD_HASH`、`HUB_SESSION_SECRET`、`GITHUB_TOKEN`、`LLM_API_KEY`、`LOG_UPSTREAM_URL`、`LOG_ADMIN_KEY`、`COMFY_UPSTREAM_URL`、`COMFY_CAPABILITY_TOKEN`）**100% 仅存在于服务端环境变量**。
- 在 GitHub Actions / 发布前检查脚本中加入静态包门禁扫描（匹配 `ghp_`、`sk-`、`Bearer `、内网 IP 段及旧 `comfy` 权限路径特征），检出非零匹配即拒绝构建部署。

---

## 五、分阶段迁移、验证方法、删域名时机与秒级回滚

### 5.1 五阶段平滑上线路线图

| 阶段 | 动作范围 | 线上影响 | 准入 / 准出验证标准 |
| :--- | :--- | :--- | :--- |
| **Phase 1：设计样板验收（当前阶段）** | 提交 `DESIGN.md` + 单文件可交互 `hub-prototype.html` + 桌面/移动多态截图至 `design/hub-merge-phase1` 分支 | **零线上改动**（不改 `main`、不部署、不动 DNS） | 用户审阅 IA 导航层级、四站功能对等度、苹果简约基线 UI 与安全鉴权流并确认签字 |
| **Phase 2：Hub 并行集成与同源反代联调** | 在 `hub.xiaojj.pro` 上线新版统一前端与 `/api/{auth,news,stock,github,price,log,comfy}/*` 反代；**原 `1`、`price`、`log`、`comfy` 四站保持原状独立并行服务** | 原四站用户与定时任务 0 感知；新功能仅在 `hub.xiaojj.pro` 可访问 | 完成下方 **§5.2 全量对等与安全验收清单** 100% 绿灯 |
| **Phase 3：双跑核对与存量客户端订阅排查** | 对比 `hub.xiaojj.pro` 与原四站在早高峰、晚间质检及限流场景下的表现；**专项排查 Clash / Shadowrocket 客户端订阅拉取域名** | 四站与 Hub 双跑 | 若存量代理客户端配置了 `https://log.xiaojj.pro/sub/<token>` 拉取订阅，需先在 Hub 提供 `/api/sub/<token>`（或独立订阅专用入口）并完成客户端迁移，确认 `log.xiaojj.pro` 连续 7 天无残余客户端自动拉取请求 |
| **Phase 4：`302` 临时重定向观察期（7 天）** | 将四个子域名访问流量挂 **HTTP `302 Found`（临时跳转，严禁过早用 `301` 防止浏览器死缓存）** 指引至 Hub 对应深链：<br/>• `1.xiaojj.pro/news.html` → `hub.xiaojj.pro/#/news/briefing`<br/>• `1.xiaojj.pro/stock.html` → `hub.xiaojj.pro/#/news/stock`<br/>• `1.xiaojj.pro/github.html` → `hub.xiaojj.pro/#/news/github`<br/>• `price.xiaojj.pro` → `hub.xiaojj.pro/#/price/all`<br/>• `log.xiaojj.pro` → `hub.xiaojj.pro/#/log/overview`<br/>• `comfy.xiaojj.pro` → `hub.xiaojj.pro/#/comfy/txt2img` | 访问旧书签自动落入 Hub 对应功能页 | 连续观察 7 天：反代网关 `5xx` 率正常、无鉴权绕过、无客户端断连、早报长耗时请求无网关超时截断 |
| **Phase 5：正式删除四子域名与源站封口** | **仅在 Phase 2–4 全部对等验证通过且 7 天观察期零故障后执行**：<br/>1. 解绑 Vercel / 网关上的 `1`、`price`、`log`、`comfy` 四个子域名；<br/>2. 删除 DNS 中对应 4 条 A / CNAME 记录；<br/>3. 收紧 `log` 与 `comfy` 源站防火墙为仅允许 `hub.xiaojj.pro` 网关 IP 回源。 | 四个旧子域名正式退役，`hub.xiaojj.pro` 完成大一统 | 探测旧子域名返回 `NXDOMAIN`；直连 `comfy` / `log` 源站公网端口被防火墙拒绝；Hub 全功能正常 |

### 5.2 每阶段可执行验证方法（Acceptance Checklist）

1. **防收录与安全头验证**：
   - 执行 `curl -sI https://hub.xiaojj.pro/` 与 `curl -sI https://hub.xiaojj.pro/api/stock/sectors`，确认均包含 `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` 与 `Referrer-Policy: no-referrer`。
   - 执行 `curl -s https://hub.xiaojj.pro/robots.txt`，确认返回 `Disallow: /`。
2. **鉴权门防裸奔与零密钥验证**：
   - 未带 Cookie 执行 `curl -i https://hub.xiaojj.pro/api/log/admin/tokens` 与 `curl -i -X POST https://hub.xiaojj.pro/api/comfy/prompt`，确认 **100% 返回 `401 Unauthorized`**。
   - 检索构建产物静态资源，确认无任何 Token、API Key、上游私网 IP 或旧 `comfy` 权限后缀。
   - 用测试订阅 Token A 登录后请求 `/api/log/records`，验证返回列表绝不包含 Token B 的任何记录。
3. **实时接口诚实 503 验证（不回退旧快照红线）**：
   - 正常态核对：早报（35s 内流式返回不超时）、股市（21 只标的现价与涨跌幅排序与原站一致）、GitHub（13 分类切换、新星榜创建时间筛选、涨星 `+N` 与 AI 点评完整）。
   - 故障态演练：在预发环境临时模拟上游超时或无效 Token，确认 `/api/news/briefing-live`、`/api/stock/sectors`、`/api/github/trending` 均返回 `503` 且 `Cache-Control: no-store`，前端准确呈现 503 错误卡片与重试按钮，**Network 面板无任何回退读取 `data/github.json` 或旧快照行为**。
4. **低价与 ComfyUI 闭环验证**：
   - 核对 `低价` 6 个 Tab 商品总数、折扣排序、Apple 国/美/港跨区价与 Steam AppID 实时查价结果与原 `price.xiaojj.pro` 一致。
   - 核对 `生图` 解锁后文生图、图生图（上传底图 + 调节 Denoise）、工作流预设三种模式均可正常入队、实时推送采样步数并渲染结果图。

### 5.3 故障秒级回滚预案（RTO < 2 分钟，RPO = 0）

由于本次合并坚守 **「后端服务、数据管线、推理节点零搬家」** 架构原则，任一阶段出现异常均可无损瞬时回退：
- **Phase 2 / Phase 3 回滚**：原四站本就独立在线未动，仅需在 `hub.xiaojj.pro` 执行前端版本一键回滚（`git revert` / 部署平台 Instant Rollback），耗时 `< 30 秒`。
- **Phase 4（`302` 观察期）回滚**：因采用非永久缓存的 `302` 跳转，一旦发现异常，直接在边缘网关关闭 `302` 转发规则，四个子域名在 `< 60 秒` 内立即恢复由原页面直出服务，浏览器端无 `301` 缓存残留。
- **Phase 5（删域名后极端兜底）**：在正式删除 4 条 DNS 记录前 24 小时，先将其 TTL 调低至 `60s` 并导出标准 BIND/JSON DNS 备份快照存档 30 天；万一删域名后发现遗漏的隐蔽客户端依赖，导入备份记录即可在 `60 秒` 内恢复解析。

---

## 六、可点击单文件 UI 样板与桌面/移动实拍截图

### 6.1 交互样板文件与覆盖能力

- **样板路径**：[`docs/hub-merge/hub-prototype.html`](./hub-prototype.html)（**100% 单文件零外链依赖**，双击或任意静态预览即可完整交互）。
- **已实现真实可点击能力**：
  1. **五域一级导航 + 页内分段切换**：桌面顶部 52px 导航栏、移动端底部 58px 单手拇指栏、全部 18 个子视图无缝切换并同步 URL Hash（支持浏览器前进/后退）。
  2. **渐进披露交互**：`会浪费的` 核销标记与远期折叠块、`Google 额度` 12 个月 FIFO 赠金批次表展开、`运维与账号` 管理员脱敏字段显隐、`早报` 往期归档抽屉与全文一键复制、`GitHub` 13 分类横滑与新星榜专属创建时间筛选、`低价` 6-Tab 实时过滤与 `Steam 实时查价` 抽屉。
  3. **真实鉴权门与会话锁**：`连接` 与 `生图` 默认处于安全鉴权门拦截态，支持表单验证或体验按钮分别进入「管理员全权限态（SSO 同步解锁生图）」与「个人订阅 Token 数据隔离态」，支持顶栏一键重新上锁；支持管理员**实时签发新的一人一 Token、重置轮换 Token、启停配额**。
  4. **ComfyUI 三模式模拟推理闭环**：支持切换 `文生图 / 图生图 / 工作流预设`、更换底图、调节 Denoise 滑杆、展开采样高级参数、点击 `开始生成`（或按 `⌘Enter`）观看 `1..28` 步实时进度条并将新作品推入历史画廊。
  5. **全状态与全键盘流验收**：右下角内置**「状态验收胶囊」**，可在任意页面一键切换 `正常 / 加载（含早报实时读秒） / 空态 / 503 诚实报错 / 鉴权锁`；支持 `⌘K` 全局命令跳转面板、数字键 `1–5`、方向键 `←/→` 及浅色/深色主题切换。

### 6.2 桌面端实拍截图（`1440×900 @2x`，横向边距 `6vw` = `86.4px`）

#### 1) 首屏默认态：`总览 → 会浪费的`（清爽直出主流程，远期项渐进折叠）
![桌面端-总览首屏](./screenshots/desktop-01-hub-overview.png)

#### 2) `资讯 → GitHub 趋势`（13 分类胶囊 + 新星榜创建时间二级筛选 + AI 点评）
![桌面端-GitHub趋势](./screenshots/desktop-02-news-github.png)

#### 3) `资讯 → 503 诚实错误态`（上游失败绝不回退旧静态快照）
![桌面端-503诚实错误态](./screenshots/desktop-03-news-503-error.png)

#### 4) `低价 → 6-Tab 好价雷达`（双列紧凑横卡 + 全局折扣排序 + Steam 查价抽屉入口）
![桌面端-6Tab低价](./screenshots/desktop-04-price-deals.png)

#### 5) `连接 / 生图 → 安全鉴权门拦截态`（防裸奔双轨认证，前端零密钥）
![桌面端-安全鉴权门](./screenshots/desktop-05-auth-gate.png)

#### 6) `连接 → 一人一 Token 订阅管理`（管理员解锁后：配额进度、在线设备、重置作废旧链）
![桌面端-一人一Token订阅管理](./screenshots/desktop-06-log-tokens.png)

#### 7) `生图 → ComfyUI 三模式工作台（图生图态）`（底图上传 + Denoise 滑杆 + 高级参数折叠 + 历史画廊）
![桌面端-ComfyUI三模式工作台](./screenshots/desktop-07-comfy-studio.png)

---

### 6.3 移动端实拍截图（`390×844 @2x`，横向边距 `24px` + 底部单手拇指导航栏）

| 移动端 · 总览首屏（底部拇指五域导航） | 移动端 · 全球股市实时热力（红涨绿跌） |
| :---: | :---: |
| ![移动端-总览首屏](./screenshots/mobile-01-hub-overview.png) | ![移动端-股市实时](./screenshots/mobile-02-news-stock.png) |

| 移动端 · 6-Tab 低价雷达 | 移动端 · 安全鉴权门拦截态 | 移动端 · ComfyUI 生图工作台 |
| :---: | :---: | :---: |
| ![移动端-低价雷达](./screenshots/mobile-03-price-deals.png) | ![移动端-鉴权门](./screenshots/mobile-04-auth-gate.png) | ![移动端-ComfyUI生图](./screenshots/mobile-05-comfy-studio.png) |
