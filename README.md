# Apple Music 风格移动端音乐站

> 高级网页设计I · 三级项目
> 王烨 · 24001010613 · 计算机24006 · 2026-12-07

## 一、项目概况

以 Apple Music 为选题，独立完成一个移动端音乐网站：前台 11 个页面，后台 1 个管理页（含仪表盘与 3 个实体的增删改查），后端使用 Node.js 原生模块 + SQLite，数据由自建接口提供并驱动前端渲染。前台界面按 Apple Music 原版浅色风格还原，底部为「主页 / 新发现 / 广播 / 资料库 + 搜索」悬浮底栏与迷你播放胶囊。

- 选题路径：**模仿已有产品（Apple Music）**，配色、字体层级、卡片比例参考 Apple Music 移动端，页面结构与文案为本人重写。
- 访问地址（本地）：<http://localhost:3006/index.html>
- 后台地址：<http://localhost:3006/admin/index.html>
- 演示账号：普通用户 `wangye / 123456`；管理员 `admin / admin123`

## 二、技术架构

| 层 | 技术 |
|---|---|
| 结构 | HTML5，`viewport` 适配移动端 |
| 样式 | 原生 CSS3：Flex / Grid、变量、`transition`、`@keyframes`、`aspect-ratio` |
| 交互 | 原生 JavaScript（fetch、DOM、localStorage、FormData） |
| 后端 | Node.js 24 原生 `http` + `node:sqlite`，**零第三方依赖** |
| 数据库 | SQLite（`backend/applemusic.db`，首次启动自动建表并写入种子数据） |
| 鉴权 | HMAC-SHA256 签名 token，`localStorage` 保存，接口校验 `Authorization: Bearer` |
| 密码 | `crypto.scryptSync` 加盐哈希，不存明文 |
| 图表 | Canvas 手绘柱状图，数据来自 `/api/admin/overview` |
| 资源 | 封面 / 横幅为自绘 SVG，图标为内联 SVG，**全站无 CDN** |

## 三、页面清单

以下页面均位于 `frontend/` 目录，后端代码位于 `backend/` 目录。

| 序号 | 文件 | 页面 | 层级 | 主要功能 |
|---|---|---|---|---|
| 1 | index.html | 主页（专属精选推荐） | 一级 | 编辑精选轮播、最近播放、分类栏目、音乐回忆、AI 助手入口 |
| 2 | discover.html | 新发现 | 一级 | 编辑精选、空间音频、热门歌曲、最新发行、流派探索 |
| 3 | radio.html | 广播 | 一级 | 正在直播、热门电台节目、新近内容、按心情收听 |
| 4 | list.html | 资料库 | 二级 | 最近添加网格、分类筛选、排序、分页 |
| 5 | detail.html | 专辑详情 | 三级 | `?id=` 传参、曲目、收藏、评论、相关推荐 |
| 6 | login.html | 登录 | — | 表单校验、token 保存、登录后回跳 |
| 7 | register.html | 注册 | — | 用户名唯一性校验、密码一致性校验 |
| 8 | profile.html | 个人中心 | — | 用户信息、收藏列表、清除记录、退出登录 |
| 9 | search.html | 搜索 | — | 关键词搜索、搜索历史（localStorage） |
| 10 | about.html | 关于 | — | 项目说明、技术要点、交互与动画清单 |
| 11 | assistant.html | AI 音乐助手 | 一级 | 对话式心情推荐，调用 `/api/llm/recommend` |
| 12 | frontend/admin/index.html | 后台管理 | — | 仪表盘图表、专辑/歌手/用户 CRUD、搜索、分页 |

## 四、JavaScript 效果（≥6）

1. 轮播图：主页 3 张推荐位，自动播放 + 圆点点击 + 手势滑动，右侧露出下一张。
2. 选项卡：列表页分类胶囊切换。
3. 搜索过滤：搜索页输入即请求 `/api/search`，实时渲染。
4. 滚动吸附：页头 `position: sticky` 吸顶。
5. 本地存储：搜索历史、最近播放、登录 token、用户信息。
6. 表单校验：登录 / 注册 / 后台表单正则校验。
7. 收藏与评论：需登录，未登录跳转登录页并回跳。
8. 后台分页与搜索：专辑服务端分页，歌手/用户客户端分页。
9. 弹窗表单：后台新增 / 编辑复用同一个模态框。
10. 夜间模式：页头月亮按钮切换深浅主题，`localStorage` 持久化，跨页面保持。
11. 歌词面板：播放器左下角歌词按钮切换，按播放进度高亮并自动滚动，手动滚动后暂停跟随 4 秒再恢复。6 首代表作使用真实歌词片段，其余曲目使用原创歌词示意，保证每首歌都有可滚动歌词。

## 五、动画（≥3）

1. `transition`：卡片悬停上浮、按钮按下缩放、封面 Hover 阴影，0.2–0.28s ease。
2. `animation`：详情页封面呼吸光 `wangye_breath`，2.6s infinite；加载旋转 `wangye_spin`。
3. `canvas`：后台柱状图用 `requestAnimationFrame` 逐条生长，700ms 缓出。

## 六、接口一览（详见 interface 文档）

`/api/albums/list`、`/api/albums/detail`、`/api/search`、`/api/categories`、`/api/artists/list`、
`/api/user/login`、`/api/user/register`、`/api/user/profile`、`/api/favorites`、`/api/comments`、
`/api/llm/recommend`、`/api/admin/overview`、`/api/admin/albums|artists|users`（CRUD）。

## 七、本地运行

```bash
# 1. 进入后端目录
cd applemusic/backend

# 2. 启动服务（Node ≥ 22，自带 node:sqlite）
node server.js

# 3. 浏览器访问（手机宽度效果最佳，F12 切换设备模式）
#    http://localhost:3006/index.html
#    http://localhost:3006/admin/index.html
```

数据库文件 `backend/applemusic.db` 首次启动自动创建；删除该文件后重启即可重新生成种子数据。

## 八、目录

见 [agents.md](./agents.md)。

## 九、开发与 AI 使用

页面与接口初稿由 Trae 对话式 AI 生成，本人负责需求描述、结构规划、逐页验证与问题修正；提示词与修改过程见 `24001010613-王烨-prompt.md`。

## 十、GitHub Pages 静态演示

在线预览：<https://littleblue678.github.io/applemusic/>

GitHub Pages 只能托管静态文件，不能运行 Node + SQLite 后端，因此仓库中的 `docs/` 是前端静态演示版：

- `docs/` 由 `frontend/` 复制而来，并额外加载 `docs/js/mock.js`。
- 接口数据来自 `docs/data/db.json` 快照，由 `backend/applemusic.db` 导出。
- 浏览、搜索、详情、歌词、夜间模式均可正常使用；登录、收藏、评论、后台 CRUD 的数据保存在浏览器 `localStorage` 中，仅用于演示。
- 完整的前后端功能仍以本地 `backend/server.js` 为准。

更新线上演示时，把 `frontend/` 的改动同步到 `docs/`，并保留 `docs/js/mock.js` 与 HTML 中的 mock 脚本引用即可。
