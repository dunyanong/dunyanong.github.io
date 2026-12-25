#!/usr/bin/env ruby
#
# Turns plain images and clips into fast ones at build time, using the sizes in
# _data/media.yml (written by tools/images.sh). Markdown and includes stay simple.
#
# - <img src="/assets/..."> gets width/height (no layout shift), lazy loading, and a
#   <picture> with AVIF sizes when they exist. `data-eager` loads it straight away.
# - An image followed by an _italic line_ in a post becomes a <figure> with a caption.
# - <video poster="..."> gets width/height from its poster.
# - Tables get a wrapper that scrolls sideways on narrow screens.
# - SVG drawings get the class `is-diagram`, which the dark theme inverts.

module SiteMedia
  DEFAULT_SIZES = '(min-width: 760px) 720px, 92vw'

  module_function

  def attribute(tag, name)
    tag[/\s#{name}="([^"]*)"/, 1]
  end

  def with_size(tag, info)
    return tag if info.nil? || tag =~ /\sheight="/

    tag = tag.sub(/\swidth="[^"]*"/, '')
    tag.sub(/\A<(img|video)/, "<\\1 width=\"#{info['w']}\" height=\"#{info['h']}\"")
  end

  def image(tag, media)
    src = attribute(tag, 'src')
    info = media[src]
    return tag if info.nil?

    # A width written in Markdown ({: width="700" }) caps the display size.
    cap = attribute(tag, 'width') unless tag =~ /\sheight="/
    out = with_size(tag, info)
    out = out.sub('<img', "<img style=\"max-width: #{cap}px\"") if cap

    if out.include?(' data-eager')
      out = out.sub(/\sdata-eager(="[^"]*")?/, ' fetchpriority="high"')
    else
      out = out.sub('<img', '<img loading="lazy"') unless out.include?(' loading=')
      out = out.sub('<img', '<img decoding="async"')
    end

    if src.end_with?('.svg') && !out.include?('is-diagram')
      out = out.include?(' class="') ? out.sub(' class="', ' class="is-diagram ') : out.sub('<img', '<img class="is-diagram"')
    end

    sizes = attribute(out, 'sizes') || DEFAULT_SIZES
    out = out.sub(/\ssizes="[^"]*"/, '')
    return out if info['avif'].nil? || info['avif'].empty?

    base = src.sub('/assets/img/', '/assets/img/gen/').sub(/\.jpg\z/, '')
    srcset = info['avif'].map { |w| "#{base}-#{w}.avif #{w}w" }.join(', ')
    "<picture><source type=\"image/avif\" srcset=\"#{srcset}\" sizes=\"#{sizes}\">#{out}</picture>"
  end

  def process(html, media)
    html = html.gsub(%r{<p>\s*(<img[^>]*>)\s*(?:<br\s*/?>)?\s*<em>(.*?)</em>\s*</p>}m) do
      "<figure>#{Regexp.last_match(1)}<figcaption>#{Regexp.last_match(2)}</figcaption></figure>"
    end
    html = html.gsub(/<table.*?<\/table>/m) { |table| "<div class=\"table-scroll\">#{table}</div>" }
    html = html.gsub(/<img\s[^>]*>/) { |tag| image(tag, media) }
    html.gsub(/<video\s[^>]*>/) { |tag| with_size(tag, media[attribute(tag, 'poster')]) }
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next unless doc.output_ext == '.html' && doc.output.is_a?(String)

  media = doc.site.data['media'] || {}
  doc.output = SiteMedia.process(doc.output, media)
end
