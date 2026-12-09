// 새 AI 초안이 저장되면 텔레그램으로 알림
// 수파베이스 트리거가 { id } 를 보내면, 데이터베이스 함수(claim_draft_notification)가
// "AI 초안 · 임시저장 · 아직 알림 안 보냄"인 글일 때만 제목을 돌려주고 알림 완료로 표시함.
// 그래서 이 주소를 누가 호출해도 같은 글에 알림이 두 번 가거나 엉뚱한 내용이 가지 않음.
// 필요한 환경변수: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (문의 알림과 같은 것)
const { SITE, SUPABASE_URL, SUPABASE_ANON_KEY } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const id = String(body.id || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ ok: false });

  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/claim_draft_notification`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_id: id })
  });
  if (!r.ok) { console.error('draft-notify: rpc', r.status, await r.text()); return res.status(502).json({ ok: false }); }
  const rows = await r.json();
  const post = Array.isArray(rows) ? rows[0] : null;
  if (!post) return res.status(200).json({ ok: true, sent: false });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) { console.error('draft-notify: telegram env missing'); return res.status(500).json({ ok: false }); }
  const text = ['📝 새 AI 초안이 임시저장됐어요', '', post.title, '', '검토 후 발행해 주세요:', `${SITE}/admin/#/posts/${post.id}`].join('\n');
  const t = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true })
  });
  if (!t.ok) console.error('draft-notify: telegram', t.status, await t.text());
  return res.status(t.ok ? 200 : 502).json({ ok: t.ok, sent: t.ok });
};
