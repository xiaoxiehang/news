/* 鸡仔浏览器官网 · 交互脚本（零依赖） */
(function () {
  'use strict';

  var APK = 'https://github.com/xiaoxiehang/tv-browser/releases/download/latest/jizai-tv-browser.apk';
  var REPO_API = 'https://api.github.com/repos/xiaoxiehang/tv-browser';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ------------------------------------------------------------------
     全局 toast
     ------------------------------------------------------------------ */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ------------------------------------------------------------------
     图标 / 装饰二维码
     ------------------------------------------------------------------ */
  var ICON = {
    search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.8 18.6h2.4"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
    cursor: '<svg viewBox="0 0 24 24"><path d="M5 3.5 19 12l-6.2 1.5L9.6 19.6 5 3.5Z"/></svg>'
  };

  function qrSVG(seed) {
    var n = 25, s = seed || 7, cells = '';
    function rnd() { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function finder(x, y) { return x >= 0 && y >= 0 && x < 7 && y < 7 ? ((x === 0 || x === 6 || y === 0 || y === 6) || (x >= 2 && x <= 4 && y >= 2 && y <= 4)) : null; }
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var f = finder(x, y); if (f === null) f = finder(x - (n - 7), y); if (f === null) f = finder(x, y - (n - 7));
        var on;
        if (f !== null) on = f;
        else if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) on = false;
        else if (y === 6) on = x % 2 === 0;
        else if (x === 6) on = y % 2 === 0;
        else on = rnd() > 0.52;
        if (on) cells += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>';
      }
    }
    return '<svg viewBox="0 0 ' + n + ' ' + n + '" fill="#111" shape-rendering="crispEdges">' + cells + '</svg>';
  }
  var QR = qrSVG(20261222);

  /* ------------------------------------------------------------------
     站点数据（模拟器里的书签与页面）
     ------------------------------------------------------------------ */
  var SITES = {
    bili: { name: '哔哩哔哩', domain: 'bilibili.com', letter: 'B', c1: '#123E5C', c2: '#0B1823', color: '#00A1D6', type: 'grid', tagline: '4K 修复 · 纪录片 · 知识区',
      items: [['4K 修复｜老北京胡同 1990', '86 万播放', 200, '12:48'], ['【纪录片】深海探秘 第一集', '213 万播放', 210, '48:10'], ['十分钟看懂量子计算', '54 万播放', 260, '10:02'], ['家常红烧肉的 3 个关键', '120 万播放', 20, '06:31'], ['环湖骑行 40 公里 vlog', '18 万播放', 140, '15:20'], ['猫第一次见到雪', '302 万播放', 35, '02:14']] },
    zhihu: { name: '知乎', domain: 'zhihu.com', letter: '知', c1: '#3A1A40', c2: '#170C1C', color: '#0066FF', type: 'list', tagline: '有问题，就会有答案',
      items: [['有哪些相见恨晚的客厅好物？', '1,204 个回答'], ['为什么电视遥控器打字这么难？', '386 个回答'], ['Android TV 值得折腾吗？', '892 个回答'], ['第一次装投影，有什么要注意的？', '455 个回答'], ['哪些纪录片值得反复看？', '2,310 个回答'], ['如何评价今年的电视盒子市场？', '167 个回答']] },
    github: { name: 'GitHub', domain: 'github.com', letter: 'G', c1: '#123A37', c2: '#0A1A19', color: '#2B3137', type: 'list', tagline: 'xiaoxiehang / tv-browser',
      items: [['xiaoxiehang/tv-browser', '鸡仔浏览器 · Kotlin · 开源'], ['Releases · latest', '最新自动构建 · jizai-tv-browser.apk'], ['Actions', '每次提交自动打包 APK'], ['README.md', '为大屏而生的 Android TV 浏览器'], ['Issues', '欢迎反馈问题与建议'], ['Trending · 本周热门', '今天的开源世界']] },
    douban: { name: '豆瓣电影', domain: 'movie.douban.com', letter: '豆', c1: '#4D2C10', c2: '#1F1208', color: '#2E963D', type: 'grid', tagline: '本周口碑榜',
      items: [['肖申克的救赎', '9.7 · 剧情', 30, '142 分钟'], ['霸王别姬', '9.6 · 剧情', 0, '171 分钟'], ['千与千寻', '9.4 · 动画', 170, '125 分钟'], ['盗梦空间', '9.4 · 科幻', 220, '148 分钟'], ['星际穿越', '9.4 · 科幻', 240, '169 分钟'], ['海上钢琴师', '9.3 · 剧情', 190, '165 分钟']] },
    v2ex: { name: 'V2EX', domain: 'v2ex.com', letter: 'V', c1: '#26233F', c2: '#121020', color: '#4B4E6D', type: 'list', tagline: '创意工作者们的社区',
      items: [['分享一个电视上真正好用的浏览器', '112 条回复'], ['客厅 NAS 方案求推荐', '87 条回复'], ['电视盒子刷机心得', '64 条回复'], ['大家家里的电视都多大了？', '203 条回复'], ['周末适合一个人看的电影', '45 条回复'], ['程序员的颈椎保健', '98 条回复']] },
    src: { name: '视频源', domain: 'jizai://sources', letter: '源', c1: '#4D1424', c2: '#1C0A10', color: '#FF3355', type: 'grid', tagline: 'TMDB 热门 · 我的片库（自定义 JSON）',
      items: [['TMDB 本周热门', '需自填 API Key', 12, 'TMDB'], ['我的片库', 'JSON 配置', 350, '自定义'], ['公开课合集', '合法公开来源', 120, '公开'], ['自然纪录片', '合法公开来源', 160, '公开'], ['直播源 · M3U', 'ExoPlayer 播放', 200, 'M3U'], ['添加视频源', '粘贴 JSON 即可', 280, '+']] }
  };
  var TILE_ORDER = ['bili', 'zhihu', 'github', 'douban', 'v2ex', 'src'];
  var VOICE_Q = ['附近好吃的火锅', '深海纪录片 4K', '周末适合看的电影', '明天的天气怎么样'];
  var TYPE_Q = ['电视盒子推荐', '纪录片 4K', '今晚的球赛'];

  function searchSite(q) {
    return { name: '搜索', domain: 'search?q=' + q, color: '#34343F', type: 'list', tagline: '“' + q + '” 的搜索结果',
      items: [[q + ' - 哔哩哔哩', 'bilibili.com · 视频'], ['关于「' + q + '」有哪些推荐？', 'zhihu.com · 问答'], [q + '：完整攻略', 'sspai.com · 文章'], ['「' + q + '」的 128 条讨论', 'v2ex.com · 社区'], [q + ' - 豆瓣', 'douban.com · 条目'], [q + ' 相关合集', 'bilibili.com · 合集']] };
  }
  function webSite(domain) {
    return { name: domain, domain: domain, color: '#2A3140', type: 'list', tagline: '由手机推送到电视',
      items: [['首页', domain], ['热门内容', domain + '/hot'], ['最新文章', domain + '/new'], ['关于我们', domain + '/about'], ['帮助中心', domain + '/help'], ['联系我们', domain + '/contact']] };
  }

  /* ------------------------------------------------------------------
     屏幕单位：1u = 屏幕宽度的 1%
     ------------------------------------------------------------------ */
  var sims = [];
  function sizeScreens() {
    $$('.screen').forEach(function (s) { s.style.setProperty('--u', (s.clientWidth / 100) + 'px'); });
    sims.forEach(function (sim) { sim.relayout(); });
  }

  /* ------------------------------------------------------------------
     空间导航：在一组元素中找方向上最近的
     ------------------------------------------------------------------ */
  function offsetIn(el, root) {
    var x = 0, y = 0, n = el;
    while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
  }
  function gap(a1, a2, b1, b2) { return Math.max(0, Math.max(a1, b1) - Math.min(a2, b2)); }
  function pickNext(cur, list, dir, root) {
    var a = offsetIn(cur, root), acx = a.x + a.w / 2, acy = a.y + a.h / 2, best = null, bestS = Infinity;
    list.forEach(function (el) {
      if (el === cur) return;
      var b = offsetIn(el, root), bcx = b.x + b.w / 2, bcy = b.y + b.h / 2, p, s, t;
      if (dir === 'right') { if (bcx <= acx + 2) return; p = Math.max(0, b.x - a.x - a.w); s = gap(a.y, a.y + a.h, b.y, b.y + b.h); t = Math.abs(bcy - acy); }
      else if (dir === 'left') { if (bcx >= acx - 2) return; p = Math.max(0, a.x - b.x - b.w); s = gap(a.y, a.y + a.h, b.y, b.y + b.h); t = Math.abs(bcy - acy); }
      else if (dir === 'down') { if (bcy <= acy + 2) return; p = Math.max(0, b.y - a.y - a.h); s = gap(a.x, a.x + a.w, b.x, b.x + b.w); t = Math.abs(bcx - acx); }
      else { if (bcy >= acy - 2) return; p = Math.max(0, a.y - b.y - b.h); s = gap(a.x, a.x + a.w, b.x, b.x + b.w); t = Math.abs(bcx - acx); }
      var score = p + s * 3 + t * 0.05;
      if (score < bestS) { bestS = score; best = el; }
    });
    return best;
  }

  /* ------------------------------------------------------------------
     电视模拟器
     ------------------------------------------------------------------ */
  function TVSim(screen, opts) {
    this.screen = screen;
    this.opts = opts || {};
    var bars = '';
    for (var i = 0; i < 26; i++) bars += '<i style="animation-delay:' + (-Math.random()).toFixed(2) + 's;animation-duration:' + (0.45 + Math.random() * 0.5).toFixed(2) + 's"></i>';
    var tiles = TILE_ORDER.map(function (k) {
      var s = SITES[k];
      return '<div class="h-tile" data-f data-act="open" data-site="' + k + '" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '"><b>' + s.letter + '</b><span>' + s.name + '</span><small>' + s.domain.replace('jizai://', '') + '</small></div>';
    }).join('');
    screen.innerHTML =
      '<div class="sim"><div class="sim-inner">' +
        '<div class="sim-view v-home is-active" data-view="home">' +
          '<div class="h-top"><span class="h-logo"><i></i>鸡仔浏览器</span><span class="h-clock" data-clock></span></div>' +
          '<div class="h-search"><div class="h-input" data-f data-act="search">' + ICON.search + '<span data-stext>搜索或输入网址</span></div><div class="h-mic" data-f data-act="mic">' + ICON.mic + '</div></div>' +
          '<div class="h-quick">' +
            '<div class="h-card" data-f data-act="pair"><span class="h-ico">' + ICON.phone + '</span><span><b>手机遥控</b><small>扫码连接，手机变遥控器</small></span></div>' +
            '<div class="h-card" data-f data-act="mic"><span class="h-ico">' + ICON.mic + '</span><span><b>语音搜索</b><small>按住遥控器语音键说话</small></span></div>' +
          '</div>' +
          '<div class="h-label"><span>书签</span><small>全部 12</small></div>' +
          '<div class="h-tiles">' + tiles + '</div>' +
        '</div>' +
        '<div class="sim-view v-browse" data-view="browse">' +
          '<div class="b-chrome"><i class="b-back"></i><span class="b-url">' + ICON.lock + '<span data-url></span></span><span class="b-tabs" data-tabs>1</span><span class="b-dots"><i></i><i></i><i></i></span></div>' +
          '<div class="b-viewport"><div class="b-page" data-page></div></div>' +
          '<div class="b-cursor" data-cursor>' + ICON.cursor + '</div>' +
        '</div>' +
        '<div class="sim-view v-player" data-view="player">' +
          '<div class="p-art"></div><div class="p-badge">已自动全屏 · ←→ 快进 · ↑↓ 音量</div><div class="p-play"></div>' +
          '<div class="p-ui"><div class="p-title" data-ptitle></div><div class="p-sub" data-psub></div><div class="p-bar"><i></i></div></div>' +
        '</div>' +
        '<div class="sim-overlay o-voice" data-ov="voice"><div class="ov-orb">' + ICON.mic + '</div><div class="ov-bars">' + bars + '</div><div class="ov-text" data-vtext></div><div class="ov-hint" data-vhint>正在聆听…</div></div>' +
        '<div class="sim-overlay o-pair" data-ov="pair"><div class="ov-qr">' + QR + '</div><div class="ov-pair-text"><b>用手机扫一扫</b><p>手机和电视连同一个 Wi-Fi，<br>扫码后，手机就是遥控器。</p><code>或在手机浏览器打开 192.168.1.23:8848</code><div class="ov-wait"><i></i><i></i><i></i><span data-pwait>等待手机连接</span></div></div></div>' +
        '<div class="sim-hud" data-hud><span>VOL</span><div class="vol-track"><i></i></div><span data-volv>40</span></div>' +
        '<div class="sim-toast" data-toast><i></i><span data-toast-t></span></div>' +
        '<div class="sim-ring" data-ring></div>' +
      '</div></div>';

    var q = function (s) { return screen.querySelector(s); };
    this.sim = q('.sim'); this.inner = q('.sim-inner');
    this.views = { home: q('.v-home'), browse: q('.v-browse'), player: q('.v-player') };
    this.ring = q('[data-ring]'); this.page = q('[data-page]'); this.cursor = q('[data-cursor]');
    this.urlEl = q('[data-url]'); this.tabsEl = q('[data-tabs]'); this.stext = q('[data-stext]'); this.sinput = q('.h-input');
    this.ov = { voice: q('[data-ov="voice"]'), pair: q('[data-ov="pair"]') };
    this.vtext = q('[data-vtext]'); this.vhint = q('[data-vhint]'); this.pwait = q('[data-pwait]');
    this.hud = q('[data-hud]'); this.volv = q('[data-volv]');
    this.toastEl = q('[data-toast]'); this.toastT = q('[data-toast-t]');
    this.ptitle = q('[data-ptitle]'); this.psub = q('[data-psub]');
    this.clock = q('[data-clock]');

    this.view = 'home'; this.stack = []; this.tabs = 1; this.vol = 40; this.on = true; this.overlay = null;
    this.timers = []; this.scroll = 0; this.link = null; this.vq = 0; this.tq = 0;
    this.tick();
    var self = this;
    setInterval(function () { self.tick(); }, 15000);
    this.focus(this.sinput, true);
  }
  TVSim.prototype = {
    u: function () { return this.screen.clientWidth / 100; },
    tick: function () { var d = new Date(); this.clock.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); },
    later: function (fn, ms) { var t = setTimeout(fn, ms); this.timers.push(t); return t; },
    clearTimers: function () { this.timers.forEach(clearTimeout); this.timers = []; clearInterval(this.lvT); },
    glow: function (c) { if (this.opts.onGlow) this.opts.onGlow(c); },

    /* --- 焦点（首页） --- */
    focus: function (el, instant) {
      if (!el) return;
      if (this.fEl) this.fEl.classList.remove('is-focus');
      this.fEl = el; el.classList.add('is-focus');
      this.placeRing(instant);
    },
    placeRing: function (instant) {
      var r = this.ring, el = this.fEl;
      if (!el || this.view !== 'home' || this.overlay) { r.classList.remove('on'); return; }
      var u = this.u(), o = offsetIn(el, this.views.home), s = 1 + Math.min(0.06, (u * 1.1) / Math.max(o.w, 1)), pad = u * 0.5;
      el.style.setProperty('--fs', s.toFixed(4));
      var W = o.w * s + pad * 2, H = o.h * s + pad * 2, X = o.x - (W - o.w) / 2, Y = o.y - (H - o.h) / 2;
      if (instant) r.style.transition = 'none';
      r.style.width = W + 'px'; r.style.height = H + 'px';
      r.style.transform = 'translate(' + X + 'px,' + Y + 'px)';
      var br = getComputedStyle(el).borderTopLeftRadius;
      r.style.borderRadius = br.indexOf('%') > -1 || parseFloat(br) * 2 >= o.h - 1 ? '999px' : (parseFloat(br) * s + pad) + 'px';
      this.ringXY = [X, Y];
      r.classList.add('on');
      if (instant) { void r.offsetWidth; r.style.transition = ''; }
    },
    bump: function (dir) {
      if (!this.ringXY || !this.ring.animate) return;
      var d = this.u() * 0.8, dx = dir === 'left' ? -d : dir === 'right' ? d : 0, dy = dir === 'up' ? -d : dir === 'down' ? d : 0;
      var b = 'translate(' + this.ringXY[0] + 'px,' + this.ringXY[1] + 'px)';
      var m = 'translate(' + (this.ringXY[0] + dx) + 'px,' + (this.ringXY[1] + dy) + 'px)';
      this.ring.animate([{ transform: b }, { transform: m }, { transform: b }], { duration: 260, easing: 'ease-out' });
    },

    /* --- 视图 --- */
    show: function (name) {
      var self = this;
      Object.keys(this.views).forEach(function (k) { self.views[k].classList.toggle('is-active', k === name); });
      this.view = name;
      if (name === 'home') { this.placeRing(); this.glow('rgba(255, 51, 85, 0.4)'); }
      else this.ring.classList.remove('on');
    },
    reset: function () {
      this.clearTimers(); this.closeOverlay(true); this.stack = [];
      if (!this.on) this.power();
      this.setSearchText('');
      this.show('home'); this.focus(this.sinput, true);
    },
    home: function () { this.clearTimers(); this.closeOverlay(true); this.stack = []; this.show('home'); },

    /* --- 按键入口 --- */
    press: function (key) {
      if (!this.on && key !== 'power') return;
      if (key === 'power') return this.power();
      if (key === 'volup' || key === 'voldown') return this.volume(key === 'volup' ? 10 : -10);
      if (key === 'home') return this.home();
      if (key === 'mic') return this.voice();
      if (this.overlay) { if (key === 'back') this.closeOverlay(); return; }
      if (key === 'back') return this.back();
      if (key === 'ok') return this.ok();
      this.move(key);
    },
    move: function (dir) {
      if (this.view === 'home') {
        var list = $$('[data-f]', this.views.home), n = pickNext(this.fEl, list, dir, this.views.home);
        if (n) this.focus(n); else this.bump(dir);
      } else if (this.view === 'browse') {
        var links = $$('[data-link]', this.page);
        if (!links.length) {
          if (dir === 'down' || dir === 'up') this.scrollBy(dir === 'down' ? 1 : -1);
          return;
        }
        var nx = this.link ? pickNext(this.link, links, dir, this.page) : links[0];
        if (nx) this.point(nx); else if (dir === 'down' || dir === 'up') this.scrollBy(dir === 'down' ? 1 : -1);
      } else if (this.view === 'player') {
        if (dir === 'left' || dir === 'right') this.stoast(dir === 'right' ? '快进 10 秒' : '快退 10 秒');
        else this.volume(dir === 'up' ? 10 : -10);
      }
    },
    ok: function () {
      if (this.view === 'home') {
        var act = this.fEl && this.fEl.getAttribute('data-act');
        this.press_(this.fEl);
        if (act === 'search') this.typeSearch(TYPE_Q[this.tq++ % TYPE_Q.length]);
        else if (act === 'mic') this.voice();
        else if (act === 'pair') this.openPair();
        else if (act === 'open') this.openSite(this.fEl.getAttribute('data-site'));
      } else if (this.view === 'browse') {
        this.click();
        var st = this.stack[this.stack.length - 1];
        if (this.link && st && st.kind === 'page') {
          var item = st.site.items[+this.link.getAttribute('data-link')], self = this;
          this.later(function () {
            if (st.site.type === 'grid') self.go({ kind: 'player', site: st.site, item: item });
            else self.go({ kind: 'article', site: st.site, item: item });
          }, 260);
        }
      } else if (this.view === 'player') {
        var paused = this.views.player.classList.toggle('paused');
        this.stoast(paused ? '已暂停' : '继续播放');
      }
    },
    press_: function (el) {
      if (!el || !el.animate) return;
      el.animate([{ transform: 'scale(1.06)' }, { transform: 'scale(0.98)' }, { transform: 'scale(1.06)' }], { duration: 240, easing: 'ease-out' });
    },
    back: function () {
      this.clearTimers();
      if (this.view === 'home') { this.bump('left'); return; }
      this.stack.pop();
      if (!this.stack.length) { this.show('home'); return; }
      this.render(this.stack[this.stack.length - 1], true);
    },

    /* --- 导航栈 --- */
    go: function (state) { this.clearTimers(); this.stack.push(state); this.render(state); },
    openSite: function (key, query) {
      var site = key === 'search' ? searchSite(query) : key === 'web' ? webSite(query) : SITES[key];
      if (!site) return;
      this.stack = [];
      this.tabs = Math.min(9, this.tabs + 1);
      this.go({ kind: 'page', site: site });
      this.tabsEl.textContent = this.tabs;
      this.tabsEl.classList.remove('bump'); void this.tabsEl.offsetWidth; this.tabsEl.classList.add('bump');
    },
    render: function (st, isBack) {
      var self = this, s = st.site;
      if (st.kind === 'player') {
        var h = st.item[2] || 200;
        this.views.player.style.setProperty('--pc1', 'hsl(' + h + ' 60% 36%)');
        this.views.player.style.setProperty('--pc2', 'hsl(' + (h + 40) + ' 50% 14%)');
        this.ptitle.textContent = st.item[0];
        this.psub.textContent = s.name + ' · ' + st.item[1];
        this.views.player.classList.remove('paused', 'is-active'); void this.views.player.offsetWidth;
        this.show('player');
        this.glow('hsla(' + h + ', 70%, 50%, 0.45)');
        return;
      }
      this.urlEl.textContent = s.domain;
      var html;
      if (st.kind === 'article') {
        var ws = [96, 88, 92, 70, 94, 84, 60];
        html = '<div class="pg-article" style="--c:' + s.color + '"><div class="meta">' + esc(s.domain) + '</div><h4>' + esc(st.item[0]) + '</h4><div class="meta">阅读约 3 分钟 · ↑↓ 滚动 · 返回键回到列表</div><div class="fig"></div>' +
          ws.map(function (w) { return '<div class="sk-l" style="width:' + w + '%"></div>'; }).join('') + '<div class="fig" style="height:calc(var(--u)*10)"></div>' +
          ws.slice(0, 4).map(function (w) { return '<div class="sk-l" style="width:' + w + '%"></div>'; }).join('') + '</div>';
      } else {
        var ad1 = '<div class="pg-ad" data-ad><span>广告</span>限时领取 648 元宝，点击立即下载！</div>';
        var ad2 = '<div class="pg-ad" data-ad><span>广告</span>你的电视内存不足，立即清理 ›</div>';
        var hero = '<div class="pg-hero" style="--c:' + s.color + '"><b>' + esc(s.name) + '</b><span>' + esc(s.tagline) + '</span></div>';
        if (s.type === 'grid') {
          html = hero + ad1 + '<div class="pg-grid">' + s.items.map(function (it, i) {
            return '<div class="pg-card" data-link="' + i + '"><div class="pg-thumb" style="--h:' + it[2] + '"><em>' + esc(it[3]) + '</em></div><p>' + esc(it[0]) + '</p><small>' + esc(it[1]) + '</small></div>';
          }).join('') + '</div>' + ad2;
        } else {
          var rows = s.items.map(function (it, i) { return '<div class="pg-row" data-link="' + i + '"><b>' + esc(it[0]) + '</b><small>' + esc(it[1]) + '</small></div>'; });
          html = hero + ad1 + rows.slice(0, 3).join('') + ad2 + rows.slice(3).join('');
        }
      }
      this.page.innerHTML = html;
      this.scroll = 0; this.page.style.transition = 'none'; this.page.style.transform = 'translateY(0)'; void this.page.offsetWidth; this.page.style.transition = '';
      this.link = null;
      this.views.browse.classList.remove('is-active'); void this.views.browse.offsetWidth;
      this.show('browse');
      this.glow(this.hexA(s.color, 0.42));
      var links = $$('[data-link]', this.page);
      if (links.length) {
        var prev = isBack && st.lastLink != null ? links[st.lastLink] : links[0];
        this.point(prev || links[0], true);
      } else {
        this.cursorAt(this.page.clientWidth * 0.62, this.u() * 22, true);
      }
      // 去广告：盖章 → 收起 → toast
      var ads = $$('[data-ad]', this.page);
      if (ads.length && !isBack) {
        ads.forEach(function (a, i) { self.later(function () { a.classList.add('blocked'); }, 520 + i * 160); });
        this.later(function () { ads.forEach(function (a) { a.classList.add('gone'); }); self.stoast('鸡仔已拦截 ' + ads.length + ' 个广告'); }, 1250);
        this.later(function () { if (self.link) self.point(self.link); }, 1850);
      } else if (ads.length) {
        ads.forEach(function (a) { a.classList.add('blocked', 'gone'); a.style.transition = 'none'; });
        if (this.link) this.point(this.link, true);
      }
    },
    hexA: function (hex, a) {
      var n = parseInt(hex.slice(1), 16);
      return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
    },

    /* --- 虚拟光标 --- */
    point: function (link, instant) {
      if (this.link) this.link.classList.remove('is-hover');
      this.link = link; link.classList.add('is-hover');
      var st = this.stack[this.stack.length - 1];
      if (st) st.lastLink = +link.getAttribute('data-link');
      var u = this.u(), o = offsetIn(link, this.page), vh = this.screen.clientHeight - u * 5.4, m = u * 2.4;
      if (o.y + o.h > this.scroll + vh - m) this.scroll = o.y + o.h - vh + m;
      if (o.y < this.scroll + m) this.scroll = Math.max(0, o.y - m);
      this.page.style.transform = 'translateY(' + (-this.scroll) + 'px)';
      this.cursorAt(o.x + o.w * 0.55, o.y + o.h * 0.55 - this.scroll, instant);
    },
    cursorAt: function (x, y, instant) {
      var u = this.u(), c = this.cursor, cw = u * 2.6;
      this.cxy = [x, y];
      if (instant) c.style.transition = 'none';
      c.style.transform = 'translate(' + (x - cw * 0.21) + 'px,' + (y + u * 5.4 - cw * 0.15) + 'px)';
      if (instant) { void c.offsetWidth; c.style.transition = ''; }
    },
    scrollBy: function (d) {
      var u = this.u(), max = Math.max(0, this.page.scrollHeight - (this.screen.clientHeight - u * 5.4));
      this.scroll = clamp(this.scroll + d * u * 12, 0, max);
      this.page.style.transform = 'translateY(' + (-this.scroll) + 'px)';
    },
    click: function () { var c = this.cursor; c.classList.remove('click'); void c.offsetWidth; c.classList.add('click'); },

    /* --- 叠层 --- */
    voice: function () {
      var self = this, q = VOICE_Q[this.vq++ % VOICE_Q.length];
      this.clearTimers(); this.closeOverlay(true);
      this.overlay = 'voice'; this.ov.voice.classList.add('is-open'); this.ring.classList.remove('on');
      this.vtext.textContent = ''; this.vhint.textContent = '正在聆听…';
      this.glow('rgba(255, 51, 85, 0.5)');
      var orb = this.ov.voice.querySelector('.ov-orb');
      var lv = this.lvT = setInterval(function () { orb.style.setProperty('--lvl', (0.94 + Math.random() * 0.2).toFixed(3)); }, 130);
      var i = 0;
      function type() {
        self.vtext.textContent = q.slice(0, ++i);
        if (i < q.length) self.later(type, 95);
        else {
          clearInterval(lv); orb.style.setProperty('--lvl', 1);
          self.vhint.textContent = '正在搜索…';
          self.later(function () { self.closeOverlay(true); self.openSite('search', q); }, 750);
        }
      }
      this.later(type, 900);
    },
    openPair: function () {
      this.clearTimers(); this.closeOverlay(true);
      this.overlay = 'pair'; this.ov.pair.classList.remove('is-paired'); this.ov.pair.classList.add('is-open'); this.ring.classList.remove('on');
      this.pwait.textContent = '等待手机连接';
    },
    setPaired: function () { this.ov.pair.classList.add('is-paired'); this.pwait.textContent = '已连接 · 我的手机'; },
    closeOverlay: function (silent) {
      var self = this;
      if (!this.overlay) return;
      Object.keys(this.ov).forEach(function (k) { self.ov[k].classList.remove('is-open'); });
      this.overlay = null;
      if (!silent) this.clearTimers();
      if (this.view === 'home') this.placeRing();
    },

    /* --- 搜索框打字 --- */
    setSearchText: function (t) {
      if (t) { this.stext.innerHTML = esc(t) + '<i class="caret"></i>'; this.sinput.classList.add('has-text'); }
      else { this.stext.textContent = '搜索或输入网址'; this.sinput.classList.remove('has-text'); }
    },
    typeSearch: function (t) {
      var self = this, i = 0;
      this.clearTimers();
      function step() {
        self.setSearchText(t.slice(0, ++i));
        if (i < t.length) self.later(step, 110);
        else self.later(function () { self.setSearchText(''); self.openSite('search', t); }, 650);
      }
      this.later(step, 200);
    },
    pushOpen: function (v) {
      v = String(v).trim(); if (!v) return;
      this.clearTimers(); this.closeOverlay(true);
      if (!this.on) this.power();
      var isUrl = /^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(v.replace(/^https?:\/\//, ''));
      if (isUrl) {
        var d = v.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase(), key = null;
        TILE_ORDER.forEach(function (k) { if (SITES[k].domain.indexOf('://') < 0 && (d === SITES[k].domain || d.indexOf(SITES[k].domain.replace(/^movie\./, '')) > -1)) key = k; });
        if (key) this.openSite(key); else this.openSite('web', d);
      } else this.openSite('search', v);
    },

    /* --- 电源 / 音量 / 提示 --- */
    power: function () {
      var self = this;
      this.on = !this.on;
      if (!this.on) {
        this.clearTimers(); this.closeOverlay(true);
        this.sim.classList.remove('is-booting'); this.sim.classList.add('is-off');
        if (this.opts.onPower) this.opts.onPower(false);
      } else {
        this.sim.classList.remove('is-off'); this.sim.classList.add('is-booting');
        this.stack = []; this.show('home');
        setTimeout(function () { self.sim.classList.remove('is-booting'); }, 950);
        if (this.opts.onPower) this.opts.onPower(true);
      }
    },
    volume: function (d) {
      var self = this;
      this.vol = clamp(this.vol + d, 0, 100);
      this.hud.querySelector('i').style.setProperty('--v', this.vol + '%');
      this.volv.textContent = this.vol;
      this.hud.classList.add('show');
      clearTimeout(this.hudT);
      this.hudT = setTimeout(function () { self.hud.classList.remove('show'); }, 1400);
    },
    stoast: function (t) {
      var self = this;
      this.toastT.textContent = t; this.toastEl.classList.add('show');
      clearTimeout(this.stT);
      this.stT = setTimeout(function () { self.toastEl.classList.remove('show'); }, 1700);
    },
    relayout: function () {
      if (this.view === 'home') this.placeRing(true);
      if (this.view === 'browse' && this.link) this.point(this.link, true);
    }
  };

  /* 物理按键反馈（遥控器 / 手机） */
  function pressVisual(scope, key) {
    if (!scope) return;
    var b = scope.querySelector('[data-key="' + key + '"]');
    if (b) { b.classList.add('is-pressed'); setTimeout(function () { b.classList.remove('is-pressed'); }, 170); }
    if (/^(up|down|left|right)$/.test(key)) {
      var pad = scope.querySelector('[data-dpad]');
      if (pad) { pad.classList.add('tilt-' + key); setTimeout(function () { pad.classList.remove('tilt-' + key); }, 170); }
    }
  }
  var KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', h: 'home', H: 'home', v: 'mic', V: 'mic', m: 'mic', '+': 'volup', '=': 'volup', '-': 'voldown', p: 'power', P: 'power' };

  /* ------------------------------------------------------------------
     启动
     ------------------------------------------------------------------ */
  function boot() {
    var body = document.body;

    /* 电视端访问：直接给下载按钮 */
    var ua = navigator.userAgent || '';
    if (/Android.*(\bTV\b|AFT|BRAVIA|MiTV|MIBOX|SHIELD|BOX)|GoogleTV|Chromecast|AndroidTV/i.test(ua)) {
      var bn = $('#tv-banner');
      if (bn) { bn.hidden = false; body.classList.add('has-tv-banner'); setTimeout(function () { var b = $('#tv-banner-dl'); if (b) b.focus(); }, 600); }
    }

    sizeScreens();

    /* ---------------- HERO 模拟器 ---------------- */
    var heroScreen = $('#hero-screen'), heroTv = $('#hero-tv'), heroRemote = $('#hero-remote'), stage = $('.stage');
    var hero = new TVSim(heroScreen, {
      onGlow: function (c) { heroTv.style.setProperty('--sim-glow', c); },
      onPower: function (on) { heroTv.classList.toggle('is-on', on); }
    });
    sims.push(hero);
    heroTv.classList.add('is-on');

    var SCRIPT = [['down', 900], ['down', 900], ['left', 900], ['ok', 3200], ['right', 900], ['down', 900], ['ok', 3600], ['back', 1300], ['back', 1400], ['up', 900], ['right', 900], ['ok', 4600], ['down', 900], ['ok', 2800], ['home', 1500], ['up', 900], ['left', 1800]];
    var auto = { on: false, i: 0, t: null }, heroVisible = true, userMode = false, idleT = null;
    function autoStep() {
      if (!auto.on) return;
      var s = SCRIPT[auto.i];
      pressVisual(heroRemote, s[0]); hero.press(s[0]);
      auto.i = (auto.i + 1) % SCRIPT.length;
      auto.t = setTimeout(autoStep, s[1]);
    }
    function autoStart() {
      if (reduced || auto.on || userMode || !heroVisible || document.hidden) return;
      auto.on = true; auto.i = 0; hero.reset();
      auto.t = setTimeout(autoStep, 1600);
    }
    function autoStop() { auto.on = false; clearTimeout(auto.t); }
    function engage() {
      if (!userMode) { autoStop(); hero.clearTimers(); }
      userMode = true; stage.classList.add('is-user');
      clearTimeout(idleT);
      idleT = setTimeout(function () { userMode = false; stage.classList.remove('is-user'); autoStart(); }, 16000);
    }
    function heroKey(k) { engage(); pressVisual(heroRemote, k); hero.press(k); }

    heroRemote.addEventListener('click', function (e) {
      var b = e.target.closest('[data-key]'); if (!b) return;
      engage(); pressVisual(heroRemote, b.getAttribute('data-key')); hero.press(b.getAttribute('data-key'));
    });
    heroScreen.addEventListener('pointerdown', function () { engage(); });
    heroScreen.addEventListener('click', function (e) {
      heroScreen.focus({ preventScroll: true });
      // 点屏幕上的元素 = 直接聚焦并确认
      var f = e.target.closest('[data-f]');
      if (f && hero.view === 'home' && !hero.overlay) { hero.focus(f); hero.ok(); return; }
      var l = e.target.closest('[data-link]');
      if (l && hero.view === 'browse') { hero.point(l); hero.ok(); }
    });
    var tryBtn = $('#hero-try');
    if (tryBtn) tryBtn.addEventListener('click', function () { setTimeout(function () { heroScreen.focus({ preventScroll: true }); engage(); }, 500); });

    /* ---------------- 手机遥控区：第二台电视 ---------------- */
    var duoScreen = $('#duo-screen'), duoWrap = $('.duo-tv'), phApp = $('#ph-app'), phPair = $('#ph-pair');
    var duo = new TVSim(duoScreen, { onGlow: function (c) { duoWrap.style.setProperty('--duo-glow', c.replace(/[\d.]+\)$/, '0.3)')); } });
    sims.push(duo);
    $('#ph-qr').innerHTML = QR;
    var paired = false;
    function runPairing() {
      if (paired) return; paired = true;
      duo.openPair();
      setTimeout(function () { phPair.classList.add('is-matched'); $('#ph-pair-text').textContent = '已识别 · 正在连接…'; }, reduced ? 0 : 1700);
      setTimeout(function () { duo.setPaired(); }, reduced ? 0 : 2300);
      setTimeout(function () { phPair.classList.add('is-done'); duo.closeOverlay(); }, reduced ? 0 : 3200);
    }
    function duoKey(k) { pressVisual(phApp, k); duo.press(k); }
    phApp.addEventListener('click', function (e) {
      var b = e.target.closest('[data-key]'); if (!b) return;
      duoKey(b.getAttribute('data-key'));
    });
    duoScreen.setAttribute('tabindex', '0');
    duoScreen.addEventListener('click', function (e) {
      var f = e.target.closest('[data-f]');
      if (f && duo.view === 'home' && !duo.overlay) { duo.focus(f); duo.ok(); return; }
      var l = e.target.closest('[data-link]');
      if (l && duo.view === 'browse') { duo.point(l); duo.ok(); }
    });

    var phInput = $('#ph-input'), phForm = $('#ph-push'), fly = $('#fly-card');
    phInput.addEventListener('input', function () {
      if (duo.view !== 'home' || duo.overlay) { duo.home(); }
      duo.focus(duo.sinput);
      duo.setSearchText(phInput.value);
    });
    function push(v) {
      v = (v || '').trim();
      if (!v) { phInput.focus(); if (phInput.animate) phInput.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
      var from = $('#ph-send').getBoundingClientRect(), to = duoScreen.getBoundingClientRect();
      fly.textContent = v;
      var done = function () { duo.setSearchText(''); duo.pushOpen(v); };
      if (fly.animate && !reduced) {
        var fx = from.left + from.width / 2, fy = from.top + from.height / 2, tx = to.left + to.width / 2, ty = to.top + to.height / 2;
        var mx = (fx + tx) / 2, my = Math.min(fy, ty) - 120;
        var a = fly.animate([
          { opacity: 0, transform: 'translate(' + fx + 'px,' + fy + 'px) translate(-50%,-50%) scale(0.6)' },
          { opacity: 1, transform: 'translate(' + fx + 'px,' + (fy - 30) + 'px) translate(-50%,-50%) scale(1)', offset: 0.15 },
          { opacity: 1, transform: 'translate(' + mx + 'px,' + my + 'px) translate(-50%,-50%) scale(1.05) rotate(-4deg)', offset: 0.55 },
          { opacity: 0, transform: 'translate(' + tx + 'px,' + ty + 'px) translate(-50%,-50%) scale(0.4)' }
        ], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' });
        a.onfinish = done;
      } else done();
      phInput.value = '';
    }
    phForm.addEventListener('submit', function (e) { e.preventDefault(); push(phInput.value); phInput.blur(); });
    $('#ph-sugs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-push]'); if (!b) return;
      phInput.value = b.getAttribute('data-push'); push(phInput.value);
    });

    /* 键盘：焦点在哪台电视，就控制哪台 */
    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target, k = KEYMAP[e.key];
      if (!k || (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
      if (t === heroScreen || heroRemote.contains(t)) {
        if (t !== heroScreen && (k === 'ok')) return; // 遥控器上按钮的回车交给 click
        e.preventDefault(); heroKey(k);
      } else if (t === duoScreen || phApp.contains(t)) {
        if (t !== duoScreen && k === 'ok') return;
        e.preventDefault(); duoKey(k);
      }
    });

    /* ---------------- 可见性：自动演示只在看得见时跑 ---------------- */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        heroVisible = es[0].isIntersecting;
        if (heroVisible) autoStart(); else autoStop();
      }, { threshold: 0.35 }).observe(heroScreen);
      new IntersectionObserver(function (es) { if (es[0].isIntersecting) runPairing(); }, { threshold: 0.45 }).observe(duoScreen);
    } else { runPairing(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) autoStop(); else autoStart(); });

    /* ---------------- 入场 ---------------- */
    requestAnimationFrame(function () { setTimeout(function () { body.classList.remove('is-loading'); body.classList.add('is-ready'); autoStart(); }, 60); });

    /* ---------------- 功能叙事 ---------------- */
    var storyScreen = $('#story-screen'), glowEl = $('#story-glow');
    var GLOW = { nav: 'rgba(70, 140, 255, 0.34)', tabs: 'rgba(0, 161, 214, 0.34)', voice: 'rgba(255, 51, 85, 0.4)', ads: 'rgba(45, 190, 108, 0.3)', audio: 'rgba(255, 166, 60, 0.34)', src: 'rgba(30, 160, 200, 0.3)' };
    var vb = $('.vc-bars');
    if (vb) { var h = ''; for (var i = 0; i < 30; i++) h += '<i style="animation-delay:' + (-Math.random()).toFixed(2) + 's;animation-duration:' + (0.4 + Math.random() * 0.5).toFixed(2) + 's"></i>'; vb.innerHTML = h; }
    var adCount = 1284, adEl = $('#ad-count'), adTimer = null;
    function adTick() {
      var n = 0;
      (function inc() { if (n++ < 3) { adCount++; adEl.textContent = adCount.toLocaleString('en-US'); setTimeout(inc, 140); } })();
    }
    function setScene(name) {
      $$('.scene', storyScreen).forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-scene') === name); });
      $$('.chapter').forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-scene') === name); });
      if (glowEl) glowEl.style.setProperty('--glow', GLOW[name]);
      clearInterval(adTimer); clearTimeout(adTimer);
      if (name === 'ads' && adEl) { adTimer = setTimeout(function () { adTick(); adTimer = setInterval(adTick, 6500); }, 2300); }
    }
    if ('IntersectionObserver' in window) {
      var chIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) setScene(e.target.getAttribute('data-scene')); });
      }, { rootMargin: '-48% 0px -48% 0px' });
      $$('.chapter').forEach(function (c) { chIO.observe(c); });
      // 屏幕离开视口时暂停场景动画
      new IntersectionObserver(function (es) { storyScreen.style.visibility = es[0].isIntersecting ? '' : 'hidden'; }, {}).observe($('.story-stage'));
    }
    $$('.chapter').forEach(function (c) { c.addEventListener('click', function () { setScene(c.getAttribute('data-scene')); }); });

    /* ---------------- 入夜文字 ---------------- */
    var dusk = $('#dusk'), duskText = $('#dusk-text'), chars = [];
    if (duskText) {
      var txt = duskText.textContent, accentFrom = txt.indexOf('那块大屏'), out = '';
      for (var c = 0; c < txt.length; c++) {
        var acc = c >= accentFrom && c < accentFrom + 4;
        out += '<span class="ch' + (acc ? ' accent' : '') + '">' + esc(txt[c]) + '</span>';
      }
      duskText.setAttribute('aria-label', txt);
      duskText.innerHTML = out;
      chars = $$('.ch', duskText);
      chars.forEach(function (s) { s.setAttribute('aria-hidden', 'true'); });
    }
    var duskStars = $('.dusk-stars');
    if (duskStars) {
      var sh = [], sw = Math.max(window.innerWidth, 1200), shh = Math.max(window.innerHeight, 800);
      for (var si = 0; si < 70; si++) {
        var sx = Math.round(Math.random() * sw), sy = Math.round(Math.pow(Math.random(), 1.6) * shh * 0.8), a = (0.25 + Math.random() * 0.6).toFixed(2);
        sh.push(sx + 'px ' + sy + 'px 0 ' + (Math.random() < 0.15 ? '1px' : '0') + ' rgba(255,255,255,' + a + ')');
      }
      duskStars.style.boxShadow = sh.join(',');
    }

    /* ---------------- 滚动：昼夜背景 / 导航 / 入夜文字 / 视差 ---------------- */
    var PAPER = [238, 234, 226], NIGHT = [10, 10, 13], DUSK = [170, 90, 76], BRIDGE = [112, 98, 94];
    var secs = $$('[data-bg]'), nav = $('#nav'), metaTheme = $('meta[name="theme-color"]'), storyStage = $('.story-stage');
    var heroCopy = $('.hero-copy'), lastY = window.scrollY, ticking = false, lastBg = '';
    function colOf(name) { return name === 'night' ? NIGHT : PAPER; }
    function mix(a, b, t) { return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]; }
    // 昼夜之间经过一段暖色黄昏，而不是灰色
    function path(a, b, t, m) {
      if (a === b) return a;
      m = m || DUSK;
      return t < 0.5 ? mix(a, m, smooth(t * 2)) : mix(m, b, smooth((t - 0.5) * 2));
    }
    function onScroll() {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight, mid = y + vh * 0.5, band = Math.min(vh * 0.22, 190), col = PAPER, duskT = 0;
      for (var i = 0; i < secs.length; i++) {
        var s = secs[i], top = s.offsetTop, bot = top + s.offsetHeight, spec = s.getAttribute('data-bg');
        if (mid < top || mid >= bot) continue;
        if (spec.indexOf('>') > -1) {
          var ab = spec.split('>'), t = clamp((mid - top - vh * 0.1) / (s.offsetHeight * 0.62), 0, 1);
          duskT = t; col = path(colOf(ab[0]), colOf(ab[1]), t);
        } else {
          col = colOf(spec);
          var nx = secs[i + 1], pv = secs[i - 1];
          if (nx && nx.getAttribute('data-bg').split('>')[0] !== spec && bot - mid < band) col = path(col, colOf(nx.getAttribute('data-bg').split('>')[0]), (1 - (bot - mid) / band) * 0.5, BRIDGE);
          if (pv && pv.getAttribute('data-bg').split('>').pop() !== spec && mid - top < band) col = path(colOf(pv.getAttribute('data-bg').split('>').pop()), col, 0.5 + ((mid - top) / band) * 0.5, BRIDGE);
        }
        break;
      }
      var bg = 'rgb(' + col.join(',') + ')';
      if (bg !== lastBg) {
        lastBg = bg;
        document.documentElement.style.setProperty('--bg', bg);
        var lum = (col[0] * 0.299 + col[1] * 0.587 + col[2] * 0.114) / 255;
        nav.classList.toggle('is-dark', lum < 0.5);
        if (metaTheme) metaTheme.setAttribute('content', bg);
      }
      // 入夜文字
      if (dusk && chars.length) {
        var p = clamp((y - dusk.offsetTop + vh * 0.35) / (dusk.offsetHeight - vh * 0.6), 0, 1), on = Math.floor(p * 1.12 * chars.length);
        for (var k = 0; k < chars.length; k++) chars[k].classList.toggle('on', k < on);
        dusk.classList.toggle('is-night', duskT > 0.42);
        var dk = mid < dusk.offsetTop ? 0 : mid >= dusk.offsetTop + dusk.offsetHeight ? 1 : duskT;
        dusk.style.setProperty('--dk', dk.toFixed(3));
        dusk.classList.toggle('is-deep', dk > 0.8);
        dusk.style.setProperty('--sun-o', (Math.min(1, dk * 3.2) * (1 - dk)).toFixed(3));
        dusk.style.setProperty('--star-o', clamp((dk - 0.55) * 2.4, 0, 1).toFixed(3));
      }
      // 导航：下滑隐藏，上滑出现
      if (!nav.classList.contains('is-open')) {
        if (y > 480 && y > lastY + 6) nav.classList.add('is-hidden');
        else if (y < lastY - 6 || y < 480) nav.classList.remove('is-hidden');
      }
      lastY = y;
      // 移动端：叙事电视吸顶时补齐上方背景
      if (storyStage && window.innerWidth <= 1020) {
        var st = storyStage.getBoundingClientRect().top, pin = parseFloat(getComputedStyle(storyStage).top) || 0;
        storyStage.classList.toggle('is-stuck', st <= pin + 1);
      }
      // hero 视差
      if (y < vh * 1.4 && body.classList.contains('is-ready') && !reduced) {
        var hp = clamp(y / vh, 0, 1);
        heroCopy.style.transform = 'translateY(' + (hp * 70).toFixed(1) + 'px)';
        heroCopy.style.opacity = (1 - hp * 1.3).toFixed(3);
        heroTv.style.transform = 'rotateX(' + (hp * 10).toFixed(2) + 'deg) scale(' + (1 - hp * 0.05).toFixed(4) + ')';
      }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    /* 当前所在分区高亮 */
    if ('IntersectionObserver' in window) {
      var links = {};
      $$('#nav-links a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
      var navIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var a = links[e.target.id]; if (!a) return;
          if (e.isIntersecting) { Object.keys(links).forEach(function (k) { links[k].classList.remove('is-current'); }); a.classList.add('is-current'); }
          else a.classList.remove('is-current');
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(links).forEach(function (id) { var el = document.getElementById(id); if (el) navIO.observe(el); });
    }

    /* 移动端菜单 */
    var tog = $('#nav-toggle');
    tog.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      tog.setAttribute('aria-expanded', open ? 'true' : 'false');
      tog.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    });
    $$('#nav-links a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('is-open'); tog.setAttribute('aria-expanded', 'false'); }); });

    /* ---------------- 入场显现 ---------------- */
    function group(sel, root) { $$(sel, root).forEach(function (el, i) { el.classList.add('reveal'); el.style.setProperty('--i', i % 6); }); }
    group('.sec-head h2'); group('.sec-head .sec-lede'); group('.more-list li'); group('.duo-steps li'); group('.spec'); group('.faq details'); group('.timeline li'); group('.log-head > *');
    $$('.compat, .duo, .tabs, .panes, .story-tv').forEach(function (el) { el.classList.add('reveal'); });
    $$('.steps li').forEach(function (li, i) { li.style.setProperty('--i', i); });
    var finTitle = $('.finale-title');
    if (finTitle) {
      var idx = 0;
      finTitle.innerHTML = finTitle.innerHTML.split('<br>').map(function (line) {
        return line.split('').map(function (ch) { return '<span class="fl" style="--i:' + (idx++) + '">' + ch + '</span>'; }).join('');
      }).join('<br>');
    }
    if ('IntersectionObserver' in window) {
      var rIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rIO.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      $$('.reveal, .steps, .finale').forEach(function (el) { rIO.observe(el); });
    } else {
      $$('.reveal, .steps, .finale').forEach(function (el) { el.classList.add('is-in'); });
    }

    /* ---------------- 参数数字滚动 ---------------- */
    var counted = false, table = $('.spec-table');
    function countUp() {
      if (counted) return; counted = true;
      $$('[data-count]', table).forEach(function (b) {
        var to = parseFloat(b.getAttribute('data-count')), dec = +(b.getAttribute('data-dec') || 0), from = to === 0 ? 88 : 0, t0 = null, dur = to === 0 ? 1500 : 1300;
        if (reduced) { b.textContent = to.toFixed(dec); return; }
        function f(ts) {
          if (!t0) t0 = ts;
          var p = clamp((ts - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
          b.textContent = lerp(from, to, e).toFixed(dec);
          if (p < 1) requestAnimationFrame(f);
        }
        requestAnimationFrame(f);
      });
    }
    if ('IntersectionObserver' in window && table) {
      new IntersectionObserver(function (es) { if (es[0].isIntersecting) countUp(); }, { threshold: 0.3 }).observe(table);
    }

    /* ---------------- 兼容性检查 ---------------- */
    var COMPAT = {
      atv: ['ok', '可以安装', '原生 Android TV，完美适配：遥控器方向键、语音键都能直接用。'],
      gtv: ['ok', '可以安装', 'Google TV 基于 Android TV。首次安装前，在「设置 → 系统 → 关于」连按版本号开启开发者模式，再允许未知来源。'],
      mi: ['ok', '可以安装', '小米 / 红米电视的 PatchWall 基于 Android，系统 7.0 及以上即可。安装前在「设置 → 账号与安全」里允许安装未知来源应用。'],
      cn: ['ok', '基本都能装', '这些品牌大多基于 Android 定制系统，7.0 及以上即可。个别机型限制第三方应用，可以换 U 盘方式试试。'],
      box: ['ok', '可以安装', '主流 Android 盒子都能装，推荐用短链 tv.xiaojj.pro/apk 或 U 盘方式。'],
      shield: ['ok', '完美运行', 'Shield 性能充裕，多标签页、4K 视频都很流畅。'],
      vidaa: ['no', '暂不支持', '海信 VIDAA 是自研系统，不能安装 APK。可以外接一个 Android 电视盒子来用。'],
      webos: ['no', '无法安装', 'LG webOS 不支持 Android 应用。外接一个 Android 盒子即可使用鸡仔浏览器。'],
      tizen: ['no', '无法安装', '三星 Tizen 不支持 Android 应用。外接 Android 盒子或 Google TV 设备即可。'],
      apple: ['no', '无法安装', 'Apple TV 运行 tvOS，不支持 APK 安装。']
    };
    var cRes = $('#compat-result');
    $$('.compat-opts [data-os]').forEach(function (b, i, all) {
      b.addEventListener('click', function () {
        all.forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        var r = COMPAT[b.getAttribute('data-os')];
        cRes.className = 'compat-result ' + r[0];
        void cRes.offsetWidth; cRes.classList.add('is-pop');
        $('#cr-title').textContent = r[1];
        $('#cr-text').textContent = r[2];
      });
    });

    /* ---------------- 安装方式 tabs ---------------- */
    var tabs = $$('.tabs [role="tab"]'), ind = $('.tabs-ind');
    function moveInd(t) { if (!ind || !t) return; ind.style.width = t.offsetWidth + 'px'; ind.style.transform = 'translateX(' + t.offsetLeft + 'px)'; }
    function selectTab(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      moveInd(t); if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectTab(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); selectTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true); }
      });
    });
    moveInd(tabs[0]);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveInd($('.tabs [aria-selected="true"]')); sizeScreens(); });

    /* ---------------- 复制 ---------------- */
    document.addEventListener('click', function (e) {
      var b = e.target.closest('.copy'); if (!b) return;
      var txt = b.getAttribute('data-copy');
      function ok() { b.classList.add('is-done'); var o = b.textContent; b.textContent = '已复制'; toast('已复制：' + txt); setTimeout(function () { b.classList.remove('is-done'); b.textContent = o; }, 1600); }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, fallback); else fallback();
      function fallback() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (er) { toast('复制失败，请手动选择'); } ta.remove(); }
    });

    /* ---------------- FAQ 平滑展开 ---------------- */
    $$('.faq details').forEach(function (d) {
      var sum = $('summary', d), ans = $('.faq-a', d), anim = null;
      sum.addEventListener('click', function (e) {
        if (reduced || !ans.animate) return;
        e.preventDefault();
        if (anim) anim.cancel();
        if (d.open) {
          anim = ans.animate([{ height: ans.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)' });
          anim.onfinish = function () { d.open = false; anim = null; };
        } else {
          d.open = true;
          var h = ans.offsetHeight;
          anim = ans.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
          anim.onfinish = function () { anim = null; };
        }
      });
    });

    /* ---------------- 磁吸按钮 / 结尾光晕 ---------------- */
    if (finePointer && !reduced) {
      $$('.magnetic').forEach(function (b) {
        b.addEventListener('pointermove', function (e) {
          var r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          b.style.transform = 'translate(' + (dx * 0.18).toFixed(1) + 'px,' + (dy * 0.3).toFixed(1) + 'px)';
        });
        b.addEventListener('pointerleave', function () { b.style.transform = ''; });
      });
      var fin = $('#download'), fg = $('#finale-glow');
      fin.addEventListener('pointermove', function (e) {
        var r = fin.getBoundingClientRect();
        fg.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(0) + 'px,' + ((e.clientY - r.top - r.height * 0.4) * 0.25).toFixed(0) + 'px)';
      });
      // hero 舞台随鼠标微倾
      stage.addEventListener('pointermove', function (e) {
        if (window.scrollY > 40) return;
        var r = stage.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        heroTv.style.transform = 'rotateY(' + (nx * 4).toFixed(2) + 'deg) rotateX(' + (-ny * 3).toFixed(2) + 'deg)';
      });
      stage.addEventListener('pointerleave', function () { if (window.scrollY <= 40) heroTv.style.transform = ''; });
    }

    /* ---------------- 线上数据：安装包大小 / 构建时间 / 提交记录 ---------------- */
    if (window.fetch) {
      fetch(REPO_API + '/releases/tags/latest').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.assets) return;
        var a = d.assets.filter(function (x) { return /\.apk$/.test(x.name); })[0]; if (!a) return;
        var mb = (a.size / 1e6).toFixed(1);
        $$('[data-apk-size]').forEach(function (el) { el.textContent = mb + ' MB'; });
        $$('[data-apk-mb]').forEach(function (el) { el.setAttribute('data-count', mb); if (counted) el.textContent = mb; });
        var built = $('#log-built'); if (built && a.updated_at) built.textContent = a.updated_at.slice(0, 10);
      }).catch(function () {});
      fetch(REPO_API + '/commits?per_page=20').then(function (r) { return r.ok ? r.json() : null; }).then(function (list) {
        if (!list || !list.length) return;
        var rows = list.map(function (c) { return [c.commit.author.date.slice(0, 10), c.commit.message.split('\n')[0]]; })
          .filter(function (r) { return !/^(修|补|删|fix|chore|merge)/i.test(r[1]) && !/mockup|\.py|workflow|gradle|依赖|编译|权限|wrapper/i.test(r[1]) && r[1].length > 6; })
          .map(function (r) { return [r[0], r[1].replace(/^第[一二三四五六七八九十]+期[:：]\s*/, '').replace(/方向\s*[A-Z]\s*/, '')]; }).slice(0, 5);
        if (rows.length < 3) return;
        var tl = $('#timeline');
        tl.innerHTML = rows.map(function (r, i) { return '<li class="reveal is-in" style="--i:' + i + '"><time>' + esc(r[0]) + '</time><span>' + esc(r[1]) + '</span></li>'; }).join('');
      }).catch(function () {});
    }

    /* ---------------- 尺寸变化 ---------------- */
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { sizeScreens(); moveInd($('.tabs [aria-selected="true"]')); });
      $$('.screen').forEach(function (s) { ro.observe(s); });
    } else {
      window.addEventListener('resize', sizeScreens);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
