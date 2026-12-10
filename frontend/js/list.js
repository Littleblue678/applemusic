/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07
   功能：列表页——分类筛选、排序、分页
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';
  var wangye_page = 1;
  var wangye_size = 4;
  var wangye_category = '全部';
  var wangye_sort = 'hot';
  // 支持从新发现的流派卡片直接带分类进入
  if (wangye.param('category')) wangye_category = wangye.param('category');

  function wangye_row(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_album_cover"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async"></div>' +
      '<div class="wangye_album_name">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_album_artist">' + wangye.escape(a.artist) + '</div></a>';
  }

  function wangye_loadHero() {
    wangye.request('/albums/list?page=1&size=1&sort=new').then(function (res) {
      if (res.code !== 0 || !res.data.list.length) return;
      var a = res.data.list[0];
      document.getElementById('wangye_lib_hero').innerHTML =
        '<a href="detail.html?id=' + a.id + '"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '">' +
        '<div class="wangye_lib_hero_name">' + wangye.escape(a.title) + '</div></a>';
    });
  }

  function wangye_load() {
    var box = document.getElementById('wangye_list');
    box.innerHTML = wangye.skeletonRows(wangye_size);
    var q = '/albums/list?page=' + wangye_page + '&size=' + wangye_size + '&sort=' + wangye_sort +
      (wangye_category !== '全部' ? '&category=' + encodeURIComponent(wangye_category) : '');
    wangye.request(q).then(function (res) {
      if (res.code !== 0) { box.innerHTML = '<p class="wangye_empty">' + res.message + '</p>'; return; }
      var list = res.data.list;
      box.innerHTML = list.length ? list.map(wangye_row).join('') : '<p class="wangye_empty" style="grid-column:1/-1">该分类下暂无专辑</p>';
      document.getElementById('wangye_total').textContent = '共 ' + res.data.total + ' 张';
      wangye_renderPager(res.data.total);
    });
  }

  function wangye_renderPager(total) {
    var pages = Math.max(1, Math.ceil(total / wangye_size));
    document.getElementById('wangye_pager').innerHTML =
      '<button data-wangye-prev ' + (wangye_page <= 1 ? 'disabled' : '') + '>上一页</button>' +
      '<span>第 ' + wangye_page + ' / ' + pages + ' 页</span>' +
      '<button data-wangye-next ' + (wangye_page >= pages ? 'disabled' : '') + '>下一页</button>';
    var prev = document.querySelector('[data-wangye-prev]');
    var next = document.querySelector('[data-wangye-next]');
    if (prev) prev.addEventListener('click', function () { if (wangye_page > 1) { wangye_page--; wangye_load(); } });
    if (next) next.addEventListener('click', function () { if (wangye_page < pages) { wangye_page++; wangye_load(); } });
  }

  function wangye_loadChips() {
    wangye.request('/categories').then(function (res) {
      if (res.code !== 0) return;
      var chips = ['全部'].concat(res.data.map(function (c) { return c.category; }));
      document.getElementById('wangye_list_chips').innerHTML = chips.map(function (c) {
        return '<button class="wangye_chip' + (c === wangye_category ? ' is_on' : '') + '" data-wangye-cat="' + c + '">' + c + '</button>';
      }).join('');
      document.querySelectorAll('[data-wangye-cat]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          wangye_category = chip.dataset.wangyeCat;
          wangye_page = 1;
          document.querySelectorAll('[data-wangye-cat]').forEach(function (c) { c.classList.toggle('is_on', c === chip); });
          wangye_load();
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('library');
    wangye_loadChips();
    wangye_loadHero();
    wangye_load();
    document.getElementById('wangye_lib_albums').addEventListener('click', function () {
      document.getElementById('wangye_lib_all').scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('wangye_lib_download').addEventListener('click', function () {
      wangye.toast('示例项目未提供下载功能');
    });
    document.getElementById('wangye_sort').addEventListener('change', function (e) {
      wangye_sort = e.target.value;
      wangye_page = 1;
      wangye_load();
    });
  });
})();
