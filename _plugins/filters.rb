#!/usr/bin/env ruby
#
# Small Liquid filters used by the layouts.

module SiteFilters
  # Contents list for a post: [{ level, id, text }] from its h2 and h3 headings.
  def headings(html)
    html.to_s.scan(%r{<h([23])[^>]*\sid="([^"]+)"[^>]*>(.*?)</h\1>}m).map do |level, id, text|
      { 'level' => level.to_i, 'id' => id, 'text' => text.gsub(/<[^>]+>/, '').strip }
    end
  end

  # Inline Markdown: like `markdownify`, without the wrapping paragraph.
  def inline_md(text)
    site = @context.registers[:site]
    html = site.find_converter_instance(Jekyll::Converters::Markdown).convert(text.to_s)
    html.strip.sub(/\A<p>/, '').sub(%r{</p>\z}, '')
  end

  # Up to `count` other posts, ranked by shared tags, then shared category, then newest.
  def related_to(posts, page, count = 2)
    tags = Array(page['tags'])
    cats = Array(page['categories'])
    ranked = posts.reject { |p| p.url == page['url'] }.sort_by do |p|
      score = (Array(p.data['tags']) & tags).size * 2 + (Array(p.data['categories']) & cats).size
      [-score, -p.date.to_i]
    end
    picked = Array(page['related']).map do |slug|
      posts.find { |p| p.data['slug'] == slug } || raise("related: no post called #{slug}")
    end
    (picked + ranked).uniq.first(count)
  end

  # Rounded reading time in minutes.
  def reading_minutes(html)
    words = html.to_s.gsub(/<[^>]+>/, ' ').split.size
    [(words / 200.0).round, 1].max
  end
end

Liquid::Template.register_filter(SiteFilters)
