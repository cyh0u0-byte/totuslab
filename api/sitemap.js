// /sitemap.xml — 고정 페이지 + 발행된 블로그 글
const { SITE, publishedPosts, esc, send } = require('./_lib');

const PAGES = ['/', '/geo.html', '/blog.html', '/contact.html'];

module.exports = async (req, res) => {
  let posts = [];
  try { posts = await publishedPosts('slug,published_at,updated_at', 5000); } catch (e) { console.error('sitemap', e); }
  const latest = posts.length ? posts[0].updated_at : null;
  const urls = PAGES.map((p) => `  <url><loc>${SITE}${p}</loc>${p === '/blog.html' && latest ? `<lastmod>${latest.slice(0, 10)}</lastmod>` : ''}</url>`)
    .concat(posts.map((p) => `  <url><loc>${SITE}/blog/${esc(p.slug)}</loc><lastmod>${(p.updated_at || p.published_at).slice(0, 10)}</lastmod></url>`));
  send(res, 200, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, 'application/xml; charset=utf-8');
};
