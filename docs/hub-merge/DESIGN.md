# `hub.xiaojj.pro` 四站大合并设计方案（第一阶段修订版：架构定死、真实对等与直切规范）

> **阶段边界声明（Phase 1）**：本阶段仅交付**完整架构与交互设计方案 + 单文件真实可点 UI 样板（[`hub-prototype.html`](./hub-prototype.html)）+ 重新采集的桌面/移动端实拍截图（[`screenshots/`](./screenshots/)）**，推送至 `design/hub-merge-phase1` 分支。**不部署、不删任何域名、不动 `main` / `feed` / `tv`**；待验收通过后进入实现阶段。

---

## 一、信息架构（IA）：五域统一导航与渐进披露

### 1.1 五域两层导航结构（首屏清爽、主流程优先）

合并后 `hub.xiaojj.pro` 统一承载 **既有总览 4 页签**（`会浪费的` / `Google 额度` / `产品入口` / `运维与账号`）与 **新并入 4 子站**（`1` / `price` / `log` / `comfy`）。采用 **「五域一级导航 + 页内分段控件（Segmented Control）+ 低频能力渐进披露」** 组织：

```mermaid
flowchart TD
    Root["hub.xiaojj.pro 统一工作台（Vercel 项目 jj-hub）"]

    Root --> D1["1. 总览 (#/hub/*)<br/>默认首屏"]
    Root --> D2["2. 资讯 (#/news/*)<br/>原 1.xiaojj.pro"]
    Root --> D3["3. 低价 (#/price/*)<br/>原 price.xiaojj.pro"]
    Root --> D4["4. 连接 🔒 (#/log/*)<br/>原 log.xiaojj.pro"]
    Root --> D5["5. Comfy 🔒 (#/comfy/*)<br/>原 comfy.xiaojj.pro"]

    D1 --> D1A["会浪费的（默认主流程：<=7天临期置顶）<br/>↳ 渐进披露：>14天充裕周期项折叠"]
    D1 --> D1B["Google 额度（Ultra 20x $100赠金 + 免费机 + GPU池）<br/>↳ 渐进披露：12个月 FIFO 批次表按需展开"]
    D1 --> D1C["产品入口（已并入四站页内直达 / 保留站点主站·feed·tv·pic外链）"]
    D1 --> D1D["运维与账号（架构健康探针直出）<br/>↳ 渐进披露：敏感账号默认 **** 脱敏，管理员按需显隐"]

    D2 --> D2A["早报（10源实时 RSS + AI 摘要）<br/>↳ 渐进披露：往期归档收进右侧/底栏抽屉"]
    D2 --> D2B["股市（美股 11 板块 / 全球 10 股指）"]
    D2 --> D2C["GitHub（13 分类横向胶囊）<br/>↳ 渐进披露：创建时间筛选仅在『新星榜』显露"]

    D3 --> D3A["6-Tab 分段：全部 / Apple / Steam / Epic / Google Play / 其他<br/>↳ 渐进披露：Steam 单品查价收进抽屉"]

    D4 --> D4Pub["未登录管理员态：默认进入『用量自查页』<br/>（凭个人 Token 自查配额与 feed 域订阅链接，与后台严格隔离）"]
    D4 --> D4Adm["管理员鉴权通过后：<br/>① 流量与连接记录（vnstat 近14天柱状 + 客户端IP备注编辑）<br/>② 用户与配额管理（一人一Token + 一人一GCP UUID + 单保存设置弹窗 + 启停）<br/>③ 用量自查页"]

    D5 --> D5Gate{"管理员鉴权门（与连接后台共享会话 SSO）"}
    D5Gate -->|"已认证"| D5Modes["极简生成页三模式：视频 / 图片 / 故事成片<br/>• 顶栏：一键启动实例（按 G4→A100→L4 顺位分配）+ 作品库 + 高级模式↗<br/>• 故事六步：故事构思 → 剧本确认(可编辑) → 角色定妆 → 关键帧确认 → 逐镜生成 → 拼接字幕配音BGM<br/>• 基础设施：项目与作品库持久化、刷新自动恢复任务进度、结果下载"]
```

### 1.2 首屏屏效与渐进披露准则
- **零营销题头、零冗余标题栏**：桌面端 `52px` 毛玻璃顶栏之下直接是 `48px` 页内分段工具条，距离视口顶部 `< 116px` 即呈现核心业务数据，首屏有效内容面积占比 **> 82%**。
- **移动端单手大拇指直达**：`<= 768px` 时主导航全部下沉至屏幕底部 `58px + env(safe-area-inset-bottom)` 五格标签栏，顶部仅保留 `48px` 极简工具条。
- **渐进披露边界**：`log` 管理页把「用户名、Token、GCP UUID、流量配额、保留节点勾选」收敛进统一的**单保存设置弹窗**，列表行只留核心配额条与启停动作；`comfy` 主界面保持极简三模式生成，底层复杂节点图收纳至右上角**「高级模式 ↗」**入口。

---

## 二、部署落点定死与网关/反代逐项可行性证明

### 2.1 代码仓库与部署落点定死（唯一架构，后端零搬家）

| 资产 / 服务 | 现状位置 | 合并实现阶段定死落点 | 变更与保留说明 |
| :--- | :--- | :--- | :--- |
| **`hub.xiaojj.pro` 前端与同源 BFF 网关** | Vercel 项目 **`jj-hub`** | **代码唯一主落点：进 `jj-hub` 仓库并部署至 Vercel 项目 `jj-hub`** | 承载五域统一前端、`api/sectors.js`、`api/trending.js`、`api/steam-price.js` 及 `api/auth/*`、`api/log/*`、`api/comfy/*` Node.js Serverless BFF 函数 |
| **`xiaoxiehang/news` 仓库** | Vercel 项目（绑 `1` / `price` / `tv` / `video`）+ GitHub Actions | **原仓保留不动**：保留 `tv.xiaojj.pro`（及 `video`）与每日定时 Actions（`daily-update.yml`、`price-watch.yml`） | 定时任务继续在 `news` 仓产出 `data/*.json`；`jj-hub` 通过 `vercel.json` 只读重写拉取最新 JSON；验证全绿后仅在 Vercel 解绑 `1.xiaojj.pro` 与 `price.xiaojj.pro` |
| **`feed.xiaojj.pro` 订阅服务** | 独立 `feed` 域 | **完全不动** | 客户端拉取订阅本来就在 `feed.xiaojj.pro`，不在 `log` 域，合并与删域名全程零触碰 |
| **`log` 与 `comfy` 后端服务** | **GCP 服务器（`443` 端口 TLS SNI 分流）** | **后端进程与存储原地保留在 GCP 不搬家** | 公网删除 `log.xiaojj.pro` / `comfy.xiaojj.pro` 后，由 Vercel `jj-hub` Node BFF 指定 TLS `servername` 直连 `GCP_IP:443` 安全回源 |

### 2.2 核心网关难题：删除 `log` / `comfy` 域名后，Vercel `jj-hub` 如何穿透 GCP 443 SNI 分流回源？

- **为什么绝对不能用 `vercel.json` 静态 `rewrites` 反代 `log` 和 `comfy`**：
  1. `vercel.json` 外部 `rewrites` 依赖公网 DNS 解析目标域名——一旦执行删域名操作，`log.xiaojj.pro` 与 `comfy.xiaojj.pro` 变成 `NXDOMAIN`，`rewrites` 会立即报 DNS 解析失败。
  2. 静态 `rewrites` 无法在边缘校验 `HttpOnly` 管理员会话并向后端动态注入管理密钥。
  3. 公网 DNS 删除满 90 天后，GCP 上原域名的 Let's Encrypt HTTP-01 证书将无法自动续签而过期。
- **可落地定死方案：`jj-hub` Node.js Serverless BFF 直连 `GCP_IP:443` + 显式指定 TLS `servername` + 固定 10 年期自签 Origin CA**：
  - 在 `jj-hub/api/log/[...path].js` 与 `jj-hub/api/comfy/[...path].js`（Vercel Node.js Runtime）中，使用原生 `https.request` 发起回源：
    ```js
    // jj-hub Node.js Serverless BFF 回源 GCP 443 SNI 核心连接模型
    https.request({
      host: process.env.GCP_HOST_IP,          // 直连 GCP IP，不依赖已删除的公网 DNS
      port: 443,
      servername: process.env.GCP_LOG_SNI,    // TLS ClientHello 携带指定 SNI，命中 GCP 443 SNI 既有分流分支
      ca: process.env.GCP_ORIGIN_CA_PEM,      // 校验 GCP 侧 10 年期自签 Origin 证书，彻底免除 90 天 ACME 续签依赖
      path: upstreamPath,
      method: req.method,
      headers: {
        'X-Hub-Internal-Secret': process.env.HUB_PROXY_SECRET,
        'Authorization': 'Bearer ' + process.env.LOG_ADMIN_SECRET
      }
    });
    ```
  - **安全性与可行性结论**：GCP `443` 端口既有的 SNI 分流架构无需拆改；公网 DNS 上的 `log.xiaojj.pro` 与 `comfy.xiaojj.pro` 可彻底删除；外网扫描器即便扫到 `GCP_IP:443`，未知内部 SNI 且无 `X-Hub-Internal-Secret` 无法触达后台。

### 2.3 三大高风险链路在 `jj-hub` (Vercel) 落点的逐项可行性证明

#### 证明 1：AI 早报 18–46 秒实时生成不超时
- **线上实测依据**：`news` 仓库历史提交 `6ec96a0` 已实测早报单次生成耗时 `35–46.6 秒`，走 Vercel `middleware.js` 转发会触发 30 秒超时；而现行 [`news.html`](../../news.html) 采用浏览器带 `60s AbortController` 直连 `https://mu-node.xiaomuhe.cn/api/briefing-live`。
- **定死实现方案**：
  - **主方案（零网关瓶颈，已在生产验证）**：`mu-node.xiaomuhe.cn` 不在待删四域名之列，`LLM_API_KEY` 保存在 `mu-node` 服务端。只需在 `mu-node` 的 CORS `Access-Control-Allow-Origin` 白名单追加 `https://hub.xiaojj.pro`，前端直接请求该实时接口（客户端超时设 `65s`，`cache: 'no-store'`），完全不经过 Vercel 函数时长上限，**18–46 秒 100% 不超时**；若上游异常直接展示 503 错误态，绝不回退静态快照。
  - **同源流式备选（若后续希望收敛为 `/api/news/briefing-live` 同源路径）**：使用 Vercel Edge Function (`runtime: 'edge'`) 返回 `ReadableStream`——请求进入 `< 50ms` 内立即刷出 `HTTP 200` 响应头，并在等待上游期间每 `5s` 推送一个合法的 JSON 前导空格 `' '`（符合 RFC 8259，前端 `res.json()` 原生忽略前导空白），从而轻松绕过 Vercel Edge **25 秒首字节（TTFB）限制**，获得长达 **300 秒** 的流式传输窗口。

#### 证明 2：`comfy` 长任务进度推送、刷新恢复与大视频下载（正面解决 Vercel 无 WebSocket 与 4.5MB 限制）
- **平台硬限制正面清单**：
  1. Vercel（含 `rewrites`、Node Serverless、Edge）**不支持代理或保持 WebSocket (`wss://`) 长连接透传**。
  2. 实例按 `G4 → A100 → L4` 启动分配及视频/故事成片逐镜渲染耗时数分钟，单次 HTTP 请求挂起必超时。
  3. Vercel Serverless 单次 HTTP 响应体硬上限为 **4.5 MB**，直接用函数代理下载 20–100 MB 的成片 `.mp4` 会触发 `413 FUNCTION_PAYLOAD_TOO_LARGE`。
- **可落地工程替代方案（短请求提交 + HTTP 自适应轮询 + 60 秒签名直下票据）**：
  1. **异步短指令提交（每次 `< 2s`）**：
     - `POST /api/comfy/instance/boot`：触发 GCP 后台异步按 **`G4 → A100 → L4`** 优先级申请算力，`< 500ms` 立即返回 `{ status: 'booting', trying: 'G4' }`。
     - `POST /api/comfy/jobs` 与 `PUT /api/comfy/projects/:id`：提交视频/图片/故事六步中任一步任务或保存剧本编辑，GCP 落盘持久化后 `< 1s` 返回 `{ job_id, project_id, step }`。
  2. **HTTP 短轮询替代 WebSocket + 刷新自动恢复**：
     - 前端以 **`2.0s` 间隔轮询** `GET /api/comfy/jobs/:id`（`Cache-Control: no-store`，GCP 读内存/本地状态耗时 `< 150ms`；浏览器切后台 `document.hidden` 时自动降频至 `10s`），实时更新实例分配阶梯状态、逐镜百分比与最新缩略图。
     - **刷新恢复任务进度**：当前活跃 `project_id` 与进行中 `job_id` 同时持久化在 GCP 后端项目表与浏览器 `localStorage`/`sessionStorage`；页面任意刷新或重开时，初始化即调 `GET /api/comfy/state` 自动挂接未完成任务继续轮询，绝不丢失分镜与生成进度。
  3. **结果下载与高级模式（绕开 4.5MB 限制且不裸奔）**：
     - 单张图片（`< 4MB`）可直接走 `/api/comfy/files/:id` 同源鉴权流下载；**视频与故事成片 `.mp4`** 点击下载时请求 `POST /api/comfy/files/:id/sign`（校验 `hub_admin_sid`），由服务端返回 **60 秒有效、单次消费的签名下载 URL**（经 GCS V4 Signed URL 或 GCP 保留公网传输端点直下），既避开 Vercel 4.5MB 函数体限制，又无永久公开链接。
     - **高级模式入口**：点击「高级模式 ↗」时，由已登录的 `hub_admin_sid` 会话向 GCP 换取短期单次 `HttpOnly` 票据进入底层节点视图，杜绝静态“链接即权限”裸奔。

#### 证明 3：`log` 管理鉴权注入与个人 Token 自查隔离
- **管理员无状态鉴权**：`jj-hub/api/auth/login.js` 校验管理员口令哈希（配 IP 失败限流），下发 HMAC-SHA256 签名的 `hub_admin_sid`（`HttpOnly; Secure; SameSite=Strict; Path=/`）。Vercel 任意冷启动实例仅凭 `HUB_SESSION_SECRET` 即可 `< 1ms` 完成验签，无需额外部署会话数据库。
- **管理操作密钥服务端注入**：`/api/log/admin/*`（读取 `vnstat --json` 近 14 天数据、保存客户端 IP 备注、单次保存用户的 Token + GCP UUID + 流量配额 + 保留节点列表、停用/启用切换）在 Vercel BFF 验签通过后，由服务端注入 `LOG_ADMIN_SECRET` 回源 GCP `443`，单次耗时 `< 300ms`，前端包零管理密钥。
- **个人 Token 用量自查严格边界**：未登录管理员时，`连接` 默认展示**「用量自查页」**，调用 `POST /api/log/selfcheck`（Body 传个人 Token），GCP 仅返回该 Token 自身已用流量、配额上限、启停状态与 `https://feed.xiaojj.pro/<token>` 订阅链接，物理阻断访问 `vnstat`、IP 记录与他人数据。

---

## 三、四站 + Hub 全量真实功能对等清单

### 3.1 `comfy`（原 `comfy.xiaojj.pro`）真实功能对等表

| 既有真实功能项 | 合并后位置 | 接入接口（`jj-hub` BFF → GCP `comfy`） | 对等与交互说明 |
| :--- | :--- | :--- | :--- |
| **极简生成页三模式：`视频` / `图片` / `故事成片`** | `Comfy 🔒` 顶部分段控件（`#/comfy/video\|image\|story`） | `POST /api/comfy/jobs` | 严格还原真实三模式极简生成入口，无臆造的 `txt2img/img2img/ControlNet` 复杂表单 |
| **一键启动算力（按 `G4 → A100 → L4` 分配）** | `Comfy` 顶部实例状态栏 | `POST /api/comfy/instance/boot` + `GET /api/comfy/instance/status` | 点击一键启动后，后端严格按 **`G4 → A100 → L4`** 顺位探测库存与拉起实例，前端轮询实时展示当前尝试与最终分配型号，支持闲置释放 |
| **故事成片六步流程**：<br/>① 故事构思 → ② **剧本确认（可编辑）** → ③ **角色定妆** → ④ **关键帧确认** → ⑤ **逐镜生成** → ⑥ **拼接字幕配音BGM** | `Comfy → 故事成片` 六步流水线导航与画布 | `PUT /api/comfy/projects/:id`（每步持久化）+ `POST /api/comfy/story/:step` | 第 2 步分镜画面描述与配音台词均可直接在线增删编辑；第 3 步锁定角色形象一致性；第 4 步逐镜确认或重绘首帧；第 5 步逐镜渲染视频片段；第 6 步合成时间轴字幕、TTS 配音与 BGM 产出总成片 |
| **项目与作品库持久化** | `Comfy` 底部「项目与作品库」面板及顶栏快捷抽屉 | `GET /api/comfy/projects` & `GET /api/comfy/assets` | 所有故事项目所处步骤、分镜草稿及已生成的视频/图片/成片均在服务端持久化，随时点击恢复切换 |
| **刷新恢复任务进度** | `Comfy` 顶部蓝色任务恢复横幅 + 对应步骤进度条 | `GET /api/comfy/state` + `GET /api/comfy/jobs/:id`（2s 轮询） | 浏览器刷新或重开后自动挂接未完成任务并继续轮询更新进度 |
| **结果下载** | 视频、图片、故事成片预览区及作品库卡片的「下载」按钮 | 图片走同源流；大体积 `.mp4` 走 `POST /api/comfy/files/:id/sign` 60s 签名直下 | 支持 `.mp4` 视频、`.png` 原图、含字幕配音BGM的完整故事成片 `.mp4` 直接下载 |
| **高级模式入口** | `Comfy` 顶栏右侧「高级模式 ↗」按钮 | `POST /api/comfy/advanced-ticket`（验 `hub_admin_sid` 签发短期票据） | 日常使用极简页；低频节点连线调试经鉴权门签发票据进入，彻底消除静态裸奔链接 |

### 3.2 `log`（原 `log.xiaojj.pro`）真实功能对等表

| 既有真实功能项 | 合并后位置 | 接入接口（`jj-hub` BFF → GCP `log`） | 对等与权限边界说明 |
| :--- | :--- | :--- | :--- |
| **用量自查页（个人 Token 态）** | `连接` 默认页签 `用量自查页`（`#/log/selfcheck`，无需管理员登录） | `POST /api/log/selfcheck` | 用户输入本人 Token 自查已用流量、配额（含 `0` 不限与超限自动停用提示）、开通节点及复制 **`feed.xiaojj.pro`** 订阅链接；**不可见** `vnstat`、连接 IP 与后台管理页 |
| **订阅链接归属 `feed` 域** | 用量自查页与管理列表中的「复制 feed 订阅」 | 直接拼接/读取 `https://feed.xiaojj.pro/<token>`（**`feed` 域保持不动**） | 不在 `log` 或 `hub` 新造 `/sub` 路由，不臆造二维码或第三方客户端转换按钮 |
| **`vnstat` 服务器流量面板（近 14 天柱状）** | 管理员态：`连接 → 流量与连接记录` 顶部面板 | `GET /api/log/admin/vnstat`（读取 GCP `vnstat` 近 14 日 RX/TX 数据） | 完整渲染近 14 天每日流量柱状图，点击任一日期柱可查看当日精确 `RX / TX / Total GB` 与 14 天累计值 |
| **连接客户端记录与 IP 备注** | 管理员态：`连接 → 流量与连接记录` 下方面板 | `GET /api/log/admin/ips` + `PUT /api/log/admin/ips/:ip/remark` | 展示连接 IP、归属用户、GCP UUID 尾号、节点、累计流量/连接数、活跃时间；点击任意行的 **IP 备注** 可直接编辑保存 |
| **一人一 Token + 一人一 GCP UUID** | 管理员态：`连接 → 用户与配额管理`（`#/log/users`） | `GET/POST/PUT /api/log/admin/users` | 每个用户独立拥有专属 `feed` 订阅 Token 与专属 GCP 节点 UUID（支持在设置弹窗内一键重新生成） |
| **节点保留可勾选（默认只勾选 GCP）** | 用户管理 →「新增用户 / 设置」弹窗 | 同上（`nodes: string[]` 字段） | 多选框控制下发给该用户订阅的保留节点列表，**新建用户默认仅勾选 `GCP`** |
| **配额规则：默认 `10GB` / 填 `0` 不限 / 超限自动停用** | 用户管理列表进度条与设置弹窗配额输入框 | 同上 + GCP 侧流量守护自动停用联动 | 新建默认填 `10` GB；填 `0` 明确标识为「不限流量」；已用达到配额上限（`>0`）时自动停用该 UUID 并标红 `超限自动停用`，扩容或改 `0` 保存后自动恢复 |
| **管理页设置弹窗单保存 + 停用/启用** | 列表行「设置」按钮弹窗与「停用/启用」按钮 | `PUT /api/log/admin/users/:id`（单次原子提交）+ `POST /api/log/admin/users/:id/toggle` | 弹窗内集中修改名称、Token、GCP UUID、配额、保留节点，底部**仅设唯一一个「保存」按钮**一次性提交；列表行支持一键停用/启用 |

### 3.3 `1.xiaojj.pro`、`price.xiaojj.pro` 与 Hub 既有四页签对等表

| 来源 | 功能模块 | 合并后落位 | 接口方案与关键约束 |
| :--- | :--- | :--- | :--- |
| **Hub 既有** | 会浪费的 / Google 额度 / 产品入口 / 运维与账号 | `总览` 四分段 (`#/hub/waste\|google\|products\|ops`) | `会浪费的` 为默认首屏；`产品入口` 将并入四站改为页内路由跳转，保留主站/`feed`/`tv`/`pic`/`video` 外链；`运维与账号` 敏感字段未登录管理员默认 `****` 脱敏 |
| **1 站** | AI 早报（实时 10 源 RSS + AI 摘要 + 往期归档 + 复制） | `资讯 → 早报` (`#/news/briefing`) | 直连保留的 `mu-node`（CORS 放行 `hub.xiaojj.pro`，65s 超时）或 Edge 心跳流；**失败诚实报 503，零旧闻回退** |
| **1 站** | 全球股市（美股 11 板块 + 全球 10 股指实时新浪源） | `资讯 → 股市` (`#/news/stock`) | `jj-hub/api/sectors.js`（`no-store`）；**失败报 503 零快照回退**；延续**红涨绿跌** |
| **1 站** | GitHub 趋势（13 分类实时榜 + 新星榜时间筛选 + 涨星 + AI 点评） | `资讯 → GitHub` (`#/news/github`) | `jj-hub/api/trending.js`（服务端 `GITHUB_TOKEN` + 既有纠偏与黑名单）；**失败报 503 不回退 `github.json`**；补充读 `news` 仓 `stars-history` 与 `insights` |
| **price 站** | 6-Tab 低价雷达（`全部/Apple/Steam/Epic/Google Play/其他` + Steam 查价） | `低价` (`#/price/<cat>`) | `jj-hub` 只读重写拉取 `news` 仓每日巡检 5 份 JSON + `jj-hub/api/steam-price.js`；保留全局折扣排序与 Top3 红标 |

---

## 四、UI/交互规范与安全防线

### 4.1 UI 与交互规范（苹果式简约基线）
1. **通栏栅格与边距**：PC 端全屏通栏 `width: 100%`，横向内边距严格固定 **`6vw`**（`1440px` 视口实测 `86.4px`）；移动端（`<= 768px`）横向内边距严格固定 **`24px`**，全站 `overflow-x: clip` 零横向溢出。
2. **零题头与高信噪比排版**：功能页无营销海报、无大号标题栏；系统原生字体栈 + 全量数字 `tabular-nums` 等宽对齐；默认浅色（`#FBFBFD / #FFFFFF / #F2F2F7`）与深色双主题一键切换。
3. **动效、四态与可达性**：`cubic-bezier(0.22, 1, 0.36, 1)` 克制阻尼过渡，响应 `prefers-reduced-motion`；每页完备支持 **正常 / 加载（早报读秒 + 列表骨架屏） / 空态 / 503 错误态**；支持 `⌘K` 全局命令面板、数字键 `1–5`、方向键 `←/→` 及手机底部拇指热区（`>= 48px`）。

### 4.2 安全红线
1. **全站防收录**：保留 `/robots.txt` (`Disallow: /`) + HTML `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">` + 全响应头 `X-Robots-Tag: noindex, nofollow` + `Referrer-Policy: no-referrer`（跳外链不泄露 `hub` 来源）。
2. **鉴权门防裸奔**：`log` 管理端（`/api/log/admin/*`）与 `comfy` 全接口（`/api/comfy/*`）强制前置校验 `hub_admin_sid` `HttpOnly; Secure; SameSite=Strict` 会话 Cookie，未认证一律返回 `401`；彻底终结原 `comfy`“链接即权限”公开暴露风险。
3. **密钥零进前端**：`HUB_ADMIN_PASS_HASH`、`HUB_SESSION_SECRET`、`GITHUB_TOKEN`、`LOG_ADMIN_SECRET`、`GCP_HOST_IP`、`GCP_ORIGIN_CA_PEM`、`HUB_PROXY_SECRET` 全部仅存 Vercel `jj-hub` 服务端环境变量，构建门禁扫描静态产物确保零硬编码。

---

## 五、迁移与回滚方案（并行验证全绿后直接删四域名，不设观察期）

### 5.1 三步直切迁移节奏（严格按拍板口径执行）

| 步骤 | 执行动作 | 验证标准 |
| :--- | :--- | :--- |
| **Step 1：方案与样板验收（当前）** | 提交修订版 `DESIGN.md` + 重构后 `hub-prototype.html` + 新截图至 `design/hub-merge-phase1` 分支 | 保持零部署、零删域名、不动 `main / feed / tv`，完成设计签收 |
| **Step 2：`jj-hub` 并行上线与全功能对等验收** | 将合并前端与 BFF 函数上线至 Vercel 项目 `jj-hub`（`hub.xiaojj.pro`）；此时原四域名仍在原处未动，在 `hub.xiaojj.pro` 逐项跑完对等验证 | 1. 总览 4 页签正常；<br/>2. 早报 18–46s 实时返回不超时，早报/股市/GitHub 模拟上游故障均诚实返回 503 且零静态回退；<br/>3. 低价 6-Tab 数据与 Steam 查价一致；<br/>4. `log` 用量自查页（`feed` 链接正确）、管理员 `vnstat` 14 天柱图、IP 备注保存、一人一 Token + GCP UUID、默认只勾 GCP、默认 10GB/0 不限/超限自动停用、设置弹窗单保存全部实测通过；<br/>5. `comfy` 视频/图片/故事六步流程、`G4→A100→L4` 一键启动、作品库持久化、刷新恢复任务进度、结果下载、高级模式鉴权跳转全部实测通过；<br/>6. 未登录访问 `/api/log/admin/*` 与 `/api/comfy/*` 均返回 `401`，`robots.txt` 与 `noindex` 生效。 |
| **Step 3：验证全绿后直接删除四子域名绑定（不设过渡观察期）** | Step 2 全部绿灯后**立即执行**（后端进程与 `news` 仓文件原地保留不删）：<br/>1. 提前将 `1` / `price` / `log` / `comfy` 四条 DNS 记录原值备份存档，并将 TTL 确认为 `60s`；<br/>2. 在 `news` 的 Vercel 项目 `Domains` 解绑 `1.xiaojj.pro` 与 `price.xiaojj.pro`（不动 `tv.xiaojj.pro`）；<br/>3. 在 GCP 443 SNI 配置移除 `log.xiaojj.pro` 与 `comfy.xiaojj.pro` 公网直连规则并 `reload`（仅保留 `jj-hub` BFF 内部密钥回源分支，不动 `feed.xiaojj.pro`）；<br/>4. 在 DNS 面板删除 `1`、`price`、`log`、`comfy` 四条解析记录。 | **删后立即执行双项巡检**：<br/>• **四旧域名不可达核验**：访问 `1.xiaojj.pro`、`price.xiaojj.pro`、`log.xiaojj.pro`、`comfy.xiaojj.pro` 均确认 DNS `NXDOMAIN` / 连接不可达；<br/>• **存留域名健康核验**：访问 `hub.xiaojj.pro`、`pic.xiaojj.pro`、主站 `xiaojj.pro`、`feed.xiaojj.pro`、`tv.xiaojj.pro` 全部 `200 OK` 正常响应。 |

### 5.2 故障秒级回滚步骤与耗时（后端原地保留，重新绑定域名即可恢复，总耗时 `1–2 分钟`）

由于 GCP 上的 `log` / `comfy` 后端服务与 `xiaoxiehang/news` 仓库内的原页面代码均原地保留未删，一旦删域名后发现任何阻塞问题，按以下步骤直接重新绑定域名即可在 **1–2 分钟** 内完整退回原状：

1. **退回 `1.xiaojj.pro` / `price.xiaojj.pro`（预计耗时：`60–120 秒`）**：
   - 第 1 步（`30s`）：在 DNS 控制台按备份原值重新添加 `1` 与 `price` 的 CNAME/A 解析记录；
   - 第 2 步（`30–90s`）：在 `news` 对应的 Vercel 项目 `Settings → Domains` 重新添加 `1.xiaojj.pro` 与 `price.xiaojj.pro`，原仓库 `middleware.js` 与静态/函数代码仍在，绑定完成即刻恢复原站服务。
2. **退回 `log.xiaojj.pro` / `comfy.xiaojj.pro`（预计耗时：`60–90 秒`）**：
   - 第 1 步（`15s`）：在 GCP 服务器恢复 443 SNI 分流中 `log.xiaojj.pro` / `comfy.xiaojj.pro` 的公网映射配置并执行无损 `reload`；
   - 第 2 步（`45–60s`）：在 DNS 控制台按备份原值重新添加 `log` 与 `comfy` 指向 GCP IP 的 A 记录（TTL 60s），解析生效后原独立后台与生成页即刻恢复直连。
3. **`hub.xiaojj.pro` 自身回退（预计耗时：`< 30 秒`）**：
   - 在 Vercel 项目 `jj-hub` 的 `Deployments` 页对合并前最后一个稳定部署点点击 `Instant Rollback`，30 秒内切回原版四页签 Hub。

---

## 六、重做后的单文件 UI 样板与桌面/移动端实拍截图

- **单文件样板**：[`docs/hub-merge/hub-prototype.html`](./hub-prototype.html)（零外部依赖，已完整实装上述 `log` 与 `comfy` 全部真实交互）。

### 6.1 桌面端实拍截图（`1440×900 @2x`，`6vw` 通栏）

#### 1) `总览 → 会浪费的`（首屏默认主流程）
![桌面端-总览首屏](./screenshots/desktop-01-hub-overview.png)

#### 2) `资讯 → GitHub 趋势` 与 `503 诚实报错态（零静态回退）`
| GitHub 趋势（13分类 + AI点评） | 503 诚实报错态（不回退静态快照） |
| :---: | :---: |
| ![桌面端-GitHub](./screenshots/desktop-02-news-github.png) | ![桌面端-503错误](./screenshots/desktop-03-news-503-error.png) |

#### 3) `低价 → 6-Tab 好价雷达`
![桌面端-6Tab低价](./screenshots/desktop-04-price-deals.png)

#### 4) `连接（原 log）→ 用量自查页`（个人 Token 态边界，订阅指向 `feed.xiaojj.pro` 不动）
![桌面端-log用量自查页](./screenshots/desktop-05-log-selfcheck.png)

#### 5) `连接（管理员态）→ vnstat 近 14 天柱状面板 + 客户端 IP 备注编辑`
![桌面端-log流量与IP备注](./screenshots/desktop-06-log-vnstat-ip.png)

#### 6) `连接（管理员态）→ 一人一 Token + 一人一 GCP UUID 管理 & 单保存设置弹窗`
| 用户与配额列表（默认10GB / 0不限 / 超限自动停用） | 设置弹窗单保存（默认10GB / 默认只勾选 GCP） |
| :---: | :---: |
| ![桌面端-log用户列表](./screenshots/desktop-07a-log-users-list.png) | ![桌面端-log单保存弹窗](./screenshots/desktop-07b-log-users-modal.png) |

#### 7) `Comfy → 故事成片六步流程（第 2 步：剧本确认可编辑 + 持久化项目与作品库）`
![桌面端-Comfy故事第2步剧本可编辑](./screenshots/desktop-08-comfy-story-script.png)

#### 8) `Comfy → 故事成片第 6 步（拼接字幕配音BGM + 刷新恢复任务进度条 + 结果下载）`
![桌面端-Comfy故事第6步成片合成与恢复](./screenshots/desktop-09-comfy-story-final.png)

#### 9) `Comfy → 极简视频模式（含释放态「一键启动 G4→A100→L4」顺位分配入口与高级模式入口）`
![桌面端-Comfy极简视频与G4-A100-L4启动](./screenshots/desktop-10-comfy-video.png)

---

### 6.2 移动端实拍截图（`390×844 @2x`，`24px` 边距 + 底部五域拇指栏）

| 移动端 · 总览首屏 | 移动端 · `log` vnstat 近14天柱图与IP备注 | 移动端 · `log` 单保存设置弹窗 |
| :---: | :---: | :---: |
| ![移动端-总览](./screenshots/mobile-01-hub-overview.png) | ![移动端-vnstat](./screenshots/mobile-02-log-vnstat.png) | ![移动端-用户设置弹窗](./screenshots/mobile-03-log-user-modal.png) |

| 移动端 · `Comfy` 故事成片六步流程 | 移动端 · 低价 6-Tab 卡片 |
| :---: | :---: |
| ![移动端-Comfy故事六步](./screenshots/mobile-04-comfy-story.png) | ![移动端-低价](./screenshots/mobile-05-price-deals.png) |
