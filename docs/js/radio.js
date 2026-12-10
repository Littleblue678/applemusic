/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：广播页——直播卡片、热门节目、新近内容与心情入口
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  var wangye_liveStyles = [
    'linear-gradient(135deg,#fa2d48,#ff7a59)',
    'linear-gradient(135deg,#5e5ce6,#bf5af2)'
  ];
  var wangye_liveNames = [
    { name: 'Apple Music 1', sub: '全球首播 · 独家访谈' },
    { name: 'Apple Music Hits', sub: '24 小时热门金曲' }
  ];
  var wangye_moods = ['深夜', '通勤', '清晨', '专注', '旅行'];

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

  function wangye_liveCard(a, i) {
    var wangye_info = wangye_liveNames[i % wangye_liveNames.length];
    return '<a class="wangye_live_card" style="background:' + wangye_liveStyles[i % wangye_liveStyles.length] + '" href="detail.html?id=' + a.id + '">' +
      '<span class="wangye_live_badge">' + wangye.icons.radio + 'LIVE</span>' +
      '<span class="wangye_live_title">' + wangye_info.name + '</span>' +
      '<span class="wangye_live_sub">' + wangye_info.sub + '</span></a>';
  }

  function wangye_showCard(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_album_cover"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async">' +
        '<span class="wangye_show_badge">广播</span></div>' +
      '<div class="wangye_album_name">' + wangye.escape(a.title) + ' · 创作故事</div>' +
      '<div class="wangye_album_artist">' + wangye.escape(a.artist) + ' · 电台节目</div></a>';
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
    wangye.request('/albums/list?page=1&size=8&sort=hot').then(function (res) {
      if (res.code !== 0 || !res.data.list.length) {
        document.getElementById('wangye_radio_feature').innerHTML = '<p class="wangye_empty">暂无内容</p>';
        return;
      }
      var wangye_list = res.data.list;
      wangye_renderFeature(wangye_list[0]);
      document.getElementById('wangye_radio_live').innerHTML = wangye_list.slice(0, 2).map(wangye_liveCard).join('');
      document.getElementById('wangye_radio_shows').innerHTML = wangye_list.slice(0, 4).map(wangye_showCard).join('');
      document.getElementById('wangye_radio_list').innerHTML = wangye_list.slice(1, 6).map(wangye_row).join('');
      document.getElementById('wangye_radio_moods').innerHTML = wangye_moods.map(function (m) {
        return '<a class="wangye_chip" href="assistant.html?mood=' + encodeURIComponent(m) + '">' + m + '</a>';
      }).join('');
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
