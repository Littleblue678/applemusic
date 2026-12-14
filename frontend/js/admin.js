/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07
   功能：后台脚本——鉴权、仪表盘图表（canvas）、专辑/歌手/用户 CRUD、搜索与分页
   命名：变量与函数均以 wangye_ 开头 */
(function () {
  'use strict';

  var wangye_tab = 'albums';
  var wangye_page = 1;
  var wangye_size = 4;
  var wangye_kw = '';
  var wangye_rows = [];
  var wangye_artists = [];
  var wangye_editing = null;

  function wangye_api(path, options) {
    return wangye.request(path, Object.assign({ redirect: false }, options || {}));
  }

  // ---------- 鉴权：仅管理员可进入 ----------
  function wangye_guard() {
    return wangye_api('/user/profile').then(function (res) {
      if (res.code !== 0) {
        location.href = 'login.html';
        return Promise.reject(new Error('no auth'));
      }
      if (res.data.role !== 'admin') {
        // 普通用户即使已登录前台，也无权进入后台
        location.href = 'login.html?denied=1';
        return Promise.reject(new Error('not admin'));
      }
      var wangye_who = document.getElementById('wangye_admin_who');
      if (wangye_who) wangye_who.textContent = '当前管理员：' + res.data.username + '（管理员）';
      var wangye_loading = document.getElementById('wangye_admin_loading');
      if (wangye_loading) wangye_loading.remove();
      document.body.classList.add('is_ready');
      return res.data;
    });
  }

  // ---------- 统计 + 图表 ----------
  function wangye_loadOverview() {
    return wangye_api('/admin/overview').then(function (res) {
      if (res.code !== 0) { wangye.toast(res.message); return; }
      var d = res.data;
      document.getElementById('wangye_admin_stats').innerHTML = [
        ['专辑总数', d.albums], ['歌曲总数', d.songs], ['注册用户', d.users], ['评论总数', d.comments]
      ].map(function (x) {
        return '<div class="wangye_admin_stat"><div class="wangye_admin_stat_label">' + x[0] + '</div>' +
          '<div class="wangye_admin_stat_num">' + x[1] + '</div></div>';
      }).join('');
      wangye_drawChart(d.category);
      document.getElementById('wangye_chart_tip').textContent = '共 ' + d.category.length + ' 个分类';
    });
  }

  function wangye_loadArtists() {
    return wangye_api('/admin/artists').then(function (res) {
      if (res.code === 0) wangye_artists = res.data.list;
    });
  }

  function wangye_drawChart(data) {
    var canvas = document.getElementById('wangye_chart');
    var wangye_ctx = canvas.getContext('2d');
    var wangye_w = canvas.width;
    var wangye_h = canvas.height;
    var wangye_max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
    var wangye_start = null;
    function frame(ts) {
      if (!wangye_start) wangye_start = ts;
      var p = Math.min(1, (ts - wangye_start) / 700);
      var ease = 1 - Math.pow(1 - p, 3);
      wangye_ctx.clearRect(0, 0, wangye_w, wangye_h);
      var pad = 46;
      var barW = (wangye_w - pad * 2) / data.length * 0.46;
      var gap = (wangye_w - pad * 2) / data.length;
      wangye_ctx.strokeStyle = '#2b2b30';
      wangye_ctx.beginPath();
      wangye_ctx.moveTo(pad, wangye_h - 40);
      wangye_ctx.lineTo(wangye_w - pad, wangye_h - 40);
      wangye_ctx.stroke();
      data.forEach(function (d, i) {
        var h = (d.value / wangye_max) * (wangye_h - 110) * ease;
        var x = pad + gap * i + (gap - barW) / 2;
        var y = wangye_h - 40 - h;
        var grad = wangye_ctx.createLinearGradient(0, y, 0, wangye_h - 40);
        grad.addColorStop(0, '#fa2d48');
        grad.addColorStop(1, '#7b2ff7');
        wangye_ctx.fillStyle = grad;
        wangye_ctx.beginPath();
        wangye_ctx.roundRect(x, y, barW, h, 8);
        wangye_ctx.fill();
        wangye_ctx.fillStyle = '#f5f5f7';
        wangye_ctx.font = '20px -apple-system, sans-serif';
        wangye_ctx.textAlign = 'center';
        wangye_ctx.fillText(d.value, x + barW / 2, y - 12);
        wangye_ctx.fillStyle = '#9a9aa2';
        wangye_ctx.font = '19px -apple-system, sans-serif';
        wangye_ctx.fillText(d.name, x + barW / 2, wangye_h - 14);
      });
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- 表格 ----------
  function wangye_loadTab() {
    wangye_page = 1;
    return wangye_refresh();
  }

  function wangye_refresh() {
    if (wangye_tab === 'albums') {
      return wangye_api('/admin/albums?page=' + wangye_page + '&size=' + wangye_size + (wangye_kw ? '&kw=' + encodeURIComponent(wangye_kw) : '')).then(function (res) {
        if (res.code !== 0) { wangye.toast(res.message); return; }
        wangye_rows = res.data.list;
        wangye_renderAlbums(res.data.total);
      });
    }
    if (wangye_tab === 'artists') {
      return wangye_api('/admin/artists' + (wangye_kw ? '?kw=' + encodeURIComponent(wangye_kw) : '')).then(function (res) {
        if (res.code !== 0) { wangye.toast(res.message); return; }
        wangye_rows = res.data.list;
        wangye_renderPaged(wangye_rows.length);
      });
    }
    return wangye_api('/admin/users' + (wangye_kw ? '?kw=' + encodeURIComponent(wangye_kw) : '')).then(function (res) {
      if (res.code !== 0) { wangye.toast(res.message); return; }
      wangye_rows = res.data.list;
      wangye_renderPaged(wangye_rows.length);
    });
  }

  function wangye_renderAlbums(total) {
    var table = document.getElementById('wangye_admin_table');
    table.innerHTML = '<thead><tr><th>封面</th><th>专辑</th><th>歌手</th><th>分类</th><th>年份</th><th>播放量</th><th>操作</th></tr></thead><tbody>' +
      wangye_rows.map(function (a) {
        return '<tr><td><img src="../' + a.cover + '" alt=""></td><td>' + wangye.escape(a.title) + '</td>' +
          '<td>' + wangye.escape(a.artist) + '</td><td>' + wangye.escape(a.category) + '</td><td>' + a.year + '</td>' +
          '<td>' + a.playCount + '</td><td><button class="wangye_link_btn" data-wangye-edit="' + a.id + '">编辑</button> ' +
          '<button class="wangye_link_btn" data-wangye-del="' + a.id + '">删除</button></td></tr>';
      }).join('') + '</tbody>';
    wangye_bindRowActions();
    wangye_renderPager(total, 'albums');
  }

  function wangye_renderPaged(total) {
    var pages = Math.max(1, Math.ceil(total / wangye_size));
    if (wangye_page > pages) wangye_page = pages;
    var start = (wangye_page - 1) * wangye_size;
    var list = wangye_rows.slice(start, start + wangye_size);
    var table = document.getElementById('wangye_admin_table');
    if (wangye_tab === 'artists') {
      table.innerHTML = '<thead><tr><th>ID</th><th>歌手</th><th>简介</th><th>专辑数</th><th>操作</th></tr></thead><tbody>' +
        list.map(function (a) {
          return '<tr><td>' + a.id + '</td><td>' + wangye.escape(a.name) + '</td><td>' + wangye.escape(a.intro || '') + '</td>' +
            '<td>' + a.albums + '</td><td><button class="wangye_link_btn" data-wangye-edit="' + a.id + '">编辑</button> ' +
            '<button class="wangye_link_btn" data-wangye-del="' + a.id + '">删除</button></td></tr>';
        }).join('') + '</tbody>';
    } else {
      table.innerHTML = '<thead><tr><th>ID</th><th>用户名</th><th>昵称</th><th>角色</th><th>注册时间</th><th>操作</th></tr></thead><tbody>' +
        list.map(function (u) {
          return '<tr><td>' + u.id + '</td><td>' + wangye.escape(u.username) + '</td><td>' + wangye.escape(u.nickname) + '</td>' +
            '<td>' + (u.role === 'admin' ? '管理员' : '普通用户') + '</td><td>' + u.created_at + '</td>' +
            '<td><button class="wangye_link_btn" data-wangye-edit="' + u.id + '">编辑</button> ' +
            '<button class="wangye_link_btn" data-wangye-del="' + u.id + '">删除</button></td></tr>';
        }).join('') + '</tbody>';
    }
    wangye_bindRowActions();
    wangye_renderPager(total, wangye_tab);
  }

  function wangye_renderPager(total, kind) {
    var pages = Math.max(1, Math.ceil(total / wangye_size));
    document.getElementById('wangye_admin_pager').innerHTML =
      '<span>共 ' + total + ' 条 · 第 ' + wangye_page + ' / ' + pages + ' 页</span>' +
      '<button data-wangye-prev ' + (wangye_page <= 1 ? 'disabled' : '') + '>上一页</button>' +
      '<button data-wangye-next ' + (wangye_page >= pages ? 'disabled' : '') + '>下一页</button>';
    document.querySelector('[data-wangye-prev]').addEventListener('click', function () {
      if (wangye_page > 1) { wangye_page--; wangye_refresh(); }
    });
    document.querySelector('[data-wangye-next]').addEventListener('click', function () {
      if (wangye_page < pages) { wangye_page++; wangye_refresh(); }
    });
  }

  function wangye_bindRowActions() {
    document.querySelectorAll('[data-wangye-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () { wangye_openEdit(btn.dataset.wangyeEdit); });
    });
    document.querySelectorAll('[data-wangye-del]').forEach(function (btn) {
      btn.addEventListener('click', function () { wangye_remove(btn.dataset.wangyeDel); });
    });
  }

  // ---------- 弹窗 ----------
  function wangye_modalField(label, name, value, type) {
    return '<div class="wangye_field"><label>' + label + '</label>' +
      (type === 'textarea'
        ? '<textarea class="wangye_input" name="' + name + '" rows="3">' + wangye.escape(value || '') + '</textarea>'
        : '<input class="wangye_input" name="' + name + '" type="' + (type || 'text') + '" value="' + wangye.escape(value == null ? '' : value) + '">') +
      '</div>';
  }

  function wangye_modalSelect(label, name, options, value) {
    return '<div class="wangye_field"><label>' + label + '</label><select class="wangye_input" name="' + name + '">' +
      options.map(function (o) {
        return '<option value="' + wangye.escape(o.value) + '"' + (String(o.value) === String(value) ? ' selected' : '') + '>' +
          wangye.escape(o.label) + '</option>';
      }).join('') + '</select></div>';
  }

  function wangye_openEdit(id) {
    wangye_editing = id ? Number(id) : null;
    var form = document.getElementById('wangye_modal_form');
    document.getElementById('wangye_modal_title').textContent = (wangye_editing ? '编辑' : '新增') + ({ albums: '专辑', artists: '歌手', users: '用户' }[wangye_tab]);
    var row = wangye_editing ? wangye_rows.find(function (r) { return r.id === wangye_editing; }) : null;

    if (wangye_tab === 'albums') {
      var wangye_artistOptions = wangye_artists.map(function (a) { return { value: a.id, label: a.name }; });
      var wangye_artistField = wangye_artistOptions.length
        ? wangye_modalSelect('歌手', 'artistId', wangye_artistOptions, row ? row.artistId : wangye_artistOptions[0].value)
        : wangye_modalField('歌手 ID', 'artistId', row ? row.artistId : 1);
      var wangye_categories = ['华语流行', '粤语流行', '国际流行', 'R&B', '摇滚', '说唱'];
      if (row && wangye_categories.indexOf(row.category) < 0) wangye_categories.push(row.category);
      form.innerHTML = wangye_modalField('专辑名称', 'title', row ? row.title : '') +
        wangye_artistField +
        wangye_modalSelect('分类', 'category', wangye_categories.map(function (c) { return { value: c, label: c }; }), row ? row.category : '华语流行') +
        wangye_modalField('封面路径', 'cover', row ? row.cover : 'images/covers/yongxuan.jpg') +
        wangye_modalField('年份', 'year', row ? row.year : '2026') +
        wangye_modalField('播放量', 'playCount', row ? row.playCount : 0, 'number') +
        wangye_modalField('简介', 'intro', row ? row.intro : '', 'textarea');
    } else if (wangye_tab === 'artists') {
      form.innerHTML = wangye_modalField('歌手名称', 'name', row ? row.name : '') +
        wangye_modalField('简介', 'intro', row ? row.intro : '', 'textarea');
    } else {
      form.innerHTML = wangye_modalField('昵称', 'nickname', row ? row.nickname : '') +
        '<div class="wangye_field"><label>角色</label><select class="wangye_input" name="role">' +
        '<option value="user"' + (row && row.role === 'user' ? ' selected' : '') + '>普通用户</option>' +
        '<option value="admin"' + (row && row.role === 'admin' ? ' selected' : '') + '>管理员</option></select></div>';
    }
    document.getElementById('wangye_modal').classList.add('is_show');
  }

  function wangye_closeModal() {
    document.getElementById('wangye_modal').classList.remove('is_show');
  }

  function wangye_save() {
    var form = document.getElementById('wangye_modal_form');
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    var req;
    if (wangye_tab === 'albums') {
      req = wangye_editing
        ? wangye_api('/admin/albums?id=' + wangye_editing, { method: 'PUT', body: data })
        : wangye_api('/admin/albums', { method: 'POST', body: data });
    } else if (wangye_tab === 'artists') {
      req = wangye_editing
        ? wangye_api('/admin/artists?id=' + wangye_editing, { method: 'PUT', body: data })
        : wangye_api('/admin/artists', { method: 'POST', body: data });
    } else {
      req = wangye_api('/admin/users?id=' + wangye_editing, { method: 'PUT', body: data });
    }
    req.then(function (res) {
      if (res.code !== 0) { wangye.toast(res.message); return; }
      wangye.toast('保存成功');
      wangye_closeModal();
      if (wangye_tab === 'artists') wangye_loadArtists();
      wangye_refresh();
      wangye_loadOverview();
    });
  }

  function wangye_remove(id) {
    var wangye_target = wangye_rows.find(function (r) { return String(r.id) === String(id); });
    var wangye_msg = '确定删除这条记录吗？';
    if (wangye_tab === 'artists' && wangye_target && wangye_target.albums > 0) {
      wangye_msg = '该歌手下有 ' + wangye_target.albums + ' 张专辑，删除歌手会同时删除其专辑、歌曲、评论和收藏，确定继续吗？';
    }
    if (!confirm(wangye_msg)) return;
    var url = { albums: '/admin/albums', artists: '/admin/artists', users: '/admin/users' }[wangye_tab] + '?id=' + id;
    wangye_api(url, { method: 'DELETE' }).then(function (res) {
      if (res.code !== 0) { wangye.toast(res.message); return; }
      wangye.toast('已删除');
      if (wangye_tab === 'artists') wangye_loadArtists();
      wangye_refresh();
      wangye_loadOverview();
    });
  }

  // ---------- 初始化 ----------
  document.addEventListener('DOMContentLoaded', function () {
    wangye_guard().then(function () {
      wangye_loadOverview();
      wangye_loadArtists();
      wangye_refresh();

      document.querySelectorAll('[data-wangye-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          wangye_tab = btn.dataset.wangyeTab;
          wangye_kw = '';
          document.getElementById('wangye_admin_kw').value = '';
          document.querySelectorAll('[data-wangye-tab]').forEach(function (b) { b.classList.toggle('is_on', b === btn); });
          wangye_loadTab();
        });
      });
      document.getElementById('wangye_admin_search').addEventListener('click', function () {
        wangye_kw = document.getElementById('wangye_admin_kw').value.trim();
        wangye_loadTab();
      });
      document.getElementById('wangye_admin_kw').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') document.getElementById('wangye_admin_search').click();
      });
      document.getElementById('wangye_admin_add').addEventListener('click', function () { wangye_openEdit(null); });
      document.getElementById('wangye_modal_cancel').addEventListener('click', wangye_closeModal);
      document.getElementById('wangye_modal_save').addEventListener('click', wangye_save);
      document.getElementById('wangye_modal').addEventListener('click', function (e) {
        if (e.target.id === 'wangye_modal') wangye_closeModal();
      });
      document.getElementById('wangye_admin_logout').addEventListener('click', function () {
        wangye.clearAuth();
        location.href = 'login.html';
      });
    }).catch(function () {});
  });
})();
