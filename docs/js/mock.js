/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
   功能：GitHub Pages 静态演示版的本地模拟接口
   简介：读取 docs/data/db.json 快照，在浏览器内模拟 albums/search/login/
        favorites/comments/admin 等接口；数据修改保存在 localStorage。
   命名：所有函数与变量以 wangye 开头。 */
(function () {
  'use strict';

  // 线上后端地址：填入公网后端地址（不带结尾斜杠）后，静态站直接请求真实后端，实现跨设备共享
  // 例：window.WANGYE_API_BASE = 'https://applemusic-api.onrender.com';
  // 留空则使用下面的浏览器内模拟接口，数据只存在本机 localStorage
  window.WANGYE_API_BASE = window.WANGYE_API_BASE || '';

  var wangyeMockScript = document.currentScript ? document.currentScript.src : location.href;
  var wangyeMockBase = wangyeMockScript.replace(/js\/mock\.js(\?.*)?$/, '');
  var wangyeMockKey = 'wangye_mock_db_v3';
  var wangyeMockDb = null;
  var wangyeMockPromise = null;

  function wangyeMockLoad() {
    if (wangyeMockDb) return Promise.resolve(wangyeMockDb);
    if (!wangyeMockPromise) {
      wangyeMockPromise = fetch(wangyeMockBase + 'data/db.json', { cache: 'no-store' })
        .then(function (res) { return res.json(); })
        .then(function (src) { wangyeMockDb = wangyeMockSeed(src); return wangyeMockDb; })
        .catch(function (err) { wangyeMockPromise = null; throw err; });
    }
    return wangyeMockPromise;
  }

  function wangyeMockSeed(src) {
    var wangyeSaved = null;
    try { wangyeSaved = JSON.parse(localStorage.getItem(wangyeMockKey) || 'null'); } catch (e) { wangyeSaved = null; }
    if (wangyeSaved && wangyeSaved.albums && wangyeSaved.albums.length) return wangyeSaved;
    var wangyeDb = JSON.parse(JSON.stringify(src));
    wangyeDb.users.forEach(function (u) {
      if (!u.password) {
        u.password = u.username === 'admin' ? 'admin123' : (u.username === 'wangye' ? '123456' : '123456');
      }
    });
    wangyeDb.favorites = wangyeDb.favorites || [];
    wangyeDb.comments = wangyeDb.comments || [];
    return wangyeDb;
  }

  function wangyeMockSave() {
    try { localStorage.setItem(wangyeMockKey, JSON.stringify(wangyeMockDb)); } catch (e) { /* 忽略容量异常 */ }
  }

  function wangyeMockOk(data) { return { code: 0, message: 'ok', data: data }; }
  function wangyeMockFail(code, message) { return { code: code, message: message, data: null }; }

  function wangyeMockUser() {
    try { return JSON.parse(localStorage.getItem('wangye_user') || 'null'); } catch (e) { return null; }
  }

  function wangyeMockArtist(id) {
    for (var i = 0; i < wangyeMockDb.artists.length; i++) {
      if (wangyeMockDb.artists[i].id === id) return wangyeMockDb.artists[i];
    }
    return null;
  }

  function wangyeMockAlbumRow(a) {
    var wangyeAr = wangyeMockArtist(a.artist_id);
    return {
      id: a.id, title: a.title, artist: wangyeAr ? wangyeAr.name : '',
      artistId: a.artist_id, category: a.category, cover: a.cover,
      intro: a.intro, year: a.year, playCount: a.play_count, createdAt: a.created_at
    };
  }

  function wangyeMockNextId(list) {
    var wangyeMax = 0;
    list.forEach(function (item) { if (item.id > wangyeMax) wangyeMax = item.id; });
    return wangyeMax + 1;
  }

  function wangyeMockListAlbums(query) {
    var wangyePage = Math.max(1, parseInt(query.page || '1', 10) || 1);
    var wangyeSize = Math.min(20, Math.max(1, parseInt(query.size || '6', 10) || 6));
    var wangyeCat = query.category || '';
    var wangyeKw = (query.kw || '').trim().toLowerCase();
    var wangyeList = wangyeMockDb.albums.filter(function (a) {
      var wangyeAr = wangyeMockArtist(a.artist_id);
      if (wangyeCat && wangyeCat !== '全部' && a.category !== wangyeCat) return false;
      if (wangyeKw) {
        var wangyeText = (a.title + ' ' + (wangyeAr ? wangyeAr.name : '')).toLowerCase();
        if (wangyeText.indexOf(wangyeKw) < 0) return false;
      }
      return true;
    });
    if (query.sort === 'new') {
      wangyeList = wangyeList.slice().sort(function (a, b) {
        return String(b.year).localeCompare(String(a.year)) || (b.id - a.id);
      });
    } else {
      wangyeList = wangyeList.slice().sort(function (a, b) {
        return (b.play_count - a.play_count) || (a.id - b.id);
      });
    }
    var wangyeTotal = wangyeList.length;
    wangyeList = wangyeList.slice((wangyePage - 1) * wangyeSize, wangyePage * wangyeSize);
    return { total: wangyeTotal, page: wangyePage, size: wangyeSize, list: wangyeList.map(wangyeMockAlbumRow) };
  }

  function wangyeMockSearch(query) {
    var wangyeKw = (query.kw || '').trim().toLowerCase();
    var wangyeCat = (query.category || '').trim();
    if (!wangyeKw && !wangyeCat) return { total: 0, list: [], songs: [] };

    var wangyeAlbums = wangyeMockDb.albums.filter(function (a) {
      var wangyeAr = wangyeMockArtist(a.artist_id);
      var wangyeMatch = !wangyeKw || (a.title + ' ' + (wangyeAr ? wangyeAr.name : '') + ' ' + a.category).toLowerCase().indexOf(wangyeKw) >= 0;
      return wangyeMatch && (!wangyeCat || a.category === wangyeCat);
    }).sort(function (a, b) { return b.play_count - a.play_count; }).slice(0, 20);

    var wangyeSongs = wangyeMockDb.songs.filter(function (s) {
      var wangyeAlbum = null;
      for (var i = 0; i < wangyeMockDb.albums.length; i++) {
        if (wangyeMockDb.albums[i].id === s.album_id) { wangyeAlbum = wangyeMockDb.albums[i]; break; }
      }
      if (!wangyeAlbum) return false;
      var wangyeAr = wangyeMockArtist(wangyeAlbum.artist_id);
      var wangyeText = (s.title + ' ' + wangyeAlbum.title + ' ' + (wangyeAr ? wangyeAr.name : '')).toLowerCase();
      return (!wangyeKw || wangyeText.indexOf(wangyeKw) >= 0) && (!wangyeCat || wangyeAlbum.category === wangyeCat);
    }).slice(0, 20).map(function (s) {
      var wangyeAlbum = null;
      for (var i = 0; i < wangyeMockDb.albums.length; i++) {
        if (wangyeMockDb.albums[i].id === s.album_id) { wangyeAlbum = wangyeMockDb.albums[i]; break; }
      }
      var wangyeAr = wangyeAlbum ? wangyeMockArtist(wangyeAlbum.artist_id) : null;
      return {
        id: s.id, title: s.title, duration: s.duration, track_no: s.track_no,
        albumId: s.album_id, album: wangyeAlbum ? wangyeAlbum.title : '',
        cover: wangyeAlbum ? wangyeAlbum.cover : '',
        artist: wangyeAr ? wangyeAr.name : ''
      };
    });

    return {
      total: wangyeAlbums.length + wangyeSongs.length,
      list: wangyeAlbums.map(wangyeMockAlbumRow),
      songs: wangyeSongs
    };
  }

  function wangyeMockAlbumDetail(id) {
    var wangyeAlbum = null;
    for (var i = 0; i < wangyeMockDb.albums.length; i++) {
      if (wangyeMockDb.albums[i].id === id) { wangyeAlbum = wangyeMockDb.albums[i]; break; }
    }
    if (!wangyeAlbum) return null;
    wangyeAlbum.play_count = (wangyeAlbum.play_count || 0) + 1;
    wangyeMockSave();
    var wangyeAr = wangyeMockArtist(wangyeAlbum.artist_id);
    var wangyeData = wangyeMockAlbumRow(wangyeAlbum);
    wangyeData.artistIntro = wangyeAr ? wangyeAr.intro : '';
    wangyeData.songs = wangyeMockDb.songs.filter(function (s) { return s.album_id === id; })
      .sort(function (a, b) { return a.track_no - b.track_no; });
    wangyeData.related = wangyeMockDb.albums.filter(function (a) {
      return a.category === wangyeAlbum.category && a.id !== id;
    }).slice(0, 4).map(wangyeMockAlbumRow);
    return wangyeData;
  }

  function wangyeMockLogin(body) {
    var wangyeName = (body.username || '').trim();
    var wangyeUser = null;
    for (var i = 0; i < wangyeMockDb.users.length; i++) {
      if (wangyeMockDb.users[i].username === wangyeName && wangyeMockDb.users[i].password === (body.password || '')) {
        wangyeUser = wangyeMockDb.users[i];
        break;
      }
    }
    if (!wangyeUser) return wangyeMockFail(400, '用户名或密码错误');
    var wangyeSafe = { id: wangyeUser.id, username: wangyeUser.username, nickname: wangyeUser.nickname, role: wangyeUser.role };
    return wangyeMockOk({ token: 'mock-token-' + wangyeUser.id, user: wangyeSafe });
  }

  function wangyeMockRegister(body) {
    var wangyeName = (body.username || '').trim();
    var wangyePassword = body.password || '';
    var wangyeNick = (body.nickname || wangyeName).trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(wangyeName)) return wangyeMockFail(400, '用户名需为 3-16 位字母、数字或下划线');
    if (wangyePassword.length < 6) return wangyeMockFail(400, '密码至少 6 位');
    for (var i = 0; i < wangyeMockDb.users.length; i++) {
      if (wangyeMockDb.users[i].username === wangyeName) return wangyeMockFail(400, '用户名已存在');
    }
    var wangyeUser = {
      id: wangyeMockNextId(wangyeMockDb.users), username: wangyeName, password: wangyePassword,
      nickname: wangyeNick, role: 'user', created_at: new Date().toISOString()
    };
    wangyeMockDb.users.push(wangyeUser);
    wangyeMockSave();
    var wangyeSafe = { id: wangyeUser.id, username: wangyeUser.username, nickname: wangyeUser.nickname, role: wangyeUser.role };
    return wangyeMockOk({ token: 'mock-token-' + wangyeUser.id, user: wangyeSafe });
  }

  function wangyeMockFavorites() {
    var wangyeMe = wangyeMockUser();
    return wangyeMockDb.favorites.filter(function (f) { return f.user_id === wangyeMe.id; }).map(function (f) {
      for (var i = 0; i < wangyeMockDb.albums.length; i++) {
        if (wangyeMockDb.albums[i].id === f.album_id) return wangyeMockAlbumRow(wangyeMockDb.albums[i]);
      }
      return null;
    }).filter(Boolean);
  }

  function wangyeMockComments(albumId) {
    return wangyeMockDb.comments.filter(function (c) { return c.album_id === albumId; }).map(function (c) {
      var wangyeNick = '';
      for (var i = 0; i < wangyeMockDb.users.length; i++) {
        if (wangyeMockDb.users[i].id === c.user_id) { wangyeNick = wangyeMockDb.users[i].nickname; break; }
      }
      return {
        id: c.id, user_id: c.user_id, album_id: c.album_id, content: c.content,
        rating: c.rating, created_at: c.created_at, nickname: wangyeNick
      };
    }).sort(function (a, b) { return b.id - a.id; });
  }

  function wangyeMockLlm(body) {
    var wangyeMood = (body.mood || '').trim();
    var wangyeMap = [
      { keys: ['失眠', '深夜', '夜'], category: 'R&B', tip: '低频与氛围铺底，适合放松神经' },
      { keys: ['通勤', '开车', '路上'], category: '国际流行', tip: '节奏稳定，适合移动中听' },
      { keys: ['清晨', '早起', '咖啡'], category: '华语流行', tip: '明亮的旋律与轻快人声' },
      { keys: ['安静', '看书', '学习'], category: '华语流行', tip: '干净的编曲与细腻唱腔' },
      { keys: ['旅行', '山', '自然'], category: '摇滚', tip: '有力量感的乐队作品' }
    ];
    var wangyePick = null;
    for (var i = 0; i < wangyeMap.length; i++) {
      var wangyeHit = wangyeMap[i].keys.some(function (k) { return wangyeMood.indexOf(k) >= 0; });
      if (wangyeHit) { wangyePick = wangyeMap[i]; break; }
    }
    if (!wangyePick) wangyePick = { category: '华语流行', tip: '从热门专辑里挑了一张，先听听看' };
    var wangyeList = wangyeMockDb.albums.filter(function (a) { return a.category === wangyePick.category; })
      .sort(function (a, b) { return b.play_count - a.play_count; }).slice(0, 3);
    if (wangyeList.length < 2) {
      var wangyeMore = wangyeMockDb.albums.filter(function (a) { return a.category !== wangyePick.category; })
        .sort(function (a, b) { return b.play_count - a.play_count; }).slice(0, 2 - wangyeList.length);
      wangyeList = wangyeList.concat(wangyeMore);
    }
    return {
      reply: wangyeMood ? '根据你说的「' + wangyeMood + '」，推荐听听' + wangyePick.category + '类专辑，' + wangyePick.tip + '。'
        : '说说你现在的心情或场景，我来推荐一张专辑。',
      tip: wangyePick.tip,
      list: wangyeList.map(wangyeMockAlbumRow)
    };
  }

  function wangyeMockAdminOk() {
    var wangyeMe = wangyeMockUser();
    return !!(wangyeMe && wangyeMe.role === 'admin');
  }

  function wangyeMockOverview() {
    var wangyeCategory = [];
    wangyeMockDb.albums.forEach(function (a) {
      var wangyeFound = null;
      for (var i = 0; i < wangyeCategory.length; i++) {
        if (wangyeCategory[i].name === a.category) { wangyeFound = wangyeCategory[i]; break; }
      }
      if (wangyeFound) wangyeFound.value++;
      else wangyeCategory.push({ name: a.category, value: 1 });
    });
    wangyeCategory.sort(function (a, b) { return b.value - a.value; });
    return {
      albums: wangyeMockDb.albums.length,
      songs: wangyeMockDb.songs.length,
      users: wangyeMockDb.users.length,
      comments: wangyeMockDb.comments.length,
      category: wangyeCategory,
      plays: wangyeMockDb.albums.slice().sort(function (a, b) { return b.play_count - a.play_count; })
        .slice(0, 6).map(function (a) { return { name: a.title, value: a.play_count }; })
    };
  }

  function wangyeMockRequest(path, options) {
    options = options || {};
    var wangyeMethod = (options.method || 'GET').toUpperCase();
    if (path.indexOf('/') !== 0) path = '/' + path;
    if (path.indexOf('/api/') !== 0) path = '/api' + path;
    var wangyeUrl = new URL(path, 'https://mock.local');
    var wangyePath = wangyeUrl.pathname;
    var wangyeQuery = Object.fromEntries(wangyeUrl.searchParams);
    var wangyeBody = options.body || {};
    var wangyeMe = wangyeMockUser();

    return wangyeMockLoad().then(function () {
      // ---------------- 前台 ----------------
      if (wangyeMethod === 'GET' && wangyePath === '/api/albums/list') {
        return wangyeMockOk(wangyeMockListAlbums(wangyeQuery));
      }
      if (wangyeMethod === 'GET' && wangyePath === '/api/categories') {
        var wangyeCats = [];
        wangyeMockDb.albums.forEach(function (a) {
          var wangyeFound = null;
          for (var i = 0; i < wangyeCats.length; i++) {
            if (wangyeCats[i].category === a.category) { wangyeFound = wangyeCats[i]; break; }
          }
          if (wangyeFound) wangyeFound.n++;
          else wangyeCats.push({ category: a.category, n: 1 });
        });
        return wangyeMockOk(wangyeCats);
      }
      if (wangyeMethod === 'GET' && wangyePath === '/api/albums/detail') {
        var wangyeId = parseInt(wangyeQuery.id, 10);
        if (!wangyeId) return wangyeMockFail(400, '缺少 id 参数');
        var wangyeDetail = wangyeMockAlbumDetail(wangyeId);
        return wangyeDetail ? wangyeMockOk(wangyeDetail) : wangyeMockFail(404, '专辑不存在');
      }
      if (wangyeMethod === 'GET' && wangyePath === '/api/search') {
        return wangyeMockOk(wangyeMockSearch(wangyeQuery));
      }
      if (wangyeMethod === 'GET' && wangyePath === '/api/artists/list') {
        var wangyeArtists = wangyeMockDb.artists.map(function (ar) {
          var wangyeCount = wangyeMockDb.albums.filter(function (a) { return a.artist_id === ar.id; }).length;
          return { id: ar.id, name: ar.name, intro: ar.intro, albums: wangyeCount };
        }).sort(function (a, b) { return b.albums - a.albums; });
        return wangyeMockOk(wangyeArtists);
      }
      if (wangyeMethod === 'POST' && wangyePath === '/api/user/register') {
        return wangyeMockRegister(wangyeBody);
      }
      if (wangyeMethod === 'POST' && wangyePath === '/api/user/login') {
        return wangyeMockLogin(wangyeBody);
      }
      if (wangyeMethod === 'GET' && wangyePath === '/api/user/profile') {
        if (!wangyeMe) return wangyeMockFail(401, '未登录');
        var wangyeRow = null;
        for (var i = 0; i < wangyeMockDb.users.length; i++) {
          if (wangyeMockDb.users[i].id === wangyeMe.id) { wangyeRow = wangyeMockDb.users[i]; break; }
        }
        if (!wangyeRow) return wangyeMockFail(401, '用户不存在');
        return wangyeMockOk({
          id: wangyeRow.id, username: wangyeRow.username, nickname: wangyeRow.nickname,
          role: wangyeRow.role, createdAt: wangyeRow.created_at,
          favoriteCount: wangyeMockDb.favorites.filter(function (f) { return f.user_id === wangyeRow.id; }).length
        });
      }
      if (wangyePath === '/api/favorites') {
        if (!wangyeMe) return wangyeMockFail(401, '未登录');
        if (wangyeMethod === 'GET') return wangyeMockOk(wangyeMockFavorites());
        var wangyeAlbumId = parseInt(wangyeMethod === 'DELETE' ? wangyeQuery.albumId : wangyeBody.albumId, 10);
        if (wangyeMethod === 'POST') {
          if (!wangyeAlbumId) return wangyeMockFail(400, '缺少 albumId');
          var wangyeExists = wangyeMockDb.favorites.some(function (f) {
            return f.user_id === wangyeMe.id && f.album_id === wangyeAlbumId;
          });
          if (!wangyeExists) {
            wangyeMockDb.favorites.push({
              id: wangyeMockNextId(wangyeMockDb.favorites), user_id: wangyeMe.id,
              album_id: wangyeAlbumId, created_at: new Date().toISOString()
            });
            wangyeMockSave();
          }
          return wangyeMockOk({ favorited: true });
        }
        if (wangyeMethod === 'DELETE') {
          wangyeMockDb.favorites = wangyeMockDb.favorites.filter(function (f) {
            return !(f.user_id === wangyeMe.id && f.album_id === wangyeAlbumId);
          });
          wangyeMockSave();
          return wangyeMockOk({ favorited: false });
        }
      }
      if (wangyePath === '/api/comments') {
        if (wangyeMethod === 'GET') return wangyeMockOk(wangyeMockComments(parseInt(wangyeQuery.albumId, 10) || 0));
        if (!wangyeMe) return wangyeMockFail(401, '未登录');
        var wangyeCommentAlbum = parseInt(wangyeBody.albumId, 10);
        var wangyeContent = (wangyeBody.content || '').trim();
        if (!wangyeCommentAlbum || !wangyeContent) return wangyeMockFail(400, '参数不完整');
        if (wangyeContent.length > 200) return wangyeMockFail(400, '评论不超过 200 字');
        wangyeMockDb.comments.push({
          id: wangyeMockNextId(wangyeMockDb.comments), user_id: wangyeMe.id, album_id: wangyeCommentAlbum,
          content: wangyeContent, rating: Math.min(5, Math.max(1, parseInt(wangyeBody.rating || 5, 10))),
          created_at: new Date().toISOString()
        });
        wangyeMockSave();
        return wangyeMockOk({ created: true });
      }
      if (wangyeMethod === 'POST' && wangyePath === '/api/llm/recommend') {
        return wangyeMockOk(wangyeMockLlm(wangyeBody));
      }

      // ---------------- 后台 ----------------
      if (wangyePath.indexOf('/api/admin/') === 0) {
        if (!wangyeMockAdminOk()) return wangyeMockFail(401, '未登录或无权限');
        if (wangyePath === '/api/admin/overview' && wangyeMethod === 'GET') {
          return wangyeMockOk(wangyeMockOverview());
        }
        if (wangyePath === '/api/admin/albums') {
          if (wangyeMethod === 'GET') return wangyeMockOk(wangyeMockListAlbums(wangyeQuery));
          if (wangyeMethod === 'POST') {
            if (!wangyeBody.title || !wangyeBody.artistId || !wangyeBody.category) return wangyeMockFail(400, '标题、歌手、分类必填');
            var wangyeNewAlbum = {
              id: wangyeMockNextId(wangyeMockDb.albums), title: wangyeBody.title,
              artist_id: parseInt(wangyeBody.artistId, 10), category: wangyeBody.category,
              cover: wangyeBody.cover || 'images/album1.svg', intro: wangyeBody.intro || '',
              year: wangyeBody.year || '2026', play_count: parseInt(wangyeBody.playCount || 0, 10),
              created_at: new Date().toISOString()
            };
            wangyeMockDb.albums.push(wangyeNewAlbum);
            wangyeMockSave();
            return wangyeMockOk({ id: wangyeNewAlbum.id });
          }
          if (wangyeMethod === 'PUT') {
            var wangyeEditId = parseInt(wangyeQuery.id, 10);
            if (!wangyeEditId) return wangyeMockFail(400, '缺少 id');
            for (var ai = 0; ai < wangyeMockDb.albums.length; ai++) {
              if (wangyeMockDb.albums[ai].id === wangyeEditId) {
                var wangyeAl = wangyeMockDb.albums[ai];
                wangyeAl.title = wangyeBody.title;
                wangyeAl.artist_id = parseInt(wangyeBody.artistId, 10);
                wangyeAl.category = wangyeBody.category;
                wangyeAl.cover = wangyeBody.cover;
                wangyeAl.intro = wangyeBody.intro || '';
                wangyeAl.year = wangyeBody.year || '2026';
                wangyeAl.play_count = parseInt(wangyeBody.playCount || 0, 10);
                break;
              }
            }
            wangyeMockSave();
            return wangyeMockOk({ updated: true });
          }
          if (wangyeMethod === 'DELETE') {
            var wangyeDelId = parseInt(wangyeQuery.id, 10);
            wangyeMockDb.songs = wangyeMockDb.songs.filter(function (s) { return s.album_id !== wangyeDelId; });
            wangyeMockDb.comments = wangyeMockDb.comments.filter(function (c) { return c.album_id !== wangyeDelId; });
            wangyeMockDb.favorites = wangyeMockDb.favorites.filter(function (f) { return f.album_id !== wangyeDelId; });
            wangyeMockDb.albums = wangyeMockDb.albums.filter(function (a) { return a.id !== wangyeDelId; });
            wangyeMockSave();
            return wangyeMockOk({ deleted: true });
          }
        }
        if (wangyePath === '/api/admin/artists') {
          if (wangyeMethod === 'GET') {
            var wangyeKw = (wangyeQuery.kw || '').trim();
            var wangyeRows = wangyeMockDb.artists.filter(function (ar) {
              return !wangyeKw || ar.name.indexOf(wangyeKw) >= 0;
            }).map(function (ar) {
              return {
                id: ar.id, name: ar.name, intro: ar.intro,
                albums: wangyeMockDb.albums.filter(function (a) { return a.artist_id === ar.id; }).length
              };
            });
            return wangyeMockOk({ total: wangyeRows.length, list: wangyeRows });
          }
          if (wangyeMethod === 'POST') {
            if (!wangyeBody.name) return wangyeMockFail(400, '歌手名必填');
            var wangyeNewArtist = { id: wangyeMockNextId(wangyeMockDb.artists), name: wangyeBody.name, intro: wangyeBody.intro || '' };
            wangyeMockDb.artists.push(wangyeNewArtist);
            wangyeMockSave();
            return wangyeMockOk({ id: wangyeNewArtist.id });
          }
          if (wangyeMethod === 'PUT') {
            var wangyeArId = parseInt(wangyeQuery.id, 10);
            for (var ri = 0; ri < wangyeMockDb.artists.length; ri++) {
              if (wangyeMockDb.artists[ri].id === wangyeArId) {
                wangyeMockDb.artists[ri].name = wangyeBody.name;
                wangyeMockDb.artists[ri].intro = wangyeBody.intro || '';
                break;
              }
            }
            wangyeMockSave();
            return wangyeMockOk({ updated: true });
          }
          if (wangyeMethod === 'DELETE') {
            var wangyeArDel = parseInt(wangyeQuery.id, 10);
            // 与后端一致：删除歌手时级联删除其专辑、歌曲、评论与收藏
            var wangyeArAlbumIds = wangyeMockDb.albums.filter(function (a) { return a.artist_id === wangyeArDel; }).map(function (a) { return a.id; });
            wangyeMockDb.songs = wangyeMockDb.songs.filter(function (s) { return wangyeArAlbumIds.indexOf(s.album_id) < 0; });
            wangyeMockDb.comments = wangyeMockDb.comments.filter(function (c) { return wangyeArAlbumIds.indexOf(c.album_id) < 0; });
            wangyeMockDb.favorites = wangyeMockDb.favorites.filter(function (f) { return wangyeArAlbumIds.indexOf(f.album_id) < 0; });
            wangyeMockDb.albums = wangyeMockDb.albums.filter(function (a) { return a.artist_id !== wangyeArDel; });
            wangyeMockDb.artists = wangyeMockDb.artists.filter(function (ar) { return ar.id !== wangyeArDel; });
            wangyeMockSave();
            return wangyeMockOk({ deleted: true, albums: wangyeArAlbumIds.length });
          }
        }
        if (wangyePath === '/api/admin/users') {
          if (wangyeMethod === 'GET') {
            var wangyeUserKw = (wangyeQuery.kw || '').trim();
            var wangyeUserRows = wangyeMockDb.users.filter(function (u) {
              return !wangyeUserKw || u.username.indexOf(wangyeUserKw) >= 0 || (u.nickname || '').indexOf(wangyeUserKw) >= 0;
            }).map(function (u) {
              return { id: u.id, username: u.username, nickname: u.nickname, role: u.role, created_at: u.created_at };
            });
            return wangyeMockOk({ total: wangyeUserRows.length, list: wangyeUserRows });
          }
          if (wangyeMethod === 'PUT') {
            var wangyeUserId = parseInt(wangyeQuery.id, 10);
            if (wangyeMe && wangyeUserId === wangyeMe.id) return wangyeMockFail(400, '不能修改自己的角色');
            for (var ui = 0; ui < wangyeMockDb.users.length; ui++) {
              if (wangyeMockDb.users[ui].id === wangyeUserId) {
                wangyeMockDb.users[ui].nickname = wangyeBody.nickname || '';
                wangyeMockDb.users[ui].role = wangyeBody.role === 'admin' ? 'admin' : 'user';
                break;
              }
            }
            wangyeMockSave();
            return wangyeMockOk({ updated: true });
          }
          if (wangyeMethod === 'DELETE') {
            var wangyeUserDel = parseInt(wangyeQuery.id, 10);
            if (wangyeMe && wangyeUserDel === wangyeMe.id) return wangyeMockFail(400, '不能删除当前登录账号');
            wangyeMockDb.favorites = wangyeMockDb.favorites.filter(function (f) { return f.user_id !== wangyeUserDel; });
            wangyeMockDb.comments = wangyeMockDb.comments.filter(function (c) { return c.user_id !== wangyeUserDel; });
            wangyeMockDb.users = wangyeMockDb.users.filter(function (u) { return u.id !== wangyeUserDel; });
            wangyeMockSave();
            return wangyeMockOk({ deleted: true });
          }
        }
      }
      return wangyeMockFail(404, '接口不存在');
    }).catch(function () {
      return wangyeMockFail(-1, '静态数据加载失败，请刷新重试');
    });
  }

  window.wangyeMockRequest = wangyeMockRequest;
})();
