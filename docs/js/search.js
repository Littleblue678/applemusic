/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：搜索页——分类卡片、关键词搜索歌曲与专辑、搜索历史
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';
  var wangye_history = [];
  var wangye_debounce = null;
  var wangye_activeCat = '';
  var wangye_lastSongs = [];

  function wangye_albumCard(a) {
    return '<a class="wangye_album" href="detail.html?id=' + a.id + '">' +
      '<div class="wangye_album_cover"><img src="' + a.cover + '" alt="' + wangye.escape(a.title) + '" loading="lazy" decoding="async"></div>' +
      '<div class="wangye_album_name">' + wangye.escape(a.title) + '</div>' +
      '<div class="wangye_album_artist">' + wangye.escape(a.artist) + '</div></a>';
  }

  function wangye_songRow(s, i) {
    return '<div class="wangye_row" data-wangye-song-index="' + i + '">' +
      '<div class="wangye_row_cover"><img src="' + s.cover + '" alt="' + wangye.escape(s.album) + '" loading="lazy" decoding="async"></div>' +
      '<div class="wangye_row_body"><div class="wangye_row_title">' + wangye.escape(s.title) + '</div>' +
      '<div class="wangye_row_sub">' + wangye.escape(s.artist) + ' · ' + wangye.escape(s.album) + '</div></div>' +
      '<span class="wangye_row_tail">' + wangye.seconds(s.duration) + '</span>' +
      '<span class="wangye_row_play">' + wangye.icons.play + '</span></div>';
  }

  function wangye_loadHistory() {
    try { wangye_history = JSON.parse(localStorage.getItem('wangye_search_history') || '[]'); }
    catch (e) { wangye_history = []; }
    var box = document.getElementById('wangye_history');
    box.innerHTML = wangye_history.length
      ? wangye_history.map(function (k) {
          return '<button class="wangye_history_item" data-wangye-his="' + wangye.escape(k) + '">' + wangye.escape(k) + '</button>';
        }).join('')
      : '<p class="wangye_empty" style="padding:8px 0;text-align:left">暂无搜索记录</p>';
    box.querySelectorAll('[data-wangye-his]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.getElementById('wangye_search_input').value = btn.dataset.wangyeHis;
        wangye_doSearch(btn.dataset.wangyeHis, false, '', '');
      });
    });
    document.getElementById('wangye_history_section').style.display = wangye_history.length ? '' : 'none';
  }

  function wangye_saveHistory(kw) {
    wangye_history = wangye_history.filter(function (k) { return k !== kw; });
    wangye_history.unshift(kw);
    localStorage.setItem('wangye_search_history', JSON.stringify(wangye_history.slice(0, 8)));
    wangye_loadHistory();
  }

  function wangye_showBrowse() {
    wangye_activeCat = '';
    document.getElementById('wangye_search_results').style.display = 'none';
    document.getElementById('wangye_search_categories').style.display = '';
    document.getElementById('wangye_history_section').style.display = wangye_history.length ? '' : 'none';
  }

  function wangye_render(data, title) {
    var songs = data.songs || [];
    var albums = data.list || [];
    wangye_lastSongs = songs.map(function (s) {
      return { id: s.id, title: s.title, artist: s.artist, album: s.album, albumId: s.albumId, cover: s.cover, duration: s.duration };
    });
    document.getElementById('wangye_result_title').textContent = title;
    document.getElementById('wangye_result_count').textContent = '共 ' + (songs.length + albums.length) + ' 项';
    var songBox = document.getElementById('wangye_song_results');
    if (!songs.length && !albums.length) {
      songBox.innerHTML = '<p class="wangye_empty">没有找到相关内容，换个关键词试试</p>';
      document.getElementById('wangye_result').innerHTML = '';
    } else {
      songBox.innerHTML = (songs.length ? '<h3 class="wangye_result_sub">歌曲</h3>' + songs.map(wangye_songRow).join('') : '') +
        (albums.length ? '<h3 class="wangye_result_sub" style="margin-top:16px">专辑</h3>' : '');
      document.getElementById('wangye_result').innerHTML = albums.map(wangye_albumCard).join('');
    }
    songBox.querySelectorAll('[data-wangye-song-index]').forEach(function (row) {
      row.addEventListener('click', function () {
        var queue = wangye_lastSongs.slice();
        var idx = Number(row.dataset.wangyeSongIndex);
        wangye.setNow(queue[idx], queue);
        wangye.toast('正在播放：' + queue[idx].title);
      });
    });
    document.getElementById('wangye_search_categories').style.display = 'none';
    document.getElementById('wangye_history_section').style.display = 'none';
    document.getElementById('wangye_search_results').style.display = '';
  }

  function wangye_doSearch(kw, save, cat, label) {
    if (!kw && !cat) return;
    if (kw && save !== false) wangye_saveHistory(kw);
    wangye_activeCat = cat || '';
    var songBox = document.getElementById('wangye_song_results');
    songBox.innerHTML = wangye.skeletonRows(3);
    document.getElementById('wangye_result').innerHTML = wangye.skeletonCards(2);
    document.getElementById('wangye_result_title').textContent = '搜索中…';
    document.getElementById('wangye_result_count').textContent = '';
    document.getElementById('wangye_search_categories').style.display = 'none';
    document.getElementById('wangye_history_section').style.display = 'none';
    document.getElementById('wangye_search_results').style.display = '';
    var q = '/search?';
    if (kw) q += 'kw=' + encodeURIComponent(kw);
    if (cat) q += (kw ? '&' : '') + 'category=' + encodeURIComponent(cat);
    wangye.request(q).then(function (res) {
      if (res.code !== 0) { wangye.toast(res.message); return; }
      wangye_render(res.data, label || ('“' + kw + '”的结果'));
    });
  }

  function wangye_bindCategories() {
    document.querySelectorAll('[data-wangye-cat]').forEach(function (card) {
      card.addEventListener('click', function () {
        var label = card.dataset.wangyeLabel;
        document.getElementById('wangye_search_input').value = label;
        wangye_doSearch('', false, card.dataset.wangyeCat, label + ' · 分类结果');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wangye.mountTabbar('search');
    wangye_loadHistory();
    wangye_bindCategories();
    var input = document.getElementById('wangye_search_input');
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        clearTimeout(wangye_debounce);
        var kw = input.value.trim();
        if (kw) wangye_doSearch(kw, true, '', '');
        else wangye_showBrowse();
      }
    });
    input.addEventListener('input', function () {
      clearTimeout(wangye_debounce);
      var kw = input.value.trim();
      if (!kw) { wangye_showBrowse(); return; }
      wangye_debounce = setTimeout(function () { wangye_doSearch(kw, false, '', ''); }, 300);
    });
    document.getElementById('wangye_clear_history').addEventListener('click', function () {
      localStorage.removeItem('wangye_search_history');
      wangye_history = [];
      wangye_loadHistory();
      wangye.toast('已清除搜索历史');
    });
    var wangye_initial = wangye.param('kw');
    if (wangye_initial) {
      input.value = wangye_initial;
      wangye_doSearch(wangye_initial, false, '', '');
    }
  });
})();
