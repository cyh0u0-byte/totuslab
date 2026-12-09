// /blog.html — 디자인 파일(blog.html)을 그대로 쓰고, 글 카드 자리만 실제 발행 글로 채워서 보냄
const { CATEGORIES, publishedPosts, blogTemplate, esc, fmtDate, splitTemplate, load, send } = require('./_lib');

function card(p) {
  const thumb = p.thumbnail_url
    ? `<img src="${esc(p.thumbnail_url)}" alt="${esc(p.thumbnail_alt || p.title)}" loading="lazy" decoding="async" style="width: 100%; height: 100%; object-fit: cover; display: block">`
    : '';
  return `<a href="/blog/${esc(p.slug)}" data-cat="${esc(p.category)}" style="display: block; text-decoration: none; color: #1A1A1A">` +
    `<div style="aspect-ratio: 1200 / 630; border-radius: 16px; overflow: hidden; background: #F3F6EE; border: 1px solid #E8EDE0">${thumb}</div>` +
    `<p style="margin: 20px 0 0; display: flex; align-items: center; gap: 8px; font-family: Outfit, sans-serif; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: #4F7F32"><span style="width: 6px; height: 6px; border-radius: 50%; background: #6FA84A" aria-hidden="true"></span>${esc(CATEGORIES[p.category] || '')}</p>` +
    `<h3 style="margin: 10px 0 0; font-size: 21px; line-height: 1.5; font-weight: 500">${esc(p.title)}</h3>` +
    (p.excerpt ? `<p style="margin: 8px 0 0; font-size: 15px; line-height: 1.7; color: #6B6B6B; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">${esc(p.excerpt)}</p>` : '') +
    `<p style="margin: 12px 0 0; font-size: 13px; color: #6B6B6B">${esc(p.author || '천영현')} · <time datetime="${esc(p.published_at)}">${fmtDate(p.published_at)}</time></p></a>`;
}

const EMPTY = '<p data-empty style="grid-column: 1 / -1; margin: 0; padding: 64px 0; text-align: center; font-size: 15px; color: #6B6B6B">첫 칼럼을 준비하고 있어요.</p>';
const NONE_IN_CAT = '<p data-none hidden style="grid-column: 1 / -1; margin: 0; padding: 64px 0; text-align: center; font-size: 15px; color: #6B6B6B">이 분류에는 아직 글이 없어요.</p>';
const CAT_KEYS = ['all', 'geo', 'content', 'ad'];

function fillList($, cards) {
  // 글 카드가 들어있는 목록(카드 <a>를 직접 품은 div)을 찾아 교체
  const list = $('a').filter((_, a) => $(a).text().includes('[글 제목]') || $(a).attr('data-cat')).first().parent();
  if (list.length) list.html(cards || EMPTY).append(NONE_IN_CAT).attr('data-posts', '');
  // 분류 버튼에 data-cat 붙이기
  $('button').filter((_, b) => ['전체', 'GEO', '의료 콘텐츠', '의료광고'].includes($(b).text().trim())).each((i, b) => {
    $(b).attr('data-cat', CAT_KEYS[['전체', 'GEO', '의료 콘텐츠', '의료광고'].indexOf($(b).text().trim())]).attr('aria-pressed', $(b).text().trim() === '전체' ? 'true' : 'false');
  });
}

const FILTER_SCRIPT = `<script>
document.addEventListener('click', function (e) {
  var b = e.target.closest('button[data-cat]'); if (!b) return;
  var cat = b.getAttribute('data-cat'), wrap = b.parentNode;
  wrap.querySelectorAll('button[data-cat]').forEach(function (x) {
    var on = x === b; x.setAttribute('aria-pressed', on);
    x.style.background = on ? '#1A1A1A' : '#ffffff'; x.style.color = on ? '#ffffff' : '#1A1A1A'; x.style.borderColor = on ? '#1A1A1A' : '#E5E5E5';
  });
  var list = document.querySelector('[data-posts]'); if (!list) return;
  var shown = 0;
  list.querySelectorAll('a[data-cat]').forEach(function (a) { var ok = cat === 'all' || a.getAttribute('data-cat') === cat; a.hidden = !ok; if (ok) shown++; });
  var none = list.querySelector('[data-none]'); if (none) none.hidden = shown > 0 || !list.querySelector('a[data-cat]');
});
</script>`;

module.exports = async (req, res) => {
  const tpl = blogTemplate();
  let posts = [];
  try { posts = await publishedPosts(); } catch (e) { console.error('blog list', e); }
  const cards = posts.map(card).join('\n');

  const parts = splitTemplate(tpl);
  const $ = load(parts.before + parts.after);
  fillList($, cards);
  $('head').append('<link rel="alternate" type="application/rss+xml" title="TOTUS LAB 블로그" href="https://www.totuslab.shop/rss.xml">');
  $('body').append(FILTER_SCRIPT);

  const $m = load(parts.mobile, false);
  fillList($m, cards);

  const full = $.html();
  const marker = '<template id="m">';
  const i = full.indexOf(marker);
  const j = full.indexOf('</template>', i);
  const out = full.slice(0, i + marker.length) + $m.html() + full.slice(j);
  send(res, 200, out);
};
