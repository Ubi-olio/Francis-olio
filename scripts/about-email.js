// Reuse the upstream theme's copy button for the second About address.
hexo.extend.filter.register('after_render:html', function (html) {
  if (!html.includes('class="about-links"')) return html;
  const { email, personal_email: personal } = hexo.theme.config.about;
  if (!email || !personal || personal === email) return html;
  const escape = value => hexo.extend.helper.get('escape_html')(value);
  const primary = escape(email);
  const secondary = escape(personal);
  if (html.includes('data-copy="' + secondary + '"')) return html;
  return html.replace(/<div class="link-item copy-btn" data-copy="[^"]*">[\s\S]*?<\/div>/,
    button => button.includes('data-copy="' + primary + '"')
      ? button + '\n' + button.split(primary).join(secondary) : button);
});
