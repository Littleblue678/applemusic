/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：新发现页——空间音频精选卡 + 热门歌曲卡片
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  function wangye_tapCard(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_tap_card"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async">' +
        '<span class="wangye_tap_badge">Tap 100</span>' +
        '<span class="wangye_tap_logo">music</span>' +
        '<div class="wangye_tap_bottom">全球<span>2026 年度热门</span></div></div>' +
      '<div class="wangye_card_name">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_card_sub">' + wangye.escape(a.artist) + '</div></a>';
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
    wangye.request('/albums/list?page=1&size=6&sort=new').then(function (res) {
      if (res.code !== 0 || !res.data.list.length) {
        document.getElementById('wangye_discover_feature').innerHTML = '<p class="wangye_empty">暂无内容</p>';
        return;
      }
      var wangye_list = res.data.list;
      wangye_renderFeature(wangye_list[0]);
      document.getElementById('wangye_discover_hot').innerHTML = wangye_list.slice(0, 4).map(wangye_tapCard).join('');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('discover');
    wangye_load();
  });
})();
