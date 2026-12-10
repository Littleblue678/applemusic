-- 高级网页设计I 三级项目数据库导出
-- 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-10
-- 由 Node.js node:sqlite 从 backend/applemusic.db 导出

CREATE TABLE wangye_users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  nickname TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
INSERT INTO wangye_users (id,username,password_hash,salt,nickname,role,created_at) VALUES (1,'admin','e8acff059c432184d58dc7ec2f501c39eff8a7cc9f860de95cb75349db6fc8a5','3ea41ad231ea4642','王烨（管理员）','admin','2026-12-10 13:33:31');
INSERT INTO wangye_users (id,username,password_hash,salt,nickname,role,created_at) VALUES (2,'wangye','b035435ff361fc1b0ba6e7b6a3efd0aa620d57a4957b58197fb9357f13340698','3ea41ad231ea4642','王烨','user','2026-12-10 13:33:31');

CREATE TABLE wangye_artists(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  intro TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
INSERT INTO wangye_artists (id,name,intro,created_at) VALUES (1,'周杰伦','华语流行歌手、创作人，代表作《晴天》《以父之名》《东风破》等。','2026-12-10 13:33:31');
INSERT INTO wangye_artists (id,name,intro,created_at) VALUES (2,'邓紫棋','华语流行女歌手、创作人，代表作《光年之外》《多远都要在一起》等。','2026-12-10 13:33:31');
INSERT INTO wangye_artists (id,name,intro,created_at) VALUES (3,'陈奕迅','香港流行男歌手，粤语与国语代表作众多，如《浮夸》《十年》。','2026-12-10 13:33:31');
INSERT INTO wangye_artists (id,name,intro,created_at) VALUES (4,'Taylor Swift','美国创作型歌手，多次获得格莱美年度专辑奖。','2026-12-10 13:33:31');
INSERT INTO wangye_artists (id,name,intro,created_at) VALUES (5,'The Weeknd','加拿大 R&B 歌手、制作人，代表作《Blinding Lights》《Starboy》。','2026-12-10 13:33:31');
INSERT INTO wangye_artists (id,name,intro,created_at) VALUES (6,'五月天','台湾摇滚乐队，代表作《倔强》《后来的我们》《派对动物》。','2026-12-10 13:33:31');

CREATE TABLE wangye_albums(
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
INSERT INTO wangye_albums (id,title,artist_id,category,cover,intro,year,play_count,created_at) VALUES (1,'叶惠美',1,'华语流行','images/album1.svg','周杰伦第四张专辑，以母亲名字命名，《以父之名》《晴天》《东风破》等经典都收录其中。','2003',128900,'2026-12-10 13:33:31');
INSERT INTO wangye_albums (id,title,artist_id,category,cover,intro,year,play_count,created_at) VALUES (2,'新的心跳',2,'华语流行','images/album2.svg','邓紫棋的第五张录音室专辑，融合流行与电子元素，收录《多远都要在一起》《再见》等。','2015',98600,'2026-12-10 13:33:31');
INSERT INTO wangye_albums (id,title,artist_id,category,cover,intro,year,play_count,created_at) VALUES (3,'U87',3,'粤语流行','images/album3.svg','陈奕迅粤语专辑代表作，《浮夸》《夕阳无限好》《葡萄成熟时》均出自这里。','2005',74300,'2026-12-10 13:33:31');
INSERT INTO wangye_albums (id,title,artist_id,category,cover,intro,year,play_count,created_at) VALUES (4,'Midnights',4,'国际流行','images/album4.svg','Taylor Swift 第十张录音室专辑，以午夜思绪为主题，收录《Anti-Hero》《Lavender Haze》等。','2022',188000,'2026-12-10 13:33:31');
INSERT INTO wangye_albums (id,title,artist_id,category,cover,intro,year,play_count,created_at) VALUES (5,'Starboy',5,'R&B','images/album5.svg','The Weeknd 第三张录音室专辑，与 Daft Punk 合作，收录《Starboy》《I Feel It Coming》等。','2016',156000,'2026-12-10 13:33:31');
INSERT INTO wangye_albums (id,title,artist_id,category,cover,intro,year,play_count,created_at) VALUES (6,'自传',6,'摇滚','images/album6.svg','五月天第九张录音室专辑，记录乐队多年的自传式创作，收录《派对动物》《后来的我们》等。','2016',88000,'2026-12-10 13:33:31');

CREATE TABLE wangye_songs(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  duration INTEGER NOT NULL,
  track_no INTEGER NOT NULL,
  FOREIGN KEY(album_id) REFERENCES wangye_albums(id)
);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (1,1,'以父之名',342,1);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (2,1,'懦夫',215,2);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (3,1,'晴天',269,3);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (4,1,'三年二班',280,4);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (5,1,'东风破',313,5);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (6,1,'你听得到',255,6);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (7,1,'同一种调调',231,7);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (8,1,'她的睫毛',232,8);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (9,1,'爱情悬崖',262,9);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (10,1,'梯田',277,10);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (11,1,'双刀',286,11);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (12,2,'多远都要在一起',253,1);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (13,2,'再见',235,2);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (14,2,'新的心跳',250,3);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (15,2,'来自天堂的魔鬼',248,4);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (16,2,'查克靠近',228,5);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (17,2,'盲点',242,6);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (18,2,'瞬间',238,7);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (19,2,'一路逆风',261,8);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (20,2,'于是',242,9);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (21,2,'是否',240,10);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (22,3,'浮夸',287,1);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (23,3,'夕阳无限好',251,2);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (24,3,'葡萄成熟时',258,3);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (25,3,'三个人的探戈',255,4);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (26,3,'不良嗜好',245,5);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (27,3,'怕死',232,6);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (28,3,'大个女',225,7);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (29,3,'新美人主义',215,8);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (30,3,'烂',241,9);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (31,3,'16月6日晴',261,10);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (32,4,'Lavender Haze',202,1);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (33,4,'Maroon',218,2);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (34,4,'Anti-Hero',200,3);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (35,4,'Snow on the Beach',256,4);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (36,4,'You''re on Your Own, Kid',194,5);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (37,4,'Midnight Rain',174,6);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (38,4,'Question...?',210,7);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (39,4,'Vigilante Shit',164,8);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (40,4,'Bejeweled',194,9);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (41,4,'Labyrinth',247,10);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (42,4,'Karma',204,11);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (43,4,'Sweet Nothing',188,12);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (44,4,'Mastermind',191,13);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (45,5,'Starboy',230,1);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (46,5,'Party Monster',249,2);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (47,5,'False Alarm',220,3);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (48,5,'Reminder',218,4);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (49,5,'Rockin''',232,5);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (50,5,'Secrets',265,6);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (51,5,'True Colors',206,7);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (52,5,'Sidewalks',231,8);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (53,5,'Die for You',260,9);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (54,5,'I Feel It Coming',269,10);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (55,6,'派对动物',204,1);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (56,6,'最好的一天',252,2);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (57,6,'后来的我们',286,3);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (58,6,'顽固',236,4);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (59,6,'转眼',260,5);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (60,6,'任意门',306,6);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (61,6,'人生有限公司',253,7);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (62,6,'成名在望',301,8);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (63,6,'兄弟',245,9);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (64,6,'如果我们不曾相遇',276,10);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (65,6,'少年他的奇幻漂流',262,11);
INSERT INTO wangye_songs (id,album_id,title,duration,track_no) VALUES (66,6,'终于结束的起点',279,12);

CREATE TABLE wangye_favorites(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  album_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(user_id, album_id)
);
INSERT INTO wangye_favorites (id,user_id,album_id,created_at) VALUES (1,2,1,'2026-12-10 13:33:32');
INSERT INTO wangye_favorites (id,user_id,album_id,created_at) VALUES (2,2,4,'2026-12-10 13:33:32');

CREATE TABLE wangye_comments(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  album_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
INSERT INTO wangye_comments (id,user_id,album_id,content,rating,created_at) VALUES (1,1,1,'《叶惠美》是我心里的华语流行天花板，编曲太顶了。',5,'2026-12-10 13:33:32');
INSERT INTO wangye_comments (id,user_id,album_id,content,rating,created_at) VALUES (2,2,1,'晴天一响，青春就回来了。',4,'2026-12-10 13:33:32');
INSERT INTO wangye_comments (id,user_id,album_id,content,rating,created_at) VALUES (3,2,4,'Anti-Hero 循环一整晚。',5,'2026-12-10 13:33:32');
