---
title: Liquid 模板迁移笔记
date: 2026-12-12 20:15:00 +0800
categories: [技术]
tags: [Liquid, Jekyll]
description: 整理 Thymeleaf 与 Liquid 的语法差异，以及迁移中踩过的坑。
stats:
  visit: 512
  upvote: 23
  comment: 4
---

Thymeleaf 拥有强大的表达式和工具类，而 Liquid 更克制。迁移时最常见的替换如下：

1. `th:each` → `{% raw %}{% for %}{% endraw %}`
2. `th:if` / `th:unless` → `{% raw %}{% if %}{% endraw %}` / `{% raw %}{% unless %}{% endraw %}`
3. `th:with` → `{% raw %}{% assign %}{% endraw %}`
4. `#strings.isEmpty(x)` → 直接判断 `x == nil or x == ''`

```liquid
{% raw %}{% for post in site.posts limit: 5 %}
  <a href="{{ post.url | relative_url }}">{{ post.title }}</a>
{% endfor %}{% endraw %}
```

需要注意 Liquid **没有括号表达式**，复杂的条件需要拆成多个 `assign` 变量；同时 `false` 与 `''` 在 `default` 过滤器中的行为也和 Thymeleaf 不同。

对于主题里大量重复的热度计算、摘要裁剪等逻辑，这次移植通过 `_includes` 复用，并借助 `_plugins/dream.rb` 在 Ruby 层完成分页与页面生成。
