#!/usr/bin/env python3
"""Fetch GitHub trending repos and save as static JSON.
输出结构：{ updated_at, leaderboard(今日热榜), categories(7个技术领域) }"""

import json
import os
import time
import requests
from datetime import datetime, timedelta

GITHUB_TOKEN = os.environ.get('GITHUB_TOKEN', '')

HEADERS = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'NewsDigest/1.0'
}
if GITHUB_TOKEN:
    HEADERS['Authorization'] = f'token {GITHUB_TOKEN}'

def get_recent_date(days=30):
    return (datetime.now() - timedelta(days=days)).strftime('%Y-%m-%d')

# 7 个技术领域（中文名）
# 注意：GitHub 搜索里不加引号的多词会被当 AND 处理（如 machine learning 会误中
# "machine image" + README 里的 learning），所以短语必须加引号；
# media 不再用 topic:streaming（数据流引擎/消息队列全带 streaming 标签，
# 和影音娱乐完全不是一回事，连续两夜 14 个误配都栽在这）。
CATEGORIES = {
    'ai': {
        'name': 'AI 机器学习',
        'desc': '大模型、机器学习框架',
        'query': '"machine learning" OR "deep learning" OR LLM stars:>1000',
        'sort': 'stars'
    },
    'ai-apps': {
        'name': 'AI 应用',
        'desc': 'AI 智能体、AI 工具',
        'query': 'ai agent OR llm app OR chatbot stars:>500',
        'sort': 'stars'
    },
    'frontend-mobile': {
        'name': '前端移动',
        'desc': '前端、移动端、全栈',
        'query': 'react OR vue OR flutter OR react-native OR nextjs stars:>2000',
        'sort': 'stars'
    },
    'backend-infra': {
        'name': '后端基建',
        'desc': '后端、数据库、云原生',
        'query': 'kubernetes OR docker OR postgres OR redis OR microservice stars:>2000',
        'sort': 'stars'
    },
    'devtools': {
        'name': '开发者工具',
        'desc': '开发工具、效率自动化',
        'query': 'cli OR developer tool OR productivity OR automation stars:>1000',
        'sort': 'stars'
    },
    'game': {
        'name': '游戏',
        'desc': '游戏引擎、游戏开发',
        'query': 'game engine OR godot OR gamedev stars:>1000',
        'sort': 'stars'
    },
    'healthcare': {
        'name': '医疗健康',
        'desc': '医疗、健康信息化',
        'query': 'topic:healthcare stars:>50',
        'sort': 'stars'
    },
    'fintech': {
        'name': '金融科技',
        'desc': '交易、量化、金融工具',
        'query': 'topic:fintech stars:>50',
        'sort': 'stars'
    },
    'education': {
        'name': '教育学习',
        'desc': '在线教育、课程、教程',
        'query': 'topic:education stars:>100',
        'sort': 'stars'
    },
    'research': {
        'name': '科学研究',
        'desc': '科研工具、数据集',
        'query': 'topic:science stars:>50',
        'sort': 'stars'
    },
    'media': {
        'name': '影音娱乐',
        'desc': '视频、流媒体、媒体中心',
        # GitHub 搜索不支持 qualifier 之间的 OR（报错 "Logical operators only apply
        # to text, not to qualifiers"），多 topic 必须拆成多个单 topic 查询再合并。
        # 2026-10-13：之前的 'topic:video OR topic:audio OR ...' 整条被 GitHub 拒绝
        # （Validation Failed），media 分类连续三夜（10-10/10-11/10-13）取到 0 条。
        'queries': [
            'topic:video stars:>100',
            'topic:audio stars:>100',
            'topic:music stars:>100',
            'topic:podcast stars:>100',
            'topic:video-player stars:>100',
            'topic:iptv stars:>100',
        ],
        'sort': 'stars'
    },
}

# 分类修正表：full_name -> 正确分类。
# 查询再精确也拦不住语义误判（如带 education 标签的恶意工具、带 streaming
# 描述的 AI 项目）；这些顽固个案每天都会被管线重生成放错位置，在此强制归位。
# 来源：2026-10-08 / 10-09 夜间质检的人工修正结论。
CATEGORY_OVERRIDES = {
    # topic:streaming 误吸入 media 的数据流/消息队列引擎 -> backend-infra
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
    # 带 streaming 描述/标签被吸入 media 的 AI 项目
    'iusztinpaul/hands-on-llms': 'ai',
    'TanStack/ai': 'ai-apps',
    'OpenMOSS/MOSS-TTS': 'ai',
    # "machine" 裸词误配进 ai 的基础设施项目
    'hashicorp/packer': 'backend-infra',
    'prometheus/node_exporter': 'backend-infra',
    # education 标签误配
    'rathena/rathena': 'game',
    'noob-hackers/infect': 'devtools',
    # Flink 视频课程：既不是影音娱乐也不是纯流媒体 -> education
    'flink-china/flink-training-course': 'education',
    'Dujltqzv/Some-Many-Books': 'education',  # 2026-10-11: 个人书籍收藏仓库，被 game 查询误吸入（GitHub 搜索全文匹配），非游戏
    # topic:audio / topic:podcast 误吸入 media 的 AI 项目（2026-10-13 夜间质检）
    'huggingface/transformers': 'ai',
    'bytedance/deer-flow': 'ai-apps',
    # 单 topic 标签误吸入 media 的非影音项目（2026-10-13 夜间质检）
    'ahmedkhaleel2004/gitdiagram': 'devtools',  # 代码可视化开发工具，被 topic:video 误吸入
    'ctjhoa/rust-learning': 'education',  # Rust 学习资源，被 topic:video 误吸入
    'gztchan/awesome-design': 'education',  # 设计资源导航（同 education 现有 free-programming-books 一类），被 topic:podcast 误吸入
    'mahmoud/awesome-python-applications': 'devtools',  # Python 应用导航（同 devtools 现有 vinta/awesome-python 一类），被 topic:audio 误吸入
    # 2026-10-16 夜间质检新增（实时 tab 全文/topic 误吸入，只过滤不搬运）
    'zatosource/zato': 'backend-infra',  # 企业 ESB/SOA 集成工具，被 healthcare 查询误吸入
    'you-dont-need/You-Dont-Need-JavaScript': 'frontend-mobile',  # 纯 CSS 技巧指南，被 game 查询误吸入
    'Kaustubh-Natuskar/moreThanFAANGM': 'education',  # 400+ 公司求职机会清单，被 fintech 查询误吸入
    '996icu/996.ICU': 'education',  # 劳工权益纪念仓库，非开发工具，被 devtools 查询误吸入
    'GitHubDaily/GitHubDaily': 'education',  # 中文 GitHub 资讯/教程聚合，被 backend-infra 查询误吸入
    # 2026-10-17 夜间质检新增（实时 tab 全文/topic 误吸入，管线侧搬运归位）
    'shap/shap': 'ai',  # SHAP 机器学习可解释性库，被 game 查询误吸入（"game theoretic" 全文匹配）
    'YyzHarry/imbalanced-regression': 'ai',  # ICML 不平衡回归论文仓库，被 healthcare 查询误吸入
    'pliang279/MultiBench': 'ai',  # 多模态 ML 基准，被 healthcare 查询误吸入
    'pliang279/awesome-multimodal-ml': 'ai',  # 多模态 ML 阅读清单，被 healthcare 查询误吸入
    'frappe/erpnext': 'backend-infra',  # 开源 ERP 系统，被 healthcare 查询误吸入
    # 2026-10-20 夜间质检新增（管线侧搬运归位）
    'coollabsio/coolify': 'backend-infra',  # 自建 PaaS/Vercel 平替，被 frontend-mobile 查询误吸入
    'team-spotube/spotube': 'media',  # 开源音乐流媒体 App，被 frontend-mobile 查询误吸入（Flutter 全文匹配）
    # 2026-10-22 夜间质检新增（管线侧搬运归位）
    'thedaviddias/Front-End-Checklist': 'frontend-mobile',  # 纯前端开发 checklist（for humans），被 ai-apps 查询误吸入
    'redis/redis': 'backend-infra',  # 2026-10-22 夜间质检：数据库，被 devtools 查询误吸入（"developers" 全文匹配）
    # 2026-11-22 夜间质检新增（管线侧搬运归位）
    'showlab/Code2Video': 'research',  # [ICML 2026] 论文实现（代码生成视频），被 topic:education 误吸入 education
    'code-dot-org/code-dot-org': 'education',  # code.org 官网代码库（CS 教育平台），被 research 查询误吸入
    # 2026-11-23 夜间质检新增（管线侧搬运归位）
    'microsoft/Web-Dev-For-Beginners': 'education',  # 24 周 Web 开发入门课程，被 devtools 查询误吸入（快照 devtools 里已移除，education 保留）
    'huggingface/datasets': 'ai',  # AI 模型数据集中心，被 topic:audio 误吸入 media（同 transformers 前例）
    'plotly/react-plotly.js': 'frontend-mobile',  # Plotly 的 React 图表组件（自标 topic:fintech），被 fintech 查询误吸入
    # 2026-11-26 夜间质检新增（管线侧搬运归位）
    'go-gitea/gitea': 'backend-infra',  # 自托管 Git 服务，被 frontend-mobile 查询误吸入（同 coolify 前例）
    'supabase/supabase': 'backend-infra',  # Postgres 开发平台，被 frontend-mobile 查询误吸入（同 coolify 前例）
    'appwrite/appwrite': 'backend-infra',  # 后端云平台（Auth/数据库/存储），被 frontend-mobile 查询误吸入（同 coolify 前例）
    'byoungd/up': 'education',  # 人生进阶指南（学习/创业/财富/人生），非 AI 应用，被 ai-apps 查询误吸入
    # 2026-12-03 夜间质检新增（管线侧搬运归位）
    'Snailclimb/JavaGuide': 'backend-infra',  # Java 面试指南，被 ai-apps 查询误吸入（描述含 AI 应用开发）
    'shadcn-ui/ui': 'frontend-mobile',  # 前端组件库，被 ai-apps 查询误吸入
    'dkhamsing/open-source-ios-apps': 'frontend-mobile',  # 开源 iOS 应用清单，被 game 查询误吸入
    'cuixueshe/earthworm': 'education',  # 英语学习工具（游戏化打字），被 game 查询误吸入
    'Revolutionary-Games/Thrive': 'game',  # 进化题材游戏本体，被 research 查询误吸入
    # 2026-12-04 夜间质检新增（管线侧搬运归位）
    'carbon-app/carbon': 'devtools',  # 代码截图美化工具，被 topic:education 误吸入
    'gsantner/markor': 'devtools',  # 安卓文本编辑/笔记应用，被 topic:education 误吸入
    'brycewang-stanford/Auto-Empirical-Research-Skills': 'research',  # 实证研究 agent 技能清单，被 topic:education 误吸入
    'sachin-source/top-github-repositories-which-everyone-should-look': 'education',  # GitHub 仓库清单，被 topic:science 误吸入 research
    'modelscope/FunASR': 'ai',  # 语音识别工具包，被 topic:audio 误吸入 media（同 transformers 前例）
    'career-ops-hq/career-ops': 'ai-apps',  # AI 求职 agent，被 devtools 查询误吸入
    # 2026-12-05 夜间质检新增（管线侧搬运归位）
    'MariaLetta/free-gophers-pack': 'devtools',  # Gopher 插画素材包，被 topic:education 误吸入
    'GoldenCheetah/GoldenCheetah': 'healthcare',  # 骑行/跑步运动表现分析软件，被 topic:science 误吸入 research
    'stared/science-based-games-list': 'game',  # 科学题材游戏清单，被 topic:science 误吸入 research
    'lyswhut/lx-music-desktop': 'media',  # Electron 音乐播放器，被 frontend-mobile 查询误吸入
    'FlowiseAI/Flowise': 'ai-apps',  # 可视化 AI Agent 搭建工具，被 frontend-mobile 查询误吸入
    'ChatGPTNextWeb/NextChat': 'ai-apps',  # AI 聊天助手，被 frontend-mobile 查询误吸入（ai-apps 已有）
    # 2026-12-07 夜间质检新增（管线侧搬运归位；前 8 项 12-06 只改快照未入表，今日复发）
    'justjavac/free-programming-books-zh_CN': 'education',  # 免费编程中文书籍清单，被 frontend-mobile 查询误吸入
    'ohmyzsh/ohmyzsh': 'devtools',  # zsh 配置框架，被 backend-infra 查询误吸入（devtools 已有）
    'penecho/penecho': 'ai-apps',  # 多智能体协作工具，被 topic:education 误吸入
    'LuckSiege/PictureSelector': 'frontend-mobile',  # Android 图片选择器库，被 topic:video 误吸入 media
    'speechbrain/speechbrain': 'ai',  # PyTorch 语音工具包，被 topic:audio 误吸入 media（同 FunASR 前例）
    'SFML/SFML': 'game',  # 多媒体/游戏开发库，被 topic:audio 误吸入 media
    'PrejudiceNeutrino/YouTube_Channels': 'education',  # YouTube 频道资源清单，被 topic:science 误吸入 research
    'IridiumIO/CompactGUI': 'devtools',  # Windows 磁盘压缩工具，被 game 查询误吸入
    'apache/superset': 'backend-infra',  # 数据可视化与探索平台，被 frontend-mobile 查询误吸入
    'twentyhq/twenty': 'backend-infra',  # 开源 CRM 系统，被 frontend-mobile 查询误吸入
    'ruvnet/RuView': 'healthcare',  # WiFi 信号生命体征监测，被 frontend-mobile 查询误吸入
    'OpenMontageInc/OpenMontage': 'ai-apps',  # 智能体视频生产系统，被 devtools 查询误吸入（ai-apps 已有）
    # 2026-12-13 夜间质检新增（管线侧搬运归位）
    'f/prompts.chat': 'ai-apps',  # ChatGPT 提示词分享社区，被 frontend-mobile 查询误吸入（ai/ai-apps 已有）
    'langgenius/dify': 'ai-apps',  # AI 应用/Agent 工作流平台，被 frontend-mobile、devtools 查询误吸入（ai/ai-apps 已有）
    # 2026-12-14 夜间质检新增（管线侧搬运归位）
    'morluto/rea': 'devtools',  # AI 逆向工程工具，被 frontend-mobile、ai-apps 查询误吸入（devtools 已有）
    'netdata/netdata': 'backend-infra',  # 服务器监控工具，被 ai-apps 查询误吸入（backend-infra 已有）
    # 2026-12-27 夜间质检新增（管线侧搬运归位）
    'Forgta/guidance-ai': 'ai-apps',  # 运营操作指南生成工具，仅自标 topic:fintech 混入 fintech，与金融无关
}

# 内容黑名单：命中查询但不宜在公开站点展示的项目，直接从所有榜单/分类剔除。
# stashapp/stash：成人内容管理工具，卡片会直接渲染其英文描述，不适合公开站点（2026-10-13 夜间质检）。
# Igglybuff/awesome-piracy：盗版资源导航，不适合公开站点（2026-10-15 夜间质检）。
# MDX-Tom/gpt-instruct：Codex 越狱（破甲）提示词包，不适合公开站点（2026-10-20 夜间质检）。
# laoma528/awesome-zhuiju-free：追剧资源指南，含磁力BT、TVBox/影视仓、IPTV直播源、会员拼团，
# 与 awesome-piracy 同类且撞"不推拼团黑号"红线（2026-10-25 夜间质检）。
# YuJunZhiXue/dsh-purge：多模型越狱（破甲）提示词切换工具，与 gpt-instruct 同类，不适合公开站点（2026-10-29 夜间质检）。
# Ebony-Vinyl/dsh-our-free-model：dsh 插件，免登录/免 API Key 不限量调用 DeepSeek/Kimi 等付费模型，
# 与 dsh-purge 同属 dsh 破甲家族且撞"不推拼团黑号"红线，不适合公开站点（2026-11-02 夜间质检）。
# noob-hackers/infect：安卓病毒感染工具，不适合公开站点（2026-11-09 夜间质检）。
# usestrix/strix：AI 自主渗透测试工具，攻防双用，与 ARTEX 同类，按 2026-11-21 用户口径拉黑（2026-11-26 夜间质检）。
CATEGORY_EXCLUDE = {
    'stashapp/stash',
    'Igglybuff/awesome-piracy',
    'MDX-Tom/gpt-instruct',
    'laoma528/awesome-zhuiju-free',
    'YuJunZhiXue/dsh-purge',
    'Ebony-Vinyl/dsh-our-free-model',
    'HunYiSage/dsh-purge',  # 2026-11-04：dsh 破甲家族新变体（"Jailbreak for every model"），与已拉黑的 YuJunZhiXue/dsh-purge 同名同类
    'noob-hackers/infect',  # 2026-11-09：安卓病毒感染工具，不适合公开站点
    'BaaRai/ARTEX',  # 2026-11-21 用户定：AI 自主渗透测试工具，攻防双用，不适合公开站点
    'Z4nzu/hackingtool',  # 2026-11-21 用户定：黑客工具集合，与 ARTEX 同批入黑名单
    'usestrix/strix',  # 2026-11-26 夜间质检：AI 自主渗透测试工具，攻防双用，与 ARTEX 同类，按 2026-11-21 用户口径拉黑
    'hacksider/Deep-Live-Cam',  # 2026-11-27 用户定：实时换脸/deepfake 工具，与真人肖像红线及小红书手册 §7⑨ 冲突，拉黑
    'kingcharleslzy-ai/dsh-purge',  # 2026-11-30 夜间质检：dsh 破甲家族新变体（基于已拉黑的 YuJunZhiXue/dsh-purge 的社区维护版），同名同类，拉黑
    'hypit-ai/hypit',  # 2026-12-04 夜间质检：AI 克隆爆款视频并换脸（swap the face），与 Deep-Live-Cam 同属换脸/deepfake 类，按 2026-11-27 用户口径拉黑
    'twobirdsfly/Hentai-Park',  # 2026-12-12 夜间质检：跨平台成人内容聚合客户端，与 stashapp/stash 同属成人内容类，不适合公开站点，拉黑
    'binkljinokef/tesla-stock',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
    'yyexee/nasdaq',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
    'bharinosha/stock-market',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
    'joranemla/tradingview',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
    'zeeekh35k/nvidia-stock',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
    'vunokfertoas/ai-stocks',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
    'khang99kl/dow-jones',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
    'biomklfasery/stock-market-news',  # 2026-12-21 夜间质检：fintech 刷星集群（同日创建、星数雷同），拉黑
}


def apply_category_overrides(categories):
    """按 CATEGORY_OVERRIDES 把顽固误分类项目搬到正确分类（去重）。"""
    for full_name, target_id in CATEGORY_OVERRIDES.items():
        if target_id not in categories:
            continue
        moved = None
        for cat_id, cat in categories.items():
            for r in list(cat.get('repos') or []):
                if r['full_name'] == full_name:
                    cat['repos'].remove(r)
                    if moved is None:
                        moved = r
        target = categories[target_id]
        if moved is not None and all(r['full_name'] != full_name for r in target['repos']):
            target['repos'].append(moved)

# 热榜数据源：昨日有推送的高星项目（只供榜单用，不单独成分类）
HOT_SOURCE = {
    'query': 'stars:>100 pushed:' + get_recent_date(1),
    'sort': 'stars'
}

# 新项目数据源：120 天内创建的新项目（供"升星新秀"用）
RISING_SOURCE = {
    'query': 'created:>' + get_recent_date(120) + ' stars:>100',
    'sort': 'stars'
}

def fetch_repos(query, sort, per_page=30):
    url = 'https://api.github.com/search/repositories'
    params = {'q': query, 'sort': sort, 'order': 'desc', 'per_page': per_page}

    try:
        resp = requests.get(url, headers=HEADERS, params=params, timeout=30)
        if resp.status_code == 403:
            print("  ⚠️ Rate limited, waiting 60s...")
            time.sleep(60)
            resp = requests.get(url, headers=HEADERS, params=params, timeout=30)

        resp.raise_for_status()
        data = resp.json()
        repos = []
        for item in data.get('items', [])[:per_page]:
            repos.append({
                'name': item['name'],
                'full_name': item['full_name'],
                'owner': item['owner']['login'],
                'description': (item.get('description') or '')[:200],
                'html_url': item['html_url'],
                'language': item.get('language'),
                'stars': item['stargazers_count'],
                'forks': item['forks_count'],
                'topics': item.get('topics', [])[:5],
                'created_at': item.get('created_at', '')[:10],
                'updated_at': item.get('updated_at', '')[:10]
            })
        return repos
    except Exception as e:
        print(f"  ❌ {e}")
        return []

def main():
    repo_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
    os.makedirs(repo_dir, exist_ok=True)

    all_repos = {}  # full_name -> repo（去重，供榜单用）
    categories = {}

    for cat_id, config in CATEGORIES.items():
        print(f"Fetching {cat_id}...")
        queries = config.get('queries') or [config['query']]
        merged = {}
        for q in queries:
            for r in fetch_repos(q, config['sort'], per_page=80):
                merged.setdefault(r['full_name'], r)
            time.sleep(1)
        repos = sorted(merged.values(), key=lambda r: r['stars'], reverse=True)[:80]
        print(f"  ✅ {cat_id}: {len(repos)} repos")
        categories[cat_id] = {
            'name': config['name'],
            'desc': config['desc'],
            'repos': repos
        }
        for r in repos:
            all_repos.setdefault(r['full_name'], r)
        time.sleep(2)

    # 分类修正：顽固误配项目强制归位（每天重生成都会被放错，不修查询只能靠这张表）
    apply_category_overrides(categories)
    print(f"  ✅ 分类修正表已应用（{len(CATEGORY_OVERRIDES)} 个规则）")

    print("Fetching hot source...")
    hot_repos = fetch_repos(HOT_SOURCE['query'], HOT_SOURCE['sort'])
    print(f"  ✅ hot source: {len(hot_repos)} repos")
    for r in hot_repos:
        all_repos.setdefault(r['full_name'], r)

    print("Fetching rising source...")
    rising_repos = fetch_repos(RISING_SOURCE['query'], RISING_SOURCE['sort'], per_page=50)
    print(f"  ✅ rising source: {len(rising_repos)} repos")
    for r in rising_repos:
        all_repos.setdefault(r['full_name'], r)
    time.sleep(2)

    # 内容黑名单：从所有分类和榜单候选里剔除
    if CATEGORY_EXCLUDE:
        for cat in categories.values():
            cat['repos'] = [r for r in (cat.get('repos') or []) if r['full_name'] not in CATEGORY_EXCLUDE]
        for fn in CATEGORY_EXCLUDE:
            all_repos.pop(fn, None)
        rising_repos[:] = [r for r in rising_repos if r['full_name'] not in CATEGORY_EXCLUDE]
        print(f"  ✅ 内容黑名单已应用（{len(CATEGORY_EXCLUDE)} 个）")

    # 每日涨星：先算 stars_gain，再写文件（修写入顺序 bug）
    hist_file = os.path.join(repo_dir, 'github-stars-history.json')
    history = {}
    if os.path.exists(hist_file):
        try:
            history = json.load(open(hist_file, encoding='utf-8'))
        except Exception:
            history = {}
    today = datetime.now().strftime('%Y-%m-%d')
    for fn, repo in all_repos.items():
        h = history.setdefault(fn, {})
        prev = None
        for d in sorted(h.keys(), reverse=True):
            if d != today:
                prev = h[d]
                break
        repo['stars_gain'] = repo['stars'] - prev if prev is not None else None
        h[today] = repo['stars']
    # 只保留 30 天历史
    cutoff = (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d')
    for fn in list(history.keys()):
        history[fn] = {d: s for d, s in history[fn].items() if d >= cutoff}
        if not history[fn]:
            del history[fn]
    with open(hist_file, 'w', encoding='utf-8') as f:
        json.dump(history, f, ensure_ascii=False, indent=1)
    print("✅ star 历史已更新")

    # 今日热榜：按日增星排（无增量数据时按总星数兜底），取前 12
    leaderboard = sorted(
        all_repos.values(),
        key=lambda r: (r['stars_gain'] if r['stars_gain'] is not None else -1, r['stars']),
        reverse=True
    )[:12]

    # 新星榜：按日增星排，取前 12（从 all_repos 取对象，保证有 stars_gain）
    rising = sorted(
        [all_repos[r['full_name']] for r in rising_repos],
        key=lambda r: (r['stars_gain'] if r['stars_gain'] is not None else -1, r['stars']),
        reverse=True
    )[:30]

    all_data = {
        'updated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'leaderboard': leaderboard,
        'rising': rising,
        'categories': categories
    }
    output_file = os.path.join(repo_dir, 'github.json')
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_data, f, ensure_ascii=False, indent=2)

    print(f"\n✅ Saved to {output_file}")
    print(f"   Updated: {all_data['updated_at']}")
    print(f"   榜单: {len(leaderboard)} | 新秀: {len(rising)} | 分类: {len(categories)}")

if __name__ == '__main__':
    main()
