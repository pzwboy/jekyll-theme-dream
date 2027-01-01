---
title: 从 Halo 到 Jekyll：Dream 主题移植记
date: 2026-12-18 14:00:00 +0800
categories: [技术]
tags: [Jekyll, Halo, 主题移植]
cover: https://picsum.photos/seed/dream-cover-2/1200/600
description: 记录将 Halo 2.x 的 Dream 主题移植到 Jekyll 的方案设计与实现细节。
stats:
  visit: 860
  upvote: 42
  comment: 8
---

Halo 2.x 的主题模板使用 Thymeleaf，而 Jekyll 使用 Liquid。两者在语法和运行模型上差异很大，因此这次移植并不是简单的"替换模板"，而是按层次拆分并重写。

## 分层映射

| Halo | Jekyll |
| --- | --- |
| `templates/*.html` | `_layouts/*.html` |
| `templates/main`、`common`、`widget` | `_includes/` |
| `settings.yaml` | `_data/theme.yml` |
| `templates/assets` | `assets/` |
| `postFinder` / `tagFinder` 等 | `site.posts` / `site.tags` + 生成器 |

## 需要注意的差异

- Halo 的文章统计、点赞、评论依赖服务端 API，静态站需要用第三方服务或本地存储替代；
- 主题配置从后台表单变为 YAML 文件，修改后需要重新构建；
- 分类、标签、归档页由 `_plugins/dream.rb` 自动生成。

完整的移植过程并不复杂，但需要耐心逐页核对 DOM 结构与 class 命名，才能让原有 CSS/JS 继续工作。
