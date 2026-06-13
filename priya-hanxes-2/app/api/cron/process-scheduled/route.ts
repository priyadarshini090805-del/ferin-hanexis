import { NextRequest, NextResponse } from 'next/server';
import { publishDueContent } from '@/lib/services/publisher';
import { processJobQueue } from '@/lib/queue/processor';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

/** Vercel Cron (every minute): publish due content + drain the job queue. */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const content = await publishDueContent(10).catch((e) => [{ error: e.message }]);
  const jobs = await processJobQueue(20).catch((e) => [{ error: e.message }]);
  return NextResponse.json({ content, jobs, at: new Date().toISOString() });
}

export const POST = GET;
