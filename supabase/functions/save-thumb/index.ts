// 자동 초안 썸네일을 실제 이미지 파일로 저장하는 수파베이스 함수 (이름: save-thumb)
// 글의 썸네일 주소가 홈페이지 자동 썸네일(/api/thumb?...)이면, 그 이미지를 받아
// 저장소 blog/thumbs/날짜-글주소-xxxxxx.png 로 올리고 글의 썸네일 주소를 그 파일로 바꿈.
// 새 AI 초안이 저장되면 데이터베이스 트리거(private.notify_ai_draft)가 { id } 로 호출함.
// 이미 파일로 바뀐 글이면 아무것도 하지 않으므로 여러 번 호출돼도 괜찮음.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE_THUMB = 'https://www.totuslab.shop/api/thumb?';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false }, 405);
  let id = '';
  try { id = String((await req.json()).id || ''); } catch (_) { /* 빈 요청 */ }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, error: 'bad id' }, 400);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const sb = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: post, error } = await sb.from('posts').select('id, slug, thumbnail_url').eq('id', id).maybeSingle();
  if (error) return json({ ok: false, error: error.message }, 500);
  if (!post || !post.thumbnail_url || !post.thumbnail_url.startsWith(SITE_THUMB)) return json({ ok: true, saved: false });

  // 홈페이지 썸네일 그리기가 처음엔 느릴 수 있어 세 번까지 시도
  let png: Uint8Array | null = null;
  for (let i = 0; i < 3 && !png; i++) {
    try {
      const r = await fetch(post.thumbnail_url);
      if (r.ok && (r.headers.get('content-type') || '').includes('image/png')) png = new Uint8Array(await r.arrayBuffer());
    } catch (_) { /* 다시 시도 */ }
    if (!png) await new Promise((s) => setTimeout(s, 2000));
  }
  if (!png) return json({ ok: false, error: 'thumbnail render failed' }, 502);

  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
  const name = `thumbs/${day}-${post.slug}-${crypto.randomUUID().slice(0, 6)}.png`;
  const up = await sb.storage.from('blog').upload(name, png, { contentType: 'image/png', cacheControl: '31536000', upsert: false });
  if (up.error) return json({ ok: false, error: up.error.message }, 500);

  const url = `${SUPABASE_URL}/storage/v1/object/public/blog/${name}`;
  // 그사이 관리자가 썸네일을 바꿨다면 덮어쓰지 않음
  const { error: e2 } = await sb.from('posts').update({ thumbnail_url: url }).eq('id', id).eq('thumbnail_url', post.thumbnail_url);
  if (e2) return json({ ok: false, error: e2.message }, 500);
  return json({ ok: true, saved: true, url });
});
