/* 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07
   功能：Apple Music 风格音乐站后端（Node.js 原生 http + node:sqlite，零第三方依赖）
   接口：列表 / 详情 / 搜索 / 分类 / 登录 / 注册 / 收藏 / 评论 / 后台 CRUD / 统计 / LLM 推荐
   命名：表名、函数、变量均以 wangye_ 开头；数据库文件 backend/applemusic.db */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = parseInt(process.env.PORT, 10) || 3006;
const ROOT = path.resolve(__dirname, '..', 'frontend');
// 本地开发：数据库落在 backend/applemusic.db；线上部署：数据库放临时目录，持久化交给云端快照
const DATA_DIR = process.env.DATA_DIR || __dirname;
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'applemusic.db');
const SECRET = process.env.WANGYE_SECRET || 'wangye-24001010613-secret';
const db = new DatabaseSync(DB_FILE);

// 云端快照：配置 GITHUB_TOKEN 与 GITHUB_REPO 后，数据变更自动提交 JSON 到仓库 data 分支，重启时自动恢复
const CLOUD = {
  apiBase: process.env.GITHUB_API_BASE || 'https://api.github.com',
  token: process.env.GITHUB_TOKEN || '',
  repo: process.env.GITHUB_REPO || '',
  branch: process.env.GITHUB_BRANCH || 'data',
  file: process.env.GITHUB_DATA_PATH || 'cloud-db.json',
  timer: null,
  saving: false
};
CLOUD.enabled = !!(CLOUD.token && CLOUD.repo);

// ---------------- 建表 ----------------
db.exec(`
CREATE TABLE IF NOT EXISTS wangye_users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  nickname TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS wangye_artists(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  intro TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS wangye_albums(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  artist_id INTEGER NOT NULL,
  category TEXT NOT NULL,
  cover TEXT NOT NULL,
  intro TEXT,
  year TEXT,
  play_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY(artist_id) REFERENCES wangye_artists(id)
);
CREATE TABLE IF NOT EXISTS wangye_songs(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  duration INTEGER NOT NULL,
  track_no INTEGER NOT NULL,
  FOREIGN KEY(album_id) REFERENCES wangye_albums(id)
);
CREATE TABLE IF NOT EXISTS wangye_favorites(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  album_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(user_id, album_id)
);
CREATE TABLE IF NOT EXISTS wangye_comments(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  album_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
`);

// ---------------- 密码与 token ----------------
function wangye_hash(password, salt) {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}
function wangye_makeToken(user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, role: user.role, exp: Date.now() + 7 * 864e5 })).toString('base64url');
  const sign = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return payload + '.' + sign;
}
function wangye_verifyToken(token) {
  if (!token || token.indexOf('.') < 0) return null;
  const parts = token.split('.');
  const expect = crypto.createHmac('sha256', SECRET).update(parts[0]).digest('base64url');
  if (expect !== parts[1]) return null;
  try {
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch (e) {
    return null;
  }
}
function wangye_auth(req) {
  const raw = req.headers.authorization || '';
  return wangye_verifyToken(raw.replace(/^Bearer\s+/i, ''));
}

// ---------------- 统一响应 ----------------
function wangye_send(res, code, message, data) {
  const body = JSON.stringify({ code: code, message: message, data: data === undefined ? null : data });
  res.writeHead(code === 0 ? 200 : 200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  });
  res.end(body);
}
function wangye_ok(res, data) { wangye_send(res, 0, 'ok', data); }
function wangye_fail(res, code, message) { wangye_send(res, code, message, null); }

function wangye_body(req) {
  return new Promise(function (resolve) {
    let buf = '';
    req.on('data', function (c) { buf += c; });
    req.on('end', function () {
      try { resolve(buf ? JSON.parse(buf) : {}); } catch (e) { resolve({}); }
    });
  });
}

// ---------------- 种子数据 ----------------
function wangye_seed() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM wangye_albums').get().n;
  if (count > 0) return;

  const salt = crypto.randomBytes(8).toString('hex');
  const insertUser = db.prepare('INSERT INTO wangye_users(username,password_hash,salt,nickname,role) VALUES(?,?,?,?,?)');
  insertUser.run('admin', wangye_hash('admin123', salt), salt, '王烨（管理员）', 'admin');
  insertUser.run('wangye', wangye_hash('123456', salt), salt, '王烨', 'user');

  const insertArtist = db.prepare('INSERT INTO wangye_artists(name,intro) VALUES(?,?)');
  const artists = [
    ['周杰伦', '华语流行歌手、创作人，代表作《晴天》《以父之名》《东风破》等。'],
    ['邓紫棋', '华语流行女歌手、创作人，代表作《光年之外》《多远都要在一起》等。'],
    ['陈奕迅', '香港流行男歌手，粤语与国语代表作众多，如《浮夸》《十年》。'],
    ['Taylor Swift', '美国创作型歌手，多次获得格莱美年度专辑奖。'],
    ['The Weeknd', '加拿大 R&B 歌手、制作人，代表作《Blinding Lights》《Starboy》。'],
    ['五月天', '台湾摇滚乐队，代表作《倔强》《后来的我们》《派对动物》。'],
    ['MULA SAKEE', '中国说唱歌手，永玄系列创作者，代表作《永玄大典》《大风歌》《见龙卸甲》等。']
  ];
  const artistIds = artists.map(function (a) { return insertArtist.run(a[0], a[1]).lastInsertRowid; });

  const insertAlbum = db.prepare('INSERT INTO wangye_albums(title,artist_id,category,cover,intro,year,play_count) VALUES(?,?,?,?,?,?,?)');
  const albums = [
    ['叶惠美', artistIds[0], '华语流行', 'images/covers/yehuimei.jpg', '周杰伦第四张专辑，以母亲名字命名，《以父之名》《晴天》《东风破》等经典都收录其中。', '2003', 128900],
    ['新的心跳', artistIds[1], '华语流行', 'images/covers/xindextiao.jpg', '邓紫棋的第五张录音室专辑，融合流行与电子元素，收录《多远都要在一起》《再见》等。', '2015', 98600],
    ['U87', artistIds[2], '粤语流行', 'images/covers/u87.jpg', '陈奕迅粤语专辑代表作，《浮夸》《夕阳无限好》《葡萄成熟时》均出自这里。', '2005', 74300],
    ['Midnights', artistIds[3], '国际流行', 'images/covers/midnights.jpg', 'Taylor Swift 第十张录音室专辑，以午夜思绪为主题，收录《Anti-Hero》《Lavender Haze》等。', '2022', 188000],
    ['Starboy', artistIds[4], 'R&B', 'images/covers/starboy.jpg', 'The Weeknd 第三张录音室专辑，与 Daft Punk 合作，收录《Starboy》《I Feel It Coming》等。', '2016', 156000],
    ['自传', artistIds[5], '摇滚', 'images/covers/zizhuan.jpg', '五月天第九张录音室专辑，记录乐队多年的自传式创作，收录《派对动物》《后来的我们》等。', '2016', 88000],
    ['永玄大典', artistIds[6], '说唱', 'images/covers/yongxuan.jpg', 'MULA SAKEE 2025 年发行的录音室专辑，以说唱为刃、以华夏文明为墨，收录《风云变幻》《海上钢琴师》《观星》《永玄定鼎》等 20 首作品。', '2025', 205000]
  ];
  const albumIds = albums.map(function (a) {
    return insertAlbum.run(a[0], a[1], a[2], a[3], a[4], a[5], a[6]).lastInsertRowid;
  });

  const songTitles = [
    [['以父之名', 342], ['懦夫', 215], ['晴天', 269], ['三年二班', 280], ['东风破', 313], ['你听得到', 255], ['同一种调调', 231], ['她的睫毛', 232], ['爱情悬崖', 262], ['梯田', 277], ['双刀', 286]],
    [['多远都要在一起', 253], ['再见', 235], ['新的心跳', 250], ['来自天堂的魔鬼', 248], ['查克靠近', 228], ['盲点', 242], ['瞬间', 238], ['一路逆风', 261], ['于是', 242], ['是否', 240]],
    [['浮夸', 287], ['夕阳无限好', 251], ['葡萄成熟时', 258], ['三个人的探戈', 255], ['不良嗜好', 245], ['怕死', 232], ['大个女', 225], ['新美人主义', 215], ['烂', 241], ['16月6日晴', 261]],
    [['Lavender Haze', 202], ['Maroon', 218], ['Anti-Hero', 200], ['Snow on the Beach', 256], ["You're on Your Own, Kid", 194], ['Midnight Rain', 174], ['Question...?', 210], ['Vigilante Shit', 164], ['Bejeweled', 194], ['Labyrinth', 247], ['Karma', 204], ['Sweet Nothing', 188], ['Mastermind', 191]],
    [['Starboy', 230], ['Party Monster', 249], ['False Alarm', 220], ['Reminder', 218], ["Rockin'", 232], ['Secrets', 265], ['True Colors', 206], ['Sidewalks', 231], ['Die for You', 260], ['I Feel It Coming', 269]],
    [['派对动物', 204], ['最好的一天', 252], ['后来的我们', 286], ['顽固', 236], ['转眼', 260], ['任意门', 306], ['人生有限公司', 253], ['成名在望', 301], ['兄弟', 245], ['如果我们不曾相遇', 276], ['少年他的奇幻漂流', 262], ['终于结束的起点', 279]],
    [['PRESSURE 333 (Explicit)', 171], ['TIME JETSKII (时空快艇) (Explicit)', 116], ['风云变幻 (Explicit)', 132], ['海上钢琴师 (THE LEGEND OF 1900) (Explicit)', 163], ['观星 (STARGAZING) (Explicit)', 153], ['玄龙兴 扫六合', 115], ["O'3300 (Explicit)", 180], ['会议厅 (CONFERENCE ROOM) (Explicit)', 124], ['THUG LUV', 168], ['云飞扬 (UP NOW) (Explicit)', 178], ['SAINT&SUPERNOVA (圣和超新星) (Explicit)', 162], ['白骨精 (Explicit)', 170], ['MIND FLOW 2077 (心流2077) (Explicit)', 165], ['P WAY (Explicit)', 150], ['ROCK OUT/ONE LIFE (燃尽此生) (Explicit)', 175], ['HELL CARTEL (炼狱盟) (Explicit)', 180], ['风华绝代 (Explicit)', 170], ['血月·漠北大定 (Explicit)', 190], ['MONTANA SYRUP (Explicit)', 160], ['永玄定鼎 (Explicit)', 185]]
  ];
  const insertSong = db.prepare('INSERT INTO wangye_songs(album_id,title,duration,track_no) VALUES(?,?,?,?)');
  albumIds.forEach(function (albumId, i) {
    songTitles[i].forEach(function (song, j) {
      insertSong.run(albumId, song[0], song[1], j + 1);
    });
  });

  const insertComment = db.prepare('INSERT INTO wangye_comments(user_id,album_id,content,rating) VALUES(?,?,?,?)');
  insertComment.run(1, albumIds[0], '《叶惠美》是我心里的华语流行天花板，编曲太顶了。', 5);
  insertComment.run(2, albumIds[0], '晴天一响，青春就回来了。', 4);
  insertComment.run(2, albumIds[3], 'Anti-Hero 循环一整晚。', 5);

  const insertFav = db.prepare('INSERT INTO wangye_favorites(user_id,album_id) VALUES(?,?)');
  insertFav.run(2, albumIds[0]);
  insertFav.run(2, albumIds[3]);
}

// ---------------- 业务接口 ----------------
function wangye_albumRow(r) {
  return {
    id: r.id, title: r.title, artist: r.artist, artistId: r.artist_id,
    category: r.category, cover: r.cover, intro: r.intro, year: r.year,
    playCount: r.play_count, createdAt: r.created_at
  };
}
function wangye_listAlbums(query) {
  const page = Math.max(1, parseInt(query.page || '1', 10) || 1);
  const size = Math.min(20, Math.max(1, parseInt(query.size || '6', 10) || 6));
  const orderBy = query.sort === 'new' ? 'a.year DESC, a.id DESC' : 'a.play_count DESC, a.id ASC';
  const where = [];
  const params = [];
  if (query.category && query.category !== '全部') { where.push('a.category = ?'); params.push(query.category); }
  if (query.kw) { where.push('(a.title LIKE ? OR ar.name LIKE ?)'); params.push('%' + query.kw + '%', '%' + query.kw + '%'); }
  const whereSql = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const total = db.prepare('SELECT COUNT(*) AS n FROM wangye_albums a JOIN wangye_artists ar ON ar.id=a.artist_id' + whereSql).get(...params).n;
  const rows = db.prepare(
    'SELECT a.*, ar.name AS artist FROM wangye_albums a JOIN wangye_artists ar ON ar.id=a.artist_id' +
    whereSql + ' ORDER BY ' + orderBy + ' LIMIT ? OFFSET ?'
  ).all(...params, size, (page - 1) * size);
  return { total: total, page: page, size: size, list: rows.map(wangye_albumRow) };
}

// ---------------- 云端快照：导出 / 导入 / 拉取 / 提交 ----------------
function wangye_githubHeaders() {
  return {
    Authorization: 'Bearer ' + CLOUD.token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'wangye-applemusic'
  };
}

function wangye_cloudDump() {
  return {
    users: db.prepare('SELECT id,username,password_hash,salt,nickname,role,created_at FROM wangye_users ORDER BY id').all(),
    artists: db.prepare('SELECT id,name,intro,created_at FROM wangye_artists ORDER BY id').all(),
    albums: db.prepare('SELECT id,title,artist_id,category,cover,intro,year,play_count,created_at FROM wangye_albums ORDER BY id').all(),
    songs: db.prepare('SELECT id,album_id,title,duration,track_no FROM wangye_songs ORDER BY id').all(),
    comments: db.prepare('SELECT id,user_id,album_id,content,rating,created_at FROM wangye_comments ORDER BY id').all(),
    favorites: db.prepare('SELECT id,user_id,album_id,created_at FROM wangye_favorites ORDER BY id').all()
  };
}

function wangye_cloudImport(snap) {
  // 快照必须同时含专辑和账号，否则会清空库导致无法登录
  if (!snap || !Array.isArray(snap.albums) || !snap.albums.length) return false;
  if (!Array.isArray(snap.users) || !snap.users.length) return false;
  const now = new Date().toISOString();
  db.exec('DELETE FROM wangye_songs; DELETE FROM wangye_comments; DELETE FROM wangye_favorites; DELETE FROM wangye_albums; DELETE FROM wangye_artists; DELETE FROM wangye_users;');
  const insUser = db.prepare('INSERT INTO wangye_users(id,username,password_hash,salt,nickname,role,created_at) VALUES(?,?,?,?,?,?,?)');
  snap.users.forEach(function (u) {
    insUser.run(u.id, u.username, u.password_hash || '', u.salt || '', u.nickname || u.username, u.role === 'admin' ? 'admin' : 'user', u.created_at || now);
  });
  const insArtist = db.prepare('INSERT INTO wangye_artists(id,name,intro,created_at) VALUES(?,?,?,?)');
  (snap.artists || []).forEach(function (a) { insArtist.run(a.id, a.name, a.intro || '', a.created_at || now); });
  const insAlbum = db.prepare('INSERT INTO wangye_albums(id,title,artist_id,category,cover,intro,year,play_count,created_at) VALUES(?,?,?,?,?,?,?,?,?)');
  snap.albums.forEach(function (a) {
    insAlbum.run(a.id, a.title, a.artist_id, a.category, a.cover, a.intro || '', a.year || '', parseInt(a.play_count, 10) || 0, a.created_at || now);
  });
  const insSong = db.prepare('INSERT INTO wangye_songs(id,album_id,title,duration,track_no) VALUES(?,?,?,?,?)');
  (snap.songs || []).forEach(function (s) { insSong.run(s.id, s.album_id, s.title, s.duration, s.track_no); });
  const insComment = db.prepare('INSERT INTO wangye_comments(id,user_id,album_id,content,rating,created_at) VALUES(?,?,?,?,?,?)');
  (snap.comments || []).forEach(function (c) { insComment.run(c.id, c.user_id, c.album_id, c.content, c.rating, c.created_at || now); });
  const insFav = db.prepare('INSERT INTO wangye_favorites(id,user_id,album_id,created_at) VALUES(?,?,?,?)');
  (snap.favorites || []).forEach(function (f) { insFav.run(f.id, f.user_id, f.album_id, f.created_at || now); });
  return true;
}

async function wangye_cloudLoad() {
  if (!CLOUD.enabled) return false;
  const url = CLOUD.apiBase + '/repos/' + CLOUD.repo + '/contents/' + CLOUD.file + '?ref=' + encodeURIComponent(CLOUD.branch);
  try {
    const res = await fetch(url, { headers: wangye_githubHeaders() });
    if (!res.ok) return false;
    const info = await res.json();
    const text = Buffer.from(info.content || '', 'base64').toString('utf8');
    return wangye_cloudImport(JSON.parse(text));
  } catch (e) {
    console.error('[wangye] 云端快照读取异常：' + e.message);
    return false;
  }
}

async function wangye_cloudSave() {
  if (!CLOUD.enabled || CLOUD.saving) return;
  CLOUD.saving = true;
  const url = CLOUD.apiBase + '/repos/' + CLOUD.repo + '/contents/' + CLOUD.file;
  try {
    let sha = null;
    const head = await fetch(url + '?ref=' + encodeURIComponent(CLOUD.branch), { headers: wangye_githubHeaders() });
    if (head.ok) {
      const info = await head.json();
      sha = info.sha || null;
    }
    const payload = {
      message: '数据快照 ' + new Date().toISOString(),
      content: Buffer.from(JSON.stringify(wangye_cloudDump(), null, 2)).toString('base64'),
      branch: CLOUD.branch
    };
    if (sha) payload.sha = sha;
    const put = await fetch(url, { method: 'PUT', headers: wangye_githubHeaders(), body: JSON.stringify(payload) });
    if (!put.ok) console.error('[wangye] 云端快照写入失败：' + put.status + ' ' + (await put.text()).slice(0, 200));
  } catch (e) {
    console.error('[wangye] 云端快照写入异常：' + e.message);
  } finally {
    CLOUD.saving = false;
  }
}

// 数据变更后延迟合并提交，避免连续操作刷出一堆快照
function wangye_cloudMarkDirty() {
  if (!CLOUD.enabled) return;
  clearTimeout(CLOUD.timer);
  CLOUD.timer = setTimeout(function () { wangye_cloudSave(); }, 2000);
}

const wangye_routes = {
  'GET /api/albums/list': function (req, res, url) {
    wangye_ok(res, wangye_listAlbums(Object.fromEntries(url.searchParams)));
  },
  'GET /api/categories': function (req, res) {
    const rows = db.prepare('SELECT category, COUNT(*) AS n FROM wangye_albums GROUP BY category').all();
    wangye_ok(res, rows);
  },
  'GET /api/albums/detail': function (req, res, url) {
    const id = parseInt(url.searchParams.get('id'), 10);
    if (!id) return wangye_fail(res, 400, '缺少 id 参数');
    const row = db.prepare('SELECT a.*, ar.name AS artist, ar.intro AS artistIntro FROM wangye_albums a JOIN wangye_artists ar ON ar.id=a.artist_id WHERE a.id=?').get(id);
    if (!row) return wangye_fail(res, 404, '专辑不存在');
    db.prepare('UPDATE wangye_albums SET play_count = play_count + 1 WHERE id=?').run(id);
    const songs = db.prepare('SELECT * FROM wangye_songs WHERE album_id=? ORDER BY track_no').all(id);
    const related = db.prepare('SELECT a.*, ar.name AS artist FROM wangye_albums a JOIN wangye_artists ar ON ar.id=a.artist_id WHERE a.category=? AND a.id<>? ORDER BY a.play_count DESC LIMIT 4').all(row.category, id);
    const data = wangye_albumRow(row);
    data.artistIntro = row.artistIntro;
    data.songs = songs;
    data.related = related.map(wangye_albumRow);
    wangye_ok(res, data);
  },
  'GET /api/search': function (req, res, url) {
    const kw = (url.searchParams.get('kw') || '').trim();
    const cat = (url.searchParams.get('category') || '').trim();
    if (!kw && !cat) return wangye_ok(res, { total: 0, list: [], songs: [] });

    const albumWhere = [];
    const albumParams = [];
    if (kw) {
      albumWhere.push('(a.title LIKE ? OR ar.name LIKE ? OR a.category LIKE ?)');
      albumParams.push('%' + kw + '%', '%' + kw + '%', '%' + kw + '%');
    }
    if (cat) { albumWhere.push('a.category = ?'); albumParams.push(cat); }
    const albumSql = albumWhere.length ? ' WHERE ' + albumWhere.join(' AND ') : '';
    const albumRows = db.prepare(
      'SELECT a.*, ar.name AS artist FROM wangye_albums a JOIN wangye_artists ar ON ar.id=a.artist_id' +
      albumSql + ' ORDER BY a.play_count DESC LIMIT 20'
    ).all(...albumParams);

    const songWhere = [];
    const songParams = [];
    if (kw) {
      songWhere.push('(s.title LIKE ? OR a.title LIKE ? OR ar.name LIKE ?)');
      songParams.push('%' + kw + '%', '%' + kw + '%', '%' + kw + '%');
    }
    if (cat) { songWhere.push('a.category = ?'); songParams.push(cat); }
    const songSql = songWhere.length ? ' WHERE ' + songWhere.join(' AND ') : '';
    const songs = db.prepare(
      'SELECT s.id, s.title, s.duration, s.track_no, a.id AS albumId, a.title AS album, a.cover, ar.name AS artist ' +
      'FROM wangye_songs s JOIN wangye_albums a ON a.id=s.album_id JOIN wangye_artists ar ON ar.id=a.artist_id' +
      songSql + ' ORDER BY a.play_count DESC, s.track_no ASC LIMIT 20'
    ).all(...songParams);

    wangye_ok(res, {
      total: albumRows.length + songs.length,
      list: albumRows.map(wangye_albumRow),
      songs: songs
    });
  },
  'GET /api/artists/list': function (req, res) {
    const rows = db.prepare('SELECT ar.*, COUNT(a.id) AS albums FROM wangye_artists ar LEFT JOIN wangye_albums a ON a.artist_id=ar.id GROUP BY ar.id ORDER BY albums DESC').all();
    wangye_ok(res, rows);
  },
  'POST /api/user/register': async function (req, res) {
    const b = await wangye_body(req);
    const username = (b.username || '').trim();
    const password = b.password || '';
    const nickname = (b.nickname || username).trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return wangye_fail(res, 400, '用户名需为 3-16 位字母、数字或下划线');
    if (password.length < 6) return wangye_fail(res, 400, '密码至少 6 位');
    if (db.prepare('SELECT id FROM wangye_users WHERE username=?').get(username)) return wangye_fail(res, 400, '用户名已存在');
    const salt = crypto.randomBytes(8).toString('hex');
    const r = db.prepare('INSERT INTO wangye_users(username,password_hash,salt,nickname) VALUES(?,?,?,?)').run(username, wangye_hash(password, salt), salt, nickname);
    const user = { id: Number(r.lastInsertRowid), username: username, nickname: nickname, role: 'user' };
    wangye_ok(res, { token: wangye_makeToken(user), user: user });
  },
  'POST /api/user/login': async function (req, res) {
    const b = await wangye_body(req);
    const row = db.prepare('SELECT * FROM wangye_users WHERE username=?').get((b.username || '').trim());
    if (!row || wangye_hash(b.password || '', row.salt) !== row.password_hash) return wangye_fail(res, 400, '用户名或密码错误');
    const user = { id: row.id, username: row.username, nickname: row.nickname, role: row.role };
    wangye_ok(res, { token: wangye_makeToken(user), user: user });
  },
  'GET /api/user/profile': function (req, res) {
    const me = wangye_auth(req);
    if (!me) return wangye_fail(res, 401, '未登录');
    const row = db.prepare('SELECT id, username, nickname, role, created_at FROM wangye_users WHERE id=?').get(me.id);
    if (!row) return wangye_fail(res, 401, '用户不存在');
    const fav = db.prepare('SELECT COUNT(*) AS n FROM wangye_favorites WHERE user_id=?').get(me.id).n;
    wangye_ok(res, { id: row.id, username: row.username, nickname: row.nickname, role: row.role, createdAt: row.created_at, favoriteCount: fav });
  },
  'GET /api/favorites': function (req, res) {
    const me = wangye_auth(req);
    if (!me) return wangye_fail(res, 401, '未登录');
    const rows = db.prepare('SELECT a.*, ar.name AS artist FROM wangye_favorites f JOIN wangye_albums a ON a.id=f.album_id JOIN wangye_artists ar ON ar.id=a.artist_id WHERE f.user_id=? ORDER BY f.created_at DESC').all(me.id);
    wangye_ok(res, rows.map(wangye_albumRow));
  },
  'POST /api/favorites': async function (req, res) {
    const me = wangye_auth(req);
    if (!me) return wangye_fail(res, 401, '未登录');
    const b = await wangye_body(req);
    const albumId = parseInt(b.albumId, 10);
    if (!albumId) return wangye_fail(res, 400, '缺少 albumId');
    db.prepare('INSERT OR IGNORE INTO wangye_favorites(user_id,album_id) VALUES(?,?)').run(me.id, albumId);
    wangye_ok(res, { favorited: true });
  },
  'DELETE /api/favorites': function (req, res, url) {
    const me = wangye_auth(req);
    if (!me) return wangye_fail(res, 401, '未登录');
    const albumId = parseInt(url.searchParams.get('albumId'), 10);
    db.prepare('DELETE FROM wangye_favorites WHERE user_id=? AND album_id=?').run(me.id, albumId);
    wangye_ok(res, { favorited: false });
  },
  'GET /api/comments': function (req, res, url) {
    const albumId = parseInt(url.searchParams.get('albumId'), 10);
    const rows = db.prepare('SELECT c.*, u.nickname FROM wangye_comments c JOIN wangye_users u ON u.id=c.user_id WHERE c.album_id=? ORDER BY c.id DESC').all(albumId || 0);
    wangye_ok(res, rows);
  },
  'POST /api/comments': async function (req, res) {
    const me = wangye_auth(req);
    if (!me) return wangye_fail(res, 401, '未登录');
    const b = await wangye_body(req);
    const albumId = parseInt(b.albumId, 10);
    const content = (b.content || '').trim();
    if (!albumId || !content) return wangye_fail(res, 400, '参数不完整');
    if (content.length > 200) return wangye_fail(res, 400, '评论不超过 200 字');
    db.prepare('INSERT INTO wangye_comments(user_id,album_id,content,rating) VALUES(?,?,?,?)').run(me.id, albumId, content, Math.min(5, Math.max(1, parseInt(b.rating || 5, 10))));
    wangye_ok(res, { created: true });
  },
  'POST /api/llm/recommend': async function (req, res) {
    // 说明：无外网密钥时使用规则引擎模拟大模型推荐；配置 LLM_API_KEY 后可替换为真实调用
    const b = await wangye_body(req);
    const mood = (b.mood || '').trim();
    const map = [
      { keys: ['失眠', '深夜', '夜'], category: 'R&B', tip: '低频与氛围铺底，适合放松神经' },
      { keys: ['通勤', '开车', '路上'], category: '国际流行', tip: '节奏稳定，适合移动中听' },
      { keys: ['清晨', '早起', '咖啡'], category: '华语流行', tip: '明亮的旋律与轻快人声' },
      { keys: ['安静', '看书', '学习'], category: '华语流行', tip: '干净的编曲与细腻唱腔' },
      { keys: ['旅行', '山', '自然'], category: '摇滚', tip: '有力量感的乐队作品' }
    ];
    let picked = map.find(function (m) { return m.keys.some(function (k) { return mood.indexOf(k) >= 0; }); });
    if (!picked) picked = { category: '华语流行', tip: '从热门专辑里挑了一张，先听听看' };
    let rows = db.prepare('SELECT a.*, ar.name AS artist FROM wangye_albums a JOIN wangye_artists ar ON ar.id=a.artist_id WHERE a.category=? ORDER BY a.play_count DESC LIMIT 3').all(picked.category);
    // 该分类专辑不足两张时，用其他热门专辑补足，保证推荐卡至少两张
    if (rows.length < 2) {
      rows = rows.concat(db.prepare('SELECT a.*, ar.name AS artist FROM wangye_albums a JOIN wangye_artists ar ON ar.id=a.artist_id WHERE a.category<>? ORDER BY a.play_count DESC LIMIT ?').all(picked.category, 2 - rows.length));
    }
    wangye_ok(res, {
      reply: mood ? '根据你说的「' + mood + '」，推荐听听' + picked.category + '类专辑，' + picked.tip + '。' : '说说你现在的心情或场景，我来推荐一张专辑。',
      tip: picked.tip,
      list: rows.map(wangye_albumRow)
    });
  },

  // ---------------- 后台 ----------------
  'GET /api/admin/overview': function (req, res) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const albums = db.prepare('SELECT COUNT(*) AS n FROM wangye_albums').get().n;
    const songs = db.prepare('SELECT COUNT(*) AS n FROM wangye_songs').get().n;
    const users = db.prepare('SELECT COUNT(*) AS n FROM wangye_users').get().n;
    const comments = db.prepare('SELECT COUNT(*) AS n FROM wangye_comments').get().n;
    const category = db.prepare('SELECT a.category AS name, COUNT(*) AS value FROM wangye_albums a GROUP BY a.category ORDER BY value DESC').all();
    const plays = db.prepare('SELECT title AS name, play_count AS value FROM wangye_albums ORDER BY play_count DESC LIMIT 6').all();
    wangye_ok(res, { albums: albums, songs: songs, users: users, comments: comments, category: category, plays: plays });
  },
  'GET /api/admin/albums': function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    wangye_ok(res, wangye_listAlbums(Object.fromEntries(url.searchParams)));
  },
  'POST /api/admin/albums': async function (req, res) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const b = await wangye_body(req);
    if (!b.title || !b.artistId || !b.category) return wangye_fail(res, 400, '标题、歌手、分类必填');
    const r = db.prepare('INSERT INTO wangye_albums(title,artist_id,category,cover,intro,year,play_count) VALUES(?,?,?,?,?,?,?)')
      .run(b.title, parseInt(b.artistId, 10), b.category, b.cover || 'images/album1.svg', b.intro || '', b.year || '2026', parseInt(b.playCount || 0, 10));
    wangye_ok(res, { id: Number(r.lastInsertRowid) });
  },
  'PUT /api/admin/albums': async function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const id = parseInt(url.searchParams.get('id'), 10);
    const b = await wangye_body(req);
    if (!id) return wangye_fail(res, 400, '缺少 id');
    db.prepare('UPDATE wangye_albums SET title=?, artist_id=?, category=?, cover=?, intro=?, year=?, play_count=? WHERE id=?')
      .run(b.title, parseInt(b.artistId, 10), b.category, b.cover, b.intro || '', b.year || '2026', parseInt(b.playCount || 0, 10), id);
    wangye_ok(res, { updated: true });
  },
  'DELETE /api/admin/albums': function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const id = parseInt(url.searchParams.get('id'), 10);
    db.prepare('DELETE FROM wangye_songs WHERE album_id=?').run(id);
    db.prepare('DELETE FROM wangye_comments WHERE album_id=?').run(id);
    db.prepare('DELETE FROM wangye_favorites WHERE album_id=?').run(id);
    db.prepare('DELETE FROM wangye_albums WHERE id=?').run(id);
    wangye_ok(res, { deleted: true });
  },
  'GET /api/admin/artists': function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const kw = (url.searchParams.get('kw') || '').trim();
    const rows = kw
      ? db.prepare('SELECT ar.*, COUNT(a.id) AS albums FROM wangye_artists ar LEFT JOIN wangye_albums a ON a.artist_id=ar.id WHERE ar.name LIKE ? GROUP BY ar.id').all('%' + kw + '%')
      : db.prepare('SELECT ar.*, COUNT(a.id) AS albums FROM wangye_artists ar LEFT JOIN wangye_albums a ON a.artist_id=ar.id GROUP BY ar.id').all();
    wangye_ok(res, { total: rows.length, list: rows });
  },
  'POST /api/admin/artists': async function (req, res) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const b = await wangye_body(req);
    if (!b.name) return wangye_fail(res, 400, '歌手名必填');
    const r = db.prepare('INSERT INTO wangye_artists(name,intro) VALUES(?,?)').run(b.name, b.intro || '');
    wangye_ok(res, { id: Number(r.lastInsertRowid) });
  },
  'PUT /api/admin/artists': async function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const id = parseInt(url.searchParams.get('id'), 10);
    const b = await wangye_body(req);
    db.prepare('UPDATE wangye_artists SET name=?, intro=? WHERE id=?').run(b.name, b.intro || '', id);
    wangye_ok(res, { updated: true });
  },
  'DELETE /api/admin/artists': function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const id = parseInt(url.searchParams.get('id'), 10);
    if (!id) return wangye_fail(res, 400, '缺少 id');
    // 删除歌手时级联删除其专辑、歌曲、评论与收藏，保证前后台数据一致
    const albums = db.prepare('SELECT id FROM wangye_albums WHERE artist_id=?').all(id);
    albums.forEach(function (a) {
      db.prepare('DELETE FROM wangye_songs WHERE album_id=?').run(a.id);
      db.prepare('DELETE FROM wangye_comments WHERE album_id=?').run(a.id);
      db.prepare('DELETE FROM wangye_favorites WHERE album_id=?').run(a.id);
    });
    db.prepare('DELETE FROM wangye_albums WHERE artist_id=?').run(id);
    db.prepare('DELETE FROM wangye_artists WHERE id=?').run(id);
    wangye_ok(res, { deleted: true, albums: albums.length });
  },
  'GET /api/admin/users': function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const kw = (url.searchParams.get('kw') || '').trim();
    const rows = db.prepare('SELECT id, username, nickname, role, created_at FROM wangye_users WHERE username LIKE ? OR nickname LIKE ? ORDER BY id').all('%' + kw + '%', '%' + kw + '%');
    wangye_ok(res, { total: rows.length, list: rows });
  },
  'PUT /api/admin/users': async function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const id = parseInt(url.searchParams.get('id'), 10);
    const b = await wangye_body(req);
    if (id === me.id) return wangye_fail(res, 400, '不能修改自己的角色');
    db.prepare('UPDATE wangye_users SET nickname=?, role=? WHERE id=?').run(b.nickname || '', b.role === 'admin' ? 'admin' : 'user', id);
    wangye_ok(res, { updated: true });
  },
  'DELETE /api/admin/users': function (req, res, url) {
    const me = wangye_auth(req);
    if (!me || me.role !== 'admin') return wangye_fail(res, 401, '未登录或无权限');
    const id = parseInt(url.searchParams.get('id'), 10);
    if (id === me.id) return wangye_fail(res, 400, '不能删除当前登录账号');
    db.prepare('DELETE FROM wangye_favorites WHERE user_id=?').run(id);
    db.prepare('DELETE FROM wangye_comments WHERE user_id=?').run(id);
    db.prepare('DELETE FROM wangye_users WHERE id=?').run(id);
    wangye_ok(res, { deleted: true });
  }
};

// ---------------- 静态文件 ----------------
const wangye_mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8', '.sql': 'text/plain; charset=utf-8', '.ico': 'image/x-icon'
};
function wangye_static(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    res.writeHead(200, { 'Content-Type': wangye_mime[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}

// ---------------- 启动 ----------------
const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, 'http://localhost:' + PORT);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
    });
    return res.end();
  }
  const key = req.method + ' ' + url.pathname;
  const handler = wangye_routes[key];
  if (handler) {
    try { await handler(req, res, url); }
    catch (e) { console.error('[wangye] 接口异常', key, e); wangye_fail(res, 500, '服务器内部错误'); return; }
    // 写操作以及会累加播放量的详情页，都需要同步云端快照
    if (req.method !== 'GET' || key === 'GET /api/albums/detail') wangye_cloudMarkDirty();
    return;
  }
  if (url.pathname.startsWith('/api/')) return wangye_fail(res, 404, '接口不存在');
  wangye_static(req, res, url.pathname);
});

(async function wangye_boot() {
  wangye_seed();
  if (CLOUD.enabled) {
    const restored = await wangye_cloudLoad();
    console.log('[wangye] 云端快照' + (restored ? '已恢复' : '不存在，用本地数据创建首个快照'));
    if (!restored) await wangye_cloudSave();
  }
  server.listen(PORT, '0.0.0.0', function () {
    console.log('Apple Music 项目已启动: http://localhost:' + PORT + '/index.html');
    console.log('后台管理: http://localhost:' + PORT + '/admin/index.html');
    console.log('管理员账号: admin / admin123');
    if (CLOUD.enabled) console.log('[wangye] 数据持久化已开启：' + CLOUD.repo + '@' + CLOUD.branch + '/' + CLOUD.file);
  });
})();
