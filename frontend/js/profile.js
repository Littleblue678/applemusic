/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07
   功能：个人中心——用户信息、收藏列表、退出登录
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  function wangye_albumCard(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_album_cover"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async"></div>' +
      '<div class="wangye_album_name">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_album_artist">' + wangye.escape(a.artist) + '</div></a>';
  }

  function wangye_renderGuest() {
    document.getElementById('wangye_profile_box').innerHTML =
      '<section class="wangye_section"><div class="wangye_profile_head">' +
        '<div class="wangye_avatar">?</div>' +
        '<div><div class="wangye_profile_name">未登录</div>' +
        '<div class="wangye_profile_sub">登录后查看收藏与评论</div></div></div>' +
        '<a class="wangye_btn" href="login.html?back=profile.html">去登录</a>' +
        '<a class="wangye_btn wangye_btn--ghost" style="margin-top:10px" href="register.html">注册新账号</a>' +
      '</section>' +
      '<p class="wangye_footer_note">王烨 · 24001010613 · 计算机24006</p>';
  }

  function wangye_renderUser(user, favorites) {
    var wangye_initial = (user.nickname || user.username || 'U').slice(0, 1).toUpperCase();
    document.getElementById('wangye_profile_box').innerHTML =
      '<section class="wangye_section wangye_fadeup"><div class="wangye_profile_head">' +
        '<div class="wangye_avatar">' + wangye.escape(wangye_initial) + '</div>' +
        '<div><div class="wangye_profile_name">' + wangye.escape(user.nickname) + '</div>' +
        '<div class="wangye_profile_sub">@' + wangye.escape(user.username) + ' · ' + (user.role === 'admin' ? '管理员' : '普通用户') + '</div></div></div>' +
        '<div class="wangye_stats">' +
          '<div class="wangye_stat"><div class="wangye_stat_num">' + favorites.length + '</div><div class="wangye_stat_label">收藏专辑</div></div>' +
          '<div class="wangye_stat"><div class="wangye_stat_num">' + (user.role === 'admin' ? '后台' : '普通') + '</div><div class="wangye_stat_label">账号类型</div></div>' +
          '<div class="wangye_stat"><div class="wangye_stat_num">2026</div><div class="wangye_stat_label">加入年份</div></div>' +
        '</div>' +
      '</section>' +
      '<section class="wangye_section"><div class="wangye_section_head"><h2 class="wangye_section_title">我的收藏</h2></div>' +
        (favorites.length ? '<div class="wangye_grid">' + favorites.map(wangye_albumCard).join('') + '</div>'
          : '<p class="wangye_empty">还没有收藏，去专辑详情点个爱心吧</p>') +
      '</section>' +
      '<section class="wangye_section"><div class="wangye_section_head"><h2 class="wangye_section_title">设置</h2></div>' +
        '<div class="wangye_row" id="wangye_clear_recent"><div class="wangye_row_body"><div class="wangye_row_title">清除本机播放记录</div>' +
        '<div class="wangye_row_sub">只删除 localStorage 中的记录</div></div><span class="wangye_row_tail">清除</span></div>' +
        '<a class="wangye_row" href="assistant.html"><div class="wangye_row_body"><div class="wangye_row_title">AI 音乐助手</div>' +
        '<div class="wangye_row_sub">按心情与场景推荐歌曲</div></div><span class="wangye_row_tail">›</span></a>' +
        (user.role === 'admin'
          ? '<a class="wangye_row" href="admin/index.html"><div class="wangye_row_body"><div class="wangye_row_title">进入后台管理</div>' +
            '<div class="wangye_row_sub">专辑 / 歌手 / 用户管理</div></div><span class="wangye_row_tail">›</span></a>'
          : '') +
        '<div class="wangye_row" id="wangye_logout"><div class="wangye_row_body"><div class="wangye_row_title" style="color:#ff5b72">退出登录</div>' +
        '<div class="wangye_row_sub">清除本机 token</div></div><span class="wangye_row_tail">›</span></div>' +
      '</section>' +
      '<p class="wangye_footer_note">王烨 · 24001010613 · 计算机24006</p>';

    document.getElementById('wangye_clear_recent').addEventListener('click', function () {
      localStorage.removeItem('wangye_recent');
      wangye.toast('已清除本机播放记录');
    });
    document.getElementById('wangye_logout').addEventListener('click', function () {
      wangye.clearAuth();
      wangye.toast('已退出登录');
      setTimeout(function () { location.reload(); }, 500);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('');
    if (!wangye.getToken()) { wangye_renderGuest(); return; }
    Promise.all([
      wangye.request('/user/profile'),
      wangye.request('/favorites')
    ]).then(function (arr) {
      if (arr[0].code !== 0) { wangye_renderGuest(); return; }
      wangye_renderUser(arr[0].data, arr[1].code === 0 ? arr[1].data : []);
    });
  });
})();
