/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：主页脚本——精选轮播（露出下一张）、最近播放、分类栏目、横滑卡片
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';
  var wangye_carouselIndex = 0;
  var wangye_carouselTimer = null;
  var wangye_slides = [];
  var wangye_allAlbums = [];

  function wangye_albumCard(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_album_cover"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async"></div>' +
      '<div class="wangye_album_name">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_album_artist">' + wangye.escape(a.artist) + '</div></a>';
  }

  function wangye_section(title, list, moreText, moreHref) {
    if (!list.length) return '';
    return '<section class="wangye_section"><div class="wangye_section_head">' +
      '<h2 class="wangye_section_title">' + wangye.escape(title) + '</h2>' +
      (moreHref ? '<a class="wangye_section_more" href="' + moreHref + '">' + (moreText || '更多') + ' ›</a>' : '') +
      '</div><div class="wangye_scroller wangye_scroller--large">' + list.map(wangye_albumCard).join('') + '</div></section>';
  }

  function wangye_startCarousel() {
    clearInterval(wangye_carouselTimer);
    if (wangye_slides.length < 2) return;
    wangye_carouselTimer = setInterval(function () {
      wangye_goSlide((wangye_carouselIndex + 1) % wangye_slides.length);
    }, 4200);
  }

  function wangye_renderCarousel(list) {
    var track = document.getElementById('wangye_carousel_track');
    var dots = document.getElementById('wangye_carousel_dots');
    wangye_slides = list.slice(0, 3);
    track.innerHTML = wangye_slides.map(function (a, i) {
      return '<div class="wangye_slide"><a href="detail.html?id=' + a.id + '">' +
        '<div class="wangye_slide_art"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '">' +
        '<span class="wangye_slide_logo">music</span>' +
        '<div class="wangye_slide_big">' + wangye.escape(a.title) + '</div>' +
        '<div class="wangye_slide_info"><div class="wangye_slide_title">' + (i === 0 ? '专属推荐' : '最新发行') + '</div>' +
        '<div class="wangye_slide_sub">' + wangye.escape(a.artist) + ' · ' + wangye.escape(a.category) + ' · ' + a.year + '</div></div></div></a></div>';
    }).join('');
    dots.innerHTML = wangye_slides.map(function (a, i) {
      return '<button class="wangye_dot' + (i === 0 ? ' is_on' : '') + '" data-wangye-dot="' + i + '" aria-label="第' + (i + 1) + '张"></button>';
    }).join('');
    dots.querySelectorAll('[data-wangye-dot]').forEach(function (dot) {
      dot.addEventListener('click', function () {
        wangye_goSlide(Number(dot.dataset.wangyeDot));
        wangye_startCarousel();
      });
    });
    wangye_goSlide(0);
    wangye_startCarousel();
  }

  function wangye_goSlide(i) {
    wangye_carouselIndex = i;
    var track = document.getElementById('wangye_carousel_track');
    var slide = track.querySelector('.wangye_slide');
    if (slide) {
      var step = slide.getBoundingClientRect().width + 12;
      track.style.transform = 'translateX(-' + (i * step) + 'px)';
    }
    document.querySelectorAll('[data-wangye-dot]').forEach(function (dot, k) {
      dot.classList.toggle('is_on', k === i);
    });
  }

  function wangye_bindSwipe() {
    var box = document.querySelector('.wangye_carousel');
    if (!box) return;
    var startX = 0, startY = 0, moved = false;
    box.addEventListener('touchstart', function (e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      moved = false;
      clearInterval(wangye_carouselTimer);
    }, { passive: true });
    box.addEventListener('touchmove', function (e) {
      if (Math.abs(e.touches[0].clientX - startX) > 10) moved = true;
    }, { passive: true });
    box.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      var n = wangye_slides.length;
      if (moved && n && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        wangye_goSlide((wangye_carouselIndex + (dx < 0 ? 1 : -1) + n) % n);
      }
      wangye_startCarousel();
    }, { passive: true });
  }

  function wangye_loadRecent() {
    var recent = [];
    try { recent = JSON.parse(localStorage.getItem('wangye_recent') || '[]'); } catch (e) { recent = []; }
    if (!recent.length) {
      recent = wangye_allAlbums.slice(0, 4);
      document.getElementById('wangye_recent_tip').textContent = '热门推荐';
    }
    document.getElementById('wangye_recent').innerHTML = recent.length
      ? recent.map(wangye_albumCard).join('')
      : '<p class="wangye_empty" style="padding:18px 0">还没有播放记录，去专辑详情点一首吧</p>';
  }

  function wangye_loadFeed() {
    var groups = [
      { title: '国语流行', cats: ['华语流行'] },
      { title: '国际流行与 R&B', cats: ['国际流行', 'R&B'] },
      { title: '粤语与摇滚', cats: ['粤语流行', '摇滚'] }
    ];
    var html = groups.map(function (g) {
      var list = wangye_allAlbums.filter(function (a) { return g.cats.indexOf(a.category) >= 0; });
      return wangye_section(g.title, list, '全部', 'list.html');
    }).join('');
    html += wangye_section('热门专辑', wangye_allAlbums, '全部', 'list.html');
    document.getElementById('wangye_feed').innerHTML = html;
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('home');
    wangye_bindSwipe();
    wangye.request('/albums/list?page=1&size=20').then(function (res) {
      if (res.code !== 0) { wangye.toast(res.message); return; }
      wangye_allAlbums = res.data.list;
      wangye_renderCarousel(wangye_allAlbums);
      wangye_loadRecent();
      wangye_loadFeed();
    });
    window.addEventListener('resize', function () { wangye_goSlide(wangye_carouselIndex); });
  });
})();
