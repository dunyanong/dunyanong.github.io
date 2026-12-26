#!/usr/bin/env ruby
#
# Tidies the JSON-LD written by jekyll-seo-tag after each page is rendered:
# - the author of every page points at the one Person described on the home page (#person)
# - "imageObject" becomes "ImageObject", and its "alt" becomes "caption", the names schema.org defines

require 'json'

module SiteSchema
  SCRIPT = %r{(<script type="application/ld\+json">)(.*?)(</script>)}m

  module_function

  def fix(node, name, person_id)
    case node
    when Array then node.map { |n| fix(n, name, person_id) }
    when Hash
      out = node.transform_values { |v| fix(v, name, person_id) }
      out['@type'] = 'ImageObject' if out['@type'] == 'imageObject'
      out['caption'] = out.delete('alt') if out['@type'] == 'ImageObject' && out['alt']
      out['@id'] ||= person_id if out['@type'] == 'Person' && out['name'] == name
      out
    else node
    end
  end

  def process(html, name, person_id)
    html.gsub(SCRIPT) do
      open_tag, body, close_tag = Regexp.last_match.captures
      json = JSON.generate(fix(JSON.parse(body), name, person_id)).gsub('</', '<\/')
      "#{open_tag}#{json}#{close_tag}"
    end
  end
end

Jekyll::Hooks.register [:pages, :documents], :post_render do |doc|
  next unless doc.output_ext == '.html' && doc.output.is_a?(String)

  config = doc.site.config
  person_id = "#{config['url']}#{config['baseurl']}/#person"
  doc.output = SiteSchema.process(doc.output, config['author']['name'], person_id)
end
