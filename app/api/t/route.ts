// 방문 기록: 브라우저가 보낸 방문자 ID·경로·유입처에 국가·기기·언어를 붙여 저장 (IP는 저장하지 않음)
import { NextRequest, NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/site';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|vercel/i;
const UUID = /^[0-9a-f-]{36}$/i;

export async function POST(req: NextRequest) {
  const ua = req.headers.get('user-agent') ?? '';
  if (!ua || BOT.test(ua)) return new NextResponse(null, { status: 204 });
  let body: { vid?: string; path?: string; ref?: string };
  try { body = await req.json(); } catch { return new NextResponse(null, { status: 400 }); }
  if (!body.vid || !UUID.test(body.vid) || !body.path?.startsWith('/')) return new NextResponse(null, { status: 400 });

  let ref: string | null = null;
  try {
    const host = body.ref ? new URL(body.ref).hostname.replace(/^www\./, '') : '';
    const own = new URL(SITE_URL).hostname.replace(/^www\./, '');
    ref = host && host !== own && host !== 'localhost' ? host : null;
  } catch { /* 잘못된 referrer는 무시 */ }

  const device = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop';
  const lang = (req.headers.get('accept-language') ?? '').split(/[,;-]/)[0].slice(0, 5);
  const country = req.headers.get('x-vercel-ip-country') ?? '';

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return new NextResponse(null, { status: 204 });
  await fetch(`${url}/rest/v1/rpc/kq_track`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_vid: body.vid, p_path: body.path.split('?')[0], p_ref: ref, p_country: country, p_device: device, p_lang: lang }),
  }).catch(() => null);
  return new NextResponse(null, { status: 204 });
}
