# frozen_string_literal: true

# Dream 主题 Jekyll 生成器
#
# 负责：
#   1. 首页 / 归档 / 分类 / 标签 / 瞬间 的分页页面生成（对应 Halo 的 page 对象）
#   2. 为每个分类、标签自动生成聚合页（对应 Halo 的 category.html / tag.html 路由）
#   3. 生成供模板使用的已排序标签、分类、站点统计等数据
#
# 注意：自定义插件无法在 GitHub Pages 的经典构建（--safe）中运行，
# 请使用 GitHub Actions 或其他 CI 执行 `jekyll build`。

module DreamFilters
  # 站内路径自动拼接 baseurl；站外链接原样输出
  def dream_url(input)
    return "" if input.nil?

    input = input.to_s
    return input if input.empty?
    return input if input.start_with?("http://", "https://", "//", "mailto:", "tel:", "javascript:", "#")

    baseurl = @context.registers[:site].config["baseurl"].to_s
    baseurl = baseurl.chomp("/")
    path = input.start_with?("/") ? input : "/#{input}"
    "#{baseurl}#{path}"
  end
end

Liquid::Template.register_filter(DreamFilters)

module Dream
  module_function

  def slug_for(name)
    s = name.to_s.strip.downcase
    s = s.gsub(/[^\p{L}\p{N}]+/u, "-")
    s = s.gsub(/-+/, "-").gsub(/^-|-$/, "")
    s = "item" if s.empty?
    s
  end

  # 置顶文章优先，其次按发布时间倒序
  def sort_posts(posts)
    posts.sort_by do |post|
      [post.data["pinned"] ? 0 : 1, -post.date.to_i]
    end
  end

  # 按时间倒序
  def sort_recent(posts)
    posts.sort_by { |post| -post.date.to_i }
  end

  def page_path(base, number)
    base = "/#{base}" unless base.start_with?("/")
    base = "#{base}/" unless base.end_with?("/")
    return base if number.to_i <= 1

    "#{base}page/#{number}/"
  end

  def pagination_links(base, current, total)
    link = lambda do |num|
      {
        "number" => num,
        "path" => page_path(base, num),
        "current" => num == current
      }
    end

    if total <= 9
      return (1..total).map { |i| link.call(i) }
    end

    links = []
    if current > 5
      links << link.call(1)
      links << { "ellipsis" => true }
    end

    start_page = current > 5 ? current - 2 : 1
    end_page = start_page + if current > 5
                              current < total - 4 ? 4 : 6
                            else
                              current < total - 4 ? 6 : 8
                            end
    first = end_page > total ? start_page - end_page + total : start_page
    last = end_page > total ? total : end_page
    (first..last).each { |i| links << link.call(i) }

    if current < total - 4
      links << { "ellipsis" => true }
      links << link.call(total)
    end
    links
  end

  def pagination_for(site, base, posts, number)
    per = (site.config["dream_paginate"] || 10).to_i
    per = 10 if per <= 0
    total = [(posts.size.to_f / per).ceil, 1].max
    slice = posts[(number - 1) * per, per] || []
    {
      "page" => number,
      "per_page" => per,
      "total_pages" => total,
      "total_count" => posts.size,
      "base" => base,
      "posts" => slice,
      "previous_page_path" => number > 1 ? page_path(base, number - 1) : nil,
      "next_page_path" => number < total ? page_path(base, number + 1) : nil,
      "links" => pagination_links(base, number, total)
    }
  end

  def new_page(site, dir, layout, title, data = {})
    page = Jekyll::PageWithoutAFile.new(site, site.source, dir, "index.html")
    page.content = ""
    page.data.merge!(
      "layout" => layout,
      "title" => title,
      "dream_generated" => true
    )
    page.data.merge!(data)
    site.pages << page
    page
  end

  # 生成分页页面；first_page 为已有的源页面（首页 / 瞬间页），为空时自动创建第 1 页
  def paginate(site, base, posts, layout, title, first_page: nil, extra: {})
    per = (site.config["dream_paginate"] || 10).to_i
    per = 10 if per <= 0
    total = [(posts.size.to_f / per).ceil, 1].max
    base = base.start_with?("/") ? base : "/#{base}"
    base = "#{base}/" unless base.end_with?("/")

    if first_page
      first_page.data["pagination"] = pagination_for(site, base, posts, 1)
      first_page.data.merge!(extra)
    else
      path = base.sub(%r{^/}, "").sub(%r{/$}, "")
      new_page(
        site,
        path,
        layout,
        title,
        extra.merge("pagination" => pagination_for(site, base, posts, 1))
      )
    end

    (2..total).each do |number|
      path = base.sub(%r{^/}, "").sub(%r{/$}, "")
      new_page(
        site,
        File.join(path, "page", number.to_s),
        layout,
        title,
        extra.merge("pagination" => pagination_for(site, base, posts, number))
      )
    end
  end

  class Generator < Jekyll::Generator
    priority :normal

    def generate(site)
      # ---------- 标签 / 分类元数据 ----------
      tag_meta = site.data["tag_meta"] || {}
      category_meta = site.data["category_meta"] || {}

      tags = site.tags.map do |name, posts|
        meta = tag_meta[name].is_a?(Hash) ? tag_meta[name] : {}
        slug = Dream.slug_for(name)
        {
          "name" => name,
          "displayName" => meta["displayName"] || name,
          "slug" => slug,
          "url" => "/tags/#{slug}/",
          "count" => posts.size,
          "color" => meta["color"] || "#ffffff",
          "posts" => Dream.sort_posts(posts)
        }
      end.sort_by { |t| [-t["count"], t["name"]] }

      categories = site.categories.map do |name, posts|
        meta = category_meta[name].is_a?(Hash) ? category_meta[name] : {}
        slug = Dream.slug_for(name)
        {
          "name" => name,
          "displayName" => meta["displayName"] || name,
          "slug" => slug,
          "url" => "/categories/#{slug}/",
          "count" => posts.size,
          "color" => meta["color"] || "#ffffff",
          "posts" => Dream.sort_posts(posts)
        }
      end.sort_by { |c| [-c["count"], c["name"]] }

      site.data["dream_tags"] = tags
      site.data["dream_categories"] = categories
      site.data["dream_tag_map"] = tags.each_with_object({}) { |t, h| h[t["name"]] = t }
      site.data["dream_category_map"] = categories.each_with_object({}) { |c, h| h[c["name"]] = c }

      stats = site.config["site_stats"] || {}
      site.data["dream_stats"] = {
        "post" => site.posts.docs.size,
        "category" => categories.size,
        "tag" => tags.size,
        "visit" => (stats["visit"] || 0).to_i,
        "upvote" => (stats["upvote"] || 0).to_i,
        "comment" => (stats["comment"] || 0).to_i
      }

      # ---------- 首页分页 ----------
      home = site.pages.find { |p| p.data["layout"] == "home" }
      all_posts = Dream.sort_posts(site.posts.docs)
      Dream.paginate(site, "/", all_posts, "home", nil, first_page: home)

      # ---------- 归档页分页 ----------
      Dream.paginate(site, "/archives/", Dream.sort_recent(site.posts.docs), "archives", "归档")

      # ---------- 分类 / 标签总览页 ----------
      Dream.new_page(site, "categories", "categories", "分类")
      Dream.new_page(site, "tags", "tags", "标签")

      # ---------- 分类聚合页 ----------
      categories.each do |category|
        Dream.paginate(
          site,
          category["url"],
          category["posts"],
          "category",
          "分类：#{category['displayName']}",
          extra: { "category" => category["name"] }
        )
      end

      # ---------- 标签聚合页 ----------
      tags.each do |tag|
        Dream.paginate(
          site,
          tag["url"],
          tag["posts"],
          "tag",
          "标签：#{tag['displayName']}",
          extra: { "tag" => tag["name"] }
        )
      end

      # ---------- 瞬间分页 ----------
      moments_docs = site.collections["moments"] ? site.collections["moments"].docs : []
      moments_sorted = moments_docs.sort_by { |doc| -doc.date.to_i }
      moments_page = site.pages.find { |p| p.data["layout"] == "moments" }
      Dream.paginate(site, "/moments/", moments_sorted, "moments", nil, first_page: moments_page)
    end
  end
end
