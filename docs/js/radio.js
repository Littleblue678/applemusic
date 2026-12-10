/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：广播页——推荐单集大卡 + 新近内容列表
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  function wangye_renderFeature(a) {
    document.getElementById('wangye_radio_feature').innerHTML =
      '<p class="wangye_header_sub" style="margin-bottom:4px">推荐单集</p>' +
      '<h2 style="font-size:21px;font-weight:700;letter-spacing:-.3px">跟随 ' + wangye.escape(a.artist) + ' 走进「' + wangye.escape(a.title) + '」</h2>' +
      '<p class="wangye_header_sub" style="margin:2px 0 12px">' + wangye.escape(a.category) + ' · ' + a.year + ' 年精选</p>' +
      '<a class="wangye_feature_card" href="detail.html?id=' + a.id + '">' +
        '<img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '">' +
        '<span class="wangye_feature_badge">' + wangye.icons.radio + 'Apple Music 广播</span>' +
        '<div class="wangye_feature_text"><div class="wangye_feature_title">' + wangye.escape(a.title) + '</div>' +
        '<div class="wangye_feature_sub">' + wangye.escape(a.artist) + ' · 电台主持人精选</div></div></a>';
  }

  function wangye_row(a) {
    return '<div class="wangye_row">' +
      '<a class="wangye_row_cover" href="detail.html?id=' + a.id + '"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async"></a>' +
      '<a class="wangye_row_body" href="detail.html?id=' + a.id + '"><div class="wangye_row_title">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_row_sub">' + wangye.escape(a.artist) + ' · ' + wangye.escape(a.category) + '</div></a>' +
      '<button class="wangye_icon_btn" type="button" data-wangye-more="' + a.id + '" aria-label="更多">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg></button></div>';
  }

  function wangye_load() {
    wangye.request('/albums/list?page=1&size=6&sort=hot').then(function (res) {
      if (res.code !== 0 || !res.data.list.length) {
        document.getElementById('wangye_radio_feature').innerHTML = '<p class="wangye_empty">暂无内容</p>';
        return;
      }
      var wangye_list = res.data.list;
      wangye_renderFeature(wangye_list[0]);
      document.getElementById('wangye_radio_list').innerHTML = wangye_list.slice(1).map(wangye_row).join('');
      document.querySelectorAll('[data-wangye-more]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          wangye.toast('更多电台操作（演示）');
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('radio');
    wangye_load();
  });
})();
