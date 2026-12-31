# `hub.xiaojj.pro` 四站大合并设计方案（第一阶段二轮修订版：全量真实对等与底层拓扑定死）

> **阶段边界声明（Phase 1）**：本阶段仅交付**完整架构与交互设计方案 + 单文件真实可点 UI 样板（[`hub-prototype.html`](./hub-prototype.html)）+ 重新采集的桌面/移动端实拍截图（[`screenshots/`](./screenshots/)）**，提交至 `design/hub-merge-phase1` 分支。**不部署、不删任何域名、不动 `main` / `feed` / `tv`**；待验收通过后进入第二阶段代码实现。

---

## 一、信息架构（IA）：五域统一导航与渐进披露

### 1.1 五域两层导航结构（首屏清爽、主流程优先）

合并后 `hub.xiaojj.pro` 统一承载 **既有总览 4 页签**（`会浪费的` / `Google 额度` / `产品入口` / `运维与账号`）与 **新并入 4 子站**（`1` / `price` / `log` / `comfy`）。全站采用 **「五域一级导航 + 页内分段控件（Segmented Control）+ 低频能力渐进披露」** 组织：

```mermaid
flowchart TD
    Root["hub.xiaojj.pro 统一工作台（Vercel 项目 jj-hub · 绑定新建私有仓 xiaoxiehang/jj-hub）"]

    Root --> D1["1. 总览 (#/hub/*)<br/>默认首屏"]
    Root --> D2["2. 资讯 (#/news/*)<br/>原 1.xiaojj.pro"]
    Root --> D3["3. 低价 (#/price/*)<br/>原 price.xiaojj.pro"]
    Root --> D4["4. 连接 🔒 (#/log/*)<br/>原 log.xiaojj.pro"]
    Root --> D5["5. Comfy 🔒 (#/comfy/*)<br/>原 comfy.xiaojj.pro"]

    D1 --> D1A["会浪费的（默认主流程：<=7天临期置顶）<br/>↳ 渐进披露：>14天充裕周期项折叠"]
    D1 --> D1B["Google 额度（Ultra 20x 赠金 + 免费机 + GPU池）<br/>↳ 渐进披露：12个月 FIFO 批次表按需展开"]
    D1 --> D1C["产品入口（已并入四站页内直达 / 保留主站·feed·tv·pic·video外链）"]
    D1 --> D1D["运维与账号（架构健康探针直出）<br/>↳ 渐进披露：敏感账号默认 **** 脱敏，管理员按需显隐"]

    D2 --> D2A["早报（10源实时 RSS + AI 摘要）<br/>↳ 渐进披露：往期归档收进右侧抽屉"]
    D2 --> D2B["股市（美股 11 板块 / 全球 10 股指）"]
    D2 --> D2C["GitHub（13 分类横向胶囊）<br/>↳ 渐进披露：创建时间筛选仅在『新星榜』显露"]

    D3 --> D3A["6-Tab 分段：全部 / Apple / Steam / Epic / Google Play / 其他<br/>↳ 渐进披露：Steam 单品查价收进抽屉"]

    D4 --> D4Pub["未登录管理员态：默认进入『用量自查页』（聚合快捷入口）<br/>• 核验个人配额并展示复制 feed.xiaojj.pro/sub/&lt;token&gt; 与 /usage/&lt;token&gt;<br/>• 既有 feed 域独立免登录页 /usage/&lt;token&gt; 与订阅 /sub/&lt;token&gt; 原样保留不变"]
    D4 --> D4Adm["管理员鉴权通过后：<br/>① 流量与连接记录：<br/>   • vnstat 近 14 天每日流量柱状面板<br/>   • 近 30 天连接记录分析（今日/7天/30天切换、搜索、CSV 导出、客户端 IP 备注编辑）<br/>   ↳ 页内渐进披露：24 小时按小时统计柱图 + 目标域名排行 Top5 + 来源 IP 与地区排行 Top5（可一键收起/展开）<br/>② 用户与配额管理（一人一 Token + 一人一 GCP UUID + 单保存设置弹窗 + 启停）<br/>③ 用量自查页"]

    D5 --> D5Gate{"管理员鉴权门（与连接后台共享 HttpOnly 会话 SSO）"}
    D5Gate -->|"已认证"| D5Modes["极简生成页三模式：视频 / 图片 / 故事成片<br/>• 顶栏：一键启动实例（按 G4→A100→L4 顺位分配）+ 作品库 + 高级模式↗<br/>• 故事六步：故事构思 → 剧本确认(可编辑) → 角色定妆 → 关键帧确认 → 逐镜生成 → 拼接字幕配音BGM<br/>• 基础设施：项目与作品库持久化、刷新自动恢复任务进度、结果下载"]
```

### 1.2 首屏屏效与渐进披露准则
- **零营销题头、零冗余标题栏**：桌面端 `52px` 毛玻璃顶栏之下直接是 `48px` 页内分段工具条，距离视口顶部 `< 116px` 即进入核心业务区，首屏有效内容面积占比 **> 82%**。
- **移动端单手大拇指直达**：`<= 768px` 时一级导航全部下沉至底部 `58px + env(safe-area-inset-bottom)` 五格标签栏，顶部仅保留 `48px` 极简工具条。
- **`连接` 与 `Comfy` 页内渐进披露**：
  - `连接 → 流量与连接记录`：顶部固定 `vnstat` 近 14 天流量柱图；下方「连接记录分析」面板集成 `今日 / 近 7 天 / 近 30 天` 切换、多维搜索框、`导出 CSV` 及 **「收起/展开排行与分时」** 渐进披露开关——展开时呈现 **24 小时按小时连接统计（`00h–23h`）+ 目标域名排行 + 来源 IP 与地区排行**（点击任意时段或排行项直接联动过滤下方日志表），收起时整屏专注浏览近 30 天连接明细与编辑 IP 备注。
  - `连接 → 用户与配额管理`：列表行仅展示用户名、状态标签、节点标签、`/sub/<token>` 掩码、UUID 掩码、配额进度条及「复制 `/sub/`」「复制 `/usage/`」「设置」「停用/启用」；编辑字段全部收纳进**单保存设置弹窗**。
  - `Comfy`：默认呈现极简三模式生成与故事六步引导，底层节点连线界面收敛至右上角鉴权保护的**「高级模式 ↗」**。

---

## 二、真实拓扑定死、双后端改造范围与数据拉取机制

### 2.1 `jj-hub` 代码仓落点、环境变量清单与防每日重发覆盖方案

#### 1) 现状核实与目标代码仓定死
- **现状核实**：本地与 GitHub 现存的 `xiaoxiehang/news` 仓库承载的是 `1.xiaojj.pro`、`price.xiaojj.pro`、`tv.xiaojj.pro`、`video.xiaojj.pro` 及其每日 GitHub Actions（`daily-update.yml`、`price-watch.yml`）；**Vercel 项目 `jj-hub`（`hub.xiaojj.pro`）目前并未绑定现成 GitHub 代码仓**，且现版 `hub.xiaojj.pro` 存在**外部每日自动重发（刷新额度/临期静态页面）**机制——若直接把合并代码推上去而不切断整站重发链路，合并版会在次日被旧脚本重发覆盖。
- **目标仓库定死：新建独立私有 GitHub 仓库 `xiaoxiehang/jj-hub` 并绑定至 Vercel 项目 `jj-hub`**：
  - **为什么新建私有仓而不塞进公开仓 `xiaoxiehang/news`**：① `xiaoxiehang/news` 为公开仓库（以供 `raw.githubusercontent.com` 免鉴权读取公开 JSON），而 `jj-hub` 包含连接 GCP `log` / `comfy` 的 BFF 鉴权与内部协议逻辑，放入私有仓更安全；② `news` 仓每天由 GitHub Actions 自动提交数次 `data/*.json`，分仓可避免数据提交频繁触发 `jj-hub` 无意义重构建，同时彻底隔离 `tv.xiaojj.pro` 既有生产环境。
  - **绑定前基线保全**：实现阶段第 1 步先通过 `vercel pull` / 线上现版抓取将当前 `hub.xiaojj.pro` 四页签最新文案与数据结构完整迁入 `xiaoxiehang/jj-hub` 初始提交，随后在 Vercel `jj-hub → Settings → Git` 正式绑定 `xiaoxiehang/jj-hub`（`Production Branch = main`）。

#### 2) 防每日重发覆盖四道硬措施（必须全部落地才可切流）
1. **审计并解耦每日更新任务（改「整站重发」为「仅更数据 JSON」）**：
   - 在绑定 Git 前，进入 Vercel `jj-hub → Deployments` 核查近 7 天自动部署的触发源（外部服务器/本地定时 `vercel --prod` CLI 或 `Deploy Hook`）。
   - 将该外部每日更新脚本改造为**只产出并推送 `hub-overview.json` 数据文件**（写入私有仓数据分支 / Gist / GCP 只读状态端点，由 `jj-hub` 前端或 `/api/hub/overview` 动态读取），**彻底移除外部脚本中的 `vercel deploy --prod` 整站发布命令**。
2. **吊销历史发布入口**：
   - 在 Vercel `jj-hub → Settings → Git → Deploy Hooks` 清空所有旧 Deploy Hook；
   - 在 Vercel Account Tokens 中轮换或撤销旧脚本使用的 `VERCEL_TOKEN`，确保生产环境**唯一合法的发布通道只有 `xiaoxiehang/jj-hub@main` 的 Git Push**。
3. **注入合并版构建指纹**：
   - 在 `jj-hub/vercel.json` 全局响应头注入 `X-Hub-Edition: merged-5domain-v1`，并在 `/api/health` 返回 `{ "edition": "merged-5domain-v1", "git_sha": "..." }`。
4. **跨日防覆盖核查门禁（Step 2 → Step 3 必检项）**：
   - `jj-hub` 合并版上线后，**必须跨越至少一个原每日定时重发窗口（次日巡检）**：确认 Vercel `Deployments` 顶部生产部署仍为 `xiaoxiehang/jj-hub@main` 且 `curl -sI https://hub.xiaojj.pro | grep X-Hub-Edition` 仍为 `merged-5domain-v1`，确认零覆盖后方可执行 Step 3 删除四子域名。

#### 3) 全链路环境变量落点清单

| 所在位置 | 环境变量名 | 用途说明 |
| :--- | :--- | :--- |
| **Vercel 项目 `jj-hub`**（仅服务端 Runtime，零 `NEXT_PUBLIC_`/`VITE_` 前缀） | `HUB_ADMIN_PASS_HASH` | 管理员登录口令的 `scrypt` / `bcrypt` 哈希值（供 `POST /api/auth/login` 校验） |
| **Vercel 项目 `jj-hub`** | `HUB_SESSION_SECRET` | 32 字节高熵密钥，用于 HMAC-SHA256 签发与校验 `hub_admin_sid` `HttpOnly` Cookie |
| **Vercel 项目 `jj-hub`** | `GITHUB_TOKEN` | 供 `api/trending.js` 请求 GitHub Search API 提额防 403 限流 |
| **Vercel 项目 `jj-hub`** | `GCP_HOST_IP` | GCP 服务器公网 IPv4（删掉 `log`/`comfy` 公网 DNS 后 BFF 直连该 IP 的 `443` 端口） |
| **Vercel 项目 `jj-hub`** | `GCP_ORIGIN_CA_PEM` | 校验 GCP Caddy Origin 证书的根证书 PEM（若 Caddy 走 DNS-01 公网证书则可留空走系统根 CA） |
| **Vercel 项目 `jj-hub`** | `HUB_ORIGIN_SECRET` | Vercel BFF 回源 GCP `443` 时注入 `X-Hub-Origin-Secret` 请求头，供 **Caddy 层**拦截外人 `IP+SNI` 直连 |
| **Vercel 项目 `jj-hub`** | `LOG_SERVICE_KEY` | Vercel BFF 注入 `X-Hub-Service-Key`，供 GCP `log` 后端 `/api/v1/*` 二次鉴权 |
| **Vercel 项目 `jj-hub`** | `COMFY_SERVICE_KEY` | Vercel BFF 注入 `X-Hub-Service-Key`，供 GCP `comfy` 后端 `/api/v1/*` 二次鉴权 |
| **GCP Caddy (`/etc/caddy/caddy.env`)** | `HUB_ORIGIN_SECRET` | 与 Vercel `HUB_ORIGIN_SECRET` 一致；Caddy 校验 `log.xiaojj.pro` / `comfy.xiaojj.pro` 回源请求头 |
| **GCP `log` 后端服务 (`systemd` env)** | `LOG_SERVICE_KEY` | 与 Vercel `LOG_SERVICE_KEY` 一致；保护新增的 `/api/v1/*` JSON 接口 |
| **GCP `comfy` 极简端服务 (`systemd` env)** | `COMFY_SERVICE_KEY` | 与 Vercel `COMFY_SERVICE_KEY` 一致；保护新增的 `/api/v1/*` JSON 接口与签名票据 |

---

### 2.2 GCP `443` 真实 SNI 拓扑与防 `IP + SNI` 直连绕过方案

#### 1) 真实拓扑与删域名后的保留边界（修正自相矛盾点）
GCP 服务器 `443` 端口真实运行拓扑如下：

```mermaid
flowchart LR
    Client["用户浏览器"] -->|"HTTPS"| Hub["hub.xiaojj.pro<br/>(Vercel jj-hub Node/Edge BFF)"]
    SubClient["代理客户端 / 单用户书签"] -->|"公网 DNS 保留"| HAProxy

    Hub -->|"https.request 直连 GCP_HOST_IP:443<br/>TLS servername = log.xiaojj.pro / comfy.xiaojj.pro<br/>Header: X-Hub-Origin-Secret + X-Hub-Service-Key"| HAProxy["GCP :443 HAProxy<br/>(TCP TLS SNI 分流)"]

    HAProxy -->|"SNI = log / feed / comfy.xiaojj.pro"| Caddy["本地 Caddy 反代<br/>(TLS 终结 + 站点分发)"]
    HAProxy -->|"其余 Reality 伪装域名 SNI"| Xray["Xray (VLESS-Reality)"]

    Caddy -->|"feed.xiaojj.pro（公网放行不变）"| FeedApp["feed 服务<br/>(/sub/&lt;token&gt; · /usage/&lt;token&gt;)"]
    Caddy -->|"log.xiaojj.pro（校验 X-Hub-Origin-Secret）"| LogApp["log 服务<br/>(既有 SSR + 新增 /api/v1/*)"]
    Caddy -->|"comfy.xiaojj.pro（校验 X-Hub-Origin-Secret）"| ComfyApp["comfy 极简生成服务<br/>(既有页面 + 新增 /api/v1/*)"]
```

- **核心拓扑铁律**：
  - `jj-hub` BFF 回源恰恰依赖 TLS `ClientHello` 中的 `servername: 'log.xiaojj.pro'` 或 `'comfy.xiaojj.pro'` 命中 **HAProxy `:443` 的 SNI 分支 → 转交 Caddy → 路由至对应后端端口**。
  - 因此在 Step 3 正式切流时：**只删除公网 DNS 上的 `log.xiaojj.pro` 与 `comfy.xiaojj.pro` 解析记录；GCP 侧 HAProxy 的 `log` / `comfy` SNI 分支与 Caddy 对应站点块必须完整保留（转为仅供 `jj-hub` BFF 内部回源）**，`feed.xiaojj.pro` 与 Reality 分支全程零触碰。

#### 2) 如何防止外人通过 `IP + SNI`（如 `curl --resolve log.xiaojj.pro:443:<GCP_IP>`）绕过公网 DNS 直连？
即使公网 DNS 已删除，攻击者或历史解析缓存仍可向 `<GCP_IP>:443` 发送携带 `SNI: log.xiaojj.pro` 或 `comfy.xiaojj.pro` 的握手包穿过 HAProxy 到达 Caddy。为此采用 **「Caddy 反代层硬拦截（主防线）+ 后端 App `/api/v1/*` 密钥校验（纵深防线）」** 双层封堵：

- **第一层（主防线，落在 Caddy 层 `/etc/caddy/Caddyfile`）**：
  在切流删 DNS 的同一时刻，在 Caddy 的 `log.xiaojj.pro` 与 `comfy.xiaojj.pro` 站点块启用 `X-Hub-Origin-Secret` 头部匹配器，**未携带正确内部密钥的一切直连请求在 Caddy 层直接返回 `403` 并断开连接，根本进不到后端 Python/Node/Comfy 进程**；而 `feed.xiaojj.pro` 不引用该片段，保持公网无感直连：
  ```caddyfile
  (hub_origin_guard) {
      @direct_bypass {
          not header X-Hub-Origin-Secret {$HUB_ORIGIN_SECRET}
      }
      respond @direct_bypass "403 Forbidden (Hub BFF Only)" 403 {
          close
      }
  }

  log.xiaojj.pro {
      # 删公网 DNS 后 HTTP-01 无法续期，改用 DNS-01 自动续期或 10 年期 Origin 证书（配 Vercel GCP_ORIGIN_CA_PEM）
      tls /etc/caddy/certs/xiaojj-origin.crt /etc/caddy/certs/xiaojj-origin.key
      import hub_origin_guard
      reverse_proxy 127.0.0.1:<LOG_APP_PORT>
  }

  comfy.xiaojj.pro {
      tls /etc/caddy/certs/xiaojj-origin.crt /etc/caddy/certs/xiaojj-origin.key
      import hub_origin_guard
      reverse_proxy 127.0.0.1:<COMFY_APP_PORT>
  }

  feed.xiaojj.pro {
      # 严禁挂载 hub_origin_guard！确保公网 /sub/<token> 与 /usage/<token> 永久正常直连
      reverse_proxy 127.0.0.1:<FEED_APP_PORT>
  }
  ```
- **证书续期防坑说明**：公网删除 `log` / `comfy` 的 A 记录后，Caddy 默认的 Let's Encrypt `HTTP-01` 验证在 60–90 天续期时会失败。必须在切流前将这两个站点块切换为 **DNS-01 插件续签** 或 **固定 10 年期自签 Origin 证书**（在 Vercel `jj-hub` 环境变量注入对应 `GCP_ORIGIN_CA_PEM` 严格校验证书链，绝不使用 `rejectUnauthorized: false`）。
- **第二层（纵深防线，落在 `log` / `comfy` 后端 App 层）**：两个后端新增的 `/api/v1/*` 接口全部挂载常量时间比对（`hmac.compare_digest` / `crypto.timingSafeEqual`）的 `X-Hub-Service-Key` 中间件，即便在 Step 2 并行期（Caddy 尚未开启整站 `hub_origin_guard` 以维持旧域名正常访问），未持服务密钥的外部请求也无法调用任何 `/api/v1/*` JSON 接口。

---

### 2.3 双后端真实改造范围（消除臆造现成 API，支持零中断并行上线）

#### 1) 现状交底
- **`log` 后端现状**：GCP 上的服务端渲染（SSR）Web 应用（带登录会话保护的流量/连接分析页面 + `/admin` 管理表单路由），**目前没有 `/api/log/admin/*` JSON 接口，也没有 `LOG_ADMIN_SECRET` Header 注入点**。
- **`comfy` 极简生成端现状**：GCP 上的独立生成入口服务，**目前没有面向外部 BFF 的 `/api/comfy/jobs` REST 接口与服务密钥校验**。

#### 2) 实现阶段（Phase 2）双后端增量改造清单
原则：**只做同进程增量挂载 `/api/v1/*` JSON 路由、复用同一套底层数据存储与执行函数，不改动既有 SSR 页面路由与 Cookie 登录逻辑**，从而保证在 Step 2 并行验证期间，原 `log.xiaojj.pro` 与 `comfy.xiaojj.pro` 零中断照常可用。

| 改造目标服务 | 新增中间件 / JSON 接口（挂载于原服务内部） | 复用的底层既有能力 / 存储 | `jj-hub` BFF 对应路由 |
| :--- | :--- | :--- | :--- |
| **GCP `log` 服务** | **`X-Hub-Service-Key` 鉴权中间件**（仅作用于 `/api/v1/*`，不影响原网页登录 Session） | `hmac.compare_digest(req_key, env.LOG_SERVICE_KEY)` | 全部 `/api/log/*` 函数自动注入该 Header |
| **GCP `log` 服务** | `POST /api/v1/selfcheck`（入参 `{ token }`） | 复用既有 `feed`/`log` 共享的用户配额表与流量统计（与 `feed.xiaojj.pro/usage/<token>` 同源数据），仅返回单用户已用/配额/状态及 `/sub/<token>`、`/usage/<token>` 地址 | `POST /api/log/selfcheck`（免管理员 Cookie，带 IP 速率限制防枚举） |
| **GCP `log` 服务** | `GET /api/v1/vnstat?days=14` | 复用既有 `vnstat --json d 14` 解析逻辑，返回近 14 天每日 `rx_gb / tx_gb / total_gb` | `GET /api/log/admin/vnstat`（需 `hub_admin_sid`） |
| **GCP `log` 服务** | `GET /api/v1/connections?range=1d\|7d\|30d&hour=&q=&page=` | 复用既有近 30 天连接日志解析器与离线 GeoIP/ASN 地区库，返回：`hourly_counts[24]`（按小时统计）、`top_domains`（域名排行）、`top_source_ips`（来源 IP + 地区排行）、过滤后日志明细与关联 IP 备注 | `GET /api/log/admin/connections`（需 `hub_admin_sid`） |
| **GCP `log` 服务** | `GET /api/v1/connections/export.csv?range=...&hour=&q=` | 复用同一查询过滤条件流式输出带 UTF-8 BOM 的 `.csv` 文件 | `GET /api/log/admin/connections/export`（需 `hub_admin_sid`） |
| **GCP `log` 服务** | `PUT /api/v1/ips/:ip/remark` | 读写既有客户端 IP 备注存储（SQLite/JSON），原网页与 Hub 修改实时互通 | `PUT /api/log/admin/ips/:ip/remark`（需 `hub_admin_sid`） |
| **GCP `log` 服务** | `GET / POST / PUT /api/v1/users` + `POST /api/v1/users/:id/toggle` | 读写既有用户表（`name, token, gcp_uuid, quota_gb, nodes[], status`）并触发既有 Xray UUID 热更新/超限停用钩子 | `GET/POST/PUT /api/log/admin/users`（需 `hub_admin_sid`） |
| **GCP `comfy` 服务** | **`X-Hub-Service-Key` 鉴权中间件**（作用于 `/api/v1/*`） | 常量时间校验 `COMFY_SERVICE_KEY` | 全部 `/api/comfy/*` 函数自动注入该 Header |
| **GCP `comfy` 服务** | `GET /api/v1/state` | 读取当前 GPU 实例运行态及最后一个未完成任务 `{ instance, active_job, active_project_id }`，供浏览器刷新恢复进度 | `GET /api/comfy/state`（需 `hub_admin_sid`） |
| **GCP `comfy` 服务** | `POST /api/v1/instance/boot` & `POST /api/v1/instance/stop` | 异步调用既有 **`G4 → A100 → L4`** 顺位算力分配器与释放脚本，`< 500ms` 立即返回分配状态供轮询 | `POST /api/comfy/instance/boot\|stop` |
| **GCP `comfy` 服务** | `GET / POST / PUT /api/v1/projects` & `POST /api/v1/story/:id/step/:n` | 读写既有故事成片项目持久化目录（6 步状态、可编辑分镜剧本、定妆角色、关键帧、逐镜片段、字幕配音BGM配置） | `/api/comfy/projects/*` & `/api/comfy/story/*` |
| **GCP `comfy` 服务** | `POST /api/v1/jobs` & `GET /api/v1/jobs/:id` | 将底层 ComfyUI 内部任务队列/进度转换为轻量 JSON 状态（`pct, stage, step, preview_id`），彻底解耦前端对 WebSocket 的依赖 | `POST /api/comfy/jobs` & `GET /api/comfy/jobs/:id`（2s 短轮询） |
| **GCP `comfy` 服务** | `GET /api/v1/assets` & `GET /api/v1/files/:id` & `POST /api/v1/advanced-ticket` | 读取持久化作品库；输出生成结果流；签发 60s 单次有效的高级模式访问票据 | `/api/comfy/assets` & Edge 流式下载 `/api/comfy/files/:id` |

---

### 2.4 三大高风险链路在 Vercel `jj-hub` 的逐项工程证明

1. **AI 早报 18–46 秒实时生成不超时**：
   - `mu-node.xiaomuhe.cn/api/briefing-live` 不在待删四域名内，`LLM_API_KEY` 保存在 `mu-node` 服务端。只需在 `mu-node` 的 CORS 白名单追加 `https://hub.xiaojj.pro`，浏览器以 `65s AbortController` + `cache: 'no-store'` 直连请求（与现行 [`news.html`](../../news.html#L1113) 生产实测方案完全一致），零 Vercel 函数超时瓶颈；或者走 Vercel Edge `ReadableStream` 每 `5s` 发送前导空格保活（突破 25s 首字节限制，享 300s 流式窗口）。上游失败直接渲染 **503 诚实报错态**，绝不回退旧闻。
2. **`comfy` 无 WebSocket 进度同步与大体积 `.mp4` 下载**：
   - **进度推送替代**：Vercel 全平台不支持代理 `wss://` 长连接；前端采用 **`2.0s` 自适应 HTTP 短轮询** `GET /api/comfy/jobs/:id`（切后台 `document.hidden` 自动降频至 `10s`），配合 `GET /api/comfy/state` 实现刷新页面 100% 恢复当前进度。
   - **大文件下载（删掉 `comfy.xiaojj.pro` DNS 后依然同源可用且不撞 4.5MB 限制）**：Vercel 4.5MB 响应上限仅针对 Node Serverless 缓冲式响应；`jj-hub/api/comfy/files/[id].js` 明确采用 **Vercel Edge Runtime (`runtime: 'edge'`) `ReadableStream` 流式透传**（Edge 流式响应无 4.5MB 体积上限，或对超大成片由 GCP 生成 **GCS V4 60s 签名直下 URL** `storage.googleapis.com/...`），既无需保留 `comfy.xiaojj.pro` 公网域名，又保证未登录用户 `401` 零泄露。
3. **`log` 管理鉴权与 `feed` 域链接完全解耦**：
   - `hub_admin_sid` 采用无状态 HMAC-SHA256 签名 `HttpOnly; Secure; SameSite=Strict` Cookie，Vercel 任意实例 `< 1ms` 完成验签。
   - `feed.xiaojj.pro/sub/<token>`（客户端拉取订阅）与 `feed.xiaojj.pro/usage/<token>`（单用户免登录独立用量页）原本就在 `feed` 域直连 GCP Caddy → `feed` 服务，合并前后与删四子域名全程零改动、永久有效。

---

### 2.5 `price` 与 `news` 静态/补充 JSON 拉取具体规范（白名单代理、缓存头与失败态）

`xiaoxiehang/news` 仓库保留不动，`daily-update.yml` 与 `price-watch.yml` 每日继续向 `xiaoxiehang/news@main` 提交 `data/*.json`（同时 `tv.xiaojj.pro` 仍绑在该项目上）。在 `jj-hub` 中，**不使用裸静态通配重写**，而是通过 **`vercel.json` 路由至 30 行白名单代理 `jj-hub/api/repo-data.js`** 读取，原因有二：
1. `raw.githubusercontent.com` 默认返回 `Content-Type: text/plain`，且国内/边缘节点偶发抖动时可自动秒级切 `https://tv.xiaojj.pro/data/<file>` 备源；
2. **在网关白名单层物理拉黑 `data/github.json` 与 `data/briefing.json`**，从代码根源上杜绝前端误回退静态快照。

#### 1) `jj-hub/vercel.json` 与 `jj-hub/api/repo-data.js` 具体配置形态

```json
// jj-hub/vercel.json（节选）
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Robots-Tag", "value": "noindex, nofollow, noarchive, nosnippet" },
        { "key": "Referrer-Policy", "value": "no-referrer" },
        { "key": "X-Hub-Edition", "value": "merged-5domain-v1" }
      ]
    }
  ],
  "rewrites": [
    { "source": "/data/:file*", "destination": "/api/repo-data?file=:file*" }
  ]
}
```

```js
// jj-hub/api/repo-data.js（Vercel Edge Runtime 白名单只读拉取 + 精确缓存头）
export const config = { runtime: 'edge' };

const PRICE_FILES = new Set([
  'daily-picks.json', 'app-drops.json', 'deals.json', 'epic-free.json', 'play-drops.json', 'deals-status.json'
]);
const GH_SUPP_FILES = new Set(['github_insights.json', 'github-stars-history.json']);
const ARCHIVE_RE = /^archive\/briefing-\d{4}-\d{2}-\d{2}\.json$/;
// 注意：github.json 与 briefing.json 严禁加入白名单，物理阻断静态回退！

export default async function handler(req) {
  const file = (new URL(req.url).searchParams.get('file') || '').replace(/^\/+/, '');
  let cacheHeader = '';
  if (PRICE_FILES.has(file)) {
    cacheHeader = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';
  } else if (GH_SUPP_FILES.has(file)) {
    cacheHeader = 'public, max-age=60, s-maxage=600, stale-while-revalidate=1800';
  } else if (ARCHIVE_RE.test(file)) {
    cacheHeader = 'public, max-age=3600, s-maxage=86400';
  } else {
    return new Response(JSON.stringify({ error: 'Not allowlisted' }), { status: 404 });
  }

  const upstreams = [
    `https://raw.githubusercontent.com/xiaoxiehang/news/main/data/${file}`,
    `https://tv.xiaojj.pro/data/${file}`
  ];
  for (const url of upstreams) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (r.status === 404 && ARCHIVE_RE.test(file)) {
        return new Response(JSON.stringify({ error: 'Archive not found' }), { status: 404 });
      }
      if (r.ok) {
        const body = await r.text();
        JSON.parse(body); // 校验合法 JSON，防上游截断污染缓存
        return new Response(body, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': cacheHeader
          }
        });
      }
    } catch (_) {}
  }
  return new Response(JSON.stringify({ error: 'Upstream data unavailable' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}
```

#### 2) 各文件拉取路径、缓存头与失败语义（`503` vs `空态` vs `静默降级`）明细表

| 所属功能 | Hub 同源请求路径 | 上游真实地址（主 → 备） | `Cache-Control` 策略 | 失败时精确表现（`503` / `空态` / `静默降级`） |
| :--- | :--- | :--- | :--- | :--- |
| **`低价` 5 份好价源** | `/data/daily-picks.json`<br/>`/data/app-drops.json`<br/>`/data/deals.json`<br/>`/data/epic-free.json`<br/>`/data/play-drops.json` | 主：`raw.githubusercontent.com/xiaoxiehang/news/main/data/<file>`<br/>备：`tv.xiaojj.pro/data/<file>` | `public, max-age=60, s-maxage=300, stale-while-revalidate=600`（5 分钟边缘缓存） | • **5 源全部失败（`503`）**：整页展示 **`503 好价数据源暂不可用` 错误态** + 重试按钮，**绝不伪装成空态**；<br/>• **部分源失败（如 1 源 `503`、4 源 `200`）**：正常渲染已成功源的商品卡片，工具条右侧提示 `部分源暂不可用 (4/5)`；<br/>• **接口 `200 OK` 但合并/当前 Tab 过滤后为 `0` 条**：展示标准 **`空态`（当前分类暂无好价）**。 |
| **`GitHub` 主趋势列表** | `/api/trending?tab=<id>` | `jj-hub/api/trending.js` 实时调 `api.github.com/search/repositories`（带 `GITHUB_TOKEN`） | `no-store`（每次实时查询） | • **上游失败 / 超时 / 403 限流**：直接返回 **`HTTP 503`**，前端渲染 **`503 实时趋势接口暂不可用` 错误态**，**严禁回退 `data/github.json`**（白名单亦已物理封禁 `github.json`）；<br/>• **`200 OK` 但筛选条件无匹配项**：展示 **`空态`**。 |
| **`GitHub` 补充洞察与涨星历史** | `/data/github_insights.json`<br/>`/data/github-stars-history.json` | 主：`raw.githubusercontent.com/xiaoxiehang/news/main/data/<file>`<br/>备：`tv.xiaojj.pro/data/<file>` | `public, max-age=60, s-maxage=600, stale-while-revalidate=1800`（10 分钟边缘缓存） | • **与现行 [`github.html`](../../github.html#L1191-L1200) 严格一致**：作为非阻塞增强字段并行拉取；若返回 `503` 或缺失，**静默降级**（仅隐藏单卡的 AI 一句话点评或 `+N` 涨星徽章，主实时榜单照常渲染，**绝不拖垮主列表报 503**）。 |
| **`早报` 今日实时流** | 直连 `mu-node.xiaomuhe.cn/api/briefing-live`（或 `/api/news/briefing-live` Edge 流） | `mu-node` 实时抓取 10 源 RSS + LLM 总结 | `no-store` | • **超时（`>65s`）或非 200**：直接渲染 **`503 实时早报生成失败` 错误态**，**严禁回退 `data/briefing.json`**。 |
| **`早报` 往期归档抽屉** | `/data/archive/briefing-YYYY-MM-DD.json` | 主：`raw.githubusercontent.com/xiaoxiehang/news/main/data/archive/...`<br/>备：`tv.xiaojj.pro/data/archive/...` | `public, max-age=3600, s-maxage=86400`（历史归档不可变长缓存） | • 仅用户点开「往期归档」抽屉选历史日期时触发：若返回 `404` 抽屉内展示 **`空态`（该日无归档）**；若网络故障 `503` 仅在抽屉内提示 `503 归档读取失败`，不影响主屏实时早报。 |
| **`股市` 实时板块与指数** | `/api/sectors` | `jj-hub/api/sectors.js` 实时抓取新浪财经行情源 | `no-store` | • **上游失败 / 解析异常**：直接返回 **`HTTP 503`**，展示 **`503 实时行情暂不可用` 错误态**，零静态快照回退。 |

---

## 三、四站 + Hub 全量真实功能对等清单

### 3.1 `log`（原 `log.xiaojj.pro`）全量真实功能对等表（含近 30 天连接记录分析与 `feed` 真实路径）

| 既有真实功能项 | 合并后位置 | 接入接口（`jj-hub` BFF → GCP `log`） | 对等、路径关系与权限边界说明 |
| :--- | :--- | :--- | :--- |
| **订阅链接 `feed.xiaojj.pro/sub/<token>`** | 用量自查页与用户管理行的「复制 `/sub/`」按钮 | 拼接/读取 `https://feed.xiaojj.pro/sub/<token>`（**`feed` 域完全不动**） | 严格使用真实路径 `/sub/<token>`；不新造二维码或客户端转换链接，既有客户端订阅零感知、零失效 |
| **独立免登录用量页 `feed.xiaojj.pro/usage/<token>` 与 Hub 内用量自查页的关系** | • 外部原链接：`https://feed.xiaojj.pro/usage/<token>` **永久保留不变**<br/>• Hub 内聚合入口：`连接 → 用量自查页` (`#/log/selfcheck`) | • `feed` 域继续直出原免登录页<br/>• Hub 调 `POST /api/log/selfcheck` 读同一底层配额数据 | **关系明确**：既有分发给单用户的免登录书签 `feed.xiaojj.pro/usage/<token>` 保持 100% 原样有效；Hub 内「用量自查页」仅作为工作台内的快捷核验与链接复制聚合入口（同时提供 `/sub/<token>` 与 `/usage/<token>` 复制/直达），**绝不替代或使既有 `/usage/<token>` 链接失效**；未登录管理员时物理隔离后台管理与连接日志 |
| **`vnstat` 服务器网卡流量面板（近 14 天柱状）** | 管理员态：`连接 → 流量与连接记录` 顶部面板 | `GET /api/log/admin/vnstat` | 完整渲染近 14 天每日柱状图，点击任意日期柱实时切换查看当日精确 `RX / TX / 总计 GB` 与 14 天累计流量 |
| **近 30 天连接日志与来源 IP 地区（GeoIP / ASN）** | 管理员态：`连接 → 流量与连接记录` 下方面板 | `GET /api/log/admin/connections?range=1d\|7d\|30d...` | 支持 **`今日` / `近 7 天` / `近 30 天`** 范围切换；明细表逐条展示连接时间、来源 IP、**来源 IP 地区（国家·省市·运营商 ASN）**、IP 备注、目标域名、归属用户 (UUID 尾号)、节点、聚合连接次数 |
| **域名/来源排行 + 24 小时按小时统计（页内渐进披露）** | 管理员态：`连接 → 流量与连接记录` 分析折叠区 | 同上（返回 `hourly_counts[24]`、`top_domains`、`top_source_ips`） | 页内渐进披露（可一键展开/收起）：上部为 **`00h–23h` 24 小时按小时连接柱状图**，下部并列 **访问目标域名排行 Top N** 与 **来源 IP 地区排行 Top N**；点击任一时段柱体或排行项直接联动筛选下方日志表 |
| **连接日志多维搜索与 CSV 导出** | 管理员态：`连接 → 流量与连接记录` 面板工具栏 | 搜索：`?q=` 参数过滤；导出：`GET /api/log/admin/connections/export` | 支持按 **目标域名 / 来源 IP / 来源地区 / IP 备注 / 归属用户** 实时搜索过滤，并可将当前时间范围与筛选结果一键 **导出 UTF-8 BOM `.csv`** |
| **客户端 IP 备注在线编辑** | 连接日志明细表每行的「IP 备注」虚线胶囊按钮 | `PUT /api/log/admin/ips/:ip/remark` | 点击任意来源 IP 的备注按钮弹窗修改并持久化，同 IP 历史与新增日志自动同步显示备注 |
| **一人一 Token + 一人一 GCP UUID** | 管理员态：`连接 → 用户与配额管理` (`#/log/users`) | `GET / POST / PUT /api/log/admin/users` | 每位用户独立绑定专属订阅 Token（对应 `/sub/<token>` 与 `/usage/<token>`）及专属 GCP 节点 UUID（弹窗内支持一键重新生成） |
| **节点保留可勾选（默认只勾选 `GCP`）** | 用户管理 →「新增用户 / 设置」弹窗 | 同上（`nodes: string[]`） | 多选框控制该用户订阅下发的保留节点，**新建用户默认仅勾选 `GCP`** |
| **配额规则：默认 `10GB` / 填 `0` 不限 / 超限自动停用** | 用户列表进度条与设置弹窗配额输入框 | 同上 + GCP 侧流量守护联动 | 新建默认填 `10` GB；填 `0` 明确显示为「不限流量」；已用达到配额上限（`>0`）时自动停用该 UUID 并标红 `超限自动停用`，调高配额或改 `0` 保存后恢复启用 |
| **管理页设置弹窗单保存 + 停用/启用** | 列表行「设置」弹窗与「停用/启用」按钮 | `PUT /api/log/admin/users/:id` + `POST /api/log/admin/users/:id/toggle` | 弹窗内集中编辑用户名、Token、GCP UUID、配额、保留节点，底部**仅设唯一一个「保存」按钮**原子提交；列表行支持一键停用/启用 |

### 3.2 `comfy`（原 `comfy.xiaojj.pro`）真实功能对等表

| 既有真实功能项 | 合并后位置 | 接入接口（`jj-hub` BFF → GCP `comfy`） | 对等与交互说明 |
| :--- | :--- | :--- | :--- |
| **极简生成页三模式：`视频` / `图片` / `故事成片`** | `Comfy 🔒` 顶部分段控件（`#/comfy/video\|image\|story`） | `POST /api/comfy/jobs` | 100% 还原真实极简三模式，不臆造 `txt2img/img2img/ControlNet` 复杂参数墙 |
| **一键启动算力（按 `G4 → A100 → L4` 分配）** | `Comfy` 顶部实例状态栏 | `POST /api/comfy/instance/boot` + `GET /api/comfy/state` | 后端严格按 **`G4 → A100 → L4`** 优先级探测与拉起实例，前端轮询实时展示当前尝试型号与顺位回退结果，支持手动释放 |
| **故事成片六步流程**：<br/>① 故事构思 → ② **剧本确认（可编辑）** → ③ **角色定妆** → ④ **关键帧确认** → ⑤ **逐镜生成** → ⑥ **拼接字幕配音BGM** | `Comfy → 故事成片` 六步流水线导航与画布 | `PUT /api/comfy/projects/:id` + `POST /api/comfy/story/:id/step/:n` | 第 2 步支持分镜画面与台词在线增删改；第 3 步锁定角色形象；第 4 步逐镜确认或重绘首帧；第 5 步逐镜生成视频片段；第 6 步合成字幕、TTS 配音与 BGM 输出总成片 |
| **项目与作品库持久化** | `Comfy` 底部「项目与作品库」面板及顶栏「作品库」抽屉 | `GET /api/comfy/projects` & `GET /api/comfy/assets` | 所有故事项目当前步骤、分镜草稿与已产出视频/图片/成片均在 GCP 服务端持久化，随时点击切换恢复 |
| **刷新恢复任务进度** | `Comfy` 顶部任务恢复横幅 + 对应步骤实时进度条 | `GET /api/comfy/state` + `GET /api/comfy/jobs/:id`（2s 轮询） | 任意刷新或重开页面自动挂接未完成任务并继续轮询更新进度 |
| **结果下载** | 视频、图片、故事成片预览区及作品库卡片的「下载」按钮 | `GET /api/comfy/files/:id`（Vercel Edge `ReadableStream` 流式透传 / GCS 60s 签名直下） | 支持 `.mp4` 视频、`.png` 原图、含字幕配音BGM的故事成片 `.mp4` 鉴权下载，不受 4.5MB 限制且无需暴露 `comfy` 公网域名 |
| **高级模式入口** | `Comfy` 顶栏右侧「高级模式 ↗」按钮 | `POST /api/comfy/advanced-ticket`（校验 `hub_admin_sid` 签发短期单次票据） | 终结静态“链接即权限”公开暴露风险 |

### 3.3 `1.xiaojj.pro`、`price.xiaojj.pro` 与 Hub 既有四页签对等表

| 来源 | 功能模块 | 合并后落位 | 接口与关键约束 |
| :--- | :--- | :--- | :--- |
| **Hub 既有** | 会浪费的 / Google 额度（Ultra 20x \$100 赠金等） / 产品入口 / 运维与账号 | `总览` 四分段 (`#/hub/waste\|google\|products\|ops`) | `会浪费的` 为默认首屏；`产品入口` 中已并入四站改为页内路由直达，主站/`feed`/`tv`/`pic`/`video` 保留外链；`运维与账号` 未登录管理员默认 `****` 脱敏 |
| **1 站** | AI 早报（实时 10 源 RSS + AI 摘要 + 往期归档 + 一键复制） | `资讯 → 早报` (`#/news/briefing`) | 直连 `mu-node`（CORS 放行 `hub.xiaojj.pro`，65s 超时）或 Edge 保活流；**失败诚实报 503，零静态回退**；往期归档按需走 `/data/archive/briefing-YYYY-MM-DD.json` |
| **1 站** | 全球股市（美股 11 板块 + 全球 10 股指） | `资讯 → 股市` (`#/news/stock`) | `jj-hub/api/sectors.js`（`no-store`）；**失败报 503 零快照回退**；严格延续**红涨绿跌** |
| **1 站** | GitHub 趋势（13 分类实时榜 + 新星榜时间筛选 + 涨星徽章 + AI 点评） | `资讯 → GitHub` (`#/news/github`) | 主榜 `jj-hub/api/trending.js`（`no-store`，**失败报 503 禁回退 `github.json`**）；补充读 `/data/github_insights.json` 与 `/data/github-stars-history.json`（失败静默降级） |
| **price 站** | 6-Tab 低价雷达（`全部/Apple/Steam/Epic/Google Play/其他` + Steam 查价） | `低价` (`#/price/<cat>`) | `/data/{daily-picks,app-drops,deals,epic-free,play-drops}.json`（`s-maxage=300`）+ `jj-hub/api/steam-price.js`；保留全局折扣降序与 Top3 红标 |

---

## 四、UI/交互规范与安全防线

### 4.1 UI 与交互规范（苹果式简约基线）
1. **通栏栅格与边距**：PC 端全屏通栏 `width: 100%`，横向内边距严格固定 **`6vw`**（`1440px` 视口实测 `86.4px`）；移动端（`<= 768px`）横向内边距严格固定 **`24px`**，全站 `overflow-x: clip` 零横向溢出。
2. **零题头与高信噪比排版**：功能页无营销海报、无冗余大标题栏；系统原生字体栈 + 全量数字 `tabular-nums` 等宽对齐；默认浅色（`#FBFBFD / #FFFFFF / #F2F2F7`）与深色双主题一键切换。
3. **动效、四态与可达性**：`cubic-bezier(0.22, 1, 0.36, 1)` 克制过渡，遵循 `prefers-reduced-motion`；每页完备覆盖 **正常 / 加载 / 空态 / 503 错误态**；支持 `⌘K` 全局命令面板、数字键 `1–5`、方向键 `←/→` 及移动端底部五域拇指热区（`>= 48px`）。

### 4.2 安全红线
1. **全站防收录**：保留 `/robots.txt` (`Disallow: /`) + HTML `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">` + 全响应头 `X-Robots-Tag: noindex, nofollow` + `Referrer-Policy: no-referrer`。
2. **双层鉴权门防裸奔**：
   - 浏览器 → Vercel `jj-hub`：`/api/log/admin/*` 与 `/api/comfy/*` 强制校验 `hub_admin_sid`（`HttpOnly; Secure; SameSite=Strict`），未登录一律 `401`；
   - 外网 → GCP `:443`：删 DNS 后由 Caddy `hub_origin_guard` 强制校验 `X-Hub-Origin-Secret`，拦截一切 `IP + SNI` 绕过扫描，后端 `/api/v1/*` 再二次校验 `X-Hub-Service-Key`。
3. **密钥零进前端**：全部口令哈希、会话签名密钥、`GITHUB_TOKEN`、GCP IP 与回源密钥仅存服务端环境变量，前端包零硬编码。

---

## 五、迁移与回滚方案（并行验证全绿后直接删四域名，不设观察期）

### 5.1 三步直切迁移节奏

| 步骤 | 执行动作 | 验收门禁 |
| :--- | :--- | :--- |
| **Step 1：方案与样板签收（当前）** | 提交二轮修订版 `DESIGN.md` + 补齐连接分析与 `/sub/`、`/usage/` 的 `hub-prototype.html` + 17 张新截图至 `design/hub-merge-phase1` 分支 | 保持零部署、零删域名、不动 `main / feed / tv`，完成第一阶段设计签收 |
| **Step 2：双后端增量接口 + `jj-hub` 建仓绑定与并行全功能验证** | 1. 在 GCP `log` 与 `comfy` 服务同进程增量挂载 `/api/v1/*` JSON 接口与 `X-Hub-Service-Key` 中间件（原网页继续正常运行）；<br/>2. 解耦现版 Hub 外部每日重发脚本（改为仅更数据 JSON 并吊销旧 Deploy Hook/CLI Token），新建私有仓 `xiaoxiehang/jj-hub` 绑定 Vercel 项目 `jj-hub` 上线合并版；<br/>3. 此时旧四域名未动，在 `hub.xiaojj.pro` 跑完全量功能对等实测，并**跨越次日原定时窗口确认未被重发覆盖**。 | 1. 总览 4 页签正常，次日 `X-Hub-Edition: merged-5domain-v1` 未被覆盖；<br/>2. 早报 18–46s 实时不超时，早报/股市/GitHub 主榜断源均诚实报 503 且零静态回退；<br/>3. 低价 6-Tab（5 JSON 源）与 Steam 查价对等；<br/>4. `log`：`feed.xiaojj.pro/sub/<token>` 与 `/usage/<token>` 均正常访问且与 Hub 用量自查页一致；管理员 `vnstat` 14 天柱图、**近 30 天连接记录分析（来源 IP 地区、域名/来源排行、24h 按小时统计、搜索、CSV 导出）**、IP 备注编辑、一人一 Token + GCP UUID、默认只勾 GCP、默认 10GB/0 不限/超限自动停用、单保存设置弹窗全部实测通过；<br/>5. `comfy`：视频/图片/故事六步流程、`G4→A100→L4` 一键启动、项目与作品库持久化、刷新恢复进度、结果下载、高级模式鉴权跳转全部实测通过；<br/>6. 未登录请求 `/api/log/admin/*` 与 `/api/comfy/*` 均返 `401`，`noindex` 生效。 |
| **Step 3：验证全绿后直接删除四子域名公网绑定（不设过渡观察期）** | Step 2 全绿后**立即直切**（GCP 后端服务与 `news` 仓原地保留）：<br/>1. 备份 `1` / `price` / `log` / `comfy` 四条 DNS 记录原值，确认 TTL 已降至 `60s`；<br/>2. 在 `news` 对应的 Vercel 项目 `Domains` 解绑 `1.xiaojj.pro` 与 `price.xiaojj.pro`（保留 `tv.xiaojj.pro` 不动）；<br/>3. **GCP 侧 HAProxy `443` SNI 分支与 Caddy `log`/`comfy` 站点块保留不删**，在 Caddyfile 为 `log.xiaojj.pro` 与 `comfy.xiaojj.pro` 启用 `import hub_origin_guard`（强制校验 `X-Hub-Origin-Secret`）+ Origin/DNS-01 证书并执行 `systemctl reload caddy`（`feed.xiaojj.pro` 不加门禁保持公网直连）；<br/>4. 在 DNS 面板删除 `1`、`price`、`log`、`comfy` 四条公网解析记录。 | **删后立即执行三项巡检**：<br/>• **四旧域名公网不可达**：`1`、`price`、`log`、`comfy` 公网 DNS 均返回 `NXDOMAIN`；<br/>• **防 `IP + SNI` 绕过核验**：执行 `curl -k --resolve log.xiaojj.pro:443:<GCP_IP> https://log.xiaojj.pro/` 与 `comfy.xiaojj.pro` 均被 Caddy 直接拦截返回 `403`，而 `hub.xiaojj.pro` 内连接与 Comfy 功能经 BFF 回源全部 `200 OK`；<br/>• **存留域名健康核验**：`hub.xiaojj.pro`、`feed.xiaojj.pro/sub/<test_token>`、`feed.xiaojj.pro/usage/<test_token>`、`tv.xiaojj.pro`、`pic.xiaojj.pro`、主站 `xiaojj.pro` 全部 `200 OK`。 |

### 5.2 故障秒级回滚步骤与耗时（后端与 HAProxy/Caddy 站点块原地保留，总耗时 `1–2 分钟`）

由于 GCP 上的 `log` / `comfy` 原 SSR/生成服务、HAProxy `443` SNI 分支、Caddy 站点块以及 `xiaoxiehang/news` 仓库均原地保留未删，一旦切流后发现阻塞问题，可在 **1–2 分钟** 内无损恢复：

1. **退回 `log.xiaojj.pro` / `comfy.xiaojj.pro`（预计耗时：`45–65 秒`）**：
   - 第 1 步（`< 5s`）：在 GCP `/etc/caddy/Caddyfile` 注释掉 `log.xiaojj.pro` 与 `comfy.xiaojj.pro` 下的 `import hub_origin_guard`（切回原公网证书配置）并执行 `systemctl reload caddy`（HAProxy 与 Xray/feed 全程零重启）；
   - 第 2 步（`40–60s`）：在 DNS 面板按备份原值重新添加 `log` 与 `comfy` 的 A 记录（TTL `60s`），原独立后台与生成页即刻恢复公网直连。
2. **退回 `1.xiaojj.pro` / `price.xiaojj.pro`（预计耗时：`60–120 秒`）**：
   - 第 1 步（`30s`）：在 DNS 面板按备份原值恢复 `1` 与 `price` 的解析记录；
   - 第 2 步（`30–90s`）：在 `news` 的 Vercel 项目 `Settings → Domains` 重新绑定 `1.xiaojj.pro` 与 `price.xiaojj.pro`，原 `middleware.js` 与页面立即恢复服务。
3. **`hub.xiaojj.pro` 自身回退（预计耗时：`< 30 秒`）**：
   - 在 Vercel 项目 `jj-hub → Deployments` 对合并前最后一个稳定部署执行 `Instant Rollback`，30 秒内切回原四页签总览。

---

## 六、单文件可点击 UI 样板与桌面/移动端实拍截图

- **单文件样板**：[`docs/hub-merge/hub-prototype.html`](./hub-prototype.html)（零外部依赖，已完整实装 `log` 近 30 天连接记录分析、来源 IP 地区、24h 分时柱图、域名/来源排行、搜索、CSV 导出、`/sub/<token>` 与 `/usage/<token>` 真实路径及 `comfy` 三模式六步流程）。

### 6.1 桌面端实拍截图（`1440×900 @2x`，`6vw` 通栏）

#### 1) `总览 → 会浪费的`（首屏默认主流程）
![桌面端-总览首屏](./screenshots/desktop-01-hub-overview.png)

#### 2) `资讯 → GitHub 趋势` 与 `503 诚实报错态（零静态回退）`
| GitHub 趋势（13分类 + AI点评） | 503 诚实报错态（不回退静态快照） |
| :---: | :---: |
| ![桌面端-GitHub](./screenshots/desktop-02-news-github.png) | ![桌面端-503错误](./screenshots/desktop-03-news-503-error.png) |

#### 3) `低价 → 6-Tab 好价雷达`
![桌面端-6Tab低价](./screenshots/desktop-04-price-deals.png)

#### 4) `连接（原 log）→ 用量自查页`（真实 `feed.xiaojj.pro/sub/<token>` 与 `/usage/<token>` 保留不动）
![桌面端-log用量自查页](./screenshots/desktop-05-log-selfcheck.png)

#### 5) `连接（管理员态）→ vnstat 近 14 天柱状面板 + 近 30 天连接记录分析（新增专图）`
| `vnstat` 近 14 天柱状 + 连接记录分析首屏 | 近 30 天连接分析全貌（24h分时 + 域名/来源IP地区排行 + 搜索/备注/CSV导出） |
| :---: | :---: |
| ![桌面端-log流量与分析总览](./screenshots/desktop-06-log-vnstat-ip.png) | ![桌面端-log近30天连接记录分析与CSV导出](./screenshots/desktop-06b-log-analytics.png) |

#### 6) `连接（管理员态）→ 一人一 Token + 一人一 GCP UUID 管理 & 单保存设置弹窗`
| 用户与配额列表（`/sub/` & `/usage/` 快捷复制 · 超限自动停用） | 设置弹窗单保存（默认 10GB · 默认只勾选 GCP） |
| :---: | :---: |
| ![桌面端-log用户列表](./screenshots/desktop-07a-log-users-list.png) | ![桌面端-log单保存弹窗](./screenshots/desktop-07b-log-users-modal.png) |

#### 7) `Comfy → 故事成片六步流程（第 2 步：剧本确认可编辑 + 持久化项目与作品库）`
![桌面端-Comfy故事第2步剧本可编辑](./screenshots/desktop-08-comfy-story-script.png)

#### 8) `Comfy → 故事成片第 6 步（拼接字幕配音BGM + 刷新恢复任务进度条 + 结果下载）`
![桌面端-Comfy故事第6步成片合成与恢复](./screenshots/desktop-09-comfy-story-final.png)

#### 9) `Comfy → 极简视频模式（释放态「一键启动 G4→A100→L4」顺位分配入口 + 高级模式入口）`
![桌面端-Comfy极简视频与G4-A100-L4启动](./screenshots/desktop-10-comfy-video.png)

---

### 6.2 移动端实拍截图（`390×844 @2x`，`24px` 边距 + 底部五域拇指栏）

| 移动端 · 总览首屏 | 移动端 · `log` vnstat + 近30天分时分析 & CSV导出 | 移动端 · `log` 单保存设置弹窗 |
| :---: | :---: | :---: |
| ![移动端-总览](./screenshots/mobile-01-hub-overview.png) | ![移动端-vnstat与连接分析](./screenshots/mobile-02-log-vnstat.png) | ![移动端-用户设置弹窗](./screenshots/mobile-03-log-user-modal.png) |

| 移动端 · `Comfy` 故事成片六步流程 | 移动端 · 低价 6-Tab 卡片 |
| :---: | :---: |
| ![移动端-Comfy故事六步](./screenshots/mobile-04-comfy-story.png) | ![移动端-低价](./screenshots/mobile-05-price-deals.png) |
