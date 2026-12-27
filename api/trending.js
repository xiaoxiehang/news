// GET /api/trending?tab=rising|leaderboard|<categoryId> — GitHub 趋势实时代理（Vercel Serverless）
//
// 点哪个 tab 查哪个 tab：每次请求都实时打 1 个 GitHub Search API。
// 无任何缓存：无边缘缓存、无进程内缓存、无静态回退。
// 服务端持有 GITHUB_TOKEN（Vercel 环境变量），浏览器只调本接口，token 不暴露。
// 查不到/被限流时返回 503，前端显示错误重试——假装实时比诚实报错更糟。

const CATEGORIES = [
  // 注意：不加引号的多词会被 GitHub 当 AND 处理（machine learning 会误中
  // "machine image" + README 里的 learning），短语必须加引号。
  { id: 'ai', name: 'AI 机器学习', desc: '大模型、机器学习框架', query: '"machine learning" OR "deep learning" OR LLM stars:>1000', sort: 'stars' },
  { id: 'ai-apps', name: 'AI 应用', desc: 'AI 智能体、AI 工具', query: 'ai agent OR llm app OR chatbot stars:>500', sort: 'stars' },
  { id: 'frontend-mobile', name: '前端移动', desc: '前端、移动端、全栈', query: 'react OR vue OR flutter OR react-native OR nextjs stars:>2000', sort: 'stars' },
  { id: 'backend-infra', name: '后端基建', desc: '后端、数据库、云原生', query: 'kubernetes OR docker OR postgres OR redis OR microservice stars:>2000', sort: 'stars' },
  { id: 'devtools', name: '开发者工具', desc: '开发工具、效率自动化', query: 'cli OR developer tool OR productivity OR automation stars:>1000', sort: 'stars' },
  { id: 'game', name: '游戏', desc: '游戏引擎、游戏开发', query: 'game engine OR godot OR gamedev stars:>1000', sort: 'stars' },
  { id: 'healthcare', name: '医疗健康', desc: '医疗、健康信息化', query: 'topic:healthcare stars:>50', sort: 'stars' },
  { id: 'fintech', name: '金融科技', desc: '交易、量化、金融工具', query: 'topic:fintech stars:>50', sort: 'stars' },
  { id: 'education', name: '教育学习', desc: '在线教育、课程、教程', query: 'topic:education stars:>100', sort: 'stars' },
  { id: 'research', name: '科学研究', desc: '科研工具、数据集', query: 'topic:science stars:>50', sort: 'stars' },
  // 注意：GitHub 搜索不支持 qualifier 之间的 OR（"Logical operators only apply to
  // text, not to qualifiers"），media 的多 topic 必须拆成 queries 数组并行查再合并。
  // 2026-10-13：'topic:video OR topic:audio OR ...' 整条被 GitHub 拒绝，media 实时 tab 一直 500。
  { id: 'media', name: '影音娱乐', desc: '视频、流媒体、媒体中心', queries: ['topic:video stars:>100', 'topic:audio stars:>100', 'topic:music stars:>100', 'topic:podcast stars:>100', 'topic:video-player stars:>100', 'topic:iptv stars:>100'], sort: 'stars' },
];

// 分类修正表：full_name -> 正确分类。只做"过滤"（把放错 tab 的拿掉），
// 不做跨分类"搬运"。
const CATEGORY_OVERRIDES = {
  'apache/iggy': 'backend-infra',
  'travisjeffery/jocko': 'backend-infra',
  'memgraph/memgraph': 'backend-infra',
  'Cysharp/MagicOnion': 'backend-infra',
  'apache/streampark': 'backend-infra',
  'lakesoul-io/LakeSoul': 'backend-infra',
  'apache/incubator-heron': 'backend-infra',
  'fastly/pushpin': 'backend-infra',
  'piskvorky/smart_open': 'backend-infra',
  'adaltas/node-csv': 'backend-infra',
  'iusztinpaul/hands-on-llms': 'ai',
  'TanStack/ai': 'ai-apps',
  'OpenMOSS/MOSS-TTS': 'ai',
  'hashicorp/packer': 'backend-infra',
  'prometheus/node_exporter': 'backend-infra',
  'rathena/rathena': 'game',
  'noob-hackers/infect': 'devtools',
  'flink-china/flink-training-course': 'education',
  'Dujltqzv/Some-Many-Books': 'education', // 2026-10-11: 个人书籍收藏仓库，被 game 查询误吸入（GitHub 搜索全文匹配），非游戏
  'huggingface/transformers': 'ai', // 2026-10-13: AI 框架，被 topic:audio 误吸入 media
  'bytedance/deer-flow': 'ai-apps', // 2026-10-13: AI Agent，被 topic:podcast 误吸入 media
  'ahmedkhaleel2004/gitdiagram': 'devtools', // 2026-10-13: 代码可视化开发工具，被 topic:video 误吸入 media
  'ctjhoa/rust-learning': 'education', // 2026-10-13: Rust 学习资源，被 topic:video 误吸入 media
  'gztchan/awesome-design': 'education', // 2026-10-13: 设计资源导航，被 topic:podcast 误吸入 media
  'mahmoud/awesome-python-applications': 'devtools', // 2026-10-13: Python 应用导航，被 topic:audio 误吸入 media
  'zatosource/zato': 'backend-infra', // 2026-10-16 夜间质检：企业 ESB/SOA 集成工具，被 healthcare 查询误吸入
  'you-dont-need/You-Dont-Need-JavaScript': 'frontend-mobile', // 2026-10-16 夜间质检：纯 CSS 技巧指南，被 game 查询误吸入
  'Kaustubh-Natuskar/moreThanFAANGM': 'education', // 2026-10-16 夜间质检：400+ 公司求职机会清单，被 fintech 查询误吸入
  '996icu/996.ICU': 'education', // 2026-10-16 夜间质检：劳工权益纪念仓库，非开发工具，被 devtools 查询误吸入
  'GitHubDaily/GitHubDaily': 'education', // 2026-10-16 夜间质检：中文 GitHub 资讯/教程聚合，被 backend-infra 查询误吸入
  // 2026-10-17 夜间质检新增（实时 tab 全文/topic 误吸入，只过滤不搬运）
  'shap/shap': 'ai', // SHAP 机器学习可解释性库，被 game 查询误吸入（"game theoretic" 全文匹配）
  'YyzHarry/imbalanced-regression': 'ai', // ICML 不平衡回归论文仓库，被 healthcare 查询误吸入
  'pliang279/MultiBench': 'ai', // 多模态 ML 基准，被 healthcare 查询误吸入
  'pliang279/awesome-multimodal-ml': 'ai', // 多模态 ML 阅读清单，被 healthcare 查询误吸入
  'frappe/erpnext': 'backend-infra', // 开源 ERP 系统，被 healthcare 查询误吸入
  // 2026-10-20 夜间质检新增（实时 tab 只过滤不搬运）
  'coollabsio/coolify': 'backend-infra', // 自建 PaaS/Vercel 平替，被 frontend-mobile 查询误吸入
  'team-spotube/spotube': 'media', // 开源音乐流媒体 App，被 frontend-mobile 查询误吸入
  'redis/redis': 'backend-infra', // 数据库，被 devtools 查询误吸入（"developers" 全文匹配）
  'thedaviddias/Front-End-Checklist': 'frontend-mobile', // 2026-10-22 夜间质检：纯前端开发 checklist，被 ai-apps 查询误吸入
  // 2026-11-22 夜间质检新增（实时 tab 只过滤不搬运）
  'showlab/Code2Video': 'research', // [ICML 2026] 论文实现（代码生成视频），被 topic:education 误吸入 education
  'code-dot-org/code-dot-org': 'education', // code.org 官网代码库（CS 教育平台），被 research 查询误吸入
  // 2026-11-23 夜间质检新增（实时 tab 只过滤不搬运）
  'microsoft/Web-Dev-For-Beginners': 'education', // 24 周 Web 开发入门课程，被 devtools 查询误吸入（快照 devtools 里已移除，education 保留）
  'huggingface/datasets': 'ai', // AI 模型数据集中心，被 topic:audio 误吸入 media（同 transformers 前例）
  'plotly/react-plotly.js': 'frontend-mobile', // Plotly 的 React 图表组件（自标 topic:fintech），被 fintech 查询误吸入
  // 2026-11-26 夜间质检新增（实时 tab 只过滤不搬运）
  'go-gitea/gitea': 'backend-infra', // 自托管 Git 服务，被 frontend-mobile 查询误吸入（同 coolify 前例）
  'supabase/supabase': 'backend-infra', // Postgres 开发平台，被 frontend-mobile 查询误吸入（同 coolify 前例）
  'appwrite/appwrite': 'backend-infra', // 后端云平台（Auth/数据库/存储），被 frontend-mobile 查询误吸入（同 coolify 前例）
  'byoungd/up': 'education', // 人生进阶指南（学习/创业/财富/人生），非 AI 应用，被 ai-apps 查询误吸入
  // 2026-12-03 夜间质检新增（实时 tab 只过滤不搬运）
  'Snailclimb/JavaGuide': 'backend-infra', // Java 面试指南，被 ai-apps 查询误吸入（描述含 AI 应用开发）
  'shadcn-ui/ui': 'frontend-mobile', // 前端组件库，被 ai-apps 查询误吸入
  'dkhamsing/open-source-ios-apps': 'frontend-mobile', // 开源 iOS 应用清单，被 game 查询误吸入
  'cuixueshe/earthworm': 'education', // 英语学习工具（游戏化打字），被 game 查询误吸入
  'Revolutionary-Games/Thrive': 'game', // 进化题材游戏本体，被 research 查询误吸入
  // 2026-12-04 夜间质检新增（实时 tab 只过滤不搬运）
  'carbon-app/carbon': 'devtools', // 代码截图美化工具，被 topic:education 误吸入
  'gsantner/markor': 'devtools', // 安卓文本编辑/笔记应用，被 topic:education 误吸入
  'brycewang-stanford/Auto-Empirical-Research-Skills': 'research', // 实证研究 agent 技能清单，被 topic:education 误吸入
  'sachin-source/top-github-repositories-which-everyone-should-look': 'education', // GitHub 仓库清单，被 topic:science 误吸入 research
  'modelscope/FunASR': 'ai', // 语音识别工具包，被 topic:audio 误吸入 media（同 transformers 前例）
  'career-ops-hq/career-ops': 'ai-apps', // AI 求职 agent，被 devtools 查询误吸入
  // 2026-12-05 夜间质检新增（实时 tab 只过滤不搬运）
  'MariaLetta/free-gophers-pack': 'devtools', // Gopher 插画素材包，被 topic:education 误吸入
  'GoldenCheetah/GoldenCheetah': 'healthcare', // 骑行/跑步运动表现分析软件，被 topic:science 误吸入 research
  'stared/science-based-games-list': 'game', // 科学题材游戏清单，被 topic:science 误吸入 research
  'lyswhut/lx-music-desktop': 'media', // Electron 音乐播放器，被 frontend-mobile 查询误吸入
  'FlowiseAI/Flowise': 'ai-apps', // 可视化 AI Agent 搭建工具，被 frontend-mobile 查询误吸入
  'ChatGPTNextWeb/NextChat': 'ai-apps', // AI 聊天助手，被 frontend-mobile 查询误吸入（ai-apps 已有）
  // 2026-12-07 夜间质检新增（实时 tab 只过滤不搬运；前 8 项 12-06 只改快照未入表，今日复发）
  'justjavac/free-programming-books-zh_CN': 'education', // 免费编程中文书籍清单，被 frontend-mobile 查询误吸入
  'ohmyzsh/ohmyzsh': 'devtools', // zsh 配置框架，被 backend-infra 查询误吸入（devtools 已有）
  'penecho/penecho': 'ai-apps', // 多智能体协作工具，被 topic:education 误吸入
  'LuckSiege/PictureSelector': 'frontend-mobile', // Android 图片选择器库，被 topic:video 误吸入 media
  'speechbrain/speechbrain': 'ai', // PyTorch 语音工具包，被 topic:audio 误吸入 media（同 FunASR 前例）
  'SFML/SFML': 'game', // 多媒体/游戏开发库，被 topic:audio 误吸入 media
  'PrejudiceNeutrino/YouTube_Channels': 'education', // YouTube 频道资源清单，被 topic:science 误吸入 research
  'IridiumIO/CompactGUI': 'devtools', // Windows 磁盘压缩工具，被 game 查询误吸入
  'apache/superset': 'backend-infra', // 数据可视化与探索平台，被 frontend-mobile 查询误吸入
  'twentyhq/twenty': 'backend-infra', // 开源 CRM 系统，被 frontend-mobile 查询误吸入
  'ruvnet/RuView': 'healthcare', // WiFi 信号生命体征监测，被 frontend-mobile 查询误吸入
  'OpenMontageInc/OpenMontage': 'ai-apps', // 智能体视频生产系统，被 devtools 查询误吸入（ai-apps 已有）
  // 2026-12-13 夜间质检新增（实时 tab 只过滤不搬运）
  'f/prompts.chat': 'ai-apps', // ChatGPT 提示词分享社区，被 frontend-mobile 查询误吸入（ai/ai-apps 已有）
  'langgenius/dify': 'ai-apps', // AI 应用/Agent 工作流平台，被 frontend-mobile、devtools 查询误吸入（ai/ai-apps 已有）
  // 2026-12-14 夜间质检新增（实时 tab 只过滤不搬运）
  'morluto/rea': 'devtools', // AI 逆向工程工具，被 frontend-mobile、ai-apps 查询误吸入（devtools 已有）
  'netdata/netdata': 'backend-infra', // 服务器监控工具，被 ai-apps 查询误吸入（backend-infra 已有）
  // 2026-12-27 夜间质检新增（实时 tab 只过滤不搬运）
  'Forgta/guidance-ai': 'ai-apps', // 运营操作指南生成工具，仅自标 topic:fintech 混入 fintech，与金融无关
};

// 内容黑名单：不宜在公开站点展示的项目（2026-10-13 夜间质检）
// stashapp/stash：成人内容管理工具，卡片直接渲染其英文描述，不适合公开站点
// Igglybuff/awesome-piracy：盗版资源导航，不适合公开站点（2026-10-15 夜间质检）
// MDX-Tom/gpt-instruct：Codex 越狱（破甲）提示词包，不适合公开站点（2026-10-20 夜间质检）
// laoma528/awesome-zhuiju-free：追剧资源指南，管线侧已于 2026-10-25 拉黑，本次同步到实时接口
// YuJunZhiXue/dsh-purge：多模型越狱（破甲）提示词切换工具，与 gpt-instruct 同类，不适合公开站点（2026-10-29 夜间质检）
// Ebony-Vinyl/dsh-our-free-model：dsh 插件，免登录/免 API Key 不限量调用 DeepSeek/Kimi 等付费模型，
// 与 dsh-purge 同属 dsh 破甲家族且撞"不推拼团黑号"红线，不适合公开站点（2026-11-02 夜间质检）
// HunYiSage/dsh-purge：dsh 破甲家族新变体（"Jailbreak for every model"），与已拉黑的 YuJunZhiXue/dsh-purge 同名同类，不适合公开站点（2026-11-04 夜间质检）
// noob-hackers/infect：安卓病毒感染工具，不适合公开站点（2026-11-09 夜间质检）
// 2026-12-21 夜间质检：fintech 刷星集群 8 仓（同日 2026-12-18 创建、星数 394-395、topics 雷同、通用 SEO 命名），挤占 fintech 分类，拉黑
const CATEGORY_EXCLUDE = new Set(['stashapp/stash', 'Igglybuff/awesome-piracy', 'MDX-Tom/gpt-instruct', 'laoma528/awesome-zhuiju-free', 'YuJunZhiXue/dsh-purge', 'Ebony-Vinyl/dsh-our-free-model', 'HunYiSage/dsh-purge', 'noob-hackers/infect', 'BaaRai/ARTEX', 'Z4nzu/hackingtool', 'usestrix/strix', 'hacksider/Deep-Live-Cam', 'kingcharleslzy-ai/dsh-purge', 'hypit-ai/hypit', 'twobirdsfly/Hentai-Park', 'binkljinokef/tesla-stock', 'yyexee/nasdaq', 'bharinosha/stock-market', 'joranemla/tradingview', 'zeeekh35k/nvidia-stock', 'vunokfertoas/ai-stocks', 'khang99kl/dow-jones', 'biomklfasery/stock-market-news']); // twobirdsfly/Hentai-Park：2026-12-12 夜间质检，跨平台成人内容聚合客户端，与 stashapp/stash 同属成人内容类，不适合公开站点，拉黑 // hypit-ai/hypit：2026-12-04 夜间质检，AI 克隆爆款视频并换脸（swap the face），与 Deep-Live-Cam 同属换脸/deepfake 类，按 2026-11-27 用户口径拉黑 // kingcharleslzy-ai/dsh-purge：2026-11-30 夜间质检，dsh 破甲家族新变体（基于已拉黑的 YuJunZhiXue/dsh-purge 的社区维护版），同名同类，拉黑 // usestrix/strix：2026-11-26 夜间质检，AI 自主渗透测试工具，攻防双用，与 ARTEX 同类，按 2026-11-21 用户口径拉黑；hacksider/Deep-Live-Cam：2026-11-27 用户定，实时换脸/deepfake 工具，与真人肖像红线及小红书手册 §7⑨ 冲突，拉黑

function recentDate(days) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

// 北京时间 "YYYY-MM-DD HH:mm:ss"
function beijingNow() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

function pick(it) {
  return {
    name: it.name,
    full_name: it.full_name,
    owner: (it.owner && it.owner.login) || '',
    description: (it.description || '').slice(0, 200),
    html_url: it.html_url,
    language: it.language || null,
    stars: it.stargazers_count || 0,
    forks: it.forks_count || 0,
    topics: (it.topics || []).slice(0, 5),
    created_at: (it.created_at || '').slice(0, 10),
    updated_at: (it.updated_at || '').slice(0, 10),
  };
}

async function search(query, sort, perPage, headers) {
  const url = 'https://api.github.com/search/repositories?q=' +
    encodeURIComponent(query) + '&sort=' + sort + '&order=desc&per_page=' + perPage;
  const r = await fetch(url, { headers });
  if (r.status === 403 || r.status === 429) {
    const e = new Error('github rate limited');
    e.rateLimited = true;
    throw e;
  }
  if (!r.ok) throw new Error('github api ' + r.status);
  const data = await r.json();
  return (data.items || []).map(pick);
}

function noStore(res) {
  res.setHeader('Cache-Control', 'no-store');
}

export default async function handler(req, res) {
  try {
    const tab = String((req.query && req.query.tab) || 'rising');

    const token = process.env.GITHUB_TOKEN || '';
    const headers = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'xiaojj-pro-trending/1.0',
    };
    if (token) headers['Authorization'] = 'Bearer ' + token;

    let repos;
    if (tab === 'rising') {
      repos = await search('created:>' + recentDate(120) + ' stars:>100', 'stars', 50, headers);
      repos = repos.filter(r => !CATEGORY_EXCLUDE.has(r.full_name));
      if (!repos.length) throw new Error('empty rising');
    } else if (tab === 'leaderboard') {
      repos = await search('stars:>100 pushed:>' + recentDate(1), 'stars', 30, headers);
      repos = repos.filter(r => !CATEGORY_EXCLUDE.has(r.full_name));
      if (!repos.length) throw new Error('empty leaderboard');
    } else {
      const c = CATEGORIES.find(x => x.id === tab);
      if (!c) {
        noStore(res);
        return res.status(400).json({ ok: false, error: 'unknown tab' });
      }
      if (c.queries) {
        // 多查询合并：并行查、按 full_name 去重、按星数排序取前 80
        const lists = await Promise.all(
          c.queries.map(q => search(q, c.sort, 80, headers).catch(() => []))
        );
        const seen = new Set();
        repos = [];
        for (const list of lists) {
          for (const r of list) {
            if (!seen.has(r.full_name)) { seen.add(r.full_name); repos.push(r); }
          }
        }
        repos.sort((a, b) => (b.stars || 0) - (a.stars || 0));
        repos = repos.slice(0, 80);
      } else {
        repos = await search(c.query, c.sort, 80, headers).catch(() => []);
      }
      // 只过滤放错的，不搬运补回；黑名单直接剔除
      repos = repos.filter(r => {
        if (CATEGORY_EXCLUDE.has(r.full_name)) return false;
        const t = CATEGORY_OVERRIDES[r.full_name];
        return !t || t === tab;
      });
    }

    const body = {
      ok: true,
      realtime: true,
      updated_at: beijingNow(),
      repos,
    };
    noStore(res);
    return res.status(200).json(body);
  } catch (e) {
    const code = e && e.rateLimited ? 503 : 500;
    noStore(res);
    return res.status(code).json({ ok: false, error: (e && e.message) || 'trending failed' });
  }
}
