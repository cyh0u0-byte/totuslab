// /api/thumb?l1=첫줄&l2=둘째줄(연두)&s=부제 — 블로그 썸네일(1200×630 PNG)을 제목만 바꿔 자동으로 그림
// 디자인: 흰 배경 · 연두 짧은 선 · 제목 2줄(둘째 줄 진한 연두) · 회색 부제 (칼럼 썸네일 디자인과 같음)
const fs = require('fs');
const path = require('path');

let fonts = null;
function loadFonts() {
  if (!fonts) {
    const dir = path.join(__dirname, '..', 'fonts');
    fonts = [
      { name: 'Noto Sans KR', data: fs.readFileSync(path.join(dir, 'NotoSansKR-Regular.otf')), weight: 400, style: 'normal' },
      { name: 'Noto Sans KR', data: fs.readFileSync(path.join(dir, 'NotoSansKR-Medium.otf')), weight: 500, style: 'normal' }
    ];
  }
  return fonts;
}

function clip(v, n) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
}

const h = (type, style, children) => ({ type, props: { style, children } });

function tree(l1, l2, sub) {
  // 긴 제목은 글자를 줄여 두 줄 안에 들어가게 함
  const longest = Math.max(l1.length, l2.length);
  const size = longest > 18 ? 64 : longest > 15 ? 72 : 80;
  const title = [h('div', { display: 'flex' }, l1)];
  if (l2) title.push(h('div', { display: 'flex', color: '#4E7F2E', fontWeight: 500 }, l2));
  const col = [
    h('div', { width: 64, height: 4, background: '#6FA84A' }, ''),
    h('div', { display: 'flex', flexDirection: 'column', fontSize: size, lineHeight: 1.26, letterSpacing: '-0.02em', color: '#1A1A1A', fontWeight: 400 }, title)
  ];
  if (sub) col.push(h('div', { display: 'flex', fontSize: 36, lineHeight: 1.5, color: '#4A4A4A' }, sub));
  return h('div', {
    width: 1200, height: 630, display: 'flex', flexDirection: 'column', justifyContent: 'center',
    gap: 28, padding: '72px 88px', background: '#FFFFFF', fontFamily: 'Noto Sans KR', boxSizing: 'border-box'
  }, col);
}

async function render(l1, l2, sub) {
  const { default: satori } = await import('satori');
  const { Resvg } = require('@resvg/resvg-js');
  const svg = await satori(tree(l1, l2, sub), { width: 1200, height: 630, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const l1 = clip(q.l1, 24);
  const l2 = clip(q.l2, 24);
  const sub = clip(q.s, 40);
  if (!l1) { res.statusCode = 400; return res.end('l1 required'); }
  try {
    const png = await render(l1, l2, sub);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.end(png);
  } catch (e) {
    console.error('thumb', e);
    res.statusCode = 500;
    res.end('thumb error');
  }
};

module.exports.render = render;
