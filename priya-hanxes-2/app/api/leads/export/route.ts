import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth/verify';
import { prisma } from '@/lib/prisma';

/** GET /api/leads/export — download all of the user's leads as CSV. */
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request);
    const leads = await prisma.lead.findMany({
      where: { userId: auth.id },
      include: { tags: true },
      orderBy: { createdAt: 'desc' },
    });
    const headers = ['firstName', 'lastName', 'email', 'company', 'jobTitle', 'phone', 'status', 'tags', 'createdAt'];
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = leads.map((l) => [
      l.firstName, l.lastName, l.email, l.company, l.jobTitle, l.phone, l.status,
      l.tags.map((t) => t.name).join('; '), l.createdAt.toISOString(),
    ].map(esc).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    return new NextResponse(csv, {
      headers: { 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename="leads-${Date.now()}.csv"` },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
