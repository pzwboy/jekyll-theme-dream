---
title: 欢迎来到梦之城
date: 2026-12-20 09:30:00 +0800
categories: [随笔]
tags: [Dream, Jekyll, 主题]
pinned: true
cover: https://picsum.photos/seed/dream-cover-1/1200/600
description: 梦之城，童话梦境。这是一篇置顶示例文章，用来展示主题的背景图模式与置顶效果。
stats:
  visit: 1280
  upvote: 66
  comment: 12
---

欢迎来到「梦之城」。这是一个从 Halo 主题 [halo-theme-dream2.0-fixed](https://github.com/pzwboy/halo-theme-dream2.0-fixed) 移植而来的 Jekyll 主题。

## 为什么要移植

Halo 主题基于 Thymeleaf 服务端渲染，拥有完善的后台与插件生态；而 Jekyll 是纯静态生成，适合部署在 GitHub Pages、对象存储或任意静态托管上。

这次移植保留了：

- 原有的全部视觉样式与 CSS/JS 资源；
- 暗色模式、代码块折叠、图片预览、樱花特效等前端交互；
- 主题的配置项语义（迁移到 `_data/theme.yml`）。

## 文章功能示例

主题支持置顶、封面图、分类、标签、版权声明、分享、打赏、相关导航等常见能力。你可以在 front matter 中自由控制它们：

```yaml
---
title: 欢迎来到梦之城
pinned: true
cover: /assets/img/cover.jpg
katex: true
share: true
copyright: true
donate: true
---
```

> 愿每一篇文字，都能在梦境里找到回声。
