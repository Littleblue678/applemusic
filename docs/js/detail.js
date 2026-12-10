/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07
   功能：详情页——URL 传参取 id、歌曲列表、收藏、评论、相关推荐
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';
  var wangye_albumId = parseInt(wangye.param('id'), 10);
  var wangye_album = null;
  var wangye_favorited = false;

  function wangye_pushRecent(a) {
    var list = [];
    try { list = JSON.parse(localStorage.getItem('wangye_recent') || '[]'); } catch (e) { list = []; }
    list = list.filter(function (x) { return x.id !== a.id; });
    list.unshift({ id: a.id, title: a.title, artist: a.artist, cover: a.cover });
    localStorage.setItem('wangye_recent', JSON.stringify(list.slice(0, 8)));
  }

  function wangye_renderAlbum(a) {
    document.getElementById('wangye_head_title').textContent = a.title;
    document.title = a.title + ' · Apple Music';
    var wangye_queue = a.songs.map(function (s) {
      return { id: s.id, title: s.title, artist: a.artist, cover: a.cover, duration: s.duration };
    });
    var songs = a.songs.map(function (s, i) {
      return '<div class="wangye_row" data-wangye-song="' + s.id + '">' +
        '<span class="wangye_row_tail" style="width:18px">' + (i + 1) + '</span>' +
        '<div class="wangye_row_body"><div class="wangye_row_title">' + wangye.escape(s.title) + '</div>' +
        '<div class="wangye_row_sub">' + wangye.escape(a.artist) + '</div></div>' +
        '<span class="wangye_row_tail">' + wangye.seconds(s.duration) + '</span>' +
        '<span class="wangye_row_play">' + wangye.icons.play + '</span></div>';
    }).join('');

    var related = a.related.map(function (r) {
      return '<a class="wangye_album" href="detail.html?id=' + r.id + '">' +
        '<div class="wangye_album_cover"><img src="' + r.cover + '" alt="' + wangye.escape(r.title) + '" loading="lazy" decoding="async"></div>' +
        '<div class="wangye_album_name">' + wangye.escape(r.title) + '</div>' +
        '<div class="wangye_album_artist">' + wangye.escape(r.artist) + '</div></a>';
    }).join('');

    document.getElementById('wangye_detail_box').innerHTML =
      '<section class="wangye_detail_head wangye_fadeup">' +
        '<div class="wangye_detail_cover wangye_breath"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '"></div>' +
        '<h1 class="wangye_detail_title">' + wangye.escape(a.title) + '</h1>' +
        '<p class="wangye_detail_meta">' + wangye.escape(a.artist) + ' · ' + a.year + ' · ' + a.songs.length + ' 首</p>' +
        '<div class="wangye_detail_actions">' +
          '<button class="wangye_btn wangye_btn--sm" id="wangye_play_all">' + wangye.icons.play + ' 播放全部</button>' +
          '<button class="wangye_btn wangye_btn--sm wangye_btn--ghost" id="wangye_fav_btn">' + wangye.icons.heart + ' 收藏</button>' +
        '</div>' +
      '</section>' +
      '<section class="wangye_section"><div class="wangye_section_head"><h2 class="wangye_section_title">专辑简介</h2></div>' +
        '<p class="wangye_para">' + wangye.escape(a.intro) + '</p>' +
        '<div style="margin-top:10px"><span class="wangye_tag">' + wangye.escape(a.category) + '</span>' +
        '<span class="wangye_tag">' + wangye.escape(a.artist) + '</span><span class="wangye_tag">' + a.year + '</span></div></section>' +
      '<section class="wangye_section"><div class="wangye_section_head"><h2 class="wangye_section_title">曲目</h2>' +
        '<span class="wangye_section_more" style="color:#9a9aa2">' + a.songs.length + ' 首</span></div>' +
        songs + '</section>' +
      '<section class="wangye_section"><div class="wangye_section_head"><h2 class="wangye_section_title">听友评论</h2></div>' +
        '<div id="wangye_comments">' + wangye.skeletonRows(2) + '</div>' +
        '<div class="wangye_searchbar" style="margin-top:12px">' +
          '<input id="wangye_comment_input" type="text" placeholder="写下你的评论（需登录）" maxlength="200">' +
          '<button class="wangye_btn wangye_btn--sm" id="wangye_comment_btn" type="button">发布</button></div>' +
      '</section>' +
      '<section class="wangye_section"><div class="wangye_section_head"><h2 class="wangye_section_title">相关推荐</h2></div>' +
        '<div class="wangye_grid">' + related + '</div></section>' +
      '<p class="wangye_footer_note">数据来自 /api/albums/detail?id=' + a.id + '<br>王烨 · 24001010613 · 计算机24006</p>';

    document.getElementById('wangye_play_all').addEventListener('click', function () {
      wangye_pushRecent(a);
      if (wangye_queue.length) {
        wangye.setNow(wangye_queue[0], wangye_queue);
        wangye.toast('正在播放：' + wangye_queue[0].title);
      } else {
        wangye.toast('已加入最近播放（本机记录）');
      }
    });
    document.getElementById('wangye_fav_btn').addEventListener('click', wangye_toggleFavorite);
    document.querySelectorAll('[data-wangye-song]').forEach(function (row) {
      row.addEventListener('click', function () {
        wangye_pushRecent(a);
        var wangye_sid = Number(row.dataset.wangyeSong);
        var wangye_index = 0;
        for (var k = 0; k < wangye_queue.length; k++) {
          if (wangye_queue[k].id === wangye_sid) { wangye_index = k; break; }
        }
        wangye.setNow(wangye_queue[wangye_index], wangye_queue);
        wangye.toast('正在播放：' + wangye_queue[wangye_index].title);
      });
    });
    document.getElementById('wangye_comment_btn').addEventListener('click', wangye_postComment);
    wangye_loadComments();
    if (wangye.getToken()) wangye_checkFavorite();
  }

  function wangye_checkFavorite() {
    wangye.request('/favorites').then(function (res) {
      if (res.code !== 0 || !res.data) return;
      wangye_favorited = res.data.some(function (x) { return x.id === wangye_albumId; });
      wangye_paintFav();
    });
  }
  function wangye_paintFav() {
    var btn = document.getElementById('wangye_fav_btn');
    if (!btn) return;
    btn.innerHTML = (wangye_favorited ? wangye.icons.heartFull : wangye.icons.heart) + (wangye_favorited ? ' 已收藏' : ' 收藏');
  }
  function wangye_toggleFavorite() {
    if (!wangye.getToken()) {
      location.href = 'login.html?back=' + encodeURIComponent('detail.html?id=' + wangye_albumId);
      return;
    }
    if (wangye_favorited) {
      wangye.request('/favorites?albumId=' + wangye_albumId, { method: 'DELETE' }).then(function (res) {
        if (res.code === 0) { wangye_favorited = false; wangye_paintFav(); wangye.toast('已取消收藏'); }
        else wangye.toast(res.message);
      });
    } else {
      wangye.request('/favorites', { method: 'POST', body: { albumId: wangye_albumId } }).then(function (res) {
        if (res.code === 0) { wangye_favorited = true; wangye_paintFav(); wangye.toast('收藏成功'); }
        else wangye.toast(res.message);
      });
    }
  }

  function wangye_loadComments() {
    wangye.request('/comments?albumId=' + wangye_albumId).then(function (res) {
      var box = document.getElementById('wangye_comments');
      if (res.code !== 0) { box.innerHTML = '<p class="wangye_empty">评论加载失败</p>'; return; }
      box.innerHTML = res.data.length ? res.data.map(function (c) {
        return '<div class="wangye_row" style="align-items:flex-start">' +
          '<div class="wangye_row_body"><div class="wangye_row_title">' + wangye.escape(c.nickname) + '</div>' +
          '<div class="wangye_para" style="font-size:13px;margin-top:2px">' + wangye.escape(c.content) + '</div>' +
          '<div class="wangye_row_sub" style="margin-top:4px">' + c.created_at + ' · ' + c.rating + ' 星</div></div></div>';
      }).join('') : '<p class="wangye_empty" style="padding:16px 0">还没有评论，来写第一条</p>';
    });
  }

  function wangye_postComment() {
    if (!wangye.getToken()) {
      location.href = 'login.html?back=' + encodeURIComponent('detail.html?id=' + wangye_albumId);
      return;
    }
    var input = document.getElementById('wangye_comment_input');
    var content = input.value.trim();
    if (!content) { wangye.toast('请先输入评论'); return; }
    wangye.request('/comments', { method: 'POST', body: { albumId: wangye_albumId, content: content, rating: 5 } }).then(function (res) {
      if (res.code === 0) { input.value = ''; wangye.toast('评论已发布'); wangye_loadComments(); }
      else wangye.toast(res.message);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('library');
    if (!wangye_albumId) {
      document.getElementById('wangye_detail_box').innerHTML = '<p class="wangye_empty">缺少专辑 id，请从列表进入</p>';
      return;
    }
    wangye.request('/albums/detail?id=' + wangye_albumId).then(function (res) {
      if (res.code !== 0) {
        document.getElementById('wangye_detail_box').innerHTML = '<p class="wangye_empty">' + wangye.escape(res.message) + '</p>';
        return;
      }
      wangye_album = res.data;
      wangye_renderAlbum(res.data);
    });
  });
})();
