# agents.md · 项目规则

> 项目：Apple Music 风格移动端音乐站（高级网页设计I 三级项目）
> 作者：王烨　学号：24001010613　班级：计算机24006　时间：2026-12-07

## 一、命名约定

1. 所有 CSS 类名、id、JS 变量与函数、SQLite 表名，统一以姓名拼音 **`wangye_`** 开头。
   - 类名：`.wangye_album`、`.wangye_tabbar`、`.wangye_admin_panel`
   - id：`wangye_carousel_track`、`wangye_admin_table`
   - JS：`wangye_request`、`wangye_loadOverview`、`wangye_drawChart`
   - CSS 变量：`--wangye_bg`、`--wangye_red`
   - 数据表：`wangye_users`、`wangye_albums`、`wangye_songs`、`wangye_favorites`、`wangye_comments`
2. 第三方库（本项目未使用）自带的类名不改名，只在自己新增的元素上使用 `wangye_` 前缀。
3. 文件名与目录名全部使用英文小写，禁止汉字命名。

## 二、目录约定

```
applemusic/
├── frontend/                 前端（全部页面与静态资源）
│   ├── index.html            主页（一级，专属精选推荐）
│   ├── discover.html         新发现（一级）
│   ├── radio.html            广播（一级）
│   ├── list.html             资料库列表（二级）
│   ├── detail.html           专辑详情（三级，URL 传参）
│   ├── login.html            登录
│   ├── register.html         注册
│   ├── profile.html          个人中心
│   ├── search.html           搜索
│   ├── about.html            关于
│   ├── assistant.html        AI 音乐助手（对话式推荐）
│   ├── css/wangye.css        全站唯一样式文件
│   ├── js/                   公共脚本 + 各页面脚本
│   ├── images/               本地图片（SVG 封面与横幅）
│   └── admin/                后台管理页面
├── backend/                  后端
│   ├── server.js             Node + SQLite 后端（唯一入口）
│   └── applemusic.db         数据库文件（自动生成）
├── 24001010613-王烨-*.md     提示词、接口、数据库文档
├── 24001010613-王烨-applemusic.sql  数据库导出
├── agents.md                 本文件
└── README.md                 项目说明
```

## 三、代码风格

1. 原生 HTML5 + CSS3 + ES5/ES6 JavaScript，不使用 Vue / React / jQuery / UI 框架。
2. JavaScript 使用 IIFE 包裹，`'use strict'`；变量用 `var`，字符串优先单引号。
3. 不使用内联事件（`onclick=`），统一 `addEventListener` 绑定。
4. 所有接口返回 `{ code, message, data }` 结构，前端统一在 `wangye_request` 中处理。
5. 每个 HTML / JS / CSS 文件头部注释写明：作者、学号、班级、时间、功能。
6. 图片、图标、字体全部本地：图片为自绘 SVG，图标为内联 SVG，不引用任何 CDN。
7. 只做需求内改动，不顺手改动无关代码。

## 四、接口约定

- 前缀：`/api`
- 鉴权：请求头 `Authorization: Bearer <token>`
- 未登录访问受保护接口返回 `{ "code": 401, "message": "未登录" }`
- 后台接口要求 `role = admin`，否则同样返回 401
