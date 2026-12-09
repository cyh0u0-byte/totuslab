// 블로그 공개 페이지·사이트맵·RSS가 함께 쓰는 도구
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const sanitizeHtml = require('sanitize-html');

const SITE = 'https://www.totuslab.shop';
const SUPABASE_URL = 'https://pfcvsgpsvkjgxwwtxahc.supabase.co';
// 공개(anon) 키: 브라우저에 노출돼도 되는 키. 실제 권한은 데이터베이스 보안 규칙(RLS)이 정함
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBmY3ZzZ3BzdmtqZ3h3d3R4YWhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3ODE3MjQsImV4cCI6MjExMjM1NzcyNH0.x1UMFZeI_UNN_lngRD2zf6trML1dXjwT5HT96xon7_k';

const CATEGORIES = { geo: 'GEO', content: '의료 콘텐츠', ad: '의료광고' };

async function sb(pathAndQuery, init = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
    ...init,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      ...(init.headers || {})
    }
  });
  if (!r.ok) throw new Error(`supabase ${r.status}: ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

function publishedPosts(fields = 'slug,title,category,excerpt,thumbnail_url,thumbnail_alt,author,published_at,updated_at', limit = 200) {
  return sb(`posts?select=${fields}&status=eq.published&order=published_at.desc&limit=${limit}`);
}

let tplCache = null;
function blogTemplate() {
  if (!tplCache) tplCache = fs.readFileSync(path.join(__dirname, '..', 'blog.html'), 'utf8');
  return tplCache;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const k = new Date(d.getTime() + 9 * 3600 * 1000); // 한국 시간
  return `${k.getUTCFullYear()}.${String(k.getUTCMonth() + 1).padStart(2, '0')}.${String(k.getUTCDate()).padStart(2, '0')}`;
}

function cleanBody(html) {
  return sanitizeHtml(html || '', {
    allowedTags: ['h2', 'h3', 'h4', 'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li',
      'blockquote', 'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'code', 'pre', 'span'],
    allowedAttributes: { a: ['href', 'title'], img: ['src', 'alt', 'width', 'height'], th: ['colspan', 'rowspan'], td: ['colspan', 'rowspan'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    transformTags: {
      b: 'strong',
      i: 'em',
      a: (tagName, attribs) => {
        const external = /^https?:\/\//.test(attribs.href || '') && !(attribs.href || '').startsWith(SITE);
        return { tagName: 'a', attribs: external ? { ...attribs, target: '_blank', rel: 'noopener' } : attribs };
      },
      img: (tagName, attribs) => ({ tagName: 'img', attribs: { ...attribs, loading: 'lazy', decoding: 'async' } })
    }
  });
}

// 상대 주소(index.html 등)를 절대 주소로 바꿔 /blog/글주소 에서도 링크가 깨지지 않게 함
function absolutize($) {
  $('a[href], link[href], script[src], img[src]').each((_, el) => {
    const attr = el.tagName === 'script' || el.tagName === 'img' ? 'src' : 'href';
    const v = $(el).attr(attr);
    if (v && !/^(https?:|mailto:|tel:|#|\/|data:)/.test(v)) $(el).attr(attr, '/' + v);
  });
}

// 데스크톱(#d)과 모바일(<template id="m">)을 따로 다루기 위해 템플릿 안쪽을 분리
function splitTemplate(html) {
  const a = html.indexOf('<template id="m">');
  const b = html.indexOf('</template>', a);
  return { before: html.slice(0, a + 17), mobile: html.slice(a + 17, b), after: html.slice(b) };
}

function load(html, isDoc = true) {
  return cheerio.load(html, null, isDoc);
}

function send(res, status, body, type = 'text/html; charset=utf-8', cache = 'public, s-maxage=60, stale-while-revalidate=600') {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.setHeader('Cache-Control', cache);
  res.end(body);
}

module.exports = { SITE, SUPABASE_URL, SUPABASE_ANON_KEY, CATEGORIES, sb, publishedPosts, blogTemplate, esc, fmtDate, cleanBody, absolutize, splitTemplate, load, send };
