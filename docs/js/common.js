/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07
   功能：公共脚本——接口请求、登录态、提示、底部导航、迷你播放条与全屏播放器、工具函数
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  // 后端地址：留空表示同源 /api；线上静态站可在 mock.js 中把 window.WANGYE_API_BASE 设为公网后端地址
  var WANGYE_API_BASE = String(window.WANGYE_API_BASE || '').replace(/\/+$/, '');
  var WANGYE_API = WANGYE_API_BASE + '/api';

  // 夜间模式：尽早应用已保存的主题，避免刷新时闪白
  try {
    if (localStorage.getItem('wangye_theme') === 'dark') {
      document.documentElement.setAttribute('data-wangye-theme', 'dark');
    }
  } catch (e) { /* 隐私模式下忽略 */ }

  // 数据版本升级：清理旧示例数据，避免旧歌名残留在本机播放与搜索记录中
  try {
    if (localStorage.getItem('wangye_data_version') !== '2') {
      ['wangye_now', 'wangye_queue', 'wangye_now_index', 'wangye_recent', 'wangye_search_history'].forEach(function (k) {
        localStorage.removeItem(k);
      });
      localStorage.setItem('wangye_data_version', '2');
    }
  } catch (e) { /* 隐私模式下忽略 */ }

  // ---------- 登录态 ----------
  function wangye_getToken() {
    return localStorage.getItem('wangye_token') || '';
  }
  function wangye_getUser() {
    try {
      return JSON.parse(localStorage.getItem('wangye_user') || 'null');
    } catch (e) {
      return null;
    }
  }
  function wangye_setAuth(token, user) {
    localStorage.setItem('wangye_token', token);
    localStorage.setItem('wangye_user', JSON.stringify(user || {}));
  }
  function wangye_clearAuth() {
    localStorage.removeItem('wangye_token');
    localStorage.removeItem('wangye_user');
  }

  // ---------- 统一请求 ----------
  function wangye_request(path, options) {
    options = options || {};
    var wangye_headers = { 'Content-Type': 'application/json' };
    var wangye_token = wangye_getToken();
    if (wangye_token) wangye_headers.Authorization = 'Bearer ' + wangye_token;
    var wangye_task;
    if (!WANGYE_API_BASE && typeof window.wangyeMockRequest === 'function') {
      // GitHub Pages 静态演示版：交给浏览器内的模拟接口
      wangye_task = window.wangyeMockRequest(path, options);
    } else {
      wangye_task = fetch(WANGYE_API + path, {
        method: options.method || 'GET',
        headers: wangye_headers,
        body: options.body ? JSON.stringify(options.body) : undefined
      }).then(function (res) {
        return res.json().catch(function () {
          return { code: res.status, message: '响应解析失败', data: null };
        });
      });
    }
    return wangye_task.then(function (json) {
      if (json.code === 401) {
        wangye_clearAuth();
        if (options.redirect !== false) {
          var wangye_back = encodeURIComponent(location.pathname + location.search);
          location.href = 'login.html?back=' + wangye_back;
        }
      }
      return json;
    }).catch(function () {
      return {
        code: -1,
        message: (!WANGYE_API_BASE && typeof window.wangyeMockRequest === 'function') ? '静态数据加载失败，请刷新重试' : '网络异常，请确认后端已启动',
        data: null
      };
    });
  }

  // ---------- 提示 ----------
  var wangye_toastTimer = null;
  function wangye_toast(msg) {
    var wangye_el = document.querySelector('.wangye_toast');
    if (!wangye_el) {
      wangye_el = document.createElement('div');
      wangye_el.className = 'wangye_toast';
      document.body.appendChild(wangye_el);
    }
    wangye_el.textContent = msg;
    wangye_el.classList.add('is_show');
    clearTimeout(wangye_toastTimer);
    wangye_toastTimer = setTimeout(function () {
      wangye_el.classList.remove('is_show');
    }, 1800);
  }

  // ---------- 工具 ----------
  function wangye_escape(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function wangye_param(name) {
    return new URLSearchParams(location.search).get(name);
  }
  function wangye_seconds(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  // ---------- 图标（内联 SVG，全部本地） ----------
  var wangye_icons = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/></svg>',
    discover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="6.8" height="6.8" rx="1.6"/><rect x="13.2" y="4" width="6.8" height="6.8" rx="1.6"/><rect x="4" y="13.2" width="6.8" height="6.8" rx="1.6"/><rect x="13.2" y="13.2" width="6.8" height="6.8" rx="1.6"/></svg>',
    radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M8.8 8.8a4.5 4.5 0 0 0 0 6.4M15.2 8.8a4.5 4.5 0 0 1 0 6.4M5.8 5.8a8.8 8.8 0 0 0 0 12.4M18.2 5.8a8.8 8.8 0 0 1 0 12.4"/></svg>',
    library: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3.4"/><path d="M10 16.2V8.8l5-1.1v6.6"/><circle cx="8.9" cy="16.2" r="1.2"/><circle cx="13.9" cy="14.4" r="1.2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.4" r="3.4"/><path d="M5 20c.6-3.4 3.4-5.4 7-5.4s6.4 2 7 5.4"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 17.5V7l9-2v10.5"/><circle cx="6.6" cy="17.7" r="2.4"/><circle cx="15.6" cy="15.5" r="2.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.3A8.4 8.4 0 1 1 9.7 4 6.6 6.6 0 0 0 20 14.3z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.6-7-9.4A4.1 4.1 0 0 1 12 7.6 4.1 4.1 0 0 1 19 10.6C19 15.4 12 20 12 20z"/></svg>',
    heartFull: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20s-7-4.6-7-9.4A4.1 4.1 0 0 1 12 7.6 4.1 4.1 0 0 1 19 10.6C19 15.4 12 20 12 20z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12 4.5 2.35 4.9 5.15.7-3.8 3.6.95 5.3L12 16.4l-4.65 2.6.95-5.3-3.8-3.6 5.15-.7z"/></svg>',
    starFull: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 4.5 2.35 4.9 5.15.7-3.8 3.6.95 5.3L12 16.4l-4.65 2.6.95-5.3-3.8-3.6 5.15-.7z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5 8 12l7 7"/></svg>',
    chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 5 7 7-7 7"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1"/><rect x="13.4" y="5" width="3.6" height="14" rx="1"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2.2v14H6zM20 5.6v12.8L9.6 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.8 5H18v14h-2.2zM4 5.6v12.8L14.4 12z"/></svg>',
    speakerLow: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9z"/></svg>',
    speakerHigh: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M15.6 8.6a4.8 4.8 0 0 1 0 6.8M18.2 6.2a8.2 8.2 0 0 1 0 11.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    lyrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v6a1.5 1.5 0 0 1-1.5 1.5H9.5L5 18v-3.5A1.5 1.5 0 0 1 3.5 13V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M7.5 9.5h9M7.5 12h5.5"/></svg>',
    airplay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="5" width="17" height="11" rx="2"/><path d="m12 11.5 4.2 6.5H7.8z" fill="currentColor" stroke="none"/></svg>',
    queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6h14M4 11h14M4 16h8"/><path d="M20.5 13.5a3.6 3.6 0 0 1-6.1 2.6M20.5 19.5v-3.2h-3.2" stroke-linecap="round"/></svg>',
    spatial: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M7.6 7.6a6.2 6.2 0 0 0 0 8.8M16.4 7.6a6.2 6.2 0 0 1 0 8.8"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4a3 3 0 0 1 3 3v4a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3z"/><path d="M6.5 11a5.5 5.5 0 0 0 11 0M12 16.5V20"/></svg>',
    album: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="5" width="14" height="14" rx="2.5"/><circle cx="12" cy="12" r="3.6"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v7M8.8 12.4 12 15.6l3.2-3.2"/></svg>'
  };

  // ---------- 骨架屏 ----------
  function wangye_skeletonCards(n) {
    var wangye_html = '';
    for (var i = 0; i < n; i++) {
      wangye_html += '<div class="wangye_skel_card"><div class="wangye_skel wangye_skel_card_cover"></div>' +
        '<div class="wangye_skel wangye_skel_line"></div>' +
        '<div class="wangye_skel wangye_skel_line wangye_skel_line--short"></div></div>';
    }
    return '<div class="wangye_skel_grid">' + wangye_html + '</div>';
  }
  function wangye_skeletonRows(n) {
    var wangye_html = '';
    for (var i = 0; i < n; i++) {
      wangye_html += '<div class="wangye_skel_row"><div class="wangye_skel wangye_skel_row_cover"></div>' +
        '<div class="wangye_skel_row_body"><div class="wangye_skel wangye_skel_line"></div>' +
        '<div class="wangye_skel wangye_skel_line wangye_skel_line--short"></div></div></div>';
    }
    return wangye_html;
  }

  // ---------- 迷你播放条 + 全屏播放器 ----------
  var wangye_playerPlaying = true;
  var wangye_fpEl = null;
  var wangye_fpElapsed = 0;
  var wangye_fpTicker = null;
  var wangye_volume = 70;
  try { wangye_volume = Number(localStorage.getItem('wangye_volume') || 70) || 70; } catch (e) { wangye_volume = 70; }

  // 歌词库：收录部分曲目的歌词片段，其余曲目显示“暂无歌词”
  var wangye_lyricsMap = {
    '晴天': [
      '故事的小黄花',
      '从出生那年就飘着',
      '童年的荡秋千',
      '随记忆一直晃到现在',
      '吹着前奏望着天空',
      '我想起花瓣试着掉落',
      '为你翘课的那一天',
      '花落的那一天',
      '教室的那一间',
      '我怎么看不见',
      '消失的下雨天',
      '我好想再淋一遍',
      '没想到失去的勇气我还留着',
      '好想再问一遍',
      '你会等待还是离开',
      '刮风这天我试过握着你手',
      '但偏偏雨渐渐大到我看你不见',
      '还要多久我才能在你身边',
      '等到放晴的那天也许我会比较好一点'
    ],
    '以父之名': [
      '微凉的晨露沾湿黑礼服',
      '石板路有雾父在低诉',
      '无奈的觉悟只能更残酷',
      '一切都为了通往圣堂的路',
      '吹不散的雾隐没了意图',
      '谁轻柔踱步停住',
      '还来不及哭穿过的子弹就带走温度',
      '我们每个人都有罪',
      '犯着不同的罪',
      '我能决定谁对',
      '谁又该要沉睡',
      '争论不能解决',
      '在永无止境的夜',
      '关掉你的嘴',
      '唯一的恩惠'
    ],
    '浮夸': [
      '有人问我我就会讲',
      '但是无人来',
      '我期待到无奈',
      '有话要讲得不到装载',
      '我的心情犹像樽盖等被揭开',
      '咀巴却在养青苔',
      '人潮内愈文静',
      '愈变得不受理睬',
      '自己要搞出意外',
      '像突然地高歌',
      '任何地方也像开四面台',
      '着最闪的衫',
      '扮十分感慨',
      '有人来拍照要记住插袋'
    ],
    '多远都要在一起': [
      '爱能克服远距离',
      '多远都要在一起',
      '你已经不再存在我世界里',
      '请不要离开我的回忆',
      '想你说爱我的语气',
      '想你望着我的眼睛',
      '不想忘记每一刻',
      '用思念让我们一直前进',
      '想象你失落的唇印',
      '想象你失约的旅行',
      '想象你离开的一刻',
      '如果我有留下你的勇气'
    ],
    'Anti-Hero': [
      "I have this thing where I get older, but just never wiser",
      "Midnights become my afternoons",
      "When my depression works the graveyard shift",
      "All of the people I've ghosted stand there in the room",
      "I should not be left to my own devices",
      "They come with prices and vices",
      "I end up in crisis",
      "Tale as old as time",
      "I wake up screaming from dreaming",
      "One day I'll watch as you're leaving",
      "Cause you got tired of my scheming",
      "For the last time",
      "It's me, hi, I'm the problem, it's me",
      "At tea time, everybody agrees"
    ],
    'Starboy': [
      "I'm tryna put you in the worst mood, ah",
      "P1 cleaner than your church shoes, ah",
      "Milli point two just to hurt you, ah",
      "All red Lamb' just to tease you, ah",
      "None of these toys on lease too, ah",
      "Made your whole year in a week too, yeah",
      "Main bitch out your league too, ah",
      "Side bitch out of your league too, ah",
      "House so empty, need a centerpiece",
      "Twenty racks a table cut from ebony",
      "Cut that ivory into skinny pieces",
      "Then she clean it with her face, man, I love my baby"
    ]
  };
  var wangye_lyricsTimes = [];
  var wangye_lyricsKey = '';
  var wangye_lyricsActive = -1;
  var wangye_lyricsFollow = true;
  var wangye_lyricsResumeTimer = null;

  // 其余曲目使用原创歌词示意，保证每首歌都有可滚动的歌词
  var wangye_lyricPool = [
    '前奏在夜色里慢慢铺开', '把没说完的话写进旋律', '街灯一盏一盏亮起来', '风把回忆吹回耳边',
    '心跳跟着鼓点向前', '在副歌里找回勇气', '城市安静得只剩呼吸', '让这一刻停在歌里',
    '我们都在寻找答案', '把遗憾唱成温柔', '总有一天会再相见', '旋律落下又轻轻升起',
    '穿过人海听见你的声音', '把故事留给下一段和弦', '时间在音符之间慢下来', '愿这首歌陪你到天亮',
    '所有情绪都有出口', '再远的路也有回声'
  ];

  function wangye_makeLyrics(track) {
    var wangye_title = track.title || '未命名';
    var wangye_text = wangye_title + (track.artist || '');
    var wangye_seed = 0;
    for (var i = 0; i < wangye_text.length; i++) wangye_seed += wangye_text.charCodeAt(i);
    var wangye_lines = ['《' + wangye_title + '》', (track.artist || '') + ' · 歌词示意'];
    for (var k = 0; k < 10; k++) {
      wangye_lines.push(wangye_lyricPool[(wangye_seed + k * 5) % wangye_lyricPool.length]);
    }
    return wangye_lines;
  }

  function wangye_getNow() {
    try {
      return JSON.parse(localStorage.getItem('wangye_now') || 'null');
    } catch (e) {
      return null;
    }
  }
  function wangye_getQueue() {
    try {
      var wangye_q = JSON.parse(localStorage.getItem('wangye_queue') || '[]');
      if (!wangye_q.length) {
        var wangye_now = wangye_getNow();
        if (wangye_now) return [wangye_now];
      }
      return wangye_q;
    } catch (e) {
      return [];
    }
  }
  function wangye_getQueueIndex() {
    var wangye_i = parseInt(localStorage.getItem('wangye_now_index') || '0', 10);
    return isNaN(wangye_i) ? 0 : wangye_i;
  }
  function wangye_currentTrack() {
    var wangye_q = wangye_getQueue();
    return wangye_q[wangye_getQueueIndex()] || wangye_getNow();
  }
  function wangye_trackDuration(track) {
    return (track && track.duration) || 210;
  }
  function wangye_paintRange(input, pct) {
    input.style.background = 'linear-gradient(to right,#fff 0%,#fff ' + pct + '%,rgba(255,255,255,.28) ' + pct + '%,rgba(255,255,255,.28) 100%)';
  }

  function wangye_paintPlayer() {
    var wangye_btn = document.querySelector('[data-wangye-player-toggle]');
    if (!wangye_btn) return;
    var wangye_paused = !wangye_playerPlaying || !wangye_currentTrack();
    wangye_btn.innerHTML = wangye_paused ? wangye_icons.play : wangye_icons.pause;
    wangye_btn.setAttribute('aria-label', wangye_paused ? '播放' : '暂停');
  }

  function wangye_fillPlayer(el, track) {
    var wangye_cover = el.querySelector('[data-wangye-player-cover]');
    if (track) {
      wangye_cover.innerHTML = '<img src="' + track.cover + '" alt="' + wangye_escape(track.title) + '">';
      el.querySelector('[data-wangye-player-title]').textContent = track.title;
      el.querySelector('[data-wangye-player-sub]').textContent = track.artist || '';
    } else {
      wangye_cover.innerHTML = wangye_icons.note;
      el.querySelector('[data-wangye-player-title]').textContent = '未在播放';
      el.querySelector('[data-wangye-player-sub]').textContent = '选择一首歌开始播放';
    }
    wangye_paintPlayer();
  }

  function wangye_mountPlayer() {
    if (document.querySelector('.wangye_player')) return;
    // 只有带底部导航的前台页面才显示播放条
    if (!document.querySelector('.wangye_tabbar')) return;
    var wangye_el = document.createElement('div');
    wangye_el.className = 'wangye_player';
    wangye_el.setAttribute('role', 'region');
    wangye_el.setAttribute('aria-label', '当前播放，点击展开播放器');
    wangye_el.innerHTML =
      '<div class="wangye_player_cover" data-wangye-player-cover></div>' +
      '<div class="wangye_player_body" data-wangye-player-open><div class="wangye_player_title" data-wangye-player-title></div>' +
      '<div class="wangye_player_sub" data-wangye-player-sub></div></div>' +
      '<button class="wangye_player_btn" type="button" data-wangye-player-toggle aria-label="暂停">' + wangye_icons.pause + '</button>' +
      '<button class="wangye_player_btn" type="button" data-wangye-player-next aria-label="下一首">' + wangye_icons.next + '</button>';
    document.body.appendChild(wangye_el);
    document.body.classList.add('wangye_has_player');
    wangye_fillPlayer(wangye_el, wangye_currentTrack());
    wangye_el.querySelector('[data-wangye-player-open]').addEventListener('click', function () {
      if (!wangye_currentTrack()) { wangye_toast('还没有播放的歌曲'); return; }
      wangye_openFullPlayer();
    });
    wangye_el.querySelector('[data-wangye-player-toggle]').addEventListener('click', function () {
      if (!wangye_currentTrack()) { wangye_toast('还没有播放的歌曲'); return; }
      wangye_playerPlaying = !wangye_playerPlaying;
      wangye_paintPlayer();
      wangye_paintFull();
      wangye_toast(wangye_playerPlaying ? '正在播放' : '已暂停');
    });
    wangye_el.querySelector('[data-wangye-player-next]').addEventListener('click', function () {
      if (wangye_getQueue().length < 2) { wangye_toast('队列中只有一首歌曲'); return; }
      wangye_fpPlayIndex(wangye_getQueueIndex() + 1);
    });
    requestAnimationFrame(function () { wangye_el.classList.add('is_show'); });
  }

  function wangye_setNow(track, queue) {
    var wangye_q = (queue && queue.length) ? queue.slice() : [track];
    var wangye_idx = 0;
    for (var i = 0; i < wangye_q.length; i++) {
      if (wangye_q[i].id === track.id && wangye_q[i].title === track.title) { wangye_idx = i; break; }
    }
    localStorage.setItem('wangye_queue', JSON.stringify(wangye_q));
    localStorage.setItem('wangye_now_index', String(wangye_idx));
    localStorage.setItem('wangye_now', JSON.stringify(wangye_q[wangye_idx]));
    wangye_playerPlaying = true;
    wangye_fpElapsed = 0;
    var wangye_el = document.querySelector('.wangye_player');
    if (wangye_el) {
      wangye_fillPlayer(wangye_el, wangye_q[wangye_idx]);
      wangye_el.classList.add('is_show');
      document.body.classList.add('wangye_has_player');
    } else {
      wangye_mountPlayer();
    }
    if (wangye_fpEl && wangye_fpEl.classList.contains('is_show')) {
      wangye_paintFull();
      wangye_fpStartTicker();
    }
  }

  // ----- 全屏播放器 -----
  function wangye_buildFullPlayer() {
    var wangye_el = document.createElement('div');
    wangye_el.className = 'wangye_fp';
    wangye_el.setAttribute('role', 'dialog');
    wangye_el.setAttribute('aria-label', '播放器');
    wangye_el.innerHTML =
      '<div class="wangye_fp_bg" data-wangye-fp-bg></div>' +
      '<div class="wangye_fp_shell">' +
        '<button class="wangye_fp_handle" type="button" data-wangye-fp-close aria-label="收起播放器"></button>' +
        '<div class="wangye_fp_art" data-wangye-fp-art></div>' +
        '<div class="wangye_fp_info">' +
          '<div class="wangye_fp_titlerow"><div class="wangye_fp_thumb" data-wangye-fp-thumb></div><div class="wangye_fp_title" data-wangye-fp-title></div>' +
            '<div class="wangye_fp_tools">' +
              '<button type="button" data-wangye-fp-star aria-label="收藏">' + wangye_icons.star + '</button>' +
              '<button type="button" data-wangye-fp-more aria-label="更多">' + wangye_icons.more + '</button>' +
            '</div></div>' +
          '<div class="wangye_fp_artist" data-wangye-fp-artist></div></div>' +
        '<div class="wangye_fp_lyrics" data-wangye-fp-lyricspanel><span class="wangye_fp_lyric_tag" data-wangye-fp-lyrictag>歌词示意</span><div class="wangye_fp_lyrics_list" data-wangye-fp-lyricslist></div></div>' +
        '<div class="wangye_fp_progress">' +
          '<input class="wangye_fp_range" type="range" min="0" max="100" value="0" data-wangye-fp-progress aria-label="播放进度">' +
          '<div class="wangye_fp_times"><span data-wangye-fp-cur>0:00</span><span data-wangye-fp-dur>-0:00</span></div></div>' +
        '<div class="wangye_fp_controls">' +
          '<button class="wangye_fp_ctrl" type="button" data-wangye-fp-prev aria-label="上一首">' + wangye_icons.prev + '</button>' +
          '<button class="wangye_fp_ctrl wangye_fp_ctrl--play" type="button" data-wangye-fp-toggle aria-label="暂停">' + wangye_icons.pause + '</button>' +
          '<button class="wangye_fp_ctrl" type="button" data-wangye-fp-next aria-label="下一首">' + wangye_icons.next + '</button></div>' +
        '<div class="wangye_fp_volume"><span>' + wangye_icons.speakerLow + '</span>' +
          '<input class="wangye_fp_range" type="range" min="0" max="100" value="70" data-wangye-fp-volume aria-label="音量">' +
          '<span>' + wangye_icons.speakerHigh + '</span></div>' +
        '<div class="wangye_fp_bottom">' +
          '<button type="button" data-wangye-fp-lyrics aria-label="歌词" aria-pressed="false">' + wangye_icons.lyrics + '</button>' +
          '<button type="button" data-wangye-fp-airplay aria-label="隔空播放">' + wangye_icons.airplay + '</button>' +
          '<button type="button" data-wangye-fp-queue aria-label="播放队列">' + wangye_icons.queue + '</button></div>' +
      '</div>' +
      '<div class="wangye_fp_queue" data-wangye-fp-queuepanel>' +
        '<div class="wangye_fp_queue_head"><span>播放队列</span>' +
          '<button type="button" data-wangye-fp-queueclose aria-label="收起队列">' + wangye_icons.close + '</button></div>' +
        '<div class="wangye_fp_queue_list" data-wangye-fp-queuelist></div></div>';
    document.body.appendChild(wangye_el);

    var wangye_progress = wangye_el.querySelector('[data-wangye-fp-progress]');
    var wangye_volumeInput = wangye_el.querySelector('[data-wangye-fp-volume]');
    var wangye_panel = wangye_el.querySelector('[data-wangye-fp-queuepanel]');

    wangye_el.querySelector('[data-wangye-fp-close]').addEventListener('click', wangye_closeFullPlayer);
    wangye_el.querySelector('[data-wangye-fp-bg]').addEventListener('click', wangye_closeFullPlayer);
    wangye_el.querySelector('[data-wangye-fp-star]').addEventListener('click', wangye_toggleLike);
    wangye_el.querySelector('[data-wangye-fp-more]').addEventListener('click', function () {
      wangye_toast('更多操作（演示）');
    });
    wangye_el.querySelector('[data-wangye-fp-toggle]').addEventListener('click', function () {
      wangye_playerPlaying = !wangye_playerPlaying;
      wangye_paintPlayer();
      wangye_paintFull();
    });
    wangye_el.querySelector('[data-wangye-fp-prev]').addEventListener('click', function () {
      if (wangye_fpElapsed > 3) {
        wangye_fpElapsed = 0;
        wangye_paintFullProgress();
      } else {
        wangye_fpPlayIndex(wangye_getQueueIndex() - 1);
      }
    });
    wangye_el.querySelector('[data-wangye-fp-next]').addEventListener('click', function () {
      wangye_fpPlayIndex(wangye_getQueueIndex() + 1);
    });
    wangye_progress.addEventListener('input', function () {
      var wangye_track = wangye_currentTrack();
      wangye_fpElapsed = Math.round(Number(wangye_progress.value) / 100 * wangye_trackDuration(wangye_track));
      wangye_paintFullProgress();
      wangye_syncLyrics();
    });
    wangye_volumeInput.addEventListener('input', function () {
      wangye_volume = Number(wangye_volumeInput.value);
      localStorage.setItem('wangye_volume', String(wangye_volume));
      wangye_paintRange(wangye_volumeInput, wangye_volume);
    });
    var wangye_lyricsBtn = wangye_el.querySelector('[data-wangye-fp-lyrics]');
    wangye_lyricsBtn.addEventListener('click', function () {
      var wangye_on = !wangye_el.classList.contains('is_lyrics');
      wangye_el.classList.toggle('is_lyrics', wangye_on);
      wangye_lyricsBtn.classList.toggle('is_on', wangye_on);
      wangye_lyricsBtn.setAttribute('aria-pressed', wangye_on ? 'true' : 'false');
      if (wangye_on) {
        wangye_lyricsFollow = true;
        wangye_renderLyrics(wangye_currentTrack());
        wangye_syncLyrics();
      }
    });
    var wangye_lyricsList = wangye_el.querySelector('[data-wangye-fp-lyricslist]');
    ['wheel', 'touchstart', 'pointerdown'].forEach(function (evt) {
      wangye_lyricsList.addEventListener(evt, function () {
        wangye_lyricsFollow = false;
        clearTimeout(wangye_lyricsResumeTimer);
        wangye_lyricsResumeTimer = setTimeout(function () {
          wangye_lyricsFollow = true;
          wangye_lyricsActive = -1;
          wangye_syncLyrics();
        }, 4000);
      }, { passive: true });
    });
    wangye_el.querySelector('[data-wangye-fp-airplay]').addEventListener('click', function () {
      wangye_toast('正在查找附近的隔空播放设备（演示）');
    });
    wangye_el.querySelector('[data-wangye-fp-queue]').addEventListener('click', function () {
      wangye_renderQueueList();
      wangye_panel.classList.toggle('is_show');
    });
    wangye_el.querySelector('[data-wangye-fp-queueclose]').addEventListener('click', function () {
      wangye_panel.classList.remove('is_show');
    });

    var wangye_startY = 0;
    var wangye_handle = wangye_el.querySelector('[data-wangye-fp-close]');
    wangye_handle.addEventListener('touchstart', function (e) { wangye_startY = e.touches[0].clientY; }, { passive: true });
    wangye_handle.addEventListener('touchend', function (e) {
      if (e.changedTouches[0].clientY - wangye_startY > 24) wangye_closeFullPlayer();
    }, { passive: true });
    return wangye_el;
  }

  function wangye_likedSongs() {
    try {
      return JSON.parse(localStorage.getItem('wangye_liked') || '[]');
    } catch (e) {
      return [];
    }
  }

  function wangye_toggleLike() {
    var wangye_track = wangye_currentTrack();
    if (!wangye_track) return;
    var wangye_list = wangye_likedSongs();
    var wangye_idx = wangye_list.indexOf(wangye_track.id);
    if (wangye_idx >= 0) {
      wangye_list.splice(wangye_idx, 1);
      wangye_toast('已取消收藏');
    } else {
      wangye_list.push(wangye_track.id);
      wangye_toast('已收藏这首歌');
    }
    localStorage.setItem('wangye_liked', JSON.stringify(wangye_list));
    wangye_paintFull();
  }

  function wangye_renderLyrics(track) {
    if (!wangye_fpEl || !track) return;
    var wangye_list = wangye_fpEl.querySelector('[data-wangye-fp-lyricslist]');
    var wangye_key = track.id + '|' + track.title;
    if (wangye_key === wangye_lyricsKey) return;
    wangye_lyricsKey = wangye_key;
    wangye_lyricsActive = -1;
    var wangye_curated = wangye_lyricsMap[track.title] || null;
    var wangye_lines = wangye_curated || wangye_makeLyrics(track);
    var wangye_tag = wangye_fpEl.querySelector('[data-wangye-fp-lyrictag]');
    if (wangye_tag) wangye_tag.style.display = wangye_curated ? 'none' : 'inline-block';
    var wangye_dur = wangye_trackDuration(track);
    wangye_lyricsTimes = wangye_lines.map(function (line, i) {
      return Math.round(wangye_dur * (i + 1) / (wangye_lines.length + 1));
    });
    wangye_list.innerHTML = wangye_lines.map(function (line, i) {
      return '<p class="wangye_fp_line" data-wangye-line="' + i + '">' + wangye_escape(line) + '</p>';
    }).join('');
    wangye_list.scrollTop = 0;
    wangye_lyricsFollow = true;
  }

  function wangye_syncLyrics() {
    if (!wangye_fpEl || !wangye_fpEl.classList.contains('is_lyrics')) return;
    var wangye_list = wangye_fpEl.querySelector('[data-wangye-fp-lyricslist]');
    var wangye_lines = wangye_list.querySelectorAll('[data-wangye-line]');
    if (!wangye_lines.length || !wangye_lyricsTimes.length) return;
    var wangye_idx = 0;
    for (var i = 0; i < wangye_lyricsTimes.length; i++) {
      if (wangye_fpElapsed >= wangye_lyricsTimes[i]) wangye_idx = i;
    }
    if (wangye_idx === wangye_lyricsActive) return;
    wangye_lyricsActive = wangye_idx;
    wangye_lines.forEach(function (line, i) {
      line.classList.toggle('is_on', i === wangye_idx);
    });
    if (wangye_lyricsFollow) {
      var wangye_active = wangye_lines[wangye_idx];
      var wangye_top = wangye_active.offsetTop - wangye_list.clientHeight / 2 + wangye_active.offsetHeight / 2;
      wangye_list.scrollTo({ top: Math.max(0, wangye_top), behavior: 'smooth' });
    }
  }

  function wangye_paintFullProgress() {
    if (!wangye_fpEl) return;
    var wangye_track = wangye_currentTrack();
    var wangye_dur = wangye_trackDuration(wangye_track);
    var wangye_pct = Math.min(100, (wangye_fpElapsed / wangye_dur) * 100);
    var wangye_input = wangye_fpEl.querySelector('[data-wangye-fp-progress]');
    wangye_input.value = wangye_pct;
    wangye_paintRange(wangye_input, wangye_pct);
    wangye_fpEl.querySelector('[data-wangye-fp-cur]').textContent = wangye_seconds(Math.floor(wangye_fpElapsed));
    wangye_fpEl.querySelector('[data-wangye-fp-dur]').textContent =
      '-' + wangye_seconds(Math.max(0, wangye_dur - Math.floor(wangye_fpElapsed)));
  }

  function wangye_paintFull() {
    if (!wangye_fpEl) return;
    var wangye_track = wangye_currentTrack();
    if (!wangye_track) return;
    wangye_fpEl.querySelector('[data-wangye-fp-art]').innerHTML =
      '<img src="' + wangye_track.cover + '" alt="' + wangye_escape(wangye_track.title) + '">';
    wangye_fpEl.querySelector('[data-wangye-fp-thumb]').innerHTML =
      '<img src="' + wangye_track.cover + '" alt="">';
    wangye_fpEl.querySelector('[data-wangye-fp-bg]').style.backgroundImage = 'url("' + wangye_track.cover + '")';
    wangye_fpEl.querySelector('[data-wangye-fp-title]').textContent = wangye_track.title;
    wangye_fpEl.querySelector('[data-wangye-fp-artist]').textContent = wangye_track.artist || '';
    var wangye_toggle = wangye_fpEl.querySelector('[data-wangye-fp-toggle]');
    wangye_toggle.innerHTML = wangye_playerPlaying ? wangye_icons.pause : wangye_icons.play;
    wangye_toggle.setAttribute('aria-label', wangye_playerPlaying ? '暂停' : '播放');
    var wangye_star = wangye_fpEl.querySelector('[data-wangye-fp-star]');
    var wangye_liked = wangye_likedSongs().indexOf(wangye_track.id) >= 0;
    wangye_star.innerHTML = wangye_liked ? wangye_icons.starFull : wangye_icons.star;
    wangye_star.classList.toggle('is_liked', wangye_liked);
    wangye_star.setAttribute('aria-label', wangye_liked ? '取消收藏' : '收藏');
    var wangye_volumeInput = wangye_fpEl.querySelector('[data-wangye-fp-volume]');
    wangye_volumeInput.value = wangye_volume;
    wangye_paintRange(wangye_volumeInput, wangye_volume);
    wangye_paintFullProgress();
    if (wangye_fpEl.classList.contains('is_lyrics')) {
      wangye_renderLyrics(wangye_track);
      wangye_syncLyrics();
    }
  }

  function wangye_renderQueueList() {
    if (!wangye_fpEl) return;
    var wangye_list = wangye_fpEl.querySelector('[data-wangye-fp-queuelist]');
    var wangye_q = wangye_getQueue();
    var wangye_idx = wangye_getQueueIndex();
    if (!wangye_q.length) { wangye_list.innerHTML = '<p class="wangye_empty">播放队列为空</p>'; return; }
    wangye_list.innerHTML = wangye_q.map(function (t, i) {
      return '<button class="wangye_fp_qitem' + (i === wangye_idx ? ' is_on' : '') + '" type="button" data-wangye-q="' + i + '">' +
        '<span class="wangye_fp_qnum">' + (i === wangye_idx ? wangye_icons.play : (i + 1)) + '</span>' +
        '<span class="wangye_fp_qbody"><span class="wangye_fp_qtitle">' + wangye_escape(t.title) + '</span>' +
        '<span class="wangye_fp_qsub">' + wangye_escape(t.artist || '') + ' · ' + (t.duration ? wangye_seconds(t.duration) : '--:--') + '</span></span></button>';
    }).join('');
    wangye_list.querySelectorAll('[data-wangye-q]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        wangye_fpPlayIndex(Number(btn.dataset.wangyeQ));
        wangye_fpEl.querySelector('[data-wangye-fp-queuepanel]').classList.remove('is_show');
        wangye_toast('正在播放：' + wangye_currentTrack().title);
      });
    });
  }

  function wangye_fpPlayIndex(i) {
    var wangye_q = wangye_getQueue();
    if (!wangye_q.length) return;
    i = ((i % wangye_q.length) + wangye_q.length) % wangye_q.length;
    localStorage.setItem('wangye_now_index', String(i));
    localStorage.setItem('wangye_now', JSON.stringify(wangye_q[i]));
    wangye_fpElapsed = 0;
    wangye_playerPlaying = true;
    var wangye_mini = document.querySelector('.wangye_player');
    if (wangye_mini) wangye_fillPlayer(wangye_mini, wangye_q[i]);
    wangye_paintFull();
    wangye_fpStartTicker();
  }

  function wangye_fpStartTicker() {
    clearInterval(wangye_fpTicker);
    wangye_fpTicker = setInterval(function () {
      if (!wangye_playerPlaying) return;
      var wangye_track = wangye_currentTrack();
      if (!wangye_track) return;
      wangye_fpElapsed += 1;
      if (wangye_fpElapsed >= wangye_trackDuration(wangye_track)) {
        wangye_fpPlayIndex(wangye_getQueueIndex() + 1);
        return;
      }
      wangye_paintFullProgress();
      wangye_syncLyrics();
    }, 1000);
  }

  function wangye_openFullPlayer() {
    var wangye_track = wangye_currentTrack();
    if (!wangye_track) { wangye_toast('还没有播放的歌曲'); return; }
    if (!wangye_fpEl) wangye_fpEl = wangye_buildFullPlayer();
    document.body.classList.add('wangye_fp_open');
    wangye_paintFull();
    requestAnimationFrame(function () { wangye_fpEl.classList.add('is_show'); });
    wangye_fpStartTicker();
  }

  function wangye_closeFullPlayer() {
    if (!wangye_fpEl) return;
    wangye_fpEl.classList.remove('is_show');
    document.body.classList.remove('wangye_fp_open');
    wangye_fpEl.querySelector('[data-wangye-fp-queuepanel]').classList.remove('is_show');
    clearInterval(wangye_fpTicker);
    wangye_fpTicker = null;
  }

  // ---------- 夜间模式 ----------
  function wangye_applyTheme() {
    var wangye_theme = 'light';
    try { wangye_theme = localStorage.getItem('wangye_theme') || 'light'; } catch (e) { wangye_theme = 'light'; }
    if (wangye_theme === 'dark') {
      document.documentElement.setAttribute('data-wangye-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-wangye-theme');
    }
    document.querySelectorAll('[data-wangye-theme-toggle]').forEach(function (btn) {
      btn.innerHTML = wangye_theme === 'dark' ? wangye_icons.sun : wangye_icons.moon;
      btn.setAttribute('aria-label', wangye_theme === 'dark' ? '切换到浅色模式' : '切换到夜间模式');
      btn.setAttribute('title', wangye_theme === 'dark' ? '切换到浅色模式' : '切换到夜间模式');
    });
  }

  function wangye_toggleTheme() {
    var wangye_dark = document.documentElement.getAttribute('data-wangye-theme') !== 'dark';
    try { localStorage.setItem('wangye_theme', wangye_dark ? 'dark' : 'light'); } catch (e) { /* 忽略 */ }
    wangye_applyTheme();
    wangye_toast(wangye_dark ? '已开启夜间模式' : '已关闭夜间模式');
  }

  function wangye_mountThemeToggle() {
    var wangye_actions = document.querySelector('.wangye_header_actions');
    if (!wangye_actions || wangye_actions.querySelector('[data-wangye-theme-toggle]')) return;
    var wangye_btn = document.createElement('button');
    wangye_btn.className = 'wangye_icon_btn';
    wangye_btn.type = 'button';
    wangye_btn.setAttribute('data-wangye-theme-toggle', '');
    wangye_btn.addEventListener('click', wangye_toggleTheme);
    wangye_actions.insertBefore(wangye_btn, wangye_actions.firstChild);
    wangye_applyTheme();
  }

  // ---------- 底部导航（主页 / 新发现 / 广播 / 资料库 + 搜索） ----------
  function wangye_mountTabbar(active) {
    var wangye_items = [
      { key: 'home', text: '主页', href: 'index.html', icon: wangye_icons.home },
      { key: 'discover', text: '新发现', href: 'discover.html', icon: wangye_icons.discover },
      { key: 'radio', text: '广播', href: 'radio.html', icon: wangye_icons.radio },
      { key: 'library', text: '资料库', href: 'list.html', icon: wangye_icons.library }
    ];
    var wangye_wrap = document.createElement('div');
    wangye_wrap.className = 'wangye_tabbar_wrap';
    wangye_wrap.innerHTML =
      '<nav class="wangye_tabbar">' + wangye_items.map(function (it) {
        return '<a class="wangye_tab' + (it.key === active ? ' is_on' : '') + '" href="' + it.href + '">' +
          it.icon + '<span>' + it.text + '</span></a>';
      }).join('') + '</nav>' +
      '<a class="wangye_search_fab' + (active === 'search' ? ' is_on' : '') + '" href="search.html" aria-label="搜索">' +
        wangye_icons.search + '</a>';
    document.body.appendChild(wangye_wrap);
  }

  // ---------- 顶部返回 ----------
  function wangye_bindBack() {
    document.querySelectorAll('[data-wangye-back]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (history.length > 1) history.back();
        else location.href = 'index.html';
      });
    });
  }

  function wangye_cover(file) {
    return 'images/' + file;
  }

  window.wangye = {
    request: wangye_request,
    getToken: wangye_getToken,
    getUser: wangye_getUser,
    setAuth: wangye_setAuth,
    clearAuth: wangye_clearAuth,
    toast: wangye_toast,
    escape: wangye_escape,
    param: wangye_param,
    seconds: wangye_seconds,
    cover: wangye_cover,
    icons: wangye_icons,
    mountTabbar: wangye_mountTabbar,
    bindBack: wangye_bindBack,
    skeletonCards: wangye_skeletonCards,
    skeletonRows: wangye_skeletonRows,
    setNow: wangye_setNow,
    getNow: wangye_getNow,
    mountPlayer: wangye_mountPlayer,
    openPlayer: wangye_openFullPlayer,
    closePlayer: wangye_closeFullPlayer,
    toggleTheme: wangye_toggleTheme
  };

  document.addEventListener('DOMContentLoaded', function () {
    wangye_bindBack();
    wangye_mountThemeToggle();
    // 等页面挂完底部导航后再恢复迷你播放条
    setTimeout(wangye_mountPlayer, 0);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wangye_fpEl && wangye_fpEl.classList.contains('is_show')) {
        wangye_closeFullPlayer();
      }
    });
  });
})();
