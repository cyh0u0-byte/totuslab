// 무료 진단 리포트 신청 접수: 수파베이스 저장(관리자 페이지) + 텔레그램 알림 + 구글 시트 백업
// 필요한 환경변수(Vercel → Settings → Environment Variables):
//   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, SHEET_WEBHOOK_URL, SHEET_SECRET

const FIELDS = {
  hospital: '병원명', region: '지역', dept: '진료과', focus: '주력 진료·시술',
  website: '홈페이지', compare: '비교 병원', manager: '담당자', contact: '연락처', referral: '알게 된 경로'
};
const REFERRALS = ['네이버 검색·블로그', '구글 검색', 'ChatGPT·Gemini 등 AI 검색', '스레드', '인스타그램', '크몽', '지인 소개', '기타'];
const REQUIRED = ['hospital', 'region', 'dept', 'focus', 'website', 'manager', 'contact'];

function clip(v) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
}

async function toTelegram(d) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;
  const when = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
  const lines = ['📩 무료 진단 리포트 신청', when, ''];
  for (const k of Object.keys(FIELDS)) lines.push(`${FIELDS[k]}: ${d[k] || '-'}`);
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: lines.join('\n'), disable_web_page_preview: true })
  });
  return r.ok;
}

async function toSupabase(d) {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = require('./_lib');
  const r = await fetch(`${SUPABASE_URL}/rest/v1/inquiries`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify({ ...d, source: 'homepage' })
  });
  if (!r.ok) console.error('apply: supabase', r.status, await r.text());
  return r.ok;
}

async function toSheet(d) {
  const url = process.env.SHEET_WEBHOOK_URL;
  const secret = process.env.SHEET_SECRET;
  if (!url || !secret) return false;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...d, secret }),
    redirect: 'follow'
  });
  if (!r.ok) return false;
  try { return (await r.json()).ok === true; } catch (e) { return false; }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }

  // 스팸 방지: 사람에게 보이지 않는 칸이 채워져 있으면 조용히 성공 처리
  if (clip(body.hp)) return res.status(200).json({ ok: true });

  const d = {};
  for (const k of Object.keys(FIELDS)) d[k] = clip(body[k]);
  if (!REFERRALS.includes(d.referral)) d.referral = '';
  if (REQUIRED.some((k) => !d[k]) || body.consent !== true) {
    return res.status(400).json({ ok: false, error: 'invalid' });
  }

  const results = await Promise.allSettled([toSupabase(d), toTelegram(d), toSheet(d)]);
  const ok = results.some((r) => r.status === 'fulfilled' && r.value === true);
  if (!ok) console.error('apply: delivery failed', results.map((r) => r.status === 'fulfilled' ? r.value : String(r.reason)));
  return res.status(ok ? 200 : 502).json({ ok });
};
