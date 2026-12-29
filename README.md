# 跃小灵每日资讯

> 每日更新跃小灵最新动态、相关报道与银发科技行业前沿资讯。
> 线上地址：<https://jingjunbiao-jpg.github.io/>

## 特性

- **三种栏目**：产品发布（珊瑚/蓝）、跃小灵报道（墨绿/青）、行业新闻（芥末黄/紫）
- **双主题风格**：暖调手绘风（纸张纹理、水彩晕染、胶带涂鸦）与冷调科技风（玻璃卡片、细网格、光晕），顶栏按钮一键切换并记住选择
- **内容速览**：右侧每条资讯 100 字以内总结，点击定位到对应卡片，滚动时自动高亮当前条目
- **阅读记录**：自动记录已读文章并保存在浏览器本地，支持单条删除、清空与撤销
- **文章详情**：独立链接（`#/article/<id>`）、核心速览要点卡、正文、来源外链、上下篇与相关阅读
- **响应式**：桌面三栏、平板横条、手机单栏 + 速览抽屉与悬浮按钮

## 目录结构

```
index.html                 站点入口
assets/css/style.css       手绘风基础样式
assets/css/theme-tech.css  科技风主题（html[data-theme="tech"] 下生效）
assets/js/data.js          全部资讯内容（每日更新只需改这里）
assets/js/app.js           路由、渲染、主题、阅读记录等交互
```

## 每日更新

1. 在 `assets/js/data.js` 的 `YLZ_ISSUE_META` 中新增当天期次：`theme`（主题）、`note`（主编手记）、`keywords`。
2. 在 `YLZ_ARTICLES` 追加文章，字段：`id`、`date`、`category`（`product` / `report` / `industry`）、`art`、`bg`、`title`、`dek`、`summary`（≤100 字）、`publishedAt`、`source`、`readTime`、`tags`、`keyPoints`、`body`、`sources`；头条加 `featured: true`。
3. 提交并推送到 `main` 分支，GitHub Pages 会自动重新发布。

## 本地预览

直接用浏览器打开 `index.html`，或执行：

```bash
npx serve .
```
