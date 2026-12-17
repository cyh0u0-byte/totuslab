// /llms.txt — 회사 소개(llms-base.txt) + 발행된 칼럼 목록을 자동으로 붙여 AI가 읽기 쉽게 제공
const fs = require('fs');
const path = require('path');
const { SITE, publishedPosts, send } = require('./_lib');

let base = null;
module.exports = async (req, res) => {
  if (!base) base = fs.readFileSync(path.join(__dirname, '..', 'llms-base.txt'), 'utf8').trimEnd();
  let posts = [];
  try { posts = await publishedPosts('slug,title,excerpt,published_at,updated_at', 200); } catch (e) { console.error('llms', e); }
  const list = posts.map((p) => `- [${p.title.replace(/[\[\]]/g, '')}](${SITE}/blog/${p.slug}): ${String(p.excerpt || '').replace(/\s+/g, ' ').trim()}`);
  const body = list.length ? `${base}\n\n## 칼럼 (병원 원장·실장을 위한 AI 검색·병원 마케팅 정보)\n\n${list.join('\n')}\n` : `${base}\n`;
  send(res, 200, body, 'text/plain; charset=utf-8');
};
