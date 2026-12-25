#!/usr/bin/env ruby
#
# Tag and category archive pages are thin lists of post links. Keep them out of the
# sitemap and mark them `noindex, follow` (rendered by _includes/metadata-hook.html),
# so search engines index the posts themselves.

Jekyll::Hooks.register :site, :pre_render do |site|
  site.pages.each do |page|
    next unless page.is_a?(Jekyll::Archives::Archive)

    page.data['sitemap'] = false
    page.data['robots'] = 'noindex, follow'
  end
end
