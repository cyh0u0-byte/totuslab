// /rss.xml — 네이버 서치어드바이저·구독용 RSS
const { SITE, CATEGORIES, publishedPosts, esc, send } = require('./_lib');

module.exports = async (req, res) => {
  let posts = [];
  try { posts = await publishedPosts('slug,title,category,excerpt,thumbnail_url,published_at,updated_at', 50); } catch (e) { console.error('rss', e); }
  const items = posts.map((p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}/blog/${esc(p.slug)}</link>
      <guid isPermaLink="true">${SITE}/blog/${esc(p.slug)}</guid>
      <category>${esc(CATEGORIES[p.category] || '')}</category>
      <description>${esc(p.excerpt || p.title)}</description>
      <pubDate>${new Date(p.published_at).toUTCString()}</pubDate>${p.thumbnail_url ? `\n      <enclosure url="${esc(p.thumbnail_url)}" type="image/webp" length="0"/>` : ''}
    </item>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TOTUS LAB 블로그</title>
    <link>${SITE}/blog.html</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>병원 전문 GEO 마케팅 토투스랩의 GEO·의료 콘텐츠·의료광고 칼럼</description>
    <language>ko</language>${posts.length ? `\n    <lastBuildDate>${new Date(posts[0].updated_at).toUTCString()}</lastBuildDate>` : ''}
${items}
  </channel>
</rss>
`;
  send(res, 200, body, 'application/rss+xml; charset=utf-8');
};
