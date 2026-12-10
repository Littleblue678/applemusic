/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：新发现页——空间音频精选、编辑精选、热门、最新发行与流派探索
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  var wangye_gradients = [
    'linear-gradient(135deg,#fa2d48,#ff7a59)',
    'linear-gradient(135deg,#5e5ce6,#bf5af2)',
    'linear-gradient(135deg,#0a84ff,#64d2ff)',
    'linear-gradient(135deg,#30d158,#0a84ff)',
    'linear-gradient(135deg,#ff9f0a,#ff375f)',
    'linear-gradient(135deg,#64d2ff,#5e5ce6)'
  ];

  function wangye_albumCard(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_album_cover"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async"></div>' +
      '<div class="wangye_album_name">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_album_artist">' + wangye.escape(a.artist) + '</div></a>';
  }

  function wangye_tapCard(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_tap_card"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async">' +
        '<span class="wangye_tap_badge">Tap 100</span>' +
        '<span class="wangye_tap_logo">music</span>' +
        '<div class="wangye_tap_bottom">全球<span>2026 年度热门</span></div></div>' +
      '<div class="wangye_card_name">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_card_sub">' + wangye.escape(a.artist) + '</div></a>';
  }

  function wangye_row(a) {
    return '<a class="wangye_row" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_row_cover"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async"></div>' +
      '<div class="wangye_row_body"><div class="wangye_row_title">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_row_sub">' + wangye.escape(a.artist) + ' · ' + wangye.escape(String(a.year)) + '</div></div>' +
      '<span class="wangye_row_play">' + wangye.icons.play + '</span></a>';
  }

  function wangye_genreTile(c, i) {
    return '<a class="wangye_genre_tile" style="background:' + wangye_gradients[i % wangye_gradients.length] + '" ' +
      'href="list.html?category=' + encodeURIComponent(c.category) + '#wangye_lib_all">' +
      '<span>' + wangye.escape(c.category) + '</span><small>' + c.n + ' 张专辑</small></a>';
  }

  function wangye_renderFeature(a) {
    document.getElementById('wangye_discover_feature').innerHTML =
      '<p class="wangye_header_sub" style="margin-bottom:4px">摇滚唱片 · 空间音频系列</p>' +
      '<h2 style="font-size:21px;font-weight:700;letter-spacing:-.3px">' + wangye.escape(a.title) + '</h2>' +
      '<p class="wangye_header_sub" style="margin:2px 0 12px">' + wangye.escape(a.artist) + '</p>' +
      '<a class="wangye_feature_card" href="detail.html?id=' + a.id + '">' +
        '<img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '">' +
        '<span class="wangye_feature_badge">' + wangye.icons.spatial + '杜比全景声 · 空间音频</span>' +
        '<div class="wangye_feature_text"><div class="wangye_feature_title">' + wangye.escape(a.title) + '</div>' +
        '<div class="wangye_feature_sub">' + wangye.escape(a.intro) + '</div></div></a>';
  }

  function wangye_load() {
    Promise.all([
      wangye.request('/albums/list?page=1&size=20&sort=new'),
      wangye.request('/categories')
    ]).then(function (results) {
      var wangye_albums = results[0].code === 0 ? results[0].data.list : [];
      if (!wangye_albums.length) {
        document.getElementById('wangye_discover_feature').innerHTML = '<p class="wangye_empty">暂无内容</p>';
        return;
      }
      wangye_renderFeature(wangye_albums[0]);
      document.getElementById('wangye_discover_picks').innerHTML = wangye_albums.slice(0, 4).map(wangye_albumCard).join('');
      document.getElementById('wangye_discover_spatial').innerHTML = wangye_albums.slice(0, 2).map(wangye_tapCard).join('');
      document.getElementById('wangye_discover_hot').innerHTML = wangye_albums.slice(0, 4).map(wangye_tapCard).join('');

      var wangye_new = wangye_albums.slice().sort(function (a, b) {
        return String(b.year).localeCompare(String(a.year)) || (b.id - a.id);
      }).slice(0, 4);
      document.getElementById('wangye_discover_new').innerHTML = wangye_new.map(wangye_row).join('');

      var wangye_cats = results[1].code === 0 ? results[1].data : [];
      document.getElementById('wangye_discover_genres').innerHTML = wangye_cats.map(wangye_genreTile).join('');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('discover');
    wangye_load();
  });
})();
