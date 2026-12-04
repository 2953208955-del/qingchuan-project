import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/client'
import { startDemoReview } from '@/lib/demo/review'
import { clientKey, RateLimiter } from '@/lib/http/rate-limit'

const limiter = new RateLimiter(12, 60_000)

export async function POST(request: Request) {
  if (!limiter.check(clientKey(request))) {
    return NextResponse.json({ message: '体验请求过于频繁，请稍后再试' }, { status: 429 })
  }
  const id = startDemoReview(getDb())
  if (!id) return NextResponse.json({ message: '尚未安装演示数据' }, { status: 404 })

  return NextResponse.redirect(new URL(`/reports/${id}`, request.url), 303)
}
