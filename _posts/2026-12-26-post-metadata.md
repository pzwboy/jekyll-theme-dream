---
title: 文章元数据与功能开关指南
date: 2026-12-26 10:00:00 +0800
categories: [指南]
tags: [Jekyll, 元数据, 主题]
description: 介绍 Dream 主题支持的文章 front matter 元数据：置顶、封面、摘要、KaTeX、版权声明、分享、打赏与评论开关等。
cover: https://picsum.photos/seed/dream-meta/1200/600
pinned: false
thumbnail_mode: default
tips: 这是一条文章顶部提示（tips 字段示例），可以填写任意文本或 HTML。
katex: false
copyright: true
share: true
donate: true
allowComment: true
author: 玖涯
last_modified_at: 2026-12-28 09:00:00 +0800
stats:
  visit: 320
  upvote: 18
  comment: 5
---

每篇文章都可以在 Markdown 文件开头的 `---` 之间通过 YAML 编写**元数据（front matter）**，用来控制这篇文章在列表中的展示方式，以及版权声明、分享、打赏、公式渲染、评论等功能开关。

本文本身就是一份可直接参考的元数据示例：它开启了顶部提示、版权声明、分享与打赏，并设置了封面、统计数字和最后更新日期。

## 完整示例

```yaml
---
title: 文章标题
date: 2026-12-26 10:00:00 +0800
categories: [指南]
tags: [Jekyll, 元数据, 主题]
description: 文章摘要，用于列表摘要与 SEO 描述
cover: https://picsum.photos/seed/dream-meta/1200/600
pinned: false
thumbnail_mode: default
tips: 文章顶部提示，支持 HTML
katex: false
copyright: true
share: true
donate: true
allowComment: true
author: 玖涯
last_modified_at: 2026-12-28 09:00:00 +0800
stats:
  visit: 320
  upvote: 18
  comment: 5
---
```

## 字段说明

| 字段 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `title` | 文本 | 无（建议填写） | 文章标题，显示在列表、文章页与浏览器标题中。 |
| `date` | 日期时间 | 文件名中的日期 | 发布时间，格式建议 `YYYY-MM-DD HH:MM:SS +0800`，用于排序与展示。 |
| `categories` | 列表 / 文本 | 无 | 文章分类，可写 `[指南]` 或单个分类名；会自动生成对应分类页。 |
| `tags` | 列表 / 文本 | 无 | 文章标签，用于标签页、标签云与站内搜索。 |
| `description` | 文本 | 自动截取正文前 160 字 | 文章摘要，用于列表摘要与页面 `<meta name="description">`。 |
| `cover` | 图片路径 / URL | `post.default_thumbnail` | 文章封面图，用作文章页头图与列表缩略图；留空则回退到全局默认封面图。 |
| `pinned` | 布尔值 | `false` | 是否置顶。置顶文章排在文章列表最前，并使用全局的 `post.top_thumbnail_mode`。 |
| `thumbnail_mode` | 文本 | 跟随全局配置 | 覆盖本文在文章列表中的缩略图模式，可选 `default` / `back` / `small` / `small-right` / `small-alter` / `grid`；置顶文章还支持 `fold`。 |
| `tips` | 文本 / HTML | 无 | 在文章顶部显示一条可关闭的提示条，支持 HTML。 |
| `katex` | 布尔值 | 跟随 `post.enable_katex` | 是否加载 KaTeX 渲染数学公式，详见另一篇示例文章《数学公式渲染示例》。 |
| `copyright` | 布尔值 | 跟随 `post.enable_copyright` | 是否在文章底部显示版权声明（标题、链接、作者、发布日期、更新日期、许可协议）。 |
| `share` | 布尔值 | 跟随 `post.enable_post_share` | 是否显示文章分享按钮。 |
| `donate` | 布尔值 | 跟随 `post.enable_post_donate` | 是否显示打赏入口；需要同时在 `_data/theme.yml` 配置 `post.donate_alipay` 或 `post.donate_wechat` 二维码，否则不会出现打赏按钮。 |
| `allowComment` | 布尔值 | `true` | 是否显示本篇文章的评论区；还需要在 `_config.yml` 中开启评论服务（`comments.enable: true` 并配置 provider）。 |
| `author` | 文本 | `_data/author.yml` 的 `displayName` | 覆盖版权声明中显示的作者名称。 |
| `last_modified_at` | 日期时间 | 等于 `date` | 最后更新日期，用于版权声明的“更新于”和文章失效提示。 |
| `stats.visit` | 数字 | `0` | 展示用阅读量。静态站没有后端，此处填写的是展示初始值。 |
| `stats.upvote` | 数字 | `0` | 展示用点赞数，同时作为点赞按钮的初始点赞数；用户点赞会保存在浏览器本地。 |
| `stats.comment` | 数字 | `0` | 展示用评论数，同样为静态展示值。 |

## 覆盖优先级

文章级元数据会覆盖全局配置，优先级为：

1. 文章 front matter 中的字段（如 `copyright: false`）；
2. `_data/theme.yml` 中对应分组的全局配置（如 `post.enable_copyright`）；
3. `_config.yml` 中 `defaults` 设置的默认值（默认 `layout: post`、`allowComment: true`）。

例如，只想在某一篇文章关闭版权声明、同时打开公式渲染，可以这样写：

```yaml
copyright: false
katex: true
```

想把这篇文章置顶并使用背景图模式的列表缩略图：

```yaml
pinned: true
thumbnail_mode: back
```

## 与原 Halo 主题字段的对应

如果你是从 Halo 版 Dream 主题迁移过来的文章，原版「文章元数据」里的开关在 Jekyll 版中对应如下：

| 原 Halo 字段 | Jekyll front matter 字段 |
| --- | --- |
| `enable_copyright` | `copyright` |
| `enable_share` | `share` |
| `enable_donate` | `donate` |
| `enable_katex` | `katex` |
| `thumbnail_mode` | `thumbnail_mode`（同名） |
| `tips` | `tips`（同名） |

## 页面（Page）也支持

除了文章之外，使用 `layout: page` 的独立页面同样支持 `title`、`description`、`tips`、`katex`、`copyright`、`share`、`donate`、`allowComment`、`author`、`last_modified_at` 等字段，写法与文章一致。普通页面的 `cover` 会作为页面头图显示。

## 全局配置在哪里

主题的全局配置位于 `_data/theme.yml`，每一项都附有功能名称、原主题说明与可选值注释；例如 `post` 分组中的 `enable_copyright`、`default_thumbnail`、`code_fold_line` 等。修改全局配置后重新构建即可生效：

```bash
bundle exec jekyll build
```

> 提示：修改 front matter 中的任何字段后，都需要重新执行构建或让 `jekyll serve` 自动重建，页面才会更新。
