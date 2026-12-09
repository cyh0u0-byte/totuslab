// /blog/글주소 — 블로그 디자인(상단 메뉴·푸터)을 그대로 쓰고 가운데에 글 본문을 넣어 완성된 HTML로 보냄
const { SITE, CATEGORIES, sb, blogTemplate, esc, fmtDate, cleanBody, absolutize, splitTemplate, load, send } = require('./_lib');

const POST_CSS = `<style id="post-css">
.post-body{font-size:17px;line-height:1.9;color:#2A2A2A;word-break:keep-all;overflow-wrap:break-word}
.post-body>*:first-child{margin-top:0}
.post-body p{margin:0 0 1.4em}
.post-body h2{margin:2.4em 0 .8em;font-size:24px;line-height:1.45;font-weight:600;color:#1A1A1A;letter-spacing:-.01em}
.post-body h3{margin:2em 0 .6em;font-size:19px;line-height:1.5;font-weight:600;color:#1A1A1A}
.post-body h4{margin:1.6em 0 .5em;font-size:17px;font-weight:600}
.post-body ul,.post-body ol{margin:0 0 1.4em;padding-left:1.4em}
.post-body li{margin:.3em 0}
.post-body strong{font-weight:600;color:#1A1A1A}
.post-body a{color:#1A1A1A;text-decoration:underline;text-decoration-color:rgba(111,168,74,.7);text-decoration-thickness:2px;text-underline-offset:.3em}
.post-body blockquote{margin:1.6em 0;padding:4px 0 4px 20px;border-left:2px solid #6FA84A;color:#444}
.post-body img{max-width:100%;height:auto;border-radius:12px;display:block;margin:1.6em auto}
.post-body figcaption{font-size:13px;color:#6B6B6B;text-align:center;margin-top:-1em}
.post-body hr{border:0;border-top:1px solid #E5E5E5;margin:2.4em 0}
.post-body table{width:100%;border-collapse:collapse;margin:1.6em 0;font-size:15px;display:block;overflow-x:auto}
.post-body th,.post-body td{border:1px solid #E5E5E5;padding:10px 12px;text-align:left;vertical-align:top}
.post-body th{background:#F7F9F4;font-weight:600}
.post-faq summary{list-style:none;cursor:pointer}
.post-faq summary::-webkit-details-marker{display:none}
.post-faq[open] .faq-ic{transform:rotate(45deg)}
@media (max-width:899px){.post-body{font-size:16px}.post-body h2{font-size:21px}.post-body h3{font-size:18px}}
</style>`;

function faqHtml(faq) {
  if (!faq.length) return '';
  return `<section style="margin-top: 72px; padding-top: 48px; border-top: 1px solid #E5E5E5" aria-labelledby="faq-h">
<h2 id="faq-h" style="margin: 0 0 20px; font-size: 22px; font-weight: 600">자주 묻는 질문</h2>
${faq.map((f) => `<details class="post-faq" style="border-bottom: 1px solid #E5E5E5; padding: 18px 0"><summary style="display: flex; justify-content: space-between; gap: 16px; font-size: 17px; font-weight: 500; line-height: 1.6"><span>${esc(f.q)}</span><span class="faq-ic" aria-hidden="true" style="flex: none; font-size: 22px; line-height: 1; color: #6FA84A; transition: transform .2s">+</span></summary><div style="margin-top: 12px; font-size: 16px; line-height: 1.85; color: #444; white-space: pre-line">${esc(f.a)}</div></details>`).join('\n')}
</section>`;
}

function article(p, mobile) {
  const pad = mobile ? '0 24px' : '0 80px';
  const top = mobile ? '56px' : '96px';
  const titleSize = mobile ? '28px' : '40px';
  const thumb = p.thumbnail_url
    ? `<img src="${esc(p.thumbnail_url)}" alt="${esc(p.thumbnail_alt || p.title)}" width="1200" height="630" style="width: 100%; height: auto; aspect-ratio: 1200 / 630; object-fit: cover; border-radius: 16px; border: 1px solid #E8EDE0; display: block; margin: 0 0 56px">`
    : '';
  return `<article style="padding: ${pad}"><div style="max-width: 760px; margin: 0 auto; padding: ${top} 0 ${mobile ? '96px' : '140px'}">
<p style="margin: 0 0 20px; display: flex; align-items: center; gap: 8px; font-family: Outfit, sans-serif; font-size: 12px; letter-spacing: .14em; text-transform: uppercase"><a href="/blog.html" style="color: #6B6B6B; text-decoration: none">Blog</a><span aria-hidden="true" style="color: #C8C8C8">/</span><span style="display: inline-flex; align-items: center; gap: 8px; color: #4F7F32"><span style="width: 6px; height: 6px; border-radius: 50%; background: #6FA84A" aria-hidden="true"></span>${esc(CATEGORIES[p.category] || '')}</span></p>
<h1 style="margin: 0; font-size: ${titleSize}; line-height: 1.38; font-weight: 500; letter-spacing: -.02em; color: #1A1A1A">${esc(p.title)}</h1>
<p style="margin: 20px 0 ${mobile ? '36px' : '48px'}; font-size: 14px; color: #6B6B6B">${esc(p.author || '천영현')} · <time datetime="${esc(p.published_at)}">${fmtDate(p.published_at)}</time></p>
${thumb}
<div class="post-body">${cleanBody(p.body_html)}</div>
${faqHtml(p.faq)}
<p style="margin: 72px 0 0"><a href="/blog.html" style="display: inline-flex; align-items: center; height: 44px; padding: 0 20px; border: 1px solid #1A1A1A; border-radius: 6px; font-size: 14px; font-weight: 500; color: #1A1A1A; text-decoration: none">← 블로그 목록</a></p>
</div></article>`;
}

function notFound(mobile) {
  return `<section style="padding: ${mobile ? '0 24px' : '0 80px'}"><div style="max-width: 760px; margin: 0 auto; padding: 120px 0 160px; text-align: center">
<h1 style="margin: 0; font-size: 28px; font-weight: 500">글을 찾을 수 없어요</h1>
<p style="margin: 16px 0 32px; color: #6B6B6B">주소가 바뀌었거나 아직 발행되지 않은 글이에요.</p>
<a href="/blog.html" style="display: inline-flex; align-items: center; height: 44px; padding: 0 20px; border: 1px solid #1A1A1A; border-radius: 6px; font-size: 14px; font-weight: 500; color: #1A1A1A; text-decoration: none">블로그 목록으로</a></div></section>`;
}

// #top 안에서 상단 메뉴(첫 블록)와 푸터만 남기고 가운데를 바꿈
function swapMain($, inner) {
  const top = $('#top').first();
  const kids = top.children();
  kids.each((_, el) => {
    const $el = $(el);
    const keep = $el.is('footer') || $el.hasClass('stick') || $el.is('[data-if]');
    if (!keep) $el.remove();
  });
  top.find('footer').first().before(inner);
}

function setHead($, p, url) {
  const title = `${p.title} · TOTUS LAB`;
  const desc = p.excerpt || p.title;
  const img = p.thumbnail_url || `${SITE}/og.png`;
  $('title').text(title);
  $('meta[name="description"]').attr('content', desc);
  $('meta[property="og:title"]').attr('content', title);
  $('meta[property="og:description"]').attr('content', desc);
  $('meta[property="og:type"]').attr('content', 'article');
  $('meta[property="og:url"]').attr('content', url);
  $('meta[property="og:image"]').attr('content', img);
  $('meta[name="twitter:image"]').attr('content', img);
  $('link[rel="canonical"]').attr('href', url);
  $('meta[property="og:image:width"], meta[property="og:image:height"]').remove();
  $('head').append(`<meta property="article:published_time" content="${esc(p.published_at)}">\n<meta property="article:modified_time" content="${esc(p.updated_at)}">\n<link rel="alternate" type="application/rss+xml" title="TOTUS LAB 블로그" href="${SITE}/rss.xml">\n${POST_CSS}`);

  const graph = [
    { '@type': 'BlogPosting', '@id': `${url}#article`, headline: p.title, description: desc, image: img,
      datePublished: p.published_at, dateModified: p.updated_at, inLanguage: 'ko-KR', mainEntityOfPage: url,
      articleSection: CATEGORIES[p.category] || undefined,
      author: { '@type': 'Person', name: p.author || '천영현', worksFor: { '@id': `${SITE}/#org` } }, publisher: { '@id': `${SITE}/#org` } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: '블로그', item: `${SITE}/blog.html` },
      { '@type': 'ListItem', position: 3, name: p.title, item: url }] }
  ];
  if (p.faq.length) graph.push({ '@type': 'FAQPage', mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  // 회사 정보(ProfessionalService)는 기존 블로그 페이지 것을 재사용
  const ld = $('script[type="application/ld+json"]').first();
  let org = null;
  try { org = JSON.parse(ld.html())['@graph'].find((g) => g['@type'] === 'ProfessionalService'); } catch (e) { /* 없음 */ }
  if (org) graph.unshift(org);
  ld.text(JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c'));
}

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.slug) || '').toLowerCase();
  let p = null;
  if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    try {
      const rows = await sb(`posts?select=*&slug=eq.${encodeURIComponent(slug)}&status=eq.published&limit=1`);
      p = rows && rows[0];
    } catch (e) { console.error('post', e); return send(res, 503, '잠시 후 다시 시도해 주세요.', 'text/plain; charset=utf-8', 'no-store'); }
  }
  if (p) p.faq = Array.isArray(p.faq) ? p.faq.filter((f) => f && f.q && f.a) : [];

  const parts = splitTemplate(blogTemplate());
  const $ = load(parts.before + parts.after);
  const $m = load(parts.mobile, false);
  const url = p ? `${SITE}/blog/${p.slug}` : '';

  swapMain($, p ? article(p, false) : notFound(false));
  swapMain($m, p ? article(p, true) : notFound(true));
  if (p) setHead($, p, url);
  else { $('title').text('글을 찾을 수 없어요 · TOTUS LAB'); $('head').append('<meta name="robots" content="noindex">'); $('meta[name="robots"]').first().remove(); }
  absolutize($);
  absolutize($m);

  const full = $.html();
  const marker = '<template id="m">';
  const i = full.indexOf(marker);
  const j = full.indexOf('</template>', i);
  send(res, p ? 200 : 404, full.slice(0, i + marker.length) + $m.html() + full.slice(j));
};
