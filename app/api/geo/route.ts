// 접속 국가 (랭킹 국기 표시용). IP는 저장하지 않음
import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export function GET(req: NextRequest) {
  return NextResponse.json({ country: req.headers.get('x-vercel-ip-country') ?? '' }, { headers: { 'Cache-Control': 'no-store' } });
}
